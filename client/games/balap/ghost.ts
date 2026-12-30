import { periksaRekaman, type Rekaman } from "../../../shared/balap/bayangan";

/**
 * Rekaman di browser ini. Dua-duanya terpisah supaya tidak pernah tertukar:
 * - Ghost: pembalap tercepat dari balapan terakhir di tiap peta.
 * - Rekor lap: lap terbaik kita sendiri di Kejar Waktu.
 */
const GHOST = (peta: number) => `kd.ghost.${peta}`;
const LAP = (peta: number) => `kd.kejar.${peta}`;
const MATI = "kd.ghost.mati";
const ambil = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const taruh = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* mode privat atau penuh: rekamannya tidak tersimpan */ } };
/** Yang rusak atau dari versi trek lama dibuang diam-diam. */
function baca(kunci: string, peta: number, lapSaja: boolean): Rekaman | null {
  const s = ambil(kunci);
  if (s === null) return null;
  let r: Rekaman | null = null;
  try { r = periksaRekaman(JSON.parse(s), { lapSaja }); } catch { /* bukan JSON */ }
  if (r && r.peta === peta) return r;
  taruh(kunci, null);
  return null;
}
export const bacaGhost = (peta: number) => baca(GHOST(peta), peta, false);
export const simpanGhost = (r: Rekaman) => taruh(GHOST(r.peta), JSON.stringify(r));
export const bacaRekorLap = (peta: number) => baca(LAP(peta), peta, true);
export const simpanRekorLap = (r: Rekaman) => taruh(LAP(r.peta), JSON.stringify(r));
/** Pilihan pemain ini saja. Awalnya nyala. */
export const ghostNyala = () => ambil(MATI) !== "1";
export const aturGhost = (v: boolean) => taruh(MATI, v ? null : "1");
export const namaGhost = (r: Rekaman) => `Ghost_${r.nama}`;
