import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { tombolIkon } from "../../ui/ikon";
import { ikonFoto } from "../seni/ikon";

export interface Layar { el: HTMLElement; tutup?: () => void }
export const klik = () => audio.emit("ui.tekan");
export const tombol = (teks: string, onclick: () => void, utama = false, kelas = "") => h("button", { class: `tombol${utama ? " utama" : ""}${kelas ? ` ${kelas}` : ""}`, onclick: () => { klik(); onclick(); } }, teks);
export function kepala(judul: string, kembali: (() => void) | null, ...kanan: (Node | false)[]) {
  return h("header", { class: "kepalaFoto" }, kembali ? tombolIkon("kembali", "Kembali", () => { klik(); kembali(); }) : h("i", {}), h("h2", {}, judul), h("div", { class: "kananKepala" }, ...kanan));
}
/** Slider dengan tombol reset sendiri. Nilai di layar -100 sampai 100, kecuali diberi `tulis`. */
export function slider(o: { label: string; nilai: () => number; min: number; maks: number; awal: number; langkah?: number; tulis?: (v: number) => string; ubah: (v: number) => void }) {
  const angka = h("output", {});
  const isi = h("input", { type: "range", min: o.min, max: o.maks, step: o.langkah ?? (o.maks - o.min) / 200, "aria-label": o.label });
  const reset = h("button", { class: "resetKecil", "aria-label": `Reset ${o.label}`, title: "Reset", onclick: () => { klik(); o.ubah(o.awal); segar(); } }, ikonFoto("reset"));
  const segar = () => {
    const v = o.nilai();
    if (document.activeElement !== isi || Math.abs(Number(isi.value) - v) > 1e-6) isi.value = String(v);
    angka.textContent = o.tulis ? o.tulis(v) : String(Math.round(v * 100));
    reset.disabled = Math.abs(v - o.awal) < 1e-3;
    isi.style.setProperty("--isi", `${((v - o.min) / (o.maks - o.min)) * 100}%`);
  };
  isi.addEventListener("input", () => { o.ubah(Number(isi.value)); segar(); });
  segar();
  return { el: h("label", { class: "geseran" }, h("span", {}, o.label), isi, angka, reset), segar };
}
/** Tombol hidup atau mati. */
export function saklar(label: string, nilai: boolean, ubah: (v: boolean) => void, ket?: string) {
  const b = h("button", { class: "saklarFoto", role: "switch", "aria-checked": String(nilai), "aria-label": label, onclick: () => { klik(); atur(b.getAttribute("aria-checked") !== "true"); ubah(b.getAttribute("aria-checked") === "true"); } }, h("i", {}));
  const atur = (v: boolean) => b.setAttribute("aria-checked", String(v));
  return { el: h("div", { class: "barisSaklar" }, h("span", {}, label, ket ? h("small", {}, ket) : null), b), atur };
}
/** Peringatan sebelum keluar kalau fotonya belum diunduh. */
export function pastikanKeluar(induk: HTMLElement, perlu: boolean, keluar: () => void, unduh?: () => void) {
  if (!perlu) return keluar();
  const tutup = () => { l.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e: KeyboardEvent) => { if (e.key === "Escape") tutup(); };
  const utama = unduh ? tombol("Download dulu", () => { tutup(); unduh(); }, true) : tombol("Lanjut foto", tutup, true);
  const l = h("div", { class: "lapis" }, h("div", { class: "panel", role: "dialog", "aria-modal": true, "aria-label": "Foto belum diunduh" }, h("h2", {}, "Fotonya belum di-download"), h("p", { class: "rata" }, "Kalau keluar sekarang, fotonya hilang. Kami tidak menyimpannya di mana pun."),
    h("div", { class: "barisTombol" }, utama, tombol("Tetap keluar", () => { tutup(); keluar(); }), unduh ? tombol("Batal", tutup) : null)));
  document.addEventListener("keydown", esc);
  induk.append(l);
  utama.focus();
}
export const satuDua = (n: number) => Math.round(n / 1e6);
