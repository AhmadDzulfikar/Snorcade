import { type Acak, acakPuzzle, antara } from "./acak";

/**
 * Aturan menyusun puzzle, tanpa tahu bentuk kepingnya. Dipakai server, layar, dan tes.
 *
 * Tempat satu kelompok ditulis sebagai (k, x, y): gambar aslinya diputar k x 90 derajat di titik (0, 0), lalu digeser (x, y).
 * Jadi dua keping yang tersusun benar selalu punya (k, x, y) yang sama, dan selisihnya tepat sama dengan jarak sambungannya.
 */
export interface Tempat { k: number; x: number; y: number }
export interface Kelompok extends Tempat { id: number; isi: number[]; /** Urutan tumpukan, yang besar di atas. */ z: number; /** Kursi yang sedang memegangnya. */ pegang: number | null; /** Sudah terkunci di papan. */ kunci: boolean; /** Nomor nampan, atau -1. */ nampan: number }
export interface Nampan { nama: string; warna: number }
export const NAMPAN_MAKS = 6;
export type ModePuzzle = "garis" | "polos";
export interface Meja { n: number; w: number; h: number; mode: ModePuzzle; putar: boolean; kelompok: Map<number, Kelompok>; /** Keping ke-i ada di kelompok mana. */ di: Int32Array; z: number; nampan: (Nampan | null)[]; petunjuk: number; /** Berapa keping yang disatukan tiap pemain, dan yang pinggiran. */ }

/** Rata-rata lebar satu keping. */
export const ukuranKeping = (m: { n: number; w: number; h: number }) => Math.sqrt((m.w * m.h) / m.n);
/** Seberapa dekat dianggap cocok. */
export const JARAK_TEMPEL = 0.22;
/** Meja sebesar ini di sekeliling papan. */
export const LUAS_MEJA = 0.95;
export const batasMeja = (m: { w: number; h: number }) => { const s = Math.sqrt(m.w * m.h) * LUAS_MEJA; return { x0: -s, y0: -s * 0.8, x1: m.w + s, y1: m.h + s * 0.8 }; };

export const putarTitik = (k: number, x: number, y: number): [number, number] => (k === 0 ? [x, y] : k === 1 ? [-y, x] : k === 2 ? [-x, -y] : [y, -x]);
/** Titik asli (x, y) ada di mana di meja. */
export const keMeja = (t: Tempat, x: number, y: number): [number, number] => { const [a, b] = putarTitik(t.k, x, y); return [a + t.x, b + t.y]; };
export const dariMeja = (t: Tempat, x: number, y: number): [number, number] => putarTitik((4 - t.k) % 4, x - t.x, y - t.y);
/** Tempat yang menaruh titik asli (cx, cy) tepat di (x, y). */
export const tempatDi = (k: number, cx: number, cy: number, x: number, y: number): Tempat => { const [a, b] = putarTitik(k, cx, cy); return { k, x: Math.round(x - a), y: Math.round(y - b) }; };
/** Putar 90 derajat di sekitar satu titik meja. */
export const putarDi = (t: Tempat, x: number, y: number, kali = 1): Tempat => { let q = t; for (let i = 0; i < ((kali % 4) + 4) % 4; i++) { const [a, b] = putarTitik(1, q.x - x, q.y - y); q = { k: (q.k + 1) % 4, x: a + x, y: b + y }; } return { k: q.k, x: Math.round(q.x), y: Math.round(q.y) }; };

export function mejaBaru(o: { n: number; w: number; h: number; mode: ModePuzzle; putar: boolean }, tempat: readonly Tempat[]): Meja {
  const kelompok = new Map<number, Kelompok>();
  tempat.forEach((t, i) => kelompok.set(i, { id: i, isi: [i], k: o.putar ? t.k : 0, x: t.x, y: t.y, z: i, pegang: null, kunci: false, nampan: -1 }));
  return { ...o, kelompok, di: Int32Array.from({ length: o.n }, (_, i) => i), z: o.n, nampan: Array.from({ length: NAMPAN_MAKS }, () => null), petunjuk: 0 };
}

/**
 * Tumpahkan semua keping di sekitar papan. Area papannya dibiarkan kosong, dan tidak ada yang tertutup lebih dari setengahnya.
 * `pusat` adalah titik tengah tiap keping di gambar asli.
 */
export function tumpahkan(o: { n: number; w: number; h: number; putar: boolean }, pusat: readonly (readonly [number, number])[], benih: number): Tempat[] {
  const r = acakPuzzle(benih);
  const u = ukuranKeping(o);
  const b = batasMeja(o);
  const tepi = u * 0.95;
  // Petak-petak kosong di luar papan, sedikit lebih rapat dari ukuran keping, lalu tiap kepingnya digoyang.
  let jarak = u * 1.32;
  let petak: [number, number][] = [];
  for (let coba = 0; coba < 40; coba++) {
    petak = [];
    for (let y = b.y0 + tepi; y <= b.y1 - tepi; y += jarak) for (let x = b.x0 + tepi; x <= b.x1 - tepi; x += jarak) if (x < -tepi || x > o.w + tepi || y < -tepi || y > o.h + tepi) petak.push([x, y]);
    if (petak.length >= o.n) break;
    jarak *= 0.965;
  }
  // Yang dekat papan dipakai lebih dulu. Layarnya melebar, jadi kebanyakan kepingnya di kiri dan kanan supaya mejanya bisa tampil lebih besar.
  const jauh = ([x, y]: [number, number]) => Math.max(-x, x - o.w, -y / 0.32, (y - o.h) / 0.32, 0) + r() * u * 2.2;
  const pilih = petak.map((p) => ({ p, j: jauh(p) })).sort((a, c) => a.j - c.j).slice(0, o.n).map((x) => x.p);
  acakUrut(pilih, r);
  const goyang = Math.max(0, Math.min(u * 0.34, jarak - u * 0.78));
  return pusat.map(([cx, cy], i) => { const [x, y] = pilih[i] ?? [antara(r, b.x0, b.x1), b.y1 - tepi]; return tempatDi(o.putar ? Math.floor(r() * 4) : 0, cx, cy, Math.round(x + antara(r, -goyang, goyang)), Math.round(y + antara(r, -goyang, goyang))); });
}
const acakUrut = <T>(a: T[], r: Acak) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } };

// ---- Aksi. Semuanya mengubah meja di tempat, dan mengembalikan false kalau tidak boleh. ----
export function ambil(m: Meja, id: number, s: number): boolean {
  const g = m.kelompok.get(id);
  if (!g || g.kunci || (g.pegang !== null && g.pegang !== s)) return false;
  g.pegang = s;
  g.z = ++m.z;
  return true;
}
const dalamMeja = (m: Meja, t: Tempat) => Number.isInteger(t.k) && t.k >= 0 && t.k < 4 && Number.isFinite(t.x) && Number.isFinite(t.y) && Math.abs(t.x) <= 4 * (m.w + m.h) && Math.abs(t.y) <= 4 * (m.w + m.h) && (m.putar || t.k === 0);
export function pindah(m: Meja, id: number, s: number, t: Tempat): boolean {
  const g = m.kelompok.get(id);
  if (!g || g.pegang !== s || !dalamMeja(m, t)) return false;
  g.k = t.k; g.x = Math.round(t.x); g.y = Math.round(t.y);
  return true;
}
/** Satukan `b` ke `a`. Yang diam menentukan tempatnya, dan yang lebih besar menentukan nomornya. */
export function satukan(m: Meja, a: number, b: number, s: number): Kelompok | null {
  const [p, q] = [m.kelompok.get(a), m.kelompok.get(b)];
  if (!p || !q || p === q || p.kunci || q.kunci || (p.pegang !== null && p.pegang !== s) || (q.pegang !== null && q.pegang !== s)) return null;
  // Server tidak tahu bentuknya, tapi dua kelompok yang jauh atau miring beda jelas tidak mungkin menyatu.
  if (p.k !== q.k || Math.hypot(p.x - q.x, p.y - q.y) > ukuranKeping(m) * 0.6) return null;
  const [besar, kecil] = p.isi.length >= q.isi.length ? [p, q] : [q, p];
  Object.assign(besar, { x: p.x, y: p.y, z: Math.max(p.z, q.z), pegang: null, nampan: -1 });
  for (const i of kecil.isi) { besar.isi.push(i); m.di[i] = besar.id; }
  m.kelompok.delete(kecil.id);
  return besar;
}
/** Mengunci di papan. Hanya untuk mode Ada Garis. */
export function kunci(m: Meja, id: number, s: number): boolean {
  const g = m.kelompok.get(id);
  if (!g || m.mode !== "garis" || g.kunci || (g.pegang !== null && g.pegang !== s) || g.k !== 0 || Math.hypot(g.x, g.y) > ukuranKeping(m) * 0.6) return false;
  Object.assign(g, { x: 0, y: 0, kunci: true, pegang: null, nampan: -1, z: -1 });
  return true;
}
export function lepaskan(m: Meja, s: number): number[] { const l: number[] = []; for (const g of m.kelompok.values()) if (g.pegang === s) { g.pegang = null; l.push(g.id); } return l; }
export const selesai = (m: Meja) => (m.mode === "garis" ? [...m.kelompok.values()].every((g) => g.kunci) : m.kelompok.size === 1);
/** Bagian yang sudah tersusun, 0 sampai 1. */
export function kemajuan(m: Meja): number {
  if (m.mode === "garis") { let n = 0; for (const g of m.kelompok.values()) if (g.kunci) n += g.isi.length; return n / m.n; }
  return m.n < 2 ? 1 : (m.n - m.kelompok.size) / (m.n - 1);
}

// ---- Menempel ----
export type DaftarTetangga = readonly (readonly { keping: number }[])[];
/** Kelompok lain yang cocok dengan kelompok ini di tempatnya sekarang. Hanya tetangga asli yang diperiksa. */
export function cariCocok(m: Meja, id: number, tetangga: DaftarTetangga, jarak: number): number | null {
  const g = m.kelompok.get(id);
  if (!g) return null;
  let [pilih, kecil]: [number | null, number] = [null, jarak];
  for (const i of g.isi) for (const { keping } of tetangga[i]!) {
    const q = m.kelompok.get(m.di[keping]!)!;
    if (q === g || q.kunci || q.pegang !== null || q.k !== g.k || q.nampan >= 0) continue;
    const d = Math.hypot(q.x - g.x, q.y - g.y);
    if (d < kecil) { kecil = d; pilih = q.id; }
  }
  return pilih;
}
export const cocokPapan = (m: Meja, id: number, jarak: number) => { const g = m.kelompok.get(id); return m.mode === "garis" && g !== undefined && !g.kunci && g.k === 0 && Math.hypot(g.x, g.y) <= jarak; };
/** 22% dari ukuran keping, tapi tidak pernah lebih kecil dari 10 piksel di layar. `piksel` adalah satuan meja per piksel. */
export const jarakTempel = (m: Meja, piksel: number) => Math.min(ukuranKeping(m) * 0.45, Math.max(ukuranKeping(m) * JARAK_TEMPEL, 10 * piksel));

// ---- Bentuk ringkas untuk dikirim dan disimpan ----
export interface MejaRingkas { n: number; w: number; h: number; mode: ModePuzzle; putar: boolean; z: number; nampan: (Nampan | null)[]; petunjuk: number; /** Tiap kelompok: [k, x, y, z, tanda, ...isi]. Tanda: 1 terkunci, ditambah (nampan + 1) x 2. */ g: number[][]; pegang?: [number, number][] }
export const ringkas = (m: Meja): MejaRingkas => ({ n: m.n, w: m.w, h: m.h, mode: m.mode, putar: m.putar, z: m.z, nampan: m.nampan, petunjuk: m.petunjuk, g: [...m.kelompok.values()].map((g) => [g.k, g.x, g.y, g.z, (g.kunci ? 1 : 0) + (g.nampan + 1) * 2, g.id, ...g.isi.filter((i) => i !== g.id)]), pegang: [...m.kelompok.values()].filter((g) => g.pegang !== null).map((g) => [g.id, g.pegang!]) });
/** null kalau isinya tidak masuk akal, misalnya simpanan yang rusak. Tiap keping harus ada tepat satu kali. */
export function bukaRingkas(r: MejaRingkas): Meja | null {
  if (!Number.isInteger(r.n) || r.n < 2 || r.n > 2600 || !Array.isArray(r.g)) return null;
  const di = new Int32Array(r.n).fill(-1);
  const kelompok = new Map<number, Kelompok>();
  for (const [k, x, y, z, tanda, ...isi] of r.g) {
    const id = isi[0]!;
    if (!isi.length || ![k, x, y, z, tanda].every(Number.isInteger) || k! < 0 || k! > 3) return null;
    for (const i of isi) { if (!Number.isInteger(i) || i < 0 || i >= r.n || di[i] !== -1) return null; di[i] = id; }
    kelompok.set(id, { id, isi, k: k!, x: x!, y: y!, z: z!, pegang: null, kunci: (tanda! & 1) === 1, nampan: (tanda! >> 1) - 1 });
  }
  if (di.includes(-1)) return null;
  for (const [id, s] of r.pegang ?? []) { const g = kelompok.get(id); if (g) g.pegang = s; }
  return { n: r.n, w: r.w, h: r.h, mode: r.mode === "polos" ? "polos" : "garis", putar: r.putar === true, kelompok, di, z: r.z, nampan: Array.from({ length: NAMPAN_MAKS }, (_, i) => r.nampan?.[i] ?? null), petunjuk: r.petunjuk ?? 0 };
}
