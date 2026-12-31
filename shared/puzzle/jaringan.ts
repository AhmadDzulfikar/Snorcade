import { MESIN } from "../mesin";
import { type Kelompok, kunci, type Meja, type MejaRingkas, type ModePuzzle, type Nampan, type Tempat } from "./aturan";
import type { Gaya } from "./potong";

export const KURSI_PUZZLE = MESIN.puzzle!.kapasitas;
export const JUMLAH_KEPING = [60, 150, 300, 500, 1000, 1500, 2000] as const;

/** Pilihan di ruang tunggu. Ditentukan pemegang kotak, dan terlihat semua orang. */
export interface PilihanPuzzle { gambar: string; jumlah: number; gaya: Gaya; kejutan: boolean; mode: ModePuzzle; putar: boolean; bayangan: boolean }
/** Puzzle yang sedang dimainkan. `kunci` sama di semua laptop dan di simpanan. */
export interface InfoPuzzle extends PilihanPuzzle { kunci: string; judul: string; n: number; w: number; h: number; benih: number; /** Gambar bawaan sudah ada di semua laptop, yang lain dikirim. */ bawaan: boolean }
export interface WaktuPuzzle { /** Yang sudah terkumpul, dalam milidetik. */ lama: number; /** Jam server sejak waktunya berjalan lagi, atau null kalau berhenti. */ sejak: number | null }
export interface SumbanganPuzzle { nama: string; pasang: number; pinggir: number; akhir: boolean }
export interface StatusPuzzle {
  tahap: "pilih" | "siap" | "main" | "selesai";
  /** Kursi yang menentukan pilihan. */ pemegang: number;
  pilihan: PilihanPuzzle;
  mau: (string | null)[];
  info: InfoPuzzle | null;
  waktu: WaktuPuzzle;
  /** Persen gambar dan potongan yang sudah sampai di tiap kursi. */ punya: number[];
  sumbangan: SumbanganPuzzle[];
  petunjuk: number;
}
/** Kejadian pasti. Semua laptop menerapkannya dengan urutan yang sama. Kelompok disebut lewat salah satu kepingnya. */
export type UbahPuzzle =
  | { j: "ambil"; s: number; g: number[]; z: number; /** Nomor aksi pengirimnya, supaya dia tahu mana yang sudah dijawab. */ u: number }
  | { j: "taruh"; s: number; g: number[]; t: number[][]; /** Keping lain yang disatukan ke kelompok pertama. */ gabung: number[]; kunci: boolean; z: number; u: number }
  | { j: "lepas"; s: number }
  | { j: "ratakan"; s: number; t: number[][] }
  | { j: "nampan"; n: number; isi: Nampan | null }
  | { j: "masuk"; g: number[]; n: number; z: number };
/** Gerakan tangan dan keping yang diseret, 12 kali per detik. Boleh hilang satu dua. */
export const LAJU_TANGAN = 1000 / 12;
export interface GerakTangan { x: number; y: number; /** Kelompok yang diseret, dan geserannya sejak diambil. */ d?: [number, number] }

const paksa = (m: Meja, a: Kelompok, b: Kelompok): Kelompok => {
  if (a === b) return a;
  const [besar, kecil] = a.isi.length >= b.isi.length ? [a, b] : [b, a];
  for (const i of kecil.isi) { besar.isi.push(i); m.di[i] = besar.id; }
  m.kelompok.delete(kecil.id);
  return besar;
};
export const kelompokDi = (m: Meja, keping: number) => m.kelompok.get(m.di[keping]!)!;
/** Terapkan kabar server. Aman diulang, jadi laptop yang sudah lebih dulu menebak hasilnya tidak berubah lagi. */
export function terapkan(m: Meja, u: UbahPuzzle): void {
  switch (u.j) {
    case "ambil": for (const i of u.g) { const g = kelompokDi(m, i); if (g.kunci) continue; g.pegang = u.s; g.z = u.z + u.g.indexOf(i); } m.z = Math.max(m.z, u.z + u.g.length); return;
    case "lepas": for (const g of m.kelompok.values()) if (g.pegang === u.s) g.pegang = null; return;
    case "taruh": {
      u.g.forEach((i, n) => { const g = kelompokDi(m, i); const [k, x, y] = u.t[n]!; Object.assign(g, { k, x, y, pegang: null, z: u.z + n }); });
      if (u.gabung.length) { let g = kelompokDi(m, u.g[0]!); for (const i of u.gabung) g = paksa(m, g, kelompokDi(m, i)); const [k, x, y] = u.t[0]!; Object.assign(g, { k, x, y, pegang: null, nampan: -1, z: u.z }); }
      if (u.kunci) for (const i of u.g) kunci(m, m.di[i]!, u.s);
      m.z = Math.max(m.z, u.z + u.g.length);
      return;
    }
    case "ratakan": for (const [i, x, y] of u.t) { const g = kelompokDi(m, i!); if (g.pegang === null && !g.kunci) { g.x = x!; g.y = y!; } } return;
    case "nampan": m.nampan[u.n] = u.isi; if (!u.isi) for (const g of m.kelompok.values()) if (g.nampan === u.n) g.nampan = -1; return;
    case "masuk": u.g.forEach((i, n) => { const g = kelompokDi(m, i); if (g.kunci) return; g.nampan = u.n; g.pegang = null; g.z = u.z + n; }); m.z = Math.max(m.z, u.z + u.g.length); return;
  }
}
export const tempatDari = (t: readonly number[]): Tempat => ({ k: t[0]!, x: t[1]!, y: t[2]! });
/** Isi penyimpanan server: posisi dan nomor saja. Tidak pernah ada gambar, nama, atau ID pemain. */
export interface SimpananServer { status: Pick<StatusPuzzle, "pilihan" | "info" | "petunjuk"> & { waktu: number; tahap: "main" }; meja: MejaRingkas }

// ---- Pesan biner: gambar dan potongan lewat server, tidak disimpan ----
/** Satu bagian paling besar segini. */
export const BAGIAN = 200 * 1024;
export const KEPALA_BINER = 8;
/** Kepala: [tujuan, jenis, nomor bagian 2 byte, jumlah bagian 2 byte, dua byte kosong]. Server mengganti byte pertama dengan kursi pengirim. */
export function bungkus(tujuan: number, jenis: number, nomor: number, jumlah: number, isi: Uint8Array): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(KEPALA_BINER + isi.length);
  new DataView(b.buffer).setUint8(0, tujuan); b[1] = jenis;
  new DataView(b.buffer).setUint16(2, nomor); new DataView(b.buffer).setUint16(4, jumlah);
  b.set(isi, KEPALA_BINER);
  return b;
}
export function bongkar(d: ArrayBuffer): { dari: number; jenis: number; nomor: number; jumlah: number; isi: Uint8Array<ArrayBuffer> } | null {
  if (d.byteLength <= KEPALA_BINER) return null;
  const v = new DataView(d);
  return { dari: v.getUint8(0), jenis: v.getUint8(1), nomor: v.getUint16(2), jumlah: v.getUint16(4), isi: new Uint8Array(d, KEPALA_BINER) };
}
