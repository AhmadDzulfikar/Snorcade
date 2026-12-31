import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import type { Jalur, Ruas } from "../../../shared/balap/jalur";
import { INFO_ITEM, type Item } from "../../../shared/balap/itemTable";
import { h } from "../../ui/dom";
import { INFO_JURUS, type Jurus } from "../../../shared/balap/jurus";
import type { Look } from "../../../shared/look";
import { koin } from "../../art/karakter";
import { bentuk, C, dataUrl, lin, oval } from "../../art/svg";
import { ikonItem } from "./ikonItem";

/** Tanda perubahan pulau. */
const TANDA = {
  2: { judul: "Air lautnya naik!", ket: "Jalan pasirnya mau tenggelam", gambar: { w: 64, h: 64, isi: bentuk("M4 40Q14 14 34 18Q50 22 46 34Q40 28 34 32Q30 44 60 44V60H4z", "#4FC1BA") + lin("M12 50q8 -6 16 0t16 0t16 0", 4, C.susu) + oval(50, 14, 4, 4, "#BFF1EA") } },
  3: { judul: "Kura-kuranya bangun!", ket: "Siripnya jadi ramp raksasa", gambar: { w: 64, h: 64, isi: oval(32, 34, 27, 23, "#A9C96A") + oval(21, 30, 8, 9, C.susu) + oval(43, 30, 8, 9, C.susu) + oval(22, 31, 3.5, 4.5, C.tinta, false) + oval(42, 31, 3.5, 4.5, C.tinta, false) + bentuk("M24 45q8 6 16 0q-2 9 -8 9t-8 -9z", "#7A2B2B") + lin("M8 12l6 6M56 12l-6 6M32 3v7", 4, C.kunyit) } },
} as const;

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
  private lampu = [0, 1, 2].map(() => h("i", {}));
  private gas = h("b", { hidden: true }, "Gas!");
  private barisLampu: HTMLElement;
  private balik = h("div", { class: "salahArah", hidden: true }, "Salah arah!");
  private nama = h("div", { class: "namaOrang" });
  private label = new Map<string, HTMLElement>();
  private titik = new Map<string, SVGElement>();
  private slot = h("div", { class: "slotItem", hidden: true }, h("div", {}), h("div", {}));
  private isiSlot = "";
  private laju = h("div", { class: "lajuBalap", hidden: true }, h("b", {}, "0"), " km/jam");
  private lampuTadi = -1;
  private hantu!: SVGElement;
  private beda = h("span", { class: "bedaGhost", hidden: true, role: "status" });
  private bedaSampai = 0;
  private tanda = h("div", { class: "tandaPulau", hidden: true, role: "status" }, h("img", { alt: "" }), h("div", {}, h("b", {}), h("span", {}), h("i", {})));
  private tandaKe = 0;
  private tandaSampai = 0;
  /** Foto karakter sekaligus tombol jurus. */
  private foto: HTMLButtonElement | null = null;
  private fotoTadi = "";
  /** Cabang yang bisa terendam, di minimap. */
  private jalanRendam: SVGElement | null = null;

  constructor(j: Jalur, peserta: readonly { id: string; warna: string; utama: boolean }[], private o: { /** Lap tanpa henti, tanpa urutan. */ kejar?: boolean } = {}) {
    this.jumlah.textContent = `/ ${peserta.length}`;
    this.barisLampu = h("div", { class: "lampuStart" }, ...this.lampu, this.gas);
    const xs = [...j.x];
    const zs = [...j.z];
    const [x0, x1, z0, z1] = [Math.min(...xs) - 12, Math.max(...xs) + 12, Math.min(...zs) - 12, Math.max(...zs) + 12];
    const peta = elSvg("svg", { viewBox: `${x0} ${z0} ${x1 - x0} ${z1 - z0}`, class: "minimap", "aria-hidden": "true" });
    const garis = (u: Ruas) => `M${[...u.x].map((x, i) => (i % 4 === 0 || i === u.n - 1 ? `${x.toFixed(1)} ${u.z[i]!.toFixed(1)}` : "")).filter(Boolean).join("L")}${u.tutup ? "Z" : ""}`;
    const tebal = (x1 - x0) / 210;
    for (const c of j.cabang) peta.append(elSvg("path", { d: garis(c.ruas), fill: "none", stroke: "#16303D", "stroke-width": 11 * tebal, "stroke-linejoin": "round" }));
    const d = garis(j);
    peta.append(elSvg("path", { d, fill: "none", stroke: "#16303D", "stroke-width": 15 * tebal, "stroke-linejoin": "round" }), elSvg("path", { d, fill: "none", stroke: "#FFF4DC", "stroke-width": 8.5 * tebal, "stroke-linejoin": "round" }));
    for (const c of j.cabang) { const e = elSvg("path", { d: garis(c.ruas), fill: "none", stroke: "#F2CF8C", "stroke-width": 5 * tebal, "stroke-linejoin": "round" }); peta.append(e); if (c.id === j.data.babak?.rendam) this.jalanRendam = e; }
    const g = j.titik(0, 0);
    peta.append(elSvg("circle", { cx: g.x, cy: g.z, r: 3 * tebal, fill: "#C93A24" }));
    for (const p of [...peserta].sort((a, b) => Number(a.utama) - Number(b.utama))) {
      const c = elSvg("circle", { r: (p.utama ? 8 : 5) * tebal, fill: p.warna, stroke: "#16303D", "stroke-width": (p.utama ? 3 : 2) * tebal });
      this.titik.set(p.id, c);
      peta.append(c);
    }
    // Ghost: titik hijau berongga, di atas semua titik lain.
    this.hantu = elSvg("circle", { r: 5 * tebal, fill: "none", stroke: "#4FE08A", "stroke-width": 3 * tebal, visibility: "hidden" });
    peta.append(this.hantu);
    this.el = h("div", { class: "hudBalap" },
      h("div", { class: "posisiBalap", hidden: o.kejar === true }, this.posisi, this.jumlah),
      h("div", { class: "lapBalap" }, h("div", {}, "Lap ", this.lap), this.waktu, this.terbaik, this.beda),
      peta as unknown as HTMLElement, this.barisLampu, this.balik, this.nama, this.laju, this.slot, this.tanda);
  }
  /** Foto karakter di bawah slot item. Tekan F, atau ketuk di HP. */
  pasangJurus(look: Look, jurus: Jurus, hp: boolean, ketuk: () => void): HTMLButtonElement {
    const b = h("button", { type: "button", class: `fotoJurus${hp ? " hp" : ""}`, "aria-label": `Jurus ${INFO_JURUS[jurus].nama}` }, h("img", { src: dataUrl(koin(look), 2), alt: "" }), hp ? null : h("kbd", {}, "F"), h("span", {}, INFO_JURUS[jurus].nama));
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); ketuk(); });
    this.foto = b;
    return b;
  }
  /** `sisa` 0 sampai 1 selama jurusnya bekerja. */
  aturJurus(keadaan: "tunggu" | "siap" | "jalan" | "habis", sisa = 0) {
    if (!this.foto) return;
    if (keadaan === "jalan") this.foto.style.setProperty("--sisa", sisa.toFixed(2));
    if (keadaan === this.fotoTadi) return;
    this.fotoTadi = keadaan;
    this.foto.dataset.jurus = keadaan;
  }
  /** Tanda besar 3 detik sebelum pulaunya berubah, dan sedikit setelahnya. */
  aturTanda(t: { ke: 2 | 3; sisa: number } | null, rendam: boolean) {
    this.jalanRendam?.setAttribute("stroke", rendam ? "#4FC1BA" : "#F2CF8C");
    const now = performance.now();
    if (t) {
      if (this.tandaKe !== t.ke) {
        this.tandaKe = t.ke;
        const x = TANDA[t.ke];
        (this.tanda.firstElementChild as HTMLImageElement).src = dataUrl(x.gambar, 2);
        const [a, b] = this.tanda.lastElementChild!.children;
        a!.textContent = x.judul;
        b!.textContent = x.ket;
        this.tanda.hidden = false;
      }
      this.tandaSampai = now + 1_100;
      this.tanda.style.setProperty("--sisa", String(Math.max(0, t.sisa / 3).toFixed(3)));
    } else if (!this.tanda.hidden && now > this.tandaSampai) this.tanda.hidden = true;
    else if (!this.tanda.hidden) this.tanda.style.setProperty("--sisa", "0");
  }

  perbarui(r: Balapan, aku: Peserta, laju: number | null) {
    const tulis = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
    tulis(this.posisi, String(aku.posisi));
    tulis(this.lap, this.o.kejar ? String(aku.lap.length + 1) : `${r.lapKe(aku)} / ${r.data.lap}`);
    tulis(this.waktu, waktuTeks(aku.total ?? Math.max(0, r.waktu * 1000 - (this.o.kejar ? aku.lapMulai : 0))));
    if (!this.beda.hidden && performance.now() > this.bedaSampai) this.beda.hidden = true;
    tulis(this.terbaik, aku.lap.length ? `Terbaik ${waktuTeks(Math.min(...aku.lap))}` : "");
    this.laju.hidden = laju === null;
    if (laju !== null) tulis(this.laju.firstElementChild as HTMLElement, String(laju));
    this.balik.hidden = aku.terbalik < 1;
    for (const p of r.peserta) this.titik.get(p.id)?.setAttribute("transform", `translate(${p.kart.x.toFixed(1)} ${p.kart.z.toFixed(1)})`);
  }
  /** Selisih dengan Ghost di garis lap, tampil dua detik. */
  selisih(teks: string, menang: boolean) { this.beda.textContent = teks; this.beda.className = `bedaGhost ${menang ? "menang" : "kalah"}`; this.beda.hidden = false; this.bedaSampai = performance.now() + 2_000; }
  titikGhost(p: { x: number; z: number } | null) {
    this.hantu.setAttribute("visibility", p ? "visible" : "hidden");
    if (p) this.hantu.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.z.toFixed(1)})`);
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
  /** 0 sampai 3 lampu merah, 4 berarti hijau. Mengembalikan true kalau berubah. */
  aturLampu(n: number): boolean {
    if (n === this.lampuTadi) return false;
    this.lampuTadi = n;
    this.barisLampu.hidden = n < 0;
    this.gas.hidden = n !== 4;
    this.lampu.forEach((l, i) => (l.className = n === 4 ? "hijau" : i < n ? "merah" : ""));
    return true;
  }
  /** Penanda nama pemain lain. Di luar layar berubah jadi panah di tepi. */
  tandai(orang: readonly { id: string; nama: string; x: number; y: number; luar: boolean; warna?: readonly [string, string] }[]) {
    for (const [id, el] of this.label) if (!orang.some((o) => o.id === id)) el.hidden = true;
    for (const o of orang) {
      let el = this.label.get(o.id);
      if (!el) {
        el = h("div", { class: "namaDia" }, h("i", {}), h("span", {}, o.nama));
        if (o.warna) [el.style.backgroundColor, el.style.color] = [...o.warna];
        this.label.set(o.id, el);
        this.nama.append(el);
      }
      el.hidden = false;
      el.classList.toggle("luar", o.luar);
      el.classList.toggle("diKiri", o.luar && o.x < innerWidth / 2);
      el.style.transform = `translate(${o.x}px, ${o.y}px) translate(-50%, -100%)`;
    }
  }
  hancur() { this.el.remove(); }
}

export interface BarisHasil { nama: string; total: number | null; lap: number | null; kita: boolean; perkiraan: boolean }
/** Jeda antar baris tabel hasil, dalam detik. Bunyi "tik" memakai angka yang sama. */
export const JEDA_BARIS = 0.13;
/** Tabel urutan dan tiga penghargaan kecil. */
export function layarHasil(judul: string, baris: BarisHasil[], hadiah: [string, string][], ghost: string | null = null) {
  const nanti = (el: HTMLElement, urutan: number) => { el.style.animationDelay = `${0.05 + urutan * JEDA_BARIS}s`; return el; };
  return h("div", { class: "hasilBalap" }, h("h2", {}, judul), ghost ? h("p", { class: "ghostHasil" }, ghost) : null,
    h("table", {}, h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "Nama"), h("th", {}, "Waktu"), h("th", {}, "Lap terbaik"))),
      h("tbody", {}, ...baris.map((b, i) => nanti(h("tr", { class: b.kita ? "masukBaris kita" : "masukBaris" }, h("td", {}, String(i + 1)), h("td", {}, b.nama),
        h("td", {}, b.total === null ? "Belum finish" : `${b.perkiraan ? "± " : ""}${waktuTeks(b.total)}`), h("td", {}, b.lap === null ? "" : waktuTeks(b.lap))), i)))),
    hadiah.length ? h("div", { class: "hadiahBalap" }, ...hadiah.map(([a, b], i) => nanti(h("div", { class: "masukBaris" }, h("span", {}, a), h("b", {}, b)), baris.length + 0.8 + i * 1.6))) : null);
}
