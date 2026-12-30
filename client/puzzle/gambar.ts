import type { Gaya } from "../../shared/puzzle/potong";

export type Kategori = "Lukisan" | "Tempat" | "Sepermainan";
export interface GambarPuzzle { id: string; judul: string; pembuat: string; kategori: Kategori; /** Lebar dibagi tinggi. */ rasio: number; gaya: Gaya; kejutan?: boolean; /** Warna punggung kotaknya. */ warna: string }
const VERSI = "/puzzle/v1";
export const alamatBesar = (id: string) => `${VERSI}/${id}.webp`;
export const alamatKecil = (id: string) => `${VERSI}/kecil/${id}.webp`;

/** Gambar bawaan. Rasionya dicocokkan tes dengan file aslinya. */
export const GAMBAR: readonly GambarPuzzle[] = [
  { id: "starry-night", judul: "The Starry Night", pembuat: "Vincent van Gogh, 1889", kategori: "Lukisan", rasio: 1.2628, gaya: "ombak", warna: "#2B4F7E" },
  { id: "cafe-terrace", judul: "Café Terrace at Night", pembuat: "Vincent van Gogh, 1888", kategori: "Lukisan", rasio: 0.7973, gaya: "klasik", warna: "#C98A1E" },
  { id: "almond-blossom", judul: "Almond Blossom", pembuat: "Vincent van Gogh, 1890", kategori: "Lukisan", rasio: 1.2657, gaya: "liar", warna: "#5FA9A8" },
  { id: "great-wave", judul: "The Great Wave", pembuat: "Katsushika Hokusai, sekitar 1831", kategori: "Lukisan", rasio: 1.4877, gaya: "ombak", warna: "#35607A" },
  { id: "the-kiss", judul: "The Kiss", pembuat: "Gustav Klimt, 1908", kategori: "Lukisan", rasio: 0.9966, gaya: "hati", warna: "#B98A2C" },
  { id: "childrens-games", judul: "Children's Games", pembuat: "Pieter Bruegel, 1560", kategori: "Lukisan", rasio: 1.3767, gaya: "liar", kejutan: true, warna: "#8A5A33" },
  { id: "peta-dunia", judul: "Peta dunia 1630", pembuat: "Hendrik Hondius", kategori: "Lukisan", rasio: 1.423, gaya: "klasik", kejutan: true, warna: "#4E8F74" },
  { id: "haeckel", judul: "Anemon laut", pembuat: "Ernst Haeckel, 1904", kategori: "Lukisan", rasio: 0.7127, gaya: "beling", warna: "#7A4E9E" },
  { id: "kastil", judul: "Kastil di pegunungan", pembuat: "Neuschwanstein, Jerman", kategori: "Tempat", rasio: 1.4998, gaya: "klasik", warna: "#3C7657" },
  { id: "kota-laut", judul: "Kota tepi laut", pembuat: "Amalfi waktu petang", kategori: "Tempat", rasio: 1.5, gaya: "liar", warna: "#A84A66" },
  { id: "bromo", judul: "Gunung Bromo", pembuat: "Pagi di Probolinggo", kategori: "Tempat", rasio: 1.7241, gaya: "ombak", warna: "#8A5512" },
  { id: "pasar-lampu", judul: "Pasar lampu", pembuat: "Lampu kaca warna-warni", kategori: "Tempat", rasio: 1.5098, gaya: "beling", warna: "#C93A24" },
  { id: "toko-mainan", judul: "Toko Mainan Gajah", pembuat: "Sepermainan", kategori: "Sepermainan", rasio: 1.5, gaya: "klasik", kejutan: true, warna: "#C97B9A" },
  { id: "pulau-tempurung", judul: "Peta Pulau Tempurung", pembuat: "Sepermainan", kategori: "Sepermainan", rasio: 1.5, gaya: "liar", kejutan: true, warna: "#2E7D5B" },
  { id: "pesta-lobby", judul: "Pesta di Lobby", pembuat: "Sepermainan", kategori: "Sepermainan", rasio: 1.5, gaya: "hati", warna: "#F6B73C" },
  { id: "pasar-malam", judul: "Pasar Malam", pembuat: "Sepermainan", kategori: "Sepermainan", rasio: 1.5, gaya: "klasik", kejutan: true, warna: "#2B3F6B" },
];
export const cariGambar = (id: string) => GAMBAR.find((g) => g.id === id) ?? null;
