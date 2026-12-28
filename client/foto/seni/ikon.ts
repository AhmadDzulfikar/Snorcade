import { C, dataUrl, lin } from "../../art/svg";
import { h } from "../../ui/dom";
import { b, F, o, r } from "./alat";

const W = 3.5;
const I = {
  kamera: r(5, 11, 26, 19, 5, C.krem, C.tinta, W) + b("M12 11l2 -5h8l2 5z", C.krem, C.tinta, W) + o(18, 20, 5.500, 5.500, C.mint, C.tinta, W),
  mirror: lin("M18 4v28", W) + b("M14 10v16H4z", C.permen, C.tinta, W) + b("M22 10v16H32z", C.susu, C.tinta, W),
  jungkir: lin("M4 18h28", W) + b("M10 14h16L18 4z", C.permen, C.tinta, W) + b("M10 22h16L18 32z", C.susu, C.tinta, W),
  mic: r(13, 4, 10, 17, 5, C.mint, C.tinta, W) + lin("M8 16q0 11 10 11t10 -11M18 27v5M13 32h10", W),
  micMati: r(13, 4, 10, 17, 5, "#D9D2C5", C.tinta, W) + lin("M8 16q0 11 10 11t10 -11M18 27v5M13 32h10", W) + lin("M5 5L31 31", 4, C.tomat),
  panah: lin("M9 14l9 9l9 -9", 4.500),
  reset: lin("M8 18a10 10 0 1 0 4 -8M12 4v7h7", W),
  tempel: lin("M5 31H31", 4.500) + lin("M18 5V24M11 17l7 7l7 -7", 4),
  depan: r(5, 5, 17, 17, 4, C.susu, C.tinta, W) + r(13, 13, 18, 18, 4, C.permen, C.tinta, W),
  tukar: lin("M6 12H29M23 6l6 6l-6 6M30 24H7M13 18l-6 6l6 6", W),
  salin: r(5, 5, 18, 21, 4, C.susu, C.tinta, W) + r(12, 11, 18, 21, 4, C.krem, C.tinta, W),
  unduh: lin("M18 5V22M10 15l8 8l8 -8M6 30H30", 4.500),
  ulang: lin("M29 13A12 12 0 1 0 30 21M30 5v9h-9", W),
  bingkai: r(6, 4, 24, 28, 3, C.kunyit, C.tinta, W) + r(11, 9, 14, 7, 1.500, C.susu, C.tinta, 2.500) + r(11, 20, 14, 7, 1.500, C.susu, C.tinta, 2.500),
  paku: b("M18 4a8 8 0 0 1 8 8q0 6 -8 14q-8 -8 -8 -14a8 8 0 0 1 8 -8z", C.tomat, C.tinta, W) + o(18, 12, 2.500, 2.500, C.susu, "", 0),
  centang: lin("M7 19l8 8L30 9", 5.500),
  seru: lin("M18 7V20", 6) + o(18, 29, 3.500, 3.500, C.tinta, "", 0),
  gembok: r(7, 16, 22, 16, 4, C.kunyit, C.tinta, W) + lin("M12 16V11a6 6 0 0 1 12 0v5", W),
  geser: lin("M12 7l-7 11l7 11M24 7l7 11l-7 11", W),
  tambah: lin("M18 7V29M7 18H29", 5),
  rapikan: b("M5 27L22 10l5 5L10 32z", F.lidahTerang, C.tinta, W) + lin("M27 3v6M24 6h6M31 14v4M29 16h4", 3),
};
export type IkonFoto = keyof typeof I;
export const ikonFoto = (n: IkonFoto) => h("img", { src: dataUrl({ w: 36, h: 36, isi: I[n] }), alt: "", draggable: "false" });
/** Tombol persegi dengan ikon, dan teks kecil di bawahnya kalau ada. */
export function tombolFoto(n: IkonFoto, label: string, onclick: () => void, teks = false) {
  return h("button", { class: teks ? "tombolAlat" : "ikon", "aria-label": label, title: teks ? undefined : label, onclick }, ikonFoto(n), teks && h("span", {}, label));
}
