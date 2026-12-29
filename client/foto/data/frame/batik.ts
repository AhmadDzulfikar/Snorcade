import { lin } from "../../../art/svg";
import { b, g, o, r, ulang } from "../../seni/alat";
import type { DataFrame, KotakFoto } from "../frame";

const SOGA = "#5B2E1C";
const GADING = "#F3E2C0";
const FOTO: KotakFoto[] = [{ x: 96, y: 96, w: 296, h: 266 }, { x: 408, y: 96, w: 296, h: 266 }, { x: 96, y: 378, w: 296, h: 266 }, { x: 408, y: 378, w: 296, h: 266 }];
/** Motif buatan sendiri: empat kelopak bertemu di tengah, diselingi biji kopi dan titik-titik. */
const petak = (x: number, y: number) => g(ulang(4, (i) => g(b("M0 -5Q-15 -19 0 -37Q15 -19 0 -5z", GADING, "", 0) + lin("M0 -11V-28", 2.200, SOGA), 0, 0, i * 90)) + o(0, 0, 5, 5, GADING, "", 0) + ulang(4, (i) => g(b("M0 -21Q-8 -28 0 -36Q8 -28 0 -21z", "none", GADING, 2.200) + o(0, -43, 1.800, 1.800, GADING, "", 0), 0, 0, 45 + i * 90)), x, y);
export default {
  id: "batik", nama: "Batik Modern", bentuk: "grid", urut: 14,
  foto: FOTO,
  bawah: () => r(0, 0, 800, 800, 10, SOGA, "", 0) + `<clipPath id="bt"><rect width="800" height="800" rx="10"/></clipPath><g clip-path="url(#bt)">` + ulang(11, (j) => ulang(11, (i) => petak(i * 80, j * 80))) + "</g>" +
    // Bidang tenang di tengah, dengan dua garis tipis.
    r(70, 70, 660, 660, 4, GADING, "", 0) + r(80, 80, 640, 640, 2, "none", SOGA, 2.500) + r(86, 86, 628, 568, 1, "none", SOGA, 1.200),
  atas: () => FOTO.map((f) => r(f.x, f.y, f.w, f.h, 0, "none", SOGA, 3)).join("") + g(ulang(4, (i) => g(b("M0 -4Q-10 -15 0 -28Q10 -15 0 -4z", GADING, SOGA, 3), 0, 0, i * 90)) + o(0, 0, 5, 5, SOGA, "", 0), 400, 370) + lin("M110 686H170M630 686H690", 2.500, SOGA) + [180, 620].map((x) => o(x, 686, 3, 3, SOGA, "", 0)).join(""),
  teks: [
    { isi: "{nama}", x: 196, y: 658, w: 408, h: 40, huruf: "judul", ukuran: 36, warna: SOGA, warnaHati: "#A8442A", jarak: 1 },
    { isi: "{hari}, {tanggal}", x: 240, y: 696, w: 320, h: 20, huruf: "badan", ukuran: 15, warna: "#8A5A3C", jarak: 1 },
  ],
  merek: { x: 602, y: 702, w: 106, h: 11, warna: "#B08B66", rata: "kanan" },
} satisfies DataFrame;
