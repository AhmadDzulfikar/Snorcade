import { dataUrl } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { bantuan, GagalKamera, type MasalahKamera } from "../kamera";
import type { Progres } from "../otak";
import type { MukaTerukur } from "../otak/potong";
import type { Panggung } from "../panggung";
import { ikonFoto } from "../seni/ikon";
import { nilSedih, nilTidur } from "../seni/mulut";
import { kepala, klik, type Layar, satuDua, tombol } from "./umum";

const LAMPU = 14;
/** Saran dari jumlah muka. Tidak pernah menghalangi, cuma mengingatkan. */
export function saranMuka(m: readonly MukaTerukur[], nama: readonly string[], satuKamera: boolean): string | null {
  const berdua = satuKamera && (nama[1] ?? "").trim() !== "";
  if (m.length === 0) return "Mukanya belum kelihatan. Geser ke tengah, ya";
  const potong = m.some((x) => x.x < 0.012 || x.x + x.w > 0.988 || x.y < 0 || x.y + x.h > 0.99);
  if (berdua && m.length === 1) return "Ajak dia masuk frame dong";
  if (m.length === 2 && potong) return "Rapat dikit, muka kalian belum muat";
  if (potong) return "Mundur dikit, mukanya kepotong";
  return null;
}
export const cukupTerang = (m: readonly MukaTerukur[]) => m.length > 0 && Math.min(...m.map((x) => Math.max(x.terang, x.puncak * 0.78))) > 0.27;

export function layarKamera(o: { p: Panggung; nama: readonly string[]; satuKamera: boolean; progres: () => Progres & { siap: boolean; gagal: boolean }; pantau: (f: () => void) => () => void; ulangUnduh: () => void; kembali: () => void; lanjut: () => void; namaKedua: (n: string) => void }): Layar {
  const { p } = o;
  const kaca = h("div", { class: "kaca" });
  const lampu = Array.from({ length: LAMPU }, (_, i) => { const e = h("i", { class: "bohlam" }); const a = (i / LAMPU) * Math.PI * 2 - Math.PI / 2; e.style.left = `${50 + Math.sign(Math.cos(a)) * Math.min(50, Math.abs(Math.cos(a)) * 62)}%`; e.style.top = `${50 + Math.sign(Math.sin(a)) * Math.min(50, Math.abs(Math.sin(a)) * 68)}%`; return e; });
  const cek = [["Kamera nyala", false], ["Muka kelihatan", false], ["Cahaya cukup", false]].map(([t]) => { const e = h("li", {}, h("i", {}, ikonFoto("centang")), h("span", {}, t as string)); return { el: e, ok: (v: boolean) => { if (v && !e.classList.contains("ok")) audio.emit("ui.simpan"); e.classList.toggle("ok", v); } }; });
  const saran = h("p", { class: "saranFoto", role: "status" });
  const tawar = h("div", { class: "tawarNama", hidden: true });
  const pilih = h("select", { class: "pilihKamera", "aria-label": "Pilih kamera" });
  const cermin = h("button", { class: "tombolAlat", "aria-pressed": "true", onclick: () => { klik(); p.orang.mirror = !p.orang.mirror; cermin.setAttribute("aria-pressed", String(p.orang.mirror)); p.segarkan(); } }, ikonFoto("mirror"), h("span", {}, "Mirror"));
  const alat = h("div", { class: "alatKamera", hidden: true }, h("label", {}, ikonFoto("kamera"), pilih), cermin);
  const lanjut = tombol("Sip, lanjut", () => o.lanjut(), true);
  const isiBar = h("i", {});
  const teksBar = h("span", {});
  const bar = h("div", { class: "barUnduh" }, teksBar, h("div", { class: "relUnduh", role: "progressbar", "aria-label": "Menyiapkan studio" }, isiBar));
  let ditawar = false;
  let hidup = false;

  const progres = () => {
    const x = o.progres();
    bar.hidden = x.siap;
    bar.classList.toggle("gagal", x.gagal);
    if (x.gagal) { teksBar.replaceChildren(typeof OffscreenCanvas === "undefined" ? "Browser ini perlu di-update supaya bisa memotong latar. Fotonya tetap jadi, dengan latar asli kamera. " : "Studionya gagal disiapkan. Bisa lanjut dengan latar asli kamera, atau ", h("button", { class: "tautan", onclick: () => { klik(); o.ulangUnduh(); } }, "coba lagi")); return; }
    const penuh = x.sudah >= x.total;
    teksBar.textContent = penuh ? "Sebentar, studionya lagi dirapikan..." : `Menyiapkan studio, ${satuDua(x.sudah)} dari ${satuDua(x.total)} MB`;
    isiBar.style.width = `${(x.sudah / x.total) * 100}%`;
    bar.classList.toggle("merapikan", penuh);
  };
  const lepas = o.pantau(progres);
  progres();

  const nyalakan = async (id?: string) => {
    kaca.replaceChildren(h("p", { class: "tungguKaca" }, "Lagi buka kamera..."));
    try {
      await p.kamera.buka(id ?? p.kamera.id);
      if (p.mati || !p.kamera.hidup) return;
      hidup = true;
      await isiKamera();
      kaca.replaceChildren(p.kanvas);
      ukur();
    } catch (e) { masalah(e instanceof GagalKamera ? e.jenis : "lain"); }
    segar();
  };
  const isiKamera = async () => {
    const d = await p.kamera.daftar();
    pilih.replaceChildren(...d.map((k) => { const x = h("option", { value: k.id }, k.nama); x.selected = k.id === p.kamera.id; return x; }));
    alat.hidden = !hidup;
  };
  const masalah = (m: MasalahKamera) => {
    hidup = false;
    const b = bantuan(m);
    kaca.replaceChildren(h("div", { class: "masalahKamera", role: "alert" }, h("img", { src: dataUrl(nilSedih(), 1.5), alt: "" }), h("h3", {}, b.judul), h("ol", {}, ...b.langkah.map((l) => h("li", {}, l))), tombol(b.tombol, () => void nyalakan(), true)));
    segar();
  };
  const ukur = () => { const r = kaca.getBoundingClientRect(); const d = Math.min(1.5, devicePixelRatio); p.aturUkuran(r.width * d, r.height * d); };
  const amati = new ResizeObserver(() => hidup && ukur());
  amati.observe(kaca);
  pilih.addEventListener("change", () => void nyalakan(pilih.value));
  p.kamera.onHilang = masalah;
  p.kamera.onDaftar = () => void isiKamera();
  // Cermin rias menampilkan kamera apa adanya, belum dipotong.
  p.aspek = 16 / 9;
  p.luar = 0;
  const hapusTadi = p.pilihan.hapusLatar;
  p.onLukis = (a) => { a.hapusLatar = false; a.latar = null; a.orang = [{ sumber: p.aku, orang: { ...p.orang, samakan: 0, letak: { x: 0, y: 0, z: Math.max(1, (p.kanvas.width / p.kanvas.height) / p.aspekSumber) }, setelan: { terang: 0, kontras: 0, hangat: 0, tepi: 0 }, gain: [1, 1], jungkir: false } }]; };

  const segar = () => {
    const m = p.muka;
    const wajah = hidup && m.length > 0;
    const terang = wajah && cukupTerang(m);
    const s = [hidup, wajah, terang];
    cek.forEach((c, i) => c.ok(s[i]!));
    const nyala = (hidup ? 5 : 0) + (wajah ? 5 : 0) + (terang ? 4 : 0);
    lampu.forEach((l, i) => l.classList.toggle("nyala", i < nyala));
    lanjut.disabled = !hidup;
    const siap = o.progres().siap;
    saran.textContent = !hidup ? "" : !siap ? (o.progres().gagal ? "" : "Muka dan cahaya dicek setelah studionya siap.") : wajah && !terang ? "Agak gelap. Coba hadap jendela atau nyalain lampu di depan muka" : saranMuka(m, o.nama, o.satuKamera) ?? "Cakep! Tinggal lanjut.";
    if (o.satuKamera && hidup && m.length === 2 && !(o.nama[1] ?? "").trim() && !ditawar) {
      ditawar = true;
      const i = h("input", { class: "isian", placeholder: "Nama dia", maxlength: 28, "aria-label": "Nama pasangan" });
      tawar.replaceChildren(h("p", {}, "Eh, berdua ya? Mau tambah namanya?"), h("div", { class: "barisTombol" }, i, tombol("Tambah", () => { if (i.value.trim()) o.namaKedua(i.value); tawar.hidden = true; }), tombol("Nggak usah", () => { tawar.hidden = true; })));
      tawar.hidden = false;
    }
  };
  p.onMuka = segar;
  const jam = setInterval(segar, 500);

  if (p.kamera.hidup) { hidup = true; kaca.append(p.kanvas); void isiKamera(); requestAnimationFrame(ukur); } else {
    kaca.replaceChildren(h("div", { class: "masalahKamera" }, h("img", { src: dataUrl(nilTidur(), 1.5), alt: "" }), h("h3", {}, "Kameranya masih merem"), h("p", {}, "Browser akan minta izin kamera. Gambarnya diolah di laptop ini, dan fotonya tidak pernah disimpan di server."), tombol("Nyalain kamera", () => void nyalakan(), true)));
  }
  segar();
  return {
    el: h("section", { class: "halamanFoto" }, kepala("Cek kamera", o.kembali), h("div", { class: "tengahFoto duaKolomKamera" }, h("div", { class: "cerminRias" }, kaca, ...lampu),
      h("div", { class: "panelFoto panelCek" }, h("ul", { class: "daftarCek" }, ...cek.map((c) => c.el)), saran, tawar, alat, bar, h("div", { class: "barisTombol" }, lanjut)))),
    tutup: () => { lepas(); clearInterval(jam); amati.disconnect(); p.onMuka = null; p.onLukis = null; p.kamera.onHilang = null; p.kamera.onDaftar = null; p.luar = 0.62; p.pilihan.hapusLatar = hapusTadi; },
  };
}
