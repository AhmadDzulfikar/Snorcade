import { acakUrut, type Acak, type Ubin, uraikan } from "./papan";
import type { Tingkat } from "./balance";
import type { Kamus } from "./kamus";
import type { Kiriman } from "./pertarungan";

const HURUF = "abcdefghijklmnopqrstuvwxyz";
const nomor = (h: string) => (h === "qu" ? 16 : HURUF.indexOf(h));

/** Mencari kata umum yang bisa dibuat dari sebuah papan. Ribuan kata disaring dengan satu operasi bit masing-masing. */
export class Pencari {
  private topeng: Uint32Array;
  private isi: Uint8Array;
  readonly kata: string[];
  private berarti: Uint8Array;
  constructor(kamus: Kamus) {
    this.kata = kamus.umum;
    this.topeng = new Uint32Array(this.kata.length);
    this.isi = new Uint8Array(this.kata.length * 26);
    this.berarti = new Uint8Array(this.kata.length);
    this.kata.forEach((k, i) => { for (const h of uraikan(k)) { const n = nomor(h); this.topeng[i]! |= 1 << n; this.isi[i * 26 + n]!++; } this.berarti[i] = kamus.cari(k) ? 1 : 0; });
  }
  /** Nomor kata yang bisa dibuat. Nomor kecil berarti kata yang lebih umum. */
  bisa(papan: readonly Ubin[], o: { kosakata: number; arti?: boolean; tanpa?: readonly string[]; maks?: number }): number[] {
    const punya = new Uint8Array(26);
    let bebas = 0;
    let ada = 0;
    for (const u of papan) if (!u.kunci) { if (u.huruf === "?") bebas++; else { const n = nomor(u.huruf); punya[n]!++; ada |= 1 << n; } }
    const tanpa = new Set(o.tanpa ?? []);
    const hasil: number[] = [];
    const n = Math.min(o.kosakata, this.kata.length);
    for (let i = 0; i < n; i++) {
      if ((!bebas && (this.topeng[i]! & ~ada) !== 0) || (o.arti && !this.berarti[i]) || this.kata[i]!.length > (o.maks ?? 99)) continue;
      let kurang = 0;
      for (let h = 0; h < 26 && kurang <= bebas; h++) kurang += Math.max(0, this.isi[i * 26 + h]! - punya[h]!);
      if (kurang <= bebas && !tanpa.has(this.kata[i]!)) hasil.push(i);
    }
    return hasil;
  }
  private khusus: { isi: Uint8Array; topeng: number; kata: string }[] = [];
  /** Kata yang artinya sudah diperiksa: daftar kosakata sulit, ditambah kata biasa yang artinya ditulis sendiri. */
  aturDiperiksa(kata: Iterable<string>) {
    this.khusus = [...new Set(kata)].map((k) => { const isi = new Uint8Array(26); let topeng = 0; for (const h of uraikan(k)) { const n = nomor(h); isi[n]!++; topeng |= 1 << n; } return { isi, topeng, kata: k }; });
  }
  diperiksa(papan: readonly Ubin[], tanpa: readonly string[]): string[] {
    const punya = new Uint8Array(26);
    let bebas = 0;
    let ada = 0;
    for (const u of papan) if (!u.kunci) { if (u.huruf === "?") bebas++; else { const n = nomor(u.huruf); punya[n]!++; ada |= 1 << n; } }
    const pakai = new Set(tanpa);
    return this.khusus.filter((x) => {
      if ((!bebas && (x.topeng & ~ada) !== 0) || pakai.has(x.kata)) return false;
      let kurang = 0;
      for (let h = 0; h < 26 && kurang <= bebas; h++) kurang += Math.max(0, x.isi[h]! - punya[h]!);
      return kurang <= bebas;
    }).map((x) => x.kata);
  }
  /** Kata umum terbaik di papan ini, untuk baris "Bisa juga". */
  terbaik(papan: readonly Ubin[], tanpa: readonly string[] = [], kosakata = 8_000): string | null {
    let hasil: string | null = null;
    for (const i of this.bisa(papan, { kosakata, arti: true, tanpa })) if (!hasil || this.kata[i]!.length > hasil.length) hasil = this.kata[i]!;
    return hasil;
  }
}
const URUT_JENIS = { emas: 0, tempurung: 1, es: 2, cabai: 3, madu: 4, biasa: 5, lumpur: 6, pelangi: 7 } as const;
/** Kotak yang dipilih untuk sebuah huruf: yang spesial dulu, lalu biasa, lumpur, dan pelangi paling akhir. */
export function kotakUntuk(papan: readonly Ubin[], huruf: string, terpakai: ReadonlySet<number>): number | null {
  let pilih: number | null = null;
  papan.forEach((u, i) => {
    if (terpakai.has(i) || u.kunci || (u.huruf !== huruf && u.huruf !== "?")) return;
    if (pilih === null || URUT_JENIS[u.jenis] < URUT_JENIS[papan[pilih]!.jenis]) pilih = i;
  });
  return pilih;
}
/** Susun kata dari papan. Null kalau hurufnya kurang. */
export function susun(kata: string, papan: readonly Ubin[]): Kiriman | null {
  const terpakai = new Set<number>();
  const kotak: number[] = [];
  const huruf = uraikan(kata);
  for (const h of huruf) { const n = kotakUntuk(papan, h, terpakai); if (n === null) return null; terpakai.add(n); kotak.push(n); }
  return { kotak, huruf };
}

/** Pilihan kata bot. Tidak selalu yang terbaik, dan selalu kata yang punya arti supaya bisa dipelajari. */
export function kataBot(c: Pencari, papan: readonly Ubin[], t: Tingkat, dipakai: readonly string[], r: Acak, tambahPanjang = 0): Kiriman | null {
  const calon = c.bisa(papan, { kosakata: t.kosakata, arti: true, tanpa: dipakai });
  if (!calon.length) return null;
  const panjang = new Map<number, number[]>();
  for (const i of calon) { const n = c.kata[i]!.length; panjang.set(n, [...(panjang.get(n) ?? []), i]); }
  const nasib = r();
  const bobot = nasib < t.buntu ? [2, 3] : t.panjang;
  const lebih = tambahPanjang + (nasib > 1 - t.mujur ? 1 : 0);
  const pilihan = bobot.map((b, i) => [i + 3 + lebih, b] as const).filter(([, b]) => b > 0);
  let x = r() * pilihan.reduce((a, [, b]) => a + b, 0);
  let mau = pilihan.find(([, b]) => (x -= b) <= 0)?.[0] ?? 3;
  // Kalau tidak menemukan kata sepanjang itu, dia puas dengan yang lebih pendek.
  while (mau > 3 && !panjang.has(mau)) mau--;
  const daftar = panjang.get(mau) ?? panjang.get(Math.min(...panjang.keys()))!;
  return susun(c.kata[acakUrut(daftar, r)[0]!]!, papan);
}
