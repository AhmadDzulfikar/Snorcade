import { gambarBarang } from "../art/barang";
import { EMOTE, ikonEmote } from "../art/perabot";
import { dataUrl } from "../art/svg";
import type { Pid } from "../../shared/protocol";
import { type Barang, NAMA_BARANG } from "../../shared/barang";
import { tampilKode } from "../../shared/room";
import type { StatusNet } from "../net/net";
import { sebutJumlah } from "../warga";
import { h } from "./dom";
import { tombolIkon } from "./ikon";

export interface OpsiHud {
  onKeluar: () => void;
  onBaju: () => void;
  onAksi: () => void;
  onEmote: (n: number) => void;
  onGandeng: (a: { aksi: "ajak"; ke: Pid } | { aksi: "mau" | "nanti" | "lepas" }) => void;
  onBarang: (a: "kasih" | "terima" | "simpan") => void;
  ajakan: () => string;
  room: string;
  link: () => string;
}

export class Hud {
  readonly el: HTMLElement;
  private titik = h("span", { class: "titik" });
  private teks = h("span", {});
  private ajakan: HTMLElement;
  private kode: HTMLElement;
  private chip: HTMLButtonElement;
  private aksi: HTMLButtonElement;
  private laci: HTMLElement;
  private gandeng: HTMLButtonElement;
  private barang = h("div", { class: "peganganku", hidden: true });
  private tanya = h("div", { class: "kartu", hidden: true });
  private kabar = h("div", { class: "kabar", role: "status", hidden: true });
  private penunjuk = h("div", { class: "penunjuk", hidden: true }, h("i", {}), h("span", {}));
  private kabarTimer = 0;
  private status: StatusNet = "menyambung";
  private orang: readonly { nama: string; online: boolean }[] = [];

  constructor(private o: OpsiHud) {
    const tombolSalin = (nama: string, isi: () => string, kelas: string) => {
      const b = h("button", { class: kelas, onclick: () => void salinTeks(isi()).then((ok) => { b.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (b.textContent = nama), 1800); }) }, nama);
      return b;
    };
    // Kodenya sendiri bisa diklik untuk menyalin kode. Tombol di sebelahnya menyalin link.
    const kode = () => {
      const teks = tampilKode(o.room);
      const b = h("button", { class: "kodeTeks", "aria-label": `Salin kode ${teks}`, title: "Klik untuk menyalin kodenya", onclick: () => void salinTeks(o.room).then((ok) => { b.textContent = ok ? "Tersalin!" : "Gagal"; setTimeout(() => (b.textContent = teks), 1400); }) }, teks);
      return b;
    };
    this.ajakan = h("div", { class: "ajakan", hidden: true }, h("p", {}, "Ajak yang lain ke sini"), kode(), tombolSalin("Salin ajakan", o.ajakan, "tombol utama"));
    // Di laptop kodenya kelihatan terus. Di HP kodenya ada di balik chip status.
    this.kode = h("div", { class: "kodeLobby", hidden: true }, h("span", {}, "Kode room"), kode(), tombolSalin("Salin link", o.link, "salinLink"));
    // Chip kecil ini sekaligus status. Menyentuhnya di HP membuka kode dan tombol ajakan.
    this.chip = h("button", { class: "status", "aria-live": "polite", onclick: () => { this.ajakan.hidden = !this.ajakan.hidden; this.chip.setAttribute("aria-expanded", String(!this.ajakan.hidden)); } }, this.titik, this.teks, h("i", { class: "panah" }));
    this.aksi = h("button", { class: "aksi", hidden: true, onclick: o.onAksi });
    this.gandeng = h("button", { class: "tombol gandeng", hidden: true });
    this.laci = h("div", { class: "laci", hidden: true }, ...EMOTE.map((nama, n) =>
      h("button", { class: "emote", "aria-label": nama, onclick: () => { o.onEmote(n); this.bukaLaci(false); } },
        n < 4 ? h("img", { src: dataUrl(ikonEmote(n)), alt: "" }) : nama)));
    const tombolEmote = tombolIkon("emote", "Emote", () => this.bukaLaci(this.laci.hidden === true));
    this.el = h("div", { class: "hud" },
      h("div", { class: "atas" }, h("div", { class: "kiriAtas" }, this.chip, this.kode, this.ajakan), h("div", { class: "kanan" }, tombolIkon("baju", "Ganti baju", o.onBaju), tombolIkon("keluar", "Keluar room", o.onKeluar))),
      h("div", { class: "tengah" }, this.kabar, this.tanya),
      this.penunjuk,
      this.barang,
      h("div", { class: "pojok" }, this.laci, this.gandeng, tombolEmote, this.aksi));
    // Setelah diklik mouse, fokus dilepas supaya Enter tidak menekan tombol yang sama lagi.
    this.el.addEventListener("click", (e) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur());
    this.tampil();
  }

  setStatus(s: StatusNet) { this.status = s; this.tampil(); }
  /** Orang lain di room, tanpa kita. */
  setOrang(o: readonly { nama: string; online: boolean }[]) { this.orang = o; this.tampil(); }
  setAksi(label: string | null) {
    this.aksi.hidden = label === null;
    if (label !== null && this.aksi.textContent !== label) {
      this.aksi.textContent = label;
      this.aksi.classList.toggle("panjang", label.length > 6);
      this.aksi.classList.toggle("segera", label === "Segera buka");
    }
  }
  setGandeng(mode: "ajak" | "menunggu" | "lepas" | null, ke: Pid = 0, nama = "") {
    this.gandeng.hidden = mode === null;
    this.gandeng.disabled = mode === "menunggu";
    this.gandeng.textContent = mode === "lepas" ? "Lepas" : mode === "menunggu" ? "Menunggu..." : `Gandeng${nama && ` ${nama}`}`;
    this.gandeng.onclick = () => this.o.onGandeng(mode === "lepas" ? { aksi: "lepas" } : { aksi: "ajak", ke });
  }
  setDiajak(nama: string | null) {
    this.tanya.hidden = nama === null;
    if (nama === null) return;
    this.tanya.replaceChildren(h("p", {}, `${nama} ngajak gandengan`), h("div", { class: "baris" },
      h("button", { class: "tombol utama", onclick: () => this.o.onGandeng({ aksi: "mau" }) }, "Mau!"),
      h("button", { class: "tombol", onclick: () => this.o.onGandeng({ aksi: "nanti" }) }, "Nanti")));
  }
  private barangTadi = "";
  /** Barang di tangan. `kasih` nama orang yang bisa diberi, `ditawari` barang yang sedang ditawarkan ke kita. */
  setBarang(b: Barang | null, kasih: string | null, ditawari: { barang: Barang; dari: string } | null, menunggu: boolean) {
    const kunci = JSON.stringify([b, kasih, ditawari, menunggu]);
    if (kunci === this.barangTadi) return;
    this.barangTadi = kunci;
    this.barang.hidden = !b && !ditawari;
    const tombol = (huruf: string, teks: string, aksi: "kasih" | "terima" | "simpan", kelas = "") => h("button", { class: `tombolBarang ${kelas}`, onclick: () => this.o.onBarang(aksi) }, h("kbd", {}, huruf), h("span", {}, teks));
    const gambar = (x: Barang) => h("img", { src: dataUrl(gambarBarang(x)), alt: NAMA_BARANG[x] });
    this.barang.replaceChildren(...(ditawari ? [gambar(ditawari.barang), h("span", { class: "ketBarang" }, `dari ${ditawari.dari}`), tombol("F", b ? "Tukar" : "Terima", "terima", "penting")]
      : b ? [gambar(b), ...(menunggu ? [h("span", { class: "ketBarang" }, "Diulurkan...")] : kasih !== null ? [tombol("F", `Kasih${kasih && ` ${kasih}`}`, "kasih", "penting")] : [])] : []), ...(b ? [tombol("X", "Simpan", "simpan")] : []));
  }
  beritahu(t: string) {
    this.kabar.textContent = t;
    this.kabar.hidden = false;
    clearTimeout(this.kabarTimer);
    this.kabarTimer = window.setTimeout(() => (this.kabar.hidden = true), 2600);
  }
  /** Penunjuk arah ke mesin tempat pasangan menunggu. Posisi dalam piksel layar. */
  tunjuk(teks: string | null, x = 0, y = 0) {
    this.penunjuk.hidden = teks === null;
    if (teks === null) return;
    const { innerWidth: w, innerHeight: t } = window;
    const el = this.penunjuk;
    el.lastElementChild!.textContent = teks;
    const lebar = el.offsetWidth / 2 + 10;
    const px = Math.min(w - lebar, Math.max(lebar, x));
    const py = Math.min(t - 230, Math.max(62, y));
    el.style.transform = `translate(${px - lebar + 10}px, ${py}px)`;
    (el.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(y - py, x - px) || Math.PI / 2}rad)`;
  }
  private bukaLaci(v: boolean) { this.laci.hidden = !v; }

  private tampil() {
    const ok = this.status === "tersambung";
    const hilang = this.orang.filter((p) => !p.online);
    const n = this.orang.length - hilang.length;
    this.titik.dataset.warna = !ok ? "tomat" : n ? "mint" : "kunyit";
    this.teks.textContent = !ok ? (this.status === "kuota" ? "Kuota habis" : this.status === "menyambung" ? "Menyambung..." : "Putus, nyambung lagi...")
      : hilang.length ? `${hilang[0]!.nama} lagi hilang` : n ? sebutJumlah(n + 1).replace("b", "B") : "Sendirian dulu";
    this.chip.title = n ? `Bareng ${this.orang.filter((p) => p.online).map((p) => p.nama).join(", ")}` : "";
    this.chip.disabled = !ok;
    this.kode.hidden = !ok;
    if (this.chip.disabled) this.ajakan.hidden = true;
  }
}

export async function salinTeks(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* coba cara lama */ }
  const el = h("textarea", { class: "sembunyi", readonly: true });
  el.value = t;
  document.body.append(el);
  el.select();
  const ok = document.execCommand("copy");
  el.remove();
  return ok;
}
