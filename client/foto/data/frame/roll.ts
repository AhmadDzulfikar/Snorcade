import { lin } from "../../../art/svg";
import { r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [52, 330, 608, 886];
const HITAM = "#1E1916";
const PUTIH = "#FFF9EC";
/** Lubang film benar-benar tembus, jadi siluetnya langsung kelihatan. */
const LUBANG = ulang(24, (i) => { const y = 16 + i * 49.4; return [13, 361].map((x) => `M${x} ${y + 5}q0 -5 5 -5h16q5 0 5 5v20q0 5 -5 5h-16q-5 0 -5 -5z`).join(""); });
export default {
  id: "roll", nama: "Roll Film", bentuk: "strip", urut: 4,
  foto: Y.map((y) => ({ x: 52, y, w: 296, h: 226, sudut: 5 })),
  bawah: () => `<path fill-rule="evenodd" fill="${HITAM}" d="M4 0H396V1200H4z${LUBANG}"/>` + samar(lin("M44 0V1200M356 0V1200", 1.500, "#6B5A48"), 0.8) + Y.map((y) => r(49, y - 3, 302, 232, 7, "#3A302A", "", 0)).join("") +
    // Nomor frame seperti di negatif film.
    samar([302, 580, 858].map((y) => lin(`M60 ${y}h14M326 ${y}h14`, 3, "#D9A441")).join(""), 0.9),
  atas: () => // Coretan tangan putih di pinggir foto.
    samar(lin("M64 72q-8 -10 2 -14q10 -2 10 10q0 14 -14 18M92 60l10 -8M96 74l13 -2M88 52l2 -12", 4, PUTIH), 0.95) + samar(lin("M318 536q-16 -10 -10 -20q7 -7 12 4q3 -13 13 -7q8 9 -15 23z", 4, PUTIH), 0.95) +
    samar(lin("M62 806q20 16 44 2M106 808l-3 -13M106 808l-13 3", 4, PUTIH), 0.95) + samar(lin("M296 1088q10 -16 20 0t20 0M300 1102q8 -10 14 0t16 0", 4, PUTIH), 0.95) + samar(lin("M300 72l6 12l13 2l-9 9l2 13l-12 -6l-12 6l2 -13l-9 -9l13 -2z", 3.500, PUTIH), 0.95),
  teks: [
    { isi: "{nama}", x: 60, y: 1116, w: 280, h: 52, huruf: "tulisan", ukuran: 50, warna: PUTIH, warnaHati: "#E2553D" },
    { isi: "{tanggal}", x: 200, y: 1168, w: 140, h: 22, huruf: "tulisan", ukuran: 23, warna: "#D9A441", rata: "kanan" },
    { isi: "{hari}", x: 60, y: 1168, w: 120, h: 22, huruf: "tulisan", ukuran: 23, warna: "#B9AB97", rata: "kiri" },
    { isi: "hari ini lucu", x: 82, y: 287, w: 236, h: 30, huruf: "tulisan", ukuran: 28, warna: PUTIH, putar: -1.500 },
    { isi: "jangan ditutupin mukanya", x: 82, y: 565, w: 236, h: 30, huruf: "tulisan", ukuran: 28, warna: PUTIH, putar: 1 },
    { isi: "satu lagi, satu lagi!", x: 82, y: 843, w: 236, h: 30, huruf: "tulisan", ukuran: 28, warna: PUTIH, putar: -1 },
  ],
  merek: { x: 150, y: 24, w: 100, h: 13, warna: "#D9A441" },
} satisfies DataFrame;
