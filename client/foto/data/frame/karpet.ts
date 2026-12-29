import { C, lin } from "../../../art/svg";
import { benih, bintang, g, koinHewan, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const Y = [118, 362, 606, 850];
/** Karpet lobby dengan papan skor di atas dan koin besar di sudut-sudutnya. */
export default {
  id: "karpet", nama: "Karpet Arcade", bentuk: "strip", urut: 0,
  foto: Y.map((y) => ({ x: 46, y, w: 308, h: 230, sudut: 16 })),
  bawah: () => {
    const a = benih(11);
    const W = [C.kunyit, C.mint, C.permen];
    const coret = [(f: string) => `<path d="M-15 11L0 -15L15 11z" fill="${f}"/>`, (f: string) => lin("M-20 4q7 -14 14 0t14 0t14 0", 7, f), (f: string) => `<circle r="8" fill="${f}"/>`, (f: string) => `<circle r="12" fill="none" stroke="${f}" stroke-width="7"/>`, (f: string) => lin("M-14 8L-4 -8L4 8L14 -8", 7, f), (f: string) => lin("M-14 0H14", 8, f)];
    return r(3, 3, 394, 1194, 34, C.karpet, C.tinta, 6) + `<clipPath id="kr"><rect x="6" y="6" width="388" height="1188" rx="31"/></clipPath><g clip-path="url(#kr)" opacity=".62">` +
      ulang(84, (i) => g(coret[Math.floor(a() * 6)]!(W[i % 3]!), 14 + (i % 6) * 74 + a() * 34, 16 + Math.floor(i / 6) * 86 + a() * 40, a() * 360)) + "</g>" +
      Y.map((y) => r(38, y - 8, 324, 246, 23, C.tinta, "", 0)).join("");
  },
  atas: () => Y.map((y, i) => r(46, y, 308, 230, 16, "none", [C.kunyit, C.mint, C.permen, C.tomat][i]!, 7) + r(41.5, y - 4.500, 317, 239, 20, "none")).join("") +
    // Papan skor.
    r(34, 18, 332, 84, 20, "#C98A4B", C.tinta, 6) + r(46, 29, 308, 62, 12, "#10242E", C.tinta, 4) + samar(ulang(15, (i) => ulang(3, (j) => o(60 + i * 20, 42 + j * 18, 2, 2, "#2F4B57", "", 0))), 0.9) + o(24, 60, 9, 9, C.tomat) + o(376, 60, 9, 9, C.tomat) +
    koinHewan(30, 356, 37, "katak", -14, 5) + koinHewan(372, 604, 40, "kudanil", 12, 5) + koinHewan(34, 1092, 44, "kura", -10, 5) + koinHewan(366, 1094, 33, "katak", 16, 5) + bintang(368, 350, 20, C.kunyit, 14, 5) + bintang(30, 842, 16, C.permen, -10, 5),
  teks: [
    { isi: "{nama}", x: 58, y: 34, w: 284, h: 52, huruf: "judul", ukuran: 42, warna: C.kunyit, warnaHati: "#FF7A61", jarak: 1 },
    { isi: "{tanggal}", x: 100, y: 1102, w: 200, h: 44, huruf: "judul", ukuran: 32, warna: C.krem, garis: { warna: C.tinta, tebal: 8 } },
  ],
  merek: { x: 130, y: 1152, w: 140, h: 22, warna: C.mint, garis: { warna: C.karpet, tebal: 12 } },
} satisfies DataFrame;
