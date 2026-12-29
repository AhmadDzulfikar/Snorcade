import { C, lin } from "../../../art/svg";
import { b, bintang, g, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [96, 356, 616, 876];
const KREM = "#FBE8BE";
/** Tepi bergerigi seperti tiket gulungan: setengah lingkaran digigit di kiri dan kanan. */
const TEPI = (() => { const n = 30, l = 1180 / n; return `M14 10H386${ulang(n, () => `q-13 ${l / 2} 0 ${l}`)}H14${ulang(n, () => `q13 ${-l / 2} 0 ${-l}`)}z`; })();
export default {
  id: "tiket", nama: "Tiket Bioskop", bentuk: "strip", urut: 2,
  foto: Y.map((y) => ({ x: 52, y, w: 296, h: 218, sudut: 6 })),
  bawah: () => b(TEPI, KREM, C.tinta, 5) + r(34, 24, 332, 1152, 10, "none", C.tomat, 4) + r(40, 30, 320, 1140, 7, "none", C.tomat, 1.500) +
    r(40, 30, 320, 52, 7, C.tomat, "", 0) + Y.map((y) => r(46, y - 6, 308, 230, 9, C.tinta, "", 0)).join("") +
    // Garis sobekan di antara foto.
    [337, 597, 857].map((y) => `<path d="M20 ${y}H380" stroke="${C.tinta}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/>`).join("") + r(40, 1108, 320, 62, 7, C.tomat, "", 0),
  atas: () => bintang(64, 56, 15, C.kunyit, 0, 4) + bintang(336, 56, 15, C.kunyit, 0, 4) +
    // Gulungan film dan popcorn kecil menempel di pinggir.
    g(b("M-22 -8L-16 34H16L22 -8z", C.susu) + b("M-12 -8L-9 34H-2V-8zM6 -8V34H11L15 -8z", C.tomat, "", 0) + b("M-26 -6q-8 -16 8 -18q2 -16 18 -12q14 -10 20 4q18 0 10 20q2 8 -6 8H-20q-6 0 -6 -2z", C.kunyit) + samar(lin("M-12 -14q4 -6 10 -4M6 -18q6 -2 8 4", 3, "#FFF6D8"), 0.9), 354, 1090, 12) +
    // Kode batang di bawah.
    ulang(22, (i) => `<rect x="${58 + i * 5.6}" y="1122" width="${[2, 3.500, 1.500, 4][(i * 7) % 4]}" height="34" fill="${C.susu}"/>`),
  teks: [
    { isi: "{nama}", x: 84, y: 34, w: 232, h: 44, huruf: "judul", ukuran: 33, warna: C.susu, warnaHati: C.kunyit },
    { isi: "Kursi {nomor}", x: 192, y: 1116, w: 130, h: 30, huruf: "judul", ukuran: 23, warna: C.susu, rata: "kiri" },
    { isi: "{tanggal}", x: 192, y: 1143, w: 130, h: 20, huruf: "badan", ukuran: 16, warna: "#FFE0D6", rata: "kiri" },
  ],
  merek: { x: 56, y: 1157, w: 126, h: 11, warna: "#FFD3C7" },
} satisfies DataFrame;
