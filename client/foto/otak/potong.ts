/** Hitungan memotong orang dari latar. Murni angka, jadi bisa dites tanpa kamera dan jalan di worker. */

/** Rata-rata kotak (2r+1) piksel, dipotong di tepi. Hasil di `out`. */
export function kotakBlur(src: Float32Array, w: number, h: number, r: number, out: Float32Array, tmp: Float32Array) {
  for (let y = 0; y < h; y++) {
    const o = y * w;
    let jml = 0;
    for (let x = 0; x <= Math.min(r, w - 1); x++) jml += src[o + x]!;
    for (let x = 0; x < w; x++) {
      const a = Math.max(0, x - r);
      const b = Math.min(w - 1, x + r);
      tmp[o + x] = jml / (b - a + 1);
      if (x + r + 1 < w) jml += src[o + x + r + 1]!;
      if (x - r >= 0) jml -= src[o + x - r]!;
    }
  }
  const kol = new Float32Array(w);
  for (let y = 0; y <= Math.min(r, h - 1); y++) for (let x = 0, o = y * w; x < w; x++) kol[x]! += tmp[o + x]!;
  for (let y = 0; y < h; y++) {
    const n = 1 / (Math.min(h - 1, y + r) - Math.max(0, y - r) + 1);
    const o = y * w;
    for (let x = 0; x < w; x++) out[o + x] = kol[x]! * n;
    if (y + r + 1 < h) for (let x = 0, k = (y + r + 1) * w; x < w; x++) kol[x]! += tmp[k + x]!;
    if (y - r >= 0) for (let x = 0, k = (y - r) * w; x < w; x++) kol[x]! -= tmp[k + x]!;
  }
}

/** Perbesar atau perkecil satu kanal dengan bilinear. */
export function ubahUkuran(src: ArrayLike<number>, w: number, h: number, W: number, H: number, out = new Float32Array(W * H)): Float32Array {
  const x0 = new Int32Array(W);
  const fx = new Float32Array(W);
  for (let x = 0; x < W; x++) { const u = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / W - 0.5)); x0[x] = Math.min(w - 1, Math.floor(u)); fx[x] = u - x0[x]!; }
  for (let y = 0; y < H; y++) {
    const v = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / H - 0.5));
    const y0 = Math.floor(v);
    const fy = v - y0;
    const a = y0 * w;
    const b = Math.min(h - 1, y0 + 1) * w;
    for (let x = 0; x < W; x++) {
      const i = x0[x]!;
      const j = Math.min(w - 1, i + 1);
      const f = fx[x]!;
      out[y * W + x] = (src[a + i]! * (1 - f) + src[a + j]! * f) * (1 - fy) + (src[b + i]! * (1 - f) + src[b + j]! * f) * fy;
    }
  }
  return out;
}

/**
 * Redam kedipan mask antar frame. Beda kecil dirata-rata, beda besar (orangnya bergerak) langsung diikuti.
 * Mengubah `lalu` di tempat.
 */
export function redamKedip(lalu: Float32Array, kini: Float32Array) {
  for (let i = 0; i < kini.length; i++) {
    const d = kini[i]! - lalu[i]!;
    const k = Math.min(1, 0.35 + Math.abs(d) * 2.2);
    lalu[i]! += d * k;
  }
}

/**
 * Preview di laptop biasa: tepi dari model cepat tiap frame, dijaga model teliti yang dihitung sesekali.
 * `luar`: di luar sini pasti bukan orang, misalnya bantal atau orang lewat. `dalam`: di sini pasti orang, misalnya topi yang luput.
 */
export interface Pagar { luar: Float32Array; dalam: Float32Array }
export function buatPagar(teliti: Float32Array, w: number, h: number, r = 5): Pagar {
  const luar = new Float32Array(teliti.length);
  const dalam = new Float32Array(teliti.length);
  kotakBlur(teliti, w, h, r, luar, dalam);
  for (let i = 0; i < luar.length; i++) { const v = luar[i]!; dalam[i] = Math.min(1, Math.max(0, (v - 0.86) / 0.12)); luar[i] = Math.min(1, Math.max(0, (v - 0.06) / 0.18)); }
  return { luar, dalam };
}
export function pagari(cepat: Float32Array, p: Pagar) { for (let i = 0; i < cepat.length; i++) cepat[i] = Math.max(Math.min(cepat[i]!, p.luar[i]!), p.dalam[i]!); }

/** Mask masuk akal: tidak NaN, tidak penuh, tidak kosong total, dan mirip pembandingnya kalau ada. */
export function maskMasukAkal(m: Float32Array, banding?: Float32Array): boolean {
  let n = 0;
  let beda = 0;
  let ragu = 0;
  for (let i = 0; i < m.length; i++) {
    const v = m[i]!;
    if (!(v >= -0.01 && v <= 1.01)) return false;
    n += v;
    if (v > 0.2 && v < 0.8) ragu++;
    if (banding) beda += Math.abs(v - banding[i]!);
  }
  const rata = n / m.length;
  if (banding) return beda / m.length < 0.12;
  return rata < 0.985 && ragu / m.length < 0.4;
}

export interface Matang { w: number; h: number; /** RGBA tak tembus pandang, warna orangnya sudah bersih dari latar lama. */ warna: Uint8ClampedArray<ArrayBuffer>; alfa: Uint8Array<ArrayBuffer> }

/**
 * Mask kasar menjadi potongan rapi sampai helai rambut.
 * 1. Guided filter berwarna: tepi mask mengikuti tepi warna di foto.
 * 2. Warna latar lama yang tercampur di pinggir rambut diganti warna rambutnya sendiri.
 */
export function matangkan(rgba: Uint8ClampedArray, w: number, h: number, kasar: Float32Array, kw: number, kh: number): Matang {
  // Hitungan koefisien cukup di setengah ukuran. Hasil akhirnya tetap memakai piksel penuh.
  const s = w > 900 ? 2 : 1;
  const W = Math.ceil(w / s);
  const H = Math.ceil(h / s);
  const N = W * H;
  const I = [new Float32Array(N), new Float32Array(N), new Float32Array(N)] as const;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let r = 0, g = 0, b = 0, n = 0;
    for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
      const X = x * s + dx, Y = y * s + dy;
      if (X >= w || Y >= h) continue;
      const k = (Y * w + X) * 4;
      r += rgba[k]!; g += rgba[k + 1]!; b += rgba[k + 2]!; n++;
    }
    const m = 1 / (n * 255);
    I[0][i] = r * m; I[1][i] = g * m; I[2][i] = b * m;
  }
  const p = ubahUkuran(kasar, kw, kh, W, H);
  for (let i = 0; i < N; i++) { const t = Math.min(1, Math.max(0, (p[i]! - 0.12) / 0.76)); p[i] = t * t * (3 - 2 * t); }

  const tmp = new Float32Array(N);
  const kerja = new Float32Array(N);
  const rata = (f: (i: number) => number, r: number) => { const o = new Float32Array(N); for (let i = 0; i < N; i++) kerja[i] = f(i); kotakBlur(kerja, W, H, r, o, tmp); return o; };
  const r = Math.max(3, Math.round(W / 105));
  const [R, G, B] = I;
  const mR = rata((i) => R[i]!, r), mG = rata((i) => G[i]!, r), mB = rata((i) => B[i]!, r), mp = rata((i) => p[i]!, r);
  const cR = rata((i) => R[i]! * p[i]!, r), cG = rata((i) => G[i]! * p[i]!, r), cB = rata((i) => B[i]! * p[i]!, r);
  const RR = rata((i) => R[i]! * R[i]!, r), RG = rata((i) => R[i]! * G[i]!, r), RB = rata((i) => R[i]! * B[i]!, r);
  const GG = rata((i) => G[i]! * G[i]!, r), GB = rata((i) => G[i]! * B[i]!, r), BB = rata((i) => B[i]! * B[i]!, r);
  const eps = 6e-5;
  const aR = new Float32Array(N), aG = new Float32Array(N), aB = new Float32Array(N), b0 = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = mR[i]!, g = mG[i]!, b = mB[i]!, q = mp[i]!;
    const xx = RR[i]! - a * a + eps, xy = RG[i]! - a * g, xz = RB[i]! - a * b;
    const yy = GG[i]! - g * g + eps, yz = GB[i]! - g * b, zz = BB[i]! - b * b + eps;
    const vx = cR[i]! - a * q, vy = cG[i]! - g * q, vz = cB[i]! - b * q;
    const c1 = yy * zz - yz * yz, c2 = xz * yz - xy * zz, c3 = xy * yz - xz * yy;
    const det = xx * c1 + xy * c2 + xz * c3 || 1e-12;
    aR[i] = (c1 * vx + c2 * vy + c3 * vz) / det;
    aG[i] = (c2 * vx + (xx * zz - xz * xz) * vy + (xy * xz - xx * yz) * vz) / det;
    aB[i] = (c3 * vx + (xy * xz - xx * yz) * vy + (xx * yy - xy * xy) * vz) / det;
    b0[i] = q - aR[i]! * a - aG[i]! * g - aB[i]! * b;
  }
  const AR = rata((i) => aR[i]!, r), AG = rata((i) => aG[i]!, r), AB = rata((i) => aB[i]!, r), A0 = rata((i) => b0[i]!, r);
  // Jauh dari tepi tidak perlu ditebak: pasti orang, atau pasti latar.
  const pasti = rata((i) => p[i]!, r);

  // Alfa di ukuran kerja, untuk membersihkan warna.
  const al = new Float32Array(N);
  const jepit = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const tajam = (v: number, q: number) => (q < 0.004 ? 0 : q > 0.996 ? 1 : jepit((v - 0.07) / 0.86));
  for (let i = 0; i < N; i++) al[i] = tajam(AR[i]! * R[i]! + AG[i]! * G[i]! + AB[i]! * B[i]! + A0[i]!, pasti[i]!);

  // Warna depan dan belakang di sekitar tepi (blur fusion). Makin jauh makin lebar jangkauannya.
  // Bobotnya dipangkatkan, supaya contoh warna diambil dari bagian yang benar-benar padat, bukan dari tepi yang sudah tercampur.
  const bd = al.map((a) => a * a * a);
  const bl = al.map((a) => (1 - a) ** 3);
  const lapis = (rr: number) => ({ nd: rata((i) => bd[i]!, rr), nl: rata((i) => bl[i]!, rr), d: I.map((C) => rata((i) => C[i]! * bd[i]!, rr)), l: I.map((C) => rata((i) => C[i]! * bl[i]!, rr)) });
  const jauh = lapis(Math.round(W / 28));
  const dekat = lapis(Math.max(2, Math.round(W / 170)));
  const F = I.map(() => new Float32Array(N));
  for (let i = 0; i < N; i++) {
    const a = al[i]!;
    const nd = dekat.nd[i]!, nl = dekat.nl[i]!, jd = jauh.nd[i]!, jl = jauh.nl[i]!;
    const kd = Math.min(1, nd * 5), kl = Math.min(1, nl * 5);
    for (let c = 0; c < 3; c++) {
      const v = I[c]![i]!;
      const depan = (kd * dekat.d[c]![i]!) / (nd + 1e-5) + ((1 - kd) * jauh.d[c]![i]!) / (jd + 1e-5);
      const latar = (kl * dekat.l[c]![i]!) / (nl + 1e-5) + ((1 - kl) * jauh.l[c]![i]!) / (jl + 1e-5);
      F[c]![i] = jepit(depan + a * (v - a * depan - (1 - a) * latar));
    }
  }

  // Kembali ke ukuran penuh.
  const warna = new Uint8ClampedArray(w * h * 4);
  const alfa = new Uint8Array(w * h);
  const besar = (x: Float32Array) => (s === 1 ? x : ubahUkuran(x, W, H, w, h));
  const [gR, gG, gB, g0, gp] = [besar(AR), besar(AG), besar(AB), besar(A0), besar(pasti)];
  const [fR, fG, fB] = F.map(besar) as [Float32Array, Float32Array, Float32Array];
  for (let i = 0; i < w * h; i++) {
    const k = i * 4;
    const x = rgba[k]! / 255, y = rgba[k + 1]! / 255, z = rgba[k + 2]! / 255;
    const a = tajam(gR[i]! * x + gG[i]! * y + gB[i]! * z + g0[i]!, gp[i]!);
    alfa[i] = Math.round(a * 255);
    // Bagian yang padat memakai piksel asli, jadi tetap tajam.
    const t = jepit((a - 0.9) / 0.1);
    warna[k] = (fR[i]! * (1 - t) + x * t) * 255;
    warna[k + 1] = (fG[i]! * (1 - t) + y * t) * 255;
    warna[k + 2] = (fB[i]! * (1 - t) + z * t) * 255;
    warna[k + 3] = 255;
  }
  return { w, h, warna, alfa };
}

export interface MukaTerukur {
  /** Kotak muka, pecahan 0 sampai 1 dari gambar kamera. */ x: number; y: number; w: number; h: number;
  /** Terang rata-rata kulit, 0 sampai 1. */ terang: number;
  /** Warna kulit rata-rata, 0 sampai 1. */ kulit: [number, number, number];
  /** Bagian paling terang di muka (persentil 95). Penjaga supaya tidak silau, dan supaya kulit gelap tidak diputihkan. */ puncak: number;
}
export const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Ukur terang muka dari gambar kecil. Hanya bagian tengah muka, supaya rambut dan latar tidak ikut. */
export function ukurMuka(rgba: Uint8ClampedArray, w: number, h: number, k: { x: number; y: number; w: number; h: number }): MukaTerukur {
  const cx = (k.x + k.w / 2) * w, cy = (k.y + k.h * 0.55) * h;
  const rx = Math.max(1, k.w * w * 0.3), ry = Math.max(1, k.h * h * 0.34);
  const l: number[] = [];
  let r = 0, g = 0, b = 0;
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(h - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(w - 1, cx + rx); x++) {
    if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
    const i = (y * w + x) * 4;
    const [R, G, B] = [rgba[i]! / 255, rgba[i + 1]! / 255, rgba[i + 2]! / 255];
    r += R; g += G; b += B;
    l.push(luma(R, G, B));
  }
  const n = l.length || 1;
  l.sort((a, c) => a - c);
  // Buang seperempat tergelap: mata, alis, kumis, dan bayangan hidung.
  const kulit = l.slice(Math.floor(n * 0.25));
  return { x: k.x, y: k.y, w: k.w, h: k.h, terang: kulit.reduce((a, c) => a + c, 0) / (kulit.length || 1) || 0, kulit: [r / n, g / n, b / n], puncak: l[Math.floor(n * 0.95)] ?? 0 };
}
