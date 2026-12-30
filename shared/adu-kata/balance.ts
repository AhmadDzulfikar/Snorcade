/** Semua angka Adu Kata ada di sini. */
export const DARAH = 100;
/** Kerusakan dasar menurut panjang kata. Panjang 0 sampai 2 hanya terjadi kalau sebagian hurufnya lumpur. */
export const DASAR = [0, 1, 2, 4, 7, 11, 16, 22, 30, 39, 50] as const;
export const LANGKA: Record<string, number> = { b: 1, c: 1, f: 1, h: 1, m: 1, p: 1, v: 2, w: 2, y: 2, k: 2, j: 4, x: 4, z: 4, qu: 4 };
export const WAKTU = { /** Detik menyusun kata. */ susun: 40, /** Dikurangi huruf Es. */ dingin: 10, /** Detik terakhir berdetak. */ detak: 10, /** Jeda paling lama menunggu yang terputus. */ putus: 30 };
export const EFEK = {
  madu: 6, bakar: 3, lamaBakar: 2, /** Bagian kerusakan yang tetap kena saat berlindung. */ tempurung: 0.5, emas: 1.5,
  /** Melawan bot atau tanpa waktu, dingin mengurangi serangan berikutnya sebanyak ini. */ dinginBot: 0.2,
  lumpurMaks: 3, /** Kata sepanjang ini melempar lumpur. */ lumpurDari: 7, kataHidup: 0.1, tantangan: 1.5, samaHuruf: 0.25,
  /** Memakai kata yang pernah dipakai bot melawan kita. */ curian: 0.2,
};
export const JIMAT = { teh: 110, pulpen: 3, tipex: 2 };
export const KOCOK_GRATIS = 1;
/** Petualangan boleh sampai 13 ronde, jadi darah lawannya beda-beda. Di mode Lawan bot semuanya 100. */
export const DARAH_LAWAN = { bebi: 60, tapi: 75, cici: 85, joni: 95, oyen: 105, uhu: 130 } as const;
/** Tingkat kepintaran tiap lawan di Petualangan. */
export const TINGKAT_LAWAN = { bebi: 0, tapi: 1, cici: 1, joni: 1, oyen: 1, uhu: 1 } as const;
/** Berdua lawan bos: darah tim, darah bosnya, dan pengali serangannya karena dia melawan dua orang. */
export const BERDUA = { tim: 150, bos: 260, serang: 1.5 };

/**
 * Kepintaran bot. `kosakata`: berapa kata umum yang dia tahu. `panjang`: seberapa sering memilih kata sepanjang 3, 4, 5, ... huruf.
 * `buntu` dan `mujur`: seberapa sering dia cuma menemukan kata pendek, atau menemukan kata satu huruf lebih panjang dari biasanya.
 */
export interface Tingkat { nama: string; kosakata: number; panjang: readonly number[]; /** Detik berpikir. */ pikir: readonly [number, number]; buntu: number; mujur: number }
export const TINGKAT: readonly [Tingkat, Tingkat, Tingkat] = [
  { nama: "Santai", kosakata: 1_500, panjang: [3, 5, 1], pikir: [14, 27], buntu: 0.06, mujur: 0.5 },
  { nama: "Seru", kosakata: 6_000, panjang: [0, 4, 5, 2.4], pikir: [11, 24], buntu: 0.16, mujur: 0.02 },
  { nama: "Jago", kosakata: 20_000, panjang: [0, 0, 5, 4, 1, 0.3], pikir: [8, 19], buntu: 0.31, mujur: 0 },
];
/**
 * Bot "Naik Kelas". `rusak`: kerusakan yang dicari. `jatah`: sasaran undian level B1, B2, C1, C2 dalam persen.
 * Rentang di spek (4-13, 8-20, 13-34) membuat bot jauh lebih kuat: di simulasi, peluang kita menang di Santai turun dari 87% ke 25%. Yang ini diukur supaya sama sulitnya dengan bot biasa.
 * `habisi`: seberapa sering dia mengambil kata yang mengakhiri pertarungan. Kalau bot jadi terlalu kuat atau lemah, geser `rusak`, bukan `jatah`.
 */
export const NAIK_KELAS = {
  tingkat: [
    { rusak: [4, 10], jatah: [15, 40, 28, 17], habisi: 0.2, mujur: 0.16 },
    { rusak: [4, 11], jatah: [5, 30, 38, 27], habisi: 0.5, mujur: 0 },
    { rusak: [5, 12], jatah: [0, 20, 42, 38], habisi: 0.8, mujur: 0 },
  ],
  /** Tapi yang baru bangun mencari kata yang sedikit lebih kuat, seperti sebelumnya. */ bangun: 1.35,
} as const satisfies { tingkat: readonly [TingkatNaik, TingkatNaik, TingkatNaik]; bangun: number };
interface TingkatNaik { rusak: readonly [number, number]; jatah: readonly [number, number, number, number]; habisi: number; /** Peluang menemukan kata sedikit lebih kuat dari biasanya. */ mujur: number }
/** Bobot kemunculan huruf. */
export const BOBOT: Record<string, number> = { e: 12, a: 9, i: 8, o: 8, u: 4, t: 7, s: 6, r: 7, n: 6, l: 5, d: 4, g: 3, h: 3, c: 3, m: 3, p: 3, b: 2, f: 2, y: 2, w: 2, k: 2, v: 1.2, x: 0.5, z: 0.5, j: 0.5, qu: 0.6 };
