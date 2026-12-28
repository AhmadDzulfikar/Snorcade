import { C } from "../../art/svg";

/** Warna khusus photobooth, di luar token yang sudah ada. */
export const F = { lidah: "#C2476B", gusi: "#8E2F4E", lidahTerang: "#DB6A8A", gusiTua: "#6B2039", pinkTua: "#E98BA0", kayu: "#C98A4B", kayuTua: "#8A5A33", gading: "#FBF3E2", malam: "#1B2B4B" } as const;

/** Bentuk dengan outline bebas. Tebal 0 berarti tanpa outline. */
export const b = (d: string, fill: string, stroke: string = C.tinta, w = 4, ekstra = "") =>
  `<path d="${d}" fill="${fill}"${w ? ` stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"` : ""} ${ekstra}/>`;
export const r = (x: number, y: number, w: number, h: number, rx: number, fill: string, stroke: string = C.tinta, sw = 4, ekstra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${sw ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ""} ${ekstra}/>`;
export const kotakBulat = (x: number, y: number, w: number, h: number, rx: number, fill: string, sw = 4) => r(x, y, w, h, rx, fill, C.tinta, sw);
export const o = (x: number, y: number, rx: number, ry: number, fill: string, stroke: string = C.tinta, sw = 4, ekstra = "") =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${sw ? ` stroke="${stroke}" stroke-width="${sw}"` : ""} ${ekstra}/>`;
export const g = (isi: string, x = 0, y = 0, putar = 0, skala = 1, ekstra = "") => `<g transform="translate(${x} ${y})${putar ? ` rotate(${putar})` : ""}${skala !== 1 ? ` scale(${skala})` : ""}" ${ekstra}>${isi}</g>`;
export const samar = (isi: string, v: number) => `<g opacity="${v}">${isi}</g>`;
/** Ulangi gambar n kali. */
export const ulang = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
/** Acak yang selalu sama untuk benih yang sama, supaya gambarnya tidak berubah-ubah. */
export function benih(n: number) { let a = n * 7919 + 13; return () => (a = (a * 16807) % 2147483647) / 2147483647; }

/** Hati, titik tengahnya di (0, 0), kira-kira 40 x 36. */
export const JALUR_HATI = "M0 17C-26 0 -21 -19 -10 -18Q-3 -17 0 -9Q3 -17 10 -18C21 -19 26 0 0 17z";
export const hati = (x: number, y: number, s: number, fill: string = C.tomat, putar = 0, sw = 4) => g(b(JALUR_HATI, fill, C.tinta, sw / s), x, y, putar, s);
export const bintang = (x: number, y: number, R: number, fill: string = C.kunyit, putar = 0, sw = 4, n = 5, dalam = 0.5) => {
  const t = ulang(n * 2, (i) => { const a = (i * Math.PI) / n - Math.PI / 2; const q = i % 2 ? R * dalam : R; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; });
  return g(b(`${t}z`, fill, C.tinta, sw), x, y, putar);
};
export const awan = (x: number, y: number, s: number, fill: string = C.susu, stroke: string = C.tinta, sw = 4) =>
  g(b("M-52 20Q-74 20 -72 2Q-70 -14 -50 -14Q-44 -38 -16 -36Q4 -52 26 -36Q46 -38 52 -18Q74 -16 72 4Q70 20 50 20z", fill, stroke, sw / s), x, y, 0, s);
/** Koin bergambar muka hewan yang disederhanakan. */
export const koinHewan = (x: number, y: number, R: number, jenis: "katak" | "kudanil" | "kura", putar = 0, sw = 4) => {
  const m = { katak: [C.mint, o(-15, -19, 9, 9, C.mint, C.tinta, 3) + o(15, -19, 9, 9, C.mint, C.tinta, 3)], kudanil: [C.permen, o(-17, -20, 6, 7, F.pinkTua, C.tinta, 3) + o(17, -20, 6, 7, F.pinkTua, C.tinta, 3)], kura: ["#B9CF6E", b("M-24 -4C-22 -34 22 -34 24 -4Q0 -14 -24 -4z", C.tomat, C.tinta, 3)] }[jenis] as [string, string];
  const muka = jenis === "kura" ? o(0, 2, 23, 20, m[0], C.tinta, 3) + m[1] : m[1] + o(0, 0, 25, 22, m[0], C.tinta, 3);
  const hidung = jenis === "kudanil" ? o(0, 9, 18, 9, m[0], C.tinta, 3) + o(-6, 8, 1.800, 2.500, "#B8546B", "", 0) + o(6, 8, 1.800, 2.500, "#B8546B", "", 0) : `<path d="M-8 7q8 7 16 0" fill="none" stroke="${C.tinta}" stroke-width="3" stroke-linecap="round"/>`;
  return g(`<circle r="46" fill="${C.kunyit}" stroke="${C.tinta}" stroke-width="${(sw * 46) / R}"/><circle r="36" fill="none" stroke="#C98A1E" stroke-width="3"/>${muka}${o(-9, -4, 3, 4, C.tinta, "", 0)}${o(9, -4, 3, 4, C.tinta, "", 0)}${hidung}`, x, y, putar, R / 46);
};
/** Bunga lima kelopak. */
export const bunga = (x: number, y: number, s: number, fill: string = C.permen, tengah: string = C.kunyit, sw = 4) =>
  g(ulang(5, (i) => g(o(0, -13, 9, 12, fill, C.tinta, sw / s), 0, 0, i * 72)) + o(0, 0, 7, 7, tengah, C.tinta, sw / s), x, y, 0, s);
