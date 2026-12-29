import { C, lin } from "../../../art/svg";
import { b, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataFrame } from "../frame";

const X = [70, 430, 790];
/** Kart kecil dilihat dari samping, dikemudikan hewan. */
const kart = (x: number, y: number, s: number, warna: string, hewan: "katak" | "kudanil", d = 0) => g(samar(o(0, 30, 62, 7, C.tinta, "", 0), 0.28) + b("M-18 -8q-2 -26 18 -28q20 2 18 28z", hewan === "katak" ? C.mint : C.permen) + (hewan === "katak" ? o(-9, -34, 9, 9, C.mint) + o(10, -34, 9, 9, C.mint) + o(-8, -34, 3, 4, C.tinta, "", 0) + o(11, -34, 3, 4, C.tinta, "", 0) : o(-13, -34, 6, 7, C.permen) + o(12, -34, 6, 7, C.permen) + o(-5, -24, 3, 4, C.tinta, "", 0) + o(9, -24, 3, 4, C.tinta, "", 0)) + b("M-58 14Q-56 -6 -34 -8H22Q50 -6 62 14V20H-58z", warna) + b("M-46 -8L-56 -24H-40L-30 -8z", warna) + lin("M-20 6H18", 4, C.susu) + [-34, 38].map((q) => o(q, 20, 15, 15, "#3B4852") + o(q, 20, 6, 6, C.kunyit, C.tinta, 3)).join("") + samar(lin("M-76 4h-18M-72 16h-28M-78 -8h-12", 4, C.susu), 0.9), x, y, d, s);
export default {
  id: "arena", nama: "Arena Tempurung", bentuk: "lebar", urut: 7,
  foto: X.map((x) => ({ x, y: 62, w: 340, h: 238, sudut: 14 })),
  bawah: () => // Aspal, lalu tepi lintasan merah dan krem.
    r(3, 3, 1194, 394, 58, "#4A5A64", C.tinta, 6) + `<clipPath id="ar"><rect x="6" y="6" width="1188" height="388" rx="55"/></clipPath><g clip-path="url(#ar)"><rect x="17" y="17" width="1166" height="366" rx="44" fill="none" stroke="${C.krem}" stroke-width="22"/><rect x="17" y="17" width="1166" height="366" rx="44" fill="none" stroke="${C.tomat}" stroke-width="22" stroke-dasharray="44 44"/></g>` +
    `<rect x="28.500" y="28.500" width="1143" height="343" rx="33" fill="none" stroke="${C.tinta}" stroke-width="5"/>` + samar(ulang(13, (i) => r(60 + i * 86, 336, 46, 7, 3, C.krem, "", 0)), 0.55) + X.map((x) => r(x - 8, 54, 356, 254, 21, C.tinta, "", 0)).join(""),
  atas: () => X.map((x) => r(x, 62, 340, 238, 14, "none", C.susu, 5) + r(x - 4.500, 57.500, 349, 247, 18, "none")).join("") +
    // Bendera finish membawa nama.
    lin("M388 308V392M812 308V392", 11) + lin("M388 308V392M812 308V392", 4, C.kunyit) + b("M386 316Q500 304 600 314T814 314V374Q700 384 600 374T386 376z", C.susu, C.tinta, 5) +
    `<clipPath id="fn"><path d="M386 316Q500 304 600 314T814 314V374Q700 384 600 374T386 376z"/></clipPath><g clip-path="url(#fn)">${ulang(8, (i) => ulang(2, (j) => ((i + j) % 2 ? "" : `<rect x="${388 + i * 11}" y="${302 + j * 0}" width="11" height="11" fill="${C.tinta}"/>`)))}${[0, 1].map((q) => ulang(3, (i) => ulang(8, (j) => ((i + j) % 2 ? "" : `<rect x="${(q ? 778 : 386) + i * 12}" y="${304 + j * 12}" width="12" height="12" fill="${C.tinta}"/>`)))).join("")}</g>` + b("M386 316Q500 304 600 314T814 314V374Q700 384 600 374T386 376z", "none", C.tinta, 5) +
    kart(238, 336, 0.95, C.tomat, "katak", -2) + kart(1000, 336, 0.95, "#5B8FD6", "kudanil", 2) +
    // Papan panah tikungan di sudut.
    [[52, 44, -12], [1148, 44, 12]].map(([x, y, d]) => g(r(-24, -15, 48, 30, 7, C.kunyit) + lin(d! < 0 ? "M-8 -7l-7 7l7 7M7 -7l-7 7l7 7" : "M8 -7l7 7l-7 7M-7 -7l7 7l-7 7", 4), x!, y!, d)).join(""),
  teks: [
    { isi: "{nama}", x: 432, y: 316, w: 336, h: 40, huruf: "judul", ukuran: 36, warna: C.tinta, warnaHati: C.tomat },
    { isi: "Finish {tanggal}", x: 470, y: 350, w: 260, h: 19, huruf: "badan", ukuran: 15, warna: C.abu },
  ],
  merek: { x: 540, y: 38, w: 120, h: 13, warna: C.krem },
} satisfies DataFrame;
