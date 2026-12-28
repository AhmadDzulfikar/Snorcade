import { C, lin } from "../../../art/svg";
import { b, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame, KotakFoto } from "../frame";

const FOTO: KotakFoto[] = [{ x: 62, y: 74, w: 372, h: 288, sudut: 34 }, { x: 456, y: 74, w: 282, h: 288, sudut: 34 }, { x: 62, y: 384, w: 282, h: 288, sudut: 34 }, { x: 366, y: 384, w: 372, h: 288, sudut: 34 }];
/** Sosis yang ujungnya dibelah jadi kaki gurita. */
const gurita = (x: number, y: number, s: number, d = 0) => g(b("M-24 4C-24 -38 24 -38 24 4L30 28q-8 6 -12 -4q-5 12 -12 0q-6 10 -12 0q-7 12 -12 0q-4 10 -12 4z", "#D9583F") + o(-9, -8, 3, 4, C.tinta, "", 0) + o(9, -8, 3, 4, C.tinta, "", 0) + lin("M-5 2q5 5 10 0", 3) + samar(lin("M-14 -18q6 -8 14 -8", 4, "#FFFFFF"), 0.6), x, y, d, s);
/** Nasi kepal berkuping. */
const nasi = (x: number, y: number, s: number, d = 0) => g(o(-22, -24, 11, 12, C.susu) + o(22, -24, 11, 12, C.susu) + b("M-38 6C-38 -40 38 -40 38 6Q38 30 0 30T-38 6z", C.susu) + b("M-20 30V14H20V30Q0 34 -20 30z", "#2E4A3C") + o(-12, -4, 3, 4, C.tinta, "", 0) + o(12, -4, 3, 4, C.tinta, "", 0) + o(-22, 4, 6, 4, C.permen, "", 0) + o(22, 4, 6, 4, C.permen, "", 0) + lin("M-4 4q4 4 8 0", 3), x, y, d, s);
const wortel = (x: number, y: number, s: number, d = 0) => g(ulang(5, (i) => g(o(0, -10, 8, 10, "#F08A3C", C.tinta, 3), 0, 0, i * 72)) + o(0, 0, 6, 6, C.kunyit, C.tinta, 3), x, y, d, s);
const selada = (x: number, y: number, s: number, d = 0) => g(b("M-50 14q-14 -14 2 -22q-6 -18 14 -18q4 -16 22 -8q14 -14 26 2q18 -4 18 12q18 2 12 18q8 12 -6 18z", "#7CC07A") + lin("M-30 6q14 -14 26 -12M6 -2q10 -8 22 -2", 3, "#4E9455"), x, y, d, s);
export default {
  id: "bekal", nama: "Kotak Bekal", bentuk: "grid", urut: 11,
  foto: FOTO,
  bawah: () => // Pegangan dan pengunci di luar kotak.
    b("M270 34Q270 4 310 4H490Q530 4 530 34", "none", C.tinta, 24) + b("M270 34Q270 4 310 4H490Q530 4 530 34", "none", C.kunyit, 15) +
    r(20, 26, 760, 752, 84, C.tomat) + r(38, 44, 724, 650, 66, "#E8674F") + r(46, 52, 708, 634, 60, "#FBE3C0") +
    r(6, 330, 34, 120, 14, C.kunyit) + r(760, 330, 34, 120, 14, C.kunyit) +
    FOTO.map((f) => r(f.x - 7, f.y - 7, f.w + 14, f.h + 14, 41, C.tinta, "", 0)).join(""),
  atas: () => FOTO.map((f) => r(f.x, f.y, f.w, f.h, 34, "none")).join("") +
    selada(445, 376, 0.8, -8) + gurita(414, 366, 1.05, -10) + nasi(82, 660, 0.98, -8) + wortel(742, 88, 1.25) + wortel(716, 60, 0.9, 20) + gurita(728, 664, 0.95, 12) + selada(70, 76, 0.62, -30) + wortel(52, 104, 0.8),
  teks: [
    { isi: "{nama}", x: 150, y: 696, w: 500, h: 50, huruf: "judul", ukuran: 44, warna: "#FFFFFF", warnaHati: C.kunyit, garis: { warna: C.tinta, tebal: 8 } },
    { isi: "{tanggal}", x: 280, y: 746, w: 240, h: 24, huruf: "badan", ukuran: 19, warna: "#FFE9DC" },
  ],
  merek: { x: 590, y: 748, w: 110, h: 18, warna: "#FFD3C7", rata: "kanan" },
} satisfies DataFrame;
