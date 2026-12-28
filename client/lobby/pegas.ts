/** Pegas sederhana untuk squash and stretch. Nilai istirahatnya 1. */
export class Pegas {
  v = 1;
  private laju = 0;
  constructor(private kaku = 320, private redam = 13) {}
  tendang(laju: number) { this.laju += laju; }
  perbarui(dt: number) {
    // Dua langkah kecil supaya tetap stabil di 30 fps.
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      this.laju += (-(this.v - 1) * this.kaku - this.laju * this.redam) * h;
      this.v += this.laju * h;
    }
    this.v = Math.min(1.4, Math.max(0.6, this.v));
    return this.v;
  }
}
