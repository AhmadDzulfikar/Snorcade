/** Kode room: 10 karakter, tanpa 0/O dan 1/I. 32 huruf = 50 bit acak. */
export const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const POLA_KODE = /^[A-HJ-NP-Z2-9]{10}$/;
export function kodeBaru(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => HURUF[b % 32]).join("");
}
export function idRahasiaBaru(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Kode atau link yang ditempel orang. Spasi, tanda hubung, dan huruf besar kecil tidak berpengaruh. */
export function bacaKode(teks: string): { room: string; foto: boolean } | null {
  const link = /[?&]room=([^&#\s]+)/i.exec(teks);
  let kode = link ? link[1]! : teks;
  try { kode = decodeURIComponent(kode); } catch { /* bukan link yang utuh, pakai apa adanya */ }
  kode = kode.replace(/[\s\u00a0-]+/g, "").toUpperCase();
  return POLA_KODE.test(kode) ? { room: kode, foto: link !== null && /[?&]ke=foto\b/i.test(teks) } : null;
}
