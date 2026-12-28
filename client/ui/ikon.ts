import { C, dataUrl, lin } from "../art/svg";
import { h } from "./dom";

const I = {
  suara: `<path d="M6 13h6l8 -7v24l-8 -7h-6z" fill="${C.tinta}"/>` + lin("M25 12q4 6 0 12M29 8q7 10 0 20", 3),
  bisu: `<path d="M6 13h6l8 -7v24l-8 -7h-6z" fill="${C.tinta}"/>` + lin("M25 13l8 10M33 13l-8 10", 3),
  keluar: lin("M16 6H7v24h9M15 18h16M25 11l7 7l-7 7", 3.5),
};
export const gambarIkon = (n: keyof typeof I) => dataUrl({ w: 36, h: 36, isi: I[n] });
export function tombolIkon(n: keyof typeof I, label: string, onclick: () => void) {
  return h("button", { class: "ikon", "aria-label": label, onclick }, h("img", { src: gambarIkon(n), alt: "" }));
}
