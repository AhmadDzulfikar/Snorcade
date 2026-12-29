import { C, lin } from "../../../art/svg";
import { b, bintang, g, hati, r, samar, ulang } from "../../seni/alat";
import type { DataFrame, KotakFoto } from "../frame";

const FOTO: KotakFoto[] = [{ x: 44, y: 176, w: 380, h: 300, putar: -3, sudut: 4 }, { x: 452, y: 150, w: 300, h: 260, putar: 4, sudut: 4 }, { x: 60, y: 482, w: 300, h: 228, putar: 3, sudut: 4 }, { x: 392, y: 436, w: 356, h: 280, putar: -2.5, sudut: 4 }];
const semburat = (x: number, y: number, R: number, f: string, n = 14, d = 0) => g(b(ulang(n * 2, (i) => { const a = (i * Math.PI) / n; const q = i % 2 ? R * 0.8 : R; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }) + "z", f, C.tinta, 4), x, y, d);
/** Sampul majalah remaja dengan judul buatan sendiri. */
export default {
  id: "majalah", nama: "Majalah Remaja", bentuk: "grid", urut: 12,
  foto: FOTO,
  bawah: () => // Halaman-halaman di belakang sampul.
    r(18, 14, 776, 780, 8, "#D9CFB8", C.tinta, 4) + r(12, 9, 776, 780, 8, "#EFE6D0", C.tinta, 4) + r(5, 4, 776, 780, 8, "#FFD35C", C.tinta, 5) + `<clipPath id="mj"><rect x="8" y="7" width="770" height="774" rx="6"/></clipPath><g clip-path="url(#mj)">` +
    samar(ulang(16, (i) => b(`M400 440L${400 + Math.cos((i / 16) * 6.283) * 800} ${440 + Math.sin((i / 16) * 6.283) * 800}L${400 + Math.cos(((i + 0.5) / 16) * 6.283) * 800} ${440 + Math.sin(((i + 0.5) / 16) * 6.283) * 800}z`, "#FFE28E", "", 0)), 0.9) + b("M0 0H790V128Q400 156 0 128z", C.tomat, C.tinta, 5) + "</g>" +
    FOTO.map((f) => g(r(-f.w / 2 - 11, -f.h / 2 - 11, f.w + 22, f.h + 22, 6, C.susu, C.tinta, 4), f.x + f.w / 2, f.y + f.h / 2, f.putar)).join(""),
  atas: () => // Stiker harga, selotip, dan coretan.
    semburat(92, 470, 58, C.mint, 13, -12) + semburat(716, 420, 44, C.permen, 12, 8) + g(r(-44, -13, 88, 26, 3, "#FFF6C9", C.tinta, 3), 236, 170, -8, 1, 'opacity=".92"') + g(r(-40, -12, 80, 24, 3, "#FFF6C9", C.tinta, 3), 610, 140, 10, 1, 'opacity=".92"') +
    hati(424, 168, 0.8, C.tomat, 10) + bintang(764, 728, 22, C.kunyit, 14) + bintang(30, 742, 17, C.permen, -10) + samar(lin("M376 744q26 -12 30 -30M406 714l-11 5M406 714l5 11", 5), 1) + r(5, 4, 776, 780, 8, "none", C.tinta, 5),
  teks: [
    { isi: "KASMARAN!", x: 34, y: 22, w: 560, h: 92, huruf: "judul", ukuran: 84, warna: C.susu, garis: { warna: C.tinta, tebal: 12 }, jarak: 2 },
    { isi: "edisi {hari}", x: 616, y: 26, w: 150, h: 30, huruf: "badan", ukuran: 20, warna: "#FFE7B8" },
    { isi: "{tanggal}", x: 616, y: 54, w: 150, h: 34, huruf: "judul", ukuran: 25, warna: C.kunyit },
    { isi: "Rp 2 rb!", x: 46, y: 446, w: 92, h: 48, huruf: "judul", ukuran: 26, warna: C.tinta, putar: -12 },
    { isi: "HOT!", x: 686, y: 402, w: 60, h: 36, huruf: "judul", ukuran: 25, warna: C.tomat, putar: 8 },
    { isi: "{nama}", x: 88, y: 734, w: 380, h: 48, huruf: "judul", ukuran: 44, warna: C.tinta, warnaHati: C.tomat, garis: { warna: C.susu, tebal: 9 }, rata: "kiri" },
    { isi: "Eksklusif: rahasia tetap lucu", x: 470, y: 732, w: 262, h: 38, huruf: "badan", ukuran: 19, warna: C.tinta, rata: "kanan" },
  ],
  merek: { x: 616, y: 92, w: 150, h: 18, warna: "#FFD0C6" },
} satisfies DataFrame;
