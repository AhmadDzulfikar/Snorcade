import { KURSI_FOTO } from "../../../shared/foto";
import { keAdegan, type Orang } from "../adegan";
import type { MukaTerukur } from "../otak/potong";
import type { TanganMentah, WajahMentah } from "../otak/pesan";
import { bacaTangan, Tahan, type Tangan } from "./gestur";

export type JenisEfek = "petir" | "pistol" | "love" | "cium" | "konfeti" | "gelembung" | "bintang" | "saranghae" | "berdua";
export type Gaya = "k" | "p";
export type Aksesori = "nil" | "kura" | "koin" | "kacamata" | "katak";
/** Kepala satu orang, dalam pecahan gambar kamera. `r` setengah tinggi muka dibanding tinggi gambar. */
export interface Kepala { x: number; y: number; r: number; miring: number; mulut: [number, number]; /** Hanya dari kotak muka, jadi kemiringannya tidak diketahui. */ kasar?: boolean }
/** Efek yang terus menyala selama gesturnya ditahan. */
export interface Aktif { id: number; j: JenisEfek; o: number; t0: number; t1: number | null; g: Gaya; /** Titik dan arah di gambar kamera, lalu besarnya. */ a: [number, number, number, number, number]; /** Petir: panjangnya di adegan, dan apakah kena. */ p?: number; kena?: number | null }
/** Peluru bintang. Titiknya di adegan, dihitung dari tengah foto. */
export interface Tembak { id: number; o: number; t: number; g: Gaya; x: number; y: number; dx: number; dy: number; s: number; /** Jarak sampai kena, dan arah pantulannya. */ kena: [number, number, number] | null }
export interface Cium { id: number; o: number; t: number; g: Gaya; x: number; y: number; s: number; /** Kunci orang yang dicium. */ ke: number | null; sisi: number; /** Tujuan kalau tidak ada pasangan. */ dx: number; dy: number }
/** Semua yang perlu diketahui untuk menggambar efek satu laptop. Jamnya jam server. */
export interface PaketEfek { t: number; kepala: (Kepala | null)[]; aktif: Aktif[]; tembak: Tembak[]; cium: Cium[]; aks: (Aksesori | null)[]; ag: Gaya }
export const paketKosong = (): PaketEfek => ({ t: 0, kepala: [], aktif: [], tembak: [], cium: [], aks: [], ag: "k" });

export const PUDAR = 400;
export const JEDA_TEMBAK = 300;
export const LAMA_TERBANG = 900;
export const LAMA_JEJAK = 3_000;
const UMUR_TEMBAK = 1_500;
/** Satu orang di adegan. Kunci = slot * 10 + urutan orang di kamera itu. */
export interface Tokoh { kunci: number; x: number; y: number; r: number; miring: number }
export const kunciOrang = (slot: number, o: number) => slot * 10 + o;

export interface Pengaturan { hidup: Partial<Record<JenisEfek, boolean>>; gaya: Partial<Record<JenisEfek, Gaya>>; aks: (Aksesori | null)[]; ag: Gaya }

/** Kepala di gambar kamera menjadi tokoh di adegan. */
export function tokohDari(k: Kepala, kunci: number, o: Orang, sumber: number, aspek: number): Tokoh {
  const [x, y] = keAdegan(o, sumber, aspek, k.x, k.y);
  return { kunci, x: x - aspek / 2, y, r: k.r * o.letak.z, miring: k.miring * (o.mirror ? -1 : 1) * (o.jungkir ? -1 : 1) + (o.jungkir ? Math.PI : 0) };
}
export function arahAdegan(o: Orang, dx: number, dy: number): [number, number] { return [o.mirror ? -dx : dx, o.jungkir ? -dy : dy]; }

/** Sinar dari ujung jari ke badan seseorang: kepala, lalu badan di bawahnya. Mengembalikan jarak atau null. */
export function kenaTokoh(x: number, y: number, dx: number, dy: number, t: Tokoh, maks: number): { d: number; nx: number; ny: number } | null {
  const c = Math.cos(t.miring), s = Math.sin(t.miring);
  let baik: { d: number; nx: number; ny: number } | null = null;
  for (const [ox, oy, rx, ry] of [[0, -0.12 * t.r, t.r * 0.95, t.r * 1.3], [0, t.r * 3.1, t.r * 2.1, t.r * 2.1]] as const) {
    const cx = t.x + ox * c - oy * s, cy = t.y + ox * s + oy * c;
    const [px, py] = [(x - cx) / rx, (y - cy) / ry];
    const [qx, qy] = [dx / rx, dy / ry];
    const A = qx * qx + qy * qy, B = px * qx + py * qy, C = px * px + py * py - 1;
    const D = B * B - A * C;
    if (D < 0) continue;
    const d = C < 0 ? 0 : (-B - Math.sqrt(D)) / A;
    if (d < 0 || d > maks || (baik && baik.d <= d)) continue;
    const [hx, hy] = [(px + qx * d) / rx, (py + qy * d) / ry];
    const n = Math.hypot(hx, hy) || 1;
    baik = { d, nx: hx / n, ny: hy / n };
  }
  return baik;
}

/** Warna baju dan rambut di sekitar satu muka. Dipakai mengenali orangnya lagi setelah bertukar tempat. */
export type Ciri = [number, number, number, number, number, number];
/** Dua orang di satu kamera: siapa yang mana, tetap sama walau mereka bertukar tempat. */
export class Pelacak {
  orang: ({ x: number; y: number; ciri: Ciri | null; t: number } | null)[] = [null, null];
  /** Preview dicermin: yang di kanan kamera terlihat di kiri. Nama pertama selalu orang yang terlihat di kiri. */ cermin = false;
  /** Mengembalikan nomor orang untuk tiap muka, urut sesuai masukan. */
  kenali(m: { x: number; y: number; ciri: Ciri | null }[], t: number): number[] {
    if (!m.length) return [];
    const beda = (a: { x: number; y: number; ciri: Ciri | null }, i: number) => {
      const o = this.orang[i];
      if (!o) return 0.5;
      const lama = Math.min(1, (t - o.t) / 900);
      const jarak = Math.min(1, Math.hypot(a.x - o.x, a.y - o.y) * 2.2) * (1 - lama * 0.8);
      const warna = a.ciri && o.ciri ? Math.min(1, Math.hypot(...a.ciri.map((v, k) => v - o.ciri![k]!)) * 1.6) : 0.4;
      return jarak * 0.62 + warna;
    };
    let hasil: number[];
    if (m.length === 1) hasil = [!this.orang[0] || (this.orang[1] && beda(m[0]!, 1) < beda(m[0]!, 0)) ? (this.orang[0] ? 1 : 0) : 0];
    else if (!this.orang[1]) hasil = (this.orang[0] ? beda(m[0]!, 0) <= beda(m[1]!, 0) : m[0]!.x < m[1]!.x !== this.cermin) ? [0, 1] : [1, 0];
    else hasil = beda(m[0]!, 0) + beda(m[1]!, 1) <= beda(m[0]!, 1) + beda(m[1]!, 0) ? [0, 1] : [1, 0];
    m.slice(0, 2).forEach((x, k) => {
      const i = hasil[k]!;
      const o = this.orang[i];
      // Ciri warna diperbarui pelan, supaya tidak ikut berubah saat dua orang sedang berhimpitan.
      const rapat = m.length > 1 && Math.abs(m[0]!.x - m[1]!.x) < 0.16;
      const ciri = !o?.ciri ? x.ciri : !x.ciri || rapat ? o.ciri : (o.ciri.map((v, n) => v + (x.ciri![n]! - v) * 0.06) as Ciri);
      this.orang[i] = { x: x.x, y: x.y, ciri, t };
    });
    return hasil;
  }
}

export function kepalaDariWajah(w: WajahMentah, aspek: number): Kepala {
  const p = (i: number) => w.titik[i]!;
  const [atas, bawah, kiri, kanan] = [p(10), p(152), p(33), p(263)];
  const mir = Math.atan2(kanan.y - kiri.y, (kanan.x - kiri.x) * aspek);
  return { x: (atas.x + bawah.x) / 2, y: (atas.y + bawah.y) / 2, r: Math.hypot((atas.x - bawah.x) * aspek, atas.y - bawah.y) / 2, miring: mir, mulut: [(p(13).x + p(14).x) / 2, (p(13).y + p(14).y) / 2] };
}
export const kepalaDariMuka = (m: MukaTerukur): Kepala => ({ x: m.x + m.w / 2, y: m.y + m.h * 0.46, r: m.h * 0.62, miring: 0, mulut: [m.x + m.w / 2, m.y + m.h * 0.78], kasar: true });
/** Bibir mengerucut: monyong, tidak menganga, dan tidak sedang tersenyum. */
export const monyong = (w: WajahMentah) => w.kerucut > 0.55 && w.buka < 0.25 && w.senyum < 0.35;

interface Pemicu { tahan: Tahan; aktif: Aktif | null; tangan: Tangan | null; o: number; x: number; y: number; t: number; tembakAt: number; mulutAt: number }

/** Mengubah bacaan tangan dan wajah menjadi daftar efek. Satu per laptop. */
export class Pengamat {
  paket = paketKosong();
  readonly pelacak = new Pelacak();
  private tangan: Pemicu[] = [];
  private cium = [new Tahan(280, 350), new Tahan(280, 350)];
  private ciumLalu = [-1e9, -1e9];
  private love: (Aktif | null)[] = [null, null];
  private nomor = 1;
  /** `slot` membuat nomor efek tiap laptop tidak pernah sama. */
  constructor(private slot: number, readonly atur: Pengaturan) {}
  private id() { return this.nomor++ * KURSI_FOTO + this.slot; }
  private hidup(j: JenisEfek) { return this.atur.hidup[j] === true; }
  private gaya(j: JenisEfek): Gaya { return this.atur.gaya[j] ?? "k"; }

  /** Muka dari pendeteksi ringan, atau dari titik wajah kalau modelnya sedang dipakai. */
  lihatKepala(k: Kepala[], ciri: (Ciri | null)[], t: number) {
    const no = this.pelacak.kenali(k.map((x, i) => ({ x: x.x, y: x.y, ciri: ciri[i] ?? null })), t);
    const baru: (Kepala | null)[] = [null, null];
    k.slice(0, 2).forEach((x, i) => {
      const o = no[i]!;
      const l = this.paket.kepala[o];
      const h = (a: number, b: number) => a + (b - a) * 0.55;
      // Muka yang menoleh hanya terbaca kotaknya. Kemiringan dan ukuran terakhir tetap dipakai.
      if (l && x.kasar && !l.kasar) x = { ...x, r: l.r, miring: l.miring, kasar: false };
      const putar = l ? Math.atan2(Math.sin(x.miring - l.miring), Math.cos(x.miring - l.miring)) : 0;
      baru[o] = l && Math.hypot(l.x - x.x, l.y - x.y) < 0.25 ? { x: h(l.x, x.x), y: h(l.y, x.y), r: h(l.r, x.r), miring: l.miring + putar * 0.55, mulut: [h(l.mulut[0], x.mulut[0]), h(l.mulut[1], x.mulut[1])], kasar: x.kasar } : x;
    });
    // Muka yang tertutup sekejap (menunduk, kena tangan) tidak langsung dianggap hilang.
    for (const o of [0, 1]) if (!baru[o] && this.paket.kepala[o] && t - (this.pelacak.orang[o]?.t ?? 0) < 500) baru[o] = this.paket.kepala[o]!;
    this.paket.kepala = baru;
  }
  /** `sisa`: muka yang terlihat pendeteksi ringan tapi tidak terbaca titiknya, misalnya karena menoleh ke samping. */
  lihatWajah(w: WajahMentah[], aspek: number, ciri: (Ciri | null)[], t: number, adegan: AdeganEfek, sisa: Kepala[] = []) {
    const k = w.map((x) => kepalaDariWajah(x, aspek));
    this.lihatKepala([...k, ...sisa], ciri, t);
    if (!this.hidup("cium")) return;
    w.forEach((x, i) => {
      const o = this.paket.kepala.findIndex((q) => q && Math.hypot(q.x - k[i]!.x, q.y - k[i]!.y) < 0.12);
      if (o < 0) return;
      const tadi = this.cium[o]!.aktif;
      if (this.cium[o]!.perbarui(monyong(x) ? "cium" : null, t) && !tadi && t - this.ciumLalu[o]! > 900) this.lepasCium(o, this.paket.kepala[o]!.mulut, t, adegan);
    });
  }
  private lepasCium(o: number, dari: [number, number], t: number, a: AdeganEfek) {
    this.ciumLalu[o] = t;
    const [X, y] = keAdegan(a.orang, a.sumber, a.aspek, dari[0], dari[1]);
    const x = X - a.aspek / 2;
    const aku = a.tokoh.find((q) => q.kunci === kunciOrang(this.slot, o));
    const lawan = a.tokoh.filter((q) => q.kunci !== kunciOrang(this.slot, o)).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
    this.paket.cium.push({ id: this.id(), o, t, g: this.gaya("cium"), x, y, s: aku?.r ?? 0.15, ke: lawan?.kunci ?? null, sisi: lawan ? Math.sign(x - lawan.x) || 1 : 1, dx: x > 0 ? -0.5 : 0.5, dy: -0.25 });
  }

  lihatTangan(t0: TanganMentah[], aspek: number, t: number, a: AdeganEfek) {
    const semua = t0.map((x) => bacaTangan(x, aspek));
    // Pasangkan tiap tangan dengan yang terlihat sebelumnya, menurut jarak.
    const sisa = new Set(this.tangan);
    for (const h of semua) {
      let p: Pemicu | null = null;
      for (const q of sisa) if (Math.hypot((q.x - h.telapak[0]) * aspek, q.y - h.telapak[1]) < 0.22 && (!p || Math.hypot(q.x - h.telapak[0], q.y - h.telapak[1]) < Math.hypot(p.x - h.telapak[0], p.y - h.telapak[1]))) p = q;
      if (p) sisa.delete(p); else { p = { tahan: new Tahan(), aktif: null, tangan: null, o: 0, x: 0, y: 0, t, tembakAt: 0, mulutAt: 0 }; this.tangan.push(p); }
      Object.assign(p, { tangan: h, x: h.telapak[0], y: h.telapak[1], t });
      // Tangan milik muka terdekat.
      const kp = this.paket.kepala;
      if (!p.aktif) p.o = kp[0] && kp[1] ? (Math.hypot((kp[0].x - h.telapak[0]) * aspek, (kp[0].y - h.telapak[1]) * 0.5) <= Math.hypot((kp[1].x - h.telapak[0]) * aspek, (kp[1].y - h.telapak[1]) * 0.5) ? 0 : 1) : kp[1] ? 1 : 0;
      this.pakai(p, p.tahan.perbarui(this.jenis(h), t) as JenisEfek | null, t, a);
      // Tangan di depan mulut lalu menjauh sambil terbuka: melepas ciuman.
      const k = kp[p.o];
      if (this.hidup("cium") && k) {
        const j = Math.hypot((h.telunjuk[0] - k.mulut[0]) * aspek, h.telunjuk[1] - k.mulut[1]);
        if (j < k.r * 0.6) p.mulutAt = t; else if (p.mulutAt && t - p.mulutAt < 900 && j > k.r * 1.5 && h.gestur === "telapak" && t - this.ciumLalu[p.o]! > 900) { p.mulutAt = 0; this.lepasCium(p.o, h.telapak, t, a); }
      }
    }
    for (const q of sisa) this.pakai(q, q.tahan.perbarui(null, t) as JenisEfek | null, t, a);
    this.tangan = this.tangan.filter((q) => t - q.t < 700 || q.aktif);
  }
  private jenis(h: Tangan): JenisEfek | null {
    const j = ({ tunjuk: "petir", pistol: "pistol", peace: "konfeti", telapak: "gelembung", jempol: "bintang", saranghae: "saranghae", setengahHati: "berdua" } as const)[h.gestur ?? "x" as "tunjuk"] ?? null;
    return j && this.hidup(j) ? j : null;
  }
  private pakai(p: Pemicu, j: JenisEfek | null, t: number, a: AdeganEfek) {
    if (p.aktif && p.aktif.j !== j) { p.aktif.t1 = t; p.aktif = null; }
    const h = p.tangan;
    if (!j || !h) return;
    const titik: Aktif["a"] = j === "gelembung" ? [h.telapak[0], h.telapak[1], 0, -1, h.besar] : j === "berdua" ? [h.telunjuk[0], h.telunjuk[1], h.jempol[0], h.jempol[1], h.besar] : [h.ujung[0], h.ujung[1], h.arah[0], h.arah[1], h.besar];
    if (!p.aktif) { p.aktif = { id: this.id(), j, o: p.o, t0: t, t1: null, g: this.gaya(j), a: titik }; this.paket.aktif.push(p.aktif); p.tembakAt = t + 60; } else if (h.gestur !== null) p.aktif.a = p.aktif.a.map((v, i) => v + (titik[i]! - v) * 0.6) as Aktif["a"];
    p.aktif.g = this.gaya(j);
    if (j === "petir" || j === "pistol") this.bidik(p, t, a);
  }
  /** Petir dan peluru dicocokkan dengan badan pasangan di sini, jadi dua layar tinggal menggambar hasilnya. */
  private bidik(p: Pemicu, t: number, a: AdeganEfek) {
    const e = p.aktif!;
    const [X, y] = keAdegan(a.orang, a.sumber, a.aspek, e.a[0], e.a[1]);
    const x = X - a.aspek / 2;
    const [dx, dy] = arahAdegan(a.orang, e.a[2], e.a[3]);
    const s = e.a[4] * a.orang.letak.z;
    const maks = e.j === "petir" ? Math.max(0.55, s * 4.2) : 2.2;
    let baik: { d: number; nx: number; ny: number; kunci: number } | null = null;
    for (const q of a.tokoh) { if (q.kunci === kunciOrang(this.slot, e.o)) continue; const k = kenaTokoh(x, y, dx, dy, q, e.j === "petir" ? maks * 1.35 : maks); if (k && (!baik || k.d < baik.d)) baik = { ...k, kunci: q.kunci }; }
    if (e.j === "petir") { e.p = baik ? Math.max(0.06, baik.d) : maks; e.kena = baik?.kunci ?? null; return; }
    e.kena = baik?.kunci ?? null;
    if (t < p.tembakAt) return;
    p.tembakAt = t + JEDA_TEMBAK;
    this.paket.tembak.push({ id: this.id(), o: e.o, t, g: e.g, x: x + dx * s * 0.55, y: y + dy * s * 0.55, dx, dy, s, kena: baik ? [baik.d, baik.nx, baik.ny] : null });
  }
  /** Efek yang tidak butuh gestur, dan membuang yang sudah lewat. Dipanggil tiap frame. */
  rapikan(t: number) {
    const { paket: P } = this;
    P.t = t;
    P.aks = this.atur.aks;
    P.ag = this.atur.ag;
    for (const o of [0, 1]) {
      const k = P.kepala[o];
      const mau = this.hidup("love") && k;
      const l = this.love[o];
      if (mau && !l) { const e: Aktif = { id: this.id(), j: "love", o, t0: t, t1: null, g: this.gaya("love"), a: [k.x, k.y, 0, -1, k.r] }; this.love[o] = e; P.aktif.push(e); } else if (!mau && l) { l.t1 = t; this.love[o] = null; } else if (mau && l) { l.a = [k.x, k.y, 0, -1, k.r]; l.g = this.gaya("love"); }
    }
    // Tangan yang sudah lama tidak terlihat: efeknya dilepas.
    for (const p of this.tangan) if (p.aktif && t - p.t > 700) { p.aktif.t1 = t; p.aktif = null; }
    P.aktif = P.aktif.filter((e) => e.t1 === null || t - e.t1 < (e.j === "petir" || e.j === "pistol" ? PUDAR : 2_600));
    P.tembak = P.tembak.filter((e) => t - e.t < UMUR_TEMBAK).slice(-16);
    P.cium = P.cium.filter((e) => t - e.t < LAMA_TERBANG + LAMA_JEJAK + 200).slice(-6);
  }
  get sepi() { const { paket: P } = this; return !P.aktif.length && !P.tembak.length && !P.cium.length && !P.aks.some(Boolean); }
}
export interface AdeganEfek { orang: Orang; sumber: number; aspek: number; /** Semua orang di adegan, termasuk diri sendiri. */ tokoh: Tokoh[] }

/** Dua orang, dua setengah hati. Kalau bertemu, jadi satu hati besar. */
export interface SetengahHati { x: number; y: number; jx: number; jy: number; s: number; kunci: number; e: Aktif }
export function hatiBertemu(a: SetengahHati, b: SetengahHati): { x: number; y: number; s: number } | null {
  const s = (a.s + b.s) / 2;
  const atas = Math.hypot(a.x - b.x, a.y - b.y), bawah = Math.hypot(a.jx - b.jx, a.jy - b.jy);
  if (atas > s * 1.5 || bawah > s * 1.7) return null;
  return { x: (a.x + b.x + a.jx + b.jx) / 4, y: (a.y + b.y + a.jy + b.jy) / 4, s };
}
