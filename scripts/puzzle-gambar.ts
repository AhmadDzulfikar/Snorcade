/**
 * Menyusun gambar bawaan puzzle: 12 dari Wikimedia Commons (domain publik atau CC0) dan 4 ilustrasi buatan sendiri.
 *   npx tsx scripts/puzzle-gambar.ts [id ...]
 * Unduhannya disimpan di kata-source/puzzle (tidak masuk git). Hasilnya di public/puzzle/v1. Sumbernya di CREDITS.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { GAMBAR } from "../client/puzzle/gambar";
import { ILUSTRASI } from "./ilustrasi";

const SIMPAN = "kata-source/puzzle";
const HASIL = "public/puzzle/v1";
const SISI = 3000;
const BATAS = 2.5e6;
mkdirSync(SIMPAN, { recursive: true });
mkdirSync(`${HASIL}/kecil`, { recursive: true });
/** Nama file di Commons, dan potongan yang dipakai kalau tidak seluruhnya. */
const COMMONS: Record<string, { nama: string; potong?: (w: number, h: number) => { left: number; top: number; width: number; height: number } }> = {
  "starry-night": { nama: "Van Gogh - Starry Night - Google Art Project.jpg" },
  "cafe-terrace": { nama: "Vincent Willem van Gogh - Cafe Terrace at Night (Yorck).jpg" },
  "almond-blossom": { nama: "Vincent van Gogh - Almond blossom - Google Art Project.jpg" },
  "great-wave": { nama: "Tsunami by hokusai 19th century.jpg" },
  "the-kiss": { nama: "The Kiss - Gustav Klimt - Google Cultural Institute.jpg" },
  "childrens-games": { nama: "Pieter Bruegel the Elder - Children’s Games - Google Art Project.jpg" },
  "peta-dunia": { nama: "Nova totius Terrarum Orbis geographica ac hydrographica tabula (Hendrik Hondius) balanced.jpg" },
  haeckel: { nama: "Haeckel Actiniae.jpg" },
  kastil: { nama: "Castle unsplash.jpg" },
  "kota-laut": { nama: "Ciprian Boiciuc 2017-01-20 (Unsplash).jpg" },
  bromo: { nama: "Mt. Bromo Peak Point, Probolinggo, Indonesia (Unsplash).jpg", potong: (w, h) => { const l = Math.round(h * 1.6); return { left: Math.round((w - l) * 0.5), top: 0, width: l, height: h }; } },
  "pasar-lampu": { nama: "Lanterns at a bazaar (Unsplash).jpg" },
};
const ambil = (u: string) => fetch(u, { headers: { "User-Agent": "image-downloader/1.0" }, signal: AbortSignal.timeout(120_000) });
async function sabar(u: string): Promise<Response> { for (let i = 0; ; i++) { const r = await ambil(u); if (r.ok) return r; if (i > 6 || r.status !== 429) throw new Error(`${r.status} ${u}`); await new Promise((ok) => setTimeout(ok, 1000 * Math.min(60, Number(r.headers.get("retry-after")) || 12))); } }
async function unduh(id: string, nama: string): Promise<Buffer> {
  const p = `${SIMPAN}/${id}.jpg`;
  if (!existsSync(p)) {
    const q = (await (await sabar(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size&iiurlwidth=3840&titles=${encodeURIComponent(`File:${nama}`)}`)).json()) as { query: { pages: Record<string, { imageinfo?: { url: string; thumburl: string; width: number }[] }> } };
    const i = Object.values(q.query.pages)[0]?.imageinfo?.[0];
    if (!i) throw new Error(`${nama} tidak ada di Commons`);
    writeFileSync(p, Buffer.from(await (await sabar(i.width > 3840 ? i.thumburl : i.url)).arrayBuffer()));
  }
  return readFileSync(p);
}
const pilih = process.argv.slice(2);
for (const g of GAMBAR) {
  if (pilih.length && !pilih.includes(g.id)) continue;
  try {
    const c = COMMONS[g.id];
    let s: ReturnType<typeof sharp>;
    if (c) {
      s = sharp(await unduh(g.id, c.nama), { limitInputPixels: false });
      if (c.potong) { const m = await s.metadata(); s = s.extract(c.potong(m.width, m.height)); }
    } else s = sharp(Buffer.from(ILUSTRASI[g.id]!()), { limitInputPixels: false, density: 96 });
    const besar = await s.rotate().resize(SISI, SISI, { fit: "inside", withoutEnlargement: c !== undefined }).toColourspace("srgb").png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
    // Kualitas setinggi mungkin selama filenya di bawah 2,5 MB.
    let mutu = 88;
    let hasil = await sharp(besar.data).webp({ quality: mutu }).toBuffer();
    while (hasil.length > BATAS && mutu > 40) hasil = await sharp(besar.data).webp({ quality: (mutu -= 6) }).toBuffer();
    writeFileSync(`${HASIL}/${g.id}.webp`, hasil);
    await sharp(besar.data).resize(420, 420, { fit: "inside" }).webp({ quality: 80 }).toFile(`${HASIL}/kecil/${g.id}.webp`);
    const rasio = besar.info.width / besar.info.height;
    console.log(`${g.id}: ${besar.info.width}x${besar.info.height}, ${(hasil.length / 1e6).toFixed(2)} MB, mutu ${mutu}${Math.abs(rasio - g.rasio) > 0.002 ? `, RASIO DI DAFTAR SALAH: ${rasio.toFixed(4)}` : ""}`);
  } catch (e) { console.log(`GAGAL ${g.id}: ${(e as Error).message}`); }
}
