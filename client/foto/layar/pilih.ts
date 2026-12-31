import { dataUrl } from "../../art/svg";
import { h } from "../../ui/dom";
import { gambarDuaLaptop, gambarSatuLaptop } from "../seni/mulut";
import { kepala, klik, type Layar, tombol } from "./umum";

export const NAMA_FOTO = 14;
export const rapikanNamaFoto = (s: string) => [...s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}♥]/gu, "").replace(/\s+/g, " ").trimStart()].slice(0, NAMA_FOTO).join("");

/** Kartu pertama: pakai satu laptop atau banyak laptop. */
export function layarPilih(o: { nunggu: string | null; kembali: () => void; satu: () => void; dua: () => void }): Layar {
  const kartu = (gambar: string, judul: string, ket: string, aksi: () => void) => h("button", { class: "kartuPerangkat", "aria-label": `${judul}. ${ket}`, onclick: () => { klik(); aksi(); } }, h("img", { src: gambar, alt: "", draggable: "false" }), h("b", {}, judul), h("span", {}, ket));
  return { el: h("section", { class: "halamanFoto" }, kepala("Photobooth", o.kembali),
    h("div", { class: "tengahFoto" }, h("p", { class: "ajakanFoto" }, o.nunggu ? `${o.nunggu} lagi nunggu di Banyak laptop!` : "Masuk aja, dia sudah gosok gigi."),
      h("div", { class: "duaPerangkat" },
        kartu(dataUrl(gambarSatuLaptop(), 2), "Satu laptop", "Sendiri, atau berdua di depan satu kamera", o.satu),
        kartu(dataUrl(gambarDuaLaptop(), 2), "Banyak laptop", "Dua sampai empat orang, masing-masing pakai laptopnya", o.dua)))) };
}

/** Satu isian nama, maksimal 14 huruf. */
export function isianNama(label: string, nilai: string, ket: string, ubah: (v: string) => void) {
  const i = h("input", { class: "isian", maxlength: NAMA_FOTO * 2, autocomplete: "off", spellcheck: "false", placeholder: ket, "aria-label": label });
  i.value = nilai;
  const hitung = h("small", {});
  const segar = () => { hitung.textContent = `${[...i.value].length}/${NAMA_FOTO}`; };
  i.addEventListener("input", () => { const r = rapikanNamaFoto(i.value); if (r !== i.value) i.value = r; segar(); ubah(r.trim()); });
  segar();
  return { el: h("label", { class: "kolomNama" }, h("span", {}, label, hitung), i), input: i };
}

/** Satu laptop: nama kedua boleh kosong. Tidak ada pertanyaan satu atau dua orang. */
export function layarNama(o: { nama: [string, string]; kembali: () => void; lanjut: (n: [string, string]) => void }): Layar {
  const nama: [string, string] = [...o.nama];
  const a = isianNama("Nama kamu", nama[0], "Wajib diisi", (v) => { nama[0] = v; segar(); });
  const b = isianNama("Nama pasangan", nama[1], "Boleh dikosongin", (v) => { nama[1] = v; });
  const ok = h("button", { class: "tombol utama", type: "submit" }, "Lanjut ke kamera");
  const segar = () => { ok.disabled = nama[0].length === 0; };
  segar();
  const form = h("form", { class: "panelFoto kecilFoto" }, h("h3", {}, "Nama di fotonya siapa aja?"), a.el, b.el, h("p", { class: "ketFoto" }, "Ini yang dicetak di frame. Kalau cuma satu nama, frame-nya ikut rapi."), h("div", { class: "barisTombol" }, ok));
  form.addEventListener("submit", (e) => { e.preventDefault(); if (nama[0]) { klik(); o.lanjut(nama); } });
  setTimeout(() => a.input.focus({ preventScroll: true }), 60);
  return { el: h("section", { class: "halamanFoto" }, kepala("Satu laptop", o.kembali), h("div", { class: "tengahFoto" }, form)) };
}

/** Photobooth butuh kamera laptop dan layar lebar. */
export function layarHanyaLaptop(kembali: () => void, gambar: string): Layar {
  return { el: h("section", { class: "halamanFoto" }, h("div", { class: "tengahFoto" }, h("div", { class: "panelFoto kecilFoto" }, h("img", { class: "nilPesan", src: gambar, alt: "" }), h("h3", {}, "Photobooth cuma bisa dibuka di laptop"), h("p", { class: "ketFoto" }, "Kamera dan pemotong latarnya butuh layar yang lebih besar. Mesin lain tetap bisa dimainkan di HP."), h("div", { class: "barisTombol" }, tombol("Balik ke lobby", kembali, true))))) };
}
