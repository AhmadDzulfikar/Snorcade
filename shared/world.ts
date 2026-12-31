import { Denah, type Kotak } from "./denah";

/** Denah lobby. Dipakai client dan bot. Titik (x, y) selalu di alas objek. */
export const TILE = 64;
/** Ruangannya sengaja lebar dan pendek, supaya seluruhnya muat dalam satu layar laptop. */
export const DUNIA = { w: 28 * TILE, h: 880, dinding: 250 };

export type JenisObjek = "mesin" | "sofa" | "minuman" | "gerobak" | "palka" | "cermin" | "skor" | "foto";
export interface Objek {
  id: string;
  jenis: JenisObjek;
  x: number;
  y: number;
  /** Alas yang tidak bisa diinjak. Kosong berarti menempel di dinding. */
  alas?: { w: number; h: number };
  /** Titik berdiri untuk memakai objek, relatif ke (x, y). */
  berdiri: { x: number; y: number };
}
const mesin = { w: 200, h: 64 };
const depan = { x: 0, y: 40 };
export const OBJEK: Objek[] = [
  { id: "kata", jenis: "mesin", x: 350, y: 505, alas: mesin, berdiri: depan },
  { id: "foto", jenis: "mesin", x: 896, y: 505, alas: mesin, berdiri: depan },
  { id: "balap", jenis: "mesin", x: 1436, y: 505, alas: mesin, berdiri: depan },
  { id: "puzzle", jenis: "mesin", x: 166, y: 800, alas: { w: 190, h: 58 }, berdiri: depan },
  { id: "sofa", jenis: "sofa", x: 640, y: 775, alas: { w: 230, h: 56 }, berdiri: { x: 0, y: 34 } },
  { id: "cermin", jenis: "cermin", x: 92, y: 335, alas: { w: 96, h: 34 }, berdiri: depan },
  { id: "dinding-foto", jenis: "foto", x: 560, y: 250, berdiri: { x: 0, y: 48 } },
  { id: "papan-skor", jenis: "skor", x: 1184, y: 338, alas: { w: 200, h: 44 }, berdiri: depan },
  // Pintu ruang rahasia, menempel di dinding.
  { id: "kubah", jenis: "palka", x: 1692, y: 262, berdiri: { x: 0, y: 40 } },
  // Pojok jajan: mesin minuman dan gerobak bunga bersebelahan di satu karpet.
  { id: "minuman", jenis: "minuman", x: 1385, y: 755, alas: { w: 120, h: 44 }, berdiri: depan },
  { id: "gerobak", jenis: "gerobak", x: 1570, y: 752, alas: { w: 190, h: 44 }, berdiri: depan },
];

/** Hiasan yang berdiri di lantai. Tidak bisa dipakai, tapi bisa ditabrak. */
export type JenisHiasan = "buku" | "lampuBaca" | "tiraiKiri" | "tiraiKanan" | "softboxKiri" | "softboxKanan" | "banTumpuk" | "banSatu" | "tanaman" | "tanamanTinggi" | "lampuLantai" | "meja" | "rakPuzzle";
export interface Hiasan { jenis: JenisHiasan; x: number; y: number; alas: { w: number; h: number } }
export const HIASAN: Hiasan[] = [
  { jenis: "buku", x: 196, y: 512, alas: { w: 76, h: 26 } },
  { jenis: "lampuBaca", x: 506, y: 470, alas: { w: 44, h: 18 } },
  { jenis: "tiraiKiri", x: 752, y: 448, alas: { w: 50, h: 16 } },
  { jenis: "tiraiKanan", x: 1040, y: 448, alas: { w: 50, h: 16 } },
  { jenis: "softboxKiri", x: 706, y: 545, alas: { w: 40, h: 16 } },
  { jenis: "softboxKanan", x: 1086, y: 545, alas: { w: 40, h: 16 } },
  { jenis: "banTumpuk", x: 1614, y: 500, alas: { w: 84, h: 28 } },
  { jenis: "banSatu", x: 1268, y: 548, alas: { w: 66, h: 22 } },
  { jenis: "tanamanTinggi", x: 1698, y: 632, alas: { w: 56, h: 22 } },
  { jenis: "lampuLantai", x: 470, y: 762, alas: { w: 40, h: 16 } },
  { jenis: "tanaman", x: 806, y: 742, alas: { w: 50, h: 20 } },
  { jenis: "tanaman", x: 960, y: 846, alas: { w: 50, h: 20 } },
  { jenis: "tanaman", x: 1304, y: 846, alas: { w: 50, h: 20 } },
  { jenis: "rakPuzzle", x: 356, y: 762, alas: { w: 104, h: 30 } },
  { jenis: "meja", x: 868, y: 786, alas: { w: 96, h: 34 } },
];
/** Keset di pintu masuk. Pemain muncul di atasnya. */
export const PINTU = { x: 1132, y: 838 };
/** Urut nomor pemain. */
export const MUNCUL = [{ x: 1082, y: 800 }, { x: 1182, y: 800 }, { x: 1132, y: 764 }, { x: 1030, y: 772 }, { x: 1234, y: 772 }, { x: 1010, y: 716 }] as const;

export { jepit, KAKI } from "./denah";
export const HALANGAN: Kotak[] = [...OBJEK, ...HIASAN].flatMap((o) => (o.alas ? [{ x: o.x - o.alas.w / 2, y: o.y - o.alas.h, w: o.alas.w, h: o.alas.h }] : []));
export const denahLobby = new Denah(DUNIA, HALANGAN);
export const { nabrak, batasi, geser } = denahLobby;
