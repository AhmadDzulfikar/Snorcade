import { BOBOT } from "./balance";
import { ENAM } from "./enam";

export type JenisUbin = "biasa" | "madu" | "cabai" | "es" | "tempurung" | "emas" | "pelangi" | "lumpur";
export interface Ubin {
  /** Tetap sama selama ubinnya ada, supaya gambarnya bisa mengikuti. */ id: number;
  /** Satu huruf, atau "qu". Pelangi memakai "?" sampai dipakai. */ huruf: string;
  jenis: JenisUbin;
  /** Tidak bisa dipakai di ronde ini, misalnya habis dicakar. */ kunci: boolean;
}
export const UKURAN = 16;
export const VOKAL = "aeiou";
const VOKAL_MIN = 5;
/** Huruf yang sama paling banyak dua, kecuali yang memang sering dipakai. */
const batasHuruf = (h: string) => ("eastr".includes(h) ? 3 : 2);

export type Acak = () => number;
/** Pengacak kecil dengan seed. Hasilnya sama di server dan semua laptop. */
export function acakDari(seed: number): Acak {
  let a = seed | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Seed turunan untuk ronde dan pemain tertentu. */
export const campur = (...n: number[]) => n.reduce((h, x) => Math.imul(h ^ (x + 0x9e3779b9), 0x85ebca6b) ^ (h >>> 13), 0x1b873593) >>> 0;
const pilih = <T>(d: readonly T[], r: Acak) => d[Math.floor(r() * d.length)]!;
export const acakUrut = <T>(d: readonly T[], r: Acak) => { const a = [...d]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };

/** Kata menjadi ubin-ubinnya. "Qu" selalu satu ubin. */
export const uraikan = (k: string): string[] => k.match(/qu|./g) ?? [];
const hitung = (h: readonly string[]) => { const m = new Map<string, number>(); for (const x of h) m.set(x, (m.get(x) ?? 0) + 1); return m; };
/** Isi huruf tiap kata tanaman, dihitung sekali saja karena dipakai di setiap papan. */
const TANAMAN = ENAM.map((k) => [...hitung([...k])]);
const kurang = (isi: readonly (readonly [string, number])[], punya: Map<string, number>) => { const k: string[] = []; for (const [h, n] of isi) for (let i = punya.get(h) ?? 0; i < n; i++) k.push(h); return k; };

/** Papan memenuhi aturan: cukup vokal, tidak ada huruf yang menumpuk, dan ada kata umum 6 huruf yang bisa dibuat. */
export function papanSah(huruf: readonly string[]): boolean {
  const m = hitung(huruf);
  if (huruf.filter((h) => VOKAL.includes(h)).length < VOKAL_MIN) return false;
  for (const [h, n] of m) if (h !== "?" && n > batasHuruf(h)) return false;
  return TANAMAN.some((k) => kurang(k, m).length <= (m.get("?") ?? 0));
}

/**
 * Huruf pengganti sebanyak `n` untuk menemani huruf yang tersisa.
 * Caranya menanam satu kata umum 6 huruf, lalu mengisi sisanya dengan acak. Server tidak perlu tahu seluruh kamus.
 * `tanam`: tanam salah satu kata ini sebagai gantinya. Aturan papannya tetap sama.
 */
export function isiHuruf(sisa: readonly string[], n: number, r: Acak, tanam?: readonly string[]): string[] | null {
  const punya = hitung(sisa);
  const boleh = (tambah: readonly string[]) => { const m = hitung([...sisa, ...tambah]); return tambah.every((h) => m.get(h)! <= batasHuruf(h)); };
  const vokal = sisa.filter((h) => VOKAL.includes(h)).length;
  const calon = (tanam ? tanam.map((k) => [...hitung(uraikan(k))]) : TANAMAN).map((k) => kurang(k, punya)).filter((k) => k.length <= n && vokal + k.filter((h) => VOKAL.includes(h)).length + (n - k.length) >= VOKAL_MIN && boleh(k));
  if (!calon.length) return null;
  for (let coba = 0; coba < 60; coba++) {
    const isi = [...pilih(calon, r)];
    let v = vokal + isi.filter((h) => VOKAL.includes(h)).length;
    let macet = false;
    while (isi.length < n && !macet) {
      // Jatah vokal yang belum terpenuhi didahulukan.
      const perluVokal = VOKAL_MIN - v >= n - isi.length;
      const m = hitung([...sisa, ...isi]);
      const huruf = Object.entries(BOBOT).filter(([h]) => (m.get(h) ?? 0) < batasHuruf(h) && (!perluVokal || VOKAL.includes(h)) && (v < 7 || !VOKAL.includes(h)));
      const total = huruf.reduce((a, [, b]) => a + b, 0);
      if (!total) { macet = true; break; }
      let x = r() * total;
      const h = huruf.find(([, b]) => (x -= b) <= 0)?.[0] ?? huruf[0]![0];
      if (VOKAL.includes(h)) v++;
      isi.push(h);
    }
    if (!macet && papanSah([...sisa, ...isi])) return acakUrut(isi, r);
  }
  return null;
}

/** Papan baru yang utuh. Ubin yang `dijaga` tetap di tempatnya. */
export function papanBaru(r: Acak, idAwal: number, dijaga: readonly (Ubin | null)[] = []): Ubin[] {
  const tetap = Array.from({ length: UKURAN }, (_, i) => dijaga[i] ?? null);
  const sisa = tetap.filter((u): u is Ubin => u !== null).map((u) => u.huruf);
  const isi = isiHuruf(sisa, UKURAN - sisa.length, r) ?? isiHuruf([], UKURAN - sisa.length, r)!;
  let id = idAwal;
  let k = 0;
  return tetap.map((u) => u ?? { id: id++, huruf: isi[k++]!, jenis: "biasa", kunci: false });
}

/** Ganti ubin yang dipakai. Kalau sisa hurufnya tidak bisa menghasilkan kata bagus, beberapa ubin biasa ikut diganti. */
export function isiUlang(papan: readonly Ubin[], dipakai: readonly number[], idAwal: number, r: Acak, spesial: JenisUbin | null, tanam: readonly string[] = []): Ubin[] {
  let ganti = new Set(dipakai);
  let isi: string[] | null = null;
  // Kata titipan dicoba dulu. Kalau huruf yang tersisa tidak cocok, beberapa ubin biasa boleh ikut diganti.
  const coba = new Set(dipakai);
  for (let n = 0; tanam.length && dipakai.length && n < 6; n++) {
    isi = isiHuruf(papan.filter((_, i) => !coba.has(i)).map((u) => u.huruf), coba.size, r, tanam);
    if (isi) { ganti = coba; break; }
    const biasa = papan.map((u, i) => [u, i] as const).filter(([u, i]) => !coba.has(i) && u.jenis === "biasa");
    if (!biasa.length) break;
    coba.add(pilih(biasa, r)[1]);
  }
  while (!isi) {
    isi = isiHuruf(papan.filter((_, i) => !ganti.has(i)).map((u) => u.huruf), ganti.size, r);
    if (isi) break;
    const biasa = papan.map((u, i) => [u, i] as const).filter(([u, i]) => !ganti.has(i) && (u.jenis === "biasa" || u.jenis === "lumpur"));
    if (!biasa.length) { isi = isiHuruf([], ganti.size, r) ?? [...ganti].map(() => "e"); break; }
    ganti.add(pilih(biasa, r)[1]);
  }
  let id = idAwal;
  let k = 0;
  const baru = papan.map((u, i): Ubin => (ganti.has(i) ? { id: id++, huruf: isi[k++]!, jenis: "biasa", kunci: false } : { ...u, kunci: false }));
  if (spesial && ganti.size) {
    // Pelangi kehilangan hurufnya, jadi vokal terakhir yang dibutuhkan papan tidak boleh terpilih.
    const vokal = baru.filter((u) => VOKAL.includes(u.huruf)).length;
    const calon = [...dipakai].filter((x) => spesial !== "pelangi" || vokal > VOKAL_MIN || !VOKAL.includes(baru[x]!.huruf));
    const i = pilih(calon.length ? calon : [...dipakai], r);
    baru[i] = { ...baru[i]!, jenis: spesial, huruf: spesial === "pelangi" ? "?" : baru[i]!.huruf };
  }
  return baru;
}
