import type { KejadianItem, Serangan } from "../../../shared/balap/barang";
import type { NamaSuara } from "../../audio/mix";
import { audio } from "../../audio";
import { bentuk, C, dataUrl, lin, oval } from "../../art/svg";
import { h } from "../../ui/dom";
import { ikonAwas, ikonItem } from "./ikonItem";

export type JenisNotif = "kena" | "mengenai" | "tangkis" | "mantap" | "info";
/** Makin besar makin penting. "Dikejar" ikut dihitung supaya layar tidak penuh. */
const PANGKAT: Record<JenisNotif | "dikejar", number> = { kena: 6, dikejar: 5, mengenai: 4, tangkis: 4, mantap: 3, info: 2 };
export const LAMA_NOTIF = 1.6;
const MAKS = 2;
/** Nama pendek supaya muat di layar kecil. */
export const NAMA_SERANGAN: Record<Serangan, string> = { esteh: "Es Teh", sambal: "Sambal", tudung: "Tudung Saji", klepon: "Klepon", cilok: "Cilok", boba: "Boba", kerupuk: "Kerupuk", awan: "Awan Hujan", layangan: "Layangan", kelapa: "Kelapa" };

export interface Notif { id: number; jenis: JenisNotif; teks: string; sampai: number; korban: string[] }
/** Aturan antrean, tanpa tampilan. Paling banyak dua, yang penting menggantikan yang kurang penting. */
export class Antrean {
  aktif: Notif[] = [];
  dikejar = false;
  private nomor = 0;
  private tunda: { teks: string; lama: number; saat: number } | null = null;

  tambah(jenis: JenisNotif, teks: string, t: number, o: { korban?: string; lama?: number } = {}): Notif | null {
    this.bersihkan(t);
    const lama = o.lama ?? LAMA_NOTIF;
    // Beberapa korban sekaligus digabung.
    const tadi = this.aktif.find((n) => n.jenis === jenis);
    const korban = o.korban ? [...new Set([...(tadi?.korban ?? []), o.korban])] : [];
    if (jenis === "mengenai" && korban.length > 1) teks = `Kena ${korban.length} orang!`;
    if (tadi) this.aktif = this.aktif.filter((n) => n !== tadi);
    if (this.isi() >= MAKS) {
      const kalah = [...this.aktif].sort((a, b) => PANGKAT[a.jenis] - PANGKAT[b.jenis])[0];
      if (!kalah || PANGKAT[kalah.jenis] > PANGKAT[jenis]) { if (jenis === "info") this.tunda = { teks, lama, saat: t }; return null; }
      this.aktif = this.aktif.filter((n) => n !== kalah);
    }
    const n: Notif = { id: ++this.nomor, jenis, teks, sampai: t + lama, korban };
    this.aktif.push(n);
    return n;
  }
  private isi() { return this.aktif.length + (this.dikejar ? 1 : 0); }
  private bersihkan(t: number) { this.aktif = this.aktif.filter((n) => n.sampai > t); }
  perbarui(t: number, dikejar: boolean) {
    this.bersihkan(t);
    this.dikejar = dikejar;
    if (this.isi() > MAKS) { const kalah = [...this.aktif].sort((a, b) => PANGKAT[a.jenis] - PANGKAT[b.jenis])[0]!; this.aktif = this.aktif.filter((n) => n !== kalah); }
    const { tunda } = this;
    if (tunda && t - tunda.saat > 2.5) this.tunda = null;
    else if (tunda && this.isi() < MAKS) { this.tunda = null; this.tambah("info", tunda.teks, t, { lama: tunda.lama }); }
  }
}

/** Kalimat untuk satu kejadian item, dari sudut pandang `aku`. Serangan antar lawan menghasilkan null. */
export function kabarSerangan(e: KejadianItem, aku: string, nama: (id: string | null) => string): { jenis: JenisNotif; teks: string; korban?: string } | null {
  if (e.jenis === "kena") {
    const apa = NAMA_SERANGAN[e.oleh];
    if (e.siapa === aku) return { jenis: "kena", teks: e.dari === null ? `Aduh! Kejatuhan ${apa}` : e.dari === aku ? `Aduh! Kena ${apa} sendiri` : `Aduh! Kena ${apa} dari ${nama(e.dari)}` };
    if (e.dari === aku) return { jenis: "mengenai", teks: `Kena! ${nama(e.siapa)} keok sama ${apa}`, korban: e.siapa };
  }
  if (e.jenis === "tangkis" && e.siapa === aku) return { jenis: "tangkis", teks: `Ditangkis! ${NAMA_SERANGAN[e.oleh]}${e.dari && e.dari !== aku ? ` dari ${nama(e.dari)}` : ""} mental` };
  return null;
}

const IKON: Partial<Record<JenisNotif, string>> = {
  mengenai: dataUrl({ w: 40, h: 40, isi: `${oval(20, 20, 15, 15, C.susu)}${oval(20, 20, 9, 9, C.tomat)}${oval(20, 20, 3, 3, C.susu, false)}${lin("M20 1V9M20 31V39M1 20H9M31 20H39", 3.500)}` }, 2),
  kena: dataUrl({ w: 40, h: 40, isi: bentuk("M20 2L24 12L34 6L30 16L39 20L30 25L33 35L23 29L19 39L15 28L5 33L10 23L1 18L11 15L7 5L16 11z", C.kunyit) + oval(20, 20, 5, 5, C.susu, false) }, 2),
  tangkis: ikonItem("tudung"),
};
const BUNYI: Partial<Record<JenisNotif, NamaSuara>> = { mengenai: "notif.mengenai", kena: "notif.kena", tangkis: "notif.tangkis" };

/** Satu sistem notifikasi untuk balapan. Bedanya bukan hanya warna, tapi juga ikon, tempat, dan bunyi. */
export class Pemberitahu {
  readonly el: HTMLElement;
  private antre = new Antrean();
  private atas = h("div", { class: "notifAtas" });
  private kanan = h("div", { class: "notifKanan" });
  private kart = h("div", { class: "notifKart" });
  private tepi = h("div", { class: "tepiMerah", hidden: true });
  private panah = h("i", {});
  private gambarAwas = h("img", { alt: "" });
  private teksAwas = h("span", {});
  private awas = h("div", { class: "notifAwas", hidden: true }, this.panah, this.gambarAwas, this.teksAwas);
  private tampil = new Map<number, HTMLElement>();
  private t = 0;
  private merahSampai = 0;

  constructor(private tenang: boolean) { this.el = h("div", { class: "notifBalap", role: "status" }, this.tepi, this.atas, this.kanan, this.kart, this.awas); }

  kabari(jenis: JenisNotif, teks: string, o: { korban?: string; lama?: number } = {}) {
    // Bunyinya selalu main, walau kotaknya kalah penting dan tidak tampil.
    const b = BUNYI[jenis];
    if (b) audio.emit(b);
    if (jenis === "kena") { this.merahSampai = this.t + 0.45; this.tepi.hidden = true; void this.tepi.offsetWidth; this.tepi.hidden = false; }
    this.antre.tambah(jenis, teks, this.t, o);
    this.gambar();
  }
  /** `sisi`: arah datangnya, -1 kiri, 1 kanan, 0 tepat di belakang. */
  dikejar(oleh: "klepon" | "cilok" | null, sisi = 0) {
    this.antre.dikejar = oleh !== null;
    this.awas.hidden = oleh === null;
    if (!oleh) return;
    const g = ikonAwas(oleh);
    if (this.gambarAwas.src !== g) { this.gambarAwas.src = g; this.teksAwas.textContent = `Awas, ${NAMA_SERANGAN[oleh]} di belakang!`; }
    // Panah menunjuk ke belakang, condong ke sisi datangnya.
    this.panah.style.transform = `rotate(${sisi * -50}deg)`;
    this.awas.style.transform = `translateX(${sisi * 22}px)`;
  }
  perbarui(dt: number) {
    this.t += dt;
    if (!this.tepi.hidden && this.t > this.merahSampai + (this.tenang ? 0.5 : 0)) this.tepi.hidden = true;
    this.antre.perbarui(this.t, this.antre.dikejar);
    this.gambar();
  }
  private gambar() {
    const { aktif } = this.antre;
    for (const [id, el] of this.tampil) if (!aktif.some((n) => n.id === id)) { el.remove(); this.tampil.delete(id); }
    for (const n of aktif) {
      if (this.tampil.has(n.id)) continue;
      const ikon = IKON[n.jenis];
      const el = h("div", { class: `notif ${n.jenis}` }, ikon ? h("img", { src: ikon, alt: "" }) : null, h("span", {}, n.teks));
      this.tampil.set(n.id, el);
      (n.jenis === "mengenai" ? this.kanan : n.jenis === "mantap" ? this.kart : this.atas).append(el);
    }
  }
}
