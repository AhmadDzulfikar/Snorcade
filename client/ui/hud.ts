import { EMOTE, ikonEmote } from "../art/perabot";
import { dataUrl } from "../art/svg";
import type { StatusNet } from "../net/net";
import { h } from "./dom";
import { tombolIkon } from "./ikon";

export interface OpsiHud {
  onKeluar: () => void;
  onBaju: () => void;
  onAksi: () => void;
  onEmote: (n: number) => void;
  onGandeng: (aksi: "ajak" | "mau" | "nanti" | "lepas") => void;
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
  private tanya = h("div", { class: "kartu", hidden: true });
  private kabar = h("div", { class: "kabar", role: "status", hidden: true });
  private penunjuk = h("div", { class: "penunjuk", hidden: true }, h("i", {}), h("span", {}));
  private kabarTimer = 0;
  private status: StatusNet = "menyambung";
  private pasangan: { nama: string; online: boolean } | null = null;

  constructor(private o: OpsiHud) {
    const tombolSalin = (nama: string, isi: () => string, kelas: string) => {
      const b = h("button", { class: kelas, onclick: () => void salinTeks(isi()).then((ok) => { b.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (b.textContent = nama), 1800); }) }, nama);
      return b;
    };
    const kode = () => h("b", { class: "kodeTeks" }, `${o.room.slice(0, 5)} ${o.room.slice(5)}`);
    this.ajakan = h("div", { class: "ajakan", hidden: true }, h("p", {}, "Pasanganmu belum di sini"), kode(), tombolSalin("Salin ajakan", o.ajakan, "tombol utama"));
    // Selama pasangan belum masuk, kodenya kelihatan terus di laptop. Di HP kodenya ada di balik chip status.
    this.kode = h("div", { class: "kodeLobby", hidden: true }, h("span", {}, "Kode room"), kode(), tombolSalin("Salin link", o.link, "salinLink"));
    // Chip kecil ini sekaligus status. Selama sendirian, menyentuhnya membuka tombol ajakan.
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
      h("div", { class: "pojok" }, this.laci, this.gandeng, tombolEmote, this.aksi));
    // Setelah diklik mouse, fokus dilepas supaya Enter tidak menekan tombol yang sama lagi.
    this.el.addEventListener("click", (e) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur());
    this.tampil();
  }

  setStatus(s: StatusNet) { this.status = s; this.tampil(); }
  setPasangan(p: { nama: string; online: boolean } | null) { this.pasangan = p; this.tampil(); }
  setAksi(label: string | null) {
    this.aksi.hidden = label === null;
    if (label !== null && this.aksi.textContent !== label) {
      this.aksi.textContent = label;
      this.aksi.classList.toggle("panjang", label.length > 6);
      this.aksi.classList.toggle("segera", label === "Segera buka");
    }
  }
  setGandeng(mode: "ajak" | "menunggu" | "lepas" | null) {
    this.gandeng.hidden = mode === null;
    this.gandeng.disabled = mode === "menunggu";
    this.gandeng.textContent = mode === "lepas" ? "Lepas" : mode === "menunggu" ? "Menunggu..." : "Gandeng";
    this.gandeng.onclick = () => this.o.onGandeng(mode === "lepas" ? "lepas" : "ajak");
  }
  setDiajak(nama: string | null) {
    this.tanya.hidden = nama === null;
    if (nama === null) return;
    this.tanya.replaceChildren(h("p", {}, `${nama} ngajak gandengan`), h("div", { class: "baris" },
      h("button", { class: "tombol utama", onclick: () => this.o.onGandeng("mau") }, "Mau!"),
      h("button", { class: "tombol", onclick: () => this.o.onGandeng("nanti") }, "Nanti")));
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
    const p = this.pasangan;
    const ok = this.status === "tersambung";
    this.titik.dataset.warna = !ok ? "tomat" : p?.online ? "mint" : "kunyit";
    this.teks.classList.toggle("bareng", ok && p?.online === true);
    this.teks.textContent = !ok ? (this.status === "menyambung" ? "Menyambung..." : "Putus, nyambung lagi...")
      : !p ? "Sendirian dulu" : p.online ? p.nama : `${p.nama} lagi hilang`;
    if (this.teks.classList.contains("bareng")) this.teks.prepend(h("span", { class: "kata" }, "Bareng "));
    this.chip.disabled = !ok || p !== null;
    this.kode.hidden = this.chip.disabled;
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
