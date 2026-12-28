/** Alat membuat gelombang suara. Murni hitungan, tanpa WebAudio, jadi bisa jalan di worker dan diukur di tes. */
export const SR = 32000;
export type Acak = () => number;
export function acakSuara(benih: number): Acak {
  let a = benih >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
type Mode = "lp" | "bp" | "hp";
export type Tipe = "sine" | "triangle" | "square" | "sawtooth";
interface Bentuk {
  t?: number;
  lama: number;
  vol?: number;
  serang?: number;
  /** Tanpa ini suaranya meluruh. Dengan ini suaranya bertahan, lalu hilang selama `lepas` detik. */ lepas?: number;
  /** Cepatnya meluruh, makin besar makin pendek. */ luruh?: number;
}
export interface Nada extends Bentuk { f: number; ke?: number; /** Nada turun cepat seperti drum, dalam detik. */ tau?: number; tipe?: Tipe; getar?: number; getarLaju?: number }
export interface Desis extends Bentuk { f: number; ke?: number; q?: number; mode?: Mode }

/** Filter dua kutub yang stabil saat frekuensinya digeser. */
class Saring {
  private a = 0;
  private b = 0;
  langkah(x: number, f: number, q: number, mode: Mode) {
    const g = Math.tan(Math.PI * Math.min(0.45, f / SR));
    const k = 1 / q;
    const v3 = x - this.b;
    const c = 1 / (1 + g * (g + k));
    const v1 = c * this.a + g * c * v3;
    const v2 = this.b + g * v1;
    this.a = 2 * v1 - this.a;
    this.b = 2 * v2 - this.b;
    return mode === "lp" ? v2 : mode === "bp" ? v1 * k : x - k * v1 - v2;
  }
}
const amplop = (o: Bentuk) => {
  const serang = Math.max(0.001, Math.min(o.serang ?? 0.003, o.lama / 2));
  const cepat = (o.luruh ?? 6) / o.lama;
  const ujung = Math.min(0.012, o.lama / 4);
  return (t: number) => {
    const naik = t < serang ? t / serang : 1;
    if (o.lepas !== undefined) return naik * Math.min(1, (o.lama - t) / Math.max(0.004, o.lepas));
    return naik * Math.exp(-Math.max(0, t - serang) * cepat) * Math.min(1, (o.lama - t) / ujung);
  };
};
/** Menghaluskan patahan gelombang gergaji dan kotak, supaya tidak mendesing. */
const blep = (p: number, dp: number) => { if (p < dp) { const x = p / dp; return x + x - x * x - 1; } if (p > 1 - dp) { const x = (p - 1) / dp; return x * x + x + x + 1; } return 0; };

export class Kanvas {
  readonly d: Float32Array;
  /** `lingkar`: ekor suara menyambung ke awal, untuk loop. */
  constructor(lama: number, readonly rnd: Acak, private lingkar = false) { this.d = new Float32Array(Math.round(lama * SR)); }
  get lama() { return this.d.length / SR; }
  private tambah(i: number, x: number) { if (this.lingkar) this.d[i % this.d.length]! += x; else if (i < this.d.length) this.d[i]! += x; }

  nada(o: Nada): this {
    const { f, ke = f, vol = 0.5, tipe = "sine" } = o;
    const n = Math.round(o.lama * SR);
    const i0 = Math.round((o.t ?? 0) * SR);
    const e = amplop(o);
    let p = tipe === "sine" ? 0 : 0.25;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      let fr = o.tau ? ke + (f - ke) * Math.exp(-t / o.tau) : f * (ke / f) ** (t / o.lama);
      if (o.getar) fr *= 1 + o.getar * Math.sin(2 * Math.PI * (o.getarLaju ?? 6) * t);
      const dp = Math.min(0.45, fr / SR);
      p += dp;
      if (p >= 1) p -= 1;
      const x = tipe === "sine" ? Math.sin(2 * Math.PI * p) : tipe === "triangle" ? 1 - 4 * Math.abs(p - 0.5)
        : tipe === "sawtooth" ? 2 * p - 1 - blep(p, dp) : (p < 0.5 ? 1 : -1) + blep(p, dp) - blep((p + 0.5) % 1, dp);
      this.tambah(i0 + i, x * vol * e(t));
    }
    return this;
  }
  desis(o: Desis): this {
    const { f, ke = f, vol = 0.5, q = 0.8, mode = "bp" } = o;
    const n = Math.round(o.lama * SR);
    const i0 = Math.round((o.t ?? 0) * SR);
    const e = amplop(o);
    const s = new Saring();
    for (let i = 0; i < n; i++) this.tambah(i0 + i, s.langkah(this.rnd() * 2 - 1, f * (ke / f) ** (i / n), q, mode) * vol * e(i / SR));
    return this;
  }
  /** Bilah kayu seperti marimba. `cerah` menambah nada atas. */
  bilah(t: number, f: number, vol = 0.4, lama = 0.5, cerah = 0.3): this {
    this.nada({ f, t, lama, vol, luruh: 5 });
    if (f * 3.93 < SR * 0.4) this.nada({ f: f * 3.93, t, lama: lama * 0.35, vol: vol * cerah });
    return this.desis({ f: 1800, t, lama: 0.018, vol: vol * 0.25, q: 0.7 });
  }
  /** Lonceng kecil: beberapa nada atas yang tidak pas kelipatannya. */
  lonceng(t: number, f: number, vol = 0.3, lama = 0.8): this {
    for (const [k, v, l] of [[1, 1, 1], [2, 0.35, 0.7], [2.76, 0.3, 0.5], [5.4, 0.12, 0.25]] as const) if (f * k < SR * 0.42) this.nada({ f: f * k, t, lama: lama * l, vol: vol * v, serang: 0.002, luruh: 5 });
    return this;
  }
  /** Dawai yang dipetik (Karplus-Strong), untuk ukulele. */
  dawai(t: number, f: number, vol = 0.4, lama = 0.5, redam = 0.5): this {
    const n = Math.round(lama * SR);
    const i0 = Math.round(t * SR);
    const L = Math.max(2, Math.round(SR / f));
    const b = new Float32Array(L);
    let lalu = 0;
    for (let i = 0; i < L; i++) { lalu += (this.rnd() * 2 - 1 - lalu) * 0.45; b[i] = lalu; }
    for (let i = 0; i < n; i++) {
      const k = i % L;
      const x = b[k]!;
      b[k] = (x * (1 - redam) + b[(k + 1) % L]! * redam) * 0.9965;
      this.tambah(i0 + i, x * vol * 2 * Math.min(1, (n - i) / 400));
    }
    return this;
  }
  /** Dentuman empuk, dengan nada tengah supaya tetap terdengar di speaker HP. */
  dentum(t: number, f: number, vol = 0.8, lama = 0.25): this {
    return this.nada({ f: f * 3.2, ke: f, tau: 0.03, t, lama, vol, luruh: 5 }).nada({ f: f * 5, ke: f * 2.4, tau: 0.02, t, lama: lama * 0.5, vol: vol * 0.45, tipe: "triangle" });
  }
  campur(k: Kanvas, t = 0, vol = 1): this { const i0 = Math.round(t * SR); for (let i = 0; i < k.d.length; i++) this.tambah(i0 + i, k.d[i]! * vol); return this; }
  saring(mode: Mode, f: number, q = 0.7): this {
    const s = new Saring();
    const { d } = this;
    // Loop disaring dua putaran supaya sambungannya tidak terdengar.
    if (this.lingkar) for (let i = 0; i < d.length; i++) s.langkah(d[i]!, f, q, mode);
    for (let i = 0; i < d.length; i++) d[i] = s.langkah(d[i]!, f, q, mode);
    return this;
  }
  /** Penuhkan suara dengan lengkungan halus, seperti speaker yang didorong. */
  jenuh(k: number): this { const { d } = this; const b = Math.tanh(k); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i]! * k) / b; return this; }
  kali(fn: (t: number) => number): this { const { d } = this; for (let i = 0; i < d.length; i++) d[i]! *= fn(i / SR); return this; }
}
/** Bikin loop dari suara acak: ujungnya dilebur ke awal. */
export function jadiLoop(k: Kanvas, lebur = 0.12): Float32Array {
  const m = Math.round(lebur * SR);
  const n = k.d.length - m;
  const hasil = k.d.slice(0, n);
  for (let i = 0; i < m; i++) { const f = i / m; hasil[i] = k.d[i]! * Math.sqrt(f) + k.d[n + i]! * Math.sqrt(1 - f); }
  return hasil;
}

// ---- Ukuran ----
export const keDb = (x: number) => 20 * Math.log10(Math.max(1e-6, x));
export const puncak = (d: Float32Array) => { let m = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]!); if (a > m) m = a; } return m; };
/** Keras menurut telinga, kira-kira: nada tinggi sedikit ditonjolkan, bass dalam dikurangi, lalu 100 ms yang paling keras. */
export function keras(d: Float32Array, sr = SR): number {
  const w = Math.round(sr * 0.1);
  const a1 = Math.exp((-2 * Math.PI * 90) / sr);
  const a2 = Math.exp((-2 * Math.PI * 1500) / sr);
  let [l1, l2, jumlah, maks] = [0, 0, 0, 0];
  const kotak = new Float32Array(w);
  for (let i = 0; i < d.length; i++) {
    const x = d[i]!;
    l1 = x + (l1 - x) * a1;
    const h = x - l1;
    l2 = h + (l2 - h) * a2;
    const y = h + (h - l2) * 0.58;
    const k = i % w;
    jumlah += y * y - kotak[k]!;
    kotak[k] = y * y;
    if (jumlah > maks) maks = jumlah;
  }
  return 10 * Math.log10(Math.max(1e-12, maks / w));
}
/** Detik kosong di awal, sebelum suara mencapai 2% dari puncaknya. */
export function jedaAwal(d: Float32Array, sr = SR): number { const m = puncak(d) * 0.02; let i = 0; while (i < d.length && Math.abs(d[i]!) < m) i++; return i / sr; }

export const SASARAN = { keras: -18, puncak: 0.89 };
/** Rapikan hasil: buang arus searah, samakan keras, jaga puncak, dan fade di ujung. */
export function rapikan(d: Float32Array, loop = false): Float32Array {
  let n = 0;
  for (let i = 0; i < d.length; i++) n += d[i]!;
  n /= d.length;
  if (loop) for (let i = 0; i < d.length; i++) d[i]! -= n;
  const g = Math.min(10 ** ((SASARAN.keras - keras(d)) / 20), SASARAN.puncak / Math.max(1e-6, puncak(d)));
  const ujung = loop ? 0 : Math.min(d.length, Math.round(0.008 * SR));
  for (let i = 0; i < d.length; i++) d[i]! *= g * (i >= d.length - ujung ? (d.length - i) / ujung : 1);
  return d;
}
export type Resep = (v: number, r: Acak) => Kanvas | Float32Array;
/** Jalankan satu resep. Variasi yang sama selalu menghasilkan gelombang yang sama. */
export function panggang(nama: string, resep: Resep, v: number, loop: boolean): Float32Array {
  let benih = 7 + v * 7919;
  for (let i = 0; i < nama.length; i++) benih = Math.imul(benih ^ nama.charCodeAt(i), 16777619);
  const h = resep(v, acakSuara(benih));
  return rapikan(h instanceof Kanvas ? h.d : h, loop);
}
