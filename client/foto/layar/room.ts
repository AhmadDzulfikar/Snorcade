import { KURSI_FOTO } from "../../../shared/foto";
import type { Look } from "../../../shared/look";
import { POLA_KODE } from "../../../shared/room";
import { potret } from "../../art/karakter";
import { C, dataUrl, type Gambar, lin } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { b, F, g, o as oval, r } from "../seni/alat";
import { ikonFoto, tombolFoto } from "../seni/ikon";
import { nilTidur } from "../seni/mulut";
import { NAMA_FOTO, rapikanNamaFoto } from "./pilih";
import { kepala, klik, type Layar, tombol } from "./umum";

const kursi = (warna: string): Gambar => ({ w: 200, h: 210, isi: oval(100, 198, 78, 9, "rgb(22 48 61 / .28)", "", 0) + lin("M54 150L44 194M146 150L156 194", 14) + lin("M54 150L44 194M146 150L156 194", 6, F.kayu) + b("M34 118Q30 30 100 28T166 118z", warna, C.tinta, 5) + r(26, 112, 148, 44, 18, warna, C.tinta, 5) + g(oval(0, 0, 5, 5, C.kunyit, C.tinta, 3), 72, 72) + g(oval(0, 0, 5, 5, C.kunyit, C.tinta, 3), 128, 72) });

export interface OrangRoom { nama: string; look: Look; ada: boolean; kursi: number }
export interface LayarRoom extends Layar { segar: () => void }
/** Kodenya sama dengan kode room yang sedang aktif. Tidak ada room kedua. */
export function layarRoom(o: { kode: string; /** Urut kursi, termasuk kita. */ orang: () => OrangRoom[]; namaku: string; salin: (t: string) => Promise<boolean>; ajakan: string; nama: (n: string) => void; /** Mundur ke pilihan satu atau banyak laptop. */ kembali: () => void; /** Langsung ke lobby. */ keluar: () => void; pindah: (kode: string) => void; lanjut: () => void }): LayarRoom {
  const salin = tombolFoto("salin", "Salin kode", () => { klik(); void o.salin(o.kode).then((ok) => kabar(ok ? "Kodenya tersalin" : "Gagal menyalin")); });
  const ket = h("small", { role: "status" }, "Kode room");
  let jam = 0;
  const kabar = (t: string) => { ket.textContent = t; clearTimeout(jam); jam = window.setTimeout(() => { ket.textContent = "Kode room"; }, 1800); };
  const link = tombol("Salin link", () => void o.salin(o.ajakan).then((ok) => kabar(!ok ? "Gagal menyalin" : o.orang().length > 2 ? "Link tersalin. Kirim ke temanmu!" : "Link tersalin. Kirim ke dia!")), false, "kecil");
  const WARNA_KURSI = ["#E8674F", C.mint, C.kunyit, C.karpet];
  const kotak = Array.from({ length: KURSI_FOTO }, (_, i) => { const gambar = h("div", { class: "gambarKursi" }, h("img", { src: dataUrl(kursi(WARNA_KURSI[i % WARNA_KURSI.length]!), 2), alt: "" })); const label = h("div", { class: "labelKursi", role: "status" }); return { gambar, label, el: h("div", { class: "kursiFoto" }, gambar, label), tadi: "" }; });
  const barisan = h("div", { class: "duaKursi" });
  const lanjut = tombol("Siapin kamera", o.lanjut, true);
  const nama = h("input", { class: "isian", "aria-label": "Nama kamu di frame", maxlength: NAMA_FOTO * 2, spellcheck: "false", autocomplete: "off" });
  nama.addEventListener("input", () => { const x = rapikanNamaFoto(nama.value); if (x !== nama.value) nama.value = x; if (x.trim()) o.nama(x.trim()); });
  nama.value = o.namaku;
  const kode = h("input", { class: "isian", placeholder: "Kode room", "aria-label": "Kode room lain", maxlength: 14, spellcheck: "false", autocomplete: "off" });
  const masuk = h("button", { class: "tombol", type: "submit" }, "Masuk");
  const form = h("form", { class: "punyaKode" }, "Punya kode?", kode, masuk);
  form.addEventListener("submit", (e) => { e.preventDefault(); const k = kode.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (POLA_KODE.test(k) && k !== o.kode) { klik(); o.pindah(k); } else { kode.classList.remove("goyang"); void kode.offsetWidth; kode.classList.add("goyang"); kabar(k === o.kode ? "Kamu sudah di room itu" : "Kodenya 10 huruf dan angka"); } });
  const segar = () => {
    const semua = o.orang();
    // Berdua: dua kursi besar. Begitu orang ketiga datang, keempat kursinya ditunjukkan.
    const banyak = semua.length > 2;
    barisan.classList.toggle("banyakKursi", banyak);
    const tampil = kotak.slice(0, banyak ? KURSI_FOTO : 2);
    if (barisan.childElementCount !== tampil.length) barisan.replaceChildren(...tampil.map((k) => k.el));
    const n = semua.filter((x) => x.ada).length;
    tampil.forEach((k, i) => {
      const x = semua[i];
      const ada = x?.ada === true;
      const kunci = ada ? JSON.stringify([x!.kursi, x!.look]) : "";
      if (kunci !== k.tadi) {
        k.gambar.querySelector(".orangKursi")?.remove();
        if (ada) { k.gambar.append(h("img", { class: "orangKursi", src: dataUrl(potret(x!.look, "duduk"), 2), alt: "" })); audio.emit("lobby.duduk"); }
        k.tadi = kunci;
      }
      k.label.classList.toggle("ada", ada);
      k.label.replaceChildren(...(ada ? [ikonFoto("centang"), h("span", {}, banyak ? x!.nama : `${x!.nama}, sudah di room`)] : [h("span", {}, x ? `${x.nama} lagi hilang` : banyak ? "Kosong" : "Nunggu pasangan...")]));
    });
    lanjut.disabled = n < 2;
  };
  segar();
  return {
    segar,
    el: h("section", { class: "halamanFoto halamanRoom" }, kepala("Banyak laptop", o.kembali, tombol("Keluar", o.keluar, false, "kecil")), h("div", { class: "tengahFoto" },
      h("div", { class: "tiketRoom" }, ket, h("div", { class: "kodeRoom" }, h("b", {}, o.kode), salin), link),
      barisan,
      h("div", { class: "bawahRoom" }, lanjut), h("div", { class: "bawahRoom kecilRoom" }, h("label", { class: "punyaKode" }, "Nama di frame", nama), form))),
    tutup: () => clearTimeout(jam),
  };
}
/** Halaman tunggu yang sama untuk semua langkah. */
export function layarTunggu(teks: string, ...isi: Node[]): Layar & { tulis: (t: string) => void } {
  const p = h("h3", { role: "status" }, teks);
  return { tulis: (t) => { p.textContent = t; }, el: h("section", { class: "halamanFoto" }, h("div", { class: "tengahFoto" }, h("div", { class: "panelFoto kecilFoto tungguFoto" }, h("img", { src: dataUrl(nilTidur(), 1.5), alt: "" }), p, ...isi))) };
}
