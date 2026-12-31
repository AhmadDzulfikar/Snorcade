import { type Conn, RoomCore } from "../../server/core";
import type { HasilBalap } from "../../server/games/balap";
import { Balapan, DIAM } from "../../shared/balap/balapan";
import type { KejadianItem } from "../../shared/balap/barang";
import { Bareng, ID_ORANG, type KabarBareng, pesertaBareng } from "../../shared/balap/bareng";
import { type Rekaman, UrusGhost } from "../../shared/balap/bayangan";
import { DT, type Setir } from "../../shared/balap/kart";
import { bacaBawaan, bacaOpsi, DATA_PETA, gabungBawaan } from "../../shared/balap/lintasan";
import { acakDari, LAWAN, Supir } from "../../shared/balap/supir";
import { lookAcak } from "../../shared/look";
import { type ClientMsg, PROTOCOL_VERSION, type ServerMsg, type Sesi, type Pid } from "../../shared/protocol";

/** Server asli, dua sampai enam pemain, dan jaringan buatan. Jamnya palsu, jadi balapan 3 menit selesai dalam beberapa detik. */
export class Dunia {
  now = 1_700_000_000_000;
  core = new RoomCore(() => this.now);
  private antre: { t: number; n: number; f: () => void }[] = [];
  private nomor = 0;
  private timer = Infinity;
  readonly rnd: () => number;
  constructor(seed: number, readonly delay = 150, readonly jitter = 40) { this.rnd = acakDari(seed); }

  nanti(ms: number, f: () => void) {
    const e = { t: this.now + ms, n: this.nomor++, f };
    let i = this.antre.length;
    while (i > 0 && (this.antre[i - 1]!.t > e.t)) i--;
    this.antre.splice(i, 0, e);
  }
  private siram = false;
  /** Sama dengan jadwal di Durable Object. */
  jadwalkan() {
    const s = this.siram ? null : this.core.siramLagi();
    if (s !== null) { this.siram = true; this.nanti(Math.max(4, s - this.now), () => { this.siram = false; this.core.siram(); this.jadwalkan(); }); }
    const t = this.core.berikutnya();
    if (t === null || this.timer <= t) return;
    const jatuh = Math.max(this.now + 250, t);
    this.timer = t;
    this.nanti(jatuh - this.now, () => { if (this.timer !== t) return; this.timer = Infinity; this.core.detak(); this.jadwalkan(); });
  }
  maju(ms: number) {
    const akhir = this.now + ms;
    while (this.antre.length && this.antre[0]!.t <= akhir) { const e = this.antre.shift()!; this.now = Math.max(this.now, e.t); e.f(); }
    this.now = akhir;
  }
  sampai(syarat: () => boolean, maksDetik: number) {
    const batas = this.now + maksDetik * 1000;
    while (!syarat()) { if (this.now > batas) throw new Error("terlalu lama"); this.maju(50); }
  }
}

export interface CatatanGerak { w: number; id: string; x: number; z: number; y: number; loncat: number }
export class Klien {
  /** Kursi di mesinnya. */ slot = 0;
  private pid: Pid = 0;
  sesi: Sesi | null = null;
  bareng: Bareng | null = null;
  r: Balapan | null = null;
  mulaiAt = 0;
  beku = false;
  hasil: HasilBalap | null = null;
  kabar: KabarBareng[] = [];
  /** Kejadian item yang tampil di layar ini. */
  item: (KejadianItem & { w: number })[] = [];
  /** Loncatan gambar terbesar tiap kart dari jaringan, dalam meter per langkah di luar gerak wajarnya. */
  loncat: { id: string; w: number; m: number }[] = [];
  /** Posisi kart yang dihitung layar ini, per langkah balapan. */
  asli = new Map<string, { x: number; z: number }>();
  /** Posisi kart dari jaringan yang ditampilkan, dan waktu aslinya yang seharusnya. */
  tampil: { id: string; w: number; n: number; x: number; z: number }[] = [];
  host: number[] = [];
  /** Banyaknya pesan posisi yang diterima dan dikirim. */ posMasuk = 0;
  posKeluar = 0;
  /** Kabar untuk yang menunggu di Garasi. */ tonton: { lap: number; dari: number } | null = null;
  /** Semua pesan game selain posisi. */ pesan: { tipe: string; isi: unknown }[] = [];
  /** Ghost di "browser" klien ini, dan yang sempat dipakai balapan berjalan. */
  ghost: Rekaman | null = null;
  ghostDipakai: Rekaman | null = null;
  private urus: UrusGhost | null = null;
  private conn: Conn | null = null;
  private tibaTerakhir = [0, 0];
  get nomor() { return this.pid; }
  private supir: Supir | null = null;
  private sejak = 0;
  galat: string[] = [];
  /** Waktu balapan saat air dan sirip mulai bergerak di layar ini. */
  pulau: { air: number | null; sirip: number | null; tanda: number[] } = { air: null, sirip: null, tanda: [] };
  /** Mengambil alih setir di tes. */
  kemudi: ((k: Klien) => Setir) | null = null;

  constructor(private d: Dunia, private id: string, private o: { fps?: number; muat?: number; salahJam?: number; tingkat?: 0 | 1 | 2; ghost?: Rekaman | null; nama?: string; /** Nomor jurus, dan kapan ditekan. */ jurus?: number; jurusPada?: number } = {}) { this.ghost = o.ghost ?? null; this.bingkai(); }

  /** Jam server menurut klien ini, dengan sedikit salah taksir. */
  private jam = () => (this.d.now + (this.o.salahJam ?? 0) - this.mulaiAt) / 1000;

  sambung() {
    const conn: Conn = { send: (s) => this.antar(0, () => { if (this.conn === conn) this.terima(JSON.parse(String(s)) as ServerMsg); }), close: () => {} };
    this.conn = conn;
    this.d.core.buka(conn);
    this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: this.id.repeat(32), profile: { name: this.id, look: lookAcak("cowok", () => 0.5) } });
    return this;
  }
  /** Putus mendadak. Server baru tahu setelah `sadar` milidetik. */
  putus(sadar = 100) { const c = this.conn!; this.conn = null; this.d.nanti(sadar, () => { this.d.core.tutup(c); this.d.jadwalkan(); }); }
  /** Refresh halaman: semua isi memori hilang, hanya ID rahasia yang tersisa. */
  refresh(sadar = 100) { this.putus(sadar); this.bareng = null; this.r = null; this.sesi = null; }

  private antar(arah: 0 | 1, f: () => void) {
    // WebSocket selalu berurutan, jadi paket yang telat menahan yang di belakangnya.
    const { d } = this;
    const t = Math.max(this.tibaTerakhir[arah]!, d.now + d.delay / 2 + d.rnd() * d.jitter);
    this.tibaTerakhir[arah] = t;
    d.nanti(t - d.now, f);
  }
  kirim(m: ClientMsg) {
    const c = this.conn;
    if (!c) return;
    const s = JSON.stringify(m);
    if (m.t === "game" && m.tipe === "pos") this.posKeluar++;
    this.antar(1, () => { if (this.conn !== c) return; this.d.core.pesan(c, s); this.d.jadwalkan(); });
  }
  private terima(m: ServerMsg) {
    if (m.t === "error") this.galat.push(m.kode);
    if (m.t === "halo") {
      this.pid = m.kamu;
      for (const s of m.sesi) this.terimaSesi(s);
      this.bareng?.sambung();
    } else if (m.t === "sesi") this.terimaSesi(m.sesi);
    else if (m.t === "game") {
      if (m.tipe !== "pos" && m.tipe !== "pos2") this.pesan.push({ tipe: m.tipe, isi: m.isi }); else this.posMasuk++;
      if (m.tipe === "tonton") this.tonton = m.isi as { lap: number; dari: number };
      if (m.tipe === "host") this.host.push((m.isi as { slot: number }).slot); this.bareng?.terima(m.tipe, m.isi, m.dari); this.urus?.terima(m.tipe, m.isi); }
  }
  private terimaSesi(s: Sesi) {
    const tadi = this.sesi?.status;
    this.sesi = s;
    if (s.pemain.includes(this.pid)) this.slot = s.pemain.indexOf(this.pid);
    this.mulaiAt = s.mulaiAt;
    if (s.status === "result" && !this.hasil) { this.hasil = s.hasil as HasilBalap; this.urus?.selesai(this.hasil.urutan); }
    if (!s.ikut[this.slot]) return;
    if ((s.status === "countdown" && tadi !== "countdown") || (s.status === "playing" && !this.bareng)) this.d.nanti(this.o.muat ?? 900, () => this.mulai());
  }
  private mulai() {
    const s = this.sesi;
    if (!s || this.bareng) return;
    const r = new Balapan(DATA_PETA[bacaOpsi(s.opsi).peta]!, pesertaBareng(s.seed, s.opsi, this.slot, s.ikut.flatMap((v, k) => (v ? [{ kursi: k, nama: "abcdef"[k]!, jurus: bacaBawaan(s.bawaan[k]!).jurus }] : []))), Math.max(3.2, -this.jam()), s.seed);
    this.r = r;
    this.supir = new Supir(LAWAN[this.slot]!, this.o.tingkat ?? 1, acakDari(s.seed + this.slot));
    this.bareng = new Bareng(r, this.slot, (tipe, isi) => this.kirim({ t: "game", tipe, isi }), this.jam);
    this.bareng.onKabar = (k) => this.kabar.push(k);
    this.bareng.sudahMuat();
    const orang = (id: string) => ID_ORANG.includes(id);
    this.ghostDipakai = this.ghost;
    this.urus = new UrusGhost(r, { peta: bacaOpsi(s.opsi).peta, rupa: (p) => ({ bot: orang(p.id) ? null : p.id, look: orang(p.id) ? lookAcak("cowok", () => 0.5) : null, warna: 1, bentuk: 0 }), sekarang: () => this.d.now, kirim: (tipe, isi) => this.kirim({ t: "game", tipe, isi }), baca: () => this.ghost, simpan: (x) => { this.ghost = x; }, onSama: (x) => { this.ghostDipakai = x; } });
    this.urus.mulai();
  }
  private setir(): Setir {
    const p = this.bareng!.aku;
    if (this.r!.waktu < 0.2 || p.total !== null) return DIAM;
    if (this.kemudi) return this.kemudi(this);
    return { ...this.supir!.putuskan(p.kart, this.r!.jalur, DT, [], 0, false), item: p.sejakItem > 1.5 && p.slot.length > 0, jurus: this.o.jurusPada !== undefined && this.r!.waktu >= this.o.jurusPada && !p.jurusSudah };
  }
  private bingkai() {
    const { d } = this;
    d.nanti(1000 / (this.o.fps ?? 60), () => this.bingkai());
    // WebSocket tetap hidup walau layarnya beku.
    if (d.now - this.sejak > 4000) { this.sejak = d.now; this.kirim({ t: "ping", c: 1 }); }
    const { bareng, r } = this;
    if (!bareng || !r || this.beku || this.hasil) return;
    for (let n = bareng.kejar(); n > 0; n--) {
      const tadi = r.peserta.map((p) => ({ x: p.kart.x, z: p.kart.z, v: Math.hypot(p.kart.vx, p.kart.vz), camar: p.kart.camar > 0 }));
      bareng.langkah(this.setir());
      this.urus?.langkah();
      for (const e of r.barang?.kejadian ?? []) this.item.push({ ...e, w: r.waktu });
      if (r.barang) { const g = r.barang; if (g.air() > 0) this.pulau.air ??= r.waktu; if (g.sirip() > 0) this.pulau.sirip ??= r.waktu; const t = g.tanda(); if (t && !this.pulau.tanda[t.ke]) this.pulau.tanda[t.ke] = r.waktu; }
      r.peserta.forEach((p, i) => {
        const a = tadi[i]!;
        const k = p.kart;
        if (p.lokal) { this.asli.set(`${p.id}@${Math.round(r.waktu * 60)}`, { x: k.x, z: k.z }); return; }
        this.tampil.push({ id: p.id, w: r.waktu, n: Math.round((r.waktu - bareng.tundaDari(p) / 1000) * 60), x: k.x, z: k.z });
        if (bareng.menyusul || a.camar || k.camar > 0) return;
        const m = Math.hypot(k.x - a.x, k.z - a.z) - Math.max(a.v, Math.hypot(k.vx, k.vz)) * DT;
        if (m > 0.3) this.loncat.push({ id: p.id, w: r.waktu, m });
      });
    }
    bareng.kirimBerkala();
  }
}

/** Dua pemain masuk room, membuka mesin, dan memasukkan koin. */
export function berdua(seed: number, o: { opsi?: number; a?: ConstructorParameters<typeof Klien>[2]; b?: ConstructorParameters<typeof Klien>[2]; delay?: number; jitter?: number } = {}) {
  const d = new Dunia(seed, o.delay, o.jitter);
  const a = new Klien(d, "a", { salahJam: 25, ...o.a }).sambung();
  d.maju(500);
  const b = new Klien(d, "b", { salahJam: -25, fps: 40, ...o.b }).sambung();
  d.maju(500);
  // Seed balapan dibuat server. Di tes dibuat tetap supaya hasilnya bisa diulang.
  const asli = Math.random;
  const rnd = acakDari(seed);
  for (const x of [a, b]) x.kirim({ t: "mesin", id: "balap" });
  d.maju(400);
  a.kirim({ t: "opsi", n: o.opsi ?? 2 });
  d.maju(400);
  for (const [x, y] of [[a, o.a], [b, o.b]] as const) x.kirim({ t: "siap", v: true, bawaan: gabungBawaan({ warna: 0, bentuk: 0, jurus: y?.jurus ?? 0 }) });
  Math.random = rnd;
  d.maju(400);
  Math.random = asli;
  return { d, a, b };
}

type Pilihan = NonNullable<ConstructorParameters<typeof Klien>[2]>;
/** Beberapa pemain masuk room dan membuka mesin balapan. `siap` membuat semuanya, atau yang disebut saja, memasukkan koin. */
export function ramai(seed: number, orang: readonly Pilihan[], o: { opsi?: number; delay?: number; jitter?: number; siap?: readonly number[] } = {}) {
  const d = new Dunia(seed, o.delay, o.jitter);
  const klien = orang.map((x, i) => { const k = new Klien(d, "abcdef"[i]!, { salahJam: ((i * 37) % 61) - 30, fps: [60, 45, 60, 30, 55, 60][i], ...x }).sambung(); d.maju(260); return k; });
  for (const k of klien) { k.kirim({ t: "mesin", id: "balap" }); d.maju(200); }
  klien[0]!.kirim({ t: "opsi", n: o.opsi ?? 2 });
  d.maju(400);
  const siap = o.siap ?? klien.map((_, i) => i);
  const asli = Math.random;
  Math.random = acakDari(seed);
  for (const i of siap) klien[i]!.kirim({ t: "siap", v: true, bawaan: gabungBawaan({ warna: i, bentuk: 0, jurus: orang[i]!.jurus ?? 0 }) });
  d.maju(400);
  Math.random = asli;
  return { d, klien };
}

/** Selisih antara yang ditampilkan satu layar dan yang dihitung layar satunya pada waktu yang sama, urut dari kecil. */
export function selisihLayar(penonton: Klien, asal: Klien, dari = 1, sampai = Infinity): number[] {
  const m: number[] = [];
  for (const t of penonton.tampil) { if (t.w < dari || t.w > sampai) continue; const q = asal.asli.get(`${t.id}@${t.n}`); if (q) m.push(Math.hypot(t.x - q.x, t.z - q.z)); }
  return m.sort((x, y) => x - y);
}
