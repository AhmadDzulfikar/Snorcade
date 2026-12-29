import type { IdLawan } from "../../../shared/adu-kata/pertarungan";
import type { Look } from "../../../shared/look";
import { lapisKarakter, type Pandang, type Pose, SEL } from "../../art/karakter";
import { C, dataUrl, type Gambar } from "../../art/svg";
import { h } from "../../ui/dom";
import type { Gerak } from "./gerak";
import { type Gaya, gambarLawan } from "./seni/lawan";
import { teratai } from "./seni/latar";

/** Pose karakter kita dari wardrobe. Bajunya tidak digambar ulang, hanya tangan dan kakinya yang digerakkan. */
const POSE: Record<Gaya | "kuat", [Pandang, Pose]> = {
  siaga: ["samping", { tangan: [[-2, 26], [4, 26]] }], tidur: ["samping", { merem: true }],
  pikir: ["samping", { tangan: [[13, -9], [4, 26]] }],
  serang: ["samping", { tangan: [[25, -3], [21, 6]], kaki: [0, 5], senang: true }],
  kuat: ["samping", { tangan: [[19, -21], [24, -13]], kaki: [9, 11], senang: true, naik: 5 }],
  kena: ["samping", { merem: true, tangan: [[-17, 9], [-12, 15]] }], tahan: ["samping", { merem: true, tangan: [[18, 3], [20, 10]] }],
  senang: ["depan", { senang: true, kaki: [5, 5], tangan: [[-19, -19], [19, -19]] }], kalah: ["depan", { duduk: true, merem: true, tangan: [[-4, 27], [4, 27]], naik: -5 }],
};
export const potretPose = (look: Look, g: Gaya | "kuat"): Gambar => { const [v, p] = POSE[g]; return { w: SEL.w, h: SEL.h, isi: `<ellipse cx="66" cy="166" rx="32" ry="7" fill="${C.tinta}" opacity=".28"/><g transform="translate(6 16)">${lapisKarakter(look, v, p)}</g>` }; };

/** Satu orang atau lawan di atas daun teratai. Semua posenya disiapkan dulu, supaya bergantinya tidak berkedip. */
export class Petarung {
  readonly el = h("div", { class: "petarung" });
  readonly tubuh = h("div", { class: "tubuh" });
  private daun = h("img", { class: "daun", src: dataUrl(teratai()), alt: "" });
  private pose_ = new Map<string, HTMLImageElement>();
  private kini = "";
  private kembali = 0;
  constructor(readonly siapa: { look: Look } | { lawan: IdLawan }, private gerak: Gerak) {
    const daftar = ["siaga", "pikir", "serang", "kena", "tahan", "senang", "kalah", ...("look" in siapa ? ["kuat"] : ["tidur"])] as (Gaya | "kuat")[];
    for (const g of daftar) { const i = h("img", { src: dataUrl("look" in siapa ? potretPose(siapa.look, g) : gambarLawan(siapa.lawan, g as Gaya), 2), alt: "" }); this.pose_.set(g, i); this.tubuh.append(i); }
    this.el.classList.add("look" in siapa ? "orang" : `lawan-${siapa.lawan}`);
    this.el.append(this.daun, this.tubuh);
    this.pose("siaga");
  }
  pose(g: Gaya | "kuat", sebentar = 0) {
    clearTimeout(this.kembali);
    const nama = this.pose_.has(g) ? g : g === "kuat" ? "serang" : "siaga";
    if (nama !== this.kini) { this.pose_.get(this.kini)?.classList.remove("tampak"); this.pose_.get(nama)!.classList.add("tampak"); this.kini = nama; }
    this.el.dataset.pose = nama;
    if (sebentar) this.kembali = window.setTimeout(() => this.pose("siaga"), sebentar);
  }
  /** Terkena serangan: tersentak, dan daunnya tenggelam sedikit. */
  kena(kuat: number, arah: number) {
    this.pose("kena", 620);
    const g = Math.min(26, 6 + kuat * 0.6);
    void this.gerak.main(this.tubuh, [{ transform: "none" }, { transform: `translateX(${arah * g}px) rotate(${arah * g * 0.35}deg)` }, { transform: "none" }], 380);
    void this.gerak.main(this.daun, [{ transform: "none" }, { transform: `translateY(${5 + g * 0.25}px) scale(1.02, 0.9)` }, { transform: "none" }], 460);
  }
  async maju(arah: number, tingkat: number) {
    this.pose(tingkat >= 3 ? "kuat" : "serang");
    await this.gerak.main(this.tubuh, tingkat >= 3 ? [{ transform: "none" }, { transform: "scale(1.06, 0.86)", offset: 0.3 }, { transform: `translate(${arah * 26}px, -64px) rotate(${arah * 8}deg)`, offset: 0.75 }, { transform: `translate(${arah * 20}px, 0)` }] : [{ transform: "none" }, { transform: `translateX(${arah * -8}px)`, offset: 0.4 }, { transform: `translateX(${arah * 18}px)` }], tingkat >= 3 ? 420 : 220);
  }
  tutup() { clearTimeout(this.kembali); }
}
