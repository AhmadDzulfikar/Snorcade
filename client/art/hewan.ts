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

/** Badannya polos. Perutnya kotak puzzle yang terbuka, dan syalnya dari kain penutupnya yang dulu. */
const GAJAH = { badan: "#C97B9A", tua: "#A85E7E", muda: "#E3A5BD" };
const kepingGajah = (x: number, y: number, d: number, sk: number) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${sk})">${bentuk("M-17 -17H-6C-11 -28 11 -28 6 -17H17V-6C28 -11 28 11 17 6V17H6C11 6 -11 6 -6 17H-17z", C.kunyit)}${lin("M-11 -11h5M-11 -11v5", 3, "#FFE3A1")}</g>`;
const gajah: Hewan = {
  pupil: [{ x: 102, y: 88, r: 8 }, { x: 158, y: 88, r: 8 }],
  gambar(mood) {
    const { badan: b, tua, muda } = GAJAH;
    const tidur = mood === "tidur";
    const senang = mood === "senang";
    const kaki = bentuk("M50 240V206H104V240Q77 250 50 240z", tua) + bentuk("M156 240V206H210V240Q183 250 156 240z", tua) + [62, 77, 92, 168, 183, 198].map((x) => lin(`M${x - 4} 239q4 -7 8 0`, 3, muda)).join("");
    const badan = bentuk("M130 104C196 104 226 146 224 192C222 226 188 236 130 236S38 226 36 192C34 146 64 104 130 104z", b);
    // Kotak puzzle: gambarnya hampir jadi, tinggal satu lubang.
    const kotakPerut = kotak(62, 150, 136, 80, 12, "#8A5A2E") + kotak(70, 157, 120, 66, 7, C.krem) + `<clipPath id="perut"><rect x="74" y="161" width="112" height="58" rx="4"/></clipPath><g clip-path="url(#perut)"><rect x="74" y="161" width="112" height="58" fill="#7CC4E0"/><circle cx="170" cy="174" r="8" fill="${C.kunyit}"/><path d="M74 204q28 -26 56 -6t56 -8v32H74z" fill="${C.mint}"/><path d="M74 214q30 -12 60 0t52 -4v12H74z" fill="#3C7657"/></g>` +
      lin("M102 161v8q-8 -3 -8 3t8 3v15q-8 -3 -8 3t8 3v23M130 161v9q8 -3 8 3t-8 3v14M158 161v7q-8 -3 -8 3t8 3v16q8 -3 8 3t-8 3v23M74 190h9q-3 -8 3 -8t3 8h41M130 190h12q-3 8 3 8t3 -8h38", 2.5, "#16303D") + `<path d="M130 190h28v29h-28z" fill="#3A2212" stroke="${C.tinta}" stroke-width="2.5"/>`;
    const kuping = (d: number) => `<g transform="translate(130 0) scale(${d} 1)">${bentuk(senang ? "M46 52C86 18 124 34 118 76C114 112 78 124 50 108z" : "M46 56C82 32 116 50 112 94C108 130 74 138 50 114z", b)}${bentuk(senang ? "M58 64C82 44 104 52 101 76C98 98 76 106 58 98z" : "M58 68C80 54 99 66 96 94C93 116 74 120 58 106z", muda).replace(/stroke-width="4"/, 'stroke-width="0"')}</g>`;
    const kepala = bentuk("M130 36C172 36 192 62 192 92C192 124 168 138 130 138S68 124 68 92C68 62 88 36 130 36z", b) + lin("M116 38q4 -12 -2 -18M130 36q2 -12 2 -20M144 38q-2 -11 6 -17", 4);
    const mata = (x: number) => (tidur ? lin(`M${x - 11} 88q11 10 22 0`, 5) : senang ? lin(`M${x - 11} 92q11 -16 22 0`, 5) : oval(x, 88, 14, 15, C.susu));
    const syal = bentuk("M66 124Q130 158 194 124Q206 136 198 150Q130 184 62 150Q54 136 66 124z", C.kunyit) + bentuk("M182 144L216 152L210 204Q198 210 184 202z", C.kunyit) + lin("M188 204v8M198 206v8M207 204v7", 4, "#C98A1E") +
      [[86, 145], [112, 155], [146, 156], [172, 146], [198, 168], [196, 188]].map(([x, y]) => oval(x!, y!, 5, 5, C.krem, false)).join("");
    // Belalainya memegang satu keping, dan selalu mencoba memasangnya di tempat yang salah.
    const jalur = tidur ? "M130 104C130 130 112 142 100 154C92 162 90 172 96 180" : senang ? "M130 104C132 132 170 138 190 112C204 92 206 62 194 40" : "M130 104C128 140 104 152 76 148C54 144 44 158 46 178";
    const belalai = lin(jalur, 36) + lin(jalur, 28, b) + (tidur ? lin("M118 122q9 -4 20 2M106 136q8 0 14 8", 3, tua) : senang ? lin("M150 118q0 10 4 16M176 108q6 6 12 8M184 82q10 0 16 2", 3, tua) : lin("M116 122q8 -2 22 4M100 134q2 8 8 14M74 134q-4 8 -2 16", 3, tua));
    const keping = tidur ? kepingGajah(100, 190, 24, 0.86) : senang ? kepingGajah(190, 26, -16, 1.05) : kepingGajah(46, 194, -14, 1.35);
    const mulut = senang ? bentuk("M112 112Q104 128 118 132Q130 130 132 116z", "#7A2B2B") : "";
    return { w: 260, h: 264, isi: bayangan(130, 244, 112, 13) + kaki + badan + kotakPerut + kuping(1) + kuping(-1) + kepala + mata(102) + mata(158) + pipi(84, 108, 10) + pipi(176, 108, 10) + mulut + syal + belalai + keping };
  },
};

export const HEWAN = { katak, kudanil, kura, gajah };
export const pupilSvg = (r: number): Gambar => ({ w: r * 2, h: r * 2, isi: oval(r, r, r, r, C.tinta, false) + oval(r * 0.68, r * 0.62, r * 0.32, r * 0.32, C.susu, false) });
/** Gambar utuh dengan pupil, untuk dipakai di HTML. */
export function hewanUtuh(h: Hewan, mood: Mood): Gambar {
  const g = h.gambar(mood);
  const mata = mood === "bangun" ? h.pupil.map((p) => oval(p.x, p.y, p.r, p.r, C.tinta, false) + oval(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.32, p.r * 0.32, C.susu, false)).join("") : "";
  return { ...g, isi: g.isi + mata };
}
