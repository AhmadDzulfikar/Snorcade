import { type BarisRekor, papanRekor, papanSemuaGambar, type Setara, tulisLama } from "../../shared/puzzle/rekor";
import { NAMA_GAYA } from "../../shared/puzzle/potong";
import { sebutkan } from "../warga";
import { audio } from "../audio";
import { h } from "../ui/dom";
import { rekor } from "./simpanan";

const SVG = "http://www.w3.org/2000/svg";
const s = (tag: string, isi: Record<string, string | number>, ...anak: (SVGElement | string)[]) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(isi)) e.setAttribute(k, String(v)); e.append(...anak); return e; };
const tanggal = (t: number) => new Date(t).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" });
const kapan = (r: BarisRekor) => `${tulisLama(r.lama)}, ${tanggal(r.tanggal)}`;

/** Grafik garis kecil: waktu dari percobaan pertama sampai terakhir. Makin ke bawah makin cepat. */
function grafik(baris: readonly BarisRekor[]): HTMLElement | null {
  const d = [...baris].sort((a, b) => a.tanggal - b.tanggal);
  if (d.length < 2) return null;
  const [W, H, L, T, B] = [520, 118, 66, 14, 24];
  const [min, max] = [Math.min(...d.map((r) => r.lama)), Math.max(...d.map((r) => r.lama))];
  const x = (i: number) => L + 8 + (i / (d.length - 1)) * (W - L - 26);
  const y = (v: number) => T + (max === min ? 0.5 : (max - v) / (max - min)) * (H - T - B);
  const ket = h("div", { class: "ketGrafik", hidden: true });
  const tegak = s("line", { x1: 0, x2: 0, y1: T - 6, y2: H - B + 6, class: "tegakGrafik", visibility: "hidden" });
  // Percobaan yang banyak: titiknya hanya di ujung dan yang tercepat, supaya garisnya tetap terbaca.
  const cepat = d.reduce((n, r, i) => (r.lama < d[n]!.lama ? i : n), 0);
  const titik = d.map((r, i) => (d.length <= 14 || i === 0 || i === d.length - 1 || i === cepat ? s("circle", { cx: x(i), cy: y(r.lama), r: i === cepat ? 6 : 4.5, class: i === cepat ? "titikCepat" : "titikGrafik" }) : null)).filter((t) => t !== null);
  const g = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Waktu dari percobaan pertama ${tulisLama(d[0]!.lama)} sampai terakhir ${tulisLama(d.at(-1)!.lama)}` },
    ...(max === min ? [max] : [max, min]).flatMap((v) => [s("line", { x1: L, x2: W - 8, y1: y(v), y2: y(v), class: "bantuGrafik" }), s("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, tulisLama(v))]),
    s("polyline", { points: d.map((r, i) => `${x(i)},${y(r.lama)}`).join(" "), class: "garisGrafik" }), tegak, ...titik,
    s("text", { x: x(0), y: H - 5, "text-anchor": "start" }, "Pertama"), s("text", { x: x(d.length - 1), y: H - 5, "text-anchor": "end" }, "Terakhir"));
  const el = h("div", { class: "grafikRekor" }, h("h3", {}, "Dari pertama sampai terakhir"), g as unknown as Node, ket);
  g.addEventListener("pointermove", (e) => {
    const r = g.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.min(d.length - 1, Math.max(0, Math.round(((px - L - 8) / (W - L - 26)) * (d.length - 1))));
    tegak.setAttribute("x1", String(x(i))); tegak.setAttribute("x2", String(x(i))); tegak.setAttribute("visibility", "visible");
    ket.hidden = false;
    ket.textContent = `Ke-${i + 1}: ${kapan(d[i]!)}`;
    ket.style.left = `${(x(i) / W) * 100}%`;
  });
  g.addEventListener("pointerleave", () => { ket.hidden = true; tegak.setAttribute("visibility", "hidden"); });
  return el;
}
const selisih = (v: number | null) => (v === null ? "Pertama" : v === 0 ? "sama" : `${v < 0 ? "-" : "+"}${tulisLama(Math.abs(v))}`);

/** Buku catatan gajah. Hanya membandingkan yang benar-benar setara. */
export function bukaBuku(induk: HTMLElement, p: Setara & { judul: string }, onTutup: () => void = () => {}): { tutup: () => void; segarkan: () => void } {
  let semua = false;
  const isi = h("div", { class: "isiBuku" });
  const tab = [["Gambar ini", false], ["Semua gambar", true]] as const;
  const tombolTab = tab.map(([n, v]) => h("button", { "aria-pressed": String(v === semua), onclick: () => { audio.emit("ui.tekan"); semua = v; void tampil(); } }, n));
  async function tampil() {
    tombolTab.forEach((t, i) => t.setAttribute("aria-pressed", String(tab[i]![1] === semua)));
    const d = await rekor.daftar();
    const baris = semua ? papanSemuaGambar(d, p) : papanRekor(d, p);
    const syarat = `${p.jumlah.toLocaleString("id-ID")} keping, ${NAMA_GAYA[p.gaya]}${p.kejutan ? " + kejutan" : ""}, ${p.mode === "garis" ? "Ada garis" : "Polos"}${p.putar ? ", terputar" : ""}`;
    const kepala = ["", "Waktu", semua ? "Gambar" : "Selisih", "Pemain", "Tanggal", "Petunjuk"];
    isi.replaceChildren(h("p", { class: "syaratBuku" }, semua ? syarat : `${p.judul}. ${syarat}`), ...(baris.length ? [
      semua ? "" : (grafik(baris) ?? ""),
      h("div", { class: "gulungBuku" }, h("table", {}, h("thead", {}, h("tr", {}, ...kepala.map((k) => h("th", { scope: "col" }, k || h("span", { class: "sembunyi" }, "Peringkat"))))), h("tbody", {}, ...baris.slice(0, 60).map((r) => h("tr", { class: r.peringkat === 1 ? "juara" : undefined }, h("td", {}, String(r.peringkat)), h("td", {}, h("b", {}, tulisLama(r.lama))), h("td", {}, semua ? r.judul : selisih(r.selisih)), h("td", {}, sebutkan(r.pemain)), h("td", {}, tanggal(r.tanggal)), h("td", {}, r.petunjuk ? `${r.petunjuk}x` : "Tidak pakai"))))))] : [h("p", { class: "bukuKosong" }, "Halamannya masih kosong. Gajahnya siap mencatat begitu puzzle ini selesai.")]));
  }
  const tutup = () => { document.removeEventListener("keydown", tombol, true); lapis.remove(); onTutup(); };
  const tombol = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); tutup(); } };
  document.addEventListener("keydown", tombol, true);
  const lapis = h("div", { class: "lapis lapisBuku", onclick: (e) => { if (e.target === lapis) tutup(); } }, h("div", { class: "bukuRekor", role: "dialog", "aria-modal": true, "aria-label": "Buku rekor" }, h("header", {}, h("h2", {}, "Catatan gajah"), h("div", { class: "saklar tabBuku" }, ...tombolTab), h("button", { class: "tutupBuku", "aria-label": "Tutup buku", onclick: tutup }, "×")), isi));
  induk.append(lapis);
  void tampil();
  return { tutup, segarkan: () => void tampil() };
}
