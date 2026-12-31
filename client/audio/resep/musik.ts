import { type Acak, Kanvas } from "../olah";

/** Nada dari nama MIDI, C4 = 60. */
const nada = (m: number) => 440 * 2 ** ((m - 69) / 12);
type Akor = [bas: number, ...isi: number[]];
const C: Akor = [36, 60, 64, 67, 72], G: Akor = [43, 59, 62, 67, 71], Am: Akor = [45, 60, 64, 69, 72], F: Akor = [41, 60, 65, 69, 72];

/** Satu band kecil: ukulele, marimba, bas, dan perkusi tangan. Semua lagu di sini buatan sendiri. */
class Band {
  readonly k: Kanvas;
  constructor(private bpm: number, ketukan: number, private r: Acak, lingkar = false, ekor = 0) { this.k = new Kanvas((ketukan * 60) / bpm + ekor, r, lingkar); }
  t(k: number) { return (k * 60) / this.bpm; }
  bas(k: number, m: number, l = 0.8) { const f = nada(m); this.k.nada({ f, t: this.t(k), lama: this.t(l), vol: 0.42, serang: 0.008, luruh: 2.5 }).nada({ f: f * 2, t: this.t(k), lama: this.t(l) * 0.8, vol: 0.2, tipe: "triangle", serang: 0.006, luruh: 4 }); }
  genjreng(k: number, a: Akor, vol = 0.12, naik = false) { const isi = a.slice(1); (naik ? isi.reverse() : isi).forEach((m, i) => this.k.dawai(this.t(k) + i * 0.011, nada(m), vol, 0.32, 0.42)); }
  bilah(k: number, m: number, vol = 0.24, l = 0.45) { this.k.bilah(this.t(k), nada(m), vol, l, 0.25); }
  kocok(k: number, vol = 0.07) { this.k.desis({ f: 4300, t: this.t(k), lama: 0.05, vol, q: 0.9, serang: 0.012 }); }
  tendang(k: number, vol = 0.4) { this.k.dentum(this.t(k), 54, vol, 0.16); }
  tepuk(k: number, vol = 0.2) { for (const d of [0, 0.011, 0.024]) this.k.desis({ f: 1350, t: this.t(k) + d, lama: d ? 0.09 : 0.02, vol, q: 1.1 }); }
  terompet(k: number, m: number, l: number, vol = 0.16) {
    const lama = this.t(l);
    const x = new Kanvas(lama, this.r);
    for (const d of [0.997, 1.004]) x.nada({ f: nada(m) * d * 0.96, ke: nada(m) * d, tau: 0.025, lama, vol, tipe: "sawtooth", serang: 0.022, lepas: Math.min(0.12, lama * 0.4), getar: l > 1 ? 0.005 : 0 });
    this.k.campur(x.saring("lp", 1900, 0.8), this.t(k));
  }
  siul(k: number, dari: number, ke: number, l: number, vol = 0.16) { this.k.nada({ f: nada(dari), ke: nada(ke), tau: 0.05, t: this.t(k), lama: this.t(l), vol, serang: 0.03, lepas: 0.06, getar: 0.008, getarLaju: 5.5 }); }
}

export function musikMulai(r: Acak) {
  const b = new Band(132, 3, r, false, 0.6);
  [67, 69, 72, 76, 79, 81].forEach((m, i) => b.bilah(i * 0.5, m, 0.3 + i * 0.02, 0.5));
  b.genjreng(0, C, 0.16); b.genjreng(1.5, G, 0.16, true); b.bas(0, 36); b.bas(1.5, 43);
  for (let i = 0; i < 6; i++) b.kocok(i / 2, 0.05 + i * 0.012);
  b.bilah(3, 84, 0.4, 0.6); b.genjreng(3, C, 0.2); b.tendang(3, 0.5); b.bas(3, 36, 1.2);
  return b.k;
}
/** Lap terakhir: lagu yang sama, lebih cepat, dengan lapisan drum. */
export const musikBalapAkhir = (r: Acak) => musikBalap(r, 147, true);
export function musikBalap(r: Acak, laju = 132, genderang = false) {
  const b = new Band(laju, 32, r, true);
  if (genderang) for (let k = 0; k < 32; k++) {
    b.tendang(k, k % 2 ? 0.2 : 0.38); b.tendang(k + 0.75, 0.16);
    b.tepuk(k + 0.5, 0.09);
    // Isian tom di akhir tiap delapan ketuk.
    if (k % 8 === 7) for (const [i, f] of [150, 128, 108, 92].entries()) b.k.dentum(b.t(k + i * 0.25), f, 0.32, 0.14);
  }
  const akor = [C, C, G, G, Am, Am, F, G];
  const lagu: [number, number][] = [
    [0, 76], [0.75, 79], [1.5, 76], [2.5, 74], [3, 72], [4, 74], [4.75, 76], [5.5, 79], [7, 76], [8, 74], [8.75, 79], [9.5, 74], [10.5, 71], [11, 74], [12, 71], [13, 74], [14, 79],
    [16, 72], [16.75, 76], [17.5, 72], [18.5, 69], [19, 72], [20, 76], [20.75, 72], [21.5, 69], [23, 67], [24, 69], [24.75, 72], [25.5, 77], [26.5, 76], [27, 72], [28, 74], [28.75, 71], [29.5, 74], [30.5, 79], [31, 81],
  ];
  akor.forEach((a, i) => {
    const k = i * 4;
    b.bas(k, a[0]); b.bas(k + 1.5, a[0] + 7, 0.5); b.bas(k + 2.5, a[0] + 12, 0.5); b.bas(k + 3.5, a[0] + 7, 0.4);
    for (const s of [0.5, 1.5, 2.5, 3.5]) b.genjreng(k + s, a, 0.1, s === 1.5);
    b.genjreng(k + 2, a, 0.07);
    b.tendang(k, 0.34); b.tendang(k + 2, 0.26); b.tepuk(k + 1, 0.12); b.tepuk(k + 3, 0.12);
    for (let s = 0; s < 8; s++) b.kocok(k + s / 2, s % 2 ? 0.07 : 0.035);
  });
  for (const [k, m] of lagu) b.bilah(k, m, 0.2, 0.4);
  return b.k;
}
/** Posisi 1: fanfare lengkap. */
export function musikJuara(r: Acak) {
  const b = new Band(126, 14, r, false, 1);
  const tiup: [number, number, number][] = [[0, 67, 0.3], [0.333, 67, 0.3], [0.667, 67, 0.3], [1, 72, 0.9], [2, 67, 0.4], [2.5, 72, 0.4], [3, 76, 1.8], [5, 74, 0.4], [5.5, 76, 0.4], [6, 77, 0.9], [7, 76, 0.4], [7.5, 74, 0.4], [8, 79, 1.4], [9.5, 77, 0.4], [10, 76, 0.9], [11, 74, 0.9], [12, 72, 2.6]];
  for (const [k, m, l] of tiup) { b.terompet(k, m, l, 0.17); b.terompet(k, m - (m === 72 || m === 77 ? 5 : 4), l, 0.1); }
  const akor: [number, Akor][] = [[1, C], [3, C], [6, F], [8, G], [10, C], [11, G], [12, C]];
  for (const [k, a] of akor) { b.genjreng(k, a, 0.16); b.genjreng(k + 0.5, a, 0.09, true); b.bas(k, a[0], 1.6); b.tendang(k, 0.5); }
  for (let k = 1; k < 12; k++) { b.tepuk(k + 0.5, 0.1); b.kocok(k, 0.05); b.kocok(k + 0.5, 0.08); }
  [72, 76, 79, 84, 88].forEach((m, i) => b.bilah(12 + i * 0.25, m, 0.3, 0.7));
  b.k.desis({ f: 5200, t: b.t(12), lama: 1.5, vol: 0.12, q: 0.5, luruh: 5 });
  return b.k;
}
/** Posisi 2 dan 3: ceria dan lebih pendek. */
export function musikPodium(r: Acak) {
  const b = new Band(132, 8, r, false, 0.8);
  for (const [k, m, l] of [[0, 72, 0.4], [0.5, 74, 0.4], [1, 76, 0.9], [2, 79, 0.9], [3, 76, 0.4], [3.5, 77, 0.4], [4, 79, 1.4], [6, 84, 1.6]] as const) { b.bilah(k, m, 0.34, 0.5); b.terompet(k, m - 12, l, 0.1); }
  for (const [k, a] of [[0, C], [2, G], [4, F], [6, C]] as const) { b.bas(k, a[0]); b.bas(k + 1, a[0] + 7, 0.6); b.genjreng(k + 0.5, a, 0.14); b.genjreng(k + 1.5, a, 0.12, true); b.tendang(k, 0.4); b.tepuk(k + 1, 0.16); }
  for (let k = 0; k < 14; k++) b.kocok(k / 2, 0.06);
  return b.k;
}
/** Posisi 4 sampai 6: santai dan lucu, seperti jalan sambil bersiul. */
export function musikSantai(r: Acak) {
  const b = new Band(104, 16, r, false, 0.5);
  const akor = [C, F, G, C];
  akor.forEach((a, i) => { const k = i * 4; for (const s of [0, 2]) { b.bas(k + s, a[0] + (s ? 7 : 0), 0.7); b.genjreng(k + s + 1, a, 0.13); } b.kocok(k + 1, 0.05); b.kocok(k + 3, 0.05); b.kocok(k + 3.5, 0.04); });
  for (const [k, a, z, l] of [[0, 76, 79, 1.3], [1.5, 76, 76, 0.4], [2, 72, 74, 1.6], [4, 74, 77, 1.3], [5.5, 74, 74, 0.4], [6, 69, 72, 1.6], [8, 71, 74, 0.8], [9, 74, 77, 0.8], [10, 79, 76, 1.2], [11.5, 74, 74, 0.4], [12, 70, 72, 2.4]] as const) b.siul(k, a, z, l);
  b.bilah(14.5, 79, 0.25); b.bilah(15, 84, 0.3);
  return b.k;
}
