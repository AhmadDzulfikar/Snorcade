import { APP_NAME } from "../../shared/config";
import { bacaKode } from "../../shared/room";
import { HEWAN, hewanUtuh, type Mood } from "../art/hewan";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { idRahasia } from "../simpanan";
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

let lobbyBuram: Promise<string> | null = null;
/** Kerangka semua halaman sebelum lobby: satu kartu di depan lobby yang diburamkan tipis. "polos" untuk link photobooth, yang tidak perlu mengunduh gambar lobby. */
export function halamanDepan(kelas: string, ...isi: (Node | null | false)[]) {
  const latar = h("div", { class: "latarDepan" });
  // Gambarnya menyusul, supaya tombolnya bisa langsung dipakai.
  if (!kelas.includes("polos")) lobbyBuram ??= import("../art/ruangan").then((m) => dataUrl(m.lobbyUtuh()));
  void lobbyBuram?.then((u) => { const i = new Image(); i.onload = () => { latar.style.backgroundImage = `url("${u}")`; latar.classList.add("siap"); }; i.src = u; }).catch(() => { lobbyBuram = null; });
  return h("main", { class: "depan" }, latar, h("div", { class: `kartuDepan ${kelas}` }, ...isi));
}

/** Satu kolom untuk kode atau link. Room-nya dicek dulu, supaya salah ketik tidak membuat room baru. */
function formKode(masuk: (room: string, foto: boolean) => void, batal: () => void) {
  const isi = h("input", { class: "isian", "aria-label": "Kode room atau link", placeholder: "Kode atau link", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", maxlength: 400 });
  const kabar = h("p", { class: "kabarKode", role: "alert" });
  const kirim = h("button", { class: "tombol utama", type: "submit" }, "Masuk");
  const salah = (t: string) => { kabar.textContent = t; isi.classList.remove("goyang"); void isi.offsetWidth; isi.classList.add("goyang"); isi.focus(); };
  const form = h("form", { class: "kolom" }, isi, kabar, h("div", { class: "baris" }, h("button", { class: "tombol", type: "button", onclick: () => { audio.emit("ui.tekan"); batal(); } }, "Batal"), kirim));
  isi.addEventListener("input", () => { kabar.textContent = ""; });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (kirim.disabled) return;
    audio.emit("ui.tekan");
    const k = bacaKode(isi.value);
    if (!k) return salah(isi.value.trim() ? "Kodenya belum pas. Isinya 10 huruf dan angka, atau tempel link lengkapnya." : "Isi kodenya dulu, ya.");
    kirim.disabled = true;
    kirim.textContent = "Ngecek...";
    void fetch(`/ada?room=${k.room}`, { headers: { "X-Kd-Id": idRahasia() } }).then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      const { ada, penuh } = (await r.json()) as { ada: boolean; penuh: boolean };
      if (!ada) return salah("Room itu tidak ada. Cek lagi kodenya, atau minta pasanganmu buka room-nya dulu.");
      if (penuh) return salah("Room itu sudah penuh. Isinya cuma muat berdua.");
      masuk(k.room, k.foto);
    }).catch(() => salah("Gagal mengecek kodenya. Cek koneksimu, lalu coba lagi.")).finally(() => { kirim.disabled = false; kirim.textContent = "Masuk"; });
  });
  return { form, isi };
}

export function layarDepan(o: { diajak: boolean; terakhir: string | null; masuk: (room: string | null, foto?: boolean) => void }) {
  const lanjut = (room: string | null) => { audio.emit("ui.tekan"); o.masuk(room); };
  const tombol = h("div", { class: "kolom" });
  const utama = () => tombol.replaceChildren(
    h("button", { class: "tombol utama", onclick: () => lanjut(null) }, o.diajak ? "Masuk room" : "Bikin room"),
    ...(o.diajak ? [] : [h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); const f = formKode((r, foto) => o.masuk(r, foto), utama); tombol.replaceChildren(f.form); f.isi.focus(); } }, "Masuk room")]),
    ...(!o.diajak && o.terakhir !== null ? [h("button", { class: "tautan", onclick: () => lanjut(o.terakhir) }, "Balik ke room terakhir")] : []));
  utama();
  return halamanDepan("duaKolomDepan", katakColek(), h("div", { class: "isiDepan" }, h("h1", {}, APP_NAME), h("p", {}, o.diajak ? "Kamu diajak main. Masuk, yuk!" : "Arcade kecil buat berdua."), tombol));
}
