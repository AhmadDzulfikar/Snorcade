import { h } from "./dom";
import { tombolIkon } from "./ikon";

/** Satu dialog saja dalam satu waktu. Bisa ditutup lewat tombol, Escape, atau sentuh di luar. */
export function bukaPanel(induk: HTMLElement, judul: string, isi: Node[], onTutup: () => void) {
  const tutup = () => { document.removeEventListener("keydown", tekan); lapis.remove(); onTutup(); };
  const tekan = (e: KeyboardEvent) => { if (e.key === "Escape") tutup(); };
  const x = tombolIkon("tutup", "Tutup", tutup);
  const lapis = h("div", { class: "lapis", onclick: (e) => e.target === lapis && tutup() },
    h("div", { class: "panel", role: "dialog", "aria-modal": true, "aria-label": judul }, h("div", { class: "kepala" }, h("h2", {}, judul), x), ...isi));
  document.addEventListener("keydown", tekan);
  induk.append(lapis);
  x.focus({ preventScroll: true });
  return tutup;
}
