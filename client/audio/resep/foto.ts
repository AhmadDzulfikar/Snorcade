import type { NamaSuara } from "../mix";
import { Kanvas, type Resep } from "../olah";

/** Suara photobooth, semuanya dari rumus. Dimuat hanya saat mesin kuda nil dibuka. */
export const RESEP_FOTO: Partial<Record<NamaSuara, Resep>> = {
  "foto.hitung": (_v, r) => new Kanvas(0.16, r).bilah(0, 784, 0.6, 0.15, 0.4),
  // Dua klik logam pendek: tirai kamera membuka lalu menutup.
  "foto.jepret": (_v, r) => new Kanvas(0.3, r).desis({ f: 2600, lama: 0.05, vol: 0.8, q: 0.7 }).nada({ f: 560, ke: 250, lama: 0.06, vol: 0.5, tipe: "triangle" }).desis({ f: 1700, t: 0.09, lama: 0.09, vol: 0.8, q: 0.7 }).nada({ f: 340, ke: 180, t: 0.09, lama: 0.09, vol: 0.55, tipe: "triangle" }).lonceng(0.13, 2093, 0.08, 0.16),
  // "Nyam": bibir menutup, dengung pendek, lalu kecapan basah.
  "foto.kunyah": (v, r) => new Kanvas(0.34, r).nada({ f: 150 + v * 14, ke: 210 + v * 16, lama: 0.16, tipe: "sawtooth", serang: 0.03, luruh: 3, vol: 0.5 }).nada({ f: 208 + v * 14, ke: 128, t: 0.14, lama: 0.13, tipe: "sawtooth", vol: 0.4, serang: 0.01 }).saring("lp", 760 + v * 90, 1.1).desis({ f: 1500 + v * 260, ke: 620, t: 0.005, lama: 0.05, vol: 0.4, q: 1.6 }).desis({ f: 900, ke: 1900, t: 0.24, lama: 0.05, vol: 0.45, q: 2 }),
  // Motor printer kecil: dengung gigi yang bergetar, dengan bunyi kertas bergeser.
  "foto.motor": (v, r) => { const k = new Kanvas(0.52, r).nada({ f: 132 + v * 6, ke: 148 + v * 6, lama: 0.5, tipe: "square", vol: 0.22, serang: 0.02, lepas: 0.05 }).nada({ f: 396 + v * 18, ke: 440 + v * 18, lama: 0.5, tipe: "sawtooth", vol: 0.12, serang: 0.02, lepas: 0.05 }).desis({ f: 3100, ke: 3900, lama: 0.5, vol: 0.28, q: 1.3, serang: 0.02, lepas: 0.06 }); return k.kali((t) => 0.72 + 0.28 * Math.sin(2 * Math.PI * 31 * t)).desis({ f: 1200, t: 0.47, lama: 0.03, vol: 0.5 }); },
  // Sendawa kecil yang malu: serak, naik sedikit, lalu habis.
  "foto.sendawa": (_v, r) => new Kanvas(0.52, r).nada({ f: 96, ke: 124, lama: 0.4, tipe: "sawtooth", serang: 0.01, luruh: 1.8, getar: 0.16, getarLaju: 27, vol: 0.7 }).desis({ f: 420, ke: 640, lama: 0.36, vol: 0.4, q: 1.4, serang: 0.01 }).saring("lp", 900, 1.4).nada({ f: 620, ke: 880, t: 0.41, lama: 0.09, vol: 0.12 }),
  "foto.sobek": (_v, r) => new Kanvas(0.34, r).desis({ f: 2400, ke: 5200, lama: 0.24, vol: 0.8, q: 0.7, serang: 0.004, lepas: 0.08 }).kali((t) => 0.55 + 0.45 * Math.sign(Math.sin(2 * Math.PI * (60 + t * 160) * t))).nada({ f: 300, ke: 620, t: 0.2, lama: 0.12, tipe: "triangle", vol: 0.3 }),
  // Listrik kartun: gemeretak acak di atas dengung.
  "foto.petir": (v, r) => { const k = new Kanvas(0.42, r).nada({ f: 1800 - v * 200, ke: 130, tau: 0.05, lama: 0.36, tipe: "sawtooth", vol: 0.5, luruh: 4 }); for (let i = 0; i < 13; i++) k.desis({ f: 1600 + r() * 4200, t: r() * 0.32, lama: 0.012 + r() * 0.03, vol: 0.35 + r() * 0.5, q: 1.2 }); return k.desis({ f: 3600, lama: 0.02, vol: 0.9 }); },
  "foto.pew": (v, r) => new Kanvas(0.24, r).nada({ f: 1700 + v * 160, ke: 260, tau: 0.045, lama: 0.22, tipe: "square", vol: 0.32, serang: 0.002 }).nada({ f: 2550 + v * 240, ke: 390, tau: 0.04, lama: 0.16, tipe: "triangle", vol: 0.4, serang: 0.002 }),
  "foto.pantul": (v, r) => new Kanvas(0.24, r).nada({ f: 420 + v * 60, ke: 900 + v * 90, lama: 0.09, tipe: "triangle", serang: 0.003 }).lonceng(0.05, 1568 + v * 196, 0.3, 0.18),
  // Kecupan: udara tertarik, "pop", lalu nada manis.
  "foto.cium": (v, r) => new Kanvas(0.4, r).desis({ f: 1500, ke: 3600 + v * 300, lama: 0.09, vol: 0.4, q: 2.4, serang: 0.004, lepas: 0.004 }).nada({ f: 480, ke: 1500 + v * 140, t: 0.085, lama: 0.05, vol: 0.8, serang: 0.002 }).lonceng(0.12, 1319 + v * 249, 0.16, 0.26),
  "foto.love": (v, r) => new Kanvas(0.26, r).nada({ f: 620 + v * 90, ke: 1100 + v * 130, lama: 0.07, vol: 0.5, serang: 0.003 }).lonceng(0.04, 1047 + v * 165, 0.2, 0.2),
  "foto.letus": (v, r) => { const k = new Kanvas(0.6, r).dentum(0, 120 + v * 14, 0.8, 0.16).desis({ f: 1900, lama: 0.07, vol: 0.9, q: 0.6, serang: 0.002 }); for (let i = 0; i < 16; i++) k.desis({ f: 3000 + r() * 4000, t: 0.08 + r() * 0.42, lama: 0.02, vol: 0.1 + r() * 0.16, q: 2 }); return k; },
  "foto.gelembung": (v, r) => new Kanvas(0.2, r).nada({ f: 330 + v * 60, ke: 820 + v * 130, lama: 0.09, vol: 0.6, serang: 0.004 }).nada({ f: 620 + v * 80, ke: 1300, t: 0.08, lama: 0.07, vol: 0.25, serang: 0.004 }),
  "foto.kilau": (v, r) => { const k = new Kanvas(0.6, r); [0, 1, 2, 3].forEach((i) => k.lonceng(i * 0.055, 1568 * [1, 1.26, 1.5, 2][(i + v) % 4]!, 0.3 - i * 0.03, 0.34)); return k; },
  "foto.hati": (_v, r) => { const k = new Kanvas(1.1, r); [523, 659, 784, 1047, 1319].forEach((f, i) => k.bilah(i * 0.07, f, 0.4, 0.6, 0.3)); return k.lonceng(0.35, 2093, 0.16, 0.7); },
  "foto.suit": (v, r) => new Kanvas(0.2, r).bilah(0, [523, 659, 784][v]!, 0.6, 0.18, 0.4).desis({ f: 700, lama: 0.03, vol: 0.3 }),
  "foto.menang": (_v, r) => { const k = new Kanvas(0.9, r); [659, 784, 1047].forEach((f, i) => k.bilah(i * 0.1, f, 0.5, 0.5, 0.35)); return k.lonceng(0.3, 1568, 0.18, 0.5); },
};
