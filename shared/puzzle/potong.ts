import { acakPuzzle, type Acak, antara } from "./acak";
import { bentukFigur, FIGUR, type Figur } from "./figur";
import { hitungKisi, type Jaring, kisi, voronoi } from "./jaring";
import { type NamaRumus, RUMUS } from "./sisi";

export const GAYA = ["klasik", "ombak", "hati", "balok", "liar", "beling"] as const;
export type Gaya = (typeof GAYA)[number];
export const NAMA_GAYA: Record<Gaya, string> = { klasik: "Klasik", ombak: "Ombak", hati: "Hati", balok: "Balok", liar: "Liar", beling: "Beling" };
/** Gaya yang boleh memakai kepingan kejutan. */
export const BISA_KEJUTAN: readonly Gaya[] = ["klasik", "ombak", "hati", "liar"];
/** Semua koordinat bilangan bulat, sisi terpanjangnya segini, jadi muat di Int16 dan hitungannya tidak pernah meleset. */
export const PANJANG = 30_000;

export interface OpsiPotong { gaya: Gaya; jumlah: number; /** Lebar dibagi tinggi. */ rasio: number; benih: number; kejutan: boolean }
/** Satu garis potong. Dibuat sekali dan dipakai dua keping, maju dan mundur. */
export interface Sisi { t: Int16Array; /** Keping yang membacanya maju. */ a: number; /** Keping di seberangnya, atau -1 di tepi gambar. */ b: number }
export interface Potongan { gaya: Gaya; w: number; h: number; sisi: Sisi[]; /** Urutan sisi tiap keping. Positif n+1 berarti maju, negatif berarti mundur. */ keping: number[][]; figur: (Figur | null)[] }

type Loop = Int32Array; // x0, y0, x1, y1, ... searah, luasnya positif
const luas2 = (t: ArrayLike<number>) => { let s = 0; const n = t.length; for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; s += t[i]! * t[j + 1]! - t[j]! * t[i + 1]!; } return s; };
export const luas = (t: ArrayLike<number>) => luas2(t) / 2;
const sisi3 = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);

export function potong(o: OpsiPotong): Potongan {
  const [w, h] = o.rasio >= 1 ? [PANJANG, Math.round(PANJANG / o.rasio)] : [Math.round(PANJANG * o.rasio), PANJANG];
  // Benih yang sangat sial diganti benih turunannya. Hasilnya selalu diperiksa dulu.
  for (let coba = 0; ; coba++) {
    const p = sekali(o, w, h, acakPuzzle(o.benih + coba * 7919));
    if (p || coba > 12) { if (!p) throw new Error("Potongan ini gagal dibuat"); return p; }
  }
}
function sekali(o: OpsiPotong, w: number, h: number, r: Acak): Potongan | null {
  const { gaya, jumlah: n } = o;
  const [rumus, jaring, minimal, besar] = ({
    klasik: () => ["klasik", kisi(n, w, h, r, 0.1), 0, 1], ombak: () => ["ombak", kisi(n, w, h, r, 0.16), 0, 1.7], hati: () => ["hati", kisi(n, w, h, r, 0.06), 0, 1.3], balok: () => ["balok", kisi(n, w, h, r, 0.03), 0, 1],
    liar: () => ["klasik", voronoi(n, w, h, r, 3), 0.38, 1.25], beling: () => ["lurus", voronoi(n, w, h, r, 2), 0, 1],
  } satisfies Record<Gaya, () => [NamaRumus, Jaring, number, number]>)[gaya]();
  let loop = bentukSisi(jaring, rumus, minimal, besar, w, h, r);
  if (!loop) return null;
  let figur: (Figur | null)[] = loop.map(() => null);
  if (o.kejutan && BISA_KEJUTAN.includes(gaya)) ({ loop, figur } = kejutan(loop, w, h, r, Math.max(3, Math.round(n / 40))));
  const p = rangkai(gaya, w, h, loop, figur);
  return p && periksa(p).ok ? p : null;
}

// ---- Bentuk sisi ----
interface Garis { a: number; b: number; benih: number; sg: 1 | -1; s: number; polos: boolean; t: Int32Array }
function bentukSisi(j: Jaring, nama: NamaRumus, minimal: number, besar: number, w: number, h: number, r: Acak): Loop[] | null {
  const titik = j.titik.map(([x, y]): [number, number] => [Math.round(x), Math.round(y)]);
  const rata = Math.sqrt((w * h) / j.sel.length);
  const N = titik.length;
  const garis = new Map<number, Garis>();
  const tepi = (p: [number, number], q: [number, number]) => (p[0] === q[0] && (p[0] === 0 || p[0] === w)) || (p[1] === q[1] && (p[1] === 0 || p[1] === h));
  const rumus = RUMUS[nama];
  const lengkung = (g: Garis) => {
    const [p, q] = [titik[g.a]!, titik[g.b]!];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const t = g.polos ? RUMUS.lurus(r, 1) : rumus(acakPuzzle(g.benih), g.s);
    const isi: number[] = [];
    t.forEach(([u, v], i) => {
      const [x, y] = i === 0 ? p : i === t.length - 1 ? q : [Math.round(p[0] + u * dx - v * g.sg * dy), Math.round(p[1] + u * dy + v * g.sg * dx)];
      const k = isi.length;
      if (k && isi[k - 2] === x && isi[k - 1] === y) return;
      isi.push(x, y);
    });
    g.t = Int32Array.from(isi);
  };
  for (const s of j.sel) for (let i = 0; i < s.length; i++) {
    const [p, q] = [s[i]!, s[(i + 1) % s.length]!];
    if (titik[p]![0] === titik[q]![0] && titik[p]![1] === titik[q]![1]) return null; // dua sudut jatuh di titik bulat yang sama
    const [a, b] = p < q ? [p, q] : [q, p];
    if (garis.has(a * N + b)) continue;
    const L = Math.hypot(titik[a]![0] - titik[b]![0], titik[a]![1] - titik[b]![1]);
    const g: Garis = { a, b, benih: Math.floor(r() * 2 ** 32), sg: r() < 0.5 ? 1 : -1, s: besar, polos: nama === "lurus" || tepi(titik[a]!, titik[b]!) || L < minimal * rata, t: new Int32Array() };
    lengkung(g);
    garis.set(a * N + b, g);
  }
  const semua = [...garis.values()];
  if (nama !== "lurus") bedakan(semua, rata, r, lengkung);
  // Yang bertabrakan dikecilkan 14% atau dibalik arahnya, paling banyak 14 kali. Sesudah itu diluruskan.
  let ubah: Set<number> | null = null;
  for (let ronde = 0; ronde < 24; ronde++) {
    const kena = tabrakan(semua, ubah, w, h, rata);
    if (!kena.size) break;
    ubah = kena;
    for (const i of kena) {
      const g = semua[i]!;
      if (g.polos) continue;
      g.s *= 0.86;
      if (r() < 0.35) g.sg = g.sg === 1 ? -1 : 1;
      if (g.s < 0.35 || ronde >= 14) g.polos = true;
      lengkung(g);
    }
    if (ronde === 23) return null;
  }
  return j.sel.map((s) => {
    const isi: number[] = [];
    for (let i = 0; i < s.length; i++) {
      const [p, q] = [s[i]!, s[(i + 1) % s.length]!];
      const maju = p < q;
      const { t } = garis.get(maju ? p * N + q : q * N + p)!;
      if (maju) for (let k = 0; k < t.length - 2; k++) isi.push(t[k]!); else for (let k = t.length - 2; k > 0; k -= 2) isi.push(t[k]!, t[k + 1]!);
    }
    return Int32Array.from(isi);
  });
}
/** Dua sisi yang bukan pasangan tidak boleh terlalu mirip: yang mirip mendapat angka acak baru. */
/** Beda rata-rata dalam ukuran keping. Makin banyak sisi, makin sempit ruang bentuknya, jadi batasnya ikut mengecil. */
export const batasMirip = (jumlahSisi: number) => 0.0105 * (130 / Math.max(130, jumlahSisi)) ** (1 / 6);
const KOSONG: number[] = [];
function bedakan(g: Garis[], rata: number, r: Acak, lengkung: (g: Garis) => void) {
  const M = 12;
  /** Bentuk sisi dalam ukuran keping, dibaca dari dua arah. */
  const ciri = (x: Garis): Float64Array[] => {
    const { t } = x;
    const n = t.length / 2;
    const [ax, ay, bx, by] = [t[0]!, t[1]!, t[2 * n - 2]!, t[2 * n - 1]!];
    const L = Math.hypot(bx - ax, by - ay);
    const [cx, cy] = [(bx - ax) / L, (by - ay) / L];
    const f = new Float64Array(M * 2); const b = new Float64Array(M * 2);
    for (let i = 0; i < M; i++) { const k = ((i + 0.5) / M) * (n - 1); const q = Math.floor(k); const u = k - q; const x0 = t[2 * q]! * (1 - u) + t[2 * q + 2]! * u - ax; const y0 = t[2 * q + 1]! * (1 - u) + t[2 * q + 3]! * u - ay; const p = (x0 * cx + y0 * cy) / rata; const v = (y0 * cx - x0 * cy) / rata; f[2 * i] = p; f[2 * i + 1] = v; b[2 * (M - 1 - i)] = L / rata - p; b[2 * (M - 1 - i) + 1] = -v; }
    return [f, b];
  };
  // Tiga angka pembeda: ujung tonjolan, dan panjang sisinya.
  const S = 0.015;
  const batas = batasMirip(g.length) * M;
  const petakKe = (c: Float64Array, n: 0 | 1 | 2) => 5000 + Math.floor((n === 2 ? c[2 * M - 2]! : c[M + n]!) / S);
  /** Tiga nomor petak menjadi satu angka kecil. Kalau kebetulan sama, bentuknya tetap dibandingkan satu per satu. */
  const nomor = (a: number, b: number, c: number) => (Math.imul(a, 73_856_093) ^ Math.imul(b, 19_349_663) ^ Math.imul(c, 83_492_791)) >> 2;
  let ulang = new Set(g.keys());
  const daftar = g.map((x) => (x.polos ? [] : ciri(x)));
  for (let putaran = 0; putaran < 10 && ulang.size; putaran++) {
    // Yang mirip pasti jatuh di petak yang sama atau di sebelahnya.
    const petak = new Map<number, number[]>();
    for (let i = 0; i < daftar.length; i++) for (let k = 0; k < daftar[i]!.length; k++) { const c = daftar[i]![k]!; const n = nomor(petakKe(c, 0), petakKe(c, 1), petakKe(c, 2)); const p = petak.get(n); if (p) p.push(i * 2 + k); else petak.set(n, [i * 2 + k]); }
    const mirip = new Set<number>();
    for (const i of ulang) {
      const c = daftar[i]![0];
      if (!c) continue;
      const [a, b, d] = [petakKe(c, 0), petakKe(c, 1), petakKe(c, 2)];
      cari: for (let q = 0; q < 27; q++) for (const id of petak.get(nomor(a + (q % 3) - 1, b + (Math.floor(q / 3) % 3) - 1, d + Math.floor(q / 9) - 1)) ?? KOSONG) {
        const m = id >> 1;
        if (m === i || mirip.has(m)) continue;
        const e = daftar[m]![id & 1]!;
        let s = 0;
        for (let q = 0; q < M * 2 && s < batas; q += 2) { const u = c[q]! - e[q]!; const v = c[q + 1]! - e[q + 1]!; s += Math.sqrt(u * u + v * v); }
        if (s < batas) { mirip.add(i); break cari; }
      }
    }
    for (const i of mirip) { g[i]!.benih = Math.floor(r() * 2 ** 32); lengkung(g[i]!); daftar[i] = ciri(g[i]!); }
    ulang = mirip;
  }
}

/** Sisi mana yang menyentuh sisi lain, atau terlalu dekat. `ubah` membatasi pemeriksaan ke yang baru berubah. */
function tabrakan(g: Garis[], ubah: Set<number> | null, w: number, h: number, rata: number): Set<number> {
  const l = rata * 0.3;
  const gw = Math.ceil(w / l) + 5;
  const petak = new Map<number, number[]>();
  // Tiap ruas garis dicatat sebagai (sisi, nomor ruas).
  const kode = (i: number, k: number) => i * 64 + k;
  const tiap = (t: Int32Array, k: number, f: (id: number) => void) => {
    const [x0, x1, y0, y1] = [Math.min(t[k]!, t[k + 2]!), Math.max(t[k]!, t[k + 2]!), Math.min(t[k + 1]!, t[k + 3]!), Math.max(t[k + 1]!, t[k + 3]!)];
    for (let b = Math.floor(y0 / l) + 2; b <= Math.floor(y1 / l) + 2; b++) for (let a = Math.floor(x0 / l) + 2; a <= Math.floor(x1 / l) + 2; a++) f(b * gw + a);
  };
  g.forEach(({ t }, i) => { for (let k = 0; k < t.length - 2; k += 2) tiap(t, k, (id) => { const p = petak.get(id); if (p) p.push(kode(i, k / 2)); else petak.set(id, [kode(i, k / 2)]); }); });
  const kena = new Set<number>();
  const dekat = (rata * 0.022) ** 2;
  const periksaSatu = (i: number) => {
    const p = g[i]!;
    const { t } = p;
    for (let k = 0; k < t.length - 2; k += 2) {
      const [ax, ay, bx, by] = [t[k]!, t[k + 1]!, t[k + 2]!, t[k + 3]!];
      // Tidak boleh keluar dari gambar.
      if (bx < 0 || by < 0 || bx > w || by > h || (!p.polos && k + 4 < t.length && (bx === 0 || by === 0 || bx === w || by === h))) { kena.add(i); return; }
      tiap(t, k, (id) => {
        for (const c of petak.get(id)!) {
          const m = c >> 6;
          const n = (c & 63) * 2;
          if (m === i) { if (n >= k - 2 && n <= k + 2) continue; }
          const q = g[m]!;
          const [cx, cy, dx, dy] = [q.t[n]!, q.t[n + 1]!, q.t[n + 2]!, q.t[n + 3]!];
          // Dua ruas yang bertemu di sudut yang sama boleh bersentuhan di sana, asal tidak berimpit.
          const sudut = m !== i && ((ax === cx && ay === cy) || (ax === dx && ay === dy) || (bx === cx && by === cy) || (bx === dx && by === dy));
          if (sudut) {
            const [ox, oy, px, py] = (ax === cx && ay === cy) || (ax === dx && ay === dy) ? [ax, ay, bx, by] : [bx, by, ax, ay];
            const [qx, qy] = cx === ox && cy === oy ? [dx, dy] : [cx, cy];
            const s = sisi3(ox, oy, px, py, qx, qy);
            const titik = (px - ox) * (qx - ox) + (py - oy) * (qy - oy);
            // Sudut di bawah sekitar 6 derajat menjadi ujung setipis jarum.
            if (titik > 0 && Math.abs(s) < 0.1 * titik) { kena.add(i); kena.add(m); }
            continue;
          }
          const serumpun = m === i || p.a === q.a || p.a === q.b || p.b === q.a || p.b === q.b;
          if (potongRuas(ax, ay, bx, by, cx, cy, dx, dy) || (!serumpun && jarakRuas(ax, ay, bx, by, cx, cy, dx, dy) < dekat)) { kena.add(i); kena.add(m); }
        }
      });
    }
  };
  if (ubah) for (const i of ubah) periksaSatu(i); else for (let i = 0; i < g.length; i++) periksaSatu(i);
  // Dua sisi lurus yang bertemu di jaring tidak bisa diperbaiki lagi, dan memang tidak pernah bersilangan.
  for (const i of [...kena]) if (g[i]!.polos) kena.delete(i);
  return kena;
}
/** Berpotongan atau bersentuhan. Semua angkanya bulat, jadi jawabannya pasti. */
function potongRuas(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): boolean {
  if ((cx < ax && cx < bx && dx < ax && dx < bx) || (cx > ax && cx > bx && dx > ax && dx > bx) || (cy < ay && cy < by && dy < ay && dy < by) || (cy > ay && cy > by && dy > ay && dy > by)) return false;
  const [a, b, c, d] = [sisi3(ax, ay, bx, by, cx, cy), sisi3(ax, ay, bx, by, dx, dy), sisi3(cx, cy, dx, dy, ax, ay), sisi3(cx, cy, dx, dy, bx, by)];
  if (((a > 0 && b < 0) || (a < 0 && b > 0)) && ((c > 0 && d < 0) || (c < 0 && d > 0))) return true;
  const di = (px: number, py: number, qx: number, qy: number, x: number, y: number) => Math.min(px, qx) <= x && x <= Math.max(px, qx) && Math.min(py, qy) <= y && y <= Math.max(py, qy);
  return (a === 0 && di(ax, ay, bx, by, cx, cy)) || (b === 0 && di(ax, ay, bx, by, dx, dy)) || (c === 0 && di(cx, cy, dx, dy, ax, ay)) || (d === 0 && di(cx, cy, dx, dy, bx, by));
}
const jarakTitik = (x: number, y: number, ax: number, ay: number, bx: number, by: number) => { const [dx, dy] = [bx - ax, by - ay]; const l = dx * dx + dy * dy; const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0; return (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2; };
const jarakRuas = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) => Math.min(jarakTitik(ax, ay, cx, cy, dx, dy), jarakTitik(bx, by, cx, cy, dx, dy), jarakTitik(cx, cy, ax, ay, bx, by), jarakTitik(dx, dy, ax, ay, bx, by));

// ---- Kepingan kejutan ----
const kunciTitik = (x: number, y: number) => x * 65_536 + y;
export function dalamPoligon(t: ArrayLike<number>, x: number, y: number): boolean {
  let d = false;
  for (let i = 0, j = t.length - 2; i < t.length; j = i, i += 2) if (t[i + 1]! > y !== t[j + 1]! > y && x < ((t[j]! - t[i]!) * (y - t[i + 1]!)) / (t[j + 1]! - t[i + 1]!) + t[i]!) d = !d;
  return d;
}
type Kotak = [number, number, number, number];
const HILANG: Kotak = [Infinity, Infinity, -Infinity, -Infinity];
const kotakLoop = (t: ArrayLike<number>): Kotak => { const k: Kotak = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < t.length; i += 2) { k[0] = Math.min(k[0], t[i]!); k[1] = Math.min(k[1], t[i + 1]!); k[2] = Math.max(k[2], t[i]!); k[3] = Math.max(k[3], t[i + 1]!); } return k; };
/** Ruas berarah menjadi putaran tertutup. Di titik persimpangan selalu belok paling tajam, jadi tiap putaran adalah satu muka. */
function telusuri(ruas: Iterable<[number, number, number, number]>): Loop[] {
  const keluar = new Map<number, [number, number, number, number][]>();
  let n = 0;
  for (const r of ruas) { const k = kunciTitik(r[0], r[1]); const p = keluar.get(k); if (p) p.push(r); else keluar.set(k, [r]); n++; }
  const hasil: Loop[] = [];
  while (n > 0) {
    let awal: [number, number, number, number] | undefined;
    for (const [k, p] of keluar) { if (p.length) { awal = p[0]; break; } keluar.delete(k); }
    if (!awal) break;
    const isi: number[] = [];
    let r = awal;
    for (;;) {
      const p = keluar.get(kunciTitik(r[0], r[1]))!;
      p.splice(p.indexOf(r), 1);
      n--;
      isi.push(r[0], r[1]);
      const q = keluar.get(kunciTitik(r[2], r[3]));
      if (!q?.length) { if (r[2] === awal[0] && r[3] === awal[1]) break; return []; }
      if (r[2] === awal[0] && r[3] === awal[1] && !q.length) break;
      // Belok sedekat mungkin ke kanan-dalam: sudut terkecil dari arah balik.
      const balik = Math.atan2(r[1] - r[3], r[0] - r[2]);
      let [pilih, kecil] = [q[0]!, Infinity];
      for (const x of q) { let s = balik - Math.atan2(x[3] - x[1], x[2] - x[0]); while (s <= 1e-12) s += Math.PI * 2; if (s < kecil) { kecil = s; pilih = x; } }
      if (r[2] === awal[0] && r[3] === awal[1]) { const x = q.find((y) => y === awal); if (!x) break; }
      r = pilih;
    }
    hasil.push(Int32Array.from(isi));
  }
  return hasil;
}
const ruasLoop = (t: ArrayLike<number>): [number, number, number, number][] => { const h: [number, number, number, number][] = []; for (let i = 0; i < t.length; i += 2) { const j = (i + 2) % t.length; h.push([t[i]!, t[i + 1]!, t[j]!, t[j + 1]!]); } return h; };
const kunciRuas = (r: readonly [number, number, number, number]) => `${kunciTitik(r[0], r[1])}>${kunciTitik(r[2], r[3])}`;
const kunciBalik = (r: readonly [number, number, number, number]) => `${kunciTitik(r[2], r[3])}>${kunciTitik(r[0], r[1])}`;
/** Gabungkan dua keping. null kalau hasilnya bukan satu bentuk utuh. */
function gabung(a: Loop, b: Loop): Loop | null {
  const [ra, rb] = [ruasLoop(a), ruasLoop(b)];
  const [ka, kb] = [new Set(ra.map(kunciRuas)), new Set(rb.map(kunciRuas))];
  const sisa = [...ra.filter((r) => !kb.has(kunciBalik(r))), ...rb.filter((r) => !ka.has(kunciBalik(r)))];
  const l = telusuri(sisa);
  return l.length === 1 && sederhana(l[0]!) && luas2(l[0]!) === luas2(a) + luas2(b) ? l[0]! : null;
}
/** Tidak ada titik yang dilewati dua kali. */
const sederhana = (t: Loop) => { const s = new Set<number>(); for (let i = 0; i < t.length; i += 2) s.add(kunciTitik(t[i]!, t[i + 1]!)); return s.size === t.length / 2; };

/** Pasang benda satu per satu. Kalau serpihannya tidak bisa digabung utuh, bendanya pindah tempat dan dicoba lagi. */
function kejutan(asal: Loop[], w: number, h: number, r: Acak, jumlah: number): { loop: Loop[]; figur: (Figur | null)[] } {
  const loop = [...asal];
  const figur: (Figur | null)[] = asal.map(() => null);
  const ukuran = Math.sqrt((w * h) / asal.length);
  const R = ukuran * 0.8;
  const letak: [number, number][] = [];
  const mulai = Math.floor(r() * FIGUR.length);
  const kotak = loop.map(kotakLoop);
  for (let ulang = 0; letak.length < jumlah && ulang < jumlah * 60 + 200; ulang++) {
    if (R * 3.2 > Math.min(w, h)) break;
    const [x, y] = [antara(r, R * 1.45, w - R * 1.45), antara(r, R * 1.45, h - R * 1.45)];
    // Mulai longgar, lalu merapat kalau tempatnya makin susah dicari.
    const jarak = R * (ulang < jumlah * 30 ? 3.5 : 3);
    if (letak.some(([a, b]) => Math.hypot(a - x, b - y) < jarak)) continue;
    const nama = FIGUR[(mulai + letak.length) % FIGUR.length]!;
    const putar = antara(r, -0.42, 0.42);
    const [c, s] = [Math.cos(putar), Math.sin(putar)];
    const isi: number[] = [];
    for (const [a, b] of bentukFigur(nama)) { const [px, py] = [Math.round(x + (a * c - b * s) * R), Math.round(y + (a * s + b * c) * R)]; const k = isi.length; if (!k || isi[k - 2] !== px || isi[k - 1] !== py) isi.push(px, py); }
    let g: Loop = Int32Array.from(isi);
    if (luas2(g) < 0) g = Int32Array.from(ruasLoop(g).reverse().flatMap((q) => [q[2], q[3]]));
    const hasil = tanam(loop, kotak, g, ukuran);
    if (!hasil) continue;
    // Keping yang diganti dikosongkan di tempatnya, supaya nomor yang lain tidak bergeser.
    for (const i of hasil.buang) kotak[i] = HILANG;
    for (const l of hasil.sisa) { loop.push(l); kotak.push(kotakLoop(l)); figur.push(null); }
    loop.push(hasil.figur); kotak.push(kotakLoop(hasil.figur)); figur.push(nama);
    letak.push([x, y]);
  }
  const ada = kotak.map((k) => k !== HILANG);
  return { loop: loop.filter((_, i) => ada[i]), figur: figur.filter((_, i) => ada[i]) };
}
/** Tanam satu benda ke jaring keping. Tetangganya mengikuti lekuknya. */
function tanam(loop: Loop[], kotak: Kotak[], g: Loop, ukuran: number): { buang: number[]; sisa: Loop[]; figur: Loop } | null {
  const kg = kotakLoop(g);
  const kena: number[] = [];
  const ruasG = ruasLoop(g);
  /** Titik potong di tiap ruas benda, urut dari pangkalnya. */
  const potongG = ruasG.map((): { t: number; x: number; y: number }[] => []);
  /** Ruas jaring yang terpotong, dibagi dua di titik yang sama untuk kedua kepingnya. */
  const bagi = new Map<string, { t: number; x: number; y: number }[]>();
  for (let i = 0; i < loop.length; i++) {
    const k = kotak[i]!;
    if (k[0] > kg[2] || k[2] < kg[0] || k[1] > kg[3] || k[3] < kg[1]) continue;
    let sentuh = false;
    for (const r of ruasLoop(loop[i]!)) {
      if (Math.min(r[0], r[2]) > kg[2] || Math.max(r[0], r[2]) < kg[0] || Math.min(r[1], r[3]) > kg[3] || Math.max(r[1], r[3]) < kg[1]) continue;
      if (bagi.has(kunciBalik(r))) { sentuh = true; continue; }
      const titik: { t: number; x: number; y: number }[] = [];
      const [rx0, rx1, ry0, ry1] = [Math.min(r[0], r[2]), Math.max(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[1], r[3])];
      for (let q = 0; q < ruasG.length; q++) {
        const w = ruasG[q]!;
        const cx = w[0], cy = w[1], dx = w[2], dy = w[3];
        if ((cx < rx0 && dx < rx0) || (cx > rx1 && dx > rx1) || (cy < ry0 && dy < ry0) || (cy > ry1 && dy > ry1)) continue;
        const [a, b, c, d] = [sisi3(r[0], r[1], r[2], r[3], cx, cy), sisi3(r[0], r[1], r[2], r[3], dx, dy), sisi3(cx, cy, dx, dy, r[0], r[1]), sisi3(cx, cy, dx, dy, r[2], r[3])];
        if (a === 0 || b === 0 || c === 0 || d === 0) { if (potongRuas(...r, cx, cy, dx, dy)) return null; continue; }
        if (a > 0 === b > 0 || c > 0 === d > 0) continue;
        const t = c / (c - d);
        const [x, y] = [Math.round(r[0] + t * (r[2] - r[0])), Math.round(r[1] + t * (r[3] - r[1]))];
        if ((x === r[0] && y === r[1]) || (x === r[2] && y === r[3]) || (x === cx && y === cy) || (x === dx && y === dy)) return null;
        titik.push({ t, x, y });
        potongG[q]!.push({ t: a / (a - b), x, y });
      }
      if (titik.length) { titik.sort((p, q) => p.t - q.t); bagi.set(kunciRuas(r), titik); sentuh = true; }
    }
    if (sentuh || dalamPoligon(g, loop[i]![0]!, loop[i]![1]!)) kena.push(i);
  }
  if (!bagi.size) return null;
  const pecah = (r: [number, number, number, number], t: { x: number; y: number }[]) => { const p: [number, number, number, number][] = []; let [x, y] = [r[0], r[1]]; for (const q of t) { p.push([x, y, q.x, q.y]); [x, y] = [q.x, q.y]; } p.push([x, y, r[2], r[3]]); return p; };
  const g2 = ruasG.flatMap((r, q) => pecah(r, potongG[q]!.sort((a, b) => a.t - b.t)));
  const figur = Int32Array.from(g2.flatMap((r) => [r[0], r[1]]));
  if (!sederhana(figur)) return null;
  // Ruas jaring di luar benda, ditambah tepi benda yang dibaca mundur, membentuk sisa-sisa keping.
  const sisa: { l: Loop; asal: number }[] = [];
  let total = 0;
  for (const i of kena) {
    const luar: [number, number, number, number][] = [];
    for (const r of ruasLoop(loop[i]!)) {
      const maju = bagi.get(kunciRuas(r));
      const mundur = maju ? undefined : bagi.get(kunciBalik(r));
      for (const p of maju ? pecah(r, maju) : mundur ? pecah(r, [...mundur].reverse()) : [r]) if (!dalamPoligon(g, (p[0] + p[2]) / 2, (p[1] + p[3]) / 2)) luar.push(p);
    }
    for (const p of g2) if (dalamPoligon(loop[i]!, (p[0] + p[2]) / 2, (p[1] + p[3]) / 2)) luar.push([p[2], p[3], p[0], p[1]]);
    if (!luar.length) continue;
    const l = telusuri(luar);
    if (!l.length || l.some((x) => luas2(x) <= 0 || !sederhana(x))) return null;
    for (const x of l) { sisa.push({ l: x, asal: i }); total += luas2(x); }
  }
  // Pembulatan titik potong menggeser luasnya sangat sedikit, tapi jumlahnya harus tetap persis.
  if (total + luas2(figur) !== kena.reduce((s, i) => s + luas2(loop[i]!), 0)) return null;
  const batas = 0.35 * ukuran * ukuran * 2;
  const besar: Loop[] = [];
  const kecil: Loop[] = [];
  for (const i of kena) sisa.filter((x) => x.asal === i).sort((a, b) => luas2(b.l) - luas2(a.l)).forEach((x, n) => (n === 0 && luas2(x.l) > batas ? besar : kecil).push(x.l));
  for (const k of kecil) {
    const rk = new Set(ruasLoop(k).map(kunciBalik));
    const urut = besar.map((b, i) => ({ i, p: ruasLoop(b).reduce((s, r) => s + (rk.has(kunciRuas(r)) ? Math.hypot(r[2] - r[0], r[3] - r[1]) : 0), 0) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
    let jadi = false;
    for (const { i } of urut.slice(0, 3)) { const u = gabung(besar[i]!, k); if (u) { besar[i] = u; jadi = true; break; } }
    if (!jadi) return null;
  }
  return { buang: kena, sisa: besar, figur };
}

// ---- Merangkai sisi bersama ----
/** Dari kumpulan keping menjadi sisi yang dipakai bersama. Pasangan tiap ruas dicari dari ruas baliknya, jadi celah sekecil apa pun ketahuan. */
function rangkai(gaya: Gaya, w: number, h: number, loop: Loop[], figur: (Figur | null)[]): Potongan | null {
  const pemilik = new Map<number, Map<number, number>>();
  loop.forEach((t, i) => { for (let k = 0; k < t.length; k += 2) { const j = (k + 2) % t.length; const a = kunciTitik(t[k]!, t[k + 1]!); const m = pemilik.get(a) ?? new Map<number, number>(); m.set(kunciTitik(t[j]!, t[j + 1]!), i); pemilik.set(a, m); } });
  const sisi: Sisi[] = [];
  const indeks = new Map<string, number>();
  const keping: number[][] = [];
  for (let i = 0; i < loop.length; i++) {
    const t = loop[i]!;
    const n = t.length / 2;
    const seberang = Array.from({ length: n }, (_, k) => { const j = (k + 1) % n; const [x0, y0, x1, y1] = [t[2 * k]!, t[2 * k + 1]!, t[2 * j]!, t[2 * j + 1]!]; const b = pemilik.get(kunciTitik(x1, y1))?.get(kunciTitik(x0, y0)); if (b !== undefined) return b; return (x0 === x1 && (x0 === 0 || x0 === w)) || (y0 === y1 && (y0 === 0 || y0 === h)) ? -1 : -2; });
    if (seberang.includes(-2)) return null;
    // Pojok gambar tetap memisahkan dua sisi tepi, supaya kepingan pojok punya dua sisi lurus.
    const pisah = (k: number) => { const p = (k + n - 1) % n; if (seberang[k] !== seberang[p]) return true; if (seberang[k] !== -1) return false; return sisi3(t[2 * p]!, t[2 * p + 1]!, t[2 * k]!, t[2 * k + 1]!, t[(2 * k + 2) % (2 * n)]!, t[(2 * k + 3) % (2 * n)]!) !== 0; };
    let awal = 0;
    while (awal < n && !pisah(awal)) awal++;
    if (awal === n) awal = 0;
    const isi: number[] = [];
    for (let c = 0; c < n;) {
      const k0 = (awal + c) % n;
      const b = seberang[k0]!;
      const jalur: number[] = [t[2 * k0]!, t[2 * k0 + 1]!];
      do { const k = (awal + c) % n; const j = (k + 1) % n; jalur.push(t[2 * j]!, t[2 * j + 1]!); c++; } while (c < n && !pisah((awal + c) % n));
      const [x0, y0, x1, y1] = [jalur[0]!, jalur[1]!, jalur.at(-2)!, jalur.at(-1)!];
      const balik = b >= 0 && b < i ? indeks.get(`${b}>${i}:${x1},${y1}:${x0},${y0}`) : undefined;
      if (balik !== undefined) { isi.push(-(balik + 1)); continue; }
      if (b >= 0 && b < i) return null;
      indeks.set(`${i}>${b}:${x0},${y0}:${x1},${y1}`, sisi.length);
      sisi.push({ t: Int16Array.from(jalur), a: i, b });
      isi.push(sisi.length);
    }
    keping.push(isi);
  }
  return { gaya, w, h, sisi, keping, figur };
}

// ---- Membaca hasilnya ----
/** Garis tepi satu keping sebagai x0, y0, x1, y1, ... searah. */
export function garisKeping(p: Potongan, i: number): Int32Array {
  const isi: number[] = [];
  for (const s of p.keping[i]!) { const { t } = p.sisi[Math.abs(s) - 1]!; if (s > 0) for (let k = 0; k < t.length - 2; k++) isi.push(t[k]!); else for (let k = t.length - 2; k > 0; k -= 2) isi.push(t[k]!, t[k + 1]!); }
  return Int32Array.from(isi);
}
/** Titik berat tiap keping. */
export function pusatKeping(p: Potongan): [number, number][] {
  return p.keping.map((_, i) => { const t = garisKeping(p, i); let [l, x, y] = [0, 0, 0]; for (let k = 0; k < t.length; k += 2) { const j = (k + 2) % t.length; const c = t[k]! * t[j + 1]! - t[j]! * t[k + 1]!; l += c; x += (t[k]! + t[j]!) * c; y += (t[k + 1]! + t[j + 1]!) * c; } return [x / (3 * l), y / (3 * l)]; });
}
export interface Tetangga { keping: number; /** Panjang garis yang dipakai bersama. */ panjang: number }
/** Tetangga yang benar-benar berbagi sisi. Yang cuma bersentuhan di ujung tidak dihitung. */
export function tetanggaSemua(p: Potongan): Tetangga[][] {
  const hasil: Map<number, number>[] = p.keping.map(() => new Map());
  for (const { t, a, b } of p.sisi) { if (b < 0) continue; const l = Math.hypot(t[t.length - 2]! - t[0]!, t[t.length - 1]! - t[1]!); let q = 0; for (let k = 0; k < t.length - 2; k += 2) q += Math.hypot(t[k + 2]! - t[k]!, t[k + 3]! - t[k + 1]!); const v = Math.max(l, q); hasil[a]!.set(b, (hasil[a]!.get(b) ?? 0) + v); hasil[b]!.set(a, (hasil[b]!.get(a) ?? 0) + v); }
  const minimal = 0.12 * Math.sqrt((p.w * p.h) / p.keping.length);
  return hasil.map((m, i) => { const isi = [...m].map(([keping, panjang]) => ({ keping, panjang })).sort((x, y) => y.panjang - x.panjang); const ada = isi.filter((x) => x.panjang >= minimal); return ada.length ? ada : isi.slice(0, i >= 0 ? 1 : 0); });
}
export const pinggiran = (p: Potongan): boolean[] => p.keping.map((k) => k.some((s) => s > 0 && p.sisi[s - 1]!.b === -1));
/** Luasnya pas, tiap keping satu bentuk utuh, dan tidak ada yang bersilangan. */
export function periksa(p: Potongan): { ok: boolean; luas: number; rusak: number } {
  let [total, rusak] = [0, 0];
  for (let i = 0; i < p.keping.length; i++) { const t = garisKeping(p, i); const l = luas2(t); if (l <= 0 || !sederhana(t)) rusak++; total += l; }
  return { ok: total === 2 * p.w * p.h && rusak === 0, luas: total / 2 / (p.w * p.h), rusak };
}
/** Jumlah sebelum dipotong, untuk ditampilkan di halaman pilihan. */
export function perkiraanKeping(n: number, rasio: number) { const [w, h] = rasio >= 1 ? [PANJANG, PANJANG / rasio] : [PANJANG * rasio, PANJANG]; const { kolom, baris } = hitungKisi(n, w, h); return kolom * baris; }
