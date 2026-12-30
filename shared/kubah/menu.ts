/** Menu makan malam. Gambarnya ada di client/kubah/seni/makanan.ts dengan urutan yang sama. */
export const MAKANAN = ["Nasi goreng", "Sate ayam", "Bakso", "Indomie telur", "Steak", "Sushi", "Pasta", "Pizza", "Martabak", "Es krim", "Soto ayam", "Gado-gado"] as const;
export const MINUMAN = ["Es teh manis", "Es jeruk", "Cokelat panas", "Soda biru", "Jus alpukat"] as const;
export const SUAPAN = 6;

export interface Lagu { id: string; judul: string; pencipta: string; /** Ketukan per menit. */ tempo: number }
export const LAGU: readonly Lagu[] = [
  { id: "satie", judul: "Je te veux", pencipta: "Erik Satie, 1903", tempo: 150 },
  { id: "debussy", judul: "Clair de lune", pencipta: "Claude Debussy, 1905", tempo: 66 },
  { id: "elgar", judul: "Salut d'amour", pencipta: "Edward Elgar, 1888", tempo: 76 },
  { id: "pachelbel", judul: "Canon in D", pencipta: "Johann Pachelbel, sekitar 1680", tempo: 58 },
];
export const TUMPUKAN = ["Ringan", "Kenangan", "Dalam"] as const;
/** Panjang tiap tumpukan kartu. Isinya di client/kubah/kartu.ts, dan tesnya memastikan jumlahnya cocok. */
export const ISI_TUMPUKAN = 30;
export const PESAN_MAKS = 300;
export const HARAPAN_MAKS = 60;
