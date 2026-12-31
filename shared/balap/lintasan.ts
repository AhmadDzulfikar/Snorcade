import { TUNING, TUNING_PULAU, type Tuning } from "./tuning";

/** Permukaan jalan. Angkanya adalah sisa kecepatan maksimal. */
export const MEDAN = {
  aspal: { laju: 1, drift: 1 }, pasir: { laju: 1, drift: 1.25 }, tanah: { laju: 1, drift: 1.1 }, kayu: { laju: 1, drift: 1 }, batu: { laju: 1, drift: 1 },
  gembur: { laju: 0.7, drift: 1.2 }, lumpur: { laju: 0.6, drift: 1.4 }, air: { laju: 0.75, drift: 1.2 }, rumput: { laju: 0.45, drift: 1 },
} as const;
export type Medan = keyof typeof MEDAN;

export interface Bagian {
  id: string;
  nama: string;
  medan: Medan;
  /** Permukaan bahu jalan, di antara aspal dan pembatas. */ bahu: Medan;
  /** Lebar bahu. */ lebarBahu: number;
  /** Tanpa pagar, keluar dari bahu berarti jatuh ke air. */ pagar: boolean;
}
/** x, z, tinggi, setengah lebar, dan bagian mana yang mulai di titik ini. */
export type Titik = readonly [x: number, z: number, y?: number, setengah?: number, bagian?: string];
/** Loncatan: kart terlontar saat melewati bibir ramp. Lama terbangnya ditentukan `vy`, bukan kecepatan kart. */
export interface Lompat { /** Meter dari awal ruas. */ di: number; celah: number; vy: number; /** Tinggi ramp di bibirnya. */ naik: number; jamur?: boolean }
export interface AreaBoost { di: number; geser: number; panjang: number; lebar?: number; /** Kecepatan minimal setelah diinjak. Dipakai sebelum loncatan wajib. */ dorong?: number }
export interface DataCabang {
  id: string;
  nama: string;
  /** "pintas" lebih cepat tapi berisiko, "setara" hampir sama cepat. */ jenis: "pintas" | "setara";
  titik: readonly Titik[];
  bagian: string;
  lompat?: readonly Lompat[];
  boost?: readonly AreaBoost[];
}
/** Yang berubah tiap lap: cabang yang terendam mulai lap 2, dan ramp raksasa yang terangkat mulai lap 3. */
export interface DataBabak { rendam: string; sirip: { /** Meter pangkal dan bibir ramp. */ dari: number; bibir: number; tinggi: number; vy: number } }
/** Data lintasan. Lintasan baru cukup menambah satu objek seperti ini. */
export interface DataLintasan {
  id: "mini" | "pulau";
  nama: string;
  /** Panjang satu lap dalam meter. Dicatat supaya server tidak perlu menghitung bentuknya, dan dicek oleh tes. */
  panjang: number;
  setengah: number;
  tembok: number;
  lap: number;
  cekpoin: number;
  tuning: Tuning;
  /** Titik spline tertutup, urut searah balapan. Garis start ada di titik pertama. */
  titik: readonly Titik[];
  bagian: Record<string, Bagian>;
  cabang: readonly DataCabang[];
  lompat: readonly Lompat[];
  boost: readonly AreaBoost[];
  /** Baris kotak bekal, dalam meter dari start. Kosong berarti tanpa item. */
  kotak: readonly { ruas: string; di: number; geser: readonly number[] }[];
  /** Rintangan yang mengikuti waktu balapan, semuanya di ruas utama. */
  unsur: {
    geiser: readonly { di: number; geser: number }[];
    kelapa: readonly { di: number; geser: number }[];
    ayam: readonly { di: number; tiap: number }[];
    ombak: { dari: number; sampai: number; tiap: number; jauh: number } | null;
  };
  babak: DataBabak | null;
  /** Permukaan air. Di bawah ini kart diangkat burung camar. */
  air: number;
  /** Lap di bawah ini tidak mungkin, dipakai server untuk menolak waktu palsu. */
  lapMin: number;
}

const ASPAL: Bagian = { id: "arena", nama: "Arena", medan: "aspal", bahu: "rumput", lebarBahu: 3.5, pagar: true };
export const MINI: DataLintasan = {
  id: "mini",
  nama: "Tempurung Mini",
  panjang: 434.6,
  setengah: 4.5,
  tembok: 8,
  lap: 3,
  cekpoin: 14,
  tuning: TUNING,
  titik: [
    // Lurus panjang di garis start
    [30, 0, 0, 4.5, "arena"], [44, 0], [58, 0],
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
  bagian: { arena: ASPAL },
  cabang: [],
  lompat: [],
  boost: [{ di: 26, geser: 0, panjang: 7 }, { di: 229, geser: 1.6, panjang: 7 }, { di: 317.5, geser: 0, panjang: 7 }],
  kotak: [],
  unsur: { geiser: [], kelapa: [], ayam: [], ombak: null },
  babak: null,
  air: -100,
  lapMin: 17_000,
};

export const PULAU: DataLintasan = {
  id: "pulau",
  nama: "Pulau Tempurung",
  panjang: 1199.9,
  setengah: 6,
  tembok: 9,
  lap: 3,
  cekpoin: 20,
  tuning: TUNING_PULAU,
  titik: [
    // 1. Pantai: lurus panjang, garis start di titik pertama
    [-20, 0, 2, 7.5, "pantai"], [12, 0, 2, 7.5], [44, 0, 2, 7], [76, 0, 2, 6.5], [106, 2, 2.2, 6],
    // 2. Dermaga: melingkar di atas air, lalu loncat ke dermaga berikutnya
    [130, 9, 2.6, 6, "dermaga"], [148, 25, 2.8], [157, 48, 2.8], [160, 74, 2.8], [161, 100, 2.8], [160, 126, 2.8], [150, 149, 3],
    // 3. Hutan: belokan S menanjak
    [130, 163, 4, 6, "hutan"], [108, 162, 6], [92, 147, 7.5], [76, 130, 9], [55, 127, 10.5], [39, 141, 12], [28, 162, 13.5], [10, 178, 15], [-14, 183, 16.5],
    // 4. Goa kristal: turunan cepat
    [-40, 176, 16, 6, "goa"], [-64, 163, 13.5], [-90, 160, 11], [-114, 167, 9.5],
    // 5. Tebing: loncatan besar
    [-138, 172, 9.5, 6.5, "tebing"], [-166, 173, 9.5, 7], [-194, 173, 6, 8], [-222, 172, 5.4, 7.5],
    // 6. Kampung: jalan berkelok
    [-248, 164, 5, 6, "kampung"], [-262, 143, 5], [-255, 119, 4.8], [-232, 109, 4.6], [-211, 99, 4.4], [-203, 78, 4.2], [-216, 59, 4], [-236, 46, 3.8], [-244, 25, 3.4],
    // 7. Sirip: tikungan U, lalu lurus kembali ke pantai
    [-238, 2, 3, 6.5, "sirip"], [-222, -14, 2.6], [-200, -19, 2.4], [-176, -16, 2.2], [-150, -9, 2, 7], [-120, -2, 2, 7.5], [-86, 0, 2, 7.5], [-52, 0, 2, 7.5],
  ],
  bagian: {
    pantai: { id: "pantai", nama: "Pantai", medan: "pasir", bahu: "gembur", lebarBahu: 4, pagar: true },
    dermaga: { id: "dermaga", nama: "Dermaga kayu", medan: "kayu", bahu: "kayu", lebarBahu: 0.9, pagar: true },
    hutan: { id: "hutan", nama: "Hutan", medan: "tanah", bahu: "gembur", lebarBahu: 3, pagar: true },
    goa: { id: "goa", nama: "Goa kristal", medan: "batu", bahu: "batu", lebarBahu: 1.6, pagar: true },
    tebing: { id: "tebing", nama: "Tebing", medan: "batu", bahu: "gembur", lebarBahu: 2, pagar: true },
    kampung: { id: "kampung", nama: "Kampung", medan: "tanah", bahu: "gembur", lebarBahu: 2.4, pagar: true },
    sirip: { id: "sirip", nama: "Sirip", medan: "pasir", bahu: "gembur", lebarBahu: 3.5, pagar: true },
    pasirBasah: { id: "pasirBasah", nama: "Jalan pasir", medan: "pasir", bahu: "air", lebarBahu: 1.4, pagar: false },
    akar: { id: "akar", nama: "Jalur akar", medan: "tanah", bahu: "gembur", lebarBahu: 1.6, pagar: true },
    gang: { id: "gang", nama: "Gang jemuran", medan: "tanah", bahu: "lumpur", lebarBahu: 0.6, pagar: true },
    becek: { id: "becek", nama: "Gang becek", medan: "lumpur", bahu: "lumpur", lebarBahu: 0.6, pagar: true },
  },
  cabang: [
    // Pintas 1: menyeberang pasir yang terbuka waktu laut surut. Tanpa pagar.
    { id: "pasir", nama: "Jalan pasir", jenis: "pintas", bagian: "pasirBasah", titik: [[92, 1, 2.1, 3], [114, 14, 1.2, 3], [127, 38, 0.7, 3], [133, 66, 0.7, 3], [138, 94, 0.8, 3], [145, 122, 1.8, 3], [150, 147, 3, 3]], boost: [{ di: 48, geser: 0, panjang: 6 }, { di: 104, geser: 0, panjang: 6 }] },
    // Cabang hutan kiri: lebih lega, dilontarkan jamur ke atas akar raksasa.
    { id: "akar", nama: "Jalur akar", jenis: "setara", bagian: "akar", titik: [[112, 163, 5.6, 5], [94, 172, 7.5, 5], [77, 194, 9, 5], [55, 207, 11.5, 5], [31, 198, 13.5, 5], [12, 178, 15, 5]], lompat: [{ di: 34, celah: 6, vy: 7.8, naik: 0.3, jamur: true }] },
    // Pintas 2: gang sempit dan becek di antara rumah.
    { id: "gang", nama: "Gang jemuran", jenis: "pintas", bagian: "gang", titik: [[-212, 173, 5.6, 3], [-227, 165, 5.2, 3, "gang"], [-235, 150, 5, 2.8, "becek"], [-233, 134, 4.8, 2.8], [-223, 118, 4.6, 2.8, "gang"], [-208, 98, 4.4, 3]] },
  ],
  lompat: [
    // Dari dermaga ke dermaga
    { di: 240, celah: 10, vy: 5.4, naik: 1.3 },
    // Tebing, pemandangan kepala kura-kura
    { di: 690, celah: 19, vy: 7, naik: 1.8 },
  ],
  boost: [
    { di: 64, geser: 2.5, panjang: 7 }, { di: 212, geser: 0, panjang: 8, lebar: 6.9, dorong: 23 }, { di: 520, geser: 0, panjang: 7 },
    { di: 658, geser: 0, panjang: 8, lebar: 8.5, dorong: 24 }, { di: 985, geser: 2, panjang: 7 }, { di: 1130, geser: -2.5, panjang: 7 },
  ],
  kotak: [
    { ruas: "", di: 125, geser: [-3.6, -1.2, 1.2, 3.6] },
    // Hutan: kiri (jalur akar) lebih mudah, kanan punya lebih banyak kotak
    { ruas: "", di: 408, geser: [-3.6, -1.2, 1.2, 3.6] }, { ruas: "", di: 450, geser: [-2, 0, 2] }, { ruas: "akar", di: 61, geser: [-1.5, 1.5] },
    { ruas: "", di: 731, geser: [-3.6, -1.2, 1.2, 3.6] },
    { ruas: "", di: 1044, geser: [-3.6, -1.2, 1.2, 3.6] },
  ],
  unsur: {
    geiser: [{ di: 560, geser: -2.5 }, { di: 750, geser: 2.5 }, { di: 1050, geser: -2 }],
    kelapa: [{ di: 47, geser: -3 }, { di: 82, geser: 2.5 }, { di: 1008, geser: 3 }, { di: 1082, geser: -3 }],
    ayam: [{ di: 838, tiap: 21 }],
    ombak: { dari: 86, sampai: 146, tiap: 9, jauh: 7.5 },
  },
  babak: { rendam: "pasir", sirip: { dari: 1066, bibir: 1094, tinggi: 4.4, vy: 15 } },
  air: 0,
  lapMin: 36_000,
};
/** Naikkan setiap kali bentuk trek atau pengaturan fisika berubah. Rekaman Ghost dari versi lain dibuang diam-diam. */
export const VERSI_TREK = 2;
/** Urutan peta di waiting room. Nomor pilihannya: peta + 2 x tingkat bot. */
export const PETA = [{ nama: "Pulau Tempurung", ket: "Loncat, cabang, item" }, { nama: "Tempurung Mini", ket: "Main cepat" }] as const;
export const DATA_PETA = [PULAU, MINI] as const;
/** Pilihan keempat di bawah "Bot lawan" adalah Kejar Waktu: sendirian, tanpa bot dan tanpa item. Berdua, itu dianggap tingkat Seru. */
export const bacaOpsi = (n: number) => { const t = Math.floor(n / 2) % 4; return { peta: (n % 2) as 0 | 1, tingkat: (t === 3 ? 1 : t) as 0 | 1 | 2, kejar: t === 3, /** Kursi kosong dibiarkan kosong. Hanya ditawarkan mulai dari tiga orang. */ tanpaBot: Math.floor(n / 8) % 2 === 1 }; };
/** Kebalikannya. `t` 3 berarti Kejar Waktu. */
export const gabungPilihanBalap = (peta: number, t: number, tanpaBot = false) => peta + 2 * t + (tanpaBot ? 8 : 0);
/** Pilihan masing-masing pemain dalam satu nomor: warna, bentuk kart, dan jurus. */
export const BANYAK_BAWAAN = 8 * 3 * 4;
export const bacaBawaan = (n: number) => ({ warna: n % 8, bentuk: Math.floor(n / 8) % 3, jurus: Math.floor(n / 24) % 4 });
export const gabungBawaan = (x: { warna: number; bentuk: number; jurus: number }) => x.warna + 8 * (x.bentuk + 3 * x.jurus);
/** Lintasan yang sama tanpa item dan dengan lap tanpa henti, untuk Kejar Waktu. */
const kejar = new Map<DataLintasan, DataLintasan>();
export const dataKejar = (d: DataLintasan): DataLintasan => { const x = kejar.get(d) ?? { ...d, lap: 999, kotak: [] }; kejar.set(d, x); return x; };
export const NAMA_TINGKAT = ["Santai", "Seru", "Ngebut"] as const;
/** Delapan warna kart. Nomor dan benderanya ikut warna ini. */
export const WARNA_KART = ["#C93A24", "#F6B73C", "#5FB597", "#F7A6B8", "#35607A", "#8C6BA8", "#F08A3C", "#FFFDF6"] as const;
