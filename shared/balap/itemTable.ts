export type Item = "esteh" | "sambal" | "tudung" | "klepon" | "cilok" | "boba" | "kerupuk" | "awan" | "layangan";
export const INFO_ITEM: Record<Item, { nama: string; /** Menyerang kart lain secara langsung. */ serang: boolean }> = {
  esteh: { nama: "Es Teh Jumbo", serang: false },
  sambal: { nama: "Sambal Level 10", serang: false },
  tudung: { nama: "Tudung Saji", serang: false },
  klepon: { nama: "Klepon Gelinding", serang: true },
  cilok: { nama: "Cilok Ngejar", serang: true },
  boba: { nama: "Tumpahan Boba", serang: true },
  kerupuk: { nama: "Kerupuk Raksasa", serang: true },
  awan: { nama: "Awan Hujan", serang: true },
  layangan: { nama: "Tarik Layangan", serang: true },
};
/** Semua peluang isi kotak bekal. Kolomnya posisi 1 sampai 6. Angka lebih besar berarti lebih sering. */
export const ITEM_TABLE: Record<Item, readonly [number, number, number, number, number, number]> = {
  //          1   2   3   4   5   6
  esteh:    [ 3, 14, 20, 21, 17, 12],
  sambal:   [ 0,  7, 10, 13, 18, 24],
  tudung:   [ 9, 13, 12,  8,  6,  4],
  klepon:   [12, 20, 19, 14, 10,  8],
  cilok:    [ 0, 16, 18, 17, 15, 14],
  boba:     [26, 16, 10,  7,  4,  3],
  kerupuk:  [22, 13,  9,  6,  4,  3],
  awan:     [ 0, 13, 16, 16, 16, 15],
  layangan: [ 0,  4,  7, 10, 15, 18],
};
export function undiItem(posisi: number, acak: number): Item {
  const k = Math.min(5, Math.max(0, posisi - 1));
  const isi = Object.entries(ITEM_TABLE) as [Item, readonly number[]][];
  let sisa = acak * isi.reduce((n, [, b]) => n + b[k]!, 0);
  for (const [nama, b] of isi) { sisa -= b[k]!; if (sisa < 0) return nama; }
  return "esteh";
}
/** Lama dan kuatnya tiap efek, dalam detik dan meter. */
export const EFEK_ITEM = {
  mulaiBoleh: 5, kotakMuncul: 4, undian: 0.8, pusing: 1, kebal: 2.5,
  esteh: { kali: 1.25, lama: 1.5 }, sambal: { kali: 1.36, lama: 3 }, tudung: 6,
  klepon: { laju: 40, pantul: 3, umur: 7 }, cilok: { laju: 41, samping: 3.6, umur: 11 },
  boba: { umur: 24, jari: 1.9, licin: 1.5 }, kerupuk: { umur: 16, lebar: 2.4, lambat: 0.5, lama: 0.9 },
  awan: 4, awanLambat: 0.7, layangan: { lama: 3.2, kali: 1.38, jauh: 95 },
} as const;
