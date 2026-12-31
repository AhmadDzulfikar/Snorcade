import { GACHA_TIK, type NamaSuara } from "../mix";
import { type Acak, jadiLoop, Kanvas, type Resep } from "../olah";
import { oceh, RESEP_ARENA, VOKAL } from "./arena";
import { musikBalap, musikBalapAkhir, musikJuara, musikMulai, musikPodium, musikSantai } from "./musik";

/** Loop mesin: letusan piston berurutan, tiap silinder sedikit berbeda supaya terasa "brum" dan bukan dengungan. */
function piston(r: Acak, dasar: number, letus: (k: Kanvas, t: number, kuat: number) => void) {
  const n = 4 * Math.round(dasar * 0.36);
  const k = new Kanvas(n / dasar, r, true);
  const silinder = [1, 0.74, 0.9, 0.66];
  for (let i = 0; i < n; i++) letus(k, (i + (i ? (r() - 0.5) * 0.05 : 0)) / dasar, silinder[i % 4]! * (0.94 + r() * 0.12));
  return k;
}
const mendarat = (atas: (k: Kanvas, v: number) => void): Resep => (v, r) => {
  // Badan empuk, lalu suspensi yang memantul sekali.
  const k = new Kanvas(0.42, r).dentum(0, 62 + v * 4, 0.8, 0.22).nada({ f: 210 + v * 12, ke: 150, t: 0.09, lama: 0.16, vol: 0.16, tipe: "triangle", getar: 0.12, getarLaju: 21 });
  atas(k, v);
  return k.jenuh(1.4);
};
/** Nitro berlapis: "tss" dan dentuman, 60 ms kemudian semburan api. */
const nitro = (lama: number, dentum: number, api: number): Resep => (v, r) => {
  const k = new Kanvas(lama, r);
  k.desis({ f: 6200, ke: 3600, lama: 0.085, vol: 0.5, mode: "hp", luruh: 4 }).dentum(0, dentum - v * 2, 1, 0.2 + lama * 0.22);
  k.desis({ f: 420, ke: 1500 * api, t: 0.06, lama: lama * 0.34, vol: 0.9, q: 0.9, lepas: lama * 0.1, serang: 0.05 });
  k.desis({ f: 1500 * api, ke: 260, t: 0.06 + lama * 0.24, lama: lama * 0.68, vol: 0.85, q: 0.8, serang: lama * 0.1, luruh: 3 });
  k.nada({ f: 95, ke: 190 * api, t: 0.06, lama: lama * 0.6, vol: 0.4, tipe: "sawtooth", serang: 0.04, luruh: 3, getar: 0.03, getarLaju: 27 });
  if (api > 1) k.dentum(0.09, dentum * 0.8, 0.7, 0.4).desis({ f: 180, t: 0.06, lama: lama * 0.9, vol: 0.8, mode: "lp", serang: 0.05, luruh: 3 });
  return k.saring("lp", 7000).jenuh(1.6);
};
const kerumunan = (lama: number, r: Acak, banyak: number, naik: number) => {
  // Sorakan sementara: banyak "suara" bernada orang yang datang bergantian, ditambah desis kerumunan.
  const k = new Kanvas(lama, r);
  for (let i = 0; i < banyak; i++) {
    const t = r() ** 1.4 * lama * 0.45;
    const f = 190 + r() * 330;
    const l = Math.min(lama - t, 0.5 + r() * 0.8);
    k.nada({ f, ke: f * (1 + naik * (0.4 + r())), t, lama: l, vol: 0.1, tipe: "sawtooth", serang: 0.08, lepas: l * 0.6, getar: 0.02, getarLaju: 5 + r() * 3 });
  }
  const t = new Kanvas(lama, r).campur(k).saring("bp", 950, 0.6).campur(k.saring("bp", 2300, 1.2), 0, 0.4);
  return t.desis({ f: 1300, lama, vol: 0.35, q: 0.5, serang: 0.15, lepas: lama * 0.6 });
};
const pelan = (dari: number, ke: number, n: number) => Array.from({ length: n }, (_x, i) => dari + (ke - dari) * (i / (n - 1)));

/** Suara balapan. Dimuat bersama gamenya, bukan di lobby. */
export const RESEP_BALAP: Partial<Record<NamaSuara, Resep>> = {
  ...RESEP_ARENA,
  // Pengganti selama file suaranya belum selesai diunduh.
  "bicara.oyen": oceh(260, 0.12, [VOKAL.A, VOKAL.E, VOKAL.O]),
  "bicara.bebi": oceh(330, 0.14, [VOKAL.E, VOKAL.A, VOKAL.U]),
  "bicara.joni": oceh(105, 0.17, [VOKAL.O, VOKAL.A]),
  "bicara.tapi": oceh(135, 0.24, [VOKAL.U, VOKAL.O], 0.05),
  "bicara.cici": oceh(290, 0.1, [VOKAL.E, VOKAL.U, VOKAL.A]),
  "pemain.cowok": oceh(190, 0.13, [VOKAL.O, VOKAL.A]),
  "pemain.cewek": oceh(300, 0.13, [VOKAL.O, VOKAL.A]),
  "bot.oyen": oceh(420, 0.24, [VOKAL.A], 0.05),
  "bot.bebi": oceh(520, 0.13, [[950, 2100]]),
  "bot.joni": oceh(230, 0.12, [VOKAL.E], 0.12),
  "bot.tapi": oceh(120, 0.34, [VOKAL.O], 0.02),
  "bot.cici": oceh(640, 0.075, [[1300, 2600]]),
  "musik.balapAkhir": (_v, r) => musikBalapAkhir(r),
  "mulai.musik": (_v, r) => musikMulai(r),
  "mulai.hitung": (_v, r) => new Kanvas(0.42, r).bilah(0, 523.3, 0.6, 0.4, 0.2).nada({ f: 523.3, lama: 0.3, vol: 0.3, tipe: "triangle", serang: 0.004, lepas: 0.2 }).dentum(0, 70, 0.4, 0.12),
  "mulai.go": (_v, r) => { const k = new Kanvas(1.25, r); for (const [f, v] of [[1046.5, 0.5], [1318.5, 0.28], [1568, 0.24], [523.3, 0.3]] as const) k.bilah(0, f, v * 0.6, 0.6, 0.15).nada({ f, lama: 1.2, vol: v, tipe: "triangle", serang: 0.004, lepas: 0.75, getar: 0.004 }); return k.dentum(0, 58, 0.7, 0.3); },
  // Gelembung hidung kura-kura pecah.
  "muat.pecah": (_v, r) => new Kanvas(0.3, r).nada({ f: 420, ke: 1250, lama: 0.05, vol: 0.6, serang: 0.002, lepas: 0.02 }).desis({ f: 2600, t: 0.03, lama: 0.06, vol: 0.4 }).nada({ f: 700, ke: 980, t: 0.1, lama: 0.09, vol: 0.2, serang: 0.005 }),
  // Klakson kura-kura: dua tiupan rendah yang sedikit sumbang.
  "mulai.klakson": (_v, r) => { const k = new Kanvas(1.05, r); for (const [t, l] of [[0, 0.26], [0.33, 0.7]] as const) for (const f of [174.6, 220.8, 262.5]) k.nada({ f: f * 0.93, ke: f, tau: 0.03, t, lama: l, vol: 0.3, tipe: "sawtooth", serang: 0.025, lepas: 0.1, getar: 0.006, getarLaju: 7 }); return k.saring("lp", 1500, 0.9).jenuh(1.5); },
  "mulai.sempurna": (_v, r) => new Kanvas(1.05, r).desis({ f: 1100, ke: 800, lama: 0.17, vol: 0.4, q: 5, lepas: 0.05 }).nada({ f: 620, ke: 540, lama: 0.16, vol: 0.2, tipe: "triangle", getar: 0.05, getarLaju: 34, lepas: 0.04 }).dentum(0.14, 60, 0.8, 0.3).desis({ f: 380, ke: 3000, t: 0.13, lama: 0.36, vol: 0.9, q: 1.1, serang: 0.2, lepas: 0.05 }).desis({ f: 3000, ke: 420, t: 0.46, lama: 0.55, vol: 0.8, q: 1, luruh: 4 }).saring("lp", 6500),
  "mulai.terlaluCepat": (_v, r) => {
    const k = new Kanvas(1.15, r).desis({ f: 900, ke: 640, lama: 0.6, vol: 0.32, q: 6, lepas: 0.25, serang: 0.02 }).nada({ f: 640, ke: 470, lama: 0.6, vol: 0.2, tipe: "triangle", getar: 0.06, getarLaju: 29, lepas: 0.25 });
    for (const [t, v] of [[0.08, 0.8], [0.3, 1], [0.47, 0.6], [0.8, 0.9]] as const) k.dentum(t, 74, v * 0.7, 0.13).desis({ f: 520, t, lama: 0.1, vol: v * 0.7, mode: "lp" });
    return k.jenuh(1.5);
  },
  "mulai.ombak": (_v, r) => new Kanvas(4.2, r).desis({ f: 380, ke: 1300, lama: 1.9, vol: 0.5, mode: "lp", serang: 1.4, lepas: 0.4 }).desis({ f: 2300, ke: 600, t: 1.6, lama: 2.5, vol: 0.55, mode: "lp", serang: 0.2, luruh: 3 }),
  "penonton.ramai": (_v, r) => kerumunan(3.6, r, 34, 0.05),
  "penonton.sorak": (_v, r) => kerumunan(2.6, r, 60, 0.45),
  "musik.balap": (_v, r) => musikBalap(r),

  "mesin.nyala": (v, r) => {
    const k = new Kanvas(0.62, r);
    for (const t of pelan(0, 0.19, 3)) k.desis({ f: 640 + v * 40, t, lama: 0.06, vol: 0.4, q: 2 }).nada({ f: 210, ke: 170, t, lama: 0.06, vol: 0.3, tipe: "sawtooth" });
    for (let i = 0, t = 0.23; t < 0.56; i++) { k.dentum(t, 60 + v * 5, 0.5 * Math.exp(-i * 0.09) + 0.15, 0.06); t += 1 / (62 - i * 1.7); }
    return k.saring("lp", 1600).jenuh(2);
  },
  // Lapis rendah yang bulat. Nada atasnya sampai 500 Hz, supaya speaker HP tetap punya bahan.
  "mesin.rendah": (_v, r) => piston(r, 46, (k, t, v) => k.nada({ f: 170, ke: 92, tau: 0.006, t, lama: 0.05, vol: 0.8 * v, luruh: 4 }).nada({ f: 330, ke: 230, t, lama: 0.022, vol: 0.4 * v, tipe: "triangle" }).desis({ f: 480, t, lama: 0.014, vol: 0.4 * v, q: 0.8 })).saring("lp", 900).jenuh(1.8),
  // Lapis tinggi yang muncul saat kencang.
  "mesin.tinggi": (_v, r) => piston(r, 104, (k, t, v) => k.nada({ f: 420, ke: 300, t, lama: 0.016, vol: 0.5 * v, tipe: "triangle", serang: 0.001 }).nada({ f: 860, ke: 700, t, lama: 0.009, vol: 0.28 * v }).desis({ f: 1300, t, lama: 0.007, vol: 0.34 * v, q: 0.7 })).saring("lp", 2600).jenuh(1.6),
  "mesin.lawan": (_v, r) => piston(r, 74, (k, t, v) => k.nada({ f: 240, ke: 130, tau: 0.005, t, lama: 0.03, vol: 0.7 * v, luruh: 4 }).nada({ f: 520, ke: 420, t, lama: 0.013, vol: 0.3 * v, tipe: "triangle" }).desis({ f: 900, t, lama: 0.01, vol: 0.3 * v })).saring("lp", 1900).jenuh(1.6),
  "mesin.letup": (v, r) => { const k = new Kanvas(0.24, r); for (let i = 0, t = 0; i < 1 + (v % 3); i++, t += 0.05 + r() * 0.05) k.dentum(t, 88 + r() * 20, 0.7 - i * 0.15, 0.08).desis({ f: 700 + r() * 300, t, lama: 0.05, vol: 0.6 - i * 0.12, mode: "lp" }); return k.jenuh(2); },
  "jalan.angin": (_v, r) => jadiLoop(new Kanvas(2.4, r).desis({ f: 520, lama: 2.4, lepas: 0.01, q: 0.6 }).desis({ f: 1200, lama: 2.4, lepas: 0.01, q: 0.9, vol: 0.18 }).kali((t) => 0.8 + 0.2 * Math.sin(2 * Math.PI * t * 1.1)), 0.25),
  "jalan.ban": (_v, r) => {
    const k = new Kanvas(1.7, r).desis({ f: 340, lama: 1.7, lepas: 0.01, mode: "lp", vol: 0.8 });
    for (let i = 0; i < 90; i++) k.desis({ f: 500 + r() * 1400, t: r() * 1.66, lama: 0.02, vol: 0.12 + r() * 0.2, q: 1.5 });
    return jadiLoop(k, 0.2);
  },
  "jalan.kayu": (_v, r) => { const k = new Kanvas(1.2, r, true); for (let i = 0; i < 8; i++) { const f = 175 + ((i * 37) % 60); k.nada({ f: f * 1.5, ke: f, tau: 0.01, t: i * 0.15, lama: 0.11, vol: 0.6 + r() * 0.3 }).nada({ f: f * 2.7, t: i * 0.15, lama: 0.05, vol: 0.25 }).desis({ f: 700, t: i * 0.15, lama: 0.03, vol: 0.3 }); } return k; },

  "ghost.desir": (v, r) => new Kanvas(0.9, r).desis({ f: 700 + v * 120, ke: 1900, lama: 0.85, vol: 0.34, q: 2.2, serang: 0.14, lepas: 0.5 }).nada({ f: 880 + v * 90, ke: 700, lama: 0.8, vol: 0.05, serang: 0.25, lepas: 0.4, getar: 0.02, getarLaju: 5 }),

  // Irama pendek: dua hentakan dan petikan.
  "emote.joget": (_v, r) => { const k = new Kanvas(1.5, r); for (let i = 0; i < 4; i++) k.dentum(i * 0.32, 78, 0.5, 0.16).desis({ f: 5200, t: i * 0.32 + 0.16, lama: 0.05, vol: 0.2, mode: "hp" }); for (const [i, f] of [523.3, 659.3, 784, 659.3, 880, 784].entries()) k.dawai(i * 0.21, f, 0.34, 0.3, 0.4); return k; },
  "emote.kejar": (_v, r) => { const k = new Kanvas(0.9, r); for (const [i, f] of [660, 880, 740, 990].entries()) k.nada({ f, ke: f * 1.12, t: i * 0.13, lama: 0.13, vol: 0.3, tipe: "triangle", serang: 0.008, lepas: 0.05 }); return k.desis({ f: 900, ke: 2600, t: 0.52, lama: 0.32, vol: 0.26, q: 1.6, serang: 0.05, lepas: 0.2 }); },
  "emote.kembar": (_v, r) => { const k = new Kanvas(1.5, r); for (const [i, f] of [523.3, 659.3, 784, 1046.5, 1318.5].entries()) k.lonceng(i * 0.09, f, 0.24, 1); return k; },
  "nitro.kecil": nitro(0.62, 66, 0.9),
  "nitro.sedang": nitro(1, 56, 1),
  "nitro.besar": nitro(1.6, 46, 1.25),
  "nitro.api": (_v, r) => jadiLoop(new Kanvas(1.5, r).desis({ f: 160, lama: 1.5, lepas: 0.01, mode: "lp", vol: 1 }).desis({ f: 620, lama: 1.5, lepas: 0.01, q: 0.7, vol: 0.55 }).kali((t) => 0.82 + 0.12 * Math.sin(2 * Math.PI * 23 * t) + 0.06 * Math.sin(2 * Math.PI * 37 * t)).jenuh(1.5), 0.2),
  "nitro.akhir": (v, r) => new Kanvas(0.6, r).desis({ f: 3400 + v * 200, ke: 900, lama: 0.55, vol: 0.6, q: 0.7, serang: 0.02, luruh: 5 }).nada({ f: 300, ke: 95, lama: 0.5, vol: 0.3, tipe: "triangle", serang: 0.02 }),

  // Decit lembut: nada tengah yang bergetar, tanpa frekuensi menusuk.
  "drift.decit": (_v, r) => jadiLoop(new Kanvas(1.4, r).nada({ f: 560, lama: 1.4, lepas: 0.01, vol: 0.3, tipe: "triangle", getar: 0.02, getarLaju: 13 }).nada({ f: 731, lama: 1.4, lepas: 0.01, vol: 0.2, tipe: "triangle", getar: 0.025, getarLaju: 17 }).desis({ f: 640, lama: 1.4, lepas: 0.01, q: 5, vol: 1.1 }).desis({ f: 420, lama: 1.4, lepas: 0.01, vol: 0.5, mode: "lp" }).saring("lp", 1900), 0.2),
  "drift.ting": (_v, r) => new Kanvas(0.5, r).lonceng(0, 1174.7, 0.5, 0.48).bilah(0, 587.3, 0.25, 0.2),
  "loncat.whoop": (v, r) => new Kanvas(0.42, r).nada({ f: 230 + v * 14, ke: 780 + v * 40, lama: 0.34, vol: 0.5, tipe: "triangle", serang: 0.03, lepas: 0.16 }).nada({ f: 232 + v * 14, ke: 790 + v * 40, lama: 0.34, vol: 0.25, serang: 0.03, lepas: 0.16 }).desis({ f: 500, ke: 2400, lama: 0.4, vol: 0.4, q: 1.2, serang: 0.1, lepas: 0.2 }),
  "loncat.jamur": (v, r) => new Kanvas(0.6, r).nada({ f: 130 + v * 8, ke: 620 + v * 25, lama: 0.24, vol: 0.7, tipe: "triangle", serang: 0.006, lepas: 0.08, getar: 0.08, getarLaju: 26 }).nada({ f: 560, ke: 300, t: 0.2, lama: 0.36, vol: 0.35, getar: 0.1, getarLaju: 18 }).dentum(0, 80, 0.5, 0.15),
  "loncat.kibar": (_v, r) => { const k = new Kanvas(1.2, r, true); for (let i = 0; i < 16; i++) k.desis({ f: 700 + r() * 500, ke: 380, t: i * 0.075 + r() * 0.012, lama: 0.06, vol: 0.4 + r() * 0.4, q: 0.8, serang: 0.012 }); return k; },
  "loncat.gaya": (v, r) => { const k = new Kanvas(0.5, r); for (const [i, t] of [0, 0.13, 0.25].entries()) k.desis({ f: 700 + i * 150 + v * 50, ke: 2300 + i * 250, t, lama: 0.12, vol: 0.7, q: 1.6, serang: 0.05, lepas: 0.05 }).nada({ f: 420 + i * 70, ke: 760 + i * 90, t, lama: 0.1, vol: 0.16, tipe: "triangle", serang: 0.03, lepas: 0.05 }); return k; },
  "mendarat.pasir": mendarat((k, v) => k.desis({ f: 1500 + v * 90, ke: 480, t: 0.01, lama: 0.3, vol: 0.5, serang: 0.012, luruh: 5 })),
  "mendarat.tanah": mendarat((k, v) => { k.desis({ f: 700 + v * 50, ke: 240, lama: 0.2, vol: 0.7, mode: "lp" }); for (let i = 0; i < 5; i++) k.desis({ f: 900 + k.rnd() * 700, t: 0.05 + k.rnd() * 0.2, lama: 0.025, vol: 0.2, q: 2 }); }),
  "mendarat.kayu": mendarat((k, v) => k.nada({ f: 260 + v * 14, ke: 185 + v * 9, tau: 0.012, lama: 0.2, vol: 0.7 }).nada({ f: 505 + v * 21, lama: 0.09, vol: 0.35 }).nada({ f: 210, t: 0.12, lama: 0.12, vol: 0.3 }).desis({ f: 1100, lama: 0.03, vol: 0.5 })),
  "mendarat.batu": mendarat((k, v) => k.desis({ f: 1700 + v * 110, lama: 0.05, vol: 0.7, q: 1 }).nada({ f: 390 + v * 18, ke: 300, lama: 0.07, vol: 0.4, tipe: "triangle" }).desis({ f: 900, t: 0.06, lama: 0.16, vol: 0.2, q: 1.4 })),
  "mendarat.air": mendarat((k, v) => { k.desis({ f: 2300, ke: 700, lama: 0.34, vol: 0.7, serang: 0.01, luruh: 5 }); for (let i = 0; i < 4; i++) { const f = 500 + k.rnd() * 600 + v * 30; k.nada({ f, ke: f * 1.7, t: 0.08 + k.rnd() * 0.22, lama: 0.05, vol: 0.2, serang: 0.008 }); } }),
  "mendarat.mantap": (_v, r) => { const k = new Kanvas(0.62, r); [659.3, 830.6, 987.8].forEach((f, i) => k.bilah(i * 0.075, f, 0.5, 0.42, 0.25).lonceng(i * 0.075, f, 0.22, 0.42)); return k; },
  "mendarat.miring": (v, r) => new Kanvas(0.6, r).nada({ f: 300 + v * 20, ke: 190, lama: 0.55, vol: 0.5, tipe: "triangle", getar: 0.16, getarLaju: 8.5, serang: 0.01, luruh: 3 }).desis({ f: 800, ke: 500, lama: 0.4, vol: 0.4, q: 3, lepas: 0.3 }),
  "cebur": (_v, r) => {
    const k = new Kanvas(1.5, r).dentum(0, 48, 0.9, 0.4).desis({ f: 2600, ke: 420, lama: 0.9, vol: 0.9, q: 0.6, serang: 0.02, luruh: 5 });
    for (let i = 0; i < 15; i++) { const f = 260 + r() * 520; k.nada({ f, ke: f * 1.8, t: 0.3 + r() ** 1.3 * 0.9, lama: 0.05 + r() * 0.06, vol: 0.2 * (1 - i / 22), serang: 0.01 }); }
    return k.saring("lp", 5000);
  },
  "makhluk.camar": (_v, r) => { const k = new Kanvas(0.8, r); for (const [t, f] of [[0, 1050], [0.3, 980], [0.56, 900]] as const) k.nada({ f: f * 1.35, ke: f * 0.8, t, lama: 0.22, vol: 0.4, tipe: "sawtooth", serang: 0.03, lepas: 0.1, getar: 0.03, getarLaju: 30 }); return k.saring("lp", 4000); },
  "bentur": (v, r) => new Kanvas(0.22, r).dentum(0, 92 + v * 9, 0.8, 0.15).nada({ f: 340 + v * 31, ke: 270 + v * 20, lama: 0.07, vol: 0.3, tipe: "triangle" }).desis({ f: 760 + v * 60, lama: 0.05, vol: 0.45, q: 0.8 }).jenuh(1.4),

  "gacha.buka": (v, r) => new Kanvas(0.2, r).nada({ f: 320 + v * 22, ke: 860 + v * 45, lama: 0.075, vol: 0.7, serang: 0.003, lepas: 0.03 }).nada({ f: 190, ke: 120, t: 0.06, lama: 0.1, vol: 0.4, tipe: "triangle" }).desis({ f: 1700, t: 0.05, lama: 0.05, vol: 0.3 }),
  // Kocokan memakai jadwal yang sama dengan gambar item yang berganti.
  "gacha.kocok": (v, r) => { const k = new Kanvas(0.8, r); GACHA_TIK.forEach((b, i) => { const t = b * 0.8; for (let n = 0; n < 5; n++) k.nada({ f: 480 + r() * 520, t: t + r() * 0.025, lama: 0.03, vol: 0.16, tipe: "triangle", serang: 0.001 }); k.bilah(t, (i % 2 ? 880 : 784) * (1 + v * 0.02), 0.3, 0.05, 0.4).desis({ f: 1500 + r() * 500, t, lama: 0.045, vol: 0.4, q: 1.3 }); }); return k; },
  "gacha.ngebut": (_v, r) => new Kanvas(0.62, r).nada({ f: 700, ke: 1318.5, tau: 0.025, lama: 0.5, vol: 0.35, tipe: "triangle", serang: 0.003 }).lonceng(0.03, 1318.5, 0.45, 0.58),
  "gacha.bertahan": (_v, r) => new Kanvas(0.75, r).lonceng(0, 659.3, 0.4, 0.72).nada({ f: 329.6, lama: 0.7, vol: 0.4, serang: 0.008, luruh: 4 }).nada({ f: 494, lama: 0.6, vol: 0.2, serang: 0.008, luruh: 4 }),
  "gacha.nakal": (_v, r) => new Kanvas(0.36, r).lonceng(0, 932.3, 0.35, 0.22).nada({ f: 988, ke: 622, t: 0.075, lama: 0.2, vol: 0.4, tipe: "square", serang: 0.004, luruh: 5 }).saring("lp", 3800),
  "gacha.kilau": (v, r) => { const k = new Kanvas(0.95, r); [1568, 1975.5, 2349.3, 2637, 3136].forEach((f, i) => k.lonceng(i * 0.065, f * (v ? 1.122 : 1), 0.3 - i * 0.03, 0.55)); return k; },
  "gacha.kosong": (v, r) => new Kanvas(0.09, r).nada({ f: 230 + v * 14, ke: 150, lama: 0.07, vol: 0.6, tipe: "triangle" }).desis({ f: 600, lama: 0.02, vol: 0.2 }),


  "finish.jepret": (_v, r) => new Kanvas(0.24, r).desis({ f: 2600, lama: 0.022, vol: 0.8, q: 0.8 }).nada({ f: 520, ke: 260, lama: 0.035, vol: 0.5, tipe: "triangle" }).desis({ f: 1700, t: 0.085, lama: 0.035, vol: 0.7, q: 0.8 }).nada({ f: 330, ke: 180, t: 0.085, lama: 0.05, vol: 0.5, tipe: "triangle" }).desis({ f: 900, t: 0.12, lama: 0.09, vol: 0.12 }),
  "finish.juara": (_v, r) => musikJuara(r),
  "finish.podium": (_v, r) => musikPodium(r),
  "finish.santai": (_v, r) => musikSantai(r),
  "finish.kembangApi": (v, r) => { const k = new Kanvas(1.5, r).nada({ f: 500 + v * 60, ke: 1500 + v * 90, lama: 0.4, vol: 0.09, serang: 0.05, lepas: 0.1, getar: 0.02, getarLaju: 22 }).dentum(0.42, 52 + v * 5, 1, 0.4).desis({ f: 1500, ke: 350, t: 0.42, lama: 0.6, vol: 0.7, q: 0.5 }); for (let i = 0; i < 26; i++) k.desis({ f: 2200 + r() * 2200, t: 0.6 + r() * 0.8, lama: 0.02, vol: 0.12 + r() * 0.2, q: 1.5 }); return k; },
  // Mendarat di tempurung: ketukan berongga dan dua nada timpani kecil.
  "podium.naik": (_v, r) => new Kanvas(0.6, r).dentum(0, 74, 0.8, 0.24).nada({ f: 300, ke: 210, lama: 0.12, vol: 0.4, tipe: "triangle" }).desis({ f: 900, lama: 0.04, vol: 0.4 }).bilah(0.02, 392, 0.4, 0.4, 0.3).bilah(0.1, 523.3, 0.42, 0.45, 0.3),
  // Tepukan dua tangan yang renyah, lalu kilauan.
  "podium.tos": (_v, r) => { const k = new Kanvas(0.9, r); for (const [t, v] of [[0, 1], [0.012, 0.7]] as const) k.desis({ f: 1500, ke: 900, t, lama: 0.07, vol: v, q: 0.7, serang: 0.001 }); k.dentum(0, 130, 0.5, 0.08); for (const [i, f] of [1318.5, 1760, 2093].entries()) k.lonceng(0.07 + i * 0.06, f, 0.2, 0.6); return k; },
  "hasil.tik": (_v, r) => new Kanvas(0.16, r).bilah(0, 659.3, 0.5, 0.14, 0.35),
  "hasil.ding": (_v, r) => new Kanvas(1.1, r).lonceng(0, 1046.5, 0.45, 1.05).bilah(0, 523.3, 0.2, 0.3),

  "notif.mengenai": (_v, r) => new Kanvas(0.75, r).lonceng(0, 1174.7, 0.32, 0.22).lonceng(0.1, 1760, 0.5, 0.62).bilah(0.1, 880, 0.25, 0.25),
  "notif.kena": (v, r) => new Kanvas(0.62, r).dentum(0, 84 - v * 3, 1, 0.2).nada({ f: 330 - v * 12, ke: 88, t: 0.11, lama: 0.46, vol: 0.55, tipe: "sawtooth", serang: 0.02, luruh: 3, getar: 0.12, getarLaju: 13 }).saring("lp", 1500).jenuh(1.6),
  "notif.tangkis": (v, r) => { const k = new Kanvas(0.9, r).desis({ f: 2400, lama: 0.02, vol: 0.5 }); for (const [f, a, l] of [[740, 0.5, 0.85], [1187, 0.4, 0.7], [1723, 0.28, 0.5], [2511, 0.16, 0.3]] as const) k.nada({ f: f * (1 + v * 0.02), lama: l, vol: a, serang: 0.001, luruh: 5 }); return k; },
  "notif.dikejar": (_v, r) => new Kanvas(0.1, r).nada({ f: 988, lama: 0.09, vol: 0.4, tipe: "square", serang: 0.003, lepas: 0.03 }).nada({ f: 740, lama: 0.09, vol: 0.3, tipe: "triangle", lepas: 0.03 }).saring("lp", 3200),
};
