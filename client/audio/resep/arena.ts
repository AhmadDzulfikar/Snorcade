import type { NamaSuara } from "../mix";
import { type Acak, jadiLoop, Kanvas, type Resep } from "../olah";

/** Suara item, jurus, makhluk, suasana, posisi, dan lap. Dimuat bersama balapan. */

/** Suara bervokal: gergaji yang disaring dua kali, seperti rongga mulut. `F` dua frekuensi vokalnya. */
function vokal(k: Kanvas, r: Acak, t: number, lama: number, f: number, ke: number, F: readonly [number, number], vol = 0.6, o: { getar?: number; laju?: number; napas?: number; tipe?: "sawtooth" | "square" } = {}) {
  const asal = new Kanvas(lama, r).nada({ f, ke, lama, vol: 0.6, tipe: o.tipe ?? "sawtooth", serang: 0.012, lepas: lama * 0.4, getar: o.getar ?? 0.015, getarLaju: o.laju ?? 6 });
  if (o.napas) asal.desis({ f: 1800, lama, vol: o.napas, q: 0.6, serang: 0.01, lepas: lama * 0.4 });
  const [a, b] = F.map((x, i) => new Kanvas(lama, r).campur(asal).saring("bp", x, 2.4 + i * 1.4));
  return k.campur(a!, t, vol).campur(b!, t, vol * 0.7).campur(asal, t, vol * 0.06);
}
const A = [780, 1250] as const;
const O = [480, 900] as const;
const E = [520, 1850] as const;
const U = [330, 760] as const;

/** Nada pembuka yang sama untuk semua jurus: sapuan naik, lalu dua nada kuningan. */
function pembuka(k: Kanvas) {
  k.desis({ f: 500, ke: 4200, lama: 0.2, vol: 0.45, q: 1.4, serang: 0.006, lepas: 0.04 });
  for (const [t, f] of [[0.14, 587.3], [0.24, 880]] as const) for (const d of [0.997, 1.004]) k.nada({ f: f * d, t, lama: 0.3, vol: 0.22, tipe: "sawtooth", serang: 0.01, luruh: 3 });
  return k.dentum(0.14, 62, 0.6, 0.2);
}
const kokok = (k: Kanvas, r: Acak, t: number, f: number, lama = 0.07, naik = 0.82) => vokal(k, r, t, lama, f, f * naik, [1150, 2300], 0.9, { getar: 0.03, laju: 30 });
/** Suasana: beberapa detik yang disambung halus. */
const suasana = (lama: number, isi: (k: Kanvas) => void): Resep => (_v, r) => { const k = new Kanvas(lama, r); isi(k); return jadiLoop(k, 0.6); };

export const RESEP_ARENA: Partial<Record<NamaSuara, Resep>> = {
  // ---- Item ----
  // Sedotan menyeruput, lalu es berdenting.
  "item.esteh": (_v, r) => { const k = new Kanvas(0.95, r).desis({ f: 700, ke: 2600, lama: 0.42, vol: 0.9, q: 2.2, serang: 0.008, lepas: 0.08 }).kali((t) => 0.45 + 0.55 * Math.abs(Math.sin(2 * Math.PI * 17 * t))); for (const [t, f] of [[0.4, 2093], [0.49, 2637], [0.6, 2349]] as const) k.lonceng(t, f, 0.32, 0.32); return k; },
  "item.esteh.lega": (_v, r) => vokal(new Kanvas(0.75, r), r, 0, 0.72, 230, 165, A, 1, { napas: 0.5 }),
  // Wajan mendesis, lalu ledakan api.
  "item.sambal": (_v, r) => { const k = new Kanvas(1.25, r).desis({ f: 5200, lama: 0.5, vol: 0.4, mode: "hp", serang: 0.004, lepas: 0.2 }); for (let i = 0; i < 12; i++) k.desis({ f: 3000 + r() * 2600, t: r() * 0.4, lama: 0.02, vol: 0.3, q: 2 }); return k.dentum(0.36, 48, 1, 0.42).desis({ f: 260, ke: 1700, t: 0.34, lama: 0.8, vol: 0.9, q: 0.7, serang: 0.05, luruh: 4 }).jenuh(1.6); },
  // "Huh hah": tarikan dan buangan napas kepedasan.
  "item.sambal.huh": (v, r) => { const k = new Kanvas(0.98, r); for (const [i, F] of [U, A, U, A].entries()) vokal(k, r, i * 0.23, 0.17, 210 + v * 26, (i % 2 ? 190 : 235) + v * 26, F, 0.8, { napas: 0.9 }); return k; },
  "item.sambal.padam": (_v, r) => new Kanvas(0.8, r).desis({ f: 4200, ke: 900, lama: 0.76, vol: 0.8, q: 0.7, serang: 0.006, luruh: 4 }).nada({ f: 240, ke: 90, lama: 0.4, vol: 0.2, tipe: "triangle" }),
  // "Klang" tudung, lalu dengung pelindungnya.
  "item.tudung": (_v, r) => { const k = new Kanvas(1.15, r).desis({ f: 2100, lama: 0.025, vol: 0.6 }); for (const [f, a, l] of [[523, 0.5, 1], [831, 0.36, 0.8], [1297, 0.24, 0.55], [1890, 0.14, 0.35]] as const) k.nada({ f, lama: l, vol: a, serang: 0.001, luruh: 4 }); return k.nada({ f: 262, ke: 330, t: 0.12, lama: 0.95, vol: 0.22, serang: 0.1, lepas: 0.5, getar: 0.01, getarLaju: 9 }); },
  "item.tudung.dengung": (_v, r) => new Kanvas(2, r, true).nada({ f: 262, lama: 2, vol: 0.3, serang: 0.001, lepas: 0.004 }).nada({ f: 393, lama: 2, vol: 0.16, serang: 0.001, lepas: 0.004 }).nada({ f: 524, lama: 2, vol: 0.08, serang: 0.001, lepas: 0.004 }).kali((t) => 0.7 + 0.3 * Math.sin(2 * Math.PI * 2 * t)),
  "item.klepon": (_v, r) => new Kanvas(0.42, r).nada({ f: 170, ke: 560, lama: 0.16, vol: 0.8, serang: 0.004, lepas: 0.05 }).nada({ f: 420, ke: 240, t: 0.15, lama: 0.24, vol: 0.4, tipe: "triangle", getar: 0.06, getarLaju: 19 }).dentum(0, 90, 0.4, 0.1),
  "item.klepon.pantul": (v, r) => new Kanvas(0.32, r).nada({ f: 210 + v * 25, ke: 430 + v * 40, lama: 0.09, vol: 0.7, tipe: "triangle", serang: 0.002 }).nada({ f: 400 + v * 30, ke: 260, t: 0.07, lama: 0.24, vol: 0.45, getar: 0.1, getarLaju: 24 }),
  // "Splat" yang manis: becek, lalu tetesan gula merah.
  "item.klepon.kena": (v, r) => { const k = new Kanvas(0.6, r).desis({ f: 1100, ke: 380, lama: 0.16, vol: 1, q: 0.7, serang: 0.002 }).dentum(0, 96, 0.7, 0.16); for (let i = 0; i < 5; i++) { const f = 380 + r() * 420; k.nada({ f, ke: f * 1.9, t: 0.12 + i * 0.07 + r() * 0.02, lama: 0.05, vol: 0.28, serang: 0.004 }); } return k.jenuh(1.2 + v * 0.1); },
  // "Swoosh", dan peluit kecil yang mengunci sasaran.
  "item.cilok": (_v, r) => { const k = new Kanvas(0.62, r).desis({ f: 600, ke: 3000, lama: 0.32, vol: 0.8, q: 1.2, serang: 0.02, lepas: 0.14 }); for (const [t, f] of [[0.2, 1480], [0.33, 1760]] as const) k.nada({ f, ke: f * 1.05, t, lama: 0.11, vol: 0.34, serang: 0.008, lepas: 0.03, getar: 0.02, getarLaju: 28 }); return k; },
  "item.cilok.kena": (v, r) => new Kanvas(0.4, r).nada({ f: 760 - v * 30, ke: 190, lama: 0.09, vol: 0.9, serang: 0.001, lepas: 0.03 }).desis({ f: 900, lama: 0.05, vol: 0.7, q: 0.8, serang: 0.001 }).nada({ f: 230, ke: 330, t: 0.1, lama: 0.22, vol: 0.4, tipe: "triangle", getar: 0.09, getarLaju: 21 }).dentum(0, 100, 0.6, 0.12),
  "item.boba": (_v, r) => { const k = new Kanvas(0.85, r); for (let i = 0; i < 9; i++) { const f = 170 + r() * 190; k.nada({ f, ke: f * 2.1, t: i * 0.075 + r() * 0.02, lama: 0.075, vol: 0.62 - i * 0.03, serang: 0.004 }); } return k.desis({ f: 500, lama: 0.3, vol: 0.3, mode: "lp", serang: 0.01 }); },
  // Tergelincir: "wiiiu".
  "item.boba.kena": (v, r) => new Kanvas(0.72, r).nada({ f: 520 + v * 30, ke: 1250 + v * 60, lama: 0.3, vol: 0.5, serang: 0.006, lepas: 0.02 }).nada({ f: 1250 + v * 60, ke: 330, t: 0.29, lama: 0.4, vol: 0.5, serang: 0.004, lepas: 0.14, getar: 0.03, getarLaju: 14 }).desis({ f: 1500, lama: 0.6, vol: 0.12, q: 2, serang: 0.01 }),
  // Kerupuk raksasa berdiri: "gedebuk" dan sedikit remah.
  "item.kerupuk": (_v, r) => { const k = new Kanvas(0.6, r).dentum(0, 58, 1, 0.3).desis({ f: 520, lama: 0.1, vol: 0.7, mode: "lp", serang: 0.002 }); for (let i = 0; i < 9; i++) k.desis({ f: 2400 + r() * 2200, t: 0.06 + r() * 0.36, lama: 0.018, vol: 0.4, q: 1.6 }); return k; },
  // "KRIUK!": puluhan retakan rapat, makin jarang.
  "item.kerupuk.kena": (_v, r) => { const k = new Kanvas(0.75, r); for (let i = 0; i < 60; i++) { const t = r() ** 1.8 * 0.6; k.desis({ f: 1500 + r() * 3600, t, lama: 0.012 + r() * 0.02, vol: 0.75 * (1 - t), q: 1.4, serang: 0.001 }); } return k.dentum(0, 120, 0.6, 0.1).desis({ f: 2600, lama: 0.2, vol: 0.45, q: 0.6, serang: 0.002 }).jenuh(1.5); },
  "item.awan": (_v, r) => new Kanvas(1.5, r).desis({ f: 900, ke: 140, lama: 0.5, vol: 0.9, mode: "lp", serang: 0.004, luruh: 4 }).desis({ f: 180, lama: 1.45, vol: 1, mode: "lp", serang: 0.05, luruh: 3 }).kali((t) => 0.7 + 0.3 * Math.sin(2 * Math.PI * (7 - t * 2) * t)).jenuh(1.7),
  "item.awan.hujan": (_v, r) => { const k = new Kanvas(2.2, r).desis({ f: 3600, lama: 2.2, vol: 0.4, q: 0.5, lepas: 0.01 }).desis({ f: 900, lama: 2.2, vol: 0.2, q: 0.6, lepas: 0.01 }); for (let i = 0; i < 46; i++) { const f = 900 + r() * 1300; k.nada({ f, ke: f * 1.4, t: r() * 2.1, lama: 0.03, vol: 0.12, serang: 0.002 }); } return jadiLoop(k, 0.3); },
  // Matahari muncul lagi: "ding".
  "item.awan.cerah": (_v, r) => new Kanvas(1, r).lonceng(0, 1318.5, 0.42, 0.9).lonceng(0.09, 1975.5, 0.3, 0.8),
  // Benang ditarik: "zrrrt".
  "item.layangan": (_v, r) => { const k = new Kanvas(0.62, r); for (let i = 0; i < 26; i++) k.desis({ f: 1300 + i * 90, t: i * 0.021, lama: 0.014, vol: 0.7, q: 2.4, serang: 0.001 }); return k.nada({ f: 180, ke: 520, lama: 0.56, vol: 0.2, tipe: "sawtooth", serang: 0.01, lepas: 0.06 }).saring("lp", 5200); },
  // Regangannya makin tinggi.
  "item.layangan.tegang": (_v, r) => new Kanvas(1.7, r).nada({ f: 210, ke: 620, lama: 1.65, vol: 0.4, tipe: "triangle", serang: 0.006, lepas: 0.2, getar: 0.025, getarLaju: 11 }).desis({ f: 1200, ke: 2900, lama: 1.6, vol: 0.2, q: 5, serang: 0.02, lepas: 0.2 }),
  "item.layangan.putus": (_v, r) => { const k = new Kanvas(0.75, r); k.dawai(0, 196, 0.9, 0.7, 0.3).dawai(0.004, 293.7, 0.5, 0.6, 0.35); return k.nada({ f: 620, ke: 150, lama: 0.3, vol: 0.4, tipe: "triangle", serang: 0.001, getar: 0.08, getarLaju: 16 }); },

  // ---- Jurus ----
  // Melodi klakson bus buatan sendiri, bukan tiruan yang sudah ada.
  "jurus.telolet": (_v, r) => { const k = pembuka(new Kanvas(2.1, r)); const LAGU = [[0.42, 659.3, 0.13], [0.57, 830.6, 0.13], [0.72, 987.8, 0.13], [0.87, 830.6, 0.13], [1.02, 1108.7, 0.24], [1.3, 987.8, 0.13], [1.45, 1318.5, 0.5]] as const; const x = new Kanvas(2.1, r); for (const [t, f, l] of LAGU) for (const d of [0.996, 1.005, 0.5]) x.nada({ f: f * d, t, lama: l, vol: d < 0.9 ? 0.12 : 0.24, tipe: "sawtooth", serang: 0.012, lepas: 0.03 }); return k.campur(x.saring("lp", 2700, 0.9)).desis({ f: 300, ke: 900, t: 0.4, lama: 0.6, vol: 0.3, q: 0.8, serang: 0.05, lepas: 0.3 }).jenuh(1.3); },
  // Mesin dua tak: "tek tek tek tek".
  "jurus.bajaj": (_v, r) => { const k = pembuka(new Kanvas(3.6, r)); for (let t = 0.42, i = 0; t < 3.45; i++) { k.nada({ f: 330, ke: 170, tau: 0.008, t, lama: 0.045, vol: 0.55, tipe: "triangle", serang: 0.001 }).desis({ f: 1500, t, lama: 0.018, vol: 0.4, q: 1.2, serang: 0.001 }); t += 0.082 - Math.min(0.022, i * 0.0008); } return k.saring("lp", 4200); },
  // Rantang dibuka, bunyi hangat, lalu dua "ting".
  "jurus.bekal": (_v, r) => { const k = pembuka(new Kanvas(1.9, r)); for (const [t, f] of [[0.45, 620], [0.6, 540]] as const) k.nada({ f, ke: f * 0.96, t, lama: 0.16, vol: 0.34, serang: 0.001 }).desis({ f: 2300, t, lama: 0.02, vol: 0.4 }); for (const f of [261.6, 329.6, 392]) k.nada({ f, t: 0.72, lama: 0.8, vol: 0.16, tipe: "triangle", serang: 0.05, lepas: 0.4 }); return k.lonceng(1.08, 1318.5, 0.4, 0.5).lonceng(1.28, 1760, 0.42, 0.58); },
  "jurus.karpet": (_v, r) => { const k = pembuka(new Kanvas(2.6, r)).desis({ f: 700, ke: 1700, t: 0.4, lama: 2, vol: 0.3, q: 1.3, serang: 0.3, lepas: 0.9 }); [1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349].forEach((f, i) => k.lonceng(0.44 + i * 0.13, f, 0.2, 0.7)); return k; },
  // Cakar menggaruk cepat, lalu "mrrrAAAOW".
  "jurus.zoomies": (_v, r) => { const k = pembuka(new Kanvas(1.75, r)); for (let i = 0; i < 9; i++) k.desis({ f: 1900 + (i % 3) * 400, ke: 1100, t: 0.36 + i * 0.045, lama: 0.035, vol: 0.4, q: 1.3, serang: 0.002 }); vokal(k, r, 0.72, 0.28, 180, 330, U, 0.6, { getar: 0.12, laju: 27 }); return vokal(k, r, 0.98, 0.62, 420, 610, A, 0.95, { getar: 0.03, laju: 9 }); },
  "jurus.bebek": (_v, r) => { const k = pembuka(new Kanvas(1.7, r)); for (let i = 0; i < 7; i++) vokal(k, r, 0.42 + i * 0.165, 0.1, 480 + (i % 3) * 60, 360 + (i % 3) * 50, [950, 2100], 0.8, { getar: 0.02, laju: 40, tipe: "square" }); return k; },
  // Kaki menghentak, mendengus, lalu "DUAK".
  "jurus.seruduk": (_v, r) => { const k = pembuka(new Kanvas(1.55, r)); for (const t of [0.4, 0.52, 0.64]) k.dentum(t, 82, 0.6, 0.09).desis({ f: 500, t, lama: 0.05, vol: 0.4, mode: "lp" }); k.desis({ f: 800, ke: 400, t: 0.74, lama: 0.2, vol: 0.8, q: 1.1, serang: 0.02, lepas: 0.08 }); return k.dentum(1.02, 60, 1, 0.34).desis({ f: 1100, t: 1.02, lama: 0.06, vol: 0.7, q: 0.7, serang: 0.001 }).jenuh(1.5); },
  // Dengkur, jam weker, lalu mesin melesat.
  "jurus.tidur": (_v, r) => { const k = pembuka(new Kanvas(2.3, r)); k.nada({ f: 74, ke: 96, t: 0.4, lama: 0.55, vol: 0.5, tipe: "sawtooth", serang: 0.1, lepas: 0.2 }); const w = new Kanvas(2.3, r); for (let i = 0; i < 9; i++) w.lonceng(1.02 + i * 0.045, i % 2 ? 2093 : 1864, 0.24, 0.12); return k.campur(w).desis({ f: 420, ke: 2400, t: 1.42, lama: 0.8, vol: 0.8, q: 0.8, serang: 0.05, luruh: 3 }).dentum(1.42, 60, 0.8, 0.3); },
  // "Plek plek plek" lengket.
  "jurus.tempel": (_v, r) => { const k = pembuka(new Kanvas(1.7, r)); for (let i = 0; i < 8; i++) { const t = 0.42 + i * 0.15; k.nada({ f: 520 + (i % 2) * 90, ke: 250, t, lama: 0.06, vol: 0.6, serang: 0.001 }).desis({ f: 1300, ke: 700, t: t + 0.012, lama: 0.05, vol: 0.5, q: 2, serang: 0.002 }); } return k; },
  // Pita cahaya terbentuk selama dua detik, lalu menyala.
  "gandeng.isi": (_v, r) => { const k = new Kanvas(1.5, r).nada({ f: 392, ke: 784, lama: 1.45, vol: 0.2, serang: 0.009, lepas: 0.3, getar: 0.012, getarLaju: 8 }); [784, 880, 988, 1175].forEach((f, i) => k.lonceng(0.1 + i * 0.32, f, 0.18, 0.4)); return k; },
  "gandeng.jadi": (_v, r) => { const k = new Kanvas(1.6, r).dentum(0, 56, 0.8, 0.3).desis({ f: 600, ke: 3200, lama: 0.5, vol: 0.55, q: 0.9, serang: 0.008, lepas: 0.3 }); for (const [i, f] of [523.3, 659.3, 784, 1046.5, 1318.5].entries()) k.lonceng(0.04 + i * 0.075, f, 0.26, 1).nada({ f: f / 2, t: 0.04 + i * 0.075, lama: 0.9 - i * 0.1, vol: 0.1, tipe: "triangle", serang: 0.01, lepas: 0.4 }); return k; },

  // ---- Makhluk dan rintangan ----
  // Panik: "petok petok!" dan kepakan sayap.
  "makhluk.ayam": (v, r) => { const k = new Kanvas(0.85, r); [0, 0.1, 0.19, 0.3].forEach((t, i) => kokok(k, r, t, 560 + v * 50 + i * 45, i === 3 ? 0.3 : 0.075, i === 3 ? 1.5 : 0.8)); for (let i = 0; i < 9; i++) k.desis({ f: 700 + r() * 500, ke: 350, t: 0.22 + i * 0.062, lama: 0.045, vol: 0.45, q: 0.8, serang: 0.006 }); return k; },
  // Berkotek santai.
  "makhluk.ayamSantai": (v, r) => { const k = new Kanvas(0.95, r); const T = [[0, 0.24, 0.5], [0, 0.17, 0.34, 0.6], [0, 0.4]][v % 3]!; T.forEach((t, i) => kokok(k, r, t, 430 + v * 35 + (i === T.length - 1 ? 90 : 0), i === T.length - 1 ? 0.22 : 0.09, i === T.length - 1 ? 1.25 : 0.85)); return k; },
  "makhluk.geiserAwas": (_v, r) => { const k = new Kanvas(1, r); for (let i = 0; i < 16; i++) { const f = 200 + r() * 260 + i * 14; k.nada({ f, ke: f * 1.9, t: i * 0.058, lama: 0.06, vol: 0.3 + i * 0.02, serang: 0.004 }); } return k; },
  "makhluk.geiser": (v, r) => new Kanvas(1.15, r).dentum(0, 54, 0.8, 0.3).desis({ f: 420, ke: 2700 + v * 200, lama: 0.32, vol: 0.9, q: 0.7, serang: 0.006, lepas: 0.08 }).desis({ f: 2700 + v * 200, ke: 1200, t: 0.27, lama: 0.85, vol: 0.75, q: 0.5, serang: 0.05, luruh: 3 }),
  // Siulan kelapa jatuh, turun terus.
  "makhluk.kelapaAwas": (_v, r) => new Kanvas(1.15, r).nada({ f: 1500, ke: 520, lama: 1.1, vol: 0.5, serang: 0.009, lepas: 0.1, getar: 0.008, getarLaju: 9 }),
  "makhluk.kelapa": (v, r) => new Kanvas(0.35, r).nada({ f: 420 + v * 40, ke: 300, lama: 0.08, vol: 0.8, serang: 0.001 }).dentum(0, 84, 0.8, 0.14).nada({ f: 360, ke: 260, t: 0.14, lama: 0.07, vol: 0.35 }),
  // Kepala kura-kura raksasa: napas berat dan geraman rendah, lucu dan bukan horor.
  "kura.napas": (_v, r) => new Kanvas(2.4, r).desis({ f: 260, ke: 420, lama: 1.1, vol: 0.9, mode: "lp", serang: 0.3, lepas: 0.4 }).desis({ f: 480, ke: 190, t: 1.05, lama: 1.3, vol: 1, mode: "lp", serang: 0.2, lepas: 0.8 }).nada({ f: 58, ke: 50, t: 1.05, lama: 1.2, vol: 0.4, tipe: "triangle", serang: 0.2, lepas: 0.7 }),
  "kura.geram": (_v, r) => { const k = new Kanvas(1.7, r); vokal(k, r, 0, 1.6, 74, 58, U, 1, { getar: 0.09, laju: 21, napas: 0.3 }); return k.nada({ f: 62, ke: 48, lama: 1.6, vol: 0.5, serang: 0.02, lepas: 0.6 }).jenuh(1.8); },
  "kura.dengkur": (_v, r) => { const k = new Kanvas(2.3, r); vokal(k, r, 0, 1.15, 62, 84, O, 0.9, { getar: 0.14, laju: 24, napas: 0.4 }); return k.nada({ f: 330, ke: 190, t: 1.3, lama: 0.9, vol: 0.3, serang: 0.08, lepas: 0.4, getar: 0.02, getarLaju: 7 }); },
  // Mengigau: gumaman tidak jelas.
  "kura.igau": (v, r) => { const k = new Kanvas(1.9, r); [U, O, U, E, O].forEach((F, i) => vokal(k, r, i * 0.3 + r() * 0.05, 0.28, 92 + r() * 24 + v * 8, 80 + r() * 26, F, 0.8, { getar: 0.03, laju: 6 })); return k; },
  // Bangun: menguap besar, lalu gemuruh pulaunya bergerak.
  "kura.bangun": (_v, r) => { const k = new Kanvas(3.3, r); vokal(k, r, 0, 1.7, 90, 190, A, 1, { getar: 0.03, laju: 5, napas: 0.35 }); vokal(k, r, 1.5, 0.9, 170, 74, O, 0.8, { getar: 0.05, laju: 9 }); return k.desis({ f: 110, lama: 3.2, vol: 1, mode: "lp", serang: 0.2, lepas: 1 }).dentum(1.55, 40, 0.9, 0.5).dentum(2, 36, 0.8, 0.5).jenuh(1.6); },

  // ---- Pulau yang berubah ----
  "pulau.tanda": (_v, r) => { const k = new Kanvas(1.15, r); for (const [t, f] of [[0, 392], [0.2, 392], [0.4, 587.3]] as const) for (const d of [0.997, 1.004]) k.nada({ f: f * d, t, lama: t > 0.3 ? 0.7 : 0.15, vol: 0.28, tipe: "sawtooth", serang: 0.01, lepas: t > 0.3 ? 0.4 : 0.04 }); return k.saring("lp", 2100).dentum(0, 60, 0.6, 0.2).dentum(0.4, 60, 0.7, 0.3); },
  "pulau.air": (_v, r) => { const k = new Kanvas(3.6, r).desis({ f: 220, ke: 900, lama: 2, vol: 0.9, mode: "lp", serang: 0.5, lepas: 0.5 }).desis({ f: 1700, ke: 500, t: 1.2, lama: 2.3, vol: 0.6, q: 0.5, serang: 0.4, luruh: 3 }); for (let i = 0; i < 22; i++) { const f = 260 + r() * 420; k.nada({ f, ke: f * 1.8, t: 0.6 + r() * 2.6, lama: 0.07, vol: 0.14, serang: 0.006 }); } return k; },
  // Sirip terangkat: batu bergeser, pasir jatuh, lalu berhenti dengan dentuman.
  "pulau.sirip": (_v, r) => { const k = new Kanvas(2.7, r).desis({ f: 130, lama: 1.9, vol: 1, mode: "lp", serang: 0.05, lepas: 0.2 }).nada({ f: 52, ke: 96, lama: 1.85, vol: 0.6, tipe: "sawtooth", serang: 0.03, lepas: 0.15, getar: 0.05, getarLaju: 19 }); for (let i = 0; i < 34; i++) k.desis({ f: 900 + r() * 2200, t: r() * 1.9, lama: 0.03, vol: 0.25, q: 1.6 }); return k.dentum(1.82, 42, 1, 0.6).desis({ f: 2400, ke: 700, t: 1.86, lama: 0.8, vol: 0.4, q: 0.6, luruh: 4 }).jenuh(1.5); },

  // ---- Suasana tiap bagian ----
  "suasana.pantai": suasana(7.6, (k) => { for (const [t, l] of [[0, 3.6], [3.4, 4.1]] as const) k.desis({ f: 420, ke: 1300, t, lama: l * 0.45, vol: 0.5, mode: "lp", serang: l * 0.3, lepas: l * 0.1 }).desis({ f: 1900, ke: 600, t: t + l * 0.38, lama: l * 0.6, vol: 0.45, mode: "lp", serang: 0.2, luruh: 3 }); k.desis({ f: 500, lama: 7.6, vol: 0.12, q: 0.5, lepas: 0.01 }); }),
  "suasana.hutan": suasana(7.6, (k) => { k.desis({ f: 3800, lama: 7.6, vol: 0.1, q: 0.6, lepas: 0.01 }).desis({ f: 420, lama: 7.6, vol: 0.14, q: 0.5, lepas: 0.01 }); for (const [t, f] of [[0.5, 2500], [0.68, 2900], [2.1, 3300], [3.6, 2350], [3.78, 2350], [3.96, 2700], [5.4, 3100], [6.3, 2500]] as const) k.nada({ f, ke: f * 1.16, t, lama: 0.13, vol: 0.14, serang: 0.02, lepas: 0.05, getar: 0.03, getarLaju: 24 }); for (let i = 0; i < 40; i++) k.nada({ f: 4600, t: 4.4 + i * 0.03, lama: 0.018, vol: 0.05, serang: 0.003 }); }),
  "suasana.goa": suasana(7.6, (k) => { k.desis({ f: 180, lama: 7.6, vol: 0.5, mode: "lp", lepas: 0.01 }).nada({ f: 98, lama: 7.6, vol: 0.1, serang: 0.02, lepas: 0.02, getar: 0.01, getarLaju: 0.6 }); for (const [t, f] of [[0.7, 1300], [2.2, 1050], [3.1, 1520], [4.7, 1180], [6.1, 1390]] as const) for (const [d, v] of [[0, 0.3], [0.17, 0.13], [0.36, 0.06]] as const) k.nada({ f, ke: f * 1.5, t: t + d, lama: 0.06, vol: v, serang: 0.003 }); }),
  "suasana.kampung": suasana(7.6, (k) => { k.desis({ f: 700, lama: 7.6, vol: 0.1, q: 0.5, lepas: 0.01 }); const N = [0, 3, 5, 7, 10]; for (let i = 0; i < 15; i++) k.bilah(i * 0.5, 392 * 2 ** (N[(i * 3) % 5]! / 12), 0.12, 0.4, 0.4); for (const t of [1.2, 4.9]) for (const [d, f] of [[0, 620], [0.14, 780], [0.32, 700]] as const) k.nada({ f, ke: f * 1.1, t: t + d, lama: d > 0.2 ? 0.34 : 0.11, vol: 0.08, tipe: "sawtooth", serang: 0.02, lepas: 0.05, getar: 0.02, getarLaju: 18 }); }),

  // ---- Posisi dan lap ----
  "posisi.naik": (_v, r) => new Kanvas(0.42, r).desis({ f: 900, ke: 3200, lama: 0.24, vol: 0.55, q: 1.3, serang: 0.02, lepas: 0.1 }).nada({ f: 784, ke: 1046.5, tau: 0.03, t: 0.06, lama: 0.3, vol: 0.4, tipe: "triangle", serang: 0.004 }),
  "posisi.turun": (_v, r) => new Kanvas(0.42, r).nada({ f: 587.3, ke: 440, tau: 0.05, lama: 0.36, vol: 0.5, tipe: "triangle", serang: 0.005, luruh: 4 }),
  "posisi.satu": (_v, r) => { const k = new Kanvas(1.15, r); for (const [t, f, l] of [[0, 784, 0.16], [0.14, 987.8, 0.16], [0.28, 1318.5, 0.8]] as const) { k.lonceng(t, f, 0.3, l); for (const d of [0.997, 1.004]) k.nada({ f: (f / 2) * d, t, lama: l, vol: 0.14, tipe: "sawtooth", serang: 0.014, lepas: l * 0.5 }); } return k.saring("lp", 5200); },
  "lap.baru": (_v, r) => new Kanvas(1.25, r).lonceng(0, 987.8, 0.45, 0.8).lonceng(0.16, 987.8, 0.45, 1.05),
  "lap.tercepat": (_v, r) => { const k = new Kanvas(1.5, r).lonceng(0, 987.8, 0.42, 0.8).lonceng(0.16, 1318.5, 0.45, 1.1); [1975.5, 2349, 2637, 3136].forEach((f, i) => k.lonceng(0.34 + i * 0.07, f, 0.2, 0.6)); return k; },
  // Fanfare pendek lap terakhir.
  "lap.terakhir": (_v, r) => { const k = new Kanvas(1.75, r); const x = new Kanvas(1.75, r); for (const [t, f, l] of [[0, 523.3, 0.12], [0.14, 523.3, 0.12], [0.28, 659.3, 0.12], [0.42, 784, 0.32], [0.78, 659.3, 0.12], [0.92, 1046.5, 0.75]] as const) for (const [q, v] of [[0.997, 0.26], [1.004, 0.26], [0.75, 0.16]] as const) x.nada({ f: f * q, t, lama: l, vol: v, tipe: "sawtooth", serang: 0.014, lepas: Math.min(0.2, l * 0.5) }); k.campur(x.saring("lp", 2300, 0.8)); for (let i = 0; i < 7; i++) k.desis({ f: 1300, t: 0.42 + i * 0.07, lama: 0.05, vol: 0.12 + i * 0.03, q: 1 }); return k.dentum(0, 60, 0.6, 0.2).dentum(0.42, 60, 0.7, 0.25).dentum(0.92, 52, 0.9, 0.4); },
  "nyaris": (v, r) => new Kanvas(0.4, r).desis({ f: 500 + v * 80, ke: 2100, lama: 0.16, vol: 0.9, q: 0.9, serang: 0.05, lepas: 0.02 }).desis({ f: 2100, ke: 420, t: 0.15, lama: 0.24, vol: 0.8, q: 0.9, serang: 0.01, luruh: 4 }),
  "arah.salah": (_v, r) => new Kanvas(0.62, r).nada({ f: 220, lama: 0.22, vol: 0.5, tipe: "square", serang: 0.006, lepas: 0.04 }).nada({ f: 164.8, t: 0.27, lama: 0.32, vol: 0.5, tipe: "square", serang: 0.006, lepas: 0.08 }).saring("lp", 1200),
};

/** Ocehan pengganti selama suara aslinya belum selesai diunduh: gumaman dengan nada khas tiap pembicara. */
export const oceh = (dasar: number, jeda: number, F: readonly (readonly [number, number])[], getar = 0.02): Resep => (v, r) => { const n = 4 + (v % 3); const k = new Kanvas(n * jeda + 0.12, r); for (let i = 0; i < n; i++) vokal(k, r, i * jeda, jeda * 0.85, dasar * (0.9 + r() * 0.3), dasar * (0.85 + r() * 0.3), F[Math.floor(r() * F.length)]!, 0.8, { getar }); return k; };
export const VOKAL = { A, O, E, U };
