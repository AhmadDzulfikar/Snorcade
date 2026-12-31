import type { Setir } from "../../../shared/balap/kart";
import { h } from "../../ui/dom";

const SENTUH = () => matchMedia("(pointer: coarse)").matches;

/** Keyboard dan sentuhan. Di HP gasnya otomatis. */
export class Masukan {
  readonly hp = SENTUH();
  readonly el: HTMLElement;
  lihatBelakang = false;
  onReset: (() => void) | null = null;
  /** Tombol item ditekan sejak langkah terakhir. */
  private item = false;
  /** Tombol jurus ditekan sejak langkah terakhir. */
  private jurus = false;
  readonly tombolItem: HTMLButtonElement;
  private tekan = new Set<string>();
  private belokJari = 0;
  private jari: number | null = null;
  private asal = 0;
  private drift = false;
  private rem = false;
  private putus = new AbortController();
  private tuas = h("div", { class: "tuasBalap", hidden: true }, h("i", {}));

  constructor() {
    const o = { signal: this.putus.signal };
    const kiri = h("div", { class: "setirBalap" }, this.tuas);
    const tahan = (label: string, kelas: string, fn: (v: boolean) => void) => {
      const b = h("button", { class: kelas, type: "button" }, label);
      b.addEventListener("pointerdown", (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add("ditekan"); fn(true); }, o);
      for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const) b.addEventListener(n, () => { b.classList.remove("ditekan"); fn(false); }, o);
      b.addEventListener("contextmenu", (e) => e.preventDefault(), o);
      return b;
    };
    this.tombolItem = h("button", { class: "tombolItem", type: "button", "aria-label": "Pakai item", hidden: true });
    this.tombolItem.addEventListener("pointerdown", (e) => { e.preventDefault(); this.item = true; }, o);
    this.el = h("div", { class: "kontrolBalap", hidden: !this.hp }, kiri, this.tombolItem,
      tahan("Rem", "tombolRem", (v) => (this.rem = v)), tahan("Drift", "tombolDrift", (v) => (this.drift = v)));
    kiri.addEventListener("pointerdown", (e) => {
      if (this.jari !== null) return;
      this.jari = e.pointerId;
      this.asal = e.clientX;
      kiri.setPointerCapture(e.pointerId);
      const k = kiri.getBoundingClientRect();
      this.tuas.style.left = `${e.clientX - k.left}px`;
      this.tuas.style.top = `${e.clientY - k.top}px`;
      this.tuas.hidden = false;
      this.geser(0);
    }, o);
    kiri.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.jari) return;
      const dx = e.clientX - this.asal;
      // Titik asal ikut terseret, jadi balik arah selalu terasa langsung.
      if (Math.abs(dx) > 62) this.asal = e.clientX - Math.sign(dx) * 62;
      this.geser(Math.max(-62, Math.min(62, dx)));
    }, o);
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const) kiri.addEventListener(n, (e) => {
      if (e.pointerId !== this.jari) return;
      this.jari = null;
      this.belokJari = 0;
      this.tuas.hidden = true;
    }, o);
    this.el.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false, ...o });
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (/^(Key[WASDQRE]|Arrow|Space)/.test(e.code)) e.preventDefault();
      if (e.code === "KeyE" && !e.repeat) this.item = true;
      if (e.code === "KeyF" && !e.repeat) this.jurus = true;
      if (e.code === "KeyR" && !e.repeat) this.onReset?.();
      this.tekan.add(e.code);
    }, o);
    addEventListener("keyup", (e) => this.tekan.delete(e.code), o);
    addEventListener("blur", () => this.lepas(), o);
    document.addEventListener("visibilitychange", () => this.lepas(), o);
  }
  /** Klik di arena juga memakai item, khusus laptop. */
  klik() { if (!this.hp) this.item = true; }
  /** Foto karakter diketuk. */
  ketukJurus() { this.jurus = true; }
  baca(sudahMulai: boolean): Setir {
    const { item, jurus } = this;
    this.item = this.jurus = false;
    const t = (...k: string[]) => k.some((x) => this.tekan.has(x));
    this.lihatBelakang = t("KeyQ");
    const belok = (t("KeyD", "ArrowRight") ? 1 : 0) - (t("KeyA", "ArrowLeft") ? 1 : 0) || this.belokJari;
    const drift = this.drift || t("Space");
    if (this.hp) return { gas: sudahMulai && !this.rem ? 1 : 0, rem: this.rem || t("KeyS", "ArrowDown"), belok, drift, otomatis: true, item, jurus };
    return { gas: t("KeyW", "ArrowUp") ? 1 : 0, rem: t("KeyS", "ArrowDown"), belok, drift, item, jurus };
  }
  lepas() { this.tekan.clear(); this.drift = this.rem = false; }
  hancur() { this.putus.abort(); this.el.remove(); }

  private geser(dx: number) {
    (this.tuas.firstElementChild as HTMLElement).style.transform = `translateX(${dx}px)`;
    const p = Math.max(0, Math.abs(dx) - 5) / 57;
    this.belokJari = Math.sign(dx) * p ** 0.85;
  }
}
