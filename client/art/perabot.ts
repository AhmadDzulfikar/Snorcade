import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";

export const sofa = (): Gambar => ({ w: 270, h: 170, isi: bayangan(135, 156, 126, 12) +
  kotak(38, 138, 18, 18, 6, KAYU_TUA) + kotak(214, 138, 18, 18, 6, KAYU_TUA) +
  bentuk("M30 110V56Q30 26 62 26H208Q240 26 240 56V110z", "#E8674F") + lin("M135 30V92", 4, "#A92D1A") +
  [[80, 60], [190, 60]].map(([x, y]) => oval(x!, y!, 5, 5, C.kunyit)).join("") +
  kotak(34, 90, 101, 40, 14, "#F08A70") + kotak(135, 90, 101, 40, 14, "#F08A70") +
  bentuk("M10 92Q10 72 30 72T50 92V146H10z", "#E8674F") + bentuk("M220 92Q220 72 240 72T260 92V146H220z", "#E8674F") + kotak(46, 124, 178, 22, 8, "#E8674F") });

export const minuman = (): Gambar => ({ w: 150, h: 220, isi: bayangan(75, 208, 66, 11) +
  kotak(14, 14, 122, 192, 18, C.tomat) + kotak(26, 50, 74, 96, 10, C.krem) +
  [62, 92, 122].map((y, i) => [38, 58, 78].map((x, j) => kotak(x - 4, y - 6, 14, 22, 5, [C.mint, C.kunyit, C.permen][(i + j) % 3]!)).join("")).join("") +
  lin("M30 82h66M30 112h66", 4) + kotak(106, 60, 20, 30, 6, C.karpet) + oval(116, 106, 6, 6, C.kunyit) + kotak(34, 160, 82, 28, 10, "#5C1F2E") +
  // Mesinnya ikut punya muka.
  oval(58, 32, 4, 5, C.tinta, false) + oval(92, 32, 4, 5, C.tinta, false) + lin("M68 34q7 7 14 0", 4) });

export const cermin = (): Gambar => ({ w: 120, h: 190, isi: bayangan(60, 178, 50, 10) +
  lin("M30 178L44 130M90 178L76 130", 12) + lin("M30 178L44 130M90 178L76 130", 5, KAYU) +
  oval(60, 84, 48, 74, KAYU) + oval(60, 84, 36, 61, "#CFE9EE") + lin("M40 74l22 -28M44 98l34 -44", 6, C.susu) + bentuk("M50 14q10 -16 20 0q-2 8 -10 10q-8 -2 -10 -10z", C.permen) });

/** Papan skor dijaga burung hantu. Angkanya ditulis Phaser di atas gambar ini. */
export const papanSkor = (): Gambar => ({ w: 240, h: 250, isi: bayangan(120, 238, 108, 11) +
  // Burung hantu
  bentuk("M78 44L70 8L102 26H138L170 8L162 44Q174 74 164 110H76Q66 74 78 44z", "#A9744A") + oval(120, 96, 30, 30, "#E9C79B", false) +
  oval(98, 54, 22, 22, C.krem) + oval(142, 54, 22, 22, C.krem) + lin("M88 50q10 -5 20 0", 5) + oval(98, 58, 6, 7, C.tinta, false) + oval(142, 56, 8, 9, C.tinta, false) + oval(139, 53, 3, 3, C.susu, false) +
  bentuk("M112 68h16l-8 14z", C.kunyit) + bentuk("M106 96l14 6l14 -6v14l-14 -6l-14 6z", C.tomat) +
  // Meja
  kotak(14, 112, 212, 124, 16, KAYU) + kotak(28, 126, 184, 76, 12, C.karpet) + lin("M120 134v60", 3, C.abu) + lin("M34 219h172", 4, KAYU_TUA) +
  bentuk("M64 112q-4 -12 8 -14t14 14z", "#A9744A") + bentuk("M154 112q2 -16 14 -14t8 14z", "#A9744A") });

/** Letak empat bingkai di dinding: x, y, lebar, tinggi, dan miringnya. Dipakai juga untuk memajang foto. */
export const BINGKAI = [[20, 28, 84, 98, -3], [124, 34, 100, 78, 2], [246, 26, 74, 104, -1], [342, 34, 82, 84, 4]] as const;
/** Bingkai kosong menunggu foto. */
export const dindingFoto = (): Gambar => {
  const bingkai = (x: number, y: number, w: number, h: number, d: number, warna: string, isi: string) =>
    `<g transform="rotate(${d} ${x + w / 2} ${y})">${lin(`M${x + w / 2} ${y - 14}L${x + 8} ${y}M${x + w / 2} ${y - 14}L${x + w - 8} ${y}`, 3)}${kotak(x, y, w, h, 7, warna)}${kotak(x + 9, y + 9, w - 18, h - 18, 4, "#E9DDBF")}<g transform="translate(${x + w / 2} ${y + h / 2})" opacity=".6">${isi}</g></g>`;
  const hati = `<path d="M0 12C-20 -2 -14 -18 -5 -16Q-1 -15 0 -10Q1 -15 5 -16C14 -18 20 -2 0 12z" fill="${C.tomat}"/>`;
  const muka = `<circle r="13" fill="none" stroke="${C.abu}" stroke-width="4"/>` + lin("M-5 -3v1M5 -3v1M-5 4q5 5 10 0", 4, C.abu);
  return { w: 440, h: 140, isi: BINGKAI.map(([x, y, w, h, d], i) => bingkai(x, y, w, h, d, [C.kunyit, C.mint, C.permen, C.tomat][i]!, i % 3 ? muka : hati)).join("") };
};

export const keset = (): Gambar => ({ w: 280, h: 92, isi: bentuk("M22 18H258L276 80H4z", "#B8683A") + `<path d="M34 27H246L259 71H21z" fill="none" stroke="${C.krem}" stroke-width="3" stroke-dasharray="9 7"/>` });

export const pintu = (): Gambar => ({ w: 260, h: 30, isi: kotak(4, 8, 252, 40, 8, KAYU) + oval(110, 22, 5, 5, C.kunyit) + oval(150, 22, 5, 5, C.kunyit) + lin("M130 10v20", 4) });

/** Karpet arcade: konfeti geometris yang bersambung di semua sisi. Kontrasnya sengaja rendah. */
export function karpet(): Gambar {
  const N = 512;
  const W = [C.kunyit, C.mint, C.permen];
  const coret = [
    (f: string) => `<path d="M-15 11L0 -15L15 11z" fill="${f}"/>`,
    (f: string) => lin("M-20 4q7 -14 14 0t14 0t14 0", 6, f),
    (f: string) => `<circle r="7" fill="${f}"/>`,
    (f: string) => `<circle r="12" fill="none" stroke="${f}" stroke-width="6"/>`,
    (f: string) => lin("M-14 8L-4 -8L4 8L14 -8", 6, f),
    (f: string) => lin("M-13 0H13", 7, f),
  ];
  let isi = `<rect width="${N}" height="${N}" fill="${C.karpet}"/><g opacity=".21">`;
  let acak = 7;
  const r = () => (acak = (acak * 16807) % 2147483647) / 2147483647;
  for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 6; gx++) {
    const x = (gx + 0.25 + r() * 0.5) * (N / 6);
    const y = (gy + 0.25 + r() * 0.5) * (N / 6);
    const bentukku = coret[(gx * 2 + gy * 3 + Math.floor(r() * 2)) % coret.length]!(W[(gx + gy * 2) % 3]!);
    const putar = Math.floor(r() * 360);
    // Gambar ulang di sisi seberang supaya sambungannya tidak kelihatan.
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N])
      if (x + ox > -30 && x + ox < N + 30 && y + oy > -30 && y + oy < N + 30) isi += `<g transform="translate(${x + ox} ${y + oy}) rotate(${putar})">${bentukku}</g>`;
  }
  return { w: N, h: N, isi: isi + "</g>" };
}

/** Potongan dinding 256px: bendera, garis, dan lis kayu. */
export const dinding = (): Gambar => ({ w: 256, h: 214, isi: `<rect width="256" height="214" fill="${C.krem}"/>` +
  [0, 1, 2, 3].map((i) => `<rect x="${i * 64 + 20}" width="24" height="170" fill="#FBE9C4"/>`).join("") +
  `<path d="M0 8Q128 44 256 8" fill="none" ${garis}/>` +
  [[14, 12, 8], [66, 22, 4], [120, 26, 0], [174, 22, -4], [226, 13, -8]].map(([x, y, d], i) => `<g transform="translate(${x} ${y}) rotate(${d})">${bentuk("M-14 0H14L0 28z", [C.tomat, C.mint, C.kunyit, C.permen, C.mint][i]!)}</g>`).join("") +
  `<rect y="168" width="256" height="46" fill="#E9B872"/><path d="M0 168H256M0 212H256" ${garis}/>` + lin("M64 172v36M192 172v36", 3, "#C98A4B") });

export const gelas = (): Gambar => ({ w: 34, h: 46, isi: lin("M20 14L26 2", 6) + lin("M20 14L26 2", 2.500, C.tomat) + bentuk("M5 14H29L25 42H9z", C.mint) + kotak(3, 11, 28, 7, 3, C.susu) + oval(14, 28, 1.800, 2.200, C.tinta, false) + oval(21, 28, 1.800, 2.200, C.tinta, false) });

export const papanNama = (nyala: boolean): Gambar => ({ w: 210, h: 58, isi: lin("M50 6v10M160 6v10", 4) + kotak(6, 12, 198, 42, 14, nyala ? C.kunyit : "#8A9AA0") +
  (nyala ? [22, 188].map((x) => oval(x, 33, 5, 5, C.susu)).join("") : "") });

export const EMOTE = ["Lambaikan tangan", "Hati", "Ketawa", "Ngambek", "Sini dong!", "Main ini yuk!"] as const;
const ISI_EMOTE = [
  `<g transform="rotate(12 45 34)">${lin("M33 34V20M41 32V13M49 32V13M57 34V19M29 42l-7 -8", 13)}${lin("M33 34V20M41 32V13M49 32V13M57 34V19M29 42l-7 -8", 6, "#F8CBA6")}${bentuk("M29 32H61V44Q60 56 45 56T29 44z", "#F8CBA6")}<path d="M31 30H59V38H31z" fill="#F8CBA6"/></g>`,
  bentuk("M45 58C6 34 18 6 35 11Q43 13 45 22Q47 13 55 11C72 6 84 34 45 58z", C.tomat),
  oval(45, 34, 25, 24, C.kunyit) + lin("M31 30q4 -7 9 0M50 30q4 -7 9 0", 4) + bentuk("M33 38q12 3 24 0q-2 13 -12 13t-12 -13z", "#7A2B2B") + oval(20, 40, 5, 7, "#7CC4E0") + oval(70, 40, 5, 7, "#7CC4E0"),
  oval(45, 34, 25, 24, "#F08A70") + lin("M30 24l11 6M60 24l-11 6", 4.500) + oval(36, 34, 3, 4, C.tinta, false) + oval(54, 34, 3, 4, C.tinta, false) + lin("M37 48q8 -7 16 0", 4) + lin("M70 10l6 -6M74 18h8", 4, C.tomat),
];
export const ikonEmote = (n: number): Gambar => ({ w: 90, h: 68, isi: ISI_EMOTE[n] ?? "" });
export const balon = (w: number): Gambar => ({ w: w + 8, h: 96, isi: bentuk(`M24 4H${w - 16}Q${w + 4} 4 ${w + 4} 24V54Q${w + 4} 74 ${w - 16} 74H${w / 2 + 16}L${w / 2 + 2} 91L${w / 2 - 8} 74H24Q4 74 4 54V24Q4 4 24 4z`, C.susu) });
