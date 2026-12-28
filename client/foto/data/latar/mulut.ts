import { C, lin } from "../../../art/svg";
import { b, F, g, o, samar, ulang } from "../../seni/alat";
import type { DataLatar } from "../latar";

const lipatan = (x: number, w: number, n: number, sisi: 1 | -1) => {
  // Tirai lidah: tepi dalamnya bergelombang dan bawahnya membulat.
  const L = w / n;
  return ulang(n, (i) => { const a = sisi > 0 ? x + i * L : x + w - (i + 1) * L; return b(`M${a} -10H${a + L}V${640 - i * 26}q${-L / 2} 34 ${-L} 0z`, i % 2 ? "#B93F63" : "#CB5074", F.gusi, 4); });
};
const gigi = (x: number, y: number, w: number, h: number, bawah: boolean) => bawah
  ? b(`M${x} ${y}V${y - h + 18}q0 -18 18 -18h${w - 36}q18 0 18 18V${y}z`, C.susu, C.tinta, 5) + samar(lin(`M${x + 18} ${y - h + 26}V${y - 14}`, 7, "#E9DFC9"), 0.9)
  : b(`M${x} ${y}V${y + h - 18}q0 18 18 18h${w - 36}q18 0 18 -18V${y}z`, C.susu, C.tinta, 5) + samar(lin(`M${x + 18} ${y + 14}V${y + h - 26}`, 7, "#E9DFC9"), 0.9);
export default {
  id: "mulut", nama: "Dalam Mulut Kuda Nil", kategori: "snorcade", urut: 2,
  cahaya: { arah: [0.1, -1], warna: [1, 0.78, 0.84], terang: 0.72 },
  belakang: () => `<defs><radialGradient id="m" cx=".5" cy=".46" r=".7"><stop offset="0" stop-color="#C75A7E"/><stop offset=".5" stop-color="#A83F63"/><stop offset="1" stop-color="${F.gusi}"/></radialGradient></defs><rect width="1280" height="720" fill="url(#m)"/>` +
    // Kerongkongan bertingkat, seperti lorong yang lembut.
    [[430, 330, "#A03A5C"], [330, 262, "#8F3050"], [236, 196, "#7C2743"]].map(([rx, ry, f]) => o(640, 330, rx as number, ry as number, f as string, "", 0)).join("") +
    b("M640 118q-26 0 -24 34q2 26 14 34q-18 30 10 34q28 -4 10 -34q12 -8 14 -34q2 -34 -24 -34z", F.lidahTerang, F.gusi, 4) +
    // Lampu hangat di langit-langit.
    samar(o(640, 60, 330, 120, "#FFC9D6", "", 0), 0.16),
  tengah: () => lipatan(-20, 250, 4, 1) + lipatan(1050, 250, 4, -1) +
    // Lidah sebagai lantai.
    b("M-20 720V606Q160 548 640 548T1300 606V720z", F.lidahTerang, F.gusi, 5) + samar(lin("M640 566V720", 10, "#B23F63"), 0.8) +
    samar(ulang(22, (i) => o(60 + i * 56, 622 + ((i * 37) % 60), 9, 5, "#F4A3B8", "", 0)), 0.55) +
    // Gusi dan gigi atas.
    b("M-20 -20H1300V34Q640 84 -20 34z", "#B23F63", C.tinta, 5) + ulang(8, (i) => gigi(66 + i * 146, 40 + Math.sin(((i + 0.5) / 8) * Math.PI) * 16, 126, 66 - Math.abs(i - 3.5) * 3, false)),
  depan: () => ulang(2, (i) => g(gigi(0, 0, 150, 104, true), i ? 1090 : 40, 744, i ? 5 : -5)) + ulang(2, (i) => g(gigi(0, 0, 128, 74, true), i ? 944 : 208, 748, i ? 3 : -3)) + b("M-20 740V704Q640 734 1300 704V740z", "#B23F63", C.tinta, 5),
} satisfies DataLatar;
