import { APP_NAME } from "../../../shared/config";
import { raster } from "../../art/raster";
import type { Gambar } from "../../art/svg";
import type { CahayaLatar } from "../adegan";
import { luma } from "../otak/potong";

export type Kategori = "snorcade" | "ilustrasi" | "nyata" | "polos" | "kita";
export const KATEGORI: Record<Kategori, string> = { snorcade: APP_NAME, ilustrasi: "Ilustrasi", nyata: "Nyata", polos: "Polos", kita: "Punya kita" };
/** Kanvas gambar latar: 1280 x 720, dicetak dua kali lebih besar. Lantainya di sekitar y = 600. */
export const LW = 1280;
export const LH = 720;
export interface DataLatar {
  id: string;
  nama: string;
  kategori: Kategori;
  urut: number;
  cahaya: CahayaLatar;
  /** Tiga lapis kedalaman. `depan` boleh sedikit menutupi badan. */
  belakang?: () => string;
  tengah?: () => string;
  depan?: () => string;
  /** Untuk latar foto. */ foto?: string;
  /** Warna dasar, untuk latar polos. */ warna?: string;
}
const modul = import.meta.glob<{ default: DataLatar | DataLatar[] }>("./latar/*.ts", { eager: true });
export const LATAR: DataLatar[] = Object.values(modul).flatMap((m) => m.default).sort((a, b) => a.urut - b.urut);
export const cariLatar = (id: string) => LATAR.find((l) => l.id === id) ?? LATAR[0]!;

const heks = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
const campur = (h: string, ke: number, k: number) => `#${heks(h).map((v) => Math.round((v + (ke - v) * k) * 255).toString(16).padStart(2, "0")).join("")}`;
/** Latar polos dengan lampu studio: terang di tengah, lebih gelap di tepi, dan lengkungan lantai yang halus. */
export function polos(warna: string): { isi: string; cahaya: CahayaLatar } {
  const [r, g, b] = heks(warna);
  const l = luma(r, g, b);
  return {
    isi: `<defs><radialGradient id="p" cx=".5" cy=".4" r=".78"><stop offset="0" stop-color="${campur(warna, 1, 0.26)}"/><stop offset=".55" stop-color="${warna}"/><stop offset="1" stop-color="${campur(warna, 0, 0.26)}"/></radialGradient>` +
      `<linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${campur(warna, 0, 0.3)}" stop-opacity="0"/><stop offset=".35" stop-color="${campur(warna, 0, 0.3)}" stop-opacity=".5"/><stop offset="1" stop-color="${campur(warna, 1, 0.12)}" stop-opacity=".55"/></linearGradient></defs>` +
      `<rect width="${LW}" height="${LH}" fill="url(#p)"/><rect y="520" width="${LW}" height="200" fill="url(#q)"/>`,
    cahaya: { arah: [-0.45, -0.9], warna: [0.55 + r * 0.45, 0.55 + g * 0.45, 0.55 + b * 0.45], terang: 0.55 + l * 0.4 },
  };
}
export interface LapisLatar { belakang: CanvasImageSource & TexImageSource; tengah: HTMLCanvasElement | null; depan: HTMLCanvasElement | null; aspek: number; cahaya: CahayaLatar }
const gbr = (isi: string): Gambar => ({ w: LW, h: LH, isi });
const muatFoto = (u: string) => new Promise<HTMLImageElement>((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => gagal(new Error("Latar gagal dimuat")); i.src = u; });

/** Siapkan gambar latar. `skala` 2 untuk ukuran penuh 2560 piksel. */
export async function muatLatar(id: string, o: { warna?: string; milik?: HTMLCanvasElement | null; skala?: number } = {}): Promise<LapisLatar> {
  const skala = o.skala ?? 2;
  if (id === "kita" && o.milik) return { belakang: o.milik, tengah: null, depan: null, aspek: o.milik.width / o.milik.height, cahaya: cahayaDari(o.milik) };
  if (id === "polos-bebas") { const p = polos(o.warna ?? "#8FD3B6"); return { belakang: await raster(gbr(p.isi), Math.min(1, skala)), tengah: null, depan: null, aspek: LW / LH, cahaya: p.cahaya }; }
  const d = cariLatar(id);
  if (d.foto) { const f = await muatFoto(d.foto); return { belakang: f, tengah: null, depan: null, aspek: f.naturalWidth / f.naturalHeight, cahaya: d.cahaya }; }
  if (d.warna) { const p = polos(d.warna); return { belakang: await raster(gbr(p.isi), Math.min(1, skala)), tengah: null, depan: null, aspek: LW / LH, cahaya: p.cahaya }; }
  const [a, b, c] = await Promise.all([raster(gbr(d.belakang!()), skala), d.tengah ? raster(gbr(d.tengah()), skala) : null, d.depan ? raster(gbr(d.depan()), skala) : null]);
  return { belakang: a, tengah: b, depan: c, aspek: LW / LH, cahaya: d.cahaya };
}
/** Tebak arah, warna, dan terang cahaya dari foto milik sendiri. */
export function cahayaDari(k: HTMLCanvasElement): CahayaLatar {
  const c = document.createElement("canvas");
  c.width = 32; c.height = 18;
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(k, 0, 0, 32, 18);
  const p = x.getImageData(0, 0, 32, 18).data;
  let sx = 0, sy = 0, n = 0, r = 0, g = 0, b = 0, t = 0;
  for (let j = 0; j < 18; j++) for (let i = 0; i < 32; i++) {
    const q = (j * 32 + i) * 4;
    const [R, G, B] = [p[q]! / 255, p[q + 1]! / 255, p[q + 2]! / 255];
    const l = luma(R, G, B);
    const w = l * l;
    sx += w * (i / 31 - 0.5); sy += w * (j / 17 - 0.5); n += w; t += l;
    r += R * w; g += G * w; b += B * w;
  }
  const m = Math.hypot(sx, sy) || 1;
  const maks = Math.max(r, g, b, 1e-6);
  // Foto yang terangnya rata dianggap diterangi dari atas.
  const kuat = Math.min(1, (m / (n || 1)) * 9);
  const [ax, ay] = [(sx / m) * kuat, (sy / m) * kuat - (1 - kuat)];
  const pj = Math.hypot(ax, ay) || 1;
  return { arah: [ax / pj, ay / pj], warna: [r / maks, g / maks, b / maks], terang: Math.min(1, 0.25 + (t / 576) * 0.95) };
}
