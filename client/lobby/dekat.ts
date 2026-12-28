import type { Objek } from "../../shared/world";

const MUNCUL = 78;
const HILANG = 118;
/** Jarak ke titik berdiri. Objek lebar dihitung dari tepinya, bukan cuma dari tengah. */
export function jarak(o: Objek, x: number, y: number) {
  const lebar = Math.max(0, (o.alas?.w ?? 260) / 2 - 50);
  return Math.hypot(Math.max(0, Math.abs(x - o.x - o.berdiri.x) - lebar), y - o.y - o.berdiri.y);
}
/** Muncul di jarak dekat, baru hilang di jarak yang lebih jauh, supaya tombol tidak berkedip. */
export class Dekat {
  kini: Objek | null = null;
  constructor(private daftar: Objek[]) {}
  perbarui(x: number, y: number): Objek | null {
    if (this.kini && jarak(this.kini, x, y) > HILANG) this.kini = null;
    let j = this.kini ? jarak(this.kini, x, y) - 20 : MUNCUL;
    for (const o of this.daftar) {
      const d = jarak(o, x, y);
      if (o !== this.kini && d < j) { j = d; this.kini = o; }
    }
    return this.kini;
  }
}
