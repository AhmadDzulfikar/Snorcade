/** Kode room: 6 karakter dari 31 huruf dan angka, tanpa 0, O, 1, I, dan L yang gampang tertukar. */
export const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const PANJANG_KODE = 6;
export const POLA_KODE = /^[A-HJKMNP-Z2-9]{6}$/;
/** Undian yang adil: byte di atas kelipatan 31 terbesar diulang, supaya tidak ada huruf yang lebih sering keluar. */
export function kodeBaru(acak: () => number = () => crypto.getRandomValues(new Uint8Array(1))[0]!): string {
  let k = "";
  while (k.length < PANJANG_KODE) { const b = acak(); if (b < 248) k += HURUF[b % 31]; }
  return k;
}
/** "KM5Y7T" ditulis "KM5 Y7T". */
export const tampilKode = (k: string) => `${k.slice(0, 3)} ${k.slice(3)}`;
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
/** Jawaban pengecekan kode. "sering" berarti terlalu banyak mencoba, "kuota" berarti jatah gratis hari ini habis. */
export type JawabanKode = "ada" | "penuh" | "tidak ada" | "sering" | "kuota";
