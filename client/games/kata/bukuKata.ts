import { dataUrl, C, lin, bentuk } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { salinTeks } from "../../ui/hud";
import { buku } from "./simpanan";

const ikon = (isi: string) => dataUrl({ w: 28, h: 28, isi });
const BINTANG = (v: boolean) => ikon(bentuk("M14 2l3.500 8l8.500 .800l-6.500 5.700l2 8.500L14 20.500L6.500 25l2 -8.500L2 10.800L10.500 10z", v ? C.kunyit : C.susu).replaceAll('"4"', '"3"'));
const SPEAKER = ikon(`<path d="M3 10h5l7 -6v20l-7 -6h-5z" fill="${C.tinta}"/>` + lin("M19 9q4 5 0 10M22 5q7 9 0 18", 2.500));
/** Pengucapan bahasa Inggris dari browser, hanya saat ditekan. */
function ucapkan(k: string) {
  const u = new SpeechSynthesisUtterance(k);
  u.lang = "en-US";
  u.rate = 0.9;
  const s = speechSynthesis.getVoices().find((v) => /^en[-_]/i.test(v.lang));
  if (s) u.voice = s;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
export const bisaUcap = () => "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
/** Satu baris kata: tulisannya, artinya, bintang, dan speaker. */
export function barisKata(k: string, arti: string, o: { baru?: boolean } = {}) {
  const catat = () => buku.semua()[k]?.bintang === true;
  const bintang = h("button", { class: "ikonKecil", "aria-label": `Simpan ${k}`, "aria-pressed": String(catat()), onclick: () => { audio.emit("ui.tekan"); buku.bintang(k, !catat()); segar(); } }, h("img", { src: BINTANG(catat()), alt: "" }));
  const segar = () => { bintang.setAttribute("aria-pressed", String(catat())); bintang.querySelector("img")!.src = BINTANG(catat()); };
  return h("li", { class: "barisKata" }, h("b", {}, k), h("span", {}, arti), o.baru ? h("em", {}, "Baru") : null, bisaUcap() ? h("button", { class: "ikonKecil", "aria-label": `Dengar ${k}`, onclick: () => ucapkan(k) }, h("img", { src: SPEAKER, alt: "" })) : null, bintang);
}
/** Buku terbuka dua halaman, berisi semua kata yang pernah muncul. */
export function bukaBukuKata(induk: HTMLElement, saatTutup: () => void = () => {}) {
  const PER = 14;
  let cari = "";
  let cumaBintang = false;
  let hal = 0;
  const kiri = h("ul", {});
  const kanan = h("ul", {});
  const kabar = h("p", { class: "kosongBuku" });
  const nomor = h("span", { class: "nomorHal" });
  const semua = () => Object.entries(buku.semua()).filter(([k, x]) => (!cumaBintang || x.bintang) && (!cari || k.includes(cari) || x.arti.toLowerCase().includes(cari))).sort((a, b) => b[1].waktu - a[1].waktu || a[0].localeCompare(b[0]));
  const isian = h("input", { class: "isian", type: "search", placeholder: "Cari kata atau arti", "aria-label": "Cari kata atau arti", autocomplete: "off", spellcheck: "false" });
  isian.addEventListener("input", () => { cari = isian.value.trim().toLowerCase(); hal = 0; gambar(); });
  const bintang = h("button", { class: "tombol kecil", "aria-pressed": "false", onclick: () => { audio.emit("ui.tekan"); cumaBintang = !cumaBintang; bintang.setAttribute("aria-pressed", String(cumaBintang)); hal = 0; gambar(); } }, "Berbintang");
  const salin = h("button", { class: "tombol kecil", onclick: () => { audio.emit("ui.tekan"); void salinTeks(semua().map(([k, x]) => `${k} = ${x.arti}`).join("\n")).then((ok) => { salin.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (salin.textContent = "Salin semua"), 1600); }); } }, "Salin semua");
  const pindah = (d: number) => h("button", { class: "tombol kecil balikHal", "aria-label": d < 0 ? "Halaman sebelumnya" : "Halaman berikutnya", onclick: () => { audio.emit("ui.tekan"); hal += d; gambar(); } }, d < 0 ? "<" : ">");
  const [mundur, maju] = [pindah(-1), pindah(1)];
  const gambar = () => {
    const d = semua();
    const banyak = Math.max(1, Math.ceil(d.length / PER));
    hal = Math.min(banyak - 1, Math.max(0, hal));
    const isi = d.slice(hal * PER, (hal + 1) * PER).map(([k, x]) => barisKata(k, x.arti));
    kiri.replaceChildren(...isi.slice(0, PER / 2));
    kanan.replaceChildren(...isi.slice(PER / 2));
    kabar.textContent = d.length ? "" : cari || cumaBintang ? "Tidak ada yang cocok." : "Masih kosong. Tiap kata yang muncul di pertarungan masuk ke sini.";
    nomor.textContent = `${hal + 1} dari ${banyak}`;
    mundur.disabled = hal === 0;
    maju.disabled = hal >= banyak - 1;
    salin.disabled = !d.length;
  };
  const tutup = () => { document.removeEventListener("keydown", tekan, true); lapis.remove(); saatTutup(); };
  const tekan = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") tutup(); };
  const lapis = h("div", { class: "lapis lapisBuku", onclick: (e) => { if (e.target === lapis) tutup(); } }, h("div", { class: "bukuTerbuka", role: "dialog", "aria-modal": true, "aria-label": "Buku Kata" },
    h("div", { class: "halamanBuku" }, h("div", { class: "kepalaBuku" }, h("h2", {}, "Buku Kata"), isian), kiri, kabar, h("div", { class: "kakiBuku" }, mundur, nomor, maju)),
    h("div", { class: "halamanBuku" }, h("div", { class: "kepalaBuku kananBuku" }, bintang, salin, h("button", { class: "ikon", "aria-label": "Tutup Buku Kata", onclick: tutup }, h("img", { src: dataUrl({ w: 36, h: 36, isi: lin("M9 9L27 27M27 9L9 27", 4.500) }), alt: "" }))), kanan, h("a", { class: "sumberArti", href: "/kata/v1/LISENSI.txt", target: "_blank", rel: "noopener" }, "Arti dari FreeDict dan WikDict, CC BY-SA 4.0"))));
  document.addEventListener("keydown", tekan, true);
  gambar();
  induk.append(lapis);
  return tutup;
}
