import type { NamaSuara } from "../mix";
import { Kanvas, type Resep } from "../olah";

/** Suara Kubah Laut, semuanya dari rumus. Dimuat hanya saat pintunya dibuka. Musik kuartetnya memakai sampel, lihat client/kubah/orkestra.ts. */
export const RESEP_KUBAH: Partial<Record<NamaSuara, Resep>> = {
  // Laut dalam: gemuruh rendah yang bernapas pelan, dengan gelembung sesekali.
  "kubah.laut": (_v, r) => {
    const k = new Kanvas(12, r, true);
    for (let i = 0; i < 6; i++) k.desis({ f: 130 + (i % 3) * 40, t: i * 2, lama: 4, vol: 0.9, q: 0.7, mode: "lp", serang: 1.6, lepas: 2.2 });
    for (let i = 0; i < 9; i++) { const t = 0.5 + r() * 10.5; const f = 300 + r() * 420; for (let j = 0; j < 3; j++) k.nada({ f: f * (1 + j * 0.13), ke: f * (1.5 + j * 0.2), t: t + j * 0.075, lama: 0.06, vol: 0.05, serang: 0.012 }); }
    return k;
  },
  "kubah.gelembung": (v, r) => { const k = new Kanvas(0.5, r); for (let i = 0; i < 5; i++) { const f = 320 + v * 70 + r() * 260; k.nada({ f, ke: f * 1.7, t: i * 0.075, lama: 0.07, vol: 0.5, serang: 0.008 }); } return k; },
  "kubah.turun": (_v, r) => { const k = new Kanvas(2.4, r).desis({ f: 900, ke: 260, lama: 2.3, vol: 0.5, q: 0.7, serang: 0.009, lepas: 0.8 }); for (let i = 0; i < 16; i++) { const f = 700 - i * 26 + r() * 120; k.nada({ f, ke: f * 1.5, t: i * 0.13, lama: 0.08, vol: 0.28, serang: 0.01 }); } return k; },
  "kubah.tudung": (_v, r) => new Kanvas(0.9, r).lonceng(0, 1318, 0.35, 0.8).lonceng(0.05, 1760, 0.25, 0.7),
  "kubah.suap": (v, r) => new Kanvas(0.34, r).bilah(0, 1900 + v * 160, 0.22, 0.05, 0.6).desis({ f: 900, t: 0.12, lama: 0.07, vol: 0.8, q: 0.8, mode: "lp" }).desis({ f: 760, t: 0.23, lama: 0.07, vol: 0.7, q: 0.8, mode: "lp" }),
  "kubah.gelas": (_v, r) => new Kanvas(0.3, r).lonceng(0, 2093, 0.4, 0.28),
  "kubah.cheers": (_v, r) => new Kanvas(1.3, r).lonceng(0, 2093, 0.4, 1.1).lonceng(0.02, 2637, 0.35, 1).lonceng(0.16, 3136, 0.2, 0.9),
  "kubah.kertas": (_v, r) => new Kanvas(0.42, r).desis({ f: 3200, lama: 0.12, vol: 0.6, q: 0.7 }).desis({ f: 2300, ke: 4200, t: 0.13, lama: 0.26, vol: 0.7, q: 0.7, serang: 0.05, lepas: 0.12 }),
  "kubah.cemplung": (_v, r) => new Kanvas(0.8, r).nada({ f: 420, ke: 130, lama: 0.16, vol: 0.7, serang: 0.004 }).desis({ f: 1300, ke: 400, t: 0.05, lama: 0.6, vol: 0.6, q: 0.6, serang: 0.02, lepas: 0.3 }).nada({ f: 260, ke: 620, t: 0.22, lama: 0.09, vol: 0.4, serang: 0.01 }),
  "kubah.harapan": (_v, r) => { const k = new Kanvas(1.6, r); [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => k.lonceng(i * 0.16, f, 0.24, 0.8)); return k; },
  "kubah.mekar": (_v, r) => { const k = new Kanvas(2.6, r); [392, 523, 659, 784, 988, 1175, 1568, 2093].forEach((f, i) => k.lonceng(i * 0.17, f, 0.24, 1.2)); return k.nada({ f: 196, lama: 2.4, vol: 0.16, serang: 0.4, lepas: 1.2 }); },
  "kubah.kamera": (_v, r) => new Kanvas(0.5, r).desis({ f: 2400, lama: 0.03, vol: 0.9, q: 0.8 }).bilah(0.03, 240, 0.5, 0.08, 0.3).desis({ f: 3600, t: 0.11, lama: 0.34, vol: 0.22, q: 1, serang: 0.02, lepas: 0.2 }),
  "kubah.langkah": (_v, r) => new Kanvas(0.4, r).lonceng(0, 1047, 0.4, 0.35),
  "kubah.terinjak": (_v, r) => new Kanvas(0.34, r).nada({ f: 300, ke: 200, lama: 0.12, tipe: "triangle", vol: 0.6, serang: 0.006 }).nada({ f: 420, ke: 620, t: 0.15, lama: 0.14, tipe: "triangle", vol: 0.4, serang: 0.02 }),
  "kubah.putar": (_v, r) => { const k = new Kanvas(1.1, r); for (let i = 0; i < 12; i++) k.lonceng(i * 0.055, 784 * 2 ** (i / 12), 0.2, 0.4); return k; },
  // Gumaman lembut dengan mulut tertutup.
  "kubah.gumam": (v, r) => new Kanvas(0.16, r).nada({ f: 196 + v * 14, ke: 186 + v * 17, lama: 0.14, tipe: "triangle", vol: 0.5, serang: 0.02, lepas: 0.06, getar: 0.012, getarLaju: 7 }).nada({ f: 392 + v * 28, lama: 0.12, vol: 0.12, serang: 0.02, lepas: 0.05 }).saring("lp", 900),
  // Nyanyian paus: rendah, panjang, dan melengkung.
  "kubah.paus": (_v, r) => new Kanvas(3.6, r).nada({ f: 190, ke: 330, lama: 1.5, vol: 0.5, serang: 0.25, lepas: 0.4, getar: 0.012, getarLaju: 4 }).nada({ f: 330, ke: 150, t: 1.4, lama: 2, vol: 0.5, serang: 0.2, lepas: 0.8, getar: 0.015, getarLaju: 5 }),
  "kubah.periskop": (_v, r) => { const k = new Kanvas(0.8, r); for (let i = 0; i < 7; i++) k.bilah(i * 0.09, 330 + (i % 2) * 60, 0.3, 0.07, 0.5); return k; },
  "kubah.buntal": (_v, r) => { const k = new Kanvas(0.5, r); [0, 0.13, 0.26].forEach((t, i) => k.nada({ f: 300 + i * 40, ke: 380 - i * 20, t, lama: 0.12, tipe: "triangle", vol: 0.5, serang: 0.012, getar: 0.06, getarLaju: 20 })); return k; },
};
