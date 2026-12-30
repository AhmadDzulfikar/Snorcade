export interface Kotak { x: number; y: number; w: number; h: number }
/** Setengah lebar dan setengah tinggi kaki karakter. */
export const KAKI = { x: 20, y: 9 };
export const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Ruangan yang bisa dijalani: batas lantai, benda yang tidak bisa diinjak, dan cara meluncur di sisinya. */
export class Denah {
  constructor(readonly ukuran: { w: number; h: number; dinding: number }, readonly halangan: readonly Kotak[]) {}
  nabrak = (x: number, y: number): boolean => this.halangan.some((r) => x + KAKI.x > r.x && x - KAKI.x < r.x + r.w && y + KAKI.y > r.y && y - KAKI.y < r.y + r.h);
  batasi = (x: number, y: number) => ({ x: jepit(x, KAKI.x + 8, this.ukuran.w - KAKI.x - 8), y: jepit(y, this.ukuran.dinding + 16, this.ukuran.h - 18) });
  /** Geser per sumbu, supaya karakter meluncur di sisi objek dan tidak nyangkut. */
  geser = (x: number, y: number, dx: number, dy: number): { x: number; y: number } => {
    let p = this.batasi(x + dx, y);
    if (this.nabrak(p.x, p.y)) p = { x, y };
    const q = this.batasi(p.x, p.y + dy);
    return this.nabrak(q.x, q.y) ? p : q;
  };
}
