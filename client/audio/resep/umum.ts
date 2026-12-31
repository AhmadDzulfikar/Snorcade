import type { NamaSuara } from "../mix";
import { type Acak, Kanvas, type Nada, type Resep } from "../olah";

/** Suara lobby, waiting room, dan UI. Nadanya masih sama dengan versi lama, sekarang lewat mixer. */
type N = Omit<Nada, "lama"> & { lama: number };
const susun = (lama: number, ...n: N[]): Resep => (_v, r) => { const k = new Kanvas(lama, r); for (const x of n) k.nada({ serang: 0.012, tipe: "triangle", ...x }); return k; };
const urut = (f: number[], jeda: number, o: Omit<N, "f">): Resep => susun(jeda * f.length + o.lama, ...f.map((x, i) => ({ ...o, f: x, t: i * jeda })));

/** Lagu lobby: petikan pelan, bas empuk, dan lonceng kecil. Dua putaran yang sedikit berbeda supaya tidak cepat bosan. */
function musikLobby(r: Acak) {
  const AKOR = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 392]];
  const POLA = [0, 2, 1, 3, 2, 1, 3, 2];
  const J = 0.23;
  const k = new Kanvas(128 * J, r, true);
  for (let n = 0; n < 128; n++) {
    const a = AKOR[Math.floor(n / 16) % 4]!;
    const i = n % 16;
    if (i === 0 || i === 10) k.nada({ f: a[0]! / 2, t: n * J, lama: 0.95, vol: 0.42, serang: 0.02, luruh: 3 });
    if (i % 2 === 0 || i === 7 || i === 13) k.dawai(n * J, a[POLA[i % 8]!]! * (i > 11 ? 2 : 1), 0.26, 0.7, 0.5);
    if (i % 4 === 2) k.desis({ f: 4600, t: n * J, lama: 0.04, vol: 0.03, q: 0.9, serang: 0.01 });
  }
  // Putaran kedua ditambah melodi lonceng yang jarang-jarang.
  for (const [n, f] of [[64, 784], [68, 659], [72, 587], [80, 659], [84, 523], [88, 494], [96, 523], [100, 587], [104, 659], [112, 587], [118, 494], [122, 392]] as const) k.lonceng(n * J, f, 0.13, 1.1);
  return k;
}
/** Dengkuran: tarikan dan buangan napas dengan getar tenggorokan. */
const dengkur = (r: Acak, f: number, getar: number, laju: number, siul: number) => new Kanvas(1.75, r).nada({ f, ke: f * 1.35, lama: 0.85, vol: 0.5, tipe: "sawtooth", serang: 0.009, lepas: 0.25, getar, getarLaju: laju }).desis({ f: f * 5, ke: f * 7, lama: 0.85, vol: 0.3, q: 1.2, serang: 0.05, lepas: 0.3 }).nada({ f: siul, ke: siul * 0.62, t: 1, lama: 0.68, vol: 0.2, serang: 0.05, lepas: 0.3, getar: 0.02, getarLaju: 7 }).saring("lp", 1500);

export const RESEP_UMUM: Partial<Record<NamaSuara, Resep>> = {
  // Satu bunyi tekan: ketukan kayu kecil yang empuk. Satu bunyi kembali: ketukan yang sama, turun.
  "ui.tekan": (v, r) => new Kanvas(0.13, r).bilah(0, 520 + v * 26, 0.5, 0.11, 0.35).nada({ f: 300 + v * 14, ke: 420 + v * 18, lama: 0.05, vol: 0.35, tipe: "triangle", serang: 0.002 }),
  "ui.kembali": (v, r) => new Kanvas(0.17, r).bilah(0, 470 + v * 20, 0.42, 0.09, 0.3).bilah(0.055, 350 + v * 16, 0.45, 0.11, 0.3),
  "ui.simpan": (_v, r) => new Kanvas(0.6, r).bilah(0, 784, 0.4, 0.25, 0.3).lonceng(0.09, 1174.7, 0.36, 0.5),
  // Garasi: pintu gulung, badan kart diganti, semprotan cat, contoh jurus, dan kain ditarik.
  "garasi.pintu": (_v, r) => { const k = new Kanvas(1, r); for (let i = 0; i < 13; i++) k.desis({ f: 950 + (i % 3) * 180, t: i * 0.058, lama: 0.035, vol: 0.5, q: 1.4, serang: 0.002 }).nada({ f: 190 + i * 7, ke: 150, t: i * 0.058, lama: 0.04, vol: 0.3, tipe: "triangle" }); return k.dentum(0.78, 78, 0.8, 0.18); },
  "garasi.kart": (v, r) => new Kanvas(0.42, r).dentum(0, 92 + v * 8, 0.7, 0.12).nada({ f: 640 + v * 60, ke: 600, t: 0.09, lama: 0.09, vol: 0.4, serang: 0.001 }).desis({ f: 2600, t: 0.09, lama: 0.02, vol: 0.5 }).nada({ f: 880 + v * 70, t: 0.17, lama: 0.2, vol: 0.3, serang: 0.001 }).desis({ f: 3000, t: 0.17, lama: 0.02, vol: 0.4 }),
  "garasi.warna": (v, r) => new Kanvas(0.36, r).desis({ f: 4200 + v * 400, ke: 3400, lama: 0.33, vol: 0.7, q: 0.7, mode: "hp", serang: 0.006, lepas: 0.12 }).desis({ f: 1600, lama: 0.02, vol: 0.5, serang: 0.001 }),
  "garasi.jurus": (v, r) => { const k = new Kanvas(0.55, r); [[659, 880], [523, 784], [587, 1174], [784, 1318]][v % 4]!.forEach((f, i) => k.lonceng(i * 0.08, f, 0.34, 0.42)); return k; },
  "garasi.kain": (_v, r) => new Kanvas(0.75, r).desis({ f: 700, ke: 2600, lama: 0.5, vol: 0.8, q: 0.8, serang: 0.008, lepas: 0.2 }).lonceng(0.42, 1046.5, 0.2, 0.3).lonceng(0.48, 1318.5, 0.2, 0.26),
  // Karpet tebal: hentakan pelan dan gesekan halus.
  "lobby.langkah": (v, r) => new Kanvas(0.11, r).nada({ f: 128 + v * 9, ke: 74, lama: 0.07, vol: 0.7, tipe: "triangle", serang: 0.002 }).desis({ f: 620 + v * 70, ke: 340, lama: 0.09, vol: 0.4, mode: "lp", serang: 0.004 }),
  "lobby.boing": (v, r) => new Kanvas(0.44, r).nada({ f: 176 + v * 12, ke: 540 + v * 30, lama: 0.16, vol: 0.6, tipe: "triangle", serang: 0.004, lepas: 0.02 }).nada({ f: 530 + v * 30, ke: 250, t: 0.15, lama: 0.28, vol: 0.42, tipe: "triangle", serang: 0.006, getar: 0.09, getarLaju: 19 }).dentum(0, 88, 0.35, 0.1),
  // Sofa: "puff" udara keluar dari bantalan, lalu per yang memantul kecil.
  "lobby.duduk": (v, r) => new Kanvas(0.42, r).desis({ f: 900 + v * 60, ke: 260, lama: 0.3, vol: 0.9, mode: "lp", serang: 0.006, luruh: 4 }).nada({ f: 150 + v * 10, ke: 84, lama: 0.14, vol: 0.5, tipe: "triangle", serang: 0.004 }).nada({ f: 300 + v * 20, ke: 260, t: 0.15, lama: 0.22, vol: 0.12, getar: 0.08, getarLaju: 22 }),
  "lobby.minum": (_v, r) => { const k = new Kanvas(0.78, r); for (const [i, f] of [230, 270, 320].entries()) k.nada({ f, ke: f * 1.7, t: i * 0.17, lama: 0.09, vol: 0.6, serang: 0.006, lepas: 0.03 }).desis({ f: 700, t: i * 0.17 + 0.05, lama: 0.06, vol: 0.16, q: 1.5 }); return k.desis({ f: 1100, ke: 600, t: 0.52, lama: 0.24, vol: 0.24, q: 1.2, serang: 0.04, lepas: 0.12 }); },
  "lobby.gandeng": (_v, r) => new Kanvas(0.75, r).bilah(0, 523.3, 0.36, 0.3, 0.2).bilah(0.12, 784, 0.36, 0.4, 0.2).lonceng(0.24, 1046.5, 0.18, 0.5),
  "lobby.lepas": (_v, r) => new Kanvas(0.42, r).bilah(0, 523.3, 0.34, 0.2, 0.2).bilah(0.1, 392, 0.36, 0.3, 0.2),
  // Koin masuk, berputar makin cepat di dalam, lalu "ting" jatuh ke laci.
  "tunggu.koin": (_v, r) => { const k = new Kanvas(1.25, r).nada({ f: 1500, ke: 900, lama: 0.06, vol: 0.5, serang: 0.001 }).desis({ f: 3200, lama: 0.02, vol: 0.5, serang: 0.001 }); let t = 0.1; for (let i = 0; i < 11; i++) { k.nada({ f: 1850 + (i % 2) * 260 + i * 22, t, lama: 0.05, vol: 0.2 - i * 0.008, serang: 0.001 }); t += 0.085 - i * 0.0058; } return k.lonceng(0.72, 988, 0.36, 0.3).lonceng(0.8, 1318.5, 0.42, 0.44); },
  "tunggu.nyala": (_v, r) => { const k = new Kanvas(1.15, r).desis({ f: 300, ke: 1500, lama: 0.4, vol: 0.3, q: 0.8, serang: 0.006, lepas: 0.2 }); for (const [i, f] of [523.3, 659.3, 784, 1046.5].entries()) k.bilah(i * 0.1, f, 0.34, 0.4, 0.3).nada({ f, t: i * 0.1, lama: 0.5, vol: 0.14, tipe: "triangle", serang: 0.006, lepas: 0.25 }); return k.lonceng(0.42, 1568, 0.24, 0.65); },
  "barang.terima": urut([659, 784, 988], 0.07, { lama: 0.24 }),
  "barang.buket": urut([523, 659, 784, 1047, 1319], 0.08, { lama: 0.3 }),
  // Dua tepukan di kain, lalu kilau kecil.
  "barang.simpan": (_v, r) => new Kanvas(0.7, r).desis({ f: 420, lama: 0.09, vol: 0.9, q: 0.7, mode: "lp" }).desis({ f: 460, t: 0.17, lama: 0.09, vol: 0.9, q: 0.7, mode: "lp" }).lonceng(0.34, 1568, 0.3, 0.3),
  // Guri: dua suku kata bergelembung.
  "kubah.guri": (_v, r) => { const k = new Kanvas(0.42, r); [0, 0.17].forEach((t, i) => k.nada({ f: 240 + i * 60, ke: 420 + i * 90, t, lama: 0.15, tipe: "triangle", vol: 0.5, serang: 0.012, getar: 0.09, getarLaju: 26 })); return k; },
  "kubah.sst": (_v, r) => new Kanvas(0.55, r).desis({ f: 4200, lama: 0.5, vol: 0.8, q: 0.8, serang: 0.009, lepas: 0.25 }),
  // Roda besi berputar, lalu pintunya melepas angin.
  "kubah.palka": (_v, r) => { const k = new Kanvas(1.1, r); for (let i = 0; i < 5; i++) k.bilah(i * 0.11, 190 + (i % 2) * 40, 0.3, 0.12, 0.5); return k.dentum(0.58, 66, 0.9, 0.3).desis({ f: 900, ke: 2600, t: 0.6, lama: 0.45, vol: 0.5, q: 0.8, serang: 0.05, lepas: 0.3 }); },
  // Terompet kecil dari belalai: naik, lalu bergetar.
  "hewan.gajah": (_v, r) => new Kanvas(0.62, r).nada({ f: 240, ke: 410, lama: 0.2, tipe: "sawtooth", vol: 0.4, serang: 0.008 }).nada({ f: 410, ke: 350, t: 0.19, lama: 0.4, tipe: "sawtooth", vol: 0.4, serang: 0.02, lepas: 0.16, getar: 0.03, getarLaju: 17 }),
  // Gumaman lebah: dengung pendek yang naik turun, seperti berbicara sendiri.
  "hewan.lebah": (v, r) => { const k = new Kanvas(0.62, r); [0, 0.2, 0.36].forEach((t, i) => k.nada({ f: 176 + v * 14 + i * 12, ke: 200 + v * 10 - i * 18, t, lama: 0.17 + (i === 2 ? 0.07 : 0), tipe: "sawtooth", vol: 0.35, serang: 0.012 })); return k; },
  "hewan.katak": (_v, r) => { const k = new Kanvas(0.52, r); for (const [t, l, f, g] of [[0, 0.16, 140, 118], [0.2, 0.28, 175, 290]] as const) k.nada({ f, ke: g, t, lama: l, vol: 0.55, tipe: "sawtooth", serang: 0.008, lepas: 0.05, getar: 0.16, getarLaju: 36 }); return k.saring("bp", 820, 0.9); },
  "hewan.kudanil": (_v, r) => new Kanvas(0.95, r).nada({ f: 96, ke: 62, lama: 0.48, vol: 0.6, tipe: "sawtooth", serang: 0.008, lepas: 0.12, getar: 0.07, getarLaju: 21 }).nada({ f: 70, ke: 128, t: 0.5, lama: 0.4, vol: 0.55, tipe: "sawtooth", serang: 0.02, lepas: 0.14, getar: 0.05, getarLaju: 17 }).saring("lp", 1100, 0.9),
  // Kura-kura menghidupkan mesinnya, lalu dua klakson kecil.
  "hewan.kura": (_v, r) => { const k = new Kanvas(0.95, r); for (let i = 0, t = 0; t < 0.46; i++) { k.dentum(t, 66 + i * 3, 0.5, 0.05); t += Math.max(0.022, 0.06 - i * 0.004); } for (const t of [0.52, 0.68]) for (const f of [587, 740]) k.nada({ f, t, lama: 0.12, vol: 0.24, tipe: "square", serang: 0.004, lepas: 0.03 }); return k.saring("lp", 2400); },
  // Balapan, photobooth, Adu Kata, dan Puzzle: empat dengkuran yang berbeda.
  "hewan.dengkur": (v, r) => (v === 1 ? dengkur(r, 58, 0.16, 18, 240) : v === 2 ? dengkur(r, 118, 0.22, 34, 420) : v === 3 ? dengkur(r, 92, 0.07, 13, 610) : dengkur(r, 76, 0.1, 25, 320)),
  "musik.lobby": (_v, r) => musikLobby(r),
  "emote.1": (_v, r) => new Kanvas(0.42, r).nada({ f: 587, ke: 880, tau: 0.03, lama: 0.14, vol: 0.45, tipe: "triangle", serang: 0.005, lepas: 0.04 }).nada({ f: 880, ke: 988, tau: 0.03, t: 0.15, lama: 0.24, vol: 0.45, tipe: "triangle", serang: 0.006, lepas: 0.1 }),
  "emote.2": (_v, r) => { const k = new Kanvas(0.95, r); for (const [i, f] of [523.3, 659.3, 880].entries()) k.lonceng(i * 0.11, f, 0.3, 0.7).nada({ f, t: i * 0.11, lama: 0.45, vol: 0.16, serang: 0.02, lepas: 0.2, getar: 0.008 }); return k; },
  // "Ha ha ha": lima hentakan bernada orang.
  "emote.3": (_v, r) => { const k = new Kanvas(0.72, r); for (let i = 0; i < 5; i++) k.nada({ f: 330 - i * 14, ke: 262 - i * 12, t: i * 0.13, lama: 0.09, vol: 0.5, tipe: "sawtooth", serang: 0.006, lepas: 0.03 }).desis({ f: 1200, t: i * 0.13, lama: 0.08, vol: 0.18, q: 1, serang: 0.004 }); return k.saring("bp", 900, 0.7); },
  "emote.4": (_v, r) => new Kanvas(0.42, r).nada({ f: 270, ke: 150, lama: 0.34, vol: 0.55, tipe: "sawtooth", serang: 0.008, lepas: 0.08 }).desis({ f: 900, ke: 380, lama: 0.36, vol: 0.5, q: 0.9, serang: 0.006, lepas: 0.14 }).saring("lp", 1500),
  "emote.5": (_v, r) => new Kanvas(0.42, r).bilah(0, 440, 0.42, 0.2, 0.3).bilah(0.13, 587.3, 0.42, 0.28, 0.3),
  "emote.6": (_v, r) => new Kanvas(0.5, r).bilah(0, 440, 0.38, 0.2, 0.3).bilah(0.09, 554.4, 0.38, 0.2, 0.3).bilah(0.18, 659.3, 0.42, 0.3, 0.3),
};
