import { type DaftarTetangga, type Kelompok, type Meja, selesai, type Tempat } from "./aturan";
import type { MejaPemain } from "./pemain";

/** Satu langkah yang pasti benar: kelompok mana, dan ke mana. Dipakai bot, tes, dan halaman bantu. */
export function langkahBenar(m: Meja, tetangga: DaftarTetangga, acak: () => number = Math.random): { id: number; ke: Tempat } | null {
  const bebas = [...m.kelompok.values()].filter((g) => !g.kunci && g.pegang === null);
  if (m.mode === "garis") { const g = bebas[Math.floor(acak() * bebas.length)]; return g ? { id: g.id, ke: { k: 0, x: 0, y: 0 } } : null; }
  if (bebas.length < 2) return null;
  // Kelompok kecil mendatangi yang besar, seperti orang sungguhan.
  const pusat: Kelompok = bebas.reduce((a, b) => (b.isi.length > a.isi.length ? b : a));
  const dekat = (g: Kelompok): Kelompok | null => { for (const i of g.isi) for (const { keping } of tetangga[i]!) { const q = m.kelompok.get(m.di[keping]!)!; if (q !== g && q.pegang === null && q.nampan < 0) return q; } return null; };
  const mulai = Math.floor(acak() * bebas.length);
  let cadangan: { id: number; ke: Tempat } | null = null;
  for (let n = 0; n < bebas.length; n++) {
    const g = bebas[(mulai + n) % bebas.length]!;
    if (g === pusat) continue;
    if (g.isi.some((i) => tetangga[i]!.some((t) => m.di[t.keping] === pusat.id))) return { id: g.id, ke: { k: pusat.k, x: pusat.x, y: pusat.y } };
    const q: Kelompok | null = cadangan ? null : dekat(g);
    if (q) cadangan = { id: g.id, ke: { k: q.k, x: q.x, y: q.y } };
  }
  return cadangan;
}
/** Jalankan satu langkah benar sebagai pemain ini. */
export function susunSatu(p: MejaPemain, acak: () => number = Math.random): boolean {
  const m = p.meja;
  const l = m && !selesai(m) ? langkahBenar(m, p.tetangga, acak) : null;
  if (!m || !l || !p.ambil([l.id]).length) return false;
  for (let i = 0; i < 4 && m.kelompok.get(l.id)!.k !== l.ke.k; i++) p.putar(l.id, m.w / 2, m.h / 2);
  p.geser(l.id, l.ke);
  return p.taruh([l.id], 0) !== null;
}
/** Yang masih harus dipasang. */
export const sisaKeping = (m: Meja) => (m.mode === "garis" ? [...m.kelompok.values()].filter((g) => !g.kunci).length : m.kelompok.size - 1);
