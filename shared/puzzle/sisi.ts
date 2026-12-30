import { type Acak, antara } from "./acak";

/** Bentuk satu sisi pada garis satuan dari (0,0) ke (1,0), tonjolannya ke y positif. Rumusnya dari docs/acuan/acuan-potongan.py. */
export type Titik = [number, number];
type Rumus = (r: Acak, s: number) => Titik[];
function bezier(t: Titik[], a: Titik, b: Titik, c: Titik, d: Titik, n: number) {
  for (let i = 1; i <= n; i++) { const u = i / n; const v = 1 - u; const [p, q, s, w] = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u]; t.push([p * a[0] + q * b[0] + s * c[0] + w * d[0], p * a[1] + q * b[1] + s * c[1] + w * d[1]]); }
}
const klasik: Rumus = (r, s) => {
  const c = 0.5 + antara(r, -0.08, 0.08);
  const n = 0.055 * s * antara(r, 0.8, 1.2);
  const w = 0.115 * s * antara(r, 0.85, 1.2);
  const h = 0.24 * s * antara(r, 0.85, 1.15);
  const b = 0.05 * s;
  const sk = antara(r, -0.03, 0.03) * s;
  const t: Titik[] = [[0, 0]];
  bezier(t, [0, 0], [0.2, 0], [c - n * 2.2, -0.02 * s], [c - n, b], 6);
  bezier(t, [c - n, b], [c - n * 1.1, b + 0.05 * s], [c - w + sk, b + 0.03 * s], [c - w + sk, h * 0.72], 5);
  bezier(t, [c - w + sk, h * 0.72], [c - w + sk, h * 1.09], [c + w + sk, h * 1.09], [c + w + sk, h * 0.72], 9);
  bezier(t, [c + w + sk, h * 0.72], [c + w + sk, b + 0.03 * s], [c + n * 1.1, b + 0.05 * s], [c + n, b], 5);
  bezier(t, [c + n, b], [c + n * 2.2, -0.02 * s], [0.8, 0], [1, 0], 6);
  return t;
};
const hati: Rumus = (r, s) => {
  // Lebar dan tingginya ikut berubah sedikit, supaya tidak ada dua hati yang sama persis.
  const c = 0.5 + antara(r, -0.07, 0.07);
  const [a, b2] = [antara(r, 0.88, 1.1), antara(r, 0.88, 1.12)];
  const m = antara(r, -0.02, 0.02) * s;
  const [n, w, h, b] = [0.035 * s * antara(r, 0.85, 1.25), 0.15 * s * a, 0.27 * s * b2, 0.03 * s];
  const t: Titik[] = [[0, 0], [c - n, 0]];
  bezier(t, [c - n, 0], [c - n, b], [c - w + m, h * 0.45], [c - w + m, h * 0.72], 6);
  bezier(t, [c - w + m, h * 0.72], [c - w + m, h * 1.08], [c - 0.02 * s + m, h * 1.08], [c + m, h * 0.78], 7);
  bezier(t, [c + m, h * 0.78], [c + 0.02 * s + m, h * 1.08], [c + w + m, h * 1.08], [c + w + m, h * 0.72], 7);
  bezier(t, [c + w + m, h * 0.72], [c + w + m, h * 0.45], [c + n, b], [c + n, 0], 6);
  t.push([1, 0]);
  return t;
};
const ombak: Rumus = (r, s) => {
  const a = 0.13 * s * antara(r, 0.7, 1.25);
  const k = [1, 1, 1.5][Math.floor(r() * 3)]!;
  const m = 0.07 * s * antara(r, -1, 1);
  const f = antara(r, -0.1, 0.1);
  return Array.from({ length: 25 }, (_, i): Titik => { const x = i / 24; const p = Math.sin(Math.PI * x); return [x, i === 0 || i === 24 ? 0 : a * Math.sin(2 * Math.PI * k * (x + f * p)) * p ** 0.6 + m * p]; });
};
const balok: Rumus = (r, s) => {
  const a = antara(r, 0.22, 0.46);
  const w = antara(r, 0.18, 0.31);
  const h = 0.2 * s * antara(r, 0.85, 1.2);
  const t: Titik[] = [[0, 0], [a, 0], [a, h]];
  const jenis = r();
  const tengah = a + w * antara(r, 0.36, 0.64);
  if (jenis < 0.4) t.push([tengah, h], [tengah, h * 0.5], [a + w, h * 0.5]);
  else if (jenis < 0.6) { t.pop(); t.push([a, h * 0.5], [tengah, h * 0.5], [tengah, h], [a + w, h]); } else t.push([a + w, h]);
  return [...t, [a + w, 0], [1, 0]];
};
const lurus: Rumus = () => [[0, 0], [1, 0]];
export const RUMUS = { klasik, hati, ombak, balok, lurus } as const;
export type NamaRumus = keyof typeof RUMUS;
