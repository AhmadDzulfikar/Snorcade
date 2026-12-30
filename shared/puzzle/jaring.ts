import { type Acak, antara } from "./acak";

/** Jaring sel sebelum sisinya dibentuk. Titiknya dipakai bersama oleh sel yang bertetangga. */
export interface Jaring { titik: [number, number][]; sel: number[][] }

export function hitungKisi(n: number, w: number, h: number) { const kolom = Math.max(2, Math.round(Math.sqrt((n * w) / h))); return { kolom, baris: Math.max(2, Math.round(n / kolom)) }; }

/** Kotak-kotak yang titiknya digeser sedikit. */
export function kisi(n: number, w: number, h: number, r: Acak, geser: number): Jaring {
  const { kolom: c, baris: q } = hitungKisi(n, w, h);
  const titik: Jaring["titik"] = [];
  for (let y = 0; y <= q; y++) for (let x = 0; x <= c; x++) titik.push([(x * w) / c + (x > 0 && x < c ? (antara(r, -geser, geser) * w) / c : 0), (y * h) / q + (y > 0 && y < q ? (antara(r, -geser, geser) * h) / q : 0)]);
  const sel: number[][] = [];
  for (let y = 0; y < q; y++) for (let x = 0; x < c; x++) { const a = y * (c + 1) + x; sel.push([a, a + 1, a + c + 2, a + c + 1]); }
  return { titik, sel };
}

/**
 * Voronoi yang dirapikan. Tiap sel dibentuk dengan memotong kotak gambar memakai garis tengah ke tetangganya.
 * Titik sudutnya selalu dihitung dari nomor tiga tetangga yang diurutkan, jadi tiga sel yang bertemu di sana mendapat angka yang persis sama.
 */
export function voronoi(n: number, w: number, h: number, r: Acak, putaran: number): Jaring {
  const { kolom: c, baris: q } = hitungKisi(n, w, h);
  const [lw, lh] = [w / c, h / q];
  let p: [number, number][] = [];
  for (let y = 0; y < q; y++) for (let x = 0; x < c; x++) p.push([Math.min(w - lw * 0.15, Math.max(lw * 0.15, (x + 0.5 + (y % 2 ? 0.25 : -0.25) + antara(r, -0.3, 0.3)) * lw)), Math.min(h - lh * 0.15, Math.max(lh * 0.15, (y + 0.5 + antara(r, -0.3, 0.3)) * lh))]);
  let hasil: Jaring = { titik: [], sel: [] };
  for (let k = 0; k < putaran; k++) {
    hasil = selVoronoi(p, w, h, Math.max(lw, lh));
    if (k === putaran - 1) break;
    p = p.map(([x, y], i) => { const [a, b] = pusat(hasil.sel[i]!.map((t) => hasil.titik[t]!)); return [0.5 * x + 0.5 * a, 0.5 * y + 0.5 * b]; });
  }
  return hasil;
}
function pusat(t: readonly [number, number][]): [number, number] {
  let [l, x, y] = [0, 0, 0];
  for (let i = 0; i < t.length; i++) { const [a, b] = t[i]!; const [c, d] = t[(i + 1) % t.length]!; const k = a * d - c * b; l += k; x += (a + c) * k; y += (b + d) * k; }
  return [x / (3 * l), y / (3 * l)];
}
function selVoronoi(p: readonly [number, number][], w: number, h: number, l: number): Jaring {
  // Tetangga dicari lewat petak, bukan semua pasangan.
  const [gw, gh] = [Math.ceil(w / l), Math.ceil(h / l)];
  const petak: number[][] = Array.from({ length: gw * gh }, () => []);
  const di = (x: number, y: number) => Math.min(gh - 1, Math.floor(y / l)) * gw + Math.min(gw - 1, Math.floor(x / l));
  p.forEach(([x, y], i) => petak[di(x, y)]!.push(i));
  // Label garis: nomor sel tetangga, atau -1 kiri, -2 kanan, -3 atas, -4 bawah.
  const titik: [number, number][] = [];
  const nomor = new Map<string, number>();
  const sudut = (i: number, a: number, b: number): [number, number] => {
    const garis = (j: number): [number, number, number] => {
      if (j === -1) return [1, 0, 0]; if (j === -2) return [1, 0, w]; if (j === -3) return [0, 1, 0]; if (j === -4) return [0, 1, h];
      const [x1, y1] = p[i]!; const [x2, y2] = p[j]!;
      return [x2 - x1, y2 - y1, (x2 * x2 - x1 * x1 + y2 * y2 - y1 * y1) / 2];
    };
    const [a1, b1, c1] = garis(a); const [a2, b2, c2] = garis(b);
    const d = a1 * b2 - a2 * b1;
    return [(c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d];
  };
  const kunci = (i: number, a: number, b: number) => [i, a, b].sort((x, y) => x - y);
  const sel = p.map(([x, y], i) => {
    const tetangga: { j: number; d: number }[] = [];
    const [gx, gy] = [Math.min(gw - 1, Math.floor(x / l)), Math.min(gh - 1, Math.floor(y / l))];
    for (let b = Math.max(0, gy - 3); b <= Math.min(gh - 1, gy + 3); b++) for (let a = Math.max(0, gx - 3); a <= Math.min(gw - 1, gx + 3); a++) for (const j of petak[b * gw + a]!) if (j !== i) tetangga.push({ j, d: (p[j]![0] - x) ** 2 + (p[j]![1] - y) ** 2 });
    tetangga.sort((a, b) => a.d - b.d);
    // Sel sebagai urutan garis. Sudut ke-k adalah pertemuan garis k dan k+1.
    let g = [-3, -2, -4, -1];
    let s = g.map((a, k) => sudut(i, a, g[(k + 1) % g.length]!));
    for (const { j, d } of tetangga) {
      if (d > 4 * Math.max(...s.map(([a, b]) => (a - x) ** 2 + (b - y) ** 2))) break;
      const [xj, yj] = p[j]!;
      const luar = s.map(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > (a - xj) ** 2 + (b - yj) ** 2);
      if (!luar.some(Boolean)) continue;
      const m = g.length;
      const mulai = luar.findIndex((v, k) => v && !luar[(k + m - 1) % m]);
      let akhir = mulai;
      while (luar[(akhir + 1) % m]) akhir++;
      // Garis setelah sudut luar pertama sampai sudut luar terakhir hilang, diganti garis tengah ke tetangga ini.
      const baru: number[] = [];
      for (let k = akhir + 1; k <= mulai + m; k++) baru.push(g[k % m]!);
      baru.push(j);
      g = baru;
      s = g.map((a, k) => sudut(i, a, g[(k + 1) % g.length]!));
    }
    const isi: number[] = [];
    g.forEach((a, k) => {
      const t = kunci(i, a, g[(k + 1) % g.length]!);
      const n = t.join();
      let id = nomor.get(n);
      if (id === undefined) { const sel0 = t.find((v) => v >= 0)!; const [b, c] = t.filter((v) => v !== sel0); id = titik.length; titik.push(sudut(sel0, b!, c!)); nomor.set(n, id); }
      isi.push(id);
    });
    return isi;
  });
  return { titik, sel };
}
