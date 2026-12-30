import type { Potongan } from "../../shared/puzzle/potong";
import type { HasilPotong, TugasPotong } from "./pekerja";

let senggang: Worker | null = null;
let pulang = 0;
/** Jalankan satu tugas potong di worker. */
export function kerjakan(t: TugasPotong, batal?: AbortSignal): Promise<{ p: Potongan; b: Uint8Array<ArrayBuffer> }> {
  return new Promise((ok, gagal) => {
    // Pekerja yang sudah pernah memotong jauh lebih cepat, jadi satu disimpan untuk pekerjaan berikutnya.
    const w = senggang ?? new Worker(new URL("./pekerja.ts", import.meta.url), { type: "module" });
    senggang = null;
    clearTimeout(pulang);
    const tutup = (pakaiLagi = false) => { w.onmessage = null; w.onerror = null; batal?.removeEventListener("abort", henti); if (pakaiLagi && !senggang) { senggang = w; pulang = window.setTimeout(() => { senggang?.terminate(); senggang = null; }, 60_000); } else w.terminate(); };
    const henti = () => { tutup(); gagal(new DOMException("batal", "AbortError")); };
    if (batal?.aborted) return henti();
    batal?.addEventListener("abort", henti);
    w.onmessage = (e: MessageEvent<HasilPotong>) => { tutup(true); if (e.data.ok) ok({ p: e.data.p, b: e.data.b }); else gagal(new Error(e.data.pesan)); };
    w.onerror = (e) => { tutup(); gagal(new Error(e.message || "worker gagal")); };
    w.postMessage(t);
  });
}

export const SISI_GAMBAR = 3000;
export const UNGGAH_MAKS = 25 * 1024 * 1024;
/** Beberapa byte pertama menentukan jenisnya, bukan nama filenya. */
export async function jenisGambar(b: Blob): Promise<"jpg" | "png" | "webp" | "heic" | null> {
  const d = new Uint8Array(await b.slice(0, 16).arrayBuffer());
  const t = (i: number, s: string) => [...s].every((c, k) => d[i + k] === c.charCodeAt(0));
  if (d[0] === 0xff && d[1] === 0xd8 && d[2] === 0xff) return "jpg";
  if (d[0] === 0x89 && t(1, "PNG")) return "png";
  if (t(0, "RIFF") && t(8, "WEBP")) return "webp";
  if (t(4, "ftyp") && ["heic", "heix", "hevc", "mif1", "msf1"].some((x) => t(8, x))) return "heic";
  return null;
}
export class GambarDitolak extends Error {}
/**
 * Buka gambar dari pemain. Browser memutarnya sesuai arah foto, lalu kita gambar ulang ke kanvas,
 * jadi semua metadata termasuk lokasi tidak pernah ikut.
 */
export async function bukaUnggahan(f: Blob): Promise<HTMLCanvasElement> {
  if (f.size > UNGGAH_MAKS) throw new GambarDitolak("Filenya lebih dari 25 MB. Pilih yang lebih kecil, ya");
  const jenis = await jenisGambar(f);
  if (!jenis) throw new GambarDitolak("Ini bukan gambar. Pakai JPG, PNG, atau WebP");
  const bm = await gambarDari(f).catch(() => null);
  if (!bm) throw new GambarDitolak(jenis === "heic" ? "Browser ini belum bisa membuka HEIC. Ubah dulu ke JPG, ya" : "Gambarnya rusak dan tidak bisa dibuka");
  return kecilkan(bm, bm.naturalWidth, bm.naturalHeight, SISI_GAMBAR);
}
export function gambarDari(b: Blob): Promise<HTMLImageElement> {
  return new Promise((ok, gagal) => { const u = URL.createObjectURL(b); const i = new Image(); i.onload = () => { URL.revokeObjectURL(u); if (i.naturalWidth && i.naturalHeight) ok(i); else gagal(new Error("kosong")); }; i.onerror = () => { URL.revokeObjectURL(u); gagal(new Error("rusak")); }; i.src = u; });
}
export function kecilkan(g: CanvasImageSource, w: number, h: number, sisi: number): HTMLCanvasElement {
  const s = Math.min(1, sisi / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
  const k = c.getContext("2d")!;
  k.imageSmoothingQuality = "high";
  k.drawImage(g, 0, 0, c.width, c.height);
  return c;
}
/** Kanvas ke file kecil tanpa metadata. Safari lama tidak bisa menulis WebP, jadi hasilnya JPG. */
export const keBlob = (c: HTMLCanvasElement, mutu = 0.9) => new Promise<Blob>((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gambar gagal disimpan"))), "image/webp", mutu));

/** Bagian gambar yang polos, 0 sampai 1. Bidang polos yang luas membosankan untuk disusun. */
export function bagianPolos(c: HTMLCanvasElement): number {
  const [w, h] = [160, Math.max(8, Math.round((160 * c.height) / c.width))];
  const k = kecilkan(c, c.width, c.height, 160).getContext("2d", { willReadFrequently: true })!;
  const d = k.getImageData(0, 0, Math.min(w, k.canvas.width), Math.min(h, k.canvas.height));
  const P = 8;
  let [polos, semua] = [0, 0];
  for (let y = 0; y + P <= d.height; y += P) for (let x = 0; x + P <= d.width; x += P) {
    let [n, s, s2, r, b] = [0, 0, 0, 0, 0];
    for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) { const o = ((y + j) * d.width + x + i) * 4; const l = 0.3 * d.data[o]! + 0.59 * d.data[o + 1]! + 0.11 * d.data[o + 2]!; n++; s += l; s2 += l * l; r += Math.abs(d.data[o]! - d.data[((y * d.width) + x) * 4]!); b += Math.abs(d.data[o + 2]! - d.data[((y * d.width) + x) * 4 + 2]!); }
    semua++;
    if (Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) < 5 && r / n < 9 && b / n < 9) polos++;
  }
  return semua ? polos / semua : 0;
}
/** Lebar satu keping di gambar aslinya, dalam piksel. Di bawah 40 gambarnya mulai buram. */
export const lebarKeping = (w: number, h: number, n: number) => Math.sqrt((w * h) / n);
export const KEPING_TAJAM = 40;
/** Warna rata-rata, untuk memilih kain meja yang paling beda. */
export function rataWarna(c: CanvasImageSource & { width: number; height: number }): [number, number, number] { const k = kecilkan(c, c.width, c.height, 24).getContext("2d", { willReadFrequently: true })!; const d = k.getImageData(0, 0, k.canvas.width, k.canvas.height).data; const s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) s[j]! += d[i + j]!; return s.map((x) => x / (d.length / 4)) as [number, number, number]; }
