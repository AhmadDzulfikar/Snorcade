import { C } from "../../../art/svg";
import { b, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

/** Sampul album dengan piringan hitam yang mengintip di belakangnya. */
export default {
  id: "album", nama: "Sampul Album", bentuk: "tunggal", urut: 16,
  foto: [{ x: 62, y: 184, w: 560, h: 560, sudut: 6 }],
  bawah: () => // Piringan hitam di kanan.
    o(548, 470, 246, 246, "#1E1B22", C.tinta, 6) + [214, 184, 154, 124].map((q) => `<circle cx="548" cy="470" r="${q}" fill="none" stroke="#3C3743" stroke-width="3"/>`).join("") + samar(b("M548 470L770 366A246 246 0 0 1 792 440z", "#FFFFFF", "", 0), 0.12) +
    r(6, 6, 690, 988, 14, C.mint, C.tinta, 6) + `<clipPath id="al"><rect x="9" y="9" width="684" height="982" rx="11"/></clipPath><g clip-path="url(#al)">` + ulang(6, (i) => o(110, 900, 90 + i * 74, 90 + i * 74, "none", i % 2 ? "#7CC4A5" : "#A6DEC6", 26)) + b("M9 9H693V156Q350 186 9 156z", C.tomat, C.tinta, 5) + "</g>" + r(52, 174, 580, 580, 11, C.tinta, "", 0),
  atas: () => r(62, 184, 560, 560, 6, "none", C.susu, 6) + r(56, 178, 572, 572, 10, "none", C.tinta, 6) +
    // Stiker bulat.
    g(b(ulang(36, (i) => { const a = (i * Math.PI) / 18; const q = i % 2 ? 66 : 74; return `${i ? "L" : "M"}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; }) + "z", C.kunyit, C.tinta, 5) + `<circle r="54" fill="none" stroke="${C.tinta}" stroke-width="2.500" stroke-dasharray="3 7" stroke-linecap="round"/>`, 604, 212, 12) +
    r(6, 6, 690, 988, 14, "none", C.tinta, 6),
  teks: [
    { isi: "KITA BERDUA", x: 44, y: 30, w: 520, h: 84, huruf: "judul", ukuran: 80, warna: C.susu, garis: { warna: C.tinta, tebal: 11 }, rata: "kiri", jarak: 1 },
    { isi: "side A, {hari}", x: 48, y: 118, w: 300, h: 26, huruf: "badan", ukuran: 21, warna: "#FFE0D6", rata: "kiri" },
    { isi: "LAGU", x: 560, y: 182, w: 96, h: 30, huruf: "judul", ukuran: 30, warna: C.tinta, putar: 12 },
    { isi: "CINTA", x: 553, y: 212, w: 96, h: 30, huruf: "judul", ukuran: 28, warna: C.tomat, putar: 12 },
    { isi: "{nama}", x: 40, y: 768, w: 620, h: 58, huruf: "judul", ukuran: 52, warna: C.tinta, warnaHati: C.tomat, rata: "kiri" },
    { isi: "1. Nungguin Kamu Online", x: 42, y: 832, w: 330, h: 28, huruf: "badan", ukuran: 22, warna: C.tinta, rata: "kiri" },
    { isi: "2. Suit Dulu Dong", x: 42, y: 862, w: 330, h: 28, huruf: "badan", ukuran: 22, warna: C.tinta, rata: "kiri" },
    { isi: "3. Foto Ulang, Aku Merem", x: 42, y: 892, w: 330, h: 28, huruf: "badan", ukuran: 22, warna: C.tinta, rata: "kiri" },
    { isi: "4. Gandengan di Karpet", x: 42, y: 922, w: 330, h: 28, huruf: "badan", ukuran: 22, warna: C.tinta, rata: "kiri" },
    { isi: "{tanggal}", x: 420, y: 926, w: 240, h: 26, huruf: "judul", ukuran: 23, warna: C.tinta, rata: "kanan" },
  ],
  merek: { x: 500, y: 956, w: 160, h: 18, warna: "#3F8C6E", rata: "kanan" },
} satisfies DataFrame;
