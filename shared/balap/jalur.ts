import type { DataLintasan } from "./lintasan";
import { TUNING } from "./tuning";

export interface Proyeksi { i: number; s: number; d: number }
const TAU = Math.PI * 2;
/** Selisih sudut terpendek, dari -PI sampai PI. */
export const selisihSudut = (a: number, b: number) => ((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI;

type P = readonly [number, number];
function spline(titik: readonly P[], potong: number): [number, number][] {
  const hasil: [number, number][] = [];
  const n = titik.length;
  const campur = (a: P, b: P, ta: number, tb: number, t: number): P => [((tb - t) * a[0] + (t - ta) * b[0]) / (tb - ta), ((tb - t) * a[1] + (t - ta) * b[1]) / (tb - ta)];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [titik[(i + n - 1) % n]!, titik[i]!, titik[(i + 1) % n]!, titik[(i + 2) % n]!];
    // Catmull-Rom centripetal: tidak membuat simpul di tikungan tajam.
    const j = (t: number, a: P, b: P) => t + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
    const t1 = j(0, p0, p1);
    const t2 = j(t1, p1, p2);
    const t3 = j(t2, p2, p3);
    for (let k = 0; k < potong; k++) {
      const t = t1 + ((t2 - t1) * k) / potong;
      const a1 = campur(p0, p1, 0, t1, t);
      const a2 = campur(p1, p2, t1, t2, t);
      const a3 = campur(p2, p3, t2, t3, t);
      hasil.push([...campur(campur(a1, a2, 0, t2, t), campur(a2, a3, t1, t3, t), t1, t2, t)] as [number, number]);
    }
  }
  return hasil;
}

/** Kecepatan putar maksimal tanpa drift pada kecepatan tertentu. */
export const putarMaks = (v: number) => {
  const k = Math.min(1, Math.max(0, (v - 5) / (TUNING.kecepatanMaks - 5)));
  return TUNING.belokPelan + (TUNING.belokKencang - TUNING.belokPelan) * k;
};

/** Lintasan yang sudah dihitung: titik tiap kira-kira 1 meter, garis balap, dan kecepatan aman. */
export class Jalur {
  readonly n: number;
  readonly panjang: number;
  readonly jarak: number;
  readonly x: Float64Array;
  readonly z: Float64Array;
  /** Arah maju. Sisi kanan lintasan adalah (-tz, tx). */
  readonly tx: Float64Array;
  readonly tz: Float64Array;
  readonly lengkung: Float64Array;
  /** Garis balap: geser dari tengah, positif berarti ke kanan. */
  readonly garis: Float64Array;
  readonly lengkungGaris: Float64Array;
  readonly aman: Float64Array;

  constructor(readonly data: DataLintasan) {
    const kasar = spline(data.titik, 40);
    const s = [0];
    for (let i = 1; i <= kasar.length; i++) { const a = kasar[i - 1]!; const b = kasar[i % kasar.length]!; s.push(s[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    this.panjang = s.at(-1)!;
    this.n = Math.round(this.panjang);
    this.jarak = this.panjang / this.n;
    const baru = () => new Float64Array(this.n);
    [this.x, this.z, this.tx, this.tz, this.lengkung, this.garis, this.lengkungGaris, this.aman] = [baru(), baru(), baru(), baru(), baru(), baru(), baru(), baru()];
    for (let i = 0, j = 0; i < this.n; i++) {
      const d = i * this.jarak;
      while (s[j + 1]! < d) j++;
      const f = (d - s[j]!) / (s[j + 1]! - s[j]!);
      const a = kasar[j]!;
      const b = kasar[(j + 1) % kasar.length]!;
      this.x[i] = a[0] + (b[0] - a[0]) * f;
      this.z[i] = a[1] + (b[1] - a[1]) * f;
    }
    for (let i = 0; i < this.n; i++) {
      const a = this.ke(i - 1);
      const b = this.ke(i + 1);
      const dx = this.x[b]! - this.x[a]!;
      const dz = this.z[b]! - this.z[a]!;
      const p = Math.hypot(dx, dz);
      this.tx[i] = dx / p;
      this.tz[i] = dz / p;
    }
    this.hitungLengkung(this.lengkung, 0);
    this.hitungGaris();
    this.hitungAman();
  }

  ke(i: number) { return ((i % this.n) + this.n) % this.n; }
  indeks(s: number) { return this.ke(Math.floor(s / this.jarak)); }
  /** Titik dunia pada jarak `s` dengan geser `d` ke kanan. */
  titik(s: number, d: number): { x: number; z: number; arah: number } {
    const f = s / this.jarak;
    const i = this.ke(Math.floor(f));
    const j = this.ke(i + 1);
    const k = f - Math.floor(f);
    const tx = this.tx[i]! + (this.tx[j]! - this.tx[i]!) * k;
    const tz = this.tz[i]! + (this.tz[j]! - this.tz[i]!) * k;
    return { x: this.x[i]! + (this.x[j]! - this.x[i]!) * k - tz * d, z: this.z[i]! + (this.z[j]! - this.z[i]!) * k + tx * d, arah: Math.atan2(tz, tx) };
  }

  /** Titik lintasan terdekat. Dengan `dekat`, pencarian hanya di sekitar posisi terakhir supaya tidak pindah ke ruas sebelah. */
  proyeksi(x: number, z: number, dekat: number | null = null): Proyeksi {
    let i = 0;
    let min = Infinity;
    const [mulai, jumlah] = dekat === null ? [0, this.n] : [dekat - 14, 29];
    for (let k = 0; k < jumlah; k++) {
      const j = this.ke(mulai + k);
      const q = (x - this.x[j]!) ** 2 + (z - this.z[j]!) ** 2;
      if (q < min) { min = q; i = j; }
    }
    const dx = x - this.x[i]!;
    const dz = z - this.z[i]!;
    const maju = dx * this.tx[i]! + dz * this.tz[i]!;
    return { i, s: (((i * this.jarak + maju) % this.panjang) + this.panjang) % this.panjang, d: -dx * this.tz[i]! + dz * this.tx[i]! };
  }

  private hitungLengkung(hasil: Float64Array, geser: 0 | 1) {
    const m = 4;
    const px = (i: number) => this.x[i]! - this.tz[i]! * this.garis[i]! * geser;
    const pz = (i: number) => this.z[i]! + this.tx[i]! * this.garis[i]! * geser;
    for (let i = 0; i < this.n; i++) {
      const a = this.ke(i - m);
      const b = this.ke(i + m);
      const h1 = Math.atan2(pz(i) - pz(a), px(i) - px(a));
      const h2 = Math.atan2(pz(b) - pz(i), px(b) - px(i));
      hasil[i] = selisihSudut(h2, h1) / ((Math.hypot(px(i) - px(a), pz(i) - pz(a)) + Math.hypot(px(b) - px(i), pz(b) - pz(i))) / 2);
    }
  }

  /** Garis balap: tali yang ditarik kencang di dalam aspal, jadi otomatis lebar, dalam, lebar. */
  private hitungGaris() {
    const batas = this.data.setengah - 1.4;
    const m = 5;
    for (let ulang = 0; ulang < 500; ulang++) {
      for (let i = 0; i < this.n; i++) {
        const a = this.ke(i - m);
        const b = this.ke(i + m);
        const ax = (this.x[a]! - this.tz[a]! * this.garis[a]! + this.x[b]! - this.tz[b]! * this.garis[b]!) / 2 - this.x[i]!;
        const az = (this.z[a]! + this.tx[a]! * this.garis[a]! + this.z[b]! + this.tx[b]! * this.garis[b]!) / 2 - this.z[i]!;
        const ingin = -ax * this.tz[i]! + az * this.tx[i]!;
        this.garis[i] = Math.min(batas, Math.max(-batas, this.garis[i]! + (ingin - this.garis[i]!) * 0.5));
      }
    }
    this.hitungLengkung(this.lengkungGaris, 1);
  }

  /** Kecepatan aman di garis balap, sudah termasuk jarak mengerem sebelum tikungan. */
  private hitungAman() {
    const maks = TUNING.kecepatanMaks * 1.05;
    for (let i = 0; i < this.n; i++) {
      const k = Math.abs(this.lengkungGaris[i]!);
      let v = maks;
      while (v > 5 && v * k > putarMaks(v) * 0.96) v -= 0.1;
      this.aman[i] = v;
    }
    for (let ulang = 0; ulang < 2; ulang++)
      for (let i = this.n - 1; i >= 0; i--) this.aman[i] = Math.min(this.aman[i]!, Math.sqrt(this.aman[this.ke(i + 1)]! ** 2 + 2 * TUNING.rem * 0.55 * this.jarak));
  }
}
