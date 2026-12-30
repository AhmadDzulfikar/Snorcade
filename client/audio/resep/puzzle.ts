import type { NamaSuara } from "../mix";
import { type Acak, Kanvas, type Resep } from "../olah";

/** Suara Loteng Gajah, semuanya dari rumus. Dimuat hanya saat mesin gajah dibuka. */
const nada = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Musik santai: akor piano listrik yang jarang, bas bulat, dan sikat drum pelan. */
function musikLoteng(r: Acak) {
  const S = 60 / 72;
  const k = new Kanvas(64 * S, r, true);
  const AKOR = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [45, 55, 60, 64, 71], [38, 57, 60, 65, 69], [43, 53, 59, 62, 69], [36, 55, 59, 64, 67], [41, 57, 60, 64, 72], [43, 53, 58, 62, 65]];
  const LAGU: [number, number][] = [[2, 72], [3, 76], [5.5, 74], [10, 71], [11, 74], [13.5, 72], [18, 79], [19.5, 76], [21, 74], [26, 72], [27.5, 69], [34, 72], [35, 76], [36.5, 79], [42, 76], [43.5, 74], [50, 71], [51, 72], [53, 74], [58, 69], [59.5, 72]];
  for (let b = 0; b < 16; b++) {
    const a = AKOR[b % 8]!;
    const t = b * 4 * S;
    k.nada({ f: nada(a[0]!), t, lama: 1.7 * S, vol: 0.36, serang: 0.02, luruh: 1.6 }).nada({ f: nada(a[0]!), t: t + 2.5 * S, lama: 1.2 * S, vol: 0.24, serang: 0.02, luruh: 2 });
    a.slice(1).forEach((m, i) => { k.nada({ f: nada(m), t: t + i * 0.018, lama: 3 * S, vol: 0.075, serang: 0.012, luruh: 1.1 }).nada({ f: nada(m) * 2.001, t: t + i * 0.018, lama: 1.4 * S, vol: 0.02, serang: 0.01, luruh: 2.4 }); if (b % 2) k.nada({ f: nada(m), t: t + 2.5 * S + i * 0.014, lama: 1.3 * S, vol: 0.05, serang: 0.012, luruh: 1.8 }); });
    for (let i = 0; i < 8; i++) k.desis({ f: 5200, t: t + (i * 0.5 + (i % 2 ? 0.06 : 0)) * S, lama: 0.05, vol: i % 2 ? 0.012 : 0.02, q: 0.8, serang: 0.012 });
    for (const x of [1, 3]) k.desis({ f: 1900, t: t + x * S, lama: 0.12, vol: 0.05, q: 0.7, serang: 0.012 });
    k.dentum(t, 52, 0.2, 0.18);
  }
  for (const [t, m] of LAGU) k.nada({ f: nada(m), t: t * S, lama: 1.5 * S, vol: 0.085, serang: 0.014, luruh: 1.7 }).lonceng(t * S, nada(m + 12), 0.012, 0.9);
  return k;
}
export const RESEP_PUZZLE: Partial<Record<NamaSuara, Resep>> = {
  // Karton masuk ke celahnya: tepukan rendah yang empuk, lalu "tik" kayu tipis di atasnya.
  "puzzle.klik": (v, r) => new Kanvas(0.17, r).dentum(0, 168 + v * 9, 0.5, 0.045).desis({ f: 2300 + v * 130, lama: 0.014, vol: 0.55, q: 0.7 }).bilah(0.004, 740 + v * 22, 0.42, 0.08, 0.35).bilah(0.03, 1480 + v * 30, 0.14, 0.1, 0.2),
  // Dua kelompok besar: lebih dalam dan sedikit lebih panjang.
  "puzzle.satu": (_v, r) => new Kanvas(0.5, r).dentum(0, 88, 0.9, 0.16).bilah(0.01, 294, 0.4, 0.3, 0.3).bilah(0.05, 440, 0.24, 0.34, 0.25).bilah(0.1, 587, 0.18, 0.34, 0.2),
  "puzzle.ambil": (v, r) => new Kanvas(0.09, r).desis({ f: 1500 + v * 160, ke: 2600, lama: 0.06, vol: 0.6, q: 0.8, serang: 0.008 }).nada({ f: 320 + v * 20, ke: 430, lama: 0.05, vol: 0.3, serang: 0.008 }),
  "puzzle.taruh": (v, r) => new Kanvas(0.1, r).dentum(0, 132 + v * 8, 0.6, 0.05).desis({ f: 900 + v * 110, lama: 0.022, vol: 0.5, q: 0.7 }),
  "puzzle.putar": (v, r) => new Kanvas(0.12, r).desis({ f: 1200 + v * 150, ke: 2100, lama: 0.09, vol: 0.6, q: 0.9, serang: 0.009 }).bilah(0.05, 520 + v * 24, 0.2, 0.06, 0.3),
  // Ratusan keping jatuh: rapat di awal, lalu menipis.
  "puzzle.tumpah": (_v, r) => { const k = new Kanvas(2.3, r).desis({ f: 1300, ke: 700, lama: 1.9, vol: 0.22, q: 0.5, serang: 0.009, lepas: 0.9 }); for (let i = 0; i < 150; i++) { const t = r() ** 1.5 * 2; k.desis({ f: 900 + r() * 2200, t, lama: 0.018, vol: 0.3 + r() * 0.3, q: 0.8 }).bilah(t, 260 + r() * 520, 0.09, 0.035, 0.3); } return k; },
  "puzzle.pinggir": (_v, r) => { const k = new Kanvas(1.5, r); [392, 494, 587, 784, 988].forEach((f, i) => k.lonceng(i * 0.13, f, 0.24, 0.8)); return k; },
  "puzzle.petunjuk": (_v, r) => new Kanvas(0.8, r).lonceng(0, 1175, 0.3, 0.6).lonceng(0.14, 1568, 0.26, 0.6),
  "puzzle.tunjuk": (_v, r) => new Kanvas(0.4, r).bilah(0, 660, 0.4, 0.14, 0.2).bilah(0.12, 880, 0.4, 0.2, 0.2),
  "puzzle.gunting": (v, r) => new Kanvas(0.24, r).desis({ f: 3200 + v * 220, ke: 5200, lama: 0.08, vol: 0.5, q: 1.4, serang: 0.009 }).desis({ f: 4600 + v * 160, t: 0.1, lama: 0.05, vol: 0.8, q: 1.6 }),
  "puzzle.selesai": (_v, r) => { const k = new Kanvas(3.4, r); [[0, 60], [0, 64], [0, 67], [0.55, 65], [0.55, 69], [0.55, 72], [1.1, 67], [1.1, 71], [1.1, 74], [1.75, 72], [1.75, 76], [1.75, 79], [1.75, 84]].forEach(([t, m]) => k.nada({ f: nada(m!), t: t!, lama: t! >= 1.75 ? 1.6 : 0.7, vol: 0.15, serang: 0.012, luruh: 1.3 })); [72, 76, 79, 84, 88, 91].forEach((m, i) => k.lonceng(1.75 + i * 0.09, nada(m), 0.13, 1.2)); return k; },
  // Hujan di jendela: desis lembut dengan tetes yang tidak beraturan.
  "puzzle.hujan": (_v, r) => { const k = new Kanvas(9, r, true); for (let i = 0; i < 6; i++) k.desis({ f: 2600 + (i % 3) * 500, t: i * 1.5, lama: 3, vol: 0.5, q: 0.5, serang: 1.2, lepas: 1.5 }); for (let i = 0; i < 120; i++) k.desis({ f: 1400 + r() * 2600, t: r() * 8.9, lama: 0.014, vol: 0.1 + r() * 0.25, q: 2 }); return k; },
  "musik.puzzle": (_v, r) => musikLoteng(r),
};
