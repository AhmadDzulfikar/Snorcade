/**
 * Mengirim berkas (potongan foto, latar sendiri) lewat jalur apa pun: data channel, atau WebSocket sebagai cadangan.
 * Yang hilang di jalan diminta lagi per bagian, jadi tidak pernah mengulang dari awal.
 */
export interface Jalur {
  /** Pesan kecil berisi JSON. */ kabar: (m: Kabar) => void;
  /** Satu bagian. Selesai kalau jalurnya siap menerima bagian berikutnya. */ bagian: (id: number, n: number, d: Uint8Array) => Promise<void>;
  /** Byte per bagian. */ ukuran: number;
}
export type Kabar =
  | { j: "mulai"; id: number; besar: number; ukuran: number; meta: unknown }
  | { j: "habis"; id: number }
  | { j: "kurang"; id: number; n: number[] }
  | { j: "utuh"; id: number };

interface Keluar { id: number; data: Uint8Array; meta: unknown; ukuran: number; sedang: boolean; ok: (utuh: boolean) => void; selesai: Promise<boolean>; jam: ReturnType<typeof setTimeout> | null; coba: number }
interface Masuk { besar: number; ukuran: number; meta: unknown; data: Uint8Array; ada: Uint8Array; jumlah: number; utuh: boolean }
const TANYA = 2_500;
const MAKS_MINTA = 400;

export class Kiriman {
  private keluar = new Map<number, Keluar>();
  private masuk = new Map<number, Masuk>();
  private sudah = new Set<number>();
  private mati = false;
  constructor(private jalur: () => Jalur | null, private onUtuh: (id: number, data: Uint8Array<ArrayBuffer>, meta: unknown) => void, private onProgres?: (id: number, f: number, meta: unknown) => void) {}

  /** Janji selesai dengan `true` begitu lawan bilang utuh. */
  kirim(id: number, data: Uint8Array, meta: unknown): Promise<boolean> {
    const ada = this.keluar.get(id);
    if (ada) return ada.selesai;
    let ok!: (v: boolean) => void;
    const selesai = new Promise<boolean>((f) => { ok = f; });
    const k: Keluar = { id, data, meta, ukuran: 0, sedang: false, ok, selesai, jam: null, coba: 0 };
    this.keluar.set(id, k);
    void this.semua(k);
    return selesai;
  }
  private async semua(k: Keluar) {
    const j = this.jalur();
    if (!j || k.sedang || this.mati) return this.tanya(k);
    k.ukuran = j.ukuran;
    j.kabar({ j: "mulai", id: k.id, besar: k.data.length, ukuran: k.ukuran, meta: k.meta });
    await this.isi(k, Array.from({ length: Math.ceil(k.data.length / k.ukuran) }, (_, i) => i));
  }
  private async isi(k: Keluar, n: number[]) {
    k.sedang = true;
    try {
      for (const i of n) {
        const j = this.jalur();
        if (!j || this.mati || !this.keluar.has(k.id)) break;
        // Jalurnya berganti di tengah jalan: ukuran bagiannya beda, jadi diulang dari awal lewat jalur yang baru.
        if (j.ukuran !== k.ukuran) { k.ukuran = 0; break; }
        await j.bagian(k.id, i, k.data.subarray(i * k.ukuran, (i + 1) * k.ukuran));
      }
    } catch { /* jalurnya putus, nanti ditanya lagi */ } finally { k.sedang = false; }
    if (k.ukuran === 0 && !this.mati && this.keluar.has(k.id)) return void this.semua(k);
    this.jalur()?.kabar({ j: "habis", id: k.id });
    this.tanya(k);
  }
  /** Tidak ada jawaban: tanyakan lagi. Kalau lawannya baru refresh, dia akan minta dari awal. */
  private tanya(k: Keluar) {
    if (k.jam) clearTimeout(k.jam);
    if (this.mati || !this.keluar.has(k.id)) return;
    k.jam = setTimeout(() => {
      if (k.sedang) return this.tanya(k);
      if (k.ukuran === 0) void this.semua(k);
      else { const j = this.jalur(); j?.kabar({ j: "mulai", id: k.id, besar: k.data.length, ukuran: k.ukuran, meta: k.meta }); j?.kabar({ j: "habis", id: k.id }); this.tanya(k); }
    }, Math.min(10_000, TANYA * 1.4 ** k.coba++));
  }
  /** Jalurnya baru tersambung lagi atau berganti: langsung lanjutkan yang belum selesai. */
  lanjutkan() { for (const k of this.keluar.values()) { k.coba = 0; if (k.jam) clearTimeout(k.jam); if (k.sedang) continue; if (k.ukuran === 0) void this.semua(k); else { const j = this.jalur(); j?.kabar({ j: "mulai", id: k.id, besar: k.data.length, ukuran: k.ukuran, meta: k.meta }); j?.kabar({ j: "habis", id: k.id }); this.tanya(k); } } }

  /** Berkas ini terlalu lama di jalan. Diulang lewat jalur yang sekarang berlaku. */
  ulangi(id: number) { const k = this.keluar.get(id); if (!k) return; k.coba = 0; if (k.jam) clearTimeout(k.jam); if (k.sedang) return; k.ukuran = 0; void this.semua(k); }

  terimaKabar(m: Kabar) {
    if (m.j === "utuh") { const k = this.keluar.get(m.id); if (k) { if (k.jam) clearTimeout(k.jam); this.keluar.delete(m.id); k.ok(true); } return; }
    if (m.j === "kurang") { const k = this.keluar.get(m.id); if (k && !k.sedang) { k.coba = 0; void this.isi(k, m.n); } return; }
    if (this.sudah.has(m.id)) { if (m.j === "habis") this.jalur()?.kabar({ j: "utuh", id: m.id }); return; }
    if (m.j === "mulai") {
      const ada = this.masuk.get(m.id);
      if (ada && ada.ukuran === m.ukuran && ada.besar === m.besar) return;
      if (m.besar > 40e6 || m.ukuran < 256) return;
      this.masuk.set(m.id, { besar: m.besar, ukuran: m.ukuran, meta: m.meta, data: new Uint8Array(m.besar), ada: new Uint8Array(Math.ceil(m.besar / m.ukuran)), jumlah: 0, utuh: false });
      return;
    }
    // "habis": bandingkan dengan yang sudah sampai.
    const x = this.masuk.get(m.id);
    if (!x) return;
    const kurang: number[] = [];
    for (let i = 0; i < x.ada.length && kurang.length < MAKS_MINTA; i++) if (!x.ada[i]) kurang.push(i);
    if (kurang.length) this.jalur()?.kabar({ j: "kurang", id: m.id, n: kurang });
    else this.jalur()?.kabar({ j: "utuh", id: m.id });
  }
  terimaBagian(id: number, n: number, d: Uint8Array) {
    const x = this.masuk.get(id);
    if (!x || n >= x.ada.length || x.ada[n] || d.length !== Math.min(x.ukuran, x.besar - n * x.ukuran)) return;
    x.data.set(d, n * x.ukuran);
    x.ada[n] = 1;
    x.jumlah++;
    this.onProgres?.(id, x.jumlah / x.ada.length, x.meta);
    if (x.jumlah < x.ada.length) return;
    this.masuk.delete(id);
    this.sudah.add(id);
    this.jalur()?.kabar({ j: "utuh", id });
    this.onUtuh(id, x.data as Uint8Array<ArrayBuffer>, x.meta);
  }
  /** Lupakan berkas ini, misalnya karena fotonya diulang. */
  batal(id: number) { const k = this.keluar.get(id); if (k) { if (k.jam) clearTimeout(k.jam); this.keluar.delete(id); k.ok(false); } this.masuk.delete(id); }
  /** Setelah refresh, berkas yang hilang dari laptop ini boleh dikirim ulang. */
  lupakan(id: number) { this.sudah.delete(id); }
  tutup() { this.mati = true; for (const id of [...this.keluar.keys()]) this.batal(id); this.masuk.clear(); this.sudah.clear(); }
}

/** Gabungkan beberapa blob jadi satu berkas, dan sebaliknya. */
export async function bungkus(b: Blob[]): Promise<{ data: Uint8Array; panjang: number[] }> {
  const isi = await Promise.all(b.map(async (x) => new Uint8Array(await x.arrayBuffer())));
  const data = new Uint8Array(isi.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of isi) { data.set(x, p); p += x.length; }
  return { data, panjang: isi.map((x) => x.length) };
}
export function bukaBungkus(d: Uint8Array<ArrayBuffer>, panjang: number[], jenis: string[]): Blob[] {
  let p = 0;
  return panjang.map((n, i) => { const b = new Blob([d.subarray(p, p + n)], { type: jenis[i] }); p += n; return b; });
}
export const ke64 = (d: Uint8Array) => { let s = ""; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode(...d.subarray(i, i + 8192)); return btoa(s); };
export const dari64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
