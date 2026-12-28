export const C = {
  krem: "#FFF4DC", susu: "#FFFDF6", tinta: "#16303D", abu: "#4F6470", karpet: "#274C5E",
  tomat: "#C93A24", kunyit: "#F6B73C", mint: "#8FD3B6", permen: "#F7A6B8",
} as const;

/** Atribut outline standar: tinta 4px dan sudut membulat. */
export const garis = `stroke="${C.tinta}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
export const lin = (d: string, w = 4, warna: string = C.tinta) =>
  `<path d="${d}" fill="none" stroke="${warna}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const bentuk = (d: string, fill: string) => `<path d="${d}" fill="${fill}" ${garis}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, outline = true) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${outline ? garis : ""}/>`;
export const kotak = (x: number, y: number, w: number, h: number, r: number, fill: string, outline = true) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${outline ? garis : ""}/>`;
export const bayangan = (x: number, y: number, rx: number, ry: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${C.tinta}" opacity="0.28"/>`;

export interface Gambar { w: number; h: number; isi: string }
export const svg = ({ w, h, isi }: Gambar, skala = 1) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w * skala}" height="${h * skala}" viewBox="0 0 ${w} ${h}">${isi}</svg>`;
export const dataUrl = (g: Gambar, skala = 1) => `data:image/svg+xml,${encodeURIComponent(svg(g, skala))}`;
