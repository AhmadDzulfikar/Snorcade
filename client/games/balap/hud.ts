import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import type { Jalur } from "../../../shared/balap/jalur";
import { h } from "../../ui/dom";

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
  private kabarTimer = 0;
  private lampuTadi = -1;

  constructor(j: Jalur, peserta: readonly { id: string; warna: string; utama: boolean }[]) {
    this.jumlah.textContent = `/ ${peserta.length}`;
    this.barisLampu = h("div", { class: "lampuStart" }, ...this.lampu);
    const xs = [...j.x];
    const zs = [...j.z];
    const [x0, x1, z0, z1] = [Math.min(...xs) - 12, Math.max(...xs) + 12, Math.min(...zs) - 12, Math.max(...zs) + 12];
    const peta = elSvg("svg", { viewBox: `${x0} ${z0} ${x1 - x0} ${z1 - z0}`, class: "minimap", "aria-hidden": "true" });
    const d = `M${xs.filter((_, i) => i % 4 === 0).map((x, i) => `${x.toFixed(1)} ${zs[i * 4]!.toFixed(1)}`).join("L")}Z`;
    peta.append(elSvg("path", { d, fill: "none", stroke: "#16303D", "stroke-width": 15, "stroke-linejoin": "round" }), elSvg("path", { d, fill: "none", stroke: "#FFF4DC", "stroke-width": 8.5, "stroke-linejoin": "round" }));
    const g = j.titik(0, 0);
    peta.append(elSvg("circle", { cx: g.x, cy: g.z, r: 3, fill: "#C93A24" }));
    for (const p of [...peserta].sort((a, b) => Number(a.utama) - Number(b.utama))) {
      const c = elSvg("circle", { r: p.utama ? 8 : 5, fill: p.warna, stroke: "#16303D", "stroke-width": p.utama ? 3 : 2 });
      this.titik.set(p.id, c);
      peta.append(c);
    }
    this.el = h("div", { class: "hudBalap" },
      h("div", { class: "posisiBalap" }, this.posisi, this.jumlah),
      h("div", { class: "lapBalap" }, h("div", {}, "Lap ", this.lap), this.waktu, this.terbaik),
      peta as unknown as HTMLElement, this.barisLampu, this.kabar, this.balik, this.nama);
  }

  perbarui(r: Balapan, aku: Peserta) {
    const tulis = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
    tulis(this.posisi, String(aku.posisi));
    tulis(this.lap, `${r.lapKe(aku)} / ${r.data.lap}`);
    tulis(this.waktu, waktuTeks(aku.total ?? Math.max(0, r.waktu * 1000)));
    tulis(this.terbaik, aku.lap.length ? `Terbaik ${waktuTeks(Math.min(...aku.lap))}` : "");
    this.balik.hidden = aku.terbalik < 1;
    for (const p of r.peserta) this.titik.get(p.id)?.setAttribute("transform", `translate(${p.kart.x.toFixed(1)} ${p.kart.z.toFixed(1)})`);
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
