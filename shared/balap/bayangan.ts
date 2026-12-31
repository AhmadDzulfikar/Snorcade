import { type Look, lookSah } from "../look";
import type { Balapan, Peserta } from "./balapan";
import { selisihSudut } from "./jalur";
import { DT, tingkatDrift } from "./kart";
import { DATA_PETA, VERSI_TREK } from "./lintasan";
import { LAWAN } from "./supir";

/**
 * Rekaman satu kart, untuk Ghost dan Kejar Waktu. Tanpa gambar dan tanpa browser.
 * Ghost bukan peserta: dia tidak pernah masuk ke `Balapan`, jadi tidak mungkin mengubah posisi, tabrakan, atau waktu siapa pun.
 */

/** Satu titik setiap 4 langkah simulasi, jadi 15 kali per detik. */
const TIAP = 4;
export const JEDA_TITIK = TIAP * DT * 1000;
/** x, y, z, arah (masing-masing 2 byte), kemiringan, dan tanda (1 byte). */
const BYTE = 10;
/** Rekaman yang sudah menjadi teks tidak boleh lebih dari ini. */
export const MAKS_REKAMAN = 64 * 1024;
const T = { kanan: 1, kiri: 2, boost: 4, udara: 8, gaya: 16, camar: 32, drift1: 64, drift2: 128 } as const;

/** Yang dibutuhkan untuk menggambar pembalapnya lagi. */
export interface RupaBayangan { /** Nomor bot di LAWAN, atau null kalau orang. */ bot: string | null; look: Look | null; warna: number; bentuk: number }
export interface Rekaman {
  /** Versi trek dan fisika. Rekaman dari versi lain dibuang. */ v: number;
  peta: 0 | 1;
  /** Id pesertanya, misalnya "p0" atau "oyen". */ id: string;
  nama: string;
  /** Waktu total, atau waktu satu lap untuk Kejar Waktu. */ ms: number;
  lap: number[];
  tgl: number;
  /** Milidetik dari GO sampai titik pertama. */ awal: number;
  rupa: RupaBayangan;
  data: string;
}

// ---- Merekam ----

const ALFABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function keTeks(b: Uint8Array): string {
  let s = "";
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i]! << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    s += ALFABET[n >> 18]! + ALFABET[(n >> 12) & 63]! + (i + 1 < b.length ? ALFABET[(n >> 6) & 63]! : "=") + (i + 2 < b.length ? ALFABET[n & 63]! : "=");
  }
  return s;
}
const NILAI = new Map([...ALFABET].map((h, i) => [h.charCodeAt(0), i]));
export function dariTeks(s: string): Uint8Array | null {
  if (s.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
  const isi = s.replace(/=+$/, "");
  const b = new Uint8Array(Math.floor((isi.length * 3) / 4));
  let k = 0;
  for (let i = 0; i < isi.length; i += 4) {
    const h = [0, 1, 2, 3].map((j) => NILAI.get(isi.charCodeAt(i + j)) ?? 0);
    const n = (h[0]! << 18) | (h[1]! << 12) | (h[2]! << 6) | h[3]!;
    for (const g of [16, 8, 0]) if (k < b.length) b[k++] = (n >> g) & 255;
  }
  return b;
}
const jepit = (n: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(n)));

/** Pita yang memanjang sendiri. */
class Pita {
  private isi = new DataView(new ArrayBuffer(BYTE * 1024));
  n = 0;
  catat(b: Balapan, p: Peserta) {
    if (this.n * BYTE >= this.isi.byteLength) { const baru = new Uint8Array(this.isi.byteLength * 2); baru.set(new Uint8Array(this.isi.buffer)); this.isi = new DataView(baru.buffer); }
    const k = p.kart;
    const o = this.n++ * BYTE;
    const v = Math.hypot(k.vx, k.vz);
    const lereng = k.udara ? k.vy / Math.max(6, v) : b.jalur.semua[k.di.r]!.lereng[k.di.i]!;
    const t = tingkatDrift(k, b.jalur);
    this.isi.setInt16(o, jepit(k.x * 64, -32767, 32767));
    this.isi.setInt16(o + 2, jepit(k.y * 256, -32767, 32767));
    this.isi.setInt16(o + 4, jepit(k.z * 64, -32767, 32767));
    this.isi.setInt16(o + 6, jepit((selisihSudut(k.arah, 0) / Math.PI) * 32767, -32767, 32767));
    this.isi.setInt8(o + 8, jepit(lereng * 127, -127, 127));
    this.isi.setUint8(o + 9, (k.drift > 0 ? T.kanan : k.drift < 0 ? T.kiri : 0) | (k.boost > 0 ? T.boost : 0) | (k.udara ? T.udara : 0) | (k.gaya ? T.gaya : 0) | (k.camar > 0 ? T.camar : 0) | (t === 1 ? T.drift1 : t === 2 ? T.drift2 : 0));
  }
  teks() { return keTeks(new Uint8Array(this.isi.buffer, 0, this.n * BYTE)); }
}

/**
 * Merekam semua pembalap yang dihitung di perangkat ini selama balapan.
 * Yang datang dari jaringan tidak direkam, supaya gerakannya tetap mulus.
 */
export class Perekam {
  private pita = new Map<string, Pita>();
  /** Pernah tidak dihitung di sini, atau waktunya sempat melompat. Rekamannya tidak utuh lagi. */
  private rusak = new Set<string>();
  private tutup = new Set<string>();
  private lalu = -1;
  private hitung = 0;
  private awal = 0;
  constructor(private b: Balapan) {}

  /** Panggil sesudah tiap langkah balapan. Hanya membaca, tidak pernah mengubah apa pun. */
  langkah() {
    const { b } = this;
    if (b.waktu < 0) { this.lalu = b.waktu; return; }
    const lompat = Math.abs(b.waktu - this.lalu - DT) > DT * 0.6;
    if (this.pita.size === 0) this.awal = Math.round(b.waktu * 1000);
    // Baru masuk di tengah balapan, misalnya setelah refresh.
    if (lompat || (this.pita.size === 0 && b.waktu > DT * 1.5)) for (const p of b.peserta) this.rusak.add(p.id);
    this.lalu = b.waktu;
    const titik = this.hitung++ % TIAP === 0;
    for (const p of b.peserta) {
      if ((!p.lokal || p.tebak) && !this.tutup.has(p.id)) this.rusak.add(p.id);
      const pita = this.pita.get(p.id) ?? this.pita.set(p.id, new Pita()).get(p.id)!;
      if (!titik || this.tutup.has(p.id) || this.rusak.has(p.id)) continue;
      pita.catat(b, p);
      // Satu titik sesudah garis finish ikut disimpan, supaya finish-nya tepat.
      if (p.total !== null) this.tutup.add(p.id);
    }
  }
  /** Rekaman satu pembalap yang benar-benar melewati garis finish. Null kalau rekamannya tidak utuh. */
  ambil(id: string, o: { peta: 0 | 1; rupa: RupaBayangan; tgl: number }): Rekaman | null {
    const p = this.b.peserta.find((x) => x.id === id);
    const pita = this.pita.get(id);
    if (!p || !pita || this.rusak.has(id) || p.total === null || p.perkiraan || !this.tutup.has(id)) return null;
    return { v: VERSI_TREK, peta: o.peta, id, nama: p.nama, ms: p.total, lap: [...p.lap], tgl: o.tgl, awal: this.awal, rupa: o.rupa, data: pita.teks() };
  }
}
/** Merekam lap demi lap untuk Kejar Waktu. */
export class PerekamLap {
  private pita = new Pita();
  private hitung = 0;
  private lap = 0;
  private awal = 0;
  constructor(private b: Balapan, private p: Peserta) {}
  /** Mengembalikan rekaman setiap kali satu lap selesai. */
  langkah(o: { peta: 0 | 1; rupa: RupaBayangan; tgl: number }): Rekaman | null {
    const { b, p } = this;
    if (b.waktu < 0) return null;
    if (this.hitung === 0) this.awal = Math.max(0, Math.round(b.waktu * 1000) - p.lapMulai);
    if (this.hitung++ % TIAP === 0) this.pita.catat(b, p);
    if (p.lap.length <= this.lap) return null;
    this.lap = p.lap.length;
    // Titik terakhir tepat di garis, walau bukan gilirannya.
    while ((this.pita.n - 1) * JEDA_TITIK + this.awal < p.lap.at(-1)!) this.pita.catat(b, p);
    const ms = p.lap.at(-1)!;
    const jadi: Rekaman = { v: VERSI_TREK, peta: o.peta, id: p.id, nama: p.nama, ms, lap: [ms], tgl: o.tgl, awal: this.awal, rupa: o.rupa, data: this.pita.teks() };
    this.pita = new Pita();
    this.hitung = 0;
    return jadi;
  }
}
/** Pembalap dengan waktu total tercepat, bot ikut dihitung. Waktu perkiraan tidak pernah dipakai. */
export function tercepat<X extends { id: string; total: number | null; perkiraan: boolean }>(baris: readonly X[]): X | null {
  return baris.reduce<X | null>((a, b) => (b.total === null || b.perkiraan || (a && a.total! <= b.total) ? a : b), null);
}

// ---- Memeriksa ----

const bulat = (x: unknown, a: number, b: number): x is number => typeof x === "number" && Number.isInteger(x) && x >= a && x <= b;
/** Rekaman dari penyimpanan atau dari pemain lain. Yang rusak, terlalu besar, atau dari versi trek lama menghasilkan null. */
export function periksaRekaman(x: unknown, o: { lapSaja?: boolean } = {}): Rekaman | null {
  if (typeof x !== "object" || x === null) return null;
  const r = x as Partial<Record<keyof Rekaman, unknown>>;
  if (r.v !== VERSI_TREK || (r.peta !== 0 && r.peta !== 1) || typeof r.data !== "string" || r.data.length > MAKS_REKAMAN) return null;
  const data = DATA_PETA[r.peta]!;
  if (typeof r.id !== "string" || !/^[a-z0-9]{1,8}$/.test(r.id) || typeof r.nama !== "string" || !r.nama.trim() || r.nama.length > 60) return null;
  const n = o.lapSaja ? 1 : data.lap;
  if (!bulat(r.ms, data.lapMin * n, 15 * 60_000) || !bulat(r.awal, 0, 200) || typeof r.tgl !== "number" || !Number.isFinite(r.tgl) || r.tgl < 0) return null;
  if (!Array.isArray(r.lap) || r.lap.length !== n || !r.lap.every((l) => bulat(l, data.lapMin, 15 * 60_000)) || Math.abs(r.lap.reduce((a: number, b: number) => a + b, 0) - r.ms) > 5) return null;
  const u = r.rupa as Partial<RupaBayangan> | null | undefined;
  if (typeof u !== "object" || u === null || !bulat(u.warna, 0, 15) || !bulat(u.bentuk, 0, 7)) return null;
  if (u.bot === null ? !lookSah(u.look) : !LAWAN.some((l) => l.id === u.bot)) return null;
  const b = dariTeks(r.data);
  if (!b || b.length % BYTE || b.length < BYTE * 2) return null;
  // Panjangnya harus cocok dengan waktunya, dan tidak ada yang meloncat jauh.
  const akhir = (b.length / BYTE - 1) * JEDA_TITIK + r.awal;
  if (akhir < r.ms - 1 || akhir > r.ms + JEDA_TITIK * 2) return null;
  const d = new DataView(b.buffer, b.byteOffset, b.length);
  for (let i = BYTE; i < b.length; i += BYTE) {
    const jauh = Math.hypot(d.getInt16(i) - d.getInt16(i - BYTE), d.getInt16(i + 4) - d.getInt16(i + 4 - BYTE)) / 64;
    // Tombol R bisa memindahkan kart sampai 45 meter.
    if (jauh > 60 || Math.abs(d.getInt16(i + 2)) > 100 * 256) return null;
  }
  return { v: r.v, peta: r.peta, id: r.id, nama: r.nama.trim(), ms: r.ms, lap: [...r.lap] as number[], tgl: r.tgl, awal: r.awal, rupa: { bot: u.bot ?? null, look: u.bot ? null : u.look!, warna: u.warna, bentuk: u.bentuk }, data: r.data };
}

// ---- Memutar ----

export interface SikapBayangan { x: number; y: number; z: number; arah: number; lereng: number; v: number; drift: -1 | 0 | 1; tingkat: 0 | 1 | 2; boost: boolean; udara: boolean; gaya: boolean; camar: boolean; /** Sudah melewati garis finish. */ selesai: boolean }
const lengkung = (a: number, b: number, c: number, d: number, f: number) => b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));

export class Pemutar {
  private d: DataView;
  private n: number;
  constructor(readonly r: Rekaman) {
    const b = dariTeks(r.data)!;
    this.d = new DataView(b.buffer, b.byteOffset, b.length);
    this.n = b.length / BYTE;
  }
  private ambil(i: number, o: number) { return this.d.getInt16(Math.min(this.n - 1, Math.max(0, i)) * BYTE + o); }
  /** Keadaan pada `ms` milidetik setelah GO. Dihaluskan di antara titik, jadi sama di semua fps. */
  pada(ms: number): SikapBayangan {
    const t = Math.min(this.r.ms, Math.max(0, ms));
    const g = Math.max(0, (t - this.r.awal) / JEDA_TITIK);
    const i = Math.min(this.n - 1, Math.floor(g));
    const f = Math.min(1, g - i);
    const tanda = this.d.getUint8(i * BYTE + 9);
    const ada = (x: number) => (tanda & x) !== 0;
    const pindah = Math.hypot(this.ambil(i + 1, 0) - this.ambil(i, 0), this.ambil(i + 1, 4) - this.ambil(i, 4)) / 64;
    // Diangkat burung camar: cukup lurus. Dipindah dengan tombol R: langsung pindah.
    const halus = (o: number, skala: number) => (pindah > 5 ? this.ambil(i, o) : ada(T.camar) || Math.hypot(this.ambil(i + 2, 0) - this.ambil(i - 1, 0), this.ambil(i + 2, 4) - this.ambil(i - 1, 4)) / 64 > 15 ? this.ambil(i, o) + (this.ambil(i + 1, o) - this.ambil(i, o)) * f : lengkung(this.ambil(i - 1, o), this.ambil(i, o), this.ambil(i + 1, o), this.ambil(i + 2, o), f)) / skala;
    const a = (this.ambil(i, 6) / 32767) * Math.PI;
    const b = (this.ambil(i + 1, 6) / 32767) * Math.PI;
    const v = pindah > 5 ? 0 : (pindah / JEDA_TITIK) * 1000;
    return { x: halus(0, 64), y: halus(2, 256), z: halus(4, 64), arah: a + selisihSudut(b, a) * f, lereng: this.d.getInt8(i * BYTE + 8) / 127, v, drift: ada(T.kanan) ? 1 : ada(T.kiri) ? -1 : 0, tingkat: ada(T.drift2) ? 2 : ada(T.drift1) ? 1 : 0, boost: ada(T.boost), udara: ada(T.udara), gaya: ada(T.gaya), camar: ada(T.camar), selesai: ms >= this.r.ms };
  }
  /** Jam Ghost saat melewati garis lap ke-n, dalam milidetik setelah GO. */
  saatLap(n: number) { return this.r.lap.slice(0, n).reduce((a, b) => a + b, 0); }
}

// ---- Mengirim ----

/** Pesan ke server dibatasi 16 KB, jadi rekamannya dikirim berpotong-potong. */
export const ISI_POTONG = 12_800;
export const MAKS_POTONG = 6;
export interface Potongan { ke: number; dari: number; isi: string }
export function pecahRekaman(r: Rekaman): Potongan[] {
  const s = JSON.stringify(r);
  const n = Math.ceil(s.length / ISI_POTONG);
  return n > MAKS_POTONG ? [] : Array.from({ length: n }, (_, i) => ({ ke: i, dari: n, isi: s.slice(i * ISI_POTONG, (i + 1) * ISI_POTONG) }));
}
/** Menyatukan potongan yang datang berurutan. Potongan yang janggal membuang semuanya. */
export class Penyatu {
  private isi: string[] = [];
  terima(x: unknown): Rekaman | null {
    const p = x as Partial<Potongan> | null;
    if (typeof p !== "object" || p === null || !bulat(p.dari, 1, MAKS_POTONG) || !bulat(p.ke, 0, p.dari - 1) || typeof p.isi !== "string" || p.isi.length > ISI_POTONG) { this.isi = []; return null; }
    if (p.ke === 0) this.isi = [];
    if (p.ke !== this.isi.length) { this.isi = []; return null; }
    this.isi.push(p.isi);
    if (this.isi.length < p.dari) return null;
    const s = this.isi.join("");
    this.isi = [];
    try { return periksaRekaman(JSON.parse(s)); } catch { return null; }
  }
}
/** Selisih waktu untuk dibaca: "-1.2 dtk" berarti kita lebih cepat. */
export const selisihTeks = (ms: number) => `${ms < 0 ? "-" : "+"}${(Math.abs(ms) / 1000).toFixed(1)} dtk`;

// ---- Mengganti dan menyamakan ----

export interface BahanGhost {
  peta: 0 | 1;
  rupa: (p: Peserta) => RupaBayangan;
  /** Jam server, supaya tanggalnya sama di dua laptop. */ sekarang: () => number;
  /** Null kalau main sendiri. */ kirim: ((tipe: string, isi: unknown) => void) | null;
  baca: () => Rekaman | null;
  simpan: (r: Rekaman) => void;
  /** Ghost yang lebih baru datang dari pasangan sebelum balapannya selesai. */ onSama?: (r: Rekaman) => void;
}
/**
 * Mengurus Ghost satu balapan: merekam, menyamakan dengan pasangan di awal, dan menggantinya di akhir.
 * Yang disimpan selalu pembalap tercepat dari balapan terakhir, walau dia lebih lambat dari Ghost sebelumnya.
 */
export class UrusGhost {
  private perekam: Perekam;
  private satu = new Penyatu();
  /** Pembalap tercepat balapan ini, setelah hasilnya keluar. */ private tunggu: { id: string; ms: number } | null = null;
  private sudah = false;
  constructor(private b: Balapan, private o: BahanGhost) { this.perekam = new Perekam(b); }
  langkah() { this.perekam.langkah(); }
  /** Kabarkan tanggal Ghost kita. Yang lebih baru nanti mengirim rekamannya. */
  mulai() { this.o.kirim?.("punyaGhost", { tgl: this.o.baca()?.tgl ?? null }); }
  terima(tipe: string, isi: unknown) {
    const { o } = this;
    const punyaku = o.baca();
    // Mulai dari tiga orang, server yang membandingkan tanggalnya, lalu meminta satu orang saja mengirim.
    if (tipe === "mintaGhost") { if (punyaku) this.siarkan(punyaku); return; }
    if (tipe === "punyaGhost") {
      const dia = (isi as { tgl?: unknown } | null)?.tgl ?? null;
      if (punyaku && (typeof dia !== "number" || punyaku.tgl > dia)) this.siarkan(punyaku);
      else if (typeof dia === "number" && dia !== punyaku?.tgl) this.mulai();
    } else if (tipe === "rekaman") {
      const x = this.satu.terima(isi);
      if (!x || x.peta !== o.peta) return;
      if (this.tunggu) { if (!this.sudah && x.id === this.tunggu.id && x.ms === this.tunggu.ms) { this.sudah = true; o.simpan(x); } return; }
      if (x.tgl <= (punyaku?.tgl ?? -1)) return;
      o.simpan(x);
      o.onSama?.(x);
    }
  }
  /** Hasilnya keluar. Laptop yang menghitung juaranya menyimpan rekamannya dan mengirimnya ke pasangan. */
  selesai(baris: readonly { id: string; total: number | null; perkiraan: boolean }[]) {
    if (this.tunggu) return;
    const cepat = tercepat(baris);
    const p = cepat && this.b.peserta.find((x) => x.id === cepat.id);
    if (!cepat || !p) return;
    this.tunggu = { id: cepat.id, ms: cepat.total! };
    const x = this.perekam.ambil(cepat.id, { peta: this.o.peta, rupa: this.o.rupa(p), tgl: Math.round(this.o.sekarang()) });
    if (!x) return;
    this.sudah = true;
    this.o.simpan(x);
    this.siarkan(x);
  }
  private siarkan(r: Rekaman) { if (this.o.kirim) for (const x of pecahRekaman(r)) this.o.kirim("rekaman", x); }
}
