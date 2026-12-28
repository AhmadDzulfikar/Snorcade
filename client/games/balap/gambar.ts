import { bentuk, C, dataUrl, garis, kotak, lin, oval } from "../../art/svg";

const kart = (x: number, y: number, r: number, warna: string = C.tomat) => `<g transform="translate(${x} ${y}) rotate(${r})">${[[-13, -20], [13, -20], [-13, 14], [13, 14]].map(([a, b]) => kotak(a! - 5, b! - 7, 10, 15, 4, C.tinta)).join("")}${bentuk("M-9 -27Q0 -34 9 -27L12 20Q0 27 -12 20z", warna)}${oval(0, 0, 8, 8, C.krem)}</g>`;
const jalan = `<rect width="150" height="100" rx="16" fill="${C.mint}"/>`;
/** Tiga gambar cara main. */
export const CARA = [
  dataUrl({ w: 150, h: 100, isi: `${jalan}<path d="M75 104V-4" stroke="${C.karpet}" stroke-width="62"/>${kart(75, 58, 0)}${lin("M34 50H14M22 41L13 50L22 59M116 50H136M128 41L137 50L128 59", 5)}` }),
  dataUrl({ w: 150, h: 100, isi: `${jalan}<path d="M34 110Q34 34 120 30H160" fill="none" stroke="${C.karpet}" stroke-width="46"/>${kart(66, 50, 62)}${[[40, 74, 6], [32, 86, 8], [48, 66, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.krem}" ${garis}/>`).join("")}${bentuk("M42 56l-12 4l5 -9l-9 -5l11 -2z", C.kunyit)}` }),
  dataUrl({ w: 150, h: 100, isi: `${jalan}<path d="M-4 60H154" stroke="${C.karpet}" stroke-width="58"/>${kart(38, 62, 90)}<g transform="translate(104 56) rotate(-6)">${kotak(-24, -4, 48, 24, 7, C.tomat)}${kotak(-23, -18, 46, 18, 6, C.krem)}${kotak(-24, -31, 48, 16, 6, C.kunyit)}${lin("M-10 -31q10 -14 20 0", 4)}${oval(-8, -9, 3, 3, C.tinta, false)}${oval(8, -9, 3, 3, C.tinta, false)}</g>` }),
];

const langit = `<rect width="220" height="120" fill="#FBD9A6"/>`;
/** Kartu peta di waiting room, urut seperti PETA. */
export const GAMBAR_PETA = [
  dataUrl({ w: 220, h: 120, isi: `<rect width="220" height="120" fill="#FFD3A3"/><circle cx="176" cy="34" r="17" fill="#FFF1C9"/><path d="M0 74H220V120H0z" fill="#3FB8AF"/>${lin("M8 88q8 -6 16 0t16 0M160 104q8 -6 16 0t16 0", 3, C.susu)}` +
    `${oval(38, 74, 20, 15, "#A9C96A")}${lin("M27 72q5 5 10 0", 3)}${bentuk("M48 84Q54 40 112 36T190 84Q120 102 48 84z", "#6FB56B")}${bentuk("M44 82Q118 104 194 82L190 92Q118 112 50 92z", C.krem)}<path d="M66 84Q92 60 118 72T176 82" fill="none" stroke="${C.tinta}" stroke-width="13" stroke-linecap="round"/><path d="M66 84Q92 60 118 72T176 82" fill="none" stroke="#C98A4B" stroke-width="7" stroke-linecap="round"/>` +
    `${[[92, 44], [140, 42]].map(([x, y]) => `${lin(`M${x} ${y! + 14}Q${x! + 3} ${y} ${x} ${y! - 10}`, 6, "#8A5A33")}${bentuk(`M${x} ${y! - 10}q-16 -8 -20 4q12 -4 20 -4q8 0 20 4q-4 -12 -20 -4z`, "#3E9A63")}`).join("")}` }),
  dataUrl({ w: 220, h: 120, isi: `${langit}<path d="M0 34Q110 8 220 34V60H0z" fill="#D98F2B"/><rect y="56" width="220" height="64" fill="${C.mint}"/><path d="M48 94Q30 70 66 70H150Q196 70 188 92T140 100T92 98T48 94z" fill="none" stroke="${C.tinta}" stroke-width="19"/><path d="M48 94Q30 70 66 70H150Q196 70 188 92T140 100T92 98T48 94z" fill="none" stroke="#3A6377" stroke-width="12"/>${kart(104, 70, 90)}` }),
];
