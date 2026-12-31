import { dariLama, type Look, lookSah, type Profile, rapikanNama } from "../shared/look";
import { idRahasiaBaru, POLA_KODE } from "../shared/room";

const K = { id: "kd.id", profil: "kd.profil", muted: "kd.muted", musik: "kd.musik", suara: "kd.suara", room: "kd.room" };

// Safari mode privat bisa melempar error saat menulis. Game tetap harus jalan.
const cadangan = new Map<string, string>();
function baca(k: string): string | null {
  try { return localStorage.getItem(k) ?? cadangan.get(k) ?? null; } catch { return cadangan.get(k) ?? null; }
}
function tulis(k: string, v: string) {
  cadangan.set(k, v);
  try { localStorage.setItem(k, v); } catch { /* pakai cadangan di memori */ }
}

export function idRahasia(): string {
  const ada = baca(K.id);
  if (ada && /^[0-9a-f]{32}$/.test(ada)) return ada;
  const baru = idRahasiaBaru();
  tulis(K.id, baru);
  return baru;
}

export function bacaProfil(): Profile | null {
  try {
    const p = JSON.parse(baca(K.profil) ?? "null") as Profile | null;
    const name = rapikanNama(String(p?.name ?? "")).trim();
    return p && name && lookSah(p.look) ? { name, look: p.look } : null;
  } catch { return null; }
}
/** Bahan untuk pertama kali memilih. Karakter versi lama menyumbang nama, kulit, dan warna baju. */
export function bahanProfil(): { name: string; bawaan: Partial<Look> } {
  try {
    const p = JSON.parse(baca(K.profil) ?? "null") as { name?: unknown; look?: unknown } | null;
    return { name: rapikanNama(String(p?.name ?? "")).trim(), bawaan: dariLama(p?.look) ?? {} };
  } catch { return { name: "", bawaan: {} }; }
}
export const simpanProfil = (p: Profile) => tulis(K.profil, JSON.stringify(p));
export interface PilihanSuara { bisu: boolean; /** 0 sampai 100. */ volume: { musik: number; mesin: number; efek: number; karakter: number; suasana: number }; /** iPhone: tetap bunyi walau mode silent. */ silent: boolean; /** Terjemahan kecil di bawah celetukan lawan. */ terjemah: boolean; /** Getaran pendek di HP Android. */ getar: boolean }
/** Satu simpanan untuk semua pilihan suara. Tombol musik dan suara yang lama ikut terbawa. */
export function bacaSuara(): PilihanSuara {
  let p: Partial<PilihanSuara> = {};
  try { p = JSON.parse(baca(K.suara) ?? "{}") as Partial<PilihanSuara>; } catch { /* pakai bawaan */ }
  const v = (n: keyof PilihanSuara["volume"], awal = 100) => { const x = Number(p.volume?.[n] ?? awal); return Number.isFinite(x) ? Math.min(100, Math.max(0, Math.round(x))) : 100; };
  return { bisu: p.bisu ?? baca(K.muted) === "1", silent: p.silent === true, terjemah: p.terjemah !== false, getar: p.getar !== false, volume: { musik: v("musik", baca(K.musik) === "0" ? 0 : 100), mesin: v("mesin"), efek: v("efek"), karakter: v("karakter"), suasana: v("suasana") } };
}
export const simpanSuara = (p: PilihanSuara) => tulis(K.suara, JSON.stringify(p));
/** Kode lama yang 10 huruf sudah tidak berlaku, jadi sekalian dihapus. */
export function roomTerakhir() {
  const r = baca(K.room);
  if (r === null || POLA_KODE.test(r)) return r;
  cadangan.delete(K.room);
  try { localStorage.removeItem(K.room); } catch { /* mode privat */ }
  return null;
}
export const simpanRoom = (r: string) => tulis(K.room, r);

/** Pilihan terakhir per mesin, misalnya tingkat bot dan warna kart. */
export function bacaPilihan(mesin: string): { opsi?: number; bawaan?: number } {
  try {
    const p = JSON.parse(baca(`kd.mesin2.${mesin}`) ?? "{}") as Record<string, unknown>;
    const n = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : undefined);
    return { opsi: n(p.opsi), bawaan: n(p.bawaan) };
  } catch { return {}; }
}
export const simpanPilihan = (mesin: string, p: { opsi: number; bawaan: number }) => tulis(`kd.mesin2.${mesin}`, JSON.stringify(p));
