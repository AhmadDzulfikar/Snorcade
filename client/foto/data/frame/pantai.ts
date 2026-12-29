import { C, lin } from "../../../art/svg";
import { b, benih, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const X = [64, 430, 796];
const PASIR = "#F2D29B";
const payung = (x: number, y: number, s: number) => g(lin("M0 0L10 92", 9) + lin("M0 0L10 92", 3, C.susu) + b("M-62 4C-56 -48 44 -58 62 -8Q46 -14 32 -4Q16 -14 0 0Q-18 -10 -32 4Q-48 -6 -62 4z", C.tomat) + b("M-32 4C-28 -30 -10 -46 2 -47C2 -30 0 -14 0 0Q-18 -10 -32 4z", C.susu, "", 0) + b("M32 -4C30 -28 18 -44 2 -47C6 -30 2 -14 0 0Q16 -14 32 -4z", C.susu, "", 0) + b("M-62 4C-56 -48 44 -58 62 -8Q46 -14 32 -4Q16 -14 0 0Q-18 -10 -32 4Q-48 -6 -62 4z", "none"), x, y, 0, s);
const kerang = (x: number, y: number, s: number, d: number, f: string) => g(b("M0 18Q-26 10 -22 -8Q-12 -22 0 -20Q12 -22 22 -8Q26 10 0 18z", f, C.tinta, 4) + lin("M0 14V-14M-3 14L-13 -10M3 14L13 -10", 2.500), x, y, d, s);
const bintangLaut = (x: number, y: number, s: number, d: number) => g(b(ulang(10, (i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const q = i % 2 ? 12 : 27; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }) + "z", "#F08A3C", C.tinta, 5) + o(0, -8, 2, 2, "#FFD9A8", "", 0) + o(6, 4, 2, 2, "#FFD9A8", "", 0) + o(-6, 4, 2, 2, "#FFD9A8", "", 0), x, y, d, s);
export default {
  id: "pantai", nama: "Pantai Sore", bentuk: "lebar", urut: 10,
  foto: X.map((x) => ({ x, y: 46, w: 340, h: 238, sudut: 18 })),
  bawah: () => `<defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9E7A"/><stop offset=".5" stop-color="#FFC98C"/><stop offset="1" stop-color="#FFE3AE"/></linearGradient><clipPath id="pc"><rect x="6" y="6" width="1188" height="388" rx="29"/></clipPath></defs>` +
    r(3, 3, 1194, 394, 32, "url(#ps)", C.tinta, 6) + `<g clip-path="url(#pc)">` + o(600, 210, 118, 118, "#FFEFC2", "", 0) + samar(ulang(5, (i) => r(20 + i * 250, 20 + (i % 3) * 14, 130, 9, 5, C.susu, "", 0)), 0.6) + b("M0 214H1200V330H0z", "#4FA9B8", "", 0) + samar(ulang(20, (i) => lin(`M${i * 62 + 10} ${230 + (i % 3) * 16}h26`, 4, "#CDEBEC")), 0.8) + `</g>` + X.map((x) => r(x - 8, 38, 356, 254, 25, C.tinta, "", 0)).join(""),
  atas: () => {
    const a = benih(3);
    return `<g clip-path="url(#pd)">` + `<clipPath id="pd"><rect x="6" y="6" width="1188" height="388" rx="29"/></clipPath>` +
      X.map((x) => r(x, 46, 340, 238, 18, "none", C.susu, 5) + r(x - 4.500, 41.500, 349, 247, 22, "none")).join("") +
      // Ombak melintas di depan tepi bawah foto.
      b("M-10 288Q50 262 100 282T210 280T330 284T450 278T570 284T690 278T810 284T930 278T1050 284T1210 276V330H-10z", "#7CC9CF", C.tinta, 5) + samar(lin("M20 296Q60 278 104 294M240 294Q290 280 336 296M470 292Q520 278 566 294M700 292Q750 280 800 296M930 292Q980 280 1030 296", 4, C.susu), 0.95) +
      b("M-10 316Q90 296 190 314T400 310T610 314T820 308T1030 314T1210 306V410H-10z", PASIR, C.tinta, 5) + samar(lin("M-6 312Q90 292 190 310T400 306T610 310T820 304T1030 310T1206 302", 7, C.susu), 0.9) +
      samar(ulang(70, () => o(10 + a() * 1180, 330 + a() * 58, 1.800, 1.800, "#C79A56", "", 0)), 0.8) + "</g>" +
      payung(58, 268, 0.95) + kerang(150, 362, 0.8, -14, C.permen) + kerang(1040, 366, 0.75, 16, C.susu) + bintangLaut(1120, 346, 0.95, 14) + kerang(300, 372, 0.55, 20, "#C9B2E6") + bintangLaut(904, 374, 0.5, -20) + r(3, 3, 1194, 394, 32, "none", C.tinta, 6);
  },
  teks: [
    { isi: "{nama}", x: 340, y: 322, w: 520, h: 44, huruf: "tulisan", ukuran: 56, warna: "#8A5A24", warnaHati: "#B5522F" },
    { isi: "{tanggal}", x: 480, y: 371, w: 240, h: 20, huruf: "tulisan", ukuran: 22, warna: "#A8753A" },
  ],
  merek: { x: 540, y: 18, w: 120, h: 14, warna: "#B5522F" },
} satisfies DataFrame;
