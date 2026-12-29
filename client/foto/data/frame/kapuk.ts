import { bayangan, C, lin } from "../../../art/svg";
import { awan, b, bunga, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [84, 344, 604, 864];
const LANGIT = "#BFE3EF";
/** Tepinya gumpalan kapuk yang tidak rata. */
const TEPI = (() => {
  const kanan = [[384, 60], [392, 130], [380, 200], [394, 268], [382, 340], [393, 410], [380, 480], [394, 552], [381, 622], [393, 694], [380, 764], [394, 836], [382, 906], [393, 976], [381, 1046], [388, 1112]];
  const s = (p: number[][]) => p.map(([x, y], i) => { const [px, py] = i ? p[i - 1]! : [330, 14]; return `Q${Math.max(px!, x!) + 22} ${(py! + y!) / 2} ${x! - 10} ${y}`; }).join("");
  const kiri = [...kanan].reverse().map(([x, y]) => [400 - x!, y! + 6]);
  const k = kiri.map(([x, y], i) => { const [px, py] = i ? kiri[i - 1]! : [70, 1186]; return `Q${Math.min(px!, x!) - 22} ${(py! + y!) / 2} ${x! + 10} ${y}`; }).join("");
  return `M70 14Q110 -14 150 12Q200 -16 250 12Q296 -14 330 14${s(kanan)}Q372 1176 330 1184Q290 1210 244 1186Q200 1212 154 1186Q110 1208 70 1186${k}Q28 28 70 14z`;
})();
const kelinci = (x: number, y: number, s: number, d = 0, warna: string = C.susu) => g(b("M-16 -18Q-30 -72 -12 -76Q4 -74 -2 -20z", warna) + b("M16 -18Q30 -72 12 -76Q-4 -74 2 -20z", warna) + b("M-14 -26Q-22 -62 -12 -65Q-4 -62 -6 -26z", C.permen, "", 0) + b("M14 -26Q22 -62 12 -65Q4 -62 6 -26z", C.permen, "", 0) + o(0, 4, 32, 28, warna) + o(-12, 2, 3.500, 5, C.tinta, "", 0) + o(12, 2, 3.500, 5, C.tinta, "", 0) + o(-21, 12, 6, 4, C.permen, "", 0) + o(21, 12, 6, 4, C.permen, "", 0) + b("M-4 9h8l-4 5z", "#E8748C", C.tinta, 2.500) + lin("M0 14v3M-6 19q6 4 12 0", 2.500), x, y, d, s);
export default {
  id: "kapuk", nama: "Taman Kapuk", bentuk: "strip", urut: 3,
  foto: Y.map((y) => ({ x: 56, y, w: 288, h: 222, sudut: 26 })),
  bawah: () => b(TEPI, C.susu, C.tinta, 5) + r(36, 58, 328, 1056, 44, LANGIT, "", 0) + samar(awan(70, 330, 0.7, C.susu, "", 0) + awan(336, 590, 0.8, C.susu, "", 0) + awan(80, 850, 0.75, C.susu, "", 0), 0.95) +
    // Rumput di bawah.
    b("M36 1060Q120 1020 200 1050T364 1046V1090Q364 1114 340 1114H60Q36 1114 36 1090z", "#A5D98F", "", 0) +
    // Kelinci mengintip dari belakang foto.
    kelinci(98, 72, 0.74, -8) + kelinci(322, 356, 0.72, 10, "#F6DCC8") + kelinci(80, 616, 0.7, -12, "#F6DCC8") + kelinci(320, 876, 0.72, 8) +
    Y.map((y) => r(49, y - 7, 302, 236, 33, C.tinta, "", 0)).join("") + bayangan(200, 1112, 0.01, 0.01),
  atas: () => Y.map((y) => r(56, y, 288, 222, 26, "none", C.susu, 5) + r(51.5, y - 4.500, 297, 231, 30, "none")).join("") +
    bunga(348, 106, 0.95, C.permen) + bunga(330, 82, 0.62, C.kunyit, C.tomat) + bunga(52, 552, 0.9, C.kunyit, C.tomat) + bunga(350, 812, 0.95, "#C9B2E6") + bunga(50, 1080, 1.05, C.permen) + bunga(78, 1096, 0.7, C.susu) + bunga(352, 1082, 1.05, C.kunyit, C.tomat) + bunga(324, 1098, 0.7, C.permen) +
    ulang(3, (i) => g(b("M0 0Q-10 -16 -20 -4Q-14 6 0 0Q10 -16 20 -4Q14 6 0 0z", [C.kunyit, C.permen, C.mint][i]!, C.tinta, 3) + lin("M0 -5V6", 3), [54, 346, 60][i]!, [322, 566, 838][i]!, [-20, 16, 12][i]!)),
  teks: [
    { isi: "{nama}", x: 92, y: 1090, w: 216, h: 50, huruf: "judul", ukuran: 42, warna: C.tinta, warnaHati: C.tomat, garis: { warna: C.susu, tebal: 9 } },
    { isi: "{tanggal}", x: 120, y: 1138, w: 160, h: 24, huruf: "badan", ukuran: 19, warna: C.abu },
  ],
  merek: { x: 140, y: 1163, w: 120, h: 14, warna: "#9FB4BE" },
} satisfies DataFrame;
