import { APP_NAME } from "../shared/config";
import { HEWAN, hewanUtuh, type Mood } from "./art/hewan";
import { dataUrl } from "./art/svg";
import { siapkanAudio, suara } from "./audio";
import { h } from "./ui/dom";
import "./style.css";

document.title = APP_NAME;
siapkanAudio(false);

const img = h("img", { alt: "Katak gendut", draggable: "false" });
const teks = h("p", {}, "Ssst, lagi tidur. Coba colek.");
let timer = 0;
function pasang(mood: Mood) {
  img.src = dataUrl(hewanUtuh(HEWAN.katak, mood));
  tombol.dataset.mood = mood;
}
const tombol = h("button", { class: "colek", "aria-label": "Colek katak", onclick: () => {
  tombol.classList.remove("kaget");
  void tombol.offsetWidth;
  tombol.classList.add("kaget");
  const senang = tombol.dataset.mood !== "tidur";
  pasang(senang ? "senang" : "bangun");
  teks.textContent = senang ? "Hihi, geli!" : "Eh, siapa itu?";
  suara.boing();
  if (senang) suara.katak();
  clearTimeout(timer);
  timer = window.setTimeout(() => { pasang("tidur"); tombol.classList.remove("kaget"); teks.textContent = "Tidur lagi deh."; suara.dengkur(); }, 3500);
} }, img);
pasang("tidur");
document.getElementById("app")!.append(h("main", { class: "depan" }, h("h1", {}, APP_NAME), tombol, teks));
