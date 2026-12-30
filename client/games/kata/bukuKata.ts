import type { KataSulit, Kosakata, Level } from "../../../shared/adu-kata/kosakata";
import { acakUrut } from "../../../shared/adu-kata/papan";
import { dataUrl, C, lin, bentuk } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { salinTeks } from "../../ui/hud";
import { muatKosakata } from "./data";
import { buku } from "./simpanan";
import { suaraKata } from "./suara";

const ikon = (isi: string) => dataUrl({ w: 28, h: 28, isi });
const BINTANG = (v: boolean) => ikon(bentuk("M14 2l3.500 8l8.500 .800l-6.500 5.700l2 8.500L14 20.500L6.500 25l2 -8.500L2 10.800L10.500 10z", v ? C.kunyit : C.susu).replaceAll('"4"', '"3"'));
const SPEAKER = ikon(`<path d="M3 10h5l7 -6v20l-7 -6h-5z" fill="${C.tinta}"/>` + lin("M19 9q4 5 0 10M22 5q7 9 0 18", 2.500));
const SILANG = () => h("img", { src: dataUrl({ w: 36, h: 36, isi: lin("M9 9L27 27M27 9L9 27", 4.500) }), alt: "" });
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
const speaker = (k: string) => (bisaUcap() ? h("button", { class: "ikonKecil", "aria-label": `Dengar ${k}`, onclick: () => ucapkan(k) }, h("img", { src: SPEAKER, alt: "" })) : null);
function tombolBintang(k: string) {
  const catat = () => buku.semua()[k]?.bintang === true;
  const segar = () => { b.setAttribute("aria-pressed", String(catat())); b.querySelector("img")!.src = BINTANG(catat()); };
  const b = h("button", { class: "ikonKecil", "aria-label": `Simpan ${k}`, "aria-pressed": String(catat()), onclick: () => { audio.emit("ui.tekan"); buku.bintang(k, !catat()); segar(); } }, h("img", { src: BINTANG(catat()), alt: "" }));
  return b;
}
/** Label level kecil. Warnanya selalu ditemani tulisannya. */
export const labelLevel = (l: Level) => h("i", { class: `level level-${l}`, title: `Perkiraan level CEFR: ${l}` }, l);
/** Satu baris kata: tulisannya, artinya, bintang, dan speaker. */
export function barisKata(k: string, arti: string, o: { baru?: boolean; level?: Level | null; saatBuka?: () => void } = {}) {
  const nama = h("b", {}, k);
  return h("li", { class: "barisKata" }, o.saatBuka ? h("button", { class: "bukaKartu", "aria-label": `Buka kartu ${k}`, onclick: () => { audio.emit("ui.tekan"); o.saatBuka!(); } }, nama) : nama, o.level ? labelLevel(o.level) : null, h("span", {}, arti), o.baru ? h("em", {}, "Baru") : null, speaker(k), tombolBintang(k));
}

const SARING = ["Semua", "B2", "C1", "C2"] as const;
/** Buku terbuka dua halaman, berisi semua kata yang pernah muncul. */
export function bukaBukuKata(induk: HTMLElement, saatTutup: () => void = () => {}) {
  const PER = 12;
  let kos: Kosakata | null = null;
  let cari = "";
  let cumaBintang = false;
  let saring: (typeof SARING)[number] = "Semua";
  let hal = 0;
  const kiri = h("ul", {});
  const kanan = h("ul", {});
  const kabar = h("p", { class: "kosongBuku" });
  const nomor = h("span", { class: "nomorHal" });
  const maju_ = h("p", { class: "majuBuku", role: "status" });
  /** Arti yang ditulis untuk daftar sulit menang atas arti lama yang tersimpan. */
  const artinya = (k: string, simpan: string) => kos?.cari(k)?.arti ?? simpan;
  const semua = () => Object.entries(buku.semua()).map(([k, x]) => ({ k, x, s: kos?.cari(k) ?? null, arti: artinya(k, x.arti) }))
    .filter(({ k, x, s, arti }) => (!cumaBintang || x.bintang) && (saring === "Semua" || s?.level === saring) && (!cari || k.includes(cari) || arti.toLowerCase().includes(cari)))
    .sort((a, b) => b.x.waktu - a.x.waktu || a.k.localeCompare(b.k));
  const isian = h("input", { class: "isian", type: "search", placeholder: "Cari kata atau arti", "aria-label": "Cari kata atau arti", autocomplete: "off", spellcheck: "false" });
  isian.addEventListener("input", () => { cari = isian.value.trim().toLowerCase(); hal = 0; gambar(); });
  const bintang = h("button", { "aria-pressed": "false", onclick: () => { audio.emit("ui.tekan"); cumaBintang = !cumaBintang; hal = 0; gambar(); } }, "Berbintang");
  const saringEl = SARING.map((x) => h("button", { onclick: () => { audio.emit("ui.tekan"); saring = x; hal = 0; gambar(); } }, x));
  /** Satu kata per baris. Yang ada di daftar sulit ikut membawa level dan contohnya. */
  const teksSalin = () => semua().map(({ k, s, arti }) => (s ? `${k} (${s.level}${s.kira ? ", perkiraan" : ""}) = ${arti}\n  ${s.contoh}\n  ${s.artiContoh}` : `${k} = ${arti}`)).join("\n");
  const salin = h("button", { class: "tombol kecil", onclick: () => { audio.emit("ui.tekan"); void salinTeks(teksSalin()).then((ok) => { salin.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (salin.textContent = "Salin semua"), 1600); }); } }, "Salin semua");
  const latihan = h("button", { class: "tombol kecil", onclick: () => { audio.emit("ui.tekan"); bukaLatihan(); } }, "Latihan 1 menit");
  const pindah = (d: number) => h("button", { class: "tombol kecil balikHal", "aria-label": d < 0 ? "Halaman sebelumnya" : "Halaman berikutnya", onclick: () => { audio.emit("ui.tekan"); hal += d; gambar(); } }, d < 0 ? "<" : ">");
  const [mundur, maju] = [pindah(-1), pindah(1)];
  const gambar = () => {
    const d = semua();
    const banyak = Math.max(1, Math.ceil(d.length / PER));
    hal = Math.min(banyak - 1, Math.max(0, hal));
    const isi = d.slice(hal * PER, (hal + 1) * PER).map(({ k, s, arti }) => barisKata(k, arti, { level: s?.level ?? null, saatBuka: () => bukaKartu(k, arti) }));
    kiri.replaceChildren(...isi.slice(0, PER / 2));
    kanan.replaceChildren(...isi.slice(PER / 2));
    const kosong = Object.keys(buku.semua()).length === 0;
    kabar.textContent = d.length ? "" : kosong ? "Masih kosong. Tiap kata yang muncul di pertarungan masuk ke sini." : "Tidak ada yang cocok.";
    nomor.textContent = `${hal + 1} dari ${banyak}`;
    mundur.disabled = hal === 0;
    maju.disabled = hal >= banyak - 1;
    salin.disabled = !d.length;
    latihan.disabled = !kos || kosong;
    bintang.setAttribute("aria-pressed", String(cumaBintang));
    saringEl.forEach((e, i) => e.setAttribute("aria-pressed", String(saring === SARING[i])));
    if (!kos) { maju_.textContent = ""; return; }
    const punya = Object.keys(buku.semua()).map((k) => kos!.cari(k)?.level);
    maju_.replaceChildren(...(saring === "Semua" ? (["B2", "C1", "C2"] as const) : [saring]).map((l) => h("span", {}, `${l}: ${punya.filter((x) => x === l).length} dari ${kos!.jumlah[l]}`)));
  };

  // ---- Kartu ----
  let kartu: HTMLElement | null = null;
  const tutupKartu = () => { kartu?.remove(); kartu = null; };
  /** Kartu bergaris seperti catatan di buku tulis. */
  const isiKartu = (k: string, arti: string, s: KataSulit | null) => h("div", { class: "kertasKartu" },
    h("p", { class: "kataKartu" }, h("b", {}, k), s ? labelLevel(s.level) : null, speaker(k), buku.semua()[k] ? tombolBintang(k) : null),
    h("p", { class: "bacaKartu" }, s?.baca ? s.baca : ""),
    h("p", { class: "artiKartu" }, arti),
    ...(s ? [h("p", { class: "contohKartu", lang: "en" }, s.contoh), h("p", { class: "contohKartu artiContoh" }, s.artiContoh)] : []),
    s?.kira ? h("small", {}, "Levelnya perkiraan, karena katanya tidak ada di daftar CEFR.") : null);
  function bukaKartu(k: string, arti: string) {
    tutupKartu();
    kartu = h("div", { class: "lapisKartu", onclick: (e) => { if (e.target === kartu) tutupKartu(); } }, h("div", { class: "kartuKata", role: "dialog", "aria-label": `Kartu ${k}` }, isiKartu(k, arti, kos?.cari(k) ?? null), h("button", { class: "ikon tutupKartu", "aria-label": "Tutup kartu", onclick: tutupKartu }, SILANG())));
    buka_.append(kartu);
  }

  // ---- Latihan ----
  /** Lima kata dari buku ini. Tidak ada waktu yang menghukum: yang salah cuma dibuka kartunya. */
  function bukaLatihan() {
    if (!kos) return;
    const daftar = kos.semua();
    const punya = Object.entries(buku.semua()).map(([k, x]) => ({ k, arti: artinya(k, x.arti), s: kos!.cari(k) })).filter((x) => x.arti);
    // Kata dari daftar sulit didahulukan, karena itu yang sedang dipelajari.
    const soal = [...acakUrut(punya.filter((x) => x.s), Math.random), ...acakUrut(punya.filter((x) => !x.s), Math.random)].slice(0, 5);
    let ke = 0;
    let benar = 0;
    const isi = h("div", { class: "kartuKata kartuLatihan", role: "dialog", "aria-label": "Latihan 1 menit" });
    const titik = () => h("div", { class: "titikLatihan", "aria-label": `Soal ${ke + 1} dari ${soal.length}` }, ...soal.map((_, i) => h("i", { class: i < ke ? "lewat" : i === ke ? "kini" : "" })));
    const tutupnya = () => h("button", { class: "ikon tutupKartu", "aria-label": "Tutup latihan", onclick: tutupKartu }, SILANG());
    const lanjut = () => { ke++; if (ke < soal.length) tanya(); else selesai(); };
    const tanya = () => {
      const x = soal[ke]!;
      const lain = acakUrut(daftar.filter((y) => y.kata !== x.k && y.arti !== x.arti && (!x.s || y.level === x.s.level)), Math.random).slice(0, 3).map((y) => y.arti);
      const pilihan = acakUrut([x.arti, ...lain], Math.random);
      let sudah = false;
      isi.replaceChildren(titik(), h("p", { class: "kataKartu" }, h("b", {}, x.k), x.s ? labelLevel(x.s.level) : null, speaker(x.k)), h("p", { class: "bacaKartu" }, x.s?.baca ?? ""),
        h("div", { class: "pilihArti" }, ...pilihan.map((a) => {
          const b = h("button", { class: "tombol", onclick: () => {
            if (sudah) return;
            sudah = true;
            if (a === x.arti) { benar++; b.classList.add("benar"); suaraKata.sah(7); setTimeout(() => { if (isi.isConnected) lanjut(); }, 700); return; }
            suaraKata.salah();
            isi.replaceChildren(titik(), h("p", { class: "ketLatihan" }, `Bukan "${a}". Ini kartunya:`), isiKartu(x.k, x.arti, x.s), h("button", { class: "tombol utama", onclick: () => { audio.emit("ui.tekan"); lanjut(); } }, "Lanjut"), tutupnya());
          } }, a);
          return b;
        })), tutupnya());
    };
    const selesai = () => {
      if (benar === soal.length) suaraKata.selesai(true);
      isi.replaceChildren(h("h3", {}, `${benar} dari ${soal.length} benar`), h("p", { class: "ketLatihan" }, benar === soal.length ? "Semuanya nempel di kepala." : "Yang belum ingat nanti muncul lagi di pertarungan."), h("div", { class: "barisTombol" }, h("button", { class: "tombol utama", onclick: () => { audio.emit("ui.tekan"); bukaLatihan(); } }, "Lagi"), h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); tutupKartu(); } }, "Selesai")), tutupnya());
    };
    tutupKartu();
    kartu = h("div", { class: "lapisKartu" }, isi);
    buka_.append(kartu);
    tanya();
  }

  const tutup = () => { document.removeEventListener("keydown", tekan, true); lapis.remove(); saatTutup(); };
  const tekan = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === "Escape") { if (kartu) tutupKartu(); else tutup(); } };
  const buka_ = h("div", { class: "bukuTerbuka", role: "dialog", "aria-modal": true, "aria-label": "Buku Kata" },
    h("div", { class: "halamanBuku" }, h("div", { class: "kepalaBuku" }, h("h2", {}, "Buku Kata"), isian), h("div", { class: "saringBuku" }, ...saringEl, bintang), kiri, kabar, h("div", { class: "kakiBuku" }, mundur, nomor, maju)),
    h("div", { class: "halamanBuku" }, h("div", { class: "kepalaBuku kananBuku" }, latihan, salin, h("button", { class: "ikon", "aria-label": "Tutup Buku Kata", onclick: tutup }, SILANG())), maju_, kanan, h("a", { class: "sumberArti", href: "/kata/v1/LISENSI.txt", target: "_blank", rel: "noopener" }, "Sumber kata, level, dan artinya")));
  const lapis = h("div", { class: "lapis lapisBuku", onclick: (e) => { if (e.target === lapis) tutup(); } }, buka_);
  document.addEventListener("keydown", tekan, true);
  gambar();
  induk.append(lapis);
  void muatKosakata().then((x) => { kos = x; if (lapis.isConnected) gambar(); }).catch(() => {});
  return tutup;
}
