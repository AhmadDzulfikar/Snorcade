import type { ModePuzzle } from "./aturan";
import type { Gaya } from "./potong";

/** Satu puzzle yang selesai. `id` sama di semua laptop, jadi tidak pernah tercatat dua kali. */
export interface Rekor { id: string; gambar: string; judul: string; jumlah: number; gaya: Gaya; kejutan: boolean; mode: ModePuzzle; putar: boolean; lama: number; pemain: string[]; tanggal: number; petunjuk: number }
export type Setara = Pick<Rekor, "gambar" | "jumlah" | "gaya" | "kejutan" | "mode" | "putar">;
/** Hanya yang benar-benar setara yang dibandingkan. */
export const setara = (a: Setara, b: Setara) => a.gambar === b.gambar && a.jumlah === b.jumlah && a.gaya === b.gaya && a.kejutan === b.kejutan && a.mode === b.mode && a.putar === b.putar;
export interface BarisRekor extends Rekor { peringkat: number; /** Selisih dengan percobaan sebelumnya, atau null untuk yang pertama. */ selisih: number | null }
const perWaktu = (a: Rekor, b: Rekor) => a.tanggal - b.tanggal;
/** Papan untuk satu puzzle, dari yang tercepat. */
export function papanRekor(semua: readonly Rekor[], s: Setara): BarisRekor[] {
  const urut = semua.filter((r) => setara(r, s)).sort(perWaktu);
  return urut.map((r, i) => ({ ...r, peringkat: 0, selisih: i ? r.lama - urut[i - 1]!.lama : null })).sort((a, b) => a.lama - b.lama || perWaktu(a, b)).map((r, i) => ({ ...r, peringkat: i + 1 }));
}
/** Semua gambar, tapi tetap hanya jumlah keping, gaya, mode, dan pilihan putar yang sama. */
export function papanSemuaGambar(semua: readonly Rekor[], s: Setara): BarisRekor[] {
  return semua.filter((r) => setara({ ...r, gambar: s.gambar }, s)).sort((a, b) => a.lama - b.lama).map((r, i) => ({ ...r, peringkat: i + 1, selisih: null }));
}
export const terbaik = (semua: readonly Rekor[], s: Setara) => papanRekor(semua, s)[0] ?? null;
/** Percobaan tepat sebelum yang ini. */
export const sebelumnya = (semua: readonly Rekor[], r: Rekor) => semua.filter((x) => setara(x, r) && x.id !== r.id && x.tanggal < r.tanggal).sort(perWaktu).at(-1) ?? null;
/** Satukan catatan dua laptop. */
export function gabungRekor(a: readonly Rekor[], b: readonly Rekor[], maks = 400): Rekor[] {
  const m = new Map(a.map((r) => [r.id, r]));
  for (const r of b) if (sah(r) && !m.has(r.id)) m.set(r.id, r);
  return [...m.values()].sort(perWaktu).slice(-maks);
}
/** Catatan dari laptop lain diperiksa dulu sebelum disimpan. */
export function sah(r: unknown): r is Rekor {
  const x = r as Rekor;
  const teks = (v: unknown, n: number) => typeof v === "string" && v.length > 0 && v.length <= n;
  return typeof r === "object" && r !== null && teks(x.id, 64) && teks(x.gambar, 80) && teks(x.judul, 80) && Number.isInteger(x.jumlah) && x.jumlah > 0 && x.jumlah <= 2600 && teks(x.gaya, 12) && typeof x.kejutan === "boolean" && (x.mode === "garis" || x.mode === "polos") && typeof x.putar === "boolean" && Number.isFinite(x.lama) && x.lama > 0 && Number.isFinite(x.tanggal) && Number.isInteger(x.petunjuk) && x.petunjuk >= 0 && Array.isArray(x.pemain) && x.pemain.length <= 5 && x.pemain.every((p) => teks(p, 40));
}
/** 6130000 menjadi "1j 42m", dan "12m 5d" untuk yang pendek. */
export function tulisLama(ms: number): string { const s = Math.max(0, Math.round(ms / 1000)); const [j, m, d] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]; return j ? `${j}j ${m}m` : m ? `${m}m ${d}d` : `${d}d`; }
/** "12 menit lebih cepat dari terakhir". */
export function tulisSelisih(ms: number): string { const s = Math.round(Math.abs(ms) / 1000); if (s < 1) return "Sama persis dengan terakhir"; const [j, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60]; const teks = j ? `${j} jam${m ? ` ${m} menit` : ""}` : s >= 60 ? `${m} menit` : `${s} detik`; return `${teks} lebih ${ms < 0 ? "cepat" : "lama"} dari terakhir`; }
export const jamPuzzle = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
