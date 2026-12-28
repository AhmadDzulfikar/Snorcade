import { APP_NAME } from "../../shared/config";
import { HEWAN, hewanUtuh, type Mood } from "../art/hewan";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "./dom";

/** Katak yang bisa dicolek sambil menunggu. */
export function katakColek() {
  const img = h("img", { alt: "", draggable: "false" });
  let timer = 0;
  const pasang = (mood: Mood) => { img.src = dataUrl(hewanUtuh(HEWAN.katak, mood)); tombol.dataset.mood = mood; };
  const tombol = h("button", { class: "colek", "aria-label": "Colek katak", onclick: () => {
    tombol.classList.remove("kaget");
    void tombol.offsetWidth;
    tombol.classList.add("kaget");
    const senang = tombol.dataset.mood !== "tidur";
    pasang(senang ? "senang" : "bangun");
    audio.emit("lobby.boing");
    if (senang) audio.emit("hewan.katak");
    clearTimeout(timer);
    timer = window.setTimeout(() => { pasang("tidur"); tombol.classList.remove("kaget"); audio.emit("hewan.dengkur"); }, 3500);
  } }, img);
  pasang("tidur");
  return tombol;
}

export function layarDepan(o: { diajak: boolean; terakhir: string | null; masuk: (room: string | null) => void }) {
  const lanjut = (room: string | null) => { audio.emit("ui.tekan"); o.masuk(room); };
  return h("main", { class: "depan" }, h("h1", {}, APP_NAME), katakColek(),
    h("p", {}, o.diajak ? "Kamu diajak main. Masuk, yuk!" : "Arcade kecil buat berdua."),
    h("div", { class: "kolom" },
      h("button", { class: "tombol utama", onclick: () => lanjut(null) }, o.diajak ? "Masuk room" : "Bikin room"),
      !o.diajak && o.terakhir !== null && h("button", { class: "tombol", onclick: () => lanjut(o.terakhir) }, "Balik ke room terakhir")));
}
