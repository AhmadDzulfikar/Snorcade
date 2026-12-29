import type { TanganMentah, Titik } from "../otak/pesan";

/** Bentuk tangan yang dikenali. Dihitung dari 21 titik, dan dicocokkan dengan tebakan bawaan MediaPipe. */
export type Gestur = "tunjuk" | "pistol" | "peace" | "telapak" | "jempol" | "saranghae" | "setengahHati" | null;
export interface Tangan { gestur: Gestur; /** Titik penting, dalam pecahan gambar kamera. */ ujung: [number, number]; pangkal: [number, number]; telapak: [number, number]; /** Arah jari, panjang 1, dalam satuan yang sama untuk x dan y. */ arah: [number, number]; /** Besar telapak dibanding tinggi gambar. */ besar: number; jempol: [number, number]; telunjuk: [number, number] }

const MCP = [5, 9, 13, 17] as const;
type V = [number, number];
const derajat = (a: V, b: V) => (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) + 1e-9)))) * 180) / Math.PI;

/** `aspek` gambar kamera, supaya jarak mendatar dan tegak sebanding. */
export function bacaTangan(t: Pick<TanganMentah, "titik" | "nama" | "skor">, aspek: number): Tangan {
  const P = t.titik.map((p: Titik): V => [p.x * aspek, p.y]);
  const v = (a: number, b: number): V => [P[b]![0] - P[a]![0], P[b]![1] - P[a]![1]];
  const d = (a: number, b: number) => Math.hypot(...v(a, b));
  const besar = Math.max(1e-4, d(0, 9));
  const tekuk = MCP.map((m) => derajat(v(m, m + 1), v(m + 1, m + 3)));
  const jauh = MCP.map((m) => d(0, m + 3) / Math.max(1e-4, d(0, m + 1)));
  const lurus = MCP.map((_, i) => tekuk[i]! < 38 && jauh[i]! > 1.12);
  const lipat = MCP.map((_, i) => jauh[i]! < 0.98 || tekuk[i]! > 85);
  const [a, b, c, e] = lurus as [boolean, boolean, boolean, boolean];
  const jempolBuka = derajat(v(2, 3), v(3, 4)) < 42 && d(4, 5) / besar > 0.52;
  const rapat = d(8, 12) / besar;
  const manisLipat = lipat[2]! && lipat[3]!;
  let gestur: Gestur = null;
  const jepitUjung = d(4, 8) / besar;
  if (a && b && manisLipat) {
    // Dua jari: rapat dan jempol terbuka berarti pistol, renggang berarti peace. Yang di tengah-tengah tidak dianggap apa-apa.
    if (rapat > 0.43) gestur = "peace"; else if (rapat < 0.37 && jempolBuka) gestur = "pistol";
  } else if (a && lipat[1] && manisLipat && jepitUjung > 0.55) gestur = "tunjuk";
  else if (a && b && c && e) gestur = jempolBuka && rapat > 0.2 ? "telapak" : null;
  else if (lipat[1] && manisLipat && jepitUjung < 0.42 && P[8]![1] < P[5]![1] + besar * 0.1 && d(8, 0) / besar > 1.15 && !lipat[0]) gestur = "saranghae";
  else if (lipat[0] && lipat[1] && manisLipat && d(4, 9) / besar > 0.85 && v(2, 4)[1] < -0.45 * besar) gestur = "jempol";
  else {
    // Setengah hati: empat jari melengkung bersama ke samping, jempol menjauh ke arah lain.
    const lengkung = tekuk.filter((x) => x > 14 && x < 82).length >= 3 && jauh.every((x) => x > 0.95);
    if (lengkung && derajat(v(1, 4), v(5, 8)) > 27 && jepitUjung > 0.75) gestur = "setengahHati";
  }
  // Tebakan bawaan dipakai untuk mengisi yang ragu, selama tidak bertentangan dengan jumlah jarinya.
  if (!gestur && t.skor > 0.6) { if (t.nama === "Pointing_Up" && a && !b) gestur = "tunjuk"; else if (t.nama === "Victory" && rapat > 0.4) gestur = "peace"; else if (t.nama === "Open_Palm") gestur = "telapak"; else if (t.nama === "Thumb_Up" && !a && !b) gestur = "jempol"; }
  const arahV = gestur === "pistol" || gestur === "peace" ? ([(v(5, 8)[0] + v(9, 12)[0]) / 2, (v(5, 8)[1] + v(9, 12)[1]) / 2] as V) : gestur === "jempol" ? v(2, 4) : v(5, 8);
  const pj = Math.hypot(...arahV) || 1;
  const f = (i: number): [number, number] => [t.titik[i]!.x, t.titik[i]!.y];
  const tengah = (i: number, j: number): [number, number] => [(t.titik[i]!.x + t.titik[j]!.x) / 2, (t.titik[i]!.y + t.titik[j]!.y) / 2];
  return { gestur, ujung: gestur === "pistol" || gestur === "peace" ? tengah(8, 12) : gestur === "jempol" ? f(4) : gestur === "saranghae" ? tengah(4, 8) : f(8), pangkal: f(5), telapak: tengah(0, 9), arah: [arahV[0] / pj, arahV[1] / pj], besar, jempol: f(4), telunjuk: f(8) };
}

/** Gestur harus ditahan sebentar sebelum memicu, dan boleh hilang sekejap tanpa memutus efeknya. */
export class Tahan {
  private calon: string | null = null;
  private sejak = 0;
  private lihat = 0;
  aktif: string | null = null;
  constructor(private lama = 300, private sabar = 260) {}
  /** Mengembalikan gestur yang sedang aktif. */
  perbarui(g: string | null, t: number): string | null {
    if (g && g === this.aktif) { this.lihat = t; this.calon = null; return this.aktif; }
    if (this.aktif && t - this.lihat > this.sabar) this.aktif = null;
    if (!g) { if (t - this.sejak > this.lama + this.sabar) this.calon = null; return this.aktif; }
    if (g !== this.calon) { this.calon = g; this.sejak = t; }
    if (t - this.sejak >= this.lama && !this.aktif) { this.aktif = g; this.lihat = t; this.calon = null; }
    return this.aktif;
  }
}
