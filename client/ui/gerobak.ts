import { BUNGA, type Bunga, KATA_BUNGA, NAMA_BARANG } from "../../shared/barang";
import { gambarBunga } from "../art/barang";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "./dom";

/** Gerobak yang membesar: tujuh bunga dalam satu baris. Dipilih dengan panah, angka 1 sampai 7, atau klik. */
export function bukaGerobak(induk: HTMLElement, pilih: (b: Bunga) => void, onTutup: () => void) {
  const tutup = () => { document.removeEventListener("keydown", tekan, true); lapis.remove(); onTutup(); };
  const ambil = (b: Bunga) => { pilih(b); tutup(); };
  const tombol = BUNGA.map((b, i) => h("button", { class: "pilihBunga", "aria-label": `${NAMA_BARANG[b]}. ${KATA_BUNGA[b]}`, onclick: () => ambil(b) },
    h("i", {}, String(i + 1)), h("img", { src: dataUrl(gambarBunga(b), 1.5), alt: "", draggable: "false" }), h("b", {}, NAMA_BARANG[b]), h("span", {}, KATA_BUNGA[b])));
  const fokus = (i: number) => { tombol[(i + tombol.length) % tombol.length]!.focus({ preventScroll: true }); audio.emit("ui.tekan"); };
  const tekan = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const kini = tombol.indexOf(document.activeElement as HTMLButtonElement);
    const n = "1234567".indexOf(e.key);
    if (e.key === "Escape") tutup();
    else if (e.key.length === 1 && n >= 0) ambil(BUNGA[n]!);
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") fokus(kini + (e.key === "ArrowRight" ? 1 : -1));
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") fokus(kini + (e.key === "ArrowDown" ? 4 : -4));
    else if (e.code === "KeyE" && kini >= 0) { if (!e.repeat) ambil(BUNGA[kini]!); } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const lapis = h("div", { class: "lapis lapisGerobak", onclick: (e) => { if (e.target === lapis) tutup(); } },
    h("div", { class: "gerobakBesar", role: "dialog", "aria-modal": true, "aria-label": "Gerobak Bunga" }, h("div", { class: "atapGerobak" }), h("div", { class: "rakBunga" }, ...tombol), h("div", { class: "bakGerobak" }, h("span", {}, "Ambil aja"))));
  document.addEventListener("keydown", tekan, true);
  induk.append(lapis);
  tombol[0]!.focus({ preventScroll: true });
  return tutup;
}
