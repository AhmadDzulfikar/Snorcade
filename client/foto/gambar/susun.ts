import { APP_NAME } from "../../../shared/config";
import { raster } from "../../art/raster";
import { dataUrl } from "../../art/svg";
import { cariFrame, type DataFrame, lapisFrame, SKALA, type TeksFrame, UKURAN } from "../data/frame";
import { JALUR_HATI } from "../seni/alat";

export interface IsiTeks { nama: readonly string[]; tanggal: string | null; merek: boolean }
const HURUF = { judul: ["400", '"Lilita One"', 0.78], tulisan: ["700", "Caveat", 0.72], badan: ["800", "Nunito", 0.74] } as const;
export const muatHuruf = () => Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load("700 40px Caveat"), document.fonts.load("800 40px Nunito")]).catch(() => {});

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const tanggalKini = (d = new Date()) => `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
const hariDari = (t: string) => { const [d, b, y] = t.split(" "); const x = new Date(Number(y), BULAN.indexOf(b ?? ""), Number(d)); return HARI[x.getDay()] ?? ""; };
/** Satu nama tetap satu nama. Hati hanya muncul kalau memang ada dua nama. */
export const gabungNama = (nama: readonly string[]) => {
  const n = nama.map((s) => s.trim()).filter(Boolean);
  return n.length < 3 ? n.join(" ♥ ") : `${n.slice(0, -1).join(", ")} & ${n.at(-1)}`;
};
export function isiTeks(t: string, i: IsiTeks): string {
  const nama = gabungNama(i.nama);
  const tg = i.tanggal ?? "";
  const inisial = i.nama.map((s) => [...s.trim()][0]?.toUpperCase() ?? "").filter(Boolean).join(i.nama.filter((s) => s.trim()).length < 3 ? "♥" : " ");
  const [d = "", b = "", y = ""] = tg.split(" ");
  // Baris yang tempatnya untuk tanggal ikut hilang kalau tanggalnya dimatikan.
  if (/\{(tanggal|hari|nomor)\}/.test(t) && !tg) return "";
  const nomor = tg ? `${d.padStart(2, "0")}${String(BULAN.indexOf(b) + 1).padStart(2, "0")}` : "";
  return t.replace("{nama}", nama).replace("{tanggal}", tg).replace("{hari}", tg ? hariDari(tg) : "").replace("{inisial}", inisial).replace("{nomor}", nomor).replace("{tahun}", y);
}

type Ctx = CanvasRenderingContext2D;
/** Gambar satu baris teks, mengecil sendiri sampai muat. Tanda ♥ digambar sebagai bentuk, bukan emoji. */
export function gambarTeks(c: Ctx, t: Omit<TeksFrame, "isi">, isi: string): { lebar: number; ukuran: number } {
  const teks = t.besar ? isi.toUpperCase() : isi;
  if (!teks.trim()) return { lebar: 0, ukuran: 0 };
  const [berat, font, tinggi] = HURUF[t.huruf];
  const bagian = teks.split("♥").map((s) => s.trim());
  const pasang = (px: number) => { c.font = `${berat} ${px}px ${font}, "Nunito", sans-serif`; try { c.textRendering = "geometricPrecision"; c.fontKerning = "normal"; c.letterSpacing = `${((t.jarak ?? 0) * px) / t.ukuran}px`; } catch { /* Safari lama */ } };
  // Dibulatkan, karena lebar huruf bisa beda sepersekian piksel di laptop lain.
  const ukur = (px: number) => { pasang(px); return bagian.map((s) => Math.round(c.measureText(s).width * 2) / 2); };
  let px = t.ukuran;
  const hatiW = (p: number) => p * (t.huruf === "tulisan" ? 1.24 : 1.02);
  const total = (p: number) => ukur(p).reduce((a, b) => a + b, 0) + hatiW(p) * (bagian.length - 1) + (t.garis ? t.garis.tebal : 0);
  // Turun terus sampai muat, jadi 14 huruf + 14 huruf pun tidak pernah terpotong.
  for (let i = 0; i < 40 && (total(px) > t.w || px * tinggi > t.h); i++) px *= Math.min(0.97, Math.max(0.5, (t.w / total(px)) * 0.995));
  px = Math.floor(px * 2) / 2;
  const w = ukur(px);
  const semua = total(px);
  c.save();
  c.translate(t.x + t.w / 2, t.y + t.h / 2);
  if (t.putar) c.rotate((t.putar * Math.PI) / 180);
  let x = t.rata === "kiri" ? -t.w / 2 : t.rata === "kanan" ? t.w / 2 - semua : -semua / 2;
  if (t.garis) x += t.garis.tebal / 2;
  x = Math.round(x);
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.lineJoin = "round";
  const y = Math.round((px * tinggi) / 2 * 0.94);
  const jalur = new Path2D(JALUR_HATI);
  for (const garis of t.garis ? [true, false] : [false]) {
    let p = x;
    bagian.forEach((s, i) => {
      if (i) {
        c.save();
        c.translate(p + hatiW(px) / 2 + (t.huruf === "tulisan" ? px * 0.05 : 0), y - px * tinggi * 0.44);
        const k = (px * 0.62) / 40;
        c.scale(k, k);
        if (garis) { c.strokeStyle = t.garis!.warna; c.lineWidth = t.garis!.tebal / k; c.stroke(jalur); } else { c.fillStyle = t.warnaHati ?? t.warna; c.fill(jalur); }
        c.restore();
        p += hatiW(px);
      }
      if (garis) { c.strokeStyle = t.garis!.warna; c.lineWidth = t.garis!.tebal; c.strokeText(s, p, y); } else { c.fillStyle = t.warna; c.fillText(s, p, y); }
      p += w[i]!;
    });
  }
  c.restore();
  return { lebar: semua, ukuran: px };
}

const cache = new Map<string, Promise<HTMLCanvasElement>>();
/** Lapisan SVG frame yang sudah jadi piksel. Yang kecil disimpan, yang ukuran cetak dibuang setelah dipakai. */
export function lapisan(f: DataFrame, l: "bawah" | "atas", skala: number): Promise<HTMLCanvasElement> {
  const k = `${f.id}-${l}-${skala.toFixed(3)}`;
  let p = cache.get(k);
  if (!p) {
    p = raster(lapisFrame(f, l), skala);
    p.catch(() => cache.delete(k));
    if (skala < 1.2) { cache.set(k, p); if (cache.size > 60) cache.delete(cache.keys().next().value!); }
  }
  return p;
}

export type Sel = CanvasImageSource | null;
/** Susun frame lengkap: lapisan bawah, foto, lapisan atas, lalu teks. Dipakai preview, frame kecil, dan PNG akhir. */
export function susun(c: Ctx, f: DataFrame, skala: number, bawah: CanvasImageSource, atas: CanvasImageSource, sel: Sel[], teks: IsiTeks, kosong?: (c: Ctx, i: number, w: number, h: number) => void) {
  const { w, h } = UKURAN[f.bentuk];
  c.save();
  c.setTransform(skala, 0, 0, skala, 0, 0);
  c.clearRect(0, 0, w, h);
  c.drawImage(bawah, 0, 0, w, h);
  f.foto.forEach((k, i) => {
    c.save();
    c.translate(k.x + k.w / 2, k.y + k.h / 2);
    if (k.putar) c.rotate((k.putar * Math.PI) / 180);
    c.beginPath();
    if (k.jalur) { const m = new DOMMatrix().translate(-k.w / 2, -k.h / 2).scale(k.w, k.h); const p = new Path2D(); p.addPath(new Path2D(k.jalur), m); c.clip(p); } else { c.roundRect(-k.w / 2, -k.h / 2, k.w, k.h, k.sudut ?? 0); c.clip(); }
    const s = sel[i];
    c.imageSmoothingQuality = "high";
    if (s) c.drawImage(s, -k.w / 2, -k.h / 2, k.w, k.h);
    else if (kosong) { c.translate(-k.w / 2, -k.h / 2); kosong(c, i, k.w, k.h); }
    c.restore();
  });
  c.drawImage(atas, 0, 0, w, h);
  for (const t of f.teks) gambarTeks(c, t, isiTeks(t.isi, teks));
  if (teks.merek) gambarTeks(c, { ...f.merek, huruf: "judul", ukuran: f.merek.h * 0.95 }, APP_NAME);
  c.restore();
}

/** Lapisan untuk cetakan, sebagai gambar SVG utuh. Tanpa lewat kanvas GPU, karena itu membuat tepi huruf di atasnya beda tipis di tiap laptop. */
const lapisCetak = (f: DataFrame, l: "bawah" | "atas") => new Promise<HTMLImageElement>((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => gagal(new Error("Frame gagal dimuat")); i.src = dataUrl(lapisFrame(f, l), SKALA); });
/** PNG akhir di ukuran penuh. */
export async function cetakFrame(id: string, sel: Sel[], teks: IsiTeks): Promise<HTMLCanvasElement> {
  const f = cariFrame(id);
  const { w, h } = UKURAN[f.bentuk];
  await muatHuruf();
  const [bawah, atas] = await Promise.all([lapisCetak(f, "bawah"), lapisCetak(f, "atas")]);
  const k = document.createElement("canvas");
  k.width = w * SKALA;
  k.height = h * SKALA;
  // Dilukis di CPU, bukan GPU, supaya tepi hurufnya sama persis di dua laptop.
  susun(k.getContext("2d", { willReadFrequently: true })!, f, SKALA, bawah, atas, sel, teks);
  return k;
}

/** Buang semua isi PNG selain gambarnya: tidak ada waktu, lokasi, nama app, atau profil. */
export function pngBersih(isi: Uint8Array): Uint8Array<ArrayBuffer> {
  const simpan = new Set(["IHDR", "PLTE", "tRNS", "IDAT", "IEND", "sRGB"]);
  const d = new DataView(isi.buffer, isi.byteOffset, isi.byteLength);
  const potong: Uint8Array[] = [isi.subarray(0, 8)];
  for (let p = 8; p + 12 <= isi.length;) {
    const n = d.getUint32(p) + 12;
    if (simpan.has(String.fromCharCode(...isi.subarray(p + 4, p + 8)))) potong.push(isi.subarray(p, p + n));
    p += n;
  }
  const hasil = new Uint8Array(potong.reduce((n, x) => n + x.length, 0));
  let p = 0;
  for (const x of potong) { hasil.set(x, p); p += x.length; }
  return hasil;
}
export async function kePng(k: HTMLCanvasElement): Promise<Blob> {
  const b = await new Promise<Blob>((ok, gagal) => k.toBlob((x) => (x ? ok(x) : gagal(new Error("PNG gagal dibuat"))), "image/png"));
  return new Blob([pngBersih(new Uint8Array(await b.arrayBuffer()))], { type: "image/png" });
}
export const namaBerkas = (nama: readonly string[], d = new Date()) => {
  const n = nama.map((s) => s.trim().toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).filter(Boolean).join("-") || "kita";
  return `${APP_NAME.toLowerCase()}-${n}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.png`;
};
