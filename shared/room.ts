/** Kode room: 10 karakter, tanpa 0/O dan 1/I. 32 huruf = 50 bit acak. */
export const HURUF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const POLA_KODE = /^[A-HJ-NP-Z2-9]{10}$/;
export function kodeBaru(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => HURUF[b % 32]).join("");
}
export function idRahasiaBaru(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}
