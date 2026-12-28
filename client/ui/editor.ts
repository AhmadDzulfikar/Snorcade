import { AKSESORI, JUMLAH, type Look, lookAcak, type Profile, rapikanNama } from "../../shared/look";
import { lapisKarakter, potret, WARNA } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { suara } from "../audio";
import { h } from "./dom";

type KunciAngka = keyof typeof JUMLAH;
interface Bagian { judul: string; kunci: KunciAngka; warna?: readonly string[]; area?: [number, number, number, number] }
const KEPALA: [number, number, number, number] = [4, -8, 112, 112];
const BADAN: [number, number, number, number] = [16, 78, 88, 80];

const TAB: { nama: string; isi: (l: Look) => Bagian[] }[] = [
  { nama: "Rambut", isi: (l) => (l.penutup === "rambut"
    ? [{ judul: "Gaya", kunci: "rambut", area: KEPALA }, { judul: "Warna rambut", kunci: "warnaRambut", warna: WARNA.rambut }]
    : [{ judul: "Gaya", kunci: "hijab", area: KEPALA }, { judul: "Warna hijab", kunci: "warnaHijab", warna: WARNA.hijab }]) },
  { nama: "Muka", isi: () => [{ judul: "Kulit", kunci: "kulit", warna: WARNA.kulit }, { judul: "Mata", kunci: "mata", area: [22, 40, 76, 50] }, { judul: "Mulut", kunci: "mulut", area: [22, 40, 76, 50] }] },
  { nama: "Baju", isi: () => [{ judul: "Baju", kunci: "baju", area: [22, 80, 76, 56] }, { judul: "Celana atau rok", kunci: "bawahan", area: BADAN }, { judul: "Sepatu", kunci: "sepatu", area: [30, 112, 60, 46] }] },
  { nama: "Aksesori", isi: () => [] },
];
const NAMA_AKSESORI = { kacamata: "Kacamata", topi: "Topi", tas: "Tas kecil", bando: "Bando telinga" } as const;

/** Editor karakter. Dipakai saat pertama masuk dan lewat cermin. */
export function editorKarakter(o: { awal: Profile; tombol: string; onSelesai: (p: Profile) => void; onBatal?: () => void }) {
  let look = { ...o.awal.look };
  let tab = 0;
  let putar = 0;
  let salam = 0;
  const PUTAR = ["bawah-diam", "samping-diam", "atas-diam"] as const;

  const gambar = h("img", { alt: "Karaktermu", draggable: "false" });
  const lihat = h("button", { class: "lihat", type: "button", "aria-label": "Putar karakter", onclick: () => { putar = (putar + 1) % 3; suara.pop(); segarkan(); } }, gambar);
  const nama = h("input", { class: "isian", type: "text", "aria-label": "Nama kamu", placeholder: "Nama kamu", autocomplete: "off", enterkeyhint: "done" });
  nama.value = o.awal.name;
  nama.addEventListener("input", () => { const r = rapikanNama(nama.value); if (r !== nama.value) nama.value = r; });
  const tabs = h("div", { class: "tab", role: "tablist" });
  const isi = h("div", { class: "pilihan" });

  const thumb = (l: Look, [x, y, w, t]: [number, number, number, number]) => dataUrl({ w, h: t, isi: `<g transform="translate(${-x} ${-y})">${lapisKarakter(l)}</g>` });
  function pantul() {
    lihat.classList.remove("kenyal");
    void lihat.offsetWidth;
    lihat.classList.add("kenyal");
  }
  function ubah(l: Partial<Look>) {
    look = { ...look, ...l };
    suara.pop();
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
    tabs.replaceChildren(...TAB.map((t, i) => h("button", { type: "button", role: "tab", "aria-selected": String(i === tab), onclick: () => { tab = i; isi.scrollTop = 0; suara.pop(); gambarIsi(); } }, t.nama)));
    const blok: Node[] = [];
    if (tab === 0) {
      blok.push(h("div", { class: "saklar" }, ...(["rambut", "hijab"] as const).map((p) =>
        h("button", { type: "button", "aria-pressed": String(look.penutup === p), onclick: () => ubah({ penutup: p }) }, p === "rambut" ? "Rambut" : "Hijab"))));
    }
    for (const b of TAB[tab]!.isi(look)) {
      blok.push(h("h3", {}, b.judul), h("div", { class: b.warna ? "warna" : "gaya" }, ...Array.from({ length: JUMLAH[b.kunci] }, (_, i) => {
        const el = h("button", { type: "button", "aria-label": `${b.judul} ${i + 1}`, "aria-pressed": String(look[b.kunci] === i), onclick: () => ubah({ [b.kunci]: i }) },
          b.area ? h("img", { src: thumb({ ...look, topi: false, bando: false, [b.kunci]: i }, b.area), alt: "" }) : null);
        if (b.warna) el.style.backgroundColor = b.warna[i]!;
        return el;
      })));
    }
    if (tab === 3) {
      blok.push(h("div", { class: "gaya besar" }, ...AKSESORI.map((a) => h("button", { type: "button", "aria-pressed": String(look[a]), onclick: () => ubah({ [a]: !look[a] }) },
        h("img", { src: thumb({ ...look, kacamata: false, topi: false, tas: false, bando: false, [a]: true }, a === "tas" ? BADAN : KEPALA), alt: "" }), NAMA_AKSESORI[a]))));
    }
    isi.replaceChildren(...blok);
  }

  const form = h("form", { class: "editor" },
    h("div", { class: "kiri" }, lihat, nama, h("button", { class: "tombol kecil", type: "button", onclick: () => ubah(lookAcak()) }, "Acak")),
    h("div", { class: "kananEditor" }, tabs, isi),
    h("div", { class: "bawah" }, o.onBatal ? h("button", { class: "tombol", type: "button", onclick: o.onBatal }, "Batal") : null, h("button", { class: "tombol utama", type: "submit" }, o.tombol)));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = rapikanNama(nama.value).trim();
    if (!name) { nama.focus(); nama.classList.remove("goyang"); void nama.offsetWidth; nama.classList.add("goyang"); return; }
    suara.koin();
    o.onSelesai({ name, look });
  });
  segarkan();
  gambarIsi();
  return form;
}
