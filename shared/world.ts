/** Denah lobby. Dipakai client dan bot. Titik (x, y) selalu di alas objek. */
export const TILE = 64;
export const DUNIA = { w: 28 * TILE, h: 18 * TILE, dinding: 210 };

export interface Kotak { x: number; y: number; w: number; h: number }
export type JenisObjek = "mesin" | "kain" | "sofa" | "minuman" | "cermin" | "skor" | "foto";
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
  { id: "tepuk", jenis: "mesin", x: 380, y: 500, alas: mesin, berdiri: depan },
  { id: "foto", jenis: "mesin", x: 896, y: 470, alas: mesin, berdiri: depan },
  { id: "balap", jenis: "mesin", x: 1412, y: 500, alas: mesin, berdiri: depan },
  { id: "gurita", jenis: "kain", x: 220, y: 850, alas: { w: 170, h: 56 }, berdiri: depan },
  { id: "penguin", jenis: "kain", x: 1190, y: 900, alas: { w: 170, h: 56 }, berdiri: depan },
  { id: "gajah", jenis: "kain", x: 1575, y: 850, alas: { w: 170, h: 56 }, berdiri: depan },
  { id: "sofa", jenis: "sofa", x: 610, y: 850, alas: { w: 230, h: 56 }, berdiri: { x: 0, y: 34 } },
  { id: "cermin", jenis: "cermin", x: 120, y: 262, alas: { w: 96, h: 34 }, berdiri: depan },
  { id: "dinding-foto", jenis: "foto", x: 590, y: 210, berdiri: { x: 0, y: 44 } },
  { id: "papan-skor", jenis: "skor", x: 1190, y: 272, alas: { w: 200, h: 44 }, berdiri: depan },
  { id: "minuman", jenis: "minuman", x: 1660, y: 272, alas: { w: 120, h: 44 }, berdiri: depan },
];
export const PINTU = { x: 896, y: DUNIA.h };
export const MUNCUL = [{ x: 846, y: 1040 }, { x: 946, y: 1040 }] as const;

/** Setengah lebar dan setengah tinggi kaki karakter. */
export const KAKI = { x: 20, y: 9 };
export const HALANGAN: Kotak[] = OBJEK.flatMap((o) => (o.alas ? [{ x: o.x - o.alas.w / 2, y: o.y - o.alas.h, w: o.alas.w, h: o.alas.h }] : []));

export function nabrak(x: number, y: number): boolean {
  return HALANGAN.some((r) => x + KAKI.x > r.x && x - KAKI.x < r.x + r.w && y + KAKI.y > r.y && y - KAKI.y < r.y + r.h);
}
export const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const batasi = (x: number, y: number) => ({
  x: jepit(x, KAKI.x + 8, DUNIA.w - KAKI.x - 8),
  y: jepit(y, DUNIA.dinding + 16, DUNIA.h - 18),
});

/** Geser per sumbu, supaya karakter meluncur di sisi objek dan tidak nyangkut. */
export function geser(x: number, y: number, dx: number, dy: number): { x: number; y: number } {
  let p = batasi(x + dx, y);
  if (nabrak(p.x, p.y)) p = { x, y };
  const q = batasi(p.x, p.y + dy);
  return nabrak(q.x, q.y) ? p : q;
}
