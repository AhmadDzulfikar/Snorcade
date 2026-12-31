import { bacaSuara, type PilihanSuara, simpanSuara } from "../simpanan";
import { BERKAS } from "./berkas";
import { LETAK_BICARA } from "./bicara";
import { ATURAN, BATAS, type NamaSuara } from "./mix";
import { rapikan, SR } from "./olah";
import { RESEP_UMUM } from "./resep/umum";
import { SistemAudio } from "./sistem";

type NavigatorSuara = Navigator & { audioSession?: { type: string } };

/** Sistem audio yang hidup: satu AudioContext, tombol suara, dan pulih sendiri setelah telepon atau pindah app. */
class AudioGame extends SistemAudio {
  readonly pilihan: PilihanSuara = bacaSuara();
  private ubah = new Set<() => void>();
  private dibuka = 0;
  private henti = 0;
  private naik: (() => void) | null = null;
  private laguMau: NamaSuara | null = null;
  private laguDibuat: NamaSuara | null = null;

  siapkan() {
    this.batas = matchMedia("(pointer: coarse)").matches ? BATAS.hp : BATAS.laptop;
    this.daftarkan("umum", RESEP_UMUM);
    this.terapkan();
    // Browser baru mengizinkan suara setelah sentuhan pertama.
    for (const e of ["pointerup", "touchend", "click", "keydown"]) window.addEventListener(e, () => this.nyalakan(), { passive: true, capture: true });
    document.addEventListener("visibilitychange", () => this.aturHidup(document.hidden ? ATURAN.sembunyi : ATURAN.kembali));
  }
  private nyalakan() {
    if (!this.ctx && !this.pilihan.bisu) {
      if (!window.AudioContext) return;
      const c = new AudioContext({ latencyHint: "interactive" });
      this.pasang(c);
      this.dibuka = performance.now();
      this.master!.gain.value = 1;
      // Suara lobby dibuat di worker, supaya yang panjang seperti dengkuran tidak membuat gerakan tersendat saat pertama terdengar.
      const lobby = (Object.keys(RESEP_UMUM) as NamaSuara[]).filter((n) => !/^(musik|ui)\./.test(n));
      for (const n of lobby) this.menunggu.add(n);
      this.panggangkan(lobby, () => { for (const n of lobby) this.menunggu.delete(n); });
      c.addEventListener("statechange", () => { if (c.state === "running" && this.naik) this.naik(); this.kabari(); });
      if (this.laguMau) this.mintaMusik(this.laguMau);
    }
    // iPhone memakai status "interrupted" setelah telepon atau layar terkunci.
    const c = this.ctx as AudioContext | null;
    if (c && c.state !== "running" && !this.pilihan.bisu && !document.hidden) void c.resume().catch(() => {});
  }
  protected override bisaBunyi() {
    const c = this.ctx as AudioContext | null;
    // Suara dari sentuhan pertama boleh menunggu sebentar sampai audionya hidup.
    return c !== null && !this.pilihan.bisu && !document.hidden && (c.state === "running" || performance.now() - this.dibuka < 500);
  }
  /** Loop hanya perlu diatur selama audionya berjalan. */
  get jalan() { return (this.ctx as AudioContext | null)?.state === "running" && !this.pilihan.bisu; }

  /** Kecilkan lalu tidurkan, atau bangunkan lalu besarkan. Fade mencegah bunyi "klik". */
  private aturHidup(lama: number) {
    const c = this.ctx as AudioContext | null;
    const hidup = !this.pilihan.bisu && !document.hidden;
    clearTimeout(this.henti);
    if (!c) { if (hidup) this.nyalakan(); return; }
    const g = this.master!.gain;
    const ramp = () => { const t = c.currentTime; const kini = g.value; g.cancelScheduledValues(t); g.setValueAtTime(kini, t); g.linearRampToValueAtTime(hidup ? 1 : 0, t + lama); };
    this.naik = null;
    // Di iPhone audio kadang baru bisa lanjut setelah layar disentuh, jadi suaranya naik saat itu.
    if (hidup) { if (c.state === "running") ramp(); else { this.naik = () => { this.naik = null; ramp(); }; void c.resume().catch(() => {}); } }
    else { ramp(); this.henti = window.setTimeout(() => void c.suspend().catch(() => {}), lama * 1000 + 60); }
  }

  // ---- Pilihan pemain ----
  private terapkan() {
    for (const [n, v] of Object.entries(this.pilihan.volume)) this.aturVolume(n as keyof PilihanSuara["volume"], v / 100);
    const sesi = (navigator as NavigatorSuara).audioSession;
    if (sesi) try { sesi.type = this.pilihan.silent ? "playback" : "ambient"; } catch { /* iOS lama */ }
  }
  /** iPhone baru bisa memilih tetap bunyi walau tombol silent menyala. */
  get bisaSilent() { return "audioSession" in navigator; }
  aturPilihan(p: Partial<PilihanSuara>) {
    const bisuTadi = this.pilihan.bisu;
    Object.assign(this.pilihan, p);
    simpanSuara(this.pilihan);
    this.terapkan();
    if (bisuTadi !== this.pilihan.bisu) this.aturHidup(ATURAN.bisu);
    this.kabari();
  }
  pantau(f: () => void) { this.ubah.add(f); return () => this.ubah.delete(f); }
  private kabari() { for (const f of this.ubah) f(); }

  // ---- Memanggang di worker ----
  /** Siapkan suara di belakang layar. Yang disebut dulu selesai dulu. */
  panggangkan(nama: NamaSuara[], selesai?: () => void): () => void {
    const w = new Worker(new URL("./pemanggang.ts", import.meta.url), { type: "module" });
    w.onmessage = (e: MessageEvent<{ nama: NamaSuara; v: number; d: Float32Array } | null>) => {
      if (e.data) return void this.simpan(e.data.nama, e.data.v, e.data.d);
      tutup();
      selesai?.();
    };
    // Browser menahan worker yang dihentikan cukup lama, jadi hubungannya ke data balapan diputus.
    const tutup = () => { w.onmessage = null; w.terminate(); };
    w.postMessage(nama);
    return tutup;
  }
  /** Siapkan satu bank penuh: rekaman diunduh, sisanya dipanggang di worker. Mengembalikan pembatal yang juga membuang memorinya. */
  siapkanBank(bank: string, urutan: NamaSuara[]): () => void {
    if (typeof AudioBuffer === "undefined") return () => {};
    const batal = new AbortController();
    const rekaman = urutan.filter((n) => BERKAS[n]);
    for (const n of urutan) this.menunggu.add(n);
    const selesai = (n: NamaSuara) => { if (!batal.signal.aborted) this.menunggu.delete(n); };
    for (const n of rekaman) void Promise.all(Array.from({ length: BERKAS[n]! }, async (_x, v) => {
      const r = await fetch(`/audio/${n}-${v}.wav`, { signal: batal.signal });
      if (!r.ok) throw new Error(String(r.status));
      const b = new Int16Array(await r.arrayBuffer(), 44);
      if (!batal.signal.aborted) this.simpan(n, v, Float32Array.from(b, (x) => x / 32767));
    })).catch(() => {}).then(() => selesai(n));
    // Rekaman yang gagal diunduh diam-diam diganti versi sintetisnya saat dibutuhkan.
    const w = this.panggangkan(urutan.filter((n) => !BERKAS[n]), () => { for (const n of urutan) if (!BERKAS[n]) selesai(n); });
    return () => { batal.abort(); w(); for (const n of urutan) this.menunggu.delete(n); this.lepasBank(bank); };
  }
  /** Unduh suara beberapa pembicara, satu file tiap orang, lalu potong per kalimat. Yang gagal diganti ocehan sintetis. */
  siapkanBicara(daftar: readonly (readonly [siapa: string, nama: NamaSuara])[]): () => void {
    if (typeof OfflineAudioContext === "undefined") return () => {};
    const batal = new AbortController();
    for (const [siapa, nama] of daftar) void fetch(`/audio/bicara/${siapa}.mp3`, { signal: batal.signal }).then(async (r) => {
      if (!r.ok) return;
      const isi = (await new OfflineAudioContext(1, 1, SR).decodeAudioData(await r.arrayBuffer())).getChannelData(0);
      if (batal.signal.aborted) return;
      LETAK_BICARA[siapa]?.forEach(([t, l], v) => this.simpan(nama, v, rapikan(isi.slice(Math.max(0, Math.round((t - 0.012) * SR)), Math.round((t + l + 0.07) * SR)))));
    }).catch(() => {});
    return () => batal.abort();
  }
  /** Musik berganti dengan halus. Kalau belum jadi, dipanggang dulu lalu menyusul. */
  mintaMusik(nama: NamaSuara | null, lenyap = 0.5) {
    this.laguMau = nama;
    if (!this.ctx || nama === null) return this.mainkanMusik(null, lenyap);
    if (this.siap(nama)) return this.mainkanMusik(nama, lenyap);
    this.mainkanMusik(null, lenyap);
    if (this.laguDibuat === nama) return;
    this.laguDibuat = nama;
    this.panggangkan([nama], () => { this.laguDibuat = null; if (this.laguMau === nama) this.mainkanMusik(nama, lenyap); });
  }
  override hentikanSemua() { this.laguMau = null; super.hentikanSemua(); }
}
export const audio = new AudioGame();
