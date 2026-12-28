import { C, lin } from "../../../art/svg";
import { b, F, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [92, 330, 568, 806];
const LIDAH = "M22 40H378V1010C378 1130 300 1194 200 1194S22 1130 22 1010z";
/** Seluruh strip adalah lidah yang menjulur keluar dari mulut. */
export default {
  id: "lidah", nama: "Lidah Kuda Nil", bentuk: "strip", urut: 1,
  foto: Y.map((y) => ({ x: 49, y, w: 302, h: 226, sudut: 20 })),
  bawah: () => b(LIDAH, F.lidahTerang) + b("M54 60H346V1006C346 1106 284 1164 200 1164S54 1106 54 1006z", F.lidah, "", 0) +
    lin("M200 60V1090", 6, "#A93A5B") +
    // Bintil lidah di pinggir dan di ujungnya.
    samar(ulang(16, (i) => o(38, 110 + i * 60, 5, 7, "#F4A3B8", "", 0) + o(362, 140 + i * 60, 5, 7, "#F4A3B8", "", 0)) + ulang(7, (i) => o(96 + i * 35, 1146 + Math.sin((i / 6) * Math.PI) * 26, 6, 5, "#F4A3B8", "", 0)), 0.85) +
    Y.map((y) => r(43, y - 6, 314, 238, 25, C.tinta, "", 0)).join(""),
  atas: () => Y.map((y) => r(49, y, 302, 226, 20, "none")).join("") +
    // Bibir atas, hidung, dan gigi.
    b("M4 0H396V46Q396 70 370 70H30Q4 70 4 46z", C.permen) + o(112, 24, 11, 14, "#B8546B", "", 0) + o(288, 24, 11, 14, "#B8546B", "", 0) + o(46, 36, 22, 14, F.pinkTua, "", 0) + o(354, 36, 22, 14, F.pinkTua, "", 0) +
    ulang(2, (i) => b(`M${70 + i * 208} 66h52v26q0 15 -15 15h-22q-15 0 -15 -15z`, C.susu)) +
    g(lin("M-16 0q16 14 32 0", 5), 200, 40),
  teks: [
    { isi: "{nama}", x: 62, y: 1046, w: 276, h: 58, huruf: "judul", ukuran: 50, warna: "#FFFFFF", warnaHati: C.kunyit, garis: { warna: C.tinta, tebal: 8 } },
    { isi: "{tanggal}", x: 100, y: 1106, w: 200, h: 30, huruf: "badan", ukuran: 23, warna: "#FFFFFF" },
  ],
  merek: { x: 140, y: 1142, w: 120, h: 20, warna: "#FFE1E9" },
} satisfies DataFrame;
