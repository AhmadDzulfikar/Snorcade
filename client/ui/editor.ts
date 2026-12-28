import { type Aksesori, DI_KEPALA, type Jenis, JUMLAH, KERUDUNG, type Look, lookAcak, PILIHAN, type Profile, rapikanNama } from "../../shared/look";
import { lapisKarakter, potret, WARNA } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "./dom";

type Area = [number, number, number, number];
type KunciAngka = "rambut" | "baju" | "bawahan" | keyof typeof JUMLAH;
interface Bagian { judul: string; kunci: KunciAngka; jumlah: number; nama?: readonly string[]; warna?: readonly string[]; area?: Area }
const KEPALA: Area = [4, -8, 112, 112];
const MUKA: Area = [18, 38, 84, 54];
const warna = (judul: string, kunci: keyof typeof JUMLAH, w: readonly string[]): Bagian => ({ judul, kunci, jumlah: JUMLAH[kunci], warna: w });

const TAB: { nama: string; isi: (l: Look) => Bagian[] }[] = [
  { nama: "Kepala", isi: (l) => (l.kepala === "kerudung"
    ? [{ judul: "Gaya kerudung", kunci: "kerudung", jumlah: 4, nama: KERUDUNG, area: KEPALA }, warna("Warna kerudung", "warnaKerudung", WARNA.kerudung)]
    : [{ judul: "Gaya rambut", kunci: "rambut", jumlah: 8, nama: PILIHAN[l.jenis].rambut, area: KEPALA }, warna("Warna rambut", "warnaRambut", WARNA.rambut)]) },
  { nama: "Muka", isi: () => [warna("Kulit", "kulit", WARNA.kulit), { judul: "Mata", kunci: "mata", jumlah: JUMLAH.mata, area: MUKA }, { judul: "Mulut", kunci: "mulut", jumlah: JUMLAH.mulut, area: MUKA }] },
  { nama: "Baju", isi: (l) => {
    const p = PILIHAN[l.jenis];
    const dress = l.jenis === "cewek" && l.baju === 4;
    return [
      { judul: "Baju", kunci: "baju", jumlah: p.baju.length, nama: p.baju, area: [20, 78, 80, 68] }, warna("Warna baju", "warnaBaju", WARNA.baju),
      ...(dress ? [] : [{ judul: "Bawahan", kunci: "bawahan" as const, jumlah: p.bawahan.length, nama: p.bawahan, area: [20, 104, 80, 54] as Area }, warna("Warna bawahan", "warnaBawahan", WARNA.bawahan)]),
      { judul: "Sepatu", kunci: "sepatu", jumlah: JUMLAH.sepatu, area: [30, 116, 60, 42] },
    ];
  } },
  { nama: "Aksesori", isi: () => [] },
];
const NAMA_AKSESORI: Record<Aksesori, string> = { topi: "Topi", peci: "Peci", headphone: "Headphone", tas: "Tas", bando: "Bando telinga", pita: "Pita" };
const TANPA = { topi: false, peci: false, headphone: false, tas: false, bando: false, pita: false };

const potong = (l: Look, [x, y, w, t]: Area) => dataUrl({ w, h: t, isi: `<g transform="translate(${-x} ${-y})">${lapisKarakter(l)}</g>` });
/** Karakter contoh untuk layar pilih jenis. Rambut biasa, tidak pernah berkerudung. */
const contoh = (jenis: Jenis, bawaan: Partial<Look>): Look => ({
  ...lookAcak(jenis, () => 0), rambut: jenis === "cowok" ? 7 : 6, warnaRambut: 1, mata: 1, kulit: 1, baju: jenis === "cowok" ? 2 : 3, warnaBaju: jenis === "cowok" ? 2 : 6,
  warnaBawahan: 0, topi: false, peci: false, headphone: false, bando: false, pita: false, tas: false, kacamata: false, aksen: false, ...bawaan,
});

/** Langkah pertama: cowok atau cewek. */
export function pilihJenis(bawaan: Partial<Look>, onPilih: (l: Look) => void) {
  const kartu = (jenis: Jenis, nama: string) => {
    const l = contoh(jenis, bawaan);
    return h("button", { class: "kartuJenis", type: "button", onclick: () => { audio.emit("emote.1"); onPilih(l); } }, h("img", { src: dataUrl(potret(l), 2), alt: "", draggable: "false" }), nama);
  };
  return h("div", { class: "pilihJenis" }, h("h2", {}, "Kamu yang mana?"), h("div", { class: "duaJenis" }, kartu("cowok", "Cowok"), kartu("cewek", "Cewek")));
}

/** Editor karakter. Dipakai saat pertama masuk dan lewat cermin. */
export function editorKarakter(o: { awal: Profile; tombol: string; onSelesai: (p: Profile) => void; onBatal?: () => void }) {
  let look = { ...o.awal.look };
  // Kalau bolak-balik cowok dan cewek, pilihan masing-masing tetap diingat selama wardrobe terbuka.
  const ingat: Partial<Record<Jenis, Look>> = {};
  let tab = 0;
  let putar = 0;
  let salam = 0;
  const PUTAR = ["bawah-diam", "samping-diam", "atas-diam"] as const;

  const gambar = h("img", { alt: "Karaktermu", draggable: "false" });
  const lihat = h("button", { class: "lihat", type: "button", "aria-label": "Putar karakter", onclick: () => { putar = (putar + 1) % 3; audio.emit("ui.tekan"); segarkan(); } }, gambar);
  const nama = h("input", { class: "isian", type: "text", "aria-label": "Nama kamu", placeholder: "Nama kamu", autocomplete: "off", enterkeyhint: "done" });
  nama.value = o.awal.name;
  nama.addEventListener("input", () => { const r = rapikanNama(nama.value); if (r !== nama.value) nama.value = r; });
  const tabs = h("div", { class: "tab", role: "tablist" });
  const isi = h("div", { class: "pilihan" });
  const jenisEl = h("div", { class: "saklar jenis" });

  function pantul() {
    lihat.classList.remove("kenyal");
    void lihat.offsetWidth;
    lihat.classList.add("kenyal");
  }
  function gantiJenis(jenis: Jenis) {
    if (jenis === look.jenis) return;
    ingat[look.jenis] = look;
    const { kulit, warnaBaju } = look;
    look = ingat[jenis] ?? contoh(jenis, { kulit, warnaBaju, mata: look.mata, mulut: look.mulut, warnaRambut: look.warnaRambut, sepatu: look.sepatu });
    ubah({});
  }
  function pasangAksesori(a: Aksesori) {
    const lain = DI_KEPALA.includes(a) ? Object.fromEntries(DI_KEPALA.map((x) => [x, false])) : {};
    ubah({ ...lain, [a]: !look[a] });
  }
  function ubah(l: Partial<Look>) {
    look = { ...look, ...l };
    audio.emit("ui.tekan");
    putar = 0;
    pantul();
    // Sesekali dia melambai karena senang.
    clearTimeout(salam);
    gambar.src = dataUrl(potret(look, Math.random() < 0.35 ? "lambai-a" : "bawah-diam"), 2);
    salam = window.setTimeout(segarkan, 700);
    gambarIsi();
  }
  function segarkan() { gambar.src = dataUrl(potret(look, PUTAR[putar]!), 2); }

  function gambarIsi() {
    tabs.replaceChildren(...TAB.map((t, i) => h("button", { type: "button", role: "tab", "aria-selected": String(i === tab), onclick: () => { tab = i; isi.scrollTop = 0; audio.emit("ui.tekan"); gambarIsi(); } }, t.nama)));
    jenisEl.replaceChildren(...(["cowok", "cewek"] as const).map((j) => h("button", { type: "button", "aria-pressed": String(look.jenis === j), onclick: () => gantiJenis(j) }, j === "cowok" ? "Cowok" : "Cewek")));
    const blok: Node[] = [];
    const kotak = (label: string, dipilih: boolean, gambar: string, onclick: () => void, teks: string | null) =>
      h("button", { type: "button", "aria-label": label, "aria-pressed": String(dipilih), onclick }, h("img", { src: gambar, alt: "" }), teks);
    if (tab === 0 && look.jenis === "cewek") {
      blok.push(h("div", { class: "saklar" }, ...(["rambut", "kerudung"] as const).map((p) =>
        h("button", { type: "button", "aria-pressed": String(look.kepala === p), onclick: () => ubah({ kepala: p }) }, p === "rambut" ? "Rambut" : "Kerudung"))));
    }
    for (const b of TAB[tab]!.isi(look)) {
      blok.push(h("h3", {}, b.judul), h("div", { class: b.warna ? "warna" : "gaya" }, ...Array.from({ length: b.jumlah }, (_, i) => {
        const label = b.nama?.[i] ?? `${b.judul} ${i + 1}`;
        const pilih = () => ubah({ [b.kunci]: i });
        if (b.area) return kotak(label, look[b.kunci] === i, potong({ ...look, ...TANPA, [b.kunci]: i }, b.area), pilih, null);
        const el = h("button", { type: "button", "aria-label": label, "aria-pressed": String(look[b.kunci] === i), onclick: pilih });
        el.style.backgroundColor = b.warna![i]!;
        return el;
      })));
    }
    if (tab === 1) {
      const p = PILIHAN[look.jenis];
      blok.push(h("h3", {}, "Tambahan"), h("div", { class: "gaya besar" },
        kotak(p.aksen, look.aksen, potong({ ...look, ...TANPA, kacamata: false, aksen: true }, MUKA), () => ubah({ aksen: !look.aksen }), p.aksen),
        kotak("Kacamata", look.kacamata, potong({ ...look, ...TANPA, aksen: false, kacamata: true }, MUKA), () => ubah({ kacamata: !look.kacamata }), "Kacamata")));
    }
    if (tab === 3) {
      blok.push(h("div", { class: "gaya besar" }, ...PILIHAN[look.jenis].aksesori.map((a) =>
        kotak(NAMA_AKSESORI[a], look[a], potong({ ...look, ...TANPA, [a]: true }, a === "tas" ? [16, 78, 88, 80] : KEPALA), () => pasangAksesori(a), NAMA_AKSESORI[a]))));
    }
    isi.replaceChildren(...blok);
  }

  const form = h("form", { class: "editor" },
    h("div", { class: "kiri" }, lihat, nama, h("button", { class: "tombol kecil", type: "button", onclick: () => {
      const baru = lookAcak(look.jenis);
      // Yang sudah memilih kerudung tetap berkerudung.
      ubah(look.kepala === "kerudung" ? { ...baru, kepala: "kerudung" } : baru);
    } }, "Acak")),
    h("div", { class: "kananEditor" }, jenisEl, tabs, isi),
    h("div", { class: "bawah" }, o.onBatal ? h("button", { class: "tombol", type: "button", onclick: o.onBatal }, "Batal") : null, h("button", { class: "tombol utama", type: "submit" }, o.tombol)));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = rapikanNama(nama.value).trim();
    if (!name) { nama.focus(); nama.classList.remove("goyang"); void nama.offsetWidth; nama.classList.add("goyang"); return; }
    audio.emit("ui.simpan");
    o.onSelesai({ name, look });
  });
  segarkan();
  gambarIsi();
  return form;
}
