/** Jurus: satu kali per balapan. Empat untuk pemain, lima untuk bot. Angkanya ada di sini semua. */
export const JURUS_PEMAIN = ["telolet", "bajaj", "bekal", "karpet"] as const;
export const JURUS_BOT = { oyen: "zoomies", bebi: "bebek", joni: "seruduk", tapi: "tidur", cici: "tempel" } as const;
export type Jurus = (typeof JURUS_PEMAIN)[number] | (typeof JURUS_BOT)[keyof typeof JURUS_BOT];
export const INFO_JURUS: Record<Jurus, { nama: string; ket: string }> = {
  telolet: { nama: "Klakson Telolet", ket: "Kart di sekitar terdorong menyingkir" },
  bajaj: { nama: "Mode Bajaj", ket: "Belok sangat tajam tanpa melambat, 4 detik" },
  bekal: { nama: "Bekal Ibu", ket: "Dua slot langsung terisi item yang bagus" },
  karpet: { nama: "Karpet Terbang", ket: "Melayang 3 detik, kebal jebakan dan jalan lambat" },
  zoomies: { nama: "Zoomies", ket: "Ngebut zig-zag tanpa kendali" },
  bebek: { nama: "Barisan Anak Bebek", ket: "Menangkis satu serangan" },
  seruduk: { nama: "Seruduk", ket: "Melesat dan mendorong yang di depan" },
  tidur: { nama: "Tidur Sebentar", ket: "Merem, lalu boost panjang" },
  tempel: { nama: "Tempel Tembok", ket: "Tikungan tidak melambatkannya" },
};
export const EFEK_JURUS = {
  /** Belum boleh sebelum detik ini. */ mulaiBoleh: 5,
  telolet: { jauh: 13, dorong: 9, lama: 0.9 }, bajaj: 4, karpet: 3, zoomies: 2.6, bebek: 8, seruduk: { lama: 1.5, dorong: 8 }, tidur: { merem: 1.1, boost: 3.2, kali: 1.24 }, tempel: 4.5,
} as const;
