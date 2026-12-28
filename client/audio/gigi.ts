import { MESIN } from "./mix";

/** Putaran mesin untuk satu kecepatan di gigi tertentu. `v` 1 berarti kecepatan penuh tanpa boost. */
function putaran(v: number, gigi: number): number {
  const M = MESIN;
  const lo = gigi === 0 ? 0 : M.gigi[gigi - 1]!;
  const hi = M.gigi[gigi] ?? 1;
  const f = Math.max(0, (v - lo) / (hi - lo));
  const [a, b] = gigi === 0 ? [M.langsam, M.atas] : [M.bawah, gigi === M.gigi.length ? M.jelajah : M.atas];
  return Math.min(1.2, a + (b - a) * f);
}
export const gigiDari = (v: number) => { let g = 0; while (g < MESIN.gigi.length && v > MESIN.gigi[g]!) g++; return g; };
/** Versi tanpa ingatan, untuk kart lawan. */
export const putaranDari = (v: number) => putaran(v, gigiDari(v));

/** Mesin sendiri: gigi naik turun dengan jeda, jadi terdengar naik, turun sebentar, lalu naik lagi. */
export class Gigi {
  gigi = 0;
  rpm: number = MESIN.langsam;
  /** Sisa waktu perpindahan gigi. */
  pindah = 0;
  /** Seberapa berat mesin bekerja, 0 sampai 1. */
  beban = 0;
  langkah(dt: number, o: { v: number; gas: number; udara?: boolean; boost?: boolean; diam?: boolean }) {
    const v = Math.max(0, o.v);
    // Turun gigi sedikit lebih lambat daripada naik, supaya tidak bolak-balik di batasnya.
    const naik = gigiDari(v);
    const turun = gigiDari(v + 0.05);
    const tuju = naik > this.gigi ? this.gigi + 1 : turun < this.gigi ? this.gigi - 1 : this.gigi;
    if (tuju !== this.gigi && this.pindah <= 0 && !o.udara) { this.gigi = tuju; this.pindah = MESIN.pindah; }
    this.pindah = Math.max(0, this.pindah - dt);
    let ke = o.diam ? MESIN.langsam + o.gas * 0.5 : putaran(v, this.gigi) * (o.gas > 0.1 ? 1 : 0.86);
    if (o.udara) ke = Math.min(1.1, ke + 0.14);
    if (o.boost) ke = Math.min(1.2, ke + MESIN.boost);
    // Saat pindah gigi putarannya jatuh cepat, lalu mengejar lagi.
    this.rpm += (Math.max(MESIN.langsam, ke) - this.rpm) * (1 - Math.exp(-dt * (this.pindah > 0 ? 22 : o.boost ? 9 : 7)));
    this.beban += ((this.pindah > 0 ? 0.35 : o.gas > 0.1 ? 1 : 0.25) - this.beban) * (1 - Math.exp(-dt * 14));
    return this;
  }
}
