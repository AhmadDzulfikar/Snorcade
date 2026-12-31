import { GAMBAR_CADANGAN } from "../../../shared/foto";
import type { Look } from "../../../shared/look";
import { potret } from "../../art/karakter";
import { raster } from "../../art/raster";

/** Lebar gambar yang dikirim. Tingginya dua kali: gambar di atas, mask di bawah. */
const W = 640;
const H = 360;

/**
 * Menyiapkan gambar yang dikirim ke laptop lain: orangnya di atas, mask-nya di bawah. Latar kamar tidak ikut terkirim.
 * Satu untuk semua sambungan, jadi menambah teman tidak menambah pekerjaan memotong gambar.
 */
export class Pengemas {
  readonly kanvas = document.createElement("canvas");
  private c = this.kanvas.getContext("2d")!;
  private mask = document.createElement("canvas");
  private mc = this.mask.getContext("2d")!;
  private masker = document.createElement("canvas");
  private kecil = document.createElement("canvas");
  private aliran: MediaStream | null = null;
  private membuat = false;
  private kualitas = 0.62;

  constructor() {
    this.kanvas.width = W;
    this.kanvas.height = H * 2;
    this.mask.width = this.mask.height = 256;
    this.masker.width = W;
    this.masker.height = H;
    this.c.fillStyle = "#777";
    this.c.fillRect(0, 0, W, H * 2);
  }
  /** Video dari kanvas ini, dipakai bersama semua sambungan. */
  video() {
    this.aliran ??= this.kanvas.captureStream(24);
    const v = this.aliran.getVideoTracks()[0]!;
    if ("contentHint" in v) v.contentHint = "motion";
    return { v, aliran: this.aliran };
  }
  frame(bm: ImageBitmap, m: Uint8Array | null) {
    const { c } = this;
    if (!m) return;
    const px = this.mc.createImageData(256, 256);
    for (let i = 0; i < m.length; i++) { const p = i * 4; const a = m[i]!; px.data[p] = px.data[p + 1] = px.data[p + 2] = a; px.data[p + 3] = 255; }
    this.mc.putImageData(px, 0, 0);
    c.globalCompositeOperation = "source-over";
    // Bagian yang jelas bukan orang ditutup abu-abu: lebih hemat, dan kamarnya tidak kelihatan orang lain.
    const k = this.masker.getContext("2d")!;
    for (let i = 0; i < m.length; i++) px.data[i * 4 + 3] = Math.min(255, m[i]! * 6);
    this.mc.putImageData(px, 0, 0);
    k.globalCompositeOperation = "copy";
    k.drawImage(this.mask, 0, 0, W, H);
    k.globalCompositeOperation = "source-in";
    k.drawImage(bm, 0, 0, W, H);
    c.fillStyle = "#777";
    c.fillRect(0, 0, W, H);
    c.drawImage(this.masker, 0, 0);
    for (let i = 0; i < m.length; i++) px.data[i * 4 + 3] = 255;
    this.mc.putImageData(px, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(this.mask, 0, H, W, H);
  }
  /** Satu gambar kecil untuk jalur cadangan. Kalau kebesaran, gambar berikutnya dibuat lebih hemat. */
  async kecilkan(): Promise<Uint8Array<ArrayBuffer> | null> {
    if (this.membuat) return null;
    this.membuat = true;
    try {
      const [w, h] = [Math.round((GAMBAR_CADANGAN.sisi * W) / H / 16) * 16, GAMBAR_CADANGAN.sisi];
      Object.assign(this.kecil, { width: w, height: h * 2 });
      this.kecil.getContext("2d")!.drawImage(this.kanvas, 0, 0, w, h * 2);
      for (let i = 0; i < 4; i++) {
        const b = await new Promise<Blob | null>((ok) => this.kecil.toBlob(ok, "image/jpeg", this.kualitas));
        if (!b) return null;
        if (b.size <= GAMBAR_CADANGAN.besar) { this.kualitas = Math.min(0.62, this.kualitas + 0.01); return new Uint8Array(await b.arrayBuffer()); }
        this.kualitas = Math.max(0.12, this.kualitas * 0.75);
      }
      return null;
    } finally { this.membuat = false; }
  }
  tutup() { for (const t of this.aliran?.getTracks() ?? []) t.stop(); this.aliran = null; this.kanvas.width = this.mask.width = this.masker.width = this.kecil.width = 1; }
}

/** Siluet karakternya, dalam bentuk kemasan yang sama. Tampil kalau tidak ada satu pun gambar yang bisa lewat. */
export async function siluet(look: Look, warna: string): Promise<HTMLCanvasElement> {
  const g = await raster(potret(look, "duduk"), 3);
  const k = document.createElement("canvas");
  k.width = W; k.height = H * 2;
  const c = k.getContext("2d")!;
  const [t, l] = [H * 1.02, (H * 1.02 * g.width) / g.height];
  const bentuk = document.createElement("canvas");
  bentuk.width = W; bentuk.height = H;
  const b = bentuk.getContext("2d")!;
  b.drawImage(g, (W - l) / 2, H * 0.06, l, t);
  b.globalCompositeOperation = "source-in";
  b.fillStyle = warna; b.fillRect(0, 0, W, H);
  c.fillStyle = warna; c.fillRect(0, 0, W, H);
  c.fillStyle = "#000"; c.fillRect(0, H, W, H);
  b.fillStyle = "#fff"; b.fillRect(0, 0, W, H);
  c.drawImage(bentuk, 0, H);
  return k;
}
