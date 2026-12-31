import type { SlotId } from "../protocol";
import { type BahanPeserta, type Balapan, DIAM, type Peserta } from "./balapan";
import type { PesanItem } from "./barang";
import { INFO_ITEM, type Item } from "./itemTable";
import { selisihSudut } from "./jalur";
import { DT, laju, medanDi, pulihkan, type Setir, tingkatDrift } from "./kart";
import { bacaOpsi, DATA_PETA } from "./lintasan";
import { acakDari, bentukBot, LAWAN } from "./supir";

/**
 * Balapan berdua lewat jaringan, tanpa gambar dan tanpa browser. Dipakai game, `npm run bot`, dan tes.
 *
 * - Tiap HP menghitung kart-nya sendiri. Satu HP, si "host", juga menghitung semua bot.
 * - Yang datang dari jaringan ditampilkan sedikit terlambat, di antara dua paket.
 * - Kalau kabarnya hilang, geraknya ditebak dengan supir biasa, lalu diluruskan pelan saat kabarnya datang lagi.
 */
export const ID_ORANG = ["p0", "p1"] as const;
export const JUMLAH_BOT = 4;
/** Autopilot untuk pemain yang terputus, dalam detik. */
export const LAMA_AUTOPILOT = 20;
/** Tertinggal lebih dari ini (langkah 1/60 detik), autopilot yang menyusul. */
const TERTINGGAL = 45;
const KIRIM = 1 / 15 - 0.004;
const ITEM = Object.keys(INFO_ITEM) as Item[];

/** Bot yang ikut, urutannya sama di dua layar dan di server. */
export function botBerdua(seed: number, opsi: number): BahanPeserta[] {
  const { tingkat, peta } = bacaOpsi(opsi);
  const rnd = acakDari(seed);
  const bentuk = bentukBot(seed, tingkat, DATA_PETA[peta]!.kotak.length > 0);
  return LAWAN.map((s) => [rnd(), s] as const).sort((a, b) => a[0] - b[0]).slice(0, JUMLAH_BOT)
    .map(([, s], i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: false, sifat: s, tingkat, bentuk: bentuk[i]!, rnd: acakDari(seed + i + 1) }));
}
/** Semua peserta sesuai urutan grid: bot di depan, dua pemain di belakang. */
export const pesertaBerdua = (seed: number, opsi: number, aku: SlotId, nama: readonly [string, string], jurus: readonly [number, number] = [0, 0]): BahanPeserta[] =>
  [...botBerdua(seed, opsi), ...ID_ORANG.map((id, s) => ({ id, nama: nama[s]!, manusia: true, lokal: s === aku, jurus: jurus[s], rnd: acakDari(seed + 50 + s) }))];

// ---- Bentuk pesan ----

/** Keadaan satu kart: x, y, z, arah, vx, vz, setir, tanda, checkpoint, tempuh, isi slot, ruas, jarak di ruas. */
export type Keadaan = number[];
export const PANJANG_KEADAAN = 13;
export interface PaketPos { /** Waktu balapan, milidetik. */ w: number; k: Keadaan; /** Semua bot. Hanya dari host. */ b?: Keadaan[] }
export interface CatatanLap { lap: number[]; total: number | null }
export interface KabarLengkap {
  host: SlotId;
  lap: Record<string, CatatanLap>;
  /** Waktu munculnya lagi tiap kotak bekal, detik. */ kotak: number[];
  /** Waktu perubahan pulau di lap 2 dan 3, detik. */ babak: [number | null, number | null];
  /** Yang jurusnya sudah terpakai. */ jurus: string[];
  orang: [{ w: number; k: Keadaan } | null, { w: number; k: Keadaan } | null];
  bot: { w: number; b: Keadaan[] } | null;
}
export interface BarisAkhir { id: string; total: number | null; lap: number[]; perkiraan: boolean }

const T = { boost: 1, udara: 2, gaya: 4, tudung: 8, sambal: 16, pusing: 32, camar: 64, licin: 128, kanan: 256, kiri: 512, drift1: 1024, drift2: 2048, kebal: 4096 } as const;
const b2 = (n: number) => Math.round(n * 100) / 100;
const b3 = (n: number) => Math.round(n * 1000) / 1000;

export function sandi(r: Balapan, p: Peserta): Keadaan {
  const k = p.kart;
  const t = tingkatDrift(k, r.jalur);
  const tanda = (k.boost > 0 ? T.boost : 0) | (k.udara ? T.udara : 0) | (k.gaya ? T.gaya : 0) | (p.tudung > 0 ? T.tudung : 0) | (p.sambal > 0 ? T.sambal : 0) | (k.pusing > 0 ? T.pusing : 0) | (k.camar > 0 ? T.camar : 0)
    | (k.licin > 0 ? T.licin : 0) | (k.drift > 0 ? T.kanan : k.drift < 0 ? T.kiri : 0) | (t === 1 ? T.drift1 : t === 2 ? T.drift2 : 0) | (k.kebal > 0 ? T.kebal : 0);
  const isi = [...p.slot, ...(p.undianItem ? [p.undianItem] : [])].slice(0, 2).reduce((n, x, i) => n + (ITEM.indexOf(x) + 1) * 10 ** i, 0);
  return [b2(k.x), b2(k.y), b2(k.z), b3(selisihSudut(k.arah, 0)), b2(k.vx), b2(k.vz), b2(k.setir), tanda, p.cek, Math.round(r.tempuh(p) * 10) / 10, isi, k.di.r, Math.round(k.di.s * 10) / 10];
}
const bacaSlot = (n: number): Item[] => [n % 10, Math.floor(n / 10) % 10].filter((x) => x > 0).map((x) => ITEM[x - 1]!);

interface Paket { w: number; k: Keadaan }
/** Riwayat posisi satu kart dari jaringan. */
interface Jejak { paket: Paket[]; /** Posisi mentah terakhir. */ mentah: [number, number, number, number] | null; /** Selisih yang diluruskan pelan. */ geser: [number, number, number, number]; lamaTebak: number }

export type KabarBareng = "hilang" | "balik" | "keduluan";

export class Bareng {
  readonly aku: Peserta;
  readonly dia: Peserta;
  readonly bot: readonly Peserta[];
  host: SlotId = 0;
  /** false selama menunggu keadaan terakhir dari server, setelah refresh di tengah balapan. */
  siap = true;
  /** Sedang mengejar jam server dengan autopilot. */
  menyusul = false;
  /** Jeda tampilan kart dari jaringan, milidetik. Menyesuaikan diri dengan koneksi. */
  tunda = 0;
  onKabar: (k: KabarBareng) => void = () => {};

  private jejak = new Map<string, Jejak>();
  private telat: number[] = [];
  private ingin = 160;
  private kirimTerakhir = -Infinity;
  private lamaSusul = 0;
  private lapSah = new Map<string, number>();
  private lapDikirim = new Map<string, { n: number; saat: number; kali: number }>();
  private sudahHilang = false;
  private batasTunggu = 0;
  private muat = false;

  /** `jam`: detik sejak lampu start menurut server. */
  constructor(readonly r: Balapan, readonly slot: SlotId, private kirim: (tipe: string, isi: unknown) => void, private jam: () => number) {
    const cari = (id: string) => r.peserta.find((p) => p.id === id)!;
    this.aku = cari(ID_ORANG[slot]);
    this.dia = cari(ID_ORANG[slot === 0 ? 1 : 0]);
    this.bot = r.peserta.filter((p) => !p.manusia);
    r.siar = (e) => kirim("item", e);
    if (r.barang) { r.barang.nomor = slot; r.barang.lompatNomor = 2; r.barang.jadwalLuar = true; }
    this.aturHost(0);
    // Masuk saat balapan sudah jalan: tunggu dulu kabar kart kita terakhir ada di mana.
    if (jam() > 0.3) { this.siap = false; this.batasTunggu = jam() + 3; }
    kirim("minta", {});
  }

  /** Semua gambar sudah siap. Server menunda lampu start sampai dua-duanya mengabarkan ini. */
  sudahMuat() { if (this.muat) return; this.muat = true; this.kirim("muat", {}); }

  // ---- Masuk ----

  /** Koneksi baru tersambung lagi. Kabar yang terlewat diminta ulang. */
  sambung() {
    if (this.muat) this.kirim("muat", {});
    this.kirim("minta", {});
    this.lapDikirim.clear();
  }

  terima(tipe: string, isi: unknown) {
    if (tipe === "pos") this.terimaPos(isi as PaketPos);
    else if (tipe === "item") this.r.barang?.terima(isi as PesanItem);
    else if (tipe === "host") this.aturHost((isi as { slot: SlotId }).slot);
    else if (tipe === "lap") { const m = isi as CatatanLap & { id: string }; this.terimaLap(m.id, m); }
    else if (tipe === "ambilTolak") { const m = isi as { n: number; siapa: string; lagi: number }; if (this.r.barang?.tolakAmbil(m.n, m.siapa, m.lagi) && m.siapa === this.aku.id) this.onKabar("keduluan"); }
    else if (tipe === "babak") { const m = isi as { ke: 2 | 3; w: number }; if (this.r.barang) this.r.barang.jadwal[m.ke === 3 ? 1 : 0] ??= m.w; }
    else if (tipe === "keadaan") this.terimaLengkap(isi as KabarLengkap);
  }

  private terimaPos(m: PaketPos) {
    const L = this.jam() * 1000 - m.w;
    // Paket yang menumpuk karena layar tertidur bukan ukuran delay.
    if (L < 1000) {
      this.telat.push(L);
      if (this.telat.length > 40) this.telat.shift();
      this.ingin = this.inginTunda();
      if (this.telat.length === 1) this.tunda = this.ingin;
    }
    this.catat(this.dia, m.w, m.k);
    if (m.b && this.host !== this.slot) this.bot.forEach((p, i) => { const k = m.b![i]; if (k) this.catat(p, m.w, k); });
  }
  private catat(p: Peserta, w: number, k: Keadaan) {
    const { paket } = this.ambilJejak(p);
    const akhir = paket.at(-1);
    // Waktu mundur jauh berarti start-nya diundur server, atau pengirimnya baru refresh.
    if (akhir && w < akhir.w - 300) paket.length = 0;
    else if (akhir && w <= akhir.w) return;
    paket.push({ w, k });
    if (paket.length > 60) paket.shift();
  }
  private ambilJejak(p: Peserta) {
    let t = this.jejak.get(p.id);
    if (!t) { t = { paket: [], mentah: null, geser: [0, 0, 0, 0], lamaTebak: 0 }; this.jejak.set(p.id, t); }
    return t;
  }
  private terimaLap(id: string, m: CatatanLap) {
    const p = this.r.peserta.find((x) => x.id === id);
    if (!p) return;
    this.lapSah.set(id, m.lap.length);
    if (p.lokal && p.lap.length >= m.lap.length) { if (m.total !== null) p.total = m.total; return; }
    p.lap = [...m.lap];
    p.lapMulai = m.lap.reduce((a, b) => a + b, 0);
    if (m.total !== null) p.total = m.total;
  }
  private terimaLengkap(m: KabarLengkap) {
    const { r } = this;
    this.lapDikirim.clear();
    for (const [id, l] of Object.entries(m.lap)) this.terimaLap(id, l);
    r.barang?.kotak.forEach((o, i) => { o.lagi = Math.max(o.lagi, m.kotak[i] ?? 0); });
    if (r.barang) { m.babak.forEach((w, i) => { r.barang!.jadwal[i as 0 | 1] ??= w; }); for (const id of m.jurus) { const p = r.peserta.find((x) => x.id === id); if (p) p.jurusSudah = true; } }
    if (!this.siap) {
      this.siap = true;
      const punyaku = m.orang[this.slot];
      if (punyaku && punyaku.w > 0) { r.waktu = punyaku.w / 1000; this.pasang(this.aku, punyaku.k); }
      const dia = m.orang[this.slot === 0 ? 1 : 0];
      if (dia) { this.pasang(this.dia, dia.k); this.catat(this.dia, dia.w, dia.k); }
      if (m.bot) this.bot.forEach((p, i) => { const k = m.bot!.b[i]; if (k) { this.pasang(p, k); this.catat(p, m.bot!.w, k); } });
    }
    this.aturHost(m.host);
  }

  /** Taruh kart tepat di keadaan ini, siap dikemudikan. */
  private pasang(p: Peserta, d: Keadaan) {
    this.terapkan(p, d, d, 0, 1);
    this.lepaskan(p);
    p.slot = bacaSlot(d[10]!);
  }
  /** Dari kart tontonan menjadi kart yang dihitung simulasi. Posisinya tidak berubah. */
  private lepaskan(p: Peserta) {
    const k = p.kart;
    if (k.camar > 0) pulihkan(k, this.r.jalur, 15);
    Object.assign(k, { camar: 0, pusing: 0, licin: 0, lambat: 0, kaku: 0, kebal: 0, drift: 0, isiDrift: 0, selip: 0, macet: 0, gaya: false, lincah: 0, melayang: 0, geserSisa: 0 });
    if (k.udara) k.lamaUdara = 0.5;
    p.sudahStart = this.r.waktu > 0;
    p.gasSejak = null;
    p.lebih = 0;
  }

  aturHost(s: SlotId) {
    this.host = s;
    for (const p of this.bot) {
      const lokal = s === this.slot;
      if (p.lokal === lokal) continue;
      const t = this.ambilJejak(p);
      if (lokal) {
        if (!p.tebak) this.lepaskan(p);
        this.pangkasLap(p);
        p.slot = t.paket.length ? bacaSlot(t.paket.at(-1)!.k[10]!) : p.slot;
        p.lokal = true;
        p.tebak = false;
        // Sudah lewat garis finish sebelum sempat dicatat host lama.
        const data = this.r.data;
        if (p.total === null && Math.floor((p.cek - 1) / data.cekpoin) >= data.lap) { this.lengkapiLap(p); p.lap.length = data.lap; p.total = p.lap.reduce((a, b) => a + b, 0); }
      } else {
        p.lokal = false;
        p.tebak = this.r.waktu > 0.5;
        t.paket.length = 0;
      }
      t.mentah = null;
      t.geser = [0, 0, 0, 0];
      t.lamaTebak = 0;
    }
  }

  // ---- Jalan ----

  /** Berapa langkah yang perlu dijalankan sekarang. Panggil `langkah` sebanyak itu. */
  kejar(): number {
    const { r } = this;
    const target = this.jam();
    if (!this.siap) { if (target < this.batasTunggu) return 0; this.siap = true; }
    // Start diundur karena pasangan masih memuat.
    if (r.waktu < 0 && target < r.waktu - 0.3) { r.waktu = target; for (const p of r.peserta) p.gasSejak = null; }
    const n = Math.max(0, Math.floor((target - r.waktu) / DT + 1e-6));
    this.menyusul = n > TERTINGGAL && r.waktu + n * DT > 0;
    if (!this.menyusul) this.lamaSusul = 0;
    return Math.min(1200, n);
  }

  langkah(setir: Setir) {
    const { r, aku, dia } = this;
    for (const p of r.peserta) if (!p.lokal) this.gerakkan(p);
    const masuk = new Map<string, Setir>();
    aku.pasif = this.menyusul;
    if (this.menyusul) {
      this.lamaSusul += DT;
      if (r.waktu < 0.3 || this.lamaSusul > LAMA_AUTOPILOT) masuk.set(aku.id, DIAM);
    } else masuk.set(aku.id, setir);
    if (this.ambilJejak(dia).lamaTebak > LAMA_AUTOPILOT) masuk.set(dia.id, DIAM);
    r.langkah(masuk);

    this.tunda += Math.min(250 * DT, Math.max(-60 * DT, this.ingin - this.tunda));
    const hilang = dia.tebak && dia.total === null && this.ambilJejak(dia).lamaTebak > 1;
    if (hilang !== this.sudahHilang && !this.menyusul) { this.sudahHilang = hilang; if (dia.total === null) this.onKabar(hilang ? "hilang" : "balik"); }
  }
  /** Cukup untuk paket yang paling telat belakangan ini, ditambah satu jeda antar paket. Satu paket nyasar diabaikan. */
  private inginTunda() {
    const urut = [...this.telat].sort((a, b) => b - a);
    return Math.min(600, Math.max(90, (urut[Math.min(1, urut.length - 1)] ?? 80) + 80));
  }

  private gerakkan(p: Peserta) {
    const t = this.ambilJejak(p);
    const { r } = this;
    if (this.menyusul) { p.tebak = false; t.mentah = null; return; }
    const saat = r.waktu * 1000 - this.tunda;
    const { paket } = t;
    while (paket.length > 1 && paket[1]!.w <= saat) paket.shift();
    const [a, c] = paket;
    if (a && saat >= a.w) {
      if (c && c.w - a.w <= 400) return this.ikuti(p, t, a, (saat - a.w) / (c.w - a.w), c);
      if (saat - a.w <= 250) return this.ikuti(p, t, a, 0, a, (saat - a.w) / 1000);
    }
    if (r.waktu < 0.5) return;
    if (!p.tebak) { this.lepaskan(p); p.sudahStart = true; p.tebak = true; t.lamaTebak = 0; }
    t.lamaTebak += DT;
  }
  private ikuti(p: Peserta, t: Jejak, a: Paket, f: number, c: Paket, lanjut = 0) {
    const k = p.kart;
    const asal: [number, number, number, number] = [k.x, k.y, k.z, k.arah];
    const [vx, vz] = [k.vx, k.vz];
    const dt = Math.max(1, c.w - a.w) / 1000;
    const kini: [number, number, number, number] = [
      a.k[0]! + (c.k[0]! - a.k[0]!) * f + a.k[4]! * lanjut, a.k[1]! + (c.k[1]! - a.k[1]!) * f, a.k[2]! + (c.k[2]! - a.k[2]!) * f + a.k[5]! * lanjut, a.k[3]! + selisihSudut(c.k[3]!, a.k[3]!) * f,
    ];
    // Lompatan posisi mentah tidak ditampilkan langsung. Selisihnya disimpan, lalu diluruskan pelan.
    const tadi = p.tebak || !t.mentah ? asal : t.mentah;
    if (p.tebak) t.geser = [0, 0, 0, 0];
    const lompat = Math.hypot(kini[0] - tadi[0] - vx * DT, kini[2] - tadi[2] - vz * DT);
    if (lompat > 0.12 && (t.mentah !== null || p.tebak)) {
      t.geser[0] += tadi[0] + vx * DT - kini[0];
      t.geser[1] += tadi[1] - kini[1];
      t.geser[2] += tadi[2] + vz * DT - kini[2];
      t.geser[3] = selisihSudut(t.geser[3] + tadi[3], kini[3]);
      // Terlalu jauh untuk digeser: pindahkan saja.
      if (Math.hypot(t.geser[0], t.geser[2]) > 30) t.geser = [0, 0, 0, 0];
    }
    t.mentah = kini;
    const habisDitebak = p.tebak;
    p.tebak = false;
    t.lamaTebak = 0;
    const susut = Math.exp(-3 * DT);
    for (const i of [0, 1, 2, 3] as const) t.geser[i] *= susut;
    this.terapkan(p, a.k, c.k, f, dt);
    if (habisDitebak) this.pangkasLap(p);
    k.x = kini[0] + t.geser[0];
    k.y = kini[1] + t.geser[1];
    k.z = kini[2] + t.geser[2];
    k.arah = kini[3] + t.geser[3];
    k.di = this.letak(p, a.k, Math.hypot(k.x - asal[0], k.z - asal[2]) > 6);
    k.medan = this.r.barang?.medan(p) ?? medanDi(this.r.jalur, k.di);
    p.lebih = p.cek > 0 && p.total === null ? (Math.max(0, laju(k)) * this.tunda) / 1000 : 0;
  }
  private letak(p: Peserta, d: Keadaan, jauh: boolean) {
    const j = this.r.jalur;
    const k = p.kart;
    if (!jauh) return j.proyeksi(k.x, k.z, k.di, k.larang);
    const r = j.semua[d[11]!] ? d[11]! : 0;
    const u = j.semua[r]!;
    return j.proyeksi(k.x, k.z, { r, i: Math.min(u.n - 1, Math.max(0, Math.round(d[12]! / u.jarak))), s: d[12]!, d: 0, maju: j.maju(r, d[12]!) });
  }
  private terapkan(p: Peserta, a: Keadaan, c: Keadaan, f: number, dt: number) {
    const k = p.kart;
    const tanda = a[7]!;
    const ada = (x: number) => (tanda & x) !== 0;
    const J = this.r.jalur.T;
    [k.x, k.y, k.z, k.arah] = [a[0]!, a[1]!, a[2]!, a[3]!];
    k.vx = a[4]! + (c[4]! - a[4]!) * f;
    k.vz = a[5]! + (c[5]! - a[5]!) * f;
    k.setir = a[6]!;
    if (a === c) k.di = this.letak(p, a, true);
    k.udara = ada(T.udara);
    k.vy = k.udara ? (c[1]! - a[1]!) / dt : 0;
    k.gaya = ada(T.gaya);
    k.boost = ada(T.boost) ? 0.2 : 0;
    k.boostKali = 1.2;
    k.licin = ada(T.licin) ? 0.1 : 0;
    k.kebal = ada(T.kebal) ? 0.1 : 0;
    k.camar = ada(T.camar) ? 0.1 : 0;
    k.pusing = ada(T.pusing) ? (k.pusing > 0 ? Math.max(0.02, k.pusing - DT) : 1) : 0;
    k.drift = ada(T.kanan) ? 1 : ada(T.kiri) ? -1 : 0;
    k.isiDrift = ada(T.drift2) ? J.driftBesar + 0.01 : ada(T.drift1) ? J.driftKecil + 0.01 : 0;
    p.tudung = ada(T.tudung) ? 3 : 0;
    p.sambal = ada(T.sambal) ? 0.2 : 0;
    p.slot = bacaSlot(a[10]!);
    if (p.total === null) { p.cek = a[8]!; this.lengkapiLap(p); }
  }
  /** Lap yang kabarnya belum sampai diisi perkiraan. Angka aslinya menyusul dari pengirim. */
  private lengkapiLap(p: Peserta) {
    const n = Math.min(this.r.data.lap, Math.floor((p.cek - 1) / this.r.data.cekpoin)) - p.lap.length;
    if (n <= 0) return;
    const kini = Math.round(this.r.waktu * 1000);
    const satu = Math.max(1000, Math.round((kini - p.lapMulai) / n));
    for (let i = 0; i < n; i++) p.lap.push(satu);
    p.lapMulai += satu * n;
  }

  /** Tebakan bisa lebih cepat dari aslinya. Lap yang belum benar-benar selesai dibuang. */
  private pangkasLap(p: Peserta) {
    const n = Math.max(0, Math.floor((p.cek - 1) / this.r.data.cekpoin));
    if (p.total !== null || p.lap.length <= n) return;
    p.lap.length = n;
    p.lapMulai = p.lap.reduce((a, b) => a + b, 0);
  }

  // ---- Keluar ----

  /** Panggil tiap frame. Posisi dikirim 15 kali per detik. */
  kirimBerkala() {
    const t = this.jam();
    if (!this.siap || this.menyusul) return;
    const { r } = this;
    if (t - this.kirimTerakhir >= KIRIM) {
      this.kirimTerakhir = t;
      const isi: PaketPos = { w: Math.round(r.waktu * 1000), k: sandi(r, this.aku) };
      if (this.host === this.slot) isi.b = this.bot.map((p) => sandi(r, p));
      this.kirim("pos", isi);
    }
    // Lap diulang sampai server mengakuinya, jadi finish tidak hilang walau koneksi sedang putus.
    for (const p of [this.aku, ...(this.host === this.slot ? this.bot : [])]) {
      if (p.lap.length <= (this.lapSah.get(p.id) ?? 0)) continue;
      const tadi = this.lapDikirim.get(p.id);
      const kali = tadi?.n === p.lap.length ? tadi.kali : 0;
      if (kali > 12 || (kali > 0 && t - tadi!.saat < 1.5)) continue;
      this.lapDikirim.set(p.id, { n: p.lap.length, saat: t, kali: kali + 1 });
      this.kirim("lap", { id: p.id, lap: p.lap });
    }
  }
}
