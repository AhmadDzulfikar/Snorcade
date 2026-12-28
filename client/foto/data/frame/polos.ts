import { r } from "../../seni/alat";
import type { DataFrame } from "../frame";

/** Kartu gading dengan ruang lebar di bawah. Sengaja tanpa hiasan. */
export default {
  id: "polos", nama: "Polos Klasik", bentuk: "tunggal", urut: 15,
  foto: [{ x: 50, y: 50, w: 700, h: 750, sudut: 2 }],
  bawah: () => r(0, 0, 800, 1000, 10, "#FBF6E9", "", 0) + r(1.5, 1.5, 797, 997, 9, "none", "#E4DAC2", 3) + r(48, 48, 704, 754, 4, "#E8DFCB", "", 0),
  atas: () => "",
  teks: [
    { isi: "{nama}", x: 70, y: 818, w: 660, h: 104, huruf: "tulisan", ukuran: 92, warna: "#2C3A45", warnaHati: "#C93A24" },
    { isi: "{tanggal}", x: 200, y: 926, w: 400, h: 36, huruf: "tulisan", ukuran: 36, warna: "#7A817F" },
  ],
  merek: { x: 610, y: 968, w: 150, h: 18, warna: "#B9B09B", rata: "kanan" },
} satisfies DataFrame;
