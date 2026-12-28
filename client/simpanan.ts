import { dariLama, type Look, lookSah, type Profile, rapikanNama } from "../shared/look";
import { idRahasiaBaru, POLA_KODE } from "../shared/room";

const K = { id: "kd.id", profil: "kd.profil", muted: "kd.muted", musik: "kd.musik", room: "kd.room" };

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
export const bacaMuted = () => baca(K.muted) === "1";
export const simpanMuted = (v: boolean) => tulis(K.muted, v ? "1" : "0");
export const bacaMusik = () => baca(K.musik) !== "0";
export const simpanMusik = (v: boolean) => tulis(K.musik, v ? "1" : "0");
export const roomTerakhir = () => { const r = baca(K.room) ?? ""; return POLA_KODE.test(r) ? r : null; };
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
