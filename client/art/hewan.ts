import { bayangan, bentuk, C, type Gambar, lin, oval } from "./svg";

export type Mood = "tidur" | "bangun" | "senang";
export interface Hewan {
  gambar: (mood: Mood) => Gambar;
  /** Posisi pupil saat bangun. Digambar terpisah supaya bisa melirik. */
  pupil: { x: number; y: number; r: number }[];
}

const pipi = (x: number, y: number, r = 13) => oval(x, y, r, r * 0.72, C.permen, false);

const katak: Hewan = {
  pupil: [{ x: 76, y: 62, r: 10 }, { x: 164, y: 62, r: 10 }],
  gambar(mood) {
    const hijau = C.mint;
    const tua = "#68B795";
    const tidur = mood === "tidur";
    const senang = mood === "senang";
    const mata = (x: number) => {
      const bola = oval(x, 62, 31, 31, hijau);
      if (tidur) return bola + lin(`M${x - 17} 64q17 14 34 0`, 5);
      if (senang) return bola + lin(`M${x - 16} 70q16 -24 32 0`, 6);
      return bola + oval(x, 62, 21, 21, C.susu);
    };
    const kaki = bentuk("M54 188q-46 4 -42 26q2 12 26 10l44 0q14 -20 -28 -36z", tua) +
      bentuk("M186 188q46 4 42 26q-2 12 -26 10l-44 0q-14 -20 28 -36z", tua);
    const badan = bentuk("M120 58c62 0 102 36 102 92c0 50 -42 74 -102 74s-102 -24 -102 -74c0 -56 40 -92 102 -92z", hijau);
    // Perutnya drum: selaput krem, bingkai kunyit, dan tali zigzag.
    const drum = oval(120, 174, 62, 44, C.kunyit) + oval(120, 170, 50, 34, C.krem) +
      lin("M66 190l12 14l14 -8l14 16l14 -10l14 10l14 -16l14 8l12 -14", 4) +
      lin("M96 156q24 -12 48 0", 4, "#E8D6AE");
    const mulut = tidur ? lin("M104 112q16 9 32 0", 5) + lin("M136 113q4 12 -3 17", 4, "#7CC4E0")
      : senang ? bentuk("M84 98q36 9 72 0q-2 32 -36 32t-36 -32z", "#7A2B2B") + `<path d="M100 122q20 -14 40 0q-8 8 -20 8t-20 -8z" fill="${C.permen}"/>`
        : lin("M88 106q32 20 64 0", 5);
    const tangan = senang
      ? bentuk("M32 150q-26 -26 -18 -48q12 -10 20 4q2 20 20 30z", tua) + bentuk("M208 150q26 -26 18 -48q-12 -10 -20 4q-2 20 -20 30z", tua) +
        lin("M20 106l26 -34", 9) + lin("M220 106l-26 -34", 9) + lin("M20 106l26 -34", 4, C.kunyit) + lin("M220 106l-26 -34", 4, C.kunyit) +
        oval(48, 70, 8, 8, C.tomat) + oval(192, 70, 8, 8, C.tomat)
      : bentuk("M36 146q-10 30 14 40q14 2 14 -10q-10 -10 -6 -28z", tua) + bentuk("M204 146q10 30 -14 40q-14 2 -14 -10q10 -10 6 -28z", tua);
    return { w: 240, h: 240, isi: bayangan(120, 222, 104, 14) + kaki + badan + mata(76) + mata(164) +
      `<path d="M72 92q48 -22 96 0v14h-96z" fill="${hijau}"/>` + pipi(48, 112) + pipi(192, 112) + drum + mulut + tangan };
  },
};

export const HEWAN = { katak };
export const pupilSvg = (r: number): Gambar => ({ w: r * 2, h: r * 2, isi: oval(r, r, r, r, C.tinta, false) + oval(r * 0.68, r * 0.62, r * 0.32, r * 0.32, C.susu, false) });
/** Gambar utuh dengan pupil, untuk dipakai di HTML. */
export function hewanUtuh(h: Hewan, mood: Mood): Gambar {
  const g = h.gambar(mood);
  const mata = mood === "bangun" ? h.pupil.map((p) => oval(p.x, p.y, p.r, p.r, C.tinta, false) + oval(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.32, p.r * 0.32, C.susu, false)).join("") : "";
  return { ...g, isi: g.isi + mata };
}
