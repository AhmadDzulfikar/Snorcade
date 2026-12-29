import { C, lin } from "../../../art/svg";
import { b, bintang, F, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const X = [84, 436, 788];
const BADAN = "#2F6B7E";
/** Tiga foto menjadi tiga jendela gerbong yang lewat di malam hari. */
export default {
  id: "kereta", nama: "Kereta Malam", bentuk: "lebar", urut: 8,
  foto: X.map((x) => ({ x, y: 88, w: 328, h: 218, sudut: 26 })),
  bawah: () => r(2, 2, 1196, 396, 30, F.malam) + `<clipPath id="k"><rect x="4" y="4" width="1192" height="392" rx="28"/></clipPath><g clip-path="url(#k)">` +
    samar(ulang(26, (i) => o(30 + ((i * 197) % 1150), 10 + ((i * 53) % 44), 2.500, 2.500, C.krem, "", 0)), 0.9) +
    // Bukit dan rel.
    b("M0 372Q180 300 380 350T760 340T1200 330V400H0z", "#14203A", "", 0) + r(-10, 374, 1220, 9, 2, "#8A6A4B", C.tinta, 3) + ulang(26, (i) => r(8 + i * 47, 384, 24, 12, 2, "#5E4632", "", 0)) +
    // Badan gerbong.
    b("M36 354V96Q36 40 100 38H1100Q1164 40 1164 96V354z", BADAN) + b("M58 40Q70 14 110 14H1090Q1130 14 1142 40z", C.karpet) +
    b("M38 318H1162V338H38z", C.kunyit, C.tinta, 3) + lin("M52 62H1148", 4, "#4E8FA2") +
    ulang(4, (i) => g(o(0, 0, 21, 21, "#46515C") + o(0, 0, 8, 8, C.kunyit, C.tinta, 3), [150, 226, 974, 1050][i]!, 360)) +
    // Bingkai jendela.
    X.map((x) => r(x - 11, 77, 350, 240, 36, C.krem)).join("") + "</g>",
  atas: () => X.map((x) => r(x, 88, 328, 218, 26, "none") + lin(`M${x + 14} 292h300`, 0.01)).join("") +
    // Tirai kecil di sudut jendela, di luar daerah muka.
    X.map((x) => b(`M${x + 2} 104Q${x + 2} 90 ${x + 26} 90H${x + 66}Q${x + 44} 112 ${x + 22} 116Q${x + 12} 134 ${x + 2} 150z`, C.tomat, C.tinta, 3) + b(`M${x + 326} 104Q${x + 326} 90 ${x + 302} 90H${x + 262}Q${x + 284} 112 ${x + 306} 116Q${x + 316} 134 ${x + 326} 150z`, C.tomat, C.tinta, 3)).join("") +
    // Bulan ikut naik kereta di pojok.
    g(b("M10 -30A32 32 0 1 0 30 14A26 26 0 1 1 10 -30z", C.kunyit), 1150, 44) + bintang(1098, 24, 10, C.krem, 10, 3) + bintang(40, 30, 11, C.krem, -12, 3) +
    // Papan tujuan.
    r(330, 6, 540, 62, 16, C.tinta) + r(338, 14, 524, 46, 10, "#22414F", "", 0) + o(356, 37, 5, 5, C.kunyit, "", 0) + o(844, 37, 5, 5, C.kunyit, "", 0),
  teks: [
    { isi: "{nama}", x: 372, y: 14, w: 456, h: 46, huruf: "judul", ukuran: 38, warna: C.kunyit, warnaHati: "#FF8A73", jarak: 1 },
    { isi: "{tanggal}", x: 440, y: 319, w: 320, h: 19, huruf: "badan", ukuran: 17, warna: C.tinta, besar: true },
  ],
  merek: { x: 1010, y: 317, w: 130, h: 17, warna: C.tinta, rata: "kanan" },
} satisfies DataFrame;
