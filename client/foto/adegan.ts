import type { MukaTerukur } from "./otak/potong";

/**
 * Satuan adegan: tinggi area cetak = 1, lebarnya = `aspek`. Titik (0, 0) di kiri atas area cetak.
 * Preview dan hasil cetak memakai angka yang sama, jadi yang terlihat sama dengan yang tercetak.
 */
export interface Letak { /** Geseran dari tengah. */ x: number; y: number; /** 1 berarti gambar kamera setinggi area cetak. */ z: number }
/** Semua -1 sampai 1, dan 0 berarti apa adanya. */
export interface Setelan { terang: number; kontras: number; hangat: number; tepi: number }
export interface Orang {
  letak: Letak;
  mirror: boolean;
  jungkir: boolean;
  setelan: Setelan;
  /** Gain terang per muka dari "Rapikan otomatis", urut dari kiri di gambar kamera. */ gain: [number, number];
  /** Kekuatan "Samakan cahaya dengan latar", 0 sampai 1. */ samakan: number;
}
export const Z_MIN = 0.4;
export const Z_MAKS = 2.5;
export const setelanBaru = (): Setelan => ({ terang: 0, kontras: 0, hangat: 0, tepi: 0 });
export const orangBaru = (): Orang => ({ letak: { x: 0, y: 0, z: 1 }, mirror: true, jungkir: false, setelan: setelanBaru(), gain: [1, 1], samakan: 0.35 });
export const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Cahaya sebuah latar. `arah` menunjuk ke sumber cahayanya, y ke bawah. */
export interface CahayaLatar { arah: [number, number]; warna: [number, number, number]; terang: number }

/** Titik di gambar kamera (0 sampai 1) ke satuan adegan. */
export function keAdegan(o: Orang, sumber: number, aspek: number, u: number, v: number): [number, number] {
  const { x, y, z } = o.letak;
  return [aspek / 2 + x + ((o.mirror ? 1 - u : u) - 0.5) * z * sumber, 0.5 + y + ((o.jungkir ? 1 - v : v) - 0.5) * z];
}
export function dariAdegan(o: Orang, sumber: number, aspek: number, X: number, Y: number): [number, number] {
  const { x, y, z } = o.letak;
  const u = (X - aspek / 2 - x) / (z * sumber) + 0.5;
  const v = (Y - 0.5 - y) / z + 0.5;
  return [o.mirror ? 1 - u : u, o.jungkir ? 1 - v : v];
}

/** Geseran y yang membuat tepi bawah gambar kamera menempel di tepi area cetak. Kalau dibalik, menempelnya di atas. */
export const yTempel = (o: Orang) => (o.jungkir ? -1 : 1) * (1 - o.letak.z) / 2;
/** Seberapa jauh potongan badan terlihat di dalam area cetak. 0 berarti aman. */
export const melayang = (o: Orang) => Math.max(0, o.jungkir ? o.letak.y + 0.5 - o.letak.z / 2 : 1 - (o.letak.y + 0.5 + o.letak.z / 2));

/** Perbesar atau perkecil dengan satu titik tetap diam di layar. */
export function zoomDi(l: Letak, z: number, X: number, Y: number, aspek: number): Letak {
  const baru = jepit(z, Z_MIN, Z_MAKS);
  const k = baru / l.z;
  return { z: baru, x: X - aspek / 2 - (X - aspek / 2 - l.x) * k, y: Y - 0.5 - (Y - 0.5 - l.y) * k };
}
/** Tetap ada yang terlihat, supaya orangnya tidak hilang dari layar. */
export function batasiLetak(l: Letak, sumber: number, aspek: number): Letak {
  const mx = aspek / 2 + l.z * sumber * 0.3;
  const my = 0.5 + l.z * 0.35;
  return { z: jepit(l.z, Z_MIN, Z_MAKS), x: jepit(l.x, -mx, mx), y: jepit(l.y, -my, my) };
}

/**
 * Pindahkan orang ke foto dengan bentuk lain, misalnya setelah ganti frame. Susunannya dirapatkan supaya tetap muat,
 * dan jarak badan ke tepi bawah tidak berubah.
 */
export function sesuaikanAspek(o: Orang, dari: number, ke: number): Orang {
  const k = ke / dari;
  if (Math.abs(k - 1) < 0.02) return o;
  const { x, y, z } = o.letak;
  const zb = k < 1 ? jepit(z * Math.max(0.7, k), Z_MIN, Z_MAKS) : z;
  const tepi = (o.jungkir ? -1 : 1) * 0.5;
  return { ...o, letak: { x: x * jepit(k, 0.6, 1.25), y: y + tepi * z - tepi * zb, z: zb } };
}

// ---- Rapikan otomatis ----
/** Terang muka yang enak dilihat. Hanya mengangkat yang kurang terang, tidak pernah menyamakan warna kulit. */
export const MUKA_NYAMAN = 0.5;
const kurva = (g: number, c: number) => (g * c) / (1 + (g - 1) * c);
/** Gain untuk satu muka. Kulit gelap yang fotonya sudah cukup cahaya dikenali dari kilaunya, jadi tidak diputihkan. */
export function gainMuka(m: Pick<MukaTerukur, "terang" | "puncak">): number {
  const { terang: t, puncak } = m;
  if (t <= 0.01) return 1;
  // Gain yang membawa rata-rata ke target, lalu dibatasi supaya bagian paling terang tidak silau.
  const ke = (c: number, target: number) => (target * (1 - c)) / Math.max(1e-3, c * (1 - target));
  const mau = t < MUKA_NYAMAN ? ke(t, MUKA_NYAMAN) : t > 0.74 ? ke(t, 0.74) : 1;
  if (mau <= 1) return Math.max(0.6, mau);
  const batas = Math.max(1, ke(Math.min(0.97, puncak), 0.86));
  return Math.min(mau, batas, 2.6);
}
/** Warna kulit di semua warna kulit manusia berada di garis yang sempit: merah > hijau > biru. Selisihnya dipakai mengukur lampu yang terlalu biru atau kuning. */
export function hangatMuka(kulit: readonly [number, number, number]): number {
  const [r, g, b] = kulit;
  const n = r + g + b || 1;
  const kini = (r - b) / n;
  const wajar = 0.17;
  return jepit((wajar - kini) * 2.6, -0.55, 0.55);
}

export function rapikan(o: Orang, muka: readonly MukaTerukur[], sumber: number, aspek: number): Orang {
  const hasil: Orang = { ...o, letak: { ...o.letak }, setelan: { ...o.setelan, terang: 0, kontras: 0.06, hangat: 0 }, gain: [1, 1] };
  if (!muka.length) { hasil.letak = { x: 0, y: 0, z: 1 }; return hasil; }
  hasil.gain = [gainMuka(muka[0]!), gainMuka(muka[1] ?? muka[0]!)];
  const rata = [0, 1, 2].map((c) => muka.reduce((n, m) => n + m.kulit[c]!, 0) / muka.length) as [number, number, number];
  hasil.setelan.hangat = hangatMuka(rata);
  // Muka setinggi sepertiga foto. Berdua sedikit lebih kecil supaya dua-duanya muat.
  const tinggi = Math.max(...muka.map((m) => m.h));
  const kiri = Math.min(...muka.map((m) => m.x - m.w * 0.75));
  const kanan = Math.max(...muka.map((m) => m.x + m.w * 1.75));
  const puncak = Math.min(...muka.map((m) => m.y - m.h * 0.62));
  let z = jepit((muka.length > 1 ? 0.33 : 0.36) / tinggi, 1, 1.9);
  z = Math.max(1, Math.min(z, (aspek * 0.97) / ((kanan - kiri) * sumber)));
  const tengah = muka.length > 1 ? (muka[0]!.x + muka[0]!.w / 2 + muka[1]!.x + muka[1]!.w / 2) / 2 : muka[0]!.x + muka[0]!.w / 2;
  const mata = muka.reduce((n, m) => n + m.y + m.h * 0.38, 0) / muka.length;
  // Mata sedikit di atas tengah. Tepi bawah kamera tidak boleh naik ke dalam foto, dan puncak kepala tidak boleh terpotong.
  let y = 0.42 - 0.5 - (mata - 0.5) * z;
  y = Math.max(y, 0.035 - 0.5 - (puncak - 0.5) * z);
  y = jepit(y, (1 - z) / 2, (z - 1) / 2);
  const u = o.mirror ? 1 - tengah : tengah;
  let x = -(u - 0.5) * z * sumber;
  // Kalau orangnya duduk di pinggir kamera, tepi kameranya jangan sampai masuk foto.
  const ruang = (z * sumber - aspek) / 2;
  if (ruang > 0) x = jepit(x, -ruang, ruang);
  hasil.letak = { x, y: o.jungkir ? -y : y, z };
  return hasil;
}
const mataDi = (m: Pick<MukaTerukur, "y" | "h">) => m.y + m.h * 0.38;
/**
 * Dua orang dari dua kamera seolah duduk bersebelahan: besar kepala sama, garis mata sejajar, bahu berdekatan.
 * Dua laptop memakai hitungan dan data yang sama, jadi hasilnya sama walau masing-masing hanya mengatur dirinya sendiri.
 */
export function rapikanDua(slot: 0 | 1, muka: readonly (Pick<MukaTerukur, "x" | "y" | "w" | "h" | "terang" | "puncak" | "kulit"> | null)[], sumber: number, aspek: number, o: Orang): Orang {
  const E = 0.44;
  const m = muka[slot] ?? null;
  const hasil: Orang = { ...o, letak: { ...o.letak }, setelan: { ...o.setelan, terang: 0, kontras: 0.06, hangat: 0 }, gain: [1, 1] };
  const arah = slot === 0 ? -1 : 1;
  if (!m) { hasil.letak = { x: arah * aspek * 0.2, y: 0, z: 1 }; return hasil; }
  // Kalau ada yang duduk terlalu dekat kamera, dua-duanya ikut dibesarkan supaya badannya tetap sampai ke bawah.
  const perlu = muka.map((x) => (x ? (x.h * (1 - E)) / Math.max(0.2, 1 - mataDi(x)) : 0));
  const tinggi = Math.min(0.46, Math.max(Math.min(0.3, aspek * 0.235), ...perlu));
  const z = jepit(tinggi / m.h, Z_MIN, Z_MAKS);
  const y = Math.max(E - 0.5 - (mataDi(m) - 0.5) * z, (1 - z) / 2);
  const u = m.x + m.w / 2;
  hasil.letak = { x: arah * Math.min(aspek * 0.215, tinggi * 0.86) - ((o.mirror ? 1 - u : u) - 0.5) * z * sumber, y: o.jungkir ? -y : y, z };
  // Cahaya disamakan di antara berdua: dua-duanya dibawa ke terang dan warna kulit wajar yang sama.
  hasil.gain = [gainMuka(m), gainMuka(m)];
  hasil.setelan.hangat = hangatMuka(m.kulit);
  return hasil;
}

/** Tempat satu orang di foto ramai-ramai. Semua ukurannya dalam tinggi muka baris depan. */
interface TempatFoto { x: number; /** Mata lebih tinggi dari baris depan. */ naik: number; skala: number; /** 0 digambar paling dulu. */ baris: number }
/**
 * Seperti foto grup, urut dari kiri. Bertiga satu baris, yang di tengah sedikit di depan.
 * Berempat dua di belakang dan dua di depan, dan kepala yang di belakang terlihat di antara bahu baris depan.
 */
const TEMPAT: Record<number, readonly TempatFoto[]> = {
  1: [{ x: 0, naik: 0, skala: 1, baris: 1 }],
  2: [{ x: -0.72, naik: 0, skala: 1, baris: 0 }, { x: 0.72, naik: 0, skala: 1, baris: 1 }],
  3: [{ x: -1.22, naik: 0, skala: 1, baris: 0 }, { x: 0, naik: -0.05, skala: 1, baris: 1 }, { x: 1.22, naik: 0, skala: 1, baris: 0 }],
  4: [{ x: -1.38, naik: 0, skala: 1, baris: 1 }, { x: -0.46, naik: 0.42, skala: 0.9, baris: 0 }, { x: 0.46, naik: 0.42, skala: 0.9, baris: 0 }, { x: 1.38, naik: 0, skala: 1, baris: 1 }],
};
export const tempatFoto = (n: number) => TEMPAT[Math.max(1, Math.min(4, n))]!;
/** Tinggi muka baris depan untuk foto selebar ini. Frame yang sempit mengecilkan semua orang bersama-sama. */
export const tinggiRamai = (n: number, aspek: number) => Math.min(0.3, (aspek * 0.97) / (2 * (Math.max(...tempatFoto(n).map((t) => t.x + 0.45 * t.skala)))));
type MukaRingkas = Pick<MukaTerukur, "x" | "y" | "w" | "h" | "terang" | "puncak" | "kulit">;
/**
 * Posisi awal satu orang di foto tiga orang ke atas. `muka` urut dari kiri. Semua laptop memakai hitungan dan data yang sama,
 * jadi susunannya cocok walau masing-masing hanya mengatur dirinya sendiri.
 */
export function rapikanRamai(posisi: number, muka: readonly (MukaRingkas | null)[], sumber: number, aspek: number, o: Orang): Orang {
  const tempat = tempatFoto(muka.length);
  const T = tempat[posisi] ?? tempat[0]!;
  const t = tinggiRamai(muka.length, aspek);
  const m = muka[posisi] ?? null;
  const hasil: Orang = { ...o, letak: { ...o.letak }, setelan: { ...o.setelan, terang: 0, kontras: 0.06, hangat: 0 }, gain: [1, 1] };
  if (!m) { hasil.letak = { x: T.x * t, y: 0, z: 1 }; return hasil; }
  /** Panjang badan yang terlihat kamera di bawah mata, dalam tinggi muka. */
  const badan = (q: MukaRingkas) => (1 - mataDi(q)) / q.h;
  // Yang duduk terlalu dekat kamera badannya pendek. Seluruh barisan turun, supaya tidak ada yang melayang.
  const E = Math.max(0.42, ...muka.map((q, i) => (q && tempat[i]!.naik <= 0 ? 1 - badan(q) * t : 0)));
  // Badan baris belakang harus sampai ke balik bahu baris depan.
  const mata = T.naik > 0 ? E - t * Math.max(0.02, Math.min(T.naik, badan(m) * T.skala - 1.1)) : E - T.naik * t;
  const z = jepit((t * T.skala) / m.h, 0.2, Z_MAKS);
  const y = mata - 0.5 - (mataDi(m) - 0.5) * z;
  const u = m.x + m.w / 2;
  hasil.letak = { x: T.x * t - ((o.mirror ? 1 - u : u) - 0.5) * z * sumber, y: o.jungkir ? -y : y, z };
  hasil.gain = [gainMuka(m), gainMuka(m)];
  hasil.setelan.hangat = hangatMuka(m.kulit);
  return hasil;
}
/** Urutan menggambar, dari belakang ke depan. Isinya nomor posisi dari kiri. `depan` minta digambar paling akhir. */
export function urutLukis(n: number, depan: number): number[] {
  const T = tempatFoto(n);
  const dasar = Array.from({ length: n }, (_, i) => i).sort((a, b) => (T[a]?.baris ?? 0) - (T[b]?.baris ?? 0) || a - b);
  return depan < 0 ? dasar : [...dasar.filter((i) => i !== depan), depan];
}
export { kurva };
