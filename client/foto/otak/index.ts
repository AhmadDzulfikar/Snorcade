import { BERKAS_AI, type Cara, type DariPekerja, type KePekerja, type NamaBerkas, type TanganMentah, type WajahMentah } from "./pesan";
import type { MukaTerukur } from "./potong";

export interface Progres { sudah: number; total: number }
/** Unduh file AI ke cache browser sambil melaporkan jumlah byte yang benar-benar sampai. Kunjungan berikutnya langsung dari cache. */
export async function unduh(nama: NamaBerkas[], lapor: (p: Progres) => void, batal?: AbortSignal): Promise<void> {
  const total = nama.reduce((n, k) => n + BERKAS_AI[k].besar, 0);
  const sudah = nama.map(() => 0);
  const kabar = () => lapor({ sudah: Math.min(total, sudah.reduce((a, b) => a + b, 0)), total });
  kabar();
  await Promise.all(nama.map(async (k, i) => {
    for (let coba = 0; ; coba++) {
      sudah[i] = 0;
      try {
        const r = await fetch(BERKAS_AI[k].url, { signal: batal, cache: coba ? "reload" : "default" });
        if (!r.ok || !r.body) throw new Error(`Gagal mengunduh (${r.status})`);
        const baca = r.body.getReader();
        for (;;) {
          const { done, value } = await baca.read();
          if (done) break;
          sudah[i]! += value.byteLength;
          kabar();
        }
        sudah[i] = BERKAS_AI[k].besar;
        kabar();
        return;
      } catch (e) {
        if (batal?.aborted || coba >= 2) throw e;
        await new Promise((ok) => setTimeout(ok, 800 * (coba + 1)));
      }
    }
  }));
}

export interface HasilBingkai { mask: Uint8Array<ArrayBuffer> | null; muka: MukaTerukur[] | null; lama: number }
export interface HasilFoto { w: number; h: number; warna: Uint8ClampedArray<ArrayBuffer>; alfa: Uint8Array<ArrayBuffer>; muka: MukaTerukur[] }
export interface HasilEfek { tangan: TanganMentah[] | null; wajah: WajahMentah[] | null; lama: number }

/** Satu worker AI. `sibuk` dipakai supaya frame kamera tidak menumpuk. */
class Pekerja {
  private w: Worker;
  private nomor = 0;
  private tunggu = new Map<number, (m: DariPekerja) => void>();
  private siapkan: { ok: () => void; gagal: (e: Error) => void } | null = null;
  cara: Cara = "teliti-gpu";
  sibuk = false;
  constructor() {
    this.w = new Worker(new URL("./pekerja.ts", import.meta.url), { type: "module" });
    this.w.onmessage = (e: MessageEvent<DariPekerja>) => {
      const m = e.data;
      if (m.t === "siap" || m.t === "efek-siap") { if (m.t === "siap") this.cara = m.cara; this.siapkan?.ok(); this.siapkan = null; } else if (m.t === "gagal") {
        this.siapkan?.gagal(new Error(m.pesan));
        this.siapkan = null;
        // Permintaan yang sedang jalan dilepas, supaya tidak menggantung.
        for (const f of this.tunggu.values()) f(m);
        this.tunggu.clear();
        this.sibuk = false;
      } else { this.tunggu.get(m.n)?.(m); this.tunggu.delete(m.n); }
    };
    // Browser lama bisa gagal memuat worker sebelum sempat diminta apa pun. Kegagalannya diingat, supaya tidak menunggu selamanya.
    this.w.onerror = (e) => { this.rusak = new Error(e.message || "Worker AI gagal"); this.siapkan?.gagal(this.rusak); this.siapkan = null; };
  }
  private rusak: Error | null = null;
  mulai(m: KePekerja) { if (this.rusak) return Promise.reject(this.rusak); return new Promise<void>((ok, gagal) => { this.siapkan = { ok, gagal }; this.w.postMessage(m); }); }
  minta<T extends DariPekerja["t"]>(m: (n: number) => KePekerja, pindah: Transferable[]): Promise<Extract<DariPekerja, { t: T }>> {
    const n = ++this.nomor;
    return new Promise((ok, gagal) => {
      this.tunggu.set(n, (x) => (x.t === "gagal" ? gagal(new Error(x.pesan)) : ok(x as Extract<DariPekerja, { t: T }>)));
      this.w.postMessage(m(n), pindah);
    });
  }
  tutup() { this.w.onmessage = null; this.w.onerror = null; this.w.terminate(); this.tunggu.clear(); }
}

export class Otak {
  private potong = new Pekerja();
  private efek: Pekerja | null = null;
  siap = false;
  efekSiap = false;
  /** Lama rata-rata satu frame di worker, untuk menurunkan ukuran kalau laptopnya berat. */ lama = 30;
  async mulai(paksa?: Cara) { await this.potong.mulai({ t: "siap", paksa }); this.siap = true; }
  get cara() { return this.potong.cara; }
  get sibuk() { return this.potong.sibuk; }
  async bingkai(bm: ImageBitmap, muka: boolean, irit = false): Promise<HasilBingkai> {
    this.potong.sibuk = true;
    try {
      const r = await this.potong.minta<"bingkai">((n) => ({ t: "bingkai", n, bm, muka, irit }), [bm]);
      if (r.lama) this.lama += (r.lama - this.lama) * 0.1;
      return r;
    } finally { this.potong.sibuk = false; }
  }
  foto(bm: ImageBitmap): Promise<HasilFoto> { return this.potong.minta<"foto">((n) => ({ t: "foto", n, bm }), [bm]); }

  async mulaiEfek() {
    if (this.efek) return;
    this.efek = new Pekerja();
    try { await this.efek.mulai({ t: "efek-siap" }); this.efekSiap = true; } catch (e) { this.efek?.tutup(); this.efek = null; throw e; }
  }
  get efekSibuk() { return this.efek?.sibuk ?? true; }
  async bacaEfek(bm: ImageBitmap, tangan: boolean, wajah: boolean, orang = 1): Promise<HasilEfek | null> {
    const p = this.efek;
    if (!p) { bm.close(); return null; }
    p.sibuk = true;
    try { return await p.minta<"efek">((n) => ({ t: "efek", n, bm, tangan, wajah, orang }), [bm]); } finally { p.sibuk = false; }
  }
  tutup() { this.siap = false; this.efekSiap = false; this.potong.tutup(); this.efek?.tutup(); this.efek = null; }
}
