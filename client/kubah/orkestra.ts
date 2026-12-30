import { audio } from "../audio";

export type Alat = "biola" | "cello" | "harpa" | "triangle";
export const ALAT: readonly Alat[] = ["biola", "cello", "harpa", "triangle"];
type Not = [mulai: number, lama: number, nada: number, keras: number];
interface Partitur { id: string; lama: number; /** Panjang satu ketukan, dalam detik. */ ketuk: number; biola: Not[]; cello: Not[]; harpa: Not[]; triangle: Not[] }
interface Sampel { m: number; b: AudioBuffer; /** Batas ulang untuk nada panjang, dalam detik. */ ulang: [number, number] | null }
const KERAS: Record<Alat, number> = { biola: 0.62, cello: 0.72, harpa: 0.62, triangle: 0.2 };
const PAN: Record<Alat, number> = { biola: -0.34, cello: -0.05, harpa: 0.2, triangle: 0.4 };
/** Notnya dijadwalkan sejauh ini ke depan, supaya tidak putus walau gambarnya tersendat. */
const DEPAN = 1.2;

/** Kuartet Karang: memainkan not dengan sampel alat musik asli, langsung di browser. Gerak para pemainnya dibaca dari jadwal yang sama. */
export class Orkestra {
  private lagu: Partitur[] = [];
  private sampel = new Map<Alat, Sampel[]>();
  private keluar: GainNode | null = null;
  private gema: ConvolverNode | null = null;
  private bus = new Map<Alat, GainNode>();
  private hidup = new Set<AudioScheduledSourceNode>();
  private batal = new AbortController();
  private putaran: { p: Partitur; /** Jam audio saat lagu ini mulai. */ mulai: number; ulang: boolean; petunjuk: Record<Alat, number> } | null = null;
  private jam = 0;
  /** Permainan kilat kepiting. */ cepatSampai = 0;
  private sambungan: AudioNode[] = [];
  siap = false;

  /** Not dibutuhkan untuk gerakan dan irama dansa walau suaranya mati, jadi diunduh terpisah dari sampelnya. */
  async muat() {
    const o = { signal: this.batal.signal };
    const { alat, lagu } = (await (await fetch("/kubah/v1/lagu.json", o)).json()) as { alat: { a: Alat; m: number; sr: number; o: number; n: number }[]; lagu: Partitur[] };
    this.lagu = lagu;
    if (typeof AudioBuffer === "undefined") return;
    const isi = new Int16Array(await (await fetch("/kubah/v1/alat.bin", o)).arrayBuffer());
    for (const s of alat) {
      const d = Float32Array.from(isi.subarray(s.o, s.o + s.n), (x) => x / 32_768);
      const gesek = s.a === "biola" || s.a === "cello";
      if (gesek) this.sambungUlang(d, s.sr);
      const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: s.sr });
      b.copyToChannel(d, 0);
      const x = this.sampel.get(s.a) ?? [];
      x.push({ m: s.m, b, ulang: gesek ? [0.8, s.n / s.sr - 0.45] : null });
      this.sampel.set(s.a, x);
    }
    this.siap = true;
  }
  /** Ujung bagian yang diulang dilebur dengan awalnya, supaya ulangannya tidak berbunyi "klik". */
  private sambungUlang(d: Float32Array, sr: number) {
    const [a, b, x] = [Math.floor(0.8 * sr), Math.floor(d.length - 0.45 * sr), Math.floor(0.35 * sr)];
    for (let i = 0; i < x; i++) { const t = i / x; d[b - x + i] = d[b - x + i]! * Math.cos((t * Math.PI) / 2) + d[a - x + i]! * Math.sin((t * Math.PI) / 2); }
  }
  /** Gema tipis untuk semua suara di dalam kubah. Dipasang saat audionya sudah hidup. */
  private rangkai(): AudioContext | null {
    const c = audio.ctx as AudioContext | null;
    if (!c || this.keluar) return this.keluar ? c : null;
    const n = Math.floor(c.sampleRate * 1.8);
    const ir = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: c.sampleRate });
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (0.5 - 0.38 * t); d[i] = l * (1 - t) ** 3.200; } }
    this.gema = new ConvolverNode(c, { buffer: ir });
    this.keluar = new GainNode(c, { gain: 1.9 });
    const musik = audio.tujuan("musik");
    this.keluar.connect(musik);
    const basah = new GainNode(c, { gain: 0.3 });
    this.keluar.connect(basah).connect(this.gema);
    this.gema.connect(musik);
    for (const a of ALAT) { const g = new GainNode(c, { gain: 1 }); const p = new StereoPannerNode(c, { pan: PAN[a] }); g.connect(p).connect(this.keluar); this.bus.set(a, g); }
    // Suara lain di ruangan ini ikut bergema.
    const lain = new GainNode(c, { gain: 0.2 });
    const g2 = new ConvolverNode(c, { buffer: ir });
    lain.connect(g2).connect(audio.tujuan("suasana"));
    for (const j of ["efek", "karakter"] as const) audio.tujuan(j).connect(lain);
    this.sambungan = [lain, g2, basah];
    return c;
  }
  get ada() { return this.putaran !== null; }
  get idLagu() { return this.putaran?.p.id ?? null; }
  partitur(n: number) { return this.lagu[n] ?? null; }

  /** `dalam` detik dari sekarang. Negatif berarti lagunya sudah berjalan, misalnya setelah refresh. */
  mainkan(n: number, dalam: number, ulang = true) {
    this.berhenti();
    const p = this.lagu[n];
    const c = this.rangkai();
    if (!p || !c || !this.siap) return false;
    let mulai = c.currentTime + dalam;
    if (ulang) while (mulai + p.lama < c.currentTime) mulai += p.lama;
    this.putaran = { p, mulai, ulang, petunjuk: { biola: 0, cello: 0, harpa: 0, triangle: 0 } };
    for (const a of ALAT) { const d = p[a]; const t = c.currentTime - mulai; let i = 0; while (i < d.length && d[i]![0] < t) i++; this.putaran.petunjuk[a] = i; }
    this.jadwalkan();
    this.jam = window.setInterval(() => this.jadwalkan(), 200);
    return true;
  }
  berhenti(lama = 0.4) {
    clearInterval(this.jam);
    this.putaran = null;
    const c = audio.ctx as AudioContext | null;
    for (const s of this.hidup) try { s.stop(c ? c.currentTime + lama : 0); } catch { /* belum mulai */ }
    this.hidup.clear();
    for (const g of this.bus.values()) if (c) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, lama / 4); g.gain.setTargetAtTime(1, c.currentTime + lama, 0.02); }
  }
  /** Mengecil saat duduk menyender. */
  volume(v: number) { const c = audio.ctx; if (c && this.keluar) this.keluar.gain.setTargetAtTime(1.9 * v, c.currentTime, 0.5); }
  /** Satu pemain ke depan, yang lain mengiringi pelan. */
  majukan(alat: Alat, detik = 8) {
    const c = audio.ctx;
    if (!c || !this.keluar) return;
    for (const a of ALAT) { const g = this.bus.get(a)!.gain; g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(a === alat ? 1.350 : 0.22, c.currentTime, 0.15); g.setTargetAtTime(1, c.currentTime + detik, 0.5); }
    // Tidak ada lagu: dia memainkan potongan pendek sendirian.
    if (!this.putaran && this.siap) { const d = (alat === "triangle" ? [96, 96] : alat === "cello" ? [50, 57, 62, 64, 62, 57] : [74, 78, 81, 86, 85, 81]); d.forEach((m, i) => this.bunyikan(alat, m, c.currentTime + 0.05 + i * 0.32, 0.4, 0.8)); this.celetuk = { alat, dari: c.currentTime + 0.05, jeda: 0.32, n: d.length }; }
  }
  private celetuk: { alat: Alat; dari: number; jeda: number; n: number } | null = null;
  /** Kepiting bermain sangat cepat sampai berasap. */
  kilat() {
    const c = this.rangkai();
    if (!c || !this.siap) return;
    const N = [69, 72, 76, 81, 84, 81, 76, 72, 71, 74, 78, 83, 86, 83, 78, 74, 72, 76, 79, 84, 88, 84, 79, 76, 74, 78, 81, 86, 90, 86, 81, 78, 88, 86, 85, 83, 81, 79, 78, 76, 88];
    N.forEach((m, i) => this.bunyikan("biola", m, c.currentTime + 0.05 + i * 0.075, i === N.length - 1 ? 0.7 : 0.09, 0.85));
    this.cepatSampai = c.currentTime + N.length * 0.075 + 0.5;
    this.majukan("biola", 3.6);
  }
  private jadwalkan() {
    const x = this.putaran;
    const c = audio.ctx as AudioContext | null;
    if (!x || !c) return;
    const batas = c.currentTime + DEPAN;
    for (const a of ALAT) for (const d = x.p[a]; x.petunjuk[a] < d.length && x.mulai + d[x.petunjuk[a]]![0] < batas; x.petunjuk[a]++) { const [t, l, m, v] = d[x.petunjuk[a]]!; this.bunyikan(a, m, x.mulai + t, l, v); }
    if (batas > x.mulai + x.p.lama) { if (x.ulang) { x.mulai += x.p.lama; x.petunjuk = { biola: 0, cello: 0, harpa: 0, triangle: 0 }; } else if (c.currentTime > x.mulai + x.p.lama) this.berhenti(); }
  }
  private bunyikan(a: Alat, m: number, t: number, lama: number, keras: number) {
    const c = audio.ctx as AudioContext;
    const daftar = this.sampel.get(a);
    if (!daftar || t < c.currentTime - 0.05) return;
    const s = daftar.reduce((x, y) => (Math.abs(y.m - m) < Math.abs(x.m - m) ? y : x));
    const laju = a === "triangle" ? 1 : 2 ** ((m - s.m) / 12);
    const src = new AudioBufferSourceNode(c, { buffer: s.b, playbackRate: laju });
    const gesek = s.ulang !== null;
    const v = KERAS[a] * keras;
    const g = new GainNode(c, { gain: gesek ? 0 : v });
    const naik = Math.min(0.07, lama * 0.3);
    const turun = gesek ? 0.13 : a === "harpa" ? 0.7 : 1.2;
    if (gesek) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + naik); if (s.b.duration / laju < lama + 0.5) { src.loop = true; [src.loopStart, src.loopEnd] = s.ulang!; } }
    g.gain.setValueAtTime(v, t + Math.max(naik, lama));
    g.gain.setTargetAtTime(0, t + Math.max(naik, lama), turun / 3);
    src.connect(g).connect(this.bus.get(a)!);
    src.start(t);
    src.stop(t + lama + turun * 1.6);
    this.hidup.add(src);
    src.onended = () => { this.hidup.delete(src); g.disconnect(); };
  }

  /** Not yang sedang dimainkan alat ini. Dipakai untuk menggerakkan pemainnya. */
  kini(a: Alat): { sejak: number; lama: number; nada: number } | null {
    const c = audio.ctx;
    if (!c) return null;
    if (a === "biola" && c.currentTime < this.cepatSampai) return { sejak: (c.currentTime * 13) % 1 * 0.075, lama: 0.075, nada: 90 };
    const s = this.celetuk;
    if (s && s.alat === a) { const i = Math.floor((c.currentTime - s.dari) / s.jeda); if (i >= 0 && i < s.n) return { sejak: c.currentTime - s.dari - i * s.jeda, lama: s.jeda, nada: 80 }; if (i >= s.n) this.celetuk = null; }
    const x = this.putaran;
    if (!x) return null;
    // Petunjuknya sudah lebih maju dari yang terdengar, jadi mundur sampai ketemu.
    const d = x.p[a];
    let t = c.currentTime - x.mulai;
    if (t < 0) { if (!x.ulang) return null; t += x.p.lama; }
    let [lo, hi] = [0, d.length];
    while (lo < hi) { const m = (lo + hi) >> 1; if (d[m]![0] <= t) lo = m + 1; else hi = m; }
    const n = d[lo - 1];
    return n && t - n[0] < n[1] + 0.12 ? { sejak: t - n[0], lama: n[1], nada: n[2] } : null;
  }
  tutup() {
    this.batal.abort();
    this.berhenti(0.25);
    const c = audio.ctx as AudioContext | null;
    if (c && this.keluar) {
      this.keluar.gain.setTargetAtTime(0, c.currentTime, 0.08);
      const [lain] = this.sambungan;
      for (const j of ["efek", "karakter"] as const) try { audio.tujuan(j).disconnect(lain!); } catch { /* sudah lepas */ }
      const semua = [this.keluar, this.gema!, ...this.bus.values(), ...this.sambungan];
      setTimeout(() => { for (const n of semua) n.disconnect(); }, 600);
    }
    this.keluar = this.gema = null;
    this.bus.clear();
    this.sampel.clear();
    this.lagu = [];
  }
}
