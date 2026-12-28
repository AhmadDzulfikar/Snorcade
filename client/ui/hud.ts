import type { StatusNet } from "../net/net";
import { h } from "./dom";
import { gambarIkon, tombolIkon } from "./ikon";

export class Hud {
  readonly el: HTMLElement;
  private titik = h("span", { class: "titik" });
  private teks = h("span", {});
  private ajakan: HTMLElement;
  private status: StatusNet = "menyambung";
  private pasangan: { nama: string; online: boolean } | null = null;

  constructor(o: { muted: boolean; onMuted: (v: boolean) => void; onKeluar: () => void; ajakan: () => string }) {
    let muted = o.muted;
    const bisu = tombolIkon(muted ? "bisu" : "suara", "Suara", () => {
      muted = !muted;
      bisu.querySelector("img")!.src = gambarIkon(muted ? "bisu" : "suara");
      bisu.setAttribute("aria-pressed", String(!muted));
      o.onMuted(muted);
    });
    bisu.setAttribute("aria-pressed", String(!muted));
    const salin = h("button", { class: "tombol utama", onclick: () => void salinTeks(o.ajakan()).then((ok) => {
      salin.textContent = ok ? "Tersalin!" : "Gagal menyalin";
      setTimeout(() => (salin.textContent = "Salin ajakan"), 1800);
    }) }, "Salin ajakan");
    this.ajakan = h("div", { class: "ajakan", hidden: true }, h("p", {}, "Pasanganmu belum di sini"), salin);
    this.el = h("div", { class: "hud" },
      h("div", { class: "atas" }, h("div", { class: "status", role: "status" }, this.titik, this.teks), h("div", { class: "kanan" }, bisu, tombolIkon("keluar", "Keluar room", o.onKeluar))),
      this.ajakan);
    this.tampil();
  }
  setStatus(s: StatusNet) { this.status = s; this.tampil(); }
  setPasangan(p: { nama: string; online: boolean } | null) { this.pasangan = p; this.tampil(); }

  private tampil() {
    const p = this.pasangan;
    const ok = this.status === "tersambung";
    this.titik.dataset.warna = !ok ? "tomat" : p?.online ? "mint" : "kunyit";
    this.teks.textContent = !ok ? (this.status === "menyambung" ? "Menyambung..." : "Putus, nyambung lagi...")
      : !p ? "Sendirian dulu" : p.online ? `Bareng ${p.nama}` : `${p.nama} lagi hilang`;
    this.ajakan.hidden = !ok || p !== null;
  }
}

async function salinTeks(t: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(t); return true; } catch { /* coba cara lama */ }
  const el = h("textarea", { class: "sembunyi", readonly: true });
  el.value = t;
  document.body.append(el);
  el.select();
  const ok = document.execCommand("copy");
  el.remove();
  return ok;
}
