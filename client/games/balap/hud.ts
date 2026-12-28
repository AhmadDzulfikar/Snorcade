import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import type { Jalur, Ruas } from "../../../shared/balap/jalur";
import { INFO_ITEM, type Item } from "../../../shared/balap/itemTable";
import { h } from "../../ui/dom";
import { ikonAwas, ikonItem } from "./ikonItem";

export function waktuTeks(ms: number): string {
  const m = Math.floor(ms / 60_000);
  const d = ((ms % 60_000) / 1000).toFixed(2).padStart(5, "0").replace(".", ",");
  return `${m}:${d}`;
}
const NS = "http://www.w3.org/2000/svg";
const elSvg = (n: string, a: Record<string, string | number>) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };

/** HUD di atas canvas. Hanya yang perlu: posisi, lap, waktu, minimap, dan kabar singkat. */
export class HudBalap {
  readonly el: HTMLElement;
  private posisi = h("b", {}, "1");
  private jumlah = h("span", {}, "/ 1");
  private lap = h("b", {});
  private waktu = h("span", {});
  private terbaik = h("span", { class: "lapTerbaik" });
  private kabar = h("div", { class: "kabarBalap", role: "status", hidden: true });
  private lampu = [0, 1, 2].map(() => h("i", {}));
  private barisLampu: HTMLElement;
  private balik = h("div", { class: "salahArah", hidden: true }, "Salah arah!");
  private nama = h("div", { class: "namaDia", hidden: true }, h("i", {}), h("span", {}));
  private titik = new Map<string, SVGElement>();
  private slot = h("div", { class: "slotItem", hidden: true }, h("div", {}), h("div", {}));
  private awas = h("div", { class: "awasItem", hidden: true }, h("img", { alt: "Awas, ada yang mengejar" }));
  private isiSlot = "";
  private laju = h("div", { class: "lajuBalap", hidden: true }, h("b", {}, "0"), " km/jam");
  private kabarTimer = 0;
  private lampuTadi = -1;

  constructor(j: Jalur, peserta: readonly { id: string; warna: string; utama: boolean }[]) {
    this.jumlah.textContent = `/ ${peserta.length}`;
    this.barisLampu = h("div", { class: "lampuStart" }, ...this.lampu);
    const xs = [...j.x];
    const zs = [...j.z];
    const [x0, x1, z0, z1] = [Math.min(...xs) - 12, Math.max(...xs) + 12, Math.min(...zs) - 12, Math.max(...zs) + 12];
    const peta = elSvg("svg", { viewBox: `${x0} ${z0} ${x1 - x0} ${z1 - z0}`, class: "minimap", "aria-hidden": "true" });
    const garis = (u: Ruas) => `M${[...u.x].map((x, i) => (i % 4 === 0 || i === u.n - 1 ? `${x.toFixed(1)} ${u.z[i]!.toFixed(1)}` : "")).filter(Boolean).join("L")}${u.tutup ? "Z" : ""}`;
    const tebal = (x1 - x0) / 210;
    for (const c of j.cabang) peta.append(elSvg("path", { d: garis(c.ruas), fill: "none", stroke: "#16303D", "stroke-width": 11 * tebal, "stroke-linejoin": "round" }));
    const d = garis(j);
    peta.append(elSvg("path", { d, fill: "none", stroke: "#16303D", "stroke-width": 15 * tebal, "stroke-linejoin": "round" }), elSvg("path", { d, fill: "none", stroke: "#FFF4DC", "stroke-width": 8.5 * tebal, "stroke-linejoin": "round" }));
    for (const c of j.cabang) peta.append(elSvg("path", { d: garis(c.ruas), fill: "none", stroke: "#F2CF8C", "stroke-width": 5 * tebal, "stroke-linejoin": "round" }));
    const g = j.titik(0, 0);
    peta.append(elSvg("circle", { cx: g.x, cy: g.z, r: 3 * tebal, fill: "#C93A24" }));
    for (const p of [...peserta].sort((a, b) => Number(a.utama) - Number(b.utama))) {
      const c = elSvg("circle", { r: (p.utama ? 8 : 5) * tebal, fill: p.warna, stroke: "#16303D", "stroke-width": (p.utama ? 3 : 2) * tebal });
      this.titik.set(p.id, c);
      peta.append(c);
    }
    this.el = h("div", { class: "hudBalap" },
      h("div", { class: "posisiBalap" }, this.posisi, this.jumlah),
      h("div", { class: "lapBalap" }, h("div", {}, "Lap ", this.lap), this.waktu, this.terbaik),
      peta as unknown as HTMLElement, this.barisLampu, this.kabar, this.balik, this.nama, this.laju, this.slot, this.awas);
  }

  perbarui(r: Balapan, aku: Peserta, laju: number | null) {
    const tulis = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
    tulis(this.posisi, String(aku.posisi));
    tulis(this.lap, `${r.lapKe(aku)} / ${r.data.lap}`);
    tulis(this.waktu, waktuTeks(aku.total ?? Math.max(0, r.waktu * 1000)));
    tulis(this.terbaik, aku.lap.length ? `Terbaik ${waktuTeks(Math.min(...aku.lap))}` : "");
    this.laju.hidden = laju === null;
    if (laju !== null) tulis(this.laju.firstElementChild as HTMLElement, String(laju));
    this.balik.hidden = aku.terbalik < 1;
    for (const p of r.peserta) this.titik.get(p.id)?.setAttribute("transform", `translate(${p.kart.x.toFixed(1)} ${p.kart.z.toFixed(1)})`);
  }
  /** Dua slot item. `undian` menampilkan gambar yang berganti cepat. */
  aturSlot(isi: readonly Item[], undian: Item | null, hp: HTMLButtonElement | null) {
    this.slot.hidden = false;
    const kunci = `${isi.join()}|${undian ?? ""}`;
    if (kunci === this.isiSlot) return;
    this.isiSlot = kunci;
    [0, 1].forEach((i) => {
      const el = this.slot.children[i]!;
      const acak = isi[i] === undefined && i === isi.length && undian;
      const gambar = isi[i] ?? (acak ? undian : null);
      el.className = acak ? "undi" : gambar ? "isi" : "";
      el.replaceChildren(...(gambar ? [h("img", { src: ikonItem(gambar), alt: INFO_ITEM[gambar].nama })] : []));
    });
    if (hp) { hp.hidden = isi.length === 0; if (isi[0]) hp.replaceChildren(h("img", { src: ikonItem(isi[0]), alt: "" })); }
  }
  aturAwas(oleh: "klepon" | "cilok" | null) {
    this.awas.hidden = oleh === null;
    if (oleh) { const g = this.awas.firstElementChild as HTMLImageElement; const s = ikonAwas(oleh); if (g.src !== s) g.src = s; }
  }
  /** 0 sampai 3 lampu merah, 4 berarti hijau. Mengembalikan true kalau berubah. */
  aturLampu(n: number): boolean {
    if (n === this.lampuTadi) return false;
    this.lampuTadi = n;
    this.barisLampu.hidden = n < 0;
    this.lampu.forEach((l, i) => (l.className = n === 4 ? "hijau" : i < n ? "merah" : ""));
    return true;
  }
  beritahu(t: string, lama = 1900) {
    this.kabar.textContent = t;
    this.kabar.hidden = true;
    void this.kabar.offsetWidth;
    this.kabar.hidden = false;
    clearTimeout(this.kabarTimer);
    this.kabarTimer = window.setTimeout(() => (this.kabar.hidden = true), lama);
  }
  /** Penanda nama pasangan. Di luar layar berubah jadi panah di tepi. */
  tandai(nama: string | null, x = 0, y = 0, diLuar = false) {
    this.nama.hidden = nama === null;
    if (nama === null) return;
    this.nama.lastElementChild!.textContent = nama;
    this.nama.classList.toggle("luar", diLuar);
    this.nama.classList.toggle("kiri", diLuar && x < innerWidth / 2);
    this.nama.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
  }
  hancur() { clearTimeout(this.kabarTimer); this.el.remove(); }
}

export interface BarisHasil { nama: string; total: number | null; lap: number | null; kita: boolean; perkiraan: boolean }
/** Tabel urutan dan tiga penghargaan kecil. */
export function layarHasil(judul: string, baris: BarisHasil[], hadiah: [string, string][]) {
  return h("div", { class: "hasilBalap" }, h("h2", {}, judul),
    h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "Nama"), h("th", {}, "Waktu"), h("th", {}, "Lap terbaik"))),
      h("tbody", {}, ...baris.map((b, i) => h("tr", { class: b.kita ? "kita" : undefined }, h("td", {}, String(i + 1)), h("td", {}, b.nama),
        h("td", {}, b.total === null ? "Belum finish" : `${b.perkiraan ? "± " : ""}${waktuTeks(b.total)}`), h("td", {}, b.lap === null ? "" : waktuTeks(b.lap)))))),
    hadiah.length ? h("div", { class: "hadiahBalap" }, ...hadiah.map(([a, b]) => h("div", {}, h("span", {}, a), h("b", {}, b)))) : null);
}
