/** Tampilan karakter. Semua berupa index, jadi gampang divalidasi dan kecil di jaringan. */
export interface Look {
  kulit: number;
  penutup: "rambut" | "hijab";
  rambut: number;
  hijab: number;
  warnaRambut: number;
  warnaHijab: number;
  mata: number;
  mulut: number;
  baju: number;
  bawahan: number;
  sepatu: number;
  kacamata: boolean;
  topi: boolean;
  tas: boolean;
  bando: boolean;
}
export const JUMLAH = {
  kulit: 6, rambut: 8, hijab: 4, warnaRambut: 8, warnaHijab: 8, mata: 5, mulut: 4, baju: 8, bawahan: 6, sepatu: 4,
} as const;
export const AKSESORI = ["kacamata", "topi", "tas", "bando"] as const;

export interface Profile { name: string; look: Look }
export const NAMA_MAKS = 12;

/** Rapikan nama: buang karakter kontrol, rapatkan spasi, maksimal 12 karakter. */
export function rapikanNama(s: string): string {
  const bersih = s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trimStart();
  return [...bersih].slice(0, NAMA_MAKS).join("");
}

export function lookAcak(rnd: () => number = Math.random): Look {
  const n = (k: keyof typeof JUMLAH) => Math.floor(rnd() * JUMLAH[k]);
  return {
    kulit: n("kulit"), penutup: rnd() < 0.3 ? "hijab" : "rambut", rambut: n("rambut"), hijab: n("hijab"),
    warnaRambut: n("warnaRambut"), warnaHijab: n("warnaHijab"), mata: n("mata"), mulut: n("mulut"),
    baju: n("baju"), bawahan: n("bawahan"), sepatu: n("sepatu"),
    kacamata: rnd() < 0.2, topi: false, tas: rnd() < 0.3, bando: rnd() < 0.2,
  };
}
