import { C, lin } from "../../../art/svg";
import { b, F, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const X = [66, 428, 790];
/** Bekas gelas kopi: lingkaran basah yang tidak utuh. */
const bekas = (x: number, y: number, R: number, d: number) => g(samar(`<circle r="${R}" fill="none" stroke="#7A4A26" stroke-width="7" stroke-dasharray="${R * 5.2} ${R * 0.7}"/><circle r="${R - 7}" fill="none" stroke="#7A4A26" stroke-width="2" stroke-dasharray="${R * 2.8} ${R * 1.6}"/>`, 0.42), x, y, d);
const gelas = (x: number, y: number, s: number) => g(samar(o(0, 34, 40, 7, C.tinta, "", 0), 0.25) + o(0, 30, 42, 9, C.susu) + b("M-25 -24H25L20 28Q0 34 -20 28z", "#F3E3C6") + b("M-22 -8H22L18.500 26Q0 31 -18.500 26z", "#5B3420", "", 0) + b("M-25 -24H25L20 28Q0 34 -20 28z", "none") + lin("M25 -14q18 0 14 16t-18 14", 5) + samar(lin("M-9 -34q-8 -10 0 -20t0 -18M8 -34q-8 -10 0 -20t0 -18", 4, C.susu), 0.9), x, y, 0, s);
const kerupuk = (x: number, y: number, s: number, d = 0) => g(b("M-32 4Q-40 -14 -24 -20Q-22 -36 -4 -30Q10 -42 20 -26Q38 -24 32 -6Q42 8 28 16Q24 32 6 26Q-10 36 -18 22Q-36 22 -32 4z", "#F6D9A0") + samar(lin("M-18 0q8 -10 16 0t16 0M-10 -14q6 -8 12 0t12 -2M-8 14q8 -8 16 0", 3.500, "#C9954A"), 0.9), x, y, d, s);
export default {
  id: "warung", nama: "Warung Kopi", bentuk: "lebar", urut: 9,
  foto: X.map((x) => ({ x, y: 112, w: 344, h: 230, sudut: 5 })),
  bawah: () => // Meja kayu warung.
    r(3, 40, 1194, 357, 14, "#D9A066", C.tinta, 6) + ulang(5, (i) => samar(lin(`M10 ${108 + i * 62}H1190`, 3, "#9C6532"), 0.6)) + samar(ulang(16, (i) => lin(`M${40 + i * 74} ${(i % 5) * 62 + 66}v36`, 3, "#9C6532")), 0.45) + samar(ulang(9, (i) => lin(`M${60 + i * 128} ${88 + (i % 4) * 70}q30 -8 60 0`, 2.500, "#B87B42")), 0.8) +
    bekas(1116, 352, 36, 40) + bekas(410, 366, 27, 200) + X.map((x) => r(x - 9, 103, 362, 248, 7, C.susu, C.tinta, 4)).join(""),
  atas: () => // Spanduk warung: kain dengan garis di tepi dan tali di sudutnya.
    b("M6 14Q300 34 600 22T1194 14V82Q900 98 600 88T6 82z", C.kunyit, C.tinta, 6) + b("M6 62Q300 78 600 70T1194 62V82Q900 98 600 88T6 82z", C.tomat, "", 0) + samar(lin("M10 62Q300 78 600 70T1190 62", 3), 1) + b("M6 14Q300 34 600 22T1194 14V82Q900 98 600 88T6 82z", "none", C.tinta, 6) +
    [16, 1184].map((x) => o(x, 24, 5, 5, C.susu, C.tinta, 3)).join("") +
    // Gambar gelas di spanduk.
    [[92, 0], [1108, 0]].map(([x]) => g(b("M-15 -14H15L11 16Q0 20 -11 16z", "#5B3420", C.tinta, 3.500) + lin("M15 -8q11 0 8 10t-11 8", 3.500) + samar(lin("M-5 -20q-4 -5 0 -9M5 -20q-4 -5 0 -9", 3, C.tinta), 0.8), x!, 42)).join("") +
    gelas(56, 346, 0.92) + kerupuk(1146, 118, 0.8, 14) + kerupuk(1116, 104, 0.55, -20) + kerupuk(780, 358, 0.62, 30) + g(r(-20, -7, 40, 14, 7, C.mint, C.tinta, 3.500), 416, 104, -28) + samar(o(0, 0, 0.01, 0.01, F.kayu, "", 0), 0),
  teks: [
    { isi: "WARUNG KOPI", x: 148, y: 29, w: 270, h: 32, huruf: "judul", ukuran: 33, warna: C.tomat, jarak: 2, putar: 1.5 },
    { isi: "{nama}", x: 460, y: 24, w: 320, h: 42, huruf: "judul", ukuran: 38, warna: C.tinta, warnaHati: C.tomat },
    { isi: "buka 24 jam", x: 800, y: 27, w: 250, h: 32, huruf: "judul", ukuran: 27, warna: C.tomat, jarak: 1, putar: -1.500 },
    { isi: "{hari}, {tanggal}", x: 440, y: 356, w: 320, h: 28, huruf: "tulisan", ukuran: 30, warna: "#5A3517" },
  ],
  merek: { x: 552, y: 74, w: 96, h: 12, warna: "#FFE0D6" },
} satisfies DataFrame;
