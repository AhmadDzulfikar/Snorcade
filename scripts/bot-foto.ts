import sharp from "sharp";
import { BINER_GAMBAR, KURSI_FOTO, POTONG_WS, type StatusFoto } from "../shared/foto";
import type { Look } from "../shared/look";
import { banyakPilihan } from "../shared/undian";
import { type Orang, orangBaru, rapikanDua, rapikanRamai } from "../client/foto/adegan";
import { type Kabar, ke64, Kiriman } from "../client/foto/dua/kirim";
import type { MukaTerukur } from "../client/foto/otak/potong";

const tidur = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const W = 1280;
const H = 720;
const KULIT = ["#FFE0C7", "#F8CBA6", "#E8AE80", "#CC8A5B", "#A2653D", "#74452B"];
const FRAME = ["polos", "tiket", "strip", "lidah", "roll"];
const LATAR = ["mulut", "teras", "kebun", "festival"];

/** Orang-orangan buatan sendiri di depan kamera: kepala, rambut, dan bahu, sedikit bergoyang. */
function siluet(look: Look, warna: string, goyang: number, mask: boolean) {
  const [x, y] = [640 + goyang * 14, 300 + Math.abs(goyang) * 6];
  const kulit = mask ? "#fff" : (KULIT[look.kulit] ?? KULIT[1]!);
  const rambut = mask ? "#fff" : "#3A2A26";
  const baju = mask ? "#fff" : warna;
  const muka = mask ? "" : `<ellipse cx="${x - 38}" cy="${y - 4}" rx="9" ry="13" fill="#16303D"/><ellipse cx="${x + 38}" cy="${y - 4}" rx="9" ry="13" fill="#16303D"/><path d="M${x - 30} ${y + 46}q30 28 60 0" fill="none" stroke="#8A3B3B" stroke-width="9" stroke-linecap="round"/><ellipse cx="${x - 66}" cy="${y + 26}" rx="16" ry="10" fill="#F7A6B8" opacity=".7"/><ellipse cx="${x + 66}" cy="${y + 26}" rx="16" ry="10" fill="#F7A6B8" opacity=".7"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${mask ? "#000" : "#8AA0A8"}"/>
    <path d="M${x - 260} ${H}Q${x - 250} ${y + 190} ${x - 90} ${y + 160}L${x - 56} ${y + 90}H${x + 56}L${x + 90} ${y + 160}Q${x + 250} ${y + 190} ${x + 260} ${H}z" fill="${baju}"/>
    <ellipse cx="${x}" cy="${y - 26}" rx="128" ry="142" fill="${rambut}"/><ellipse cx="${x}" cy="${y + 8}" rx="104" ry="118" fill="${kulit}"/>${muka}</svg>`;
}
/** Muka siluetnya, diukur dengan cara yang sama seperti pendeteksi di laptop. */
const MUKA: MukaTerukur = { x: (640 - 86) / W, y: (300 - 78) / H, w: 172 / W, h: 206 / H, terang: 0.55, puncak: 0.78, kulit: [0.42, 0.33, 0.25] };

/** Teman palsu di photobooth. Tidak punya WebRTC, jadi laptop lain memakai jalur cadangan untuknya, persis seperti WiFi yang memblokir. */
export class BotFoto {
  private status: StatusFoto | null = null;
  private kursi = -1;
  private mati = false;
  private muka = new Map<number, MukaTerukur | null>();
  private kiriman = new Map<number, Kiriman>();
  private antre: Promise<void> = Promise.resolve();
  private gambar: Uint8Array<ArrayBuffer>[] = [];
  private paruh = new Map<number, { data: Uint8Array; meta: unknown }>();
  private potongan: { data: Uint8Array; panjang: number[] } | null = null;
  private sudah = "";
  private jam: ReturnType<typeof setInterval>;
  private gilir = 0;

  constructor(private look: Look, private warna: string, private kirim: (tipe: string, isi: unknown) => void, private kirimBiner: (d: Uint8Array<ArrayBuffer>) => void, private serverNow: () => number) {
    void this.siapkan();
    this.jam = setInterval(() => this.siarkan(), 500);
  }
  private async siapkan() {
    for (const g of [-1, 0, 1]) {
      const [a, m] = await Promise.all([siluet(this.look, this.warna, g, false), siluet(this.look, this.warna, g, true)].map((s) => sharp(Buffer.from(s)).resize(320, 180).png().toBuffer()));
      const j = await sharp({ create: { width: 320, height: 360, channels: 3, background: "#777" } }).composite([{ input: a!, top: 0, left: 0 }, { input: m!, top: 180, left: 0 }]).jpeg({ quality: 58 }).toBuffer();
      const d = new Uint8Array(8 + j.length);
      d.set(j, 8);
      this.gambar.push(d);
    }
    const warna = await sharp(Buffer.from(siluet(this.look, this.warna, 0, false))).jpeg({ quality: 88 }).toBuffer();
    const alfa = await sharp(Buffer.from(siluet(this.look, this.warna, 0, true))).blur(1.2).png().toBuffer();
    this.potongan = { data: new Uint8Array(Buffer.concat([warna, alfa])), panjang: [warna.length, alfa.length] };
  }
  mulai(kursi: number) { this.kursi = kursi; this.kirim("minta", {}); }
  private get lain() { return (this.status?.peserta ?? []).filter((k) => k !== this.kursi); }
  /** Posisi di foto dihitung dengan rumus yang sama dengan laptop pemain. */
  private orang(): Orang {
    const s = this.status!;
    const m = s.peserta.map((k) => (k === this.kursi ? MUKA : (this.muka.get(k) ?? null)));
    const aku = s.peserta.indexOf(this.kursi);
    return s.ramai ? rapikanRamai(aku, m, W / H, 1, orangBaru()) : rapikanDua(aku === 0 ? 0 : 1, m, W / H, 1, orangBaru());
  }
  private siarkan() {
    const s = this.status;
    if (this.mati || !s || !this.gambar.length || !s.peserta.includes(this.kursi) || !this.lain.length || s.langkah === "hasil") return;
    this.kirim("rt", { o: this.orang(), m: MUKA, a: W / H });
    const d = this.gambar[this.gilir++ % 3]!;
    if (s.ramai) { const x = d.slice(); x[0] = this.lain.reduce((n, k) => n | (1 << k), 0); x[1] = BINER_GAMBAR; this.kirimBiner(x); } else this.kirim("rt", { gambar: ke64(d.slice(8)) });
  }
  private kirimanKe(k: number) {
    let x = this.kiriman.get(k);
    if (!x) {
      const alamat = (isi: object) => (this.status?.ramai ? { ...isi, tuju: k } : isi);
      x = new Kiriman(() => ({ ukuran: POTONG_WS, kabar: (m) => this.kirim("berkas", alamat({ k: m })), bagian: (id, n, d) => (this.antre = this.antre.then(() => { this.kirim("berkas", alamat({ id, n, d: ke64(d) })); return tidur(60).then(() => {}); })) }), () => {});
      this.kiriman.set(k, x);
    }
    return x;
  }
  terima(tipe: string, isi: unknown, dari: number | null) {
    if (tipe === "status") void this.terapkan(isi as StatusFoto);
    else if (dari === null) return;
    else if (tipe === "berkas") { const m = isi as { k?: Kabar }; if (m.k) this.kirimanKe(dari).terimaKabar(m.k); }
    else if (tipe === "rt") {
      const m = isi as { m?: MukaTerukur | null; punya?: number[] };
      if (m.m !== undefined) this.muka.set(dari, m.m);
      if (m.punya) for (const [id, p] of this.paruh) if (!m.punya.includes(id) && this.status?.foto.includes(id)) void this.kirimanKe(dari).kirim(id * KURSI_FOTO + this.kursi, p.data, p.meta);
    }
  }
  private async terapkan(s: StatusFoto) {
    const lama = this.status;
    this.status = s;
    const ikut = s.peserta.includes(this.kursi);
    const kunci = `${s.sesi} ${s.langkah} ${s.undian?.ronde ?? 0} ${s.undian?.untuk ?? ""} ${s.suit?.ronde ?? 0} ${s.cetakAt !== null}`;
    const baru = kunci !== this.sudah;
    this.sudah = kunci;
    const lagi = () => !this.mati && this.sudah === kunci;
    if (s.jepret && s.jepret.id !== lama?.jepret?.id && ikut) void this.jepret(s.jepret.id, s.jepret.ke, s.jepret.saat);
    if (!baru) return;
    if (s.langkah === "kamera" && !s.siap[this.kursi]) { await tidur(1_500 + Math.random() * 2_500); if (lagi()) this.kirim("siap", { v: true }); }
    if (!ikut) return;
    if (s.langkah === "pilih") { this.paruh.clear(); await tidur(1_500 + Math.random() * 3_000); if (lagi()) this.kirim("pilih", { frame: FRAME[Math.floor(Math.random() * FRAME.length)], latar: LATAR[Math.floor(Math.random() * LATAR.length)], warna: "#8fd3b6" }); }
    if (s.langkah === "suit" && s.suit!.lalu?.menang == null) { await tidur(s.suit!.lalu ? 2_600 : 1_600); if (lagi()) this.kirim("tangan", { t: Math.floor(Math.random() * 3) }); }
    if (s.langkah === "undian" && s.undian!.pemain.includes(this.kursi) && s.undian!.lalu?.ronde !== s.undian!.ronde) { await tidur(900 + Math.random() * 2_600); if (lagi()) this.kirim("tangan", { t: Math.floor(Math.random() * banyakPilihan(s.undian!.cara)) }); }
    if (s.langkah === "hasil" && s.cetakAt === null) { await tidur(900); if (!this.mati) this.kirim("siapCetak", {}); }
  }
  private async jepret(id: number, ke: number, saat: number) {
    await tidur(Math.max(0, saat - this.serverNow()) + 250);
    if (this.mati || !this.potongan || !this.status?.foto.includes(id)) return;
    const meta = { jenis: "foto", id, ke, slot: this.kursi, panjang: this.potongan.panjang, w: W, h: H, muka: [MUKA], aspek: 1, orang: this.orang(), efek: null };
    this.paruh.set(id, { data: this.potongan.data, meta });
    console.log("Bot ikut difoto.");
    await Promise.all(this.lain.map((k) => this.kirimanKe(k).kirim(id * KURSI_FOTO + this.kursi, this.potongan!.data, meta)));
  }
  tutup() { this.mati = true; clearInterval(this.jam); for (const k of this.kiriman.values()) k.tutup(); }
}
