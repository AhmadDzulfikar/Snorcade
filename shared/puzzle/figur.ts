/** Siluet kepingan kejutan. Digambar sebagai titik-titik di sekeliling (0, 0), lalu dihaluskan menjadi lengkung tertutup. */
export const FIGUR = ["katak", "kura", "kudanil", "gajah", "hati", "bintang", "bunga", "kart"] as const;
export type Figur = (typeof FIGUR)[number];
type T = [number, number];
const halus = (t: readonly T[], n = 5): T[] => t.flatMap((_, i) => {
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => t[(i + k + t.length) % t.length]!) as [T, T, T, T];
  return Array.from({ length: n }, (_x, j): T => { const u = j / n; const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); return [f(0), f(1)]; });
});
const cermin = (kanan: readonly T[]): T[] => [...kanan, ...[...kanan].reverse().filter(([x]) => x > 0.001).map(([x, y]): T => [-x, y])];
const BENTUK: Record<Figur, () => T[]> = {
  // Dua mata menonjol di atas badan lebar, kaki di bawah.
  katak: () => halus(cermin([[0, -0.6], [0.18, -0.66], [0.3, -0.92], [0.56, -0.95], [0.72, -0.72], [0.72, -0.5], [0.9, -0.16], [0.92, 0.26], [1.08, 0.5], [1.12, 0.78], [0.86, 0.92], [0.56, 0.86], [0.28, 0.92], [0, 0.94]])),
  // Tempurung bundar, kepala di kanan, empat kaki.
  kura: () => halus([[-0.72, -0.28], [-0.3, -0.66], [0.2, -0.68], [0.62, -0.4], [0.8, -0.42], [1.02, -0.42], [1.16, -0.2], [1.06, 0.04], [0.82, 0.08], [0.72, 0.24], [0.82, 0.56], [0.6, 0.72], [0.38, 0.6], [0.3, 0.42], [-0.16, 0.44], [-0.22, 0.64], [-0.46, 0.74], [-0.64, 0.58], [-0.6, 0.32], [-0.8, 0.22], [-1.06, 0.3], [-1.02, 0.12], [-0.82, 0]]),
  // Kepala besar dari depan: telinga kecil, moncong lebar.
  kudanil: () => halus(cermin([[0, -0.72], [0.3, -0.74], [0.42, -0.96], [0.64, -0.94], [0.68, -0.68], [0.6, -0.4], [0.62, -0.12], [0.9, 0.06], [1.04, 0.36], [0.94, 0.7], [0.6, 0.84], [0, 0.82]])),
  // Badan bulat, telinga besar, belalai melengkung ke kiri.
  gajah: () => halus([[-0.42, -0.42], [-0.18, -0.74], [0.18, -0.8], [0.54, -0.74], [0.92, -0.42], [1.02, 0.04], [0.96, 0.46], [0.94, 0.82], [0.62, 0.86], [0.56, 0.52], [0.24, 0.54], [0.2, 0.86], [-0.14, 0.86], [-0.2, 0.46], [-0.42, 0.34], [-0.58, 0.44], [-0.66, 0.66], [-0.92, 0.76], [-1.1, 0.56], [-0.98, 0.44], [-0.86, 0.46], [-0.86, 0.12], [-0.72, -0.2]]),
  hati: () => Array.from({ length: 44 }, (_, i): T => { const t = (i / 44) * Math.PI * 2; return [Math.sin(t) ** 3 * 0.98, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.5]; }),
  bintang: () => halus(Array.from({ length: 10 }, (_, i): T => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const r = i % 2 ? 0.52 : 1.06; return [Math.cos(a) * r, Math.sin(a) * r]; }).flatMap((p, i, s): T[] => { const q = s[(i + 1) % 10]!; return [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]]; }), 3),
  bunga: () => Array.from({ length: 60 }, (_, i): T => { const a = (i / 60) * Math.PI * 2; const r = 0.78 + 0.2 * Math.cos(6 * a); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  // Go-kart dari samping: sayap belakang, kursi, hidung rendah, dua roda.
  kart: () => halus([[-1.1, -0.56], [-0.72, -0.58], [-0.68, -0.34], [-0.4, -0.3], [-0.3, -0.7], [-0.04, -0.72], [0.02, -0.28], [0.34, -0.24], [0.5, -0.5], [0.66, -0.42], [0.66, -0.12], [1.02, -0.02], [1.14, 0.24], [0.98, 0.36], [0.9, 0.62], [0.6, 0.72], [0.34, 0.6], [0.24, 0.38], [-0.24, 0.38], [-0.34, 0.6], [-0.62, 0.72], [-0.92, 0.6], [-1, 0.34], [-1.08, 0.1], [-0.94, -0.16], [-1.12, -0.3]]),
};
export const bentukFigur = (f: Figur): T[] => BENTUK[f]();
