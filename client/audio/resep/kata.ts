import type { NamaSuara } from "../mix";
import { type Acak, Kanvas, type Resep } from "../olah";

/** Suara Adu Kata, semuanya dari rumus. Dimuat hanya saat mesin katak dibuka. */
const nada = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** Musik rawa: bas pelan, bilah kayu, dan jangkrik. `lapis` menambah gendang dan nada tinggi saat darah menipis. */
function musikRawa(r: Acak, lapis: boolean) {
  const S = 0.31;
  const k = new Kanvas(64 * S, r, true);
  const AKOR = [[45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62], [40, 55, 59, 64]];
  const POLA = [0, 2, 1, 3, 2, 3, 1, 2];
  for (let n = 0; n < 64; n++) {
    const a = AKOR[Math.floor(n / 16)]!;
    const i = n % 16;
    if (i === 0 || i === 6 || i === 10) k.nada({ f: nada(a[0]!), t: n * S, lama: 0.9, vol: 0.4, serang: 0.02, luruh: 2.4 });
    if (i % 2 === 0 || i === 5 || i === 13) k.bilah(n * S, nada(a[1 + (POLA[i % 8]! % 3)]! + (i > 11 ? 12 : 0)), 0.19, 0.55, 0.2);
    if (i % 8 === 4) k.desis({ f: 5200, t: n * S, lama: 0.07, vol: 0.04, q: 3 }).desis({ f: 5200, t: n * S + 0.1, lama: 0.07, vol: 0.035, q: 3 });
    if (lapis) {
      if (i % 4 === 0) k.dentum(n * S, 62, 0.34, 0.2);
      if (i % 4 === 2) k.desis({ f: 1500, t: n * S, lama: 0.06, vol: 0.13, q: 1.2 });
      if (i % 4 === 3) k.bilah(n * S, nada(a[3]! + 12), 0.12, 0.3, 0.3);
    }
  }
  return k;
}
export const RESEP_KATA: Partial<Record<NamaSuara, Resep>> = {
  // Ketukan kayu pendek. Nadanya dinaikkan per huruf saat dibunyikan.
  "kata.ketuk": (v, r) => new Kanvas(0.16, r).bilah(0, 392, 0.6, 0.15, 0.4).desis({ f: 900 + v * 120, lama: 0.02, vol: 0.4, q: 0.8 }),
  "kata.sah": (_v, r) => new Kanvas(0.4, r).bilah(0, 784, 0.4, 0.38, 0.2),
  "kata.sahKaya": (_v, r) => { const k = new Kanvas(0.6, r); [659, 784, 988, 1319].forEach((f, i) => k.bilah(i * 0.035, f, 0.32, 0.45, 0.25)); return k; },
  "kata.salah": (_v, r) => new Kanvas(0.18, r).nada({ f: 190, ke: 150, lama: 0.15, tipe: "triangle", vol: 0.5 }),
  // "Hap": mulut katak menutup.
  "kata.hap": (_v, r) => new Kanvas(0.3, r).nada({ f: 190, ke: 420, lama: 0.08, tipe: "sawtooth", vol: 0.4, serang: 0.01 }).nada({ f: 300, ke: 120, t: 0.08, lama: 0.12, tipe: "triangle", vol: 0.8 }).desis({ f: 700, t: 0.08, lama: 0.06, vol: 0.5, q: 0.8 }),
  "kata.lidah": (_v, r) => new Kanvas(0.5, r).nada({ f: 220, ke: 900, lama: 0.22, tipe: "triangle", vol: 0.5, serang: 0.01 }).nada({ f: 900, ke: 180, t: 0.22, lama: 0.2, tipe: "triangle", vol: 0.5 }),
  "kata.lempar": (v, r) => new Kanvas(0.14, r).desis({ f: 900 + v * 200, ke: 2200 + v * 200, lama: 0.12, vol: 0.5, q: 1.2, serang: 0.03 }),
  "kata.hantam": (v, r) => new Kanvas(0.24, r).dentum(0, 100 + v * 12, 0.8, 0.16).desis({ f: 1200 + v * 150, lama: 0.06, vol: 0.5, q: 0.7 }),
  "kata.hantamBesar": (v, r) => new Kanvas(0.5, r).dentum(0, 70 + v * 8, 1, 0.34).desis({ f: 800, ke: 240, lama: 0.3, vol: 0.6, q: 0.6 }),
  "kata.ledak": (_v, r) => new Kanvas(0.9, r).dentum(0, 56, 1, 0.6).desis({ f: 1600, ke: 180, lama: 0.8, vol: 0.8, q: 0.5 }),
  "kata.sembuh": (_v, r) => { const k = new Kanvas(0.6, r); [523, 659, 784].forEach((f, i) => k.nada({ f, ke: f * 1.02, t: i * 0.09, lama: 0.3, vol: 0.3, serang: 0.02 })); return k; },
  "kata.kocok": (v, r) => { const k = new Kanvas(0.5, r); for (let i = 0; i < 9; i++) k.bilah(i * 0.045, 300 + r() * 420 + v * 30, 0.3, 0.09, 0.3); return k; },
  "kata.jatuh": (v, r) => new Kanvas(0.1, r).bilah(0, 262 + v * 40, 0.4, 0.09, 0.3),
  "kata.detak": (_v, r) => new Kanvas(0.09, r).bilah(0, 523, 0.4, 0.08, 0.1),
  "kata.api": (_v, r) => new Kanvas(0.7, r).desis({ f: 500, ke: 1500, lama: 0.6, vol: 0.8, q: 0.6, serang: 0.1, lepas: 0.25 }).kali((t) => 0.75 + 0.25 * Math.sin(2 * Math.PI * 23 * t)),
  "kata.air": (_v, r) => new Kanvas(0.8, r).desis({ f: 300, ke: 1300, lama: 0.75, vol: 0.9, q: 0.5, serang: 0.14, lepas: 0.3 }),
  "kata.es": (_v, r) => { const k = new Kanvas(0.6, r); [1568, 2093, 2637].forEach((f, i) => k.lonceng(i * 0.05, f, 0.25, 0.4)); return k.desis({ f: 4200, lama: 0.2, vol: 0.2, q: 1 }); },
  "kata.batu": (_v, r) => new Kanvas(0.6, r).nada({ f: 420, ke: 150, lama: 0.4, tipe: "triangle", vol: 0.3, serang: 0.05 }).dentum(0.38, 60, 1, 0.2),
  "kata.angin": (_v, r) => new Kanvas(0.8, r).desis({ f: 500, ke: 1900, lama: 0.4, vol: 0.6, q: 2, serang: 0.15 }).desis({ f: 1900, ke: 600, t: 0.35, lama: 0.4, vol: 0.6, q: 2, serang: 0.05 }),
  "kata.petir": (_v, r) => { const k = new Kanvas(0.5, r).nada({ f: 1700, ke: 110, tau: 0.05, lama: 0.4, tipe: "sawtooth", vol: 0.5 }); for (let i = 0; i < 10; i++) k.desis({ f: 1600 + r() * 4000, t: r() * 0.3, lama: 0.03, vol: 0.6, q: 1.5 }); return k; },
  "kata.hewan": (v, r) => { const k = new Kanvas(0.5, r); for (let i = 0; i < 3; i++) k.nada({ f: 260 + v * 60, ke: 520 + v * 80, t: i * 0.15, lama: 0.12, tipe: "triangle", vol: 0.5, serang: 0.01 }); return k; },
  "kata.makanan": (_v, r) => new Kanvas(0.4, r).nada({ f: 300, ke: 700, lama: 0.2, tipe: "triangle", vol: 0.5 }).desis({ f: 500, t: 0.26, lama: 0.1, vol: 0.7, q: 0.7, mode: "lp" }),
  "kata.musik": (_v, r) => { const k = new Kanvas(0.7, r); [523, 659, 784, 1047, 784].forEach((f, i) => k.dawai(i * 0.09, f, 0.4, 0.35, 0.4)); return k; },
  "kata.cinta": (_v, r) => { const k = new Kanvas(0.7, r); [659, 784, 1047].forEach((f, i) => k.lonceng(i * 0.1, f, 0.25, 0.4)); return k; },
  // Celoteh lawan: tiga suku kata tanpa arti. Tinggi rendahnya dibedakan per lawan saat dibunyikan.
  "kata.celoteh": (v, r) => { const k = new Kanvas(0.5, r); for (let i = 0; i < 4; i++) { const f = 280 * (1 + (r() - 0.4) * 0.5); k.nada({ f, ke: f * (0.85 + r() * 0.4), t: i * 0.11, lama: 0.115, tipe: "sawtooth", vol: 0.4, serang: 0.012 }); } return k.saring("bp", 900 + v * 120, 0.9); },
  "kata.menang": (_v, r) => { const k = new Kanvas(1.5, r); [523, 659, 784, 1047, 1319].forEach((f, i) => k.bilah(i * 0.12, f, 0.45, 0.6, 0.35)); [523, 659, 784].forEach((f) => k.dawai(0.62, f, 0.3, 0.8, 0.4)); return k; },
  "kata.kalah": (_v, r) => { const k = new Kanvas(1.1, r); [523, 494, 440, 523].forEach((f, i) => k.bilah(i * 0.18, f, 0.38, 0.5, 0.2)); return k; },
  "musik.kata": (_v, r) => musikRawa(r, false),
  "musik.kataRamai": (_v, r) => musikRawa(r, true),
};
