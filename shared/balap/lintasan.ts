/** Data lintasan. Lintasan baru cukup menambah satu objek seperti ini. */
export interface DataLintasan {
  id: string;
  nama: string;
  /** Setengah lebar aspal. */
  setengah: number;
  /** Jarak pembatas dari tengah lintasan. */
  tembok: number;
  lap: number;
  cekpoin: number;
  /** Titik spline tertutup, urut searah balapan. Garis start ada di titik pertama. */
  titik: readonly (readonly [number, number])[];
  /** Area boost: posisi di sepanjang lintasan (0 sampai 1), geser dari tengah, dan panjang dalam meter. */
  boost: readonly { di: number; geser: number; panjang: number }[];
  /** Lap di bawah ini tidak mungkin, dipakai server untuk menolak waktu palsu. */
  lapMin: number;
}

export const ARENA: DataLintasan = {
  id: "arena",
  nama: "Tempurung Mini",
  setengah: 4.5,
  tembok: 8,
  lap: 3,
  cekpoin: 14,
  titik: [
    // Lurus panjang di garis start
    [30, 0], [44, 0], [58, 0],
    // Tikungan lebar
    [76, 5], [91, 18], [95, 36], [86, 53], [68, 60],
    // Belokan S
    [50, 55], [35, 42], [18, 33], [0, 38], [-13, 53], [-31, 62],
    [-54, 62],
    // Tikungan U
    [-72, 60], [-82, 50], [-79, 38], [-67, 33],
    // Lurus pendek
    [-52, 33],
    // Dua tikungan cepat
    [-39, 29], [-30, 18], [-20, 5], [-4, 0],
    // Grid start ada di bagian lurus ini
    [14, 0],
  ],
  boost: [{ di: 0.06, geser: 0, panjang: 7 }, { di: 0.535, geser: 1.6, panjang: 7 }, { di: 0.742, geser: 0, panjang: 7 }],
  lapMin: 17_000,
};
/** Urutan peta di waiting room. Nomor pilihannya: peta + 2 x tingkat bot. */
export const PETA = [{ nama: "Pulau Tempurung", ket: "Segera" }, { nama: "Tempurung Mini", ket: "Main cepat" }] as const;
export const bacaOpsi = (n: number) => ({ peta: n % 2, tingkat: (Math.floor(n / 2) % 3) as 0 | 1 | 2 });
export const NAMA_TINGKAT = ["Santai", "Seru", "Ngebut"] as const;
/** Delapan warna kart. Nomor dan benderanya ikut warna ini. */
export const WARNA_KART = ["#C93A24", "#F6B73C", "#5FB597", "#F7A6B8", "#35607A", "#8C6BA8", "#F08A3C", "#FFFDF6"] as const;
