import type { NamaSuara } from "../../audio/mix";
import { audio } from "../../audio";
import { ikonEmote } from "../../art/perabot";
import { bentuk, C, dataUrl, type Gambar, lin, oval } from "../../art/svg";
import { h } from "../../ui/dom";
import { kalimat, type Omongan } from "../../../shared/balap/celetuk";
import type { AksiSupir } from "./kart3d";

const SUARA_HEWAN: Record<Omongan["siapa"], string> = { oyen: "Mrrraow!", bebi: "Kwek!", joni: "Mbeeek.", tapi: "Hoaaam...", cici: "Ck ck ck." };

/** Dua emote yang hanya ada di balapan. Empat lainnya memakai gambar dan suara lobby. */
const JOGET: Gambar = { w: 90, h: 68, isi: oval(45, 16, 11, 11, C.kunyit) + lin("M45 28V46M45 32L26 22M45 32L62 42M45 46L34 62M45 46L60 58", 9) + lin("M45 28V46M45 32L26 22M45 32L62 42M45 46L34 62M45 46L60 58", 3.500, C.permen) + lin("M72 12v14M72 12l10 -3v12", 4) + oval(69, 27, 4, 3, C.tinta, false) + oval(79, 23, 4, 3, C.tinta, false) };
const KEJAR: Gambar = { w: 90, h: 68, isi: oval(42, 34, 25, 24, C.kunyit) + lin("M28 28l9 4M56 28l-9 4", 4.500) + bentuk("M30 40q12 5 24 0q-3 9 -12 9t-12 -9z", "#7A2B2B") + bentuk("M38 46h9v10q-4.500 6 -9 0z", "#E8647C") + lin("M70 40h14M78 33l7 7l-7 7", 4.500, C.tomat) };
interface IsiEmote { nama: string; gambar: Gambar; bunyi: NamaSuara; aksi: AksiSupir; lama: number }
export const EMOTE_BALAP: readonly IsiEmote[] = [
  { nama: "Hai!", gambar: ikonEmote(0), bunyi: "emote.1", aksi: "lambai", lama: 1.6 },
  { nama: "Sayang", gambar: ikonEmote(1), bunyi: "emote.2", aksi: "hati", lama: 1.8 },
  { nama: "Ngakak", gambar: ikonEmote(2), bunyi: "emote.3", aksi: "ngakak", lama: 1.6 },
  { nama: "Ngambek", gambar: ikonEmote(3), bunyi: "emote.4", aksi: "ngambek", lama: 1.8 },
  { nama: "Joget", gambar: JOGET, bunyi: "emote.joget", aksi: "joget", lama: 2 },
  { nama: "Kejar aku!", gambar: KEJAR, bunyi: "emote.kejar", aksi: "tunjuk", lama: 1.6 },
];
/** Jeda antar emote. Server memakai angka yang sama. */
export const JEDA_EMOTE = 2_000;
const LAMA = 2_000;
/** Balasan lawan yang dekat, sesuai sifatnya. */
const BALAS: Record<string, { teks: string; aksi: AksiSupir | null }> = { bebi: { teks: "Haaai!", aksi: "lambai" }, oyen: { teks: "Wleee!", aksi: "tunjuk" }, joni: { teks: "Hmph.", aksi: "ngambek" }, tapi: { teks: "Hoaaam...", aksi: "lemas" }, cici: { teks: "...", aksi: "toleh" } };

export interface BahanEmote {
  aku: string;
  /** Letak kepala pembalap di layar. `luar`: di luar layar, jadi balonnya menempel di tepi. */ letak: (id: string) => { x: number; y: number; luar: boolean } | null;
  aksi: (id: string, a: AksiSupir, lama: number) => void;
  kirim: (n: number) => void;
  /** Lawan yang cukup dekat untuk melihat. */ dekat: () => string[];
  /** Dua pemain ini berdekatan. */ berdekatan: (a: string, b: string) => boolean;
}
/** Panel kecil di sisi layar, balon di atas kepala, dan emote kembar. Tidak pernah menyentuh setir. */
export class EmoteBalap {
  readonly el: HTMLElement;
  private laci: HTMLElement;
  private balon = new Map<string, { el: HTMLElement; sampai: number }>();
  private tutupPada = 0;
  private terakhir = -Infinity;
  private riwayat = new Map<string, { n: number; saat: number }>();
  private putus = new AbortController();
  private timer = new Set<number>();

  constructor(private o: BahanEmote, hp: boolean) {
    this.laci = h("div", { class: "laciEmoteBalap", hidden: true, role: "group", "aria-label": "Emote" }, ...EMOTE_BALAP.map((e, n) => h("button", { type: "button", "aria-label": e.nama, onclick: () => this.pakai(n) }, h("kbd", {}, String(n + 1)), h("img", { src: dataUrl(e.gambar), alt: "" }), h("span", {}, e.nama))));
    const tombol = h("button", { type: "button", class: "tombolEmoteBalap", "aria-label": "Emote", onclick: (e) => { (e.currentTarget as HTMLElement).blur(); this.buka(this.laci.hidden === true); } }, h("img", { src: dataUrl(ikonEmote(2)), alt: "" }), hp ? null : h("kbd", {}, "G"));
    this.el = h("div", { class: `emoteBalap${hp ? " hp" : ""}` }, tombol, this.laci);
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target instanceof HTMLInputElement) return;
      const angka = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
      if (e.code === "KeyG") this.buka(this.laci.hidden === true);
      else if (e.code === "Escape" && !this.laci.hidden) { this.buka(false); e.stopImmediatePropagation(); } else if (angka) this.pakai(Number(angka[1]) - 1);
      else return;
      e.preventDefault();
    }, { signal: this.putus.signal, capture: true });
  }
  private buka(v: boolean) { if (v === !this.laci.hidden) return; audio.emit("ui.tekan"); this.laci.hidden = !v; this.tutupPada = performance.now() + 3_000; }
  pakai(n: number) {
    this.laci.hidden = true;
    const now = performance.now();
    if (now - this.terakhir < JEDA_EMOTE) return;
    this.terakhir = now;
    this.tampil(this.o.aku, n);
    this.o.kirim(n);
    // Lawan yang dekat kadang membalas.
    for (const id of this.o.dekat().slice(0, 2)) if (Math.random() < 0.5) this.nanti(() => { const b = BALAS[id]; if (!b) return; if (b.aksi) this.o.aksi(id, b.aksi, 1.4); this.gambar(id, h("span", {}, b.teks), "npc"); }, 500 + Math.random() * 600);
  }
  /** Emote kita atau pasangan. */
  tampil(id: string, n: number) {
    const e = EMOTE_BALAP[n];
    if (!e) return;
    const now = performance.now();
    audio.emit(e.bunyi);
    this.o.aksi(id, e.aksi, e.lama);
    this.gambar(id, h("img", { src: dataUrl(e.gambar), alt: e.nama }), "");
    // Berdua memakai emote yang sama saat berdekatan: jadi satu versi besar.
    const lain = [...this.riwayat].find(([x, y]) => x !== id && y.n === n && now - y.saat < 2_000);
    this.riwayat.set(id, { n, saat: now });
    if (lain && this.o.berdekatan(id, lain[0])) { this.riwayat.clear(); this.kembar(e); }
  }
  /** Teriakan pendek di atas kepala, misalnya nama jurus. */
  teriak(id: string, teks: string) { this.gambar(id, h("b", {}, teks), "teriak", 1_500); }
  /** Celetukan lawan: teks Inggris, dengan terjemahan kecil di bawahnya kalau dinyalakan. */
  celetuk(o: Omongan, lama: number, terjemah: boolean) {
    const k = kalimat(o);
    const isi = k ? h("span", { class: "isiCeletuk" }, k[0], terjemah ? h("small", {}, k[1]) : null) : h("span", {}, SUARA_HEWAN[o.siapa]);
    this.gambar(o.siapa, isi, "npc", Math.max(1_700, lama * 1000 + 700));
  }
  private kembar(e: IsiEmote) {
    audio.emit("emote.kembar");
    const el = h("div", { class: "emoteKembar", role: "status" }, h("img", { src: dataUrl(e.gambar), alt: `${e.nama} bareng` }), h("b", {}, "Kompak!"));
    this.el.append(el);
    this.nanti(() => el.remove(), 2_200);
  }
  private gambar(id: string, isi: HTMLElement, kelas: string, lama = LAMA) {
    this.balon.get(id)?.el.remove();
    const el = h("div", { class: `balonBalap ${kelas}` }, isi, h("i", {}));
    this.balon.set(id, { el, sampai: performance.now() + lama });
    this.el.append(el);
  }
  private nanti(f: () => void, ms: number) { const t = window.setTimeout(() => { this.timer.delete(t); f(); }, ms); this.timer.add(t); }
  /** Dipanggil tiap frame, supaya balonnya mengikuti kart. */
  perbarui() {
    const now = performance.now();
    if (!this.laci.hidden && now > this.tutupPada) this.laci.hidden = true;
    for (const [id, b] of this.balon) {
      const p = now < b.sampai ? this.o.letak(id) : null;
      if (now >= b.sampai) { b.el.remove(); this.balon.delete(id); continue; }
      b.el.hidden = p === null;
      if (!p) continue;
      b.el.classList.toggle("luar", p.luar);
      b.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }
  hancur() { this.putus.abort(); for (const t of this.timer) clearTimeout(t); this.el.remove(); }
}
