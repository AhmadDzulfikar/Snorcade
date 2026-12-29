import { C, lin } from "../../../art/svg";
import { nilKecil } from "../../seni/mulut";
import { b, bintang, bunga, g, hati, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame, KotakFoto } from "../frame";

const FOTO: KotakFoto[] = [{ x: 96, y: 78, w: 312, h: 258, putar: -2.5, sudut: 3 }, { x: 440, y: 62, w: 312, h: 258, putar: 2, sudut: 3 }, { x: 104, y: 372, w: 312, h: 258, putar: 1.8, sudut: 3 }, { x: 446, y: 356, w: 312, h: 258, putar: -2.2, sudut: 3 }];
const TINTA_BIRU = "#3557A5";
const selotip = (x: number, y: number, d: number, f: string) => g(`<path d="M-42 -13L-37 -8L-42 -3L-37 2L-42 7L-38 13H38L42 7L37 2L42 -3L37 -8L42 -13z" fill="${f}" opacity=".82"/>` + samar(lin("M-28 -13V13M-14 -13V13M0 -13V13M14 -13V13M28 -13V13", 4, "#FFFFFF"), 0.35), x, y, d);
/** Stiker: gambar dengan pinggiran putih tebal. */
const stiker = (isi: string, x: number, y: number, d: number, s: number) => g(`<g stroke-linejoin="round">${isi}</g>`, x, y, d, s);
export default {
  id: "buku", nama: "Stiker Buku Tulis", bentuk: "grid", urut: 13,
  foto: FOTO,
  bawah: () => r(4, 4, 792, 792, 20, "#FFFDF4", C.tinta, 6) + `<clipPath id="bk"><rect x="7" y="7" width="786" height="786" rx="17"/></clipPath><g clip-path="url(#bk)">` + ulang(21, (i) => lin(`M7 ${58 + i * 36}H793`, 2.500, "#BBD3E6")) + lin("M72 7V793M78 7V793", 2.500, "#E99A9A") + "</g>" +
    // Lubang kertas binder.
    ulang(6, (i) => o(38, 84 + i * 127, 13, 13, "#5B6B75", C.tinta, 4)) +
    FOTO.map((f) => g(r(-f.w / 2 - 9, -f.h / 2 - 9, f.w + 18, f.h + 18, 4, C.susu, C.tinta, 4), f.x + f.w / 2, f.y + f.h / 2, f.putar)).join(""),
  atas: () => selotip(250, 70, -5, C.permen) + selotip(600, 52, 6, C.mint) + selotip(262, 362, 6, C.kunyit) + selotip(604, 350, -7, "#9CC3EA") +
    // Coretan pulpen.
    samar(lin("M424 84q-12 16 4 26t-2 26q-10 14 4 24M762 336q-14 6 -8 18t-10 16", 4, TINTA_BIRU), 0.9) + samar(lin("M96 652q20 -8 40 0t40 0t40 0t40 0", 4, TINTA_BIRU), 0.9) + samar(lin("M738 640q-22 34 -58 30M680 670l12 -12M680 670l14 7", 4, TINTA_BIRU), 0.9) + samar(lin("M428 640l7 14l15 2l-11 11l3 15l-14 -7l-14 7l3 -15l-11 -11l15 -2z", 3.500, TINTA_BIRU), 0.9) +
    // Stiker hewan Snorcade, dengan pinggiran putih.
    stiker(`<g stroke="${C.susu}" stroke-width="1">${o(0, 22, 78, 86, C.susu, C.susu, 10)}</g>` + nilKecil(0, 0, 0.98, { mata: "senang" }), 706, 700, 8, 0.72) +
    stiker(o(0, 6, 66, 60, C.susu, C.susu, 10) + o(-26, -30, 21, 21, C.mint) + o(26, -30, 21, 21, C.mint) + b("M0 -30C38 -30 56 -8 56 18C56 46 34 56 0 56S-56 46 -56 18C-56 -8 -38 -30 0 -30z", C.mint) + o(-26, -30, 11, 11, C.susu, C.tinta, 3) + o(26, -30, 11, 11, C.susu, C.tinta, 3) + o(-24, -28, 5, 6, C.tinta, "", 0) + o(28, -28, 5, 6, C.tinta, "", 0) + lin("M-20 8q20 16 40 0", 5) + o(-38, 6, 8, 6, C.permen, "", 0) + o(38, 6, 8, 6, C.permen, "", 0), 428, 348, -10, 0.62) +
    bunga(100, 348, 1.1, C.permen) + hati(768, 60, 0.75, C.tomat, 16) + bintang(422, 40, 17, C.kunyit, 10) + bintang(92, 62, 14, C.permen, -12),
  teks: [
    { isi: "{nama}", x: 100, y: 672, w: 500, h: 66, huruf: "tulisan", ukuran: 66, warna: TINTA_BIRU, warnaHati: C.tomat, rata: "kiri" },
    { isi: "{hari}, {tanggal}", x: 104, y: 738, w: 360, h: 34, huruf: "tulisan", ukuran: 34, warna: C.abu, rata: "kiri" },
  ],
  merek: { x: 480, y: 762, w: 130, h: 17, warna: "#A9BCCB" },
} satisfies DataFrame;
