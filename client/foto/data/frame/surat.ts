import { C, lin } from "../../../art/svg";
import { b, F, g, hati, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [104, 332, 560, 788];
const PUTAR = [-1.6, 1.4, -1.2, 1.8];
const KERTAS = "#F5C9BE";
/** Amplop terbuka. Fotonya seperti empat kartu yang ditarik keluar. */
export default {
  id: "surat", nama: "Surat Cinta", bentuk: "strip", urut: 5,
  foto: Y.map((y, i) => ({ x: 62, y, w: 276, h: 206, sudut: 5, putar: PUTAR[i] })),
  bawah: () => // Tutup amplop terbuka di atas.
    b("M10 300L186 14Q200 -2 214 14L390 300z", "#E8A598", C.tinta, 5) + b("M40 300L190 52Q200 40 210 52L360 300z", "#F9DDD5", "", 0) + r(10, 286, 380, 908, 16, "#E8A598", C.tinta, 5) + r(24, 296, 352, 700, 8, "#D98C7E", "", 0) +
    // Garis pos udara di pinggir amplop.
    samar(ulang(19, (i) => b(`M12 ${318 + i * 46}l12 -10v18l-12 10z`, i % 2 ? C.tomat : "#5B8FD6", "", 0) + b(`M376 ${308 + i * 46}l12 -10v18l-12 10z`, i % 2 ? "#5B8FD6" : C.tomat, "", 0)), 0.9) +
    Y.map((y, i) => g(r(-150, -115, 300, 230, 7, C.susu, C.tinta, 4), 200, y + 103, PUTAR[i])).join(""),
  atas: () => // Kantong amplop di depan kartu paling bawah.
    b("M10 990L200 1064L390 990V1178Q390 1194 374 1194H26Q10 1194 10 1178z", KERTAS, C.tinta, 5) + samar(lin("M14 1190L160 1078M386 1190L240 1078", 3, "#B9685A"), 0.7) +
    // Segel lilin.
    g(b("M0 -36Q16 -44 24 -28Q42 -26 36 -8Q46 8 32 18Q30 36 12 32Q0 44 -12 32Q-30 36 -32 18Q-46 8 -36 -8Q-42 -26 -24 -28Q-16 -44 0 -36z", C.tomat, C.tinta, 5) + o(0, -2, 23, 23, "none", "#9C2A17", 4), 200, 1052) +
    // Perangko berisi inisial, menempel di tutup amplop.
    g(`<path d="M-30 -36${ulang(6, () => "q5 7 10 0")}${ulang(7, () => "q-7 5 0 10.300")}${ulang(6, () => "q-5 -7 -10 0")}${ulang(7, () => "q7 -5 0 -10.300")}z" fill="${C.susu}" stroke="${C.tinta}" stroke-width="3.500" stroke-linejoin="round"/>` + r(-22, -28, 44, 56, 3, C.mint, "", 0), 330, 262, 8) +
    samar(lin("M262 214q14 -10 28 0t28 0M258 226q14 -10 28 0t28 0", 3, C.tinta), 0.55) +
    hati(46, 268, 0.62, C.tomat, -14) + hati(70, 246, 0.42, C.permen, 10) + hati(350, 1026, 0.5, C.permen, 16) + hati(46, 1032, 0.55, C.tomat, -12) + samar(o(200, 1050, 0.01, 0.01, F.gading, "", 0), 0),
  teks: [
    { isi: "{inisial}", x: 176, y: 1034, w: 48, h: 32, huruf: "judul", ukuran: 26, warna: "#FFD9CF" },
    { isi: "{inisial}", x: 309, y: 240, w: 42, h: 44, huruf: "judul", ukuran: 26, warna: C.tinta, warnaHati: C.tomat, putar: 8 },
    { isi: "{nama}", x: 40, y: 1098, w: 320, h: 56, huruf: "tulisan", ukuran: 52, warna: "#5A2A2A", warnaHati: C.tomat },
    { isi: "{tanggal}", x: 100, y: 1154, w: 200, h: 26, huruf: "tulisan", ukuran: 26, warna: "#9C5A4E" },
  ],
  merek: { x: 278, y: 1176, w: 100, h: 13, warna: "#B9685A", rata: "kanan" },
} satisfies DataFrame;
