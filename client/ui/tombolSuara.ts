import { audio } from "../audio";
import type { PilihanSuara } from "../simpanan";
import { h } from "./dom";
import { gambarIkon, tombolIkon } from "./ikon";

const ISI: [keyof PilihanSuara["volume"], string][] = [["musik", "Musik"], ["mesin", "Mesin"], ["efek", "Efek"], ["karakter", "Karakter"], ["suasana", "Suasana"]];
const TAHAN = 450;

/** Satu tombol speaker untuk semua layar. Tekan: mati atau hidup. Tahan atau klik kanan: atur volume. */
export function pasangTombolSuara() {
  const tombol = tombolIkon("suara", "Suara", () => { if (ditahan) { ditahan = false; return; } saklar(); });
  tombol.title = "Klik: mati atau hidup (M). Tahan: atur volume";
  const panel = h("div", { class: "panelSuara", role: "dialog", "aria-label": "Volume suara", hidden: true });
  const wadah = h("div", { class: "suaraPojok" }, tombol, panel);
  let timer = 0;
  let ditahan = false;

  const saklar = () => audio.aturPilihan({ bisu: !audio.pilihan.bisu });
  function buka(v: boolean) {
    panel.hidden = !v;
    if (v) isi();
  }
  function isi() {
    const baris = ISI.map(([n, nama]) => {
      const nilai = h("output", {}, String(audio.pilihan.volume[n]));
      const geser = h("input", { type: "range", min: "0", max: "100", step: "5", value: String(audio.pilihan.volume[n]), "aria-label": nama });
      geser.addEventListener("input", () => { nilai.textContent = geser.value; audio.aturPilihan({ volume: { ...audio.pilihan.volume, [n]: Number(geser.value) } }); });
      // Fokus dilepas supaya tombol panah kembali untuk jalan atau menyetir.
      geser.addEventListener("change", () => geser.blur());
      return h("label", {}, h("span", {}, nama), geser, nilai);
    });
    const silent = h("input", { type: "checkbox" });
    silent.checked = audio.pilihan.silent;
    silent.addEventListener("change", () => { audio.aturPilihan({ silent: silent.checked }); silent.blur(); });
    const centang = (kunci: "terjemah" | "getar", nama: string, ket: string) => {
      const c = h("input", { type: "checkbox" });
      c.checked = audio.pilihan[kunci];
      c.addEventListener("change", () => { audio.aturPilihan({ [kunci]: c.checked }); c.blur(); });
      return h("label", { class: "silent" }, c, h("span", {}, nama, h("small", {}, ket)));
    };
    panel.replaceChildren(...baris, centang("terjemah", "Terjemahan celetukan", "Lawan di balapan ngomong Inggris"), ...("vibrate" in navigator && matchMedia("(pointer: coarse)").matches ? [centang("getar", "Getar di HP", "Pas kena serangan dan mendarat keras")] : []), ...(audio.bisaSilent ? [h("label", { class: "silent" }, silent, h("span", {}, "Tetap bunyi walau mode silent", h("small", {}, "Musik dari app lain bisa berhenti")))] : []));
  }
  const tahan = () => { ditahan = true; buka(true); };
  tombol.addEventListener("pointerdown", (e) => { if (e.button === 0) { ditahan = false; timer = window.setTimeout(tahan, TAHAN); } });
  for (const n of ["pointerup", "pointerleave", "pointercancel"]) tombol.addEventListener(n, () => clearTimeout(timer));
  tombol.addEventListener("contextmenu", (e) => { e.preventDefault(); clearTimeout(timer); buka(true); });
  // Fokus dilepas supaya Spasi untuk drift tidak menekan tombol ini lagi.
  tombol.addEventListener("click", (e) => e.detail > 0 && tombol.blur());
  addEventListener("pointerdown", (e) => { if (!panel.hidden && !wadah.contains(e.target as Node)) buka(false); }, true);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) return buka(false);
    const ketik = e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== "range" && e.target.type !== "checkbox");
    if (e.code !== "KeyM" || e.repeat || ketik || e.ctrlKey || e.metaKey || e.altKey) return;
    saklar();
  });
  const segarkan = () => {
    const { bisu } = audio.pilihan;
    const g = gambarIkon(bisu ? "bisu" : "suara");
    const img = tombol.querySelector("img")!;
    if (img.src !== g) img.src = g;
    tombol.setAttribute("aria-pressed", String(!bisu));
    tombol.classList.toggle("mati", bisu);
  };
  audio.pantau(segarkan);
  segarkan();
  document.body.append(wadah);
}
