import { bayangan, C, type Gambar, lin, svg } from "../../art/svg";
import { h } from "../../ui/dom";
import { b, F, g, o, r, samar, ulang } from "./alat";

/** Hiasan yang boleh ditarik selebar layar tidak menjaga perbandingan ukurannya. */
const url = (x: Gambar, melar: boolean) => `url("data:image/svg+xml,${encodeURIComponent(svg(x, 2).replace("<svg ", melar ? '<svg preserveAspectRatio="none" ' : "<svg "))}")`;
/** Satu gigi yang diulang selebar layar. */
const gigiAtas = (): Gambar => ({ w: 150, h: 120, isi: b("M-10 -10H160V34H-10z", "#B23F63", C.tinta, 5) + b("M13 32H137V84q0 22 -22 22H35q-22 0 -22 -22z", C.susu, C.tinta, 5) + samar(lin("M32 48V78", 9, "#E9DFC9"), 0.9) });
const gigiBawah = (): Gambar => ({ w: 170, h: 96, isi: b("M16 74V36q0 -22 22 -22h94q22 0 22 22V74z", C.susu, C.tinta, 5) + samar(lin("M36 38V62", 9, "#E9DFC9"), 0.9) + b("M-10 68H180V110H-10z", "#B23F63", C.tinta, 5) });
const tirai = (): Gambar => ({ w: 200, h: 700, isi: ulang(4, (i) => b(`M${i * 50 - 6} -10H${i * 50 + 50}V${676 - i * 34}q-28 32 -56 0z`, i % 2 ? "#B93F63" : "#CB5074", F.gusiTua, 5)) + ulang(4, (i) => samar(lin(`M${i * 50 + 12} 20V${600 - i * 34}`, 4, F.gusi), 0.45)) });
const lidah = (): Gambar => ({ w: 1000, h: 220, isi: b("M-20 240V90Q240 6 500 6T1020 90V240z", F.lidahTerang, F.gusiTua, 5) + samar(lin("M500 26V220", 9, "#B23F63"), 0.8) + samar(ulang(18, (i) => o(50 + i * 54, 96 + ((i * 41) % 66), 9, 5, "#F4A3B8", "", 0)), 0.55) });
const kerongkongan = (): Gambar => ({ w: 900, h: 560, isi: [[430, 270, "#A03A5C"], [320, 210, "#8F3050"], [220, 150, "#7C2743"]].map(([x, y, f]) => o(450, 280, x as number, y as number, f as string, "", 0)).join("") + b("M450 90q-26 0 -24 34q2 26 14 34q-18 30 10 34q28 -4 10 -34q12 -8 14 -34q2 -34 -24 -34z", F.lidahTerang, F.gusiTua, 5) });

/** Kita berdiri di dalam mulut kuda nil. Hiasan saja, tidak bisa diklik. */
export function ruangMulut(): HTMLElement {
  const d = (kelas: string, x: Gambar, melar = true) => { const e = h("i", { class: kelas }); e.style.backgroundImage = url(x, melar); return e; };
  return h("div", { class: "mulut", "aria-hidden": "true" }, d("kerongkongan", kerongkongan()), d("lantaiLidah", lidah()), d("tirai tiraiKiri", tirai()), d("tirai tiraiKanan", tirai()), d("gigiAtas", gigiAtas(), false), d("gigiBawah", gigiBawah(), false));
}

// ---- Kuda nil kecil dan benda-benda ----
const muka = (warna: string, tua: string, mata: "buka" | "senang") =>
  b("M-42 -26q-8 -26 12 -24q14 4 8 26z", tua) + b("M42 -26q8 -26 -12 -24q-14 4 -8 26z", tua) + b("M-50 8C-50 -36 -26 -42 0 -42S50 -36 50 8z", warna) +
  (mata === "buka" ? o(-18, -20, 7, 8, C.susu, C.tinta, 3) + o(18, -20, 7, 8, C.susu, C.tinta, 3) + o(-17, -18, 4, 5, C.tinta, "", 0) + o(17, -18, 4, 5, C.tinta, "", 0) : lin("M-26 -16q8 -11 16 0M10 -16q8 -11 16 0", 4)) +
  b("M-44 -4H44Q66 -2 66 18Q64 38 40 38H-40Q-64 38 -66 18Q-66 -2 -44 -4z", warna) + o(-14, 8, 4, 5, "#B8546B", "", 0) + o(14, 8, 4, 5, "#B8546B", "", 0) + o(-46, 18, 9, 6, tua, "", 0) + o(46, 18, 9, 6, tua, "", 0) + lin("M-16 24q16 12 32 0", 4);
/** Badan dan kepala kuda nil, dilihat dari depan. */
export const nilKecil = (x: number, y: number, s: number, o2: { warna?: string; tua?: string; mata?: "buka" | "senang"; lambai?: number } = {}) => {
  const { warna = C.permen, tua = F.pinkTua, mata = "senang", lambai } = o2;
  const tangan = lambai ? g(b("M0 0q8 -30 -2 -50q-4 -14 10 -14t16 14q4 30 -6 56z", warna), 44 * lambai, 44, 24 * lambai) : "";
  return g((lambai && lambai < 0 ? g(tangan, 0, 0) : tangan) + b("M-48 96C-56 44 -30 26 0 26S56 44 48 96z", warna) + o(0, 78, 26, 24, "#FBC4D0", "", 0) + muka(warna, tua, mata), x, y, 0, s);
};
const tripod = (x: number, y: number, s: number) => g(lin("M0 34L-26 96M0 34L26 96M0 34V98", 9) + lin("M0 34L-26 96M0 34L26 96M0 34V98", 3, "#8A9AA0") + r(-40, -22, 80, 54, 12, C.karpet) + b("M-16 -22l5 -12h22l5 12z", C.karpet) + o(0, 5, 19, 19, C.krem) + o(0, 5, 10, 10, C.tinta, "", 0) + o(-4, 1, 3, 3, C.susu, "", 0) + o(28, -10, 4, 4, C.tomat, "", 0), x, y, 0, s);
const laptop = (x: number, y: number, s: number, layar: string) => g(r(-92, -70, 184, 124, 14, C.tinta) + `<clipPath id="lp${Math.round(x)}"><rect x="-82" y="-60" width="164" height="104" rx="7"/></clipPath><g clip-path="url(#lp${Math.round(x)})">${layar}</g>` + r(-82, -60, 164, 104, 7, "none", C.tinta, 3) + b("M-110 54H110L122 72Q122 78 114 78H-114Q-122 78 -122 72z", "#B9C6CB"), x, y, 0, s);

export const gambarSatuLaptop = (): Gambar => ({ w: 400, h: 250, isi: r(4, 4, 392, 242, 26, "#F6D9C9", "", 0) + b("M4 196H396V222Q396 246 370 246H30Q4 246 4 222z", "#E9B79F", "", 0) + bayangan(150, 220, 110, 10) + bayangan(320, 226, 40, 7) +
  nilKecil(106, 122, 1.05, { mata: "senang" }) + nilKecil(212, 130, 0.95, { warna: "#C9B2E6", tua: "#A98CD0", mata: "senang" }) + tripod(326, 128, 0.98) });
export const gambarDuaLaptop = (): Gambar => ({ w: 400, h: 250, isi: r(4, 4, 392, 242, 26, "#CFE6DC", "", 0) + b("M4 196H396V222Q396 246 370 246H30Q4 246 4 222z", "#A5D3C0", "", 0) + bayangan(104, 208, 92, 9) + bayangan(296, 208, 92, 9) +
  laptop(104, 134, 0.78, r(-90, -70, 180, 130, 0, "#F6D9C9", "", 0) + nilKecil(-6, 4, 0.72, { lambai: 1 })) + laptop(296, 134, 0.78, r(-90, -70, 180, 130, 0, "#D8CDEB", "", 0) + nilKecil(6, 4, 0.72, { warna: "#C9B2E6", tua: "#A98CD0", lambai: -1 })) +
  lin("M152 50q48 -34 96 0", 5) + lin("M152 50q48 -34 96 0", 0.01) + g(b("M0 13C-20 0 -16 -15 -8 -14Q-2 -13 0 -7Q2 -13 8 -14C16 -15 20 0 0 13z", C.tomat), 200, 33) });
/** Kuda nil merem, untuk kaca yang kameranya masih mati. */
export const nilTidur = (): Gambar => ({ w: 260, h: 200, isi: bayangan(130, 188, 86, 9) + g(b("M-48 96C-56 44 -30 26 0 26S56 44 48 96z", C.permen) + b("M-42 -26q-8 -26 12 -24q14 4 8 26z", F.pinkTua) + b("M42 -26q8 -26 -12 -24q-14 4 -8 26z", F.pinkTua) + b("M-50 8C-50 -36 -26 -42 0 -42S50 -36 50 8z", C.permen) + lin("M-26 -18q8 8 16 0M10 -18q8 8 16 0", 4) + b("M-44 -4H44Q66 -2 66 18Q64 38 40 38H-40Q-64 38 -66 18Q-66 -2 -44 -4z", C.permen) + o(-14, 8, 4, 5, "#B8546B", "", 0) + o(14, 8, 4, 5, "#B8546B", "", 0) + lin("M-10 26q10 6 20 0", 4), 130, 74, 0, 1.15) });
export const nilSedih = (): Gambar => ({ w: 220, h: 170, isi: bayangan(110, 160, 74, 8) + g(b("M-48 96C-56 44 -30 26 0 26S56 44 48 96z", C.permen) + b("M-42 -26q-8 -26 12 -24q14 4 8 26z", F.pinkTua) + b("M42 -26q8 -26 -12 -24q-14 4 -8 26z", F.pinkTua) + b("M-50 8C-50 -36 -26 -42 0 -42S50 -36 50 8z", C.permen) + o(-18, -18, 8, 9, C.susu, C.tinta, 3) + o(18, -18, 8, 9, C.susu, C.tinta, 3) + o(-18, -14, 4, 5, C.tinta, "", 0) + o(18, -14, 4, 5, C.tinta, "", 0) + lin("M-30 -34l12 5M30 -34l-12 5", 4) + b("M-44 -4H44Q66 -2 66 18Q64 38 40 38H-40Q-64 38 -66 18Q-66 -2 -44 -4z", C.permen) + o(-14, 8, 4, 5, "#B8546B", "", 0) + o(14, 8, 4, 5, "#B8546B", "", 0) + lin("M-10 28q10 -8 20 0", 4), 110, 64) });
