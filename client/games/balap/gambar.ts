import { bentuk, C, dataUrl, garis, kotak, lin, oval } from "../../art/svg";

const kart = (x: number, y: number, r: number, warna: string = C.tomat) => `<g transform="translate(${x} ${y}) rotate(${r})">${[[-13, -20], [13, -20], [-13, 14], [13, 14]].map(([a, b]) => kotak(a! - 5, b! - 7, 10, 15, 4, C.tinta)).join("")}${bentuk("M-9 -27Q0 -34 9 -27L12 20Q0 27 -12 20z", warna)}${oval(0, 0, 8, 8, C.krem)}</g>`;
const jalan = `<rect width="150" height="100" rx="16" fill="${C.mint}"/>`;
/** Tiga gambar cara main. */
export const CARA = [
  dataUrl({ w: 150, h: 100, isi: `${jalan}<path d="M75 104V-4" stroke="${C.karpet}" stroke-width="62"/>${kart(75, 58, 0)}${lin("M34 50H14M22 41L13 50L22 59M116 50H136M128 41L137 50L128 59", 5)}` }),
  dataUrl({ w: 150, h: 100, isi: `${jalan}<path d="M34 110Q34 34 120 30H160" fill="none" stroke="${C.karpet}" stroke-width="46"/>${kart(66, 50, 62)}${[[40, 74, 6], [32, 86, 8], [48, 66, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.krem}" ${garis}/>`).join("")}${bentuk("M42 56l-12 4l5 -9l-9 -5l11 -2z", C.kunyit)}` }),
  dataUrl({ w: 150, h: 100, isi: `${jalan}${lin("M52 92V12", 7)}${bentuk("M52 14Q74 4 92 14T130 14V60Q110 68 92 60T52 60z", C.susu)}${[0, 1, 2, 3].flatMap((i) => [0, 1].map((j) => `<rect x="${56 + i * 18}" y="${18 + j * 20 + (i % 2) * 10}" width="16" height="10" fill="${C.tinta}"/>`)).join("")}` }),
];
