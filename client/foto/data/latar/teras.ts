import { C, lin } from "../../../art/svg";
import { b, benih, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataLatar } from "../latar";

const GARIS = "#2C4453";
const daun = (x: number, y: number, s: number, n: number, warna: string, garis = GARIS) => g(ulang(n, (i) => { const a = -150 + (i * 300) / (n - 1) - 0; return g(b("M0 0Q-20 -46 0 -104Q20 -46 0 0z", warna, garis, 3.5) + samar(lin("M0 -8V-88", 2.5, garis), 0.5), 0, 0, a * 0.42); }), x, y, 0, s);
export default {
  id: "teras", nama: "Teras Hujan", kategori: "ilustrasi", urut: 20,
  cahaya: { arah: [0.55, -0.85], warna: [1, 0.86, 0.62], terang: 0.62 },
  belakang: () => {
    const a = benih(5);
    return `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5D7C8C"/><stop offset="1" stop-color="#9DB9BC"/></linearGradient></defs><rect width="1280" height="720" fill="url(#t)"/>` +
      // Kebun yang samar karena hujan.
      samar(o(180, 470, 250, 170, "#5F8F86", "", 0) + o(520, 500, 240, 130, "#6C9C8D", "", 0) + o(860, 470, 260, 170, "#5B8A84", "", 0) + o(1160, 480, 230, 180, "#699889", "", 0), 0.95) +
      samar(r(-10, 520, 1300, 100, 0, "#7FAE93", "", 0), 1) +
      // Pagar rendah di kejauhan.
      ulang(17, (i) => r(-10 + i * 80, 470, 22, 92, 8, "#A9C3BE", "#5D7C8C", 3)) + r(-10, 494, 1300, 13, 4, "#A9C3BE", "#5D7C8C", 3) +
      // Hujan.
      samar(ulang(110, () => { const x = a() * 1320 - 20, y = a() * 600 - 20, l = 24 + a() * 34; return lin(`M${x.toFixed(0)} ${y.toFixed(0)}l${(-l * 0.18).toFixed(0)} ${l.toFixed(0)}`, 2.5, "#E3F0F2"); }), 0.55) +
      samar(ulang(14, (i) => o(40 + i * 92, 566 + ((i * 29) % 34), 26, 5, "none", "#E3F0F2", 2.5)), 0.7);
  },
  tengah: () => // Atap teras, tiang kayu, dan lampu kuning.
    b("M-20 -20H1300V66H-20z", "#A8653C", GARIS, 5) + ulang(14, (i) => lin(`M${i * 100 - 10} -10V62`, 3, "#7E4727")) + b("M-20 60H1300V88H-20z", "#C98A4B", GARIS, 5) +
    ulang(26, (i) => b(`M${-14 + i * 51} 88h46v14q-23 20 -46 0z`, i % 2 ? "#D0603F" : "#E0744E", GARIS, 3.5)) +
    [70, 1156].map((x) => r(x, 88, 54, 560, 6, "#B9783F", GARIS, 5) + r(x - 12, 88, 78, 26, 6, "#C98A4B", GARIS, 5) + samar(lin(`M${x + 16} 130V600`, 4, "#8A5A33"), 0.6)).join("") +
    // Lampu gantung dan pendarnya.
    `<defs><radialGradient id="l"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".95"/><stop offset=".35" stop-color="#FFD67A" stop-opacity=".4"/><stop offset="1" stop-color="#FFD67A" stop-opacity="0"/></radialGradient></defs>` +
    `<circle cx="930" cy="196" r="230" fill="url(#l)"/>` + lin("M930 88V146", 5, GARIS) + b("M890 186Q890 144 930 144T970 186z", "#2F6B7E", GARIS, 5) + o(930, 192, 20, 17, "#FFF1B8", GARIS, 4) +
    // Lantai teras.
    b("M-20 612H1300V740H-20z", "#C48A58", GARIS, 5) + ulang(4, (i) => samar(lin(`M-10 ${636 + i * 24}H1290`, 3, "#96622F"), 0.6)) + ulang(9, (i) => samar(lin(`M${60 + i * 150 + (i % 2) * 40} ${614 + (i % 3) * 24}v22`, 3, "#96622F"), 0.6)),
  depan: () => // Meja kecil dengan dua gelas teh, dan daun pot di pinggir.
    r(944, 640, 230, 26, 10, "#8A5A33", C.tinta, 5) + lin("M976 666L962 730M1142 666L1156 730", 13, C.tinta) + lin("M976 666L962 730M1142 666L1156 730", 6, "#8A5A33") +
    [1000, 1092].map((x) => b(`M${x - 25} 588H${x + 25}L${x + 19} 640H${x - 19}z`, "#E5A24A", C.tinta, 4.5) + b(`M${x - 24} 594H${x + 24}`, "none", "#FFE9C2", 5) + samar(lin(`M${x - 8} 574q-9 -12 0 -22t0 -22M${x + 10} 574q-9 -12 0 -22t0 -22`, 4, "#FFFFFF"), 0.75)).join("") +
    daun(58, 736, 1.5, 7, "#5FA07A", C.tinta) + daun(1262, 748, 1.35, 6, "#6BAE86", C.tinta) + b("M6 700H118L104 740H20z", "#D0603F", C.tinta, 5),
} satisfies DataLatar;
