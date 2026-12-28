import { APP_NAME } from "../../shared/config";
import { type Profile, rapikanNama } from "../../shared/look";
import { HEWAN, hewanUtuh, type Mood } from "../art/hewan";
import { dataUrl } from "../art/svg";
import { suara } from "../audio";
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
    suara.boing();
    if (senang) suara.katak();
    clearTimeout(timer);
    timer = window.setTimeout(() => { pasang("tidur"); tombol.classList.remove("kaget"); suara.dengkur(); }, 3500);
  } }, img);
  pasang("tidur");
  return tombol;
}

export function layarDepan(o: { profil: Profile; diajak: boolean; terakhir: string | null; masuk: (p: Profile, room: string | null) => void }) {
  const nama = h("input", { class: "isian", type: "text", "aria-label": "Nama kamu", placeholder: "Nama kamu", autocomplete: "off", enterkeyhint: "go", maxlength: 24 });
  nama.value = o.profil.name;
  nama.addEventListener("input", () => { const r = rapikanNama(nama.value); if (r !== nama.value) nama.value = r; });
  const lanjut = (room: string | null) => {
    const name = rapikanNama(nama.value).trim();
    if (!name) { nama.focus(); nama.classList.remove("goyang"); void nama.offsetWidth; nama.classList.add("goyang"); return; }
    suara.pop();
    o.masuk({ ...o.profil, name }, room);
  };
  const form = h("form", { class: "kolom" }, nama,
    h("button", { class: "tombol utama", type: "submit" }, o.diajak ? "Masuk room" : "Bikin room"),
    !o.diajak && o.terakhir !== null && h("button", { class: "tombol", type: "button", onclick: () => lanjut(o.terakhir) }, "Balik ke room terakhir"));
  form.addEventListener("submit", (e) => { e.preventDefault(); lanjut(null); });
  return h("main", { class: "depan" }, h("h1", {}, APP_NAME), katakColek(),
    h("p", {}, o.diajak ? "Kamu diajak main. Masuk, yuk!" : "Arcade kecil buat berdua."), form);
}
