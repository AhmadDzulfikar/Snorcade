import { dinding, type FotoDinding } from "../dinding";
import { audio } from "../audio";
import { h } from "./dom";

const NAMA = ["Kiri", "Kedua", "Ketiga", "Kanan"];
const WARNA = ["var(--kunyit)", "var(--mint)", "var(--permen)", "var(--tomat)"];
const lukis = (f: FotoDinding, label: string) => { const k = h("canvas", { width: f.gambar.width, height: f.gambar.height, role: "img", "aria-label": label }); k.getContext("2d")!.drawImage(f.gambar, 0, 0); return k; };

/** Isi panel dinding foto: satu pigura yang diperbesar, dan koleksi untuk menggantinya. */
export function galeri(o: { awal: number; keFoto: () => void; /** Foto berdua juga hilang dari lobby pasangan. */ onHapus: (id: string) => void; namaDia: () => string | null }) {
  let ke = o.awal;
  let yakin = false;
  const el = h("div", { class: "galeri" });
  const gambar = () => {
    const p = dinding.pigura;
    const f = p[ke] ?? null;
    const pilih = h("div", { class: "pilihPigura", role: "tablist", "aria-label": "Pigura" }, ...p.map((x, i) => {
      const b = h("button", { role: "tab", "aria-selected": String(i === ke), "aria-label": `Pigura ${NAMA[i]}`, onclick: () => { audio.emit("ui.tekan"); ke = i; yakin = false; gambar(); } }, x ? lukis(x, "") : h("i", {}));
      b.style.setProperty("--w", WARNA[i]!);
      return b;
    }));
    const hapus = h("button", { class: "tombol kecil", onclick: () => {
      audio.emit("ui.tekan");
      if (!yakin) { yakin = true; return gambar(); }
      yakin = false;
      dinding.turunkan(f!.id);
      o.onHapus(f!.id);
    } }, yakin ? "Yakin, hapus" : "Hapus foto");
    const lain = dinding.daftar.filter((x) => x.id !== f?.id);
    el.replaceChildren(pilih,
      h("div", { class: "fotoBesar" }, f ? lukis(f, "Foto di dinding") : h("div", { class: "piguraKosong" }, h("p", {}, "Pigura ini masih kosong."), h("button", { class: "tombol utama", onclick: o.keFoto }, "Foto dulu yuk"))),
      h("div", { class: "kananGaleri" },
        lain.length ? h("h3", {}, f ? "Ganti dengan" : "Pasang") : null,
        lain.length ? h("div", { class: "koleksi" }, ...lain.map((x, i) => h("button", { "aria-label": `Pasang foto ${i + 1}`, onclick: () => { audio.emit("ui.tekan"); yakin = false; dinding.pasang(ke, x.id); } }, lukis(x, "")))) : null,
        f ? hapus : null,
        f && yakin && f.id.startsWith("dua-") ? h("p", { class: "catatan" }, `Hilang juga dari lobby ${o.namaDia() ?? "pasanganmu"}.`) : null));
  };
  gambar();
  return { el, lepas: dinding.pantau(gambar) };
}
