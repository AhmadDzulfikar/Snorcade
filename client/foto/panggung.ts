import { batasiLetak, type Letak, melayang, type Orang, orangBaru, rapikan, yTempel, zoomDi } from "./adegan";
import { type LapisLatar, muatLatar } from "./data/latar";
import { type AdeganGL, type Area, type LatarGL, type OrangGL, Perender, type Sumber } from "./gambar/perender";
import { Kamera } from "./kamera";
import { type HasilFoto, Otak } from "./otak";
import type { MukaTerukur } from "./otak/potong";

/** Potongan satu orang (atau dua orang di satu kamera) dari satu jepretan. */
export interface Potongan { w: number; h: number; warna: Blob; alfa: Blob | null; muka: MukaTerukur[]; /** Bentuk foto saat dijepret. */ aspek: number }
export interface PilihanAdegan { latar: string; warna: string; milik: HTMLCanvasElement | null; hapusLatar: boolean }

const PROSES = [960, 768, 640, 480];
const LEBAR_AI = 448;
/** Muka cukup dicari tiap beberapa frame. Di antaranya posisinya dihaluskan. */
const SELANG_MUKA = 5;
const kanvas = (w: number, h: number) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return k; };
const keBlob = (k: HTMLCanvasElement, jenis: string, q?: number) => new Promise<Blob>((ok, gagal) => k.toBlob((b) => (b ? ok(b) : gagal(new Error("Gambar gagal disimpan"))), jenis, q));

/** Beberapa Safari mengabaikan opsi ukuran, jadi hasilnya dicek dan diulang lewat kanvas kalau perlu. */
async function ambil(v: HTMLVideoElement, w: number, h: number): Promise<ImageBitmap> {
  if (v.videoWidth === w && v.videoHeight === h) return createImageBitmap(v);
  try { const b = await createImageBitmap(v, { resizeWidth: w, resizeHeight: h, resizeQuality: "medium" }); if (b.width === w && b.height === h) return b; b.close(); } catch { /* pakai kanvas */ }
  const k = kanvas(w, h);
  k.getContext("2d")!.drawImage(v, 0, 0, w, h);
  return createImageBitmap(k);
}

/** Kamera, AI, dan pelukis dalam satu tempat. Halaman hanya meminjam kanvasnya. */
export class Panggung {
  readonly kamera = new Kamera();
  readonly otak = new Otak();
  readonly kanvas = kanvas(960, 540);
  readonly perender: Perender;
  readonly aku: Sumber;
  /** Tempat orang kita di adegan. */ orang: Orang = orangBaru();
  /** Posisinya masih hasil "Rapikan otomatis", belum digeser sendiri. */ otomatis = true;
  pilihan: PilihanAdegan = { latar: "mulut", warna: "#8FD3B6", milik: null, hapusLatar: true };
  aspek = 4 / 3;
  muka: MukaTerukur[] = [];
  /** Area cetak di dalam kanvas, dalam pecahan. */ area: Area = { x: 0, y: 0, w: 1, h: 1 };
  luar = 0.62;
  fps = 24;
  private jedaFrame = 42;
  /** Dipanggil sebelum melukis, untuk menambah orang kedua dan efek. */ onLukis: ((a: AdeganGL, kini: number) => void) | null = null;
  /** Ada yang bergerak selain kamera, misalnya efek. */ bergerak: (() => boolean) | null = null;
  onSesudah: (() => void) | null = null;
  onMuka: ((m: MukaTerukur[]) => void) | null = null;
  /** Frame yang sama dengan yang sedang tampil, untuk gestur dan kiriman video. */ onFrame: ((bm: ImageBitmap, mask: Uint8Array<ArrayBuffer> | null) => void) | null = null;
  private latar: LatarGL | null = null;
  private latarKe = 0;
  private raf = 0;
  private hitung = 0;
  private ukuran = 0;
  private lambat = 0;
  /** Preview memakai model cepat, dijaga model teliti. Foto selalu memakai yang teliti. */ irit = false;
  private waktuFrame = -1;
  private terakhir = performance.now();
  private jeda = false;
  private lukisMau = true;
  private lukisAt = 0;
  mati = false;

  constructor() {
    this.perender = new Perender(this.kanvas);
    this.aku = this.perender.sumber();
    this.jalan();
  }
  /** Kanvas preview ikut mengecil di laptop yang berat. */
  get skalaPreview() { return [1, 0.86, 0.74, 0.62][this.ukuran]!; }
  /** Ukuran proses baru saja diturunkan. */ onRingan: (() => void) | null = null;
  /** Lebar gambar yang diproses AI. Turun sendiri di laptop yang berat, sedangkan foto tetap ukuran penuh. */
  get lebarProses() { return PROSES[this.ukuran]!; }
  get aspekSumber() { return this.aku.w / this.aku.h; }

  private jalan = () => {
    if (this.mati) return;
    this.raf = requestAnimationFrame(this.jalan);
    if (this.jeda || document.hidden) return;
    this.frameBaru();
    this.pompa();
    // Efek terus bergerak walau kameranya belum memberi frame baru, tapi cukup 30 kali per detik.
    const t = performance.now();
    if (!this.lukisMau && !(this.bergerak?.() && t - this.lukisAt > 34)) return;
    if (t - this.lukisAt < 15) return;
    this.lukisMau = false;
    this.lukisAt = t;
    this.lukis();
  };
  /** Frame berikutnya sudah disiapkan selagi AI mengerjakan yang sekarang, jadi tidak ada waktu menganggur. */
  private frameBaru() {
    const v = this.kamera.video;
    if (this.siapan || this.mengambil || !this.kamera.hidup || !v.videoWidth || v.readyState < 2 || v.currentTime === this.waktuFrame) return;
    this.waktuFrame = v.currentTime;
    this.mengambil = true;
    const w = Math.min(this.lebarProses, v.videoWidth);
    const t = Math.round((w * v.videoHeight) / v.videoWidth);
    // Model AI hanya melihat 256 piksel, jadi cukup dikirimi gambar kecil. Yang tampil tetap yang besar.
    void ambil(v, w, t).then(async (bm) => ({ bm, kecil: this.otak.siap ? await createImageBitmap(bm, { resizeWidth: LEBAR_AI, resizeHeight: Math.round((LEBAR_AI * t) / w), resizeQuality: "medium" }) : null, w, t }))
      .then((x) => { if (this.mati) { x.bm.close(); x.kecil?.close(); return; } this.siapan = x; }, () => { /* frame ini dilewati */ }).finally(() => { this.mengambil = false; this.pompa(); });
  }
  private pompa() {
    const x = this.siapan;
    if (!x || this.mati || (x.kecil && this.otak.sibuk)) return;
    this.siapan = null;
    if (!x.kecil) { this.perender.aturMentah(this.aku, x.bm, x.w, x.t, null); this.selesaiFrame(x.bm, null); return; }
    void this.otak.bingkai(x.kecil, this.hitung++ % SELANG_MUKA === 0, this.irit).then((r) => {
      if (this.mati) { x.bm.close(); return; }
      this.pompa();
      if (r.muka) this.aturMuka(r.muka);
      this.perender.aturMentah(this.aku, x.bm, x.w, x.t, r.mask);
      this.selesaiFrame(x.bm, r.mask);
      this.jagaBeban();
    }, () => x.bm.close());
    this.frameBaru();
  }
  private siapan: { bm: ImageBitmap; kecil: ImageBitmap | null; w: number; t: number } | null = null;
  private mengambil = false;
  private selesaiFrame(bm: ImageBitmap, mask: Uint8Array<ArrayBuffer> | null) {
    this.onFrame?.(bm, mask);
    bm.close();
    this.lukisMau = true;
    const t = performance.now();
    // Dirata-rata dari jeda antar frame, bukan dari kecepatan sesaat, supaya tidak terlihat lebih cepat daripada kenyataannya.
    this.jedaFrame += (Math.min(400, t - this.terakhir) - this.jedaFrame) * 0.06;
    this.fps = 1000 / this.jedaFrame;
    this.terakhir = t;
  }
  private jagaBeban() {
    // Di bawah 20 fps selama beberapa detik: kecilkan gambar yang diproses dan kanvas preview. Foto tetap ukuran penuh.
    this.lambat = this.fps < (this.irit ? 20 : 25) ? this.lambat + 1 : Math.max(0, this.lambat - 1);
    // Langkah pertama tidak terlihat bedanya: model teliti tidak lagi dipakai tiap frame, hanya jadi pagar.
    if (this.lambat > 24 && !this.irit) { this.irit = true; this.lambat = 0; return; }
    if (this.lambat > 40 && this.ukuran < PROSES.length - 1) { this.ukuran++; this.lambat = 0; this.onRingan?.(); }
  }
  /** Kotak muka dihaluskan supaya penjaga cahaya muka tidak bergetar. */
  private aturMuka(m: MukaTerukur[]) {
    const halus = m.map((x, i) => { const l = this.muka.length === m.length ? this.muka[i]! : x; const k = (a: number, b: number) => a + (b - a) * 0.35; return { ...x, x: k(l.x, x.x), y: k(l.y, x.y), w: k(l.w, x.w), h: k(l.h, x.h), terang: k(l.terang, x.terang), puncak: k(l.puncak, x.puncak) }; });
    this.muka = halus;
    this.aku.muka = halus;
    this.onMuka?.(halus);
  }

  // ---- Latar dan adegan ----
  async pasangLatar() {
    const n = ++this.latarKe;
    const { latar, warna, milik } = this.pilihan;
    const l: LapisLatar = await muatLatar(latar, { warna, milik });
    if (n !== this.latarKe || this.mati) return;
    this.perender.buangLatar(this.latar);
    this.latar = this.perender.latar(l, l.aspek, l.cahaya);
    this.lukisMau = true;
  }
  get cahaya() { return this.latar?.cahaya ?? null; }
  adegan(orang: OrangGL[] = [{ sumber: this.aku, orang: this.orang }]): AdeganGL { return { latar: this.latar, orang, hapusLatar: this.pilihan.hapusLatar }; }
  lukis() {
    const a = this.adegan();
    this.onLukis?.(a, performance.now());
    this.perender.preview(this.area, a, this.luar);
    this.onSesudah?.();
  }
  segarkan() { this.lukisMau = true; }
  aturUkuran(w: number, h: number, area: Area = { x: 0, y: 0, w: 1, h: 1 }) {
    w = Math.max(16, Math.round(w));
    h = Math.max(16, Math.round(h));
    if (this.kanvas.width !== w || this.kanvas.height !== h) { this.kanvas.width = w; this.kanvas.height = h; }
    this.area = area;
    this.lukisMau = true;
  }

  // ---- Menggeser dan membesarkan ----
  atur(l: Letak) { this.orang.letak = batasiLetak(l, this.aspekSumber, this.aspek); this.lukisMau = true; }
  zoom(z: number, X = this.aspek / 2 + this.orang.letak.x, Y = 1) { this.atur(zoomDi(this.orang.letak, z, X, Y, this.aspek)); }
  tempel() { this.orang.letak.y = yTempel(this.orang); this.lukisMau = true; }
  get melayang() { return this.pilihan.hapusLatar ? melayang(this.orang) : 0; }
  rapikan() { this.otomatis = true; this.orang = rapikan(this.orang, this.muka, this.aspekSumber, this.aspek); this.lukisMau = true; }

  // ---- Mengambil foto ----
  /** Ambil frame resolusi penuh sekarang juga, lalu potong dengan teliti di belakang layar. */
  async potret(): Promise<{ jadi: Promise<Potongan> }> {
    const v = this.kamera.video;
    if (!this.kamera.hidup || !v.videoWidth) throw new Error("Kamera tidak menyala");
    const bm = await createImageBitmap(v);
    return { jadi: this.kupas(bm) };
  }
  private async kupas(bm: ImageBitmap): Promise<Potongan> {
    const { width: w, height: h } = bm;
    const { aspek } = this;
    const k = kanvas(w, h);
    const c = k.getContext("2d")!;
    if (!this.pilihan.hapusLatar || !this.otak.siap) {
      c.drawImage(bm, 0, 0);
      bm.close();
      return { w, h, warna: await keBlob(k, "image/jpeg", 0.95), alfa: null, muka: this.muka.map((m) => ({ ...m })), aspek };
    }
    const f: HasilFoto = await this.otak.foto(bm);
    c.putImageData(new ImageData(f.warna, w, h), 0, 0);
    const ka = kanvas(w, h);
    const a = new ImageData(w, h);
    for (let i = 0; i < f.alfa.length; i++) { const p = i * 4; a.data[p] = a.data[p + 1] = a.data[p + 2] = f.alfa[i]!; a.data[p + 3] = 255; }
    ka.getContext("2d")!.putImageData(a, 0, 0);
    const [warna, alfa] = await Promise.all([keBlob(k, "image/jpeg", 0.95), keBlob(ka, "image/png")]);
    return { w, h, warna, alfa, muka: f.muka.length ? f.muka : this.muka.map((m) => ({ ...m })), aspek };
  }
  /** Potongan yang tersimpan dijadikan sumber gambar lagi. Pemanggil wajib membuangnya. */
  async sumberDari(p: Potongan): Promise<Sumber> {
    const s = this.perender.sumber();
    s.muka = p.muka;
    const [warna, alfa] = await Promise.all([createImageBitmap(p.warna), p.alfa ? createImageBitmap(p.alfa) : null]);
    this.perender.aturMatang(s, warna, alfa, p.w, p.h);
    warna.close();
    alfa?.close();
    return s;
  }

  jedakan(v: boolean) { this.jeda = v; if (!v) this.lukisMau = true; }
  tutup() {
    if (this.mati) return;
    this.mati = true;
    cancelAnimationFrame(this.raf);
    this.onLukis = this.onSesudah = this.onMuka = this.onFrame = this.bergerak = this.onRingan = null;
    this.kamera.tutup();
    this.otak.tutup();
    this.perender.buangSumber(this.aku);
    this.perender.buangLatar(this.latar);
    this.perender.buang();
    this.kanvas.remove();
  }
}
