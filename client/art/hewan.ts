import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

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
    // Perutnya papan huruf. Hurufnya dari garis, karena SVG yang dijadikan gambar tidak bisa memakai font halaman.
    const ubin = (x: number, d: number, huruf: string) => `<g transform="translate(${x} 176) rotate(${d})">${kotak(-14, -14, 28, 31, 7, "#C98B4F")}${kotak(-14, -17, 28, 28, 7, C.susu)}${lin(huruf, 4.500)}</g>`;
    const [K, A, T] = ["M-5 -11V5M6 -11L-4 -2L7 5", "M-7 5L0 -11L7 5M-4 0H4", "M-7 -10H7M0 -10V5"] as const;
    const drum = kotak(50, 146, 140, 56, 18, "#8A5A2E") + kotak(58, 153, 124, 42, 12, "#3C7657") + ubin(74, -4, K) + ubin(105, 3, A) + ubin(136, -2, T) + ubin(166, 4, A);
    const mulut = tidur ? lin("M104 112q16 9 32 0", 5) + lin("M136 113q4 12 -3 17", 4, "#7CC4E0")
      : senang ? bentuk("M84 98q36 9 72 0q-2 32 -36 32t-36 -32z", "#7A2B2B") + `<path d="M100 122q20 -14 40 0q-8 8 -20 8t-20 -8z" fill="${C.permen}"/>`
        : lin("M88 106q32 20 64 0", 5);
    const tangan = senang
      ? lin("M42 156Q14 144 18 108", 26) + lin("M198 156Q226 144 222 108", 26) + lin("M42 156Q14 144 18 108", 18, tua) + lin("M198 156Q226 144 222 108", 18, tua)
      : bentuk("M36 146q-10 30 14 40q14 2 14 -10q-10 -10 -6 -28z", tua) + bentuk("M204 146q10 30 -14 40q-14 2 -14 -10q10 -10 6 -28z", tua);
    return { w: 240, h: 240, isi: bayangan(120, 222, 104, 14) + kaki + badan + mata(76) + mata(164) +
      `<path d="M72 92q48 -22 96 0v14h-96z" fill="${hijau}"/>` + pipi(48, 112) + pipi(192, 112) + drum + mulut + tangan };
  },
};

const kudanil: Hewan = {
  pupil: [{ x: 100, y: 60, r: 8 }, { x: 160, y: 60, r: 8 }],
  gambar(mood) {
    const pink = C.permen;
    const tua = "#E98BA0";
    const tidur = mood === "tidur";
    const senang = mood === "senang";
    const mata = (x: number) => oval(x, 58, 21, 21, pink) + (tidur ? lin(`M${x - 11} 60q11 9 22 0`, 5) : senang ? lin(`M${x - 11} 64q11 -17 22 0`, 5) : oval(x, 60, 14, 14, C.susu));
    const kuping = (x: number, sisi: number) => bentuk(`M${x} 50q${-6 * sisi} -34 ${16 * sisi} -32q${18 * sisi} 6 ${10 * sisi} 34z`, tua);
    const badan = bentuk("M130 92c78 0 116 44 116 98c0 38 -30 52 -116 52s-116 -14 -116 -52c0 -54 38 -98 116 -98z", pink);
    const kepala = bentuk("M54 104C54 44 84 32 130 32S206 44 206 104z", pink);
    const moncong = bentuk("M66 88H194Q236 90 236 126Q234 158 196 156Q130 146 64 156Q26 158 24 126Q24 90 66 88z", pink) +
      oval(98, 108, 7, 9, "#B8546B", false) + oval(162, 108, 7, 9, "#B8546B", false) + oval(48, 130, 13, 9, tua, false) + oval(212, 130, 13, 9, tua, false);
    let mulut: string;
    if (tidur) {
      // Mulut tertutup, lidahnya keluar sedikit.
      mulut = bentuk("M58 128H202L198 166Q130 198 62 166z", tua) + bentuk("M146 146H176V170Q174 190 161 190T146 170z", "#D9485F") + lin("M161 160v14", 3, "#A92D45") +
        bentuk("M44 238q-6 -30 20 -30t24 30z", tua) + bentuk("M172 238q-4 -30 22 -30t22 30z", tua);
    } else {
      const lubang = bentuk("M50 140H210Q222 190 212 230H48Q38 190 50 140z", "#5C1F2E");
      const lipatan = (x0: number, x1: number) => {
        const n = Math.max(2, Math.round((x1 - x0) / 20));
        const l = (x1 - x0) / n;
        const bawah = Array.from({ length: n }, () => `q${-l / 2} 12 ${-l} 0`).join("");
        return bentuk(`M${x0} 146H${x1}V204${bawah}z`, "#D9485F") + Array.from({ length: n - 1 }, (_, i) => lin(`M${x0 + l * (i + 1)} 156V198`, 3, "#A92D45")).join("");
      };
      const bangku = lin("M112 218l-6 14M148 218l6 14", 5, C.kunyit) + oval(130, 212, 26, 9, C.kunyit);
      const tirai = senang
        ? bangku + `<circle cx="130" cy="176" r="15" fill="${C.susu}" ${garis}/>` + oval(130, 176, 7, 7, C.karpet) +
          [0, 60, 120, 180, 240, 300].map((d) => { const r = (d * Math.PI) / 180; return lin(`M${130 + Math.cos(r) * 22} ${176 + Math.sin(r) * 22}L${130 + Math.cos(r) * 30} ${176 + Math.sin(r) * 30}`, 4, C.kunyit); }).join("") +
          lipatan(58, 88) + lipatan(172, 202)
        : lipatan(76, 184);
      const gigi = (x: number, y: number) => kotak(x, y, 20, 20, 6, C.susu);
      mulut = lubang + tirai + bentuk("M34 222Q36 206 58 212H202Q224 206 226 222Q228 244 196 244H64Q32 244 34 222z", tua) + gigi(56, 200) + gigi(184, 200);
      mulut += kotak(62, 140, 18, 18, 6, C.susu) + kotak(180, 140, 18, 18, 6, C.susu);
    }
    return { w: 260, h: 260, isi: bayangan(130, 240, 118, 14) + badan + mulut + kuping(66, 1) + kuping(194, -1) + kepala + mata(100) + mata(160) + moncong };
  },
};

const kura: Hewan = {
  pupil: [{ x: 113, y: 197, r: 7 }, { x: 147, y: 197, r: 7 }],
  gambar(mood) {
    const kulit = "#B9CF6E";
    const tidur = mood === "tidur";
    const senang = mood === "senang";
    const kaki = oval(46, 216, 30, 17, kulit) + oval(214, 216, 30, 17, kulit) + bentuk("M232 190q22 -2 24 -16q-12 -6 -30 2z", kulit);
    const batok = bentuk("M20 192C16 84 66 30 130 30S244 84 240 192Q130 226 20 192z", "#D98F2B") +
      `<g opacity=".5">${lin("M34 132l30 10l-8 40M226 132l-30 10l8 40M64 74l14 12M196 74l-14 12M130 32v16", 5, "#8A5512")}</g>` +
      bentuk("M16 184Q130 220 244 184L246 200Q130 238 14 200z", C.kunyit);
    // Layar di tempurung.
    const layar = kotak(66, 42, 128, 82, 16, C.krem) + kotak(76, 52, 108, 62, 10, tidur ? "#10242E" : "#7CC4E0") + (tidur
      ? lin("M92 84q8 -12 16 0t16 0t16 0t16 0", 4, C.abu)
      : senang
        ? Array.from({ length: 24 }, (_, i) => ((i + Math.floor(i / 6)) % 2 ? "" : `<rect x="${82 + (i % 6) * 16}" y="${55 + Math.floor(i / 6) * 14}" width="16" height="14" fill="${C.tinta}"/>`)).join("") + kotak(76, 52, 108, 62, 10, "none")
        : `<path d="M78 88H182V104Q182 112 174 112H86Q78 112 78 104z" fill="${C.mint}"/><path d="M122 87H138L166 112H94z" fill="${C.abu}"/>` + lin("M130 92v4M130 102v6", 4, C.susu) + oval(160, 68, 8, 8, C.kunyit, false) + kotak(76, 52, 108, 62, 10, "none"));
    const mata = (x: number) => (tidur ? lin(`M${x - 9} 197q9 8 18 0`, 4.500) : senang ? lin(`M${x - 9} 201q9 -14 18 0`, 5) : oval(x, 196, 12, 13, C.susu));
    const kepala = oval(130, 196, 47, 36, kulit) + pipi(95, 211, 9) + pipi(165, 211, 9) + mata(113) + mata(147) +
      (senang ? bentuk("M116 210q14 5 28 0q-1 15 -14 15t-14 -15z", "#7A2B2B") : tidur ? oval(130, 216, 5, 4, "#7A2B2B", false) : lin("M120 215q10 8 20 0", 4.500));
    const helm = bentuk("M80 190C78 142 104 131 130 131S182 142 180 190Q130 166 80 190z", C.tomat) + `<path d="M121 133q9 -1 18 0l2 41q-11 -2 -22 0z" fill="${C.susu}"/>` +
      lin("M80 190Q130 166 180 190", 5) + oval(83, 189, 7, 7, C.kunyit) + oval(177, 189, 7, 7, C.kunyit);
    return { w: 260, h: 250, isi: bayangan(130, 226, 122, 14) + kaki + batok + layar + kepala + helm };
  },
};

/** Mesin yang belum buka: tertutup kain, cuma kelihatan sedikit bagian hewannya. */
export type Kain = "gurita" | "gajah" | "penguin";
export function kain(jenis: Kain): Gambar {
  const isi: Record<Kain, () => string> = {
    gurita: () => {
      const ungu = "#C97B9A";
      const lengan = bentuk("M34 176Q2 176 6 200Q12 218 34 208Q26 204 28 198Q50 204 62 184z", ungu) + bentuk("M176 180Q214 170 214 196Q212 216 190 210Q198 204 194 198Q172 206 158 190z", ungu) +
        [[20, 190], [32, 188], [200, 190], [188, 188]].map(([x, y]) => oval(x!, y!, 3.500, 3.500, "#F3C6D6", false)).join("");
      return lengan + bentuk("M26 192C22 92 56 34 110 34S198 92 194 192q-14 12 -28 0q-14 12 -28 0q-14 12 -28 0q-14 12 -28 0q-14 12 -28 0q-14 12 -28 0z", C.kunyit) +
        [[80, 84], [130, 66], [152, 118], [100, 132], [60, 150], [140, 166]].map(([x, y]) => oval(x!, y!, 9, 9, C.krem, false)).join("");
    },
    gajah: () => {
      const abu = "#9FB4C0";
      return bentuk("M182 176Q222 168 214 118Q212 104 202 108Q196 112 200 122Q204 148 178 152z", abu) + lin("M206 136l9 -1M200 152l8 4", 3) +
        bentuk("M48 206q-4 -24 20 -24t22 24z", abu) + bentuk("M130 206q-2 -24 22 -24t20 24z", abu) + lin("M58 203v-6M68 203v-6M142 203v-6M152 203v-6", 3) +
        bentuk("M18 188C14 110 26 60 60 52Q82 30 112 32Q148 32 162 54Q196 66 192 188q-14 12 -29 0q-14 12 -29 0q-14 12 -29 0q-14 12 -29 0q-14 12 -29 0q-14 12 -29 0z", C.mint) +
        `<g opacity=".8">${lin("M62 60Q46 110 48 176M104 40Q98 110 104 180M150 56Q162 110 160 176", 9, "#5FA98A")}</g>`;
    },
    penguin: () => bentuk("M66 206q-14 -20 12 -22t22 22z", "#F08A3C") + bentuk("M120 206q-6 -20 20 -22t14 22z", "#F08A3C") + bentuk("M174 130Q210 150 204 180Q190 184 172 166z", C.tinta) +
      bentuk("M34 190C30 96 58 26 110 26S190 96 186 190q-13 12 -25 0q-13 12 -25 0q-13 12 -26 0q-13 12 -25 0q-13 12 -25 0q-13 12 -26 0z", "#E8674F") +
      `<g stroke-dasharray="7 6">${kotak(114, 96, 38, 38, 6, C.krem)}</g>` + `<g opacity=".7">${lin("M70 74Q58 120 60 176M92 150Q90 170 92 182", 4, "#A92D1A")}</g>`,
  };
  return { w: 220, h: 220, isi: bayangan(110, 204, 96, 13) + isi[jenis]() };
}

export const HEWAN = { katak, kudanil, kura };
export const pupilSvg = (r: number): Gambar => ({ w: r * 2, h: r * 2, isi: oval(r, r, r, r, C.tinta, false) + oval(r * 0.68, r * 0.62, r * 0.32, r * 0.32, C.susu, false) });
/** Gambar utuh dengan pupil, untuk dipakai di HTML. */
export function hewanUtuh(h: Hewan, mood: Mood): Gambar {
  const g = h.gambar(mood);
  const mata = mood === "bangun" ? h.pupil.map((p) => oval(p.x, p.y, p.r, p.r, C.tinta, false) + oval(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.32, p.r * 0.32, C.susu, false)).join("") : "";
  return { ...g, isi: g.isi + mata };
}
