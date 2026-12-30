import type { NamaSuara } from "../mix";
import { type Acak, Kanvas, type Nada, type Resep } from "../olah";

/** Suara lobby, waiting room, dan UI. Nadanya masih sama dengan versi lama, sekarang lewat mixer. */
type N = Omit<Nada, "lama"> & { lama: number };
const susun = (lama: number, ...n: N[]): Resep => (_v, r) => { const k = new Kanvas(lama, r); for (const x of n) k.nada({ serang: 0.012, tipe: "triangle", ...x }); return k; };
const urut = (f: number[], jeda: number, o: Omit<N, "f">): Resep => susun(jeda * f.length + o.lama, ...f.map((x, i) => ({ ...o, f: x, t: i * jeda })));

function musikLobby(r: Acak) {
  const AKOR = [[262, 330, 392, 494], [220, 262, 330, 392], [175, 220, 262, 330], [196, 247, 294, 392]];
  const POLA = [0, 2, 1, 3, 2, 1, 3, 2];
  const k = new Kanvas(64 * 0.23, r, true);
  for (let n = 0; n < 64; n++) {
    const a = AKOR[Math.floor(n / 16)]!;
    const i = n % 16;
    if (i === 0 || i === 10) k.nada({ f: a[0]! / 2, t: n * 0.23, lama: 0.9, vol: 0.5, serang: 0.02 });
    if (i % 2 === 0 || i === 7 || i === 13) k.nada({ f: a[POLA[i % 8]!]! * (i > 11 ? 2 : 1), t: n * 0.23, lama: 0.6, vol: 0.2, tipe: "triangle", serang: 0.01 });
  }
  return k;
}

export const RESEP_UMUM: Partial<Record<NamaSuara, Resep>> = {
  "ui.tekan": (v, r) => new Kanvas(0.1, r).nada({ f: 380 + v * 25, ke: 760 + v * 40, lama: 0.09, tipe: "triangle", serang: 0.006 }),
  "ui.simpan": urut([988, 1319], 0.08, { lama: 0.3 }),
  "lobby.langkah": (v, r) => new Kanvas(0.07, r).nada({ f: 150 + v * 11, ke: 80, lama: 0.06, tipe: "triangle" }).desis({ f: 500 + v * 60, lama: 0.04, vol: 0.25, mode: "lp" }),
  "lobby.boing": (v, r) => new Kanvas(0.36, r).nada({ f: 180 + v * 12, ke: 520 + v * 30, lama: 0.17, tipe: "triangle", serang: 0.01, luruh: 2 }).nada({ f: 520 + v * 30, ke: 240, t: 0.15, lama: 0.2, tipe: "triangle", vol: 0.4, serang: 0.01 }),
  "lobby.duduk": (v, r) => new Kanvas(0.25, r).nada({ f: 220 + v * 14, ke: 90, lama: 0.18, tipe: "triangle", serang: 0.01 }).desis({ f: 700, ke: 250, lama: 0.24, vol: 0.4, mode: "lp", serang: 0.02 }),
  "lobby.minum": susun(0.4, ...[240, 280, 330].map((f, i) => ({ f, ke: f * 1.25, t: i * 0.13, lama: 0.1, tipe: "sine" as const }))),
  "lobby.gandeng": urut([523, 784], 0.12, { lama: 0.25 }),
  "lobby.lepas": urut([523, 392], 0.1, { lama: 0.16 }),
  "tunggu.koin": susun(0.7, { f: 1400, ke: 700, lama: 0.08, vol: 0.4 }, { f: 988, t: 0.16, lama: 0.09 }, { f: 1319, t: 0.24, lama: 0.4 }),
  "tunggu.nyala": urut([523, 659, 784, 1047], 0.11, { lama: 0.3 }),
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
  "hewan.katak": susun(0.36, { f: 150, ke: 120, lama: 0.12, tipe: "sawtooth" }, { f: 210, ke: 330, t: 0.14, lama: 0.2, tipe: "sawtooth" }),
  "hewan.kudanil": susun(0.7, { f: 92, ke: 60, lama: 0.4, tipe: "sawtooth" }, { f: 70, ke: 110, t: 0.42, lama: 0.25, tipe: "sawtooth" }),
  "hewan.kura": susun(0.72, { f: 90, ke: 260, lama: 0.45, tipe: "square", vol: 0.25 }, { f: 700, ke: 900, t: 0.45, lama: 0.09 }, { f: 700, ke: 900, t: 0.57, lama: 0.12 }),
  "hewan.dengkur": susun(1.65, { f: 72, ke: 95, lama: 0.9, tipe: "sawtooth", serang: 0.2, luruh: 3 }, { f: 320, ke: 210, t: 1, lama: 0.6, tipe: "sine", vol: 0.25, serang: 0.05 }),
  "musik.lobby": (_v, r) => musikLobby(r),
  "emote.1": urut([660, 880], 0.09, { lama: 0.14 }),
  "emote.2": urut([523, 659, 880], 0.1, { lama: 0.22, tipe: "sine" }),
  "emote.3": urut([500, 560, 500, 560, 500], 0.09, { lama: 0.08 }),
  "emote.4": susun(0.36, { f: 300, ke: 130, lama: 0.35, tipe: "sawtooth" }),
  "emote.5": urut([440, 587], 0.13, { lama: 0.15 }),
  "emote.6": urut([440, 554, 659], 0.09, { lama: 0.15 }),
};
