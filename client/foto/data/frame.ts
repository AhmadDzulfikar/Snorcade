import { type Gambar } from "../../art/svg";

export type BentukFrame = "strip" | "lebar" | "grid" | "tunggal";
/** Ukuran gambar dalam satuan data. PNG-nya selalu `SKALA` kali lebih besar. */
export const UKURAN: Record<BentukFrame, { w: number; h: number; nama: string }> = {
  strip: { w: 400, h: 1200, nama: "Strip, 4 foto" },
  lebar: { w: 1200, h: 400, nama: "Lebar, 3 foto" },
  grid: { w: 800, h: 800, nama: "Grid, 4 foto" },
  tunggal: { w: 800, h: 1000, nama: "Satu foto" },
};
export const SKALA = 3;

export interface KotakFoto { x: number; y: number; w: number; h: number; /** Derajat. */ putar?: number; /** Sudut membulat. */ sudut?: number; /** Bentuk potongan bebas, dalam satuan 0 sampai 1. */ jalur?: string }
export type Huruf = "judul" | "tulisan" | "badan";
export interface TeksFrame {
  /** Boleh memakai {nama}, {tanggal}, {hari}, {inisial}, {nomor}. Baris yang isinya kosong tidak digambar. */ isi: string;
  /** Kotak tempat teks. Ukuran huruf mengecil sendiri supaya selalu muat. */ x: number; y: number; w: number; h: number;
  huruf: Huruf; ukuran: number; warna: string; warnaHati?: string;
  putar?: number; rata?: "kiri" | "tengah" | "kanan"; garis?: { warna: string; tebal: number }; jarak?: number; besar?: boolean;
}
/** Satu frame = satu file data di `data/frame/`. File baru di sana langsung muncul di rak. */
export interface DataFrame {
  id: string;
  nama: string;
  bentuk: BentukFrame;
  /** Urutan di rak. */ urut: number;
  foto: KotakFoto[];
  /** Isi SVG di bawah foto dan di atas foto. */
  bawah: () => string;
  atas: () => string;
  teks: TeksFrame[];
  /** Tempat nama app. */ merek: { x: number; y: number; w: number; h: number; warna: string; rata?: "kiri" | "tengah" | "kanan"; putar?: number; garis?: { warna: string; tebal: number } };
}
const modul = import.meta.glob<{ default: DataFrame }>("./frame/*.ts", { eager: true });
export const FRAME: DataFrame[] = Object.values(modul).map((m) => m.default).sort((a, b) => a.urut - b.urut);
export const cariFrame = (id: string) => FRAME.find((f) => f.id === id) ?? FRAME[0]!;
export const lapisFrame = (f: DataFrame, l: "bawah" | "atas"): Gambar => ({ w: UKURAN[f.bentuk].w, h: UKURAN[f.bentuk].h, isi: f[l]() });
