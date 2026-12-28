import { h } from "../ui/dom";

const TOMBOL: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const RADIUS = 54;

/** Keyboard dan joystick. Joystick muncul di tempat jempol menyentuh. */
export class Kendali {
  readonly el: HTMLElement;
  aktif = true;
  private tekan = new Set<string>();
  private tuas = { x: 0, y: 0 };
  private jari: number | null = null;
  private asal = { x: 0, y: 0 };
  private alas = h("div", { class: "joystick", hidden: true }, h("div", { class: "tuas" }));
  private putus = new AbortController();

  constructor() {
    this.el = h("div", { class: "sentuh" }, this.alas);
    const o = { signal: this.putus.signal };
    addEventListener("keydown", (e) => {
      if (!this.aktif || !(e.code in TOMBOL) || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      this.tekan.add(e.code);
    }, o);
    addEventListener("keyup", (e) => this.tekan.delete(e.code), o);
    addEventListener("blur", () => this.lepas(), o);
    document.addEventListener("visibilitychange", () => this.lepas(), o);
    this.el.addEventListener("pointerdown", (e) => {
      if (this.jari !== null || e.pointerType === "mouse" || !this.aktif) return;
      this.jari = e.pointerId;
      this.asal = { x: e.clientX, y: e.clientY };
      this.el.setPointerCapture(e.pointerId);
      this.alas.style.left = `${e.clientX}px`;
      this.alas.style.top = `${e.clientY}px`;
      this.alas.hidden = false;
      this.geser(e);
    }, o);
    this.el.addEventListener("pointermove", (e) => e.pointerId === this.jari && this.geser(e), o);
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"] as const)
      this.el.addEventListener(n, (e) => e.pointerId === this.jari && this.lepasTuas(), o);
    // Safari masih bisa menggeser halaman walau sudah touch-action: none.
    this.el.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false, signal: this.putus.signal });
  }

  /** Arah gerak, panjangnya 0 sampai 1. */
  vektor(): { x: number; y: number } {
    if (!this.aktif) return { x: 0, y: 0 };
    let { x, y } = this.tuas;
    for (const k of this.tekan) { x += TOMBOL[k]![0]; y += TOMBOL[k]![1]; }
    const p = Math.hypot(x, y);
    return p > 1 ? { x: x / p, y: y / p } : { x, y };
  }

  lepas() { this.tekan.clear(); this.lepasTuas(); }
  hancur() { this.putus.abort(); this.el.remove(); }

  private geser(e: PointerEvent) {
    const dx = e.clientX - this.asal.x;
    const dy = e.clientY - this.asal.y;
    const p = Math.hypot(dx, dy);
    const k = Math.min(1, RADIUS / (p || 1));
    (this.alas.firstElementChild as HTMLElement).style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const kuat = p < 9 ? 0 : Math.min(1, 0.4 + (p / RADIUS) * 0.6);
    this.tuas = p ? { x: (dx / p) * kuat, y: (dy / p) * kuat } : { x: 0, y: 0 };
  }
  private lepasTuas() {
    this.jari = null;
    this.tuas = { x: 0, y: 0 };
    this.alas.hidden = true;
  }
}
