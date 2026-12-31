/** Halaman /dev/kart: satu kart, tanpa lawan, dengan slider untuk tuning.ts. Tidak ikut ke production. */
import { TUNING, type Tuning } from "../../shared/balap/tuning";
import { lookAcak } from "../../shared/look";
import type { GameInstance } from "../../shared/machines";
import { audio } from "../audio";
import { mulaiBalap } from "../games/balap/index";
import { h } from "../ui/dom";
import { pasangTombolSuara } from "../ui/tombolSuara";
import "../style.css";
import "./kart.css";

const AWAL: Tuning = { ...TUNING };
audio.siapkan();
pasangTombolSuara();
const wadah = h("div", { class: "wadahGame" });
let game: GameInstance | null = null;
function mulai() {
  game?.destroy();
  game = mulaiBalap({
    container: wadah, mode: "sendiri", me: { slot: 0, name: "Tes", look: lookAcak("cowok") }, partner: null, orang: [], opsi: 1, bawaan: [0, 0], seed: 1,
    startAt: Date.now(), serverNow: Date.now, send: () => {}, on: () => () => {}, finish: () => {}, settings: { reducedMotion: false, quality: "high" },
  }, true);
}
const baris = (Object.keys(AWAL) as (keyof Tuning)[]).map((k) => {
  const nilai = h("output", {}, String(TUNING[k]));
  const geser = h("input", { type: "range", min: "0", max: String(AWAL[k] * 2.5), step: String(AWAL[k] >= 5 ? 0.1 : 0.01), value: String(AWAL[k]), "aria-label": k });
  const ubah = () => { TUNING[k] = Number(geser.value); nilai.textContent = geser.value; el.classList.toggle("berubah", TUNING[k] !== AWAL[k]); };
  geser.addEventListener("input", ubah);
  // Setelah digeser, fokus dilepas supaya panah dan A/D kembali untuk menyetir.
  geser.addEventListener("change", () => geser.blur());
  const el = h("label", {}, h("span", {}, k), geser, nilai);
  return { el, reset: () => { geser.value = String(AWAL[k]); ubah(); } };
});
const salin = h("button", { onclick: () => void navigator.clipboard.writeText(JSON.stringify(TUNING, null, 2)).then(() => { salin.textContent = "Tersalin!"; setTimeout(() => (salin.textContent = "Salin nilai"), 1500); }) }, "Salin nilai");
document.getElementById("app")!.append(h("div", { class: "halamanKart" }, wadah,
  h("aside", {}, h("div", { class: "barisDev" }, salin, h("button", { onclick: () => baris.forEach((b) => b.reset()) }, "Kembalikan"), h("button", { onclick: mulai }, "Mulai lagi")), ...baris.map((b) => b.el))));
mulai();
