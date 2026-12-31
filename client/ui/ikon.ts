import { C, dataUrl, lin } from "../art/svg";
import { audio } from "../audio";
import { h } from "./dom";

const I = {
  suara: `<path d="M6 13h6l8 -7v24l-8 -7h-6z" fill="${C.tinta}"/>` + lin("M25 12q4 6 0 12M29 8q7 10 0 20", 3),
  bisu: `<path d="M6 13h6l8 -7v24l-8 -7h-6z" fill="${C.tinta}"/>` + lin("M24 12l9 12M33 12l-9 12", 4, C.tomat),
  emote: `<circle cx="18" cy="18" r="13" fill="${C.kunyit}" stroke="${C.tinta}" stroke-width="3.500"/>` + lin("M13 15v1M23 15v1M12 21q6 6 12 0", 3.500),
  kembali: lin("M22 7L11 18L22 29", 5),
  tutup: lin("M9 9L27 27M27 9L9 27", 4.500),
  baju: `<path d="M13 6L4 12L8 19L11 17V31H25V17L28 19L32 12L23 6Q18 11 13 6z" fill="${C.permen}" stroke="${C.tinta}" stroke-width="3.500" stroke-linejoin="round"/>`,
  keluar: lin("M16 6H7v24h9M15 18h16M25 11l7 7l-7 7", 3.5),
};
type NamaIkon = keyof typeof I;
export const gambarIkon = (n: NamaIkon) => dataUrl({ w: 36, h: 36, isi: I[n] });
export function tombolIkon(n: NamaIkon, label: string, onclick: () => void) {
  // Tombol mundur dan tutup punya bunyi sendiri yang turun, sama di semua layar.
  const balik = n === "kembali" || n === "tutup" || n === "keluar";
  return h("button", { class: "ikon", "aria-label": label, onclick: balik ? () => { audio.emit("ui.kembali"); onclick(); } : onclick }, h("img", { src: gambarIkon(n), alt: "" }));
}
