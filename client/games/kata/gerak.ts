/** Semua animasi pertarungan lewat sini, supaya bisa dipercepat sekaligus dengan klik atau Spasi. */
export class Gerak {
  private jalan = new Set<Animation>();
  private laju = 1;
  private mati = false;
  constructor(readonly tenang: boolean, private jam: HTMLElement) {}
  private ditahan: Animation | null = null;
  /** Sedang menahan kata lawan supaya sempat dibaca. */
  get menahan() { return this.ditahan !== null; }
  /** Menahan layar supaya sempat dibaca. Spasi atau klik menyudahinya, tanpa mempercepat animasi yang lain. */
  tahan(ms: number): Promise<void> {
    if (this.mati) return Promise.resolve();
    const a = this.jam.animate([{ opacity: 0 }, { opacity: 0 }], ms);
    this.ditahan = a;
    this.jalan.add(a);
    return new Promise((ok) => { const f = () => { this.jalan.delete(a); if (this.ditahan === a) this.ditahan = null; ok(); }; a.onfinish = f; a.oncancel = f; });
  }
  cepatkan() { if (this.ditahan) { this.ditahan.finish(); return; } this.laju = 4; for (const a of this.jalan) a.updatePlaybackRate(this.laju); }
  normal() { this.laju = 1; }
  main(el: Element, k: Keyframe[], ms: number, o: KeyframeAnimationOptions = {}): Promise<void> {
    if (this.mati) return Promise.resolve();
    // Tanpa gerakan: langsung ke keadaan akhir, dengan jeda yang tetap terbaca.
    const a = el.animate(this.tenang ? [{ ...k.at(-1), transform: "none" }, { ...k.at(-1), transform: "none" }] : k, { duration: Math.max(1, ms), easing: "ease-out", fill: "backwards", ...o });
    a.playbackRate = this.laju;
    this.jalan.add(a);
    return new Promise((ok) => { const f = () => { this.jalan.delete(a); ok(); }; a.onfinish = f; a.oncancel = f; });
  }
  tunggu(ms: number) { return this.main(this.jam, [{ opacity: 0 }, { opacity: 0 }], ms); }
  tutup() { this.mati = true; for (const a of [...this.jalan]) a.cancel(); this.jalan.clear(); }
}
