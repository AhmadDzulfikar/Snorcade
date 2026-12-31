import { MESIN } from "./mesin";
import type { SlotId } from "./protocol";
import type { Bukaan, CaraUndi } from "./undian";

/** Pesan dan status photobooth dua sampai empat laptop. Server hanya mempertemukan dan menyamakan langkah, tidak pernah menyimpan foto. */
export const KURSI_FOTO = MESIN.foto!.kapasitas;
export const TEKS_BOOTH_PENUH = `Booth-nya penuh, isinya ${KURSI_FOTO} orang. Tunggu giliran ya`;
export type LangkahFoto = "kamera" | "pilih" | "suit" | "undian" | "studio" | "hasil";
export type Tangan = 0 | 1 | 2;
export const NAMA_TANGAN = ["Batu", "Gunting", "Kertas"] as const;
/** Batu mengalahkan gunting, gunting mengalahkan kertas, kertas mengalahkan batu. */
export const menangSuit = (a: Tangan, b: Tangan): SlotId | null => (a === b ? null : (b - a + 3) % 3 === 1 ? 0 : 1);

export interface PilihanFoto { frame: string; latar: string; warna: string }
export interface StatusFoto {
  /** Penanda sesi, supaya foto lama di laptop tidak tercampur. */ sesi: number;
  langkah: LangkahFoto;
  /** Urut kursi. */ nama: string[];
  /** Sudah beres di langkah ini, urut kursi. Isi pilihannya tidak pernah ikut terkirim sebelum dibuka. */ siap: boolean[];
  /** Kursi yang ikut di sesi ini, urut dari kiri di foto. Yang lain menunggu giliran. */ peserta: number[];
  /** Tiga orang atau lebih. Tetap begitu sampai sesinya selesai, walau ada yang pergi. */ ramai: boolean;
  /** Jam server saat langkah ini jalan terus tanpa menunggu yang diam. */ tenggat: number | null;
  pilihan: PilihanFoto | null;
  /** Kursi pemilik frame dan latar yang terpakai. null berarti sama-sama memilih itu. */ milik: { frame: number | null; latar: number | null };
  /** Hanya untuk berdua. Kursi pertama di `peserta` memakai urutan pertama. */
  suit: { ronde: number; sudah: [boolean, boolean]; /** Ronde yang sudah dibuka. */ lalu: { ronde: number; tangan: [Tangan, Tangan]; menang: SlotId | null } | null } | null;
  /** Hompimpa, lalu suit kalau tinggal berdua. Hanya untuk tiga orang ke atas. */
  undian: { untuk: "frame" | "latar"; cara: CaraUndi; ronde: number; pemain: number[]; /** Yang sudah memilih, tanpa isinya. */ sudah: number[]; tenggat: number; lalu: (Bukaan & { untuk: "frame" | "latar" }) | null } | null;
  /** Hitung mundur yang sedang jalan, memakai jam server. */ jepret: { ke: number; id: number; mulai: number; saat: number; oleh: number } | null;
  /** Nomor jepretan yang berlaku untuk tiap foto. 0 berarti belum ada. */ foto: number[];
  /** Siapa saja yang ada di tiap foto. */ isi: number[][];
  /** Kursi yang menutupi yang lain. -1 berarti menurut barisannya. */ depan: number;
  /** Kertas mulai keluar di semua layar pada jam ini. */ cetakAt: number | null;
  /** Setuju memajang di dinding, urut kursi. */ pajang: boolean[];
}
export const WAKTU_FOTO = {
  /** Sudah ada dua yang siap, yang lain masih menyiapkan kamera. */ kamera: 90_000,
  /** Laptop yang masih mengunduh bukan orang yang diam: tiap kabarnya menambah waktu, sampai batas ini. */ memuat: 20_000, kameraMaks: 180_000,
  /** Memilih frame dan latar diam-diam. */ pilih: 40_000,
  /** Memilih tangan. */ tangan: 5_000,
  /** Melihat hasil satu putaran, dan hasil akhirnya. */ buka: 3_000, menang: 4_200,
  /** Menunggu semua laptop selesai menyusun cetakannya. */ cetak: 25_000,
} as const;
export const LAMA_BUKA_SUIT = 4_200;
export const FOTO_MAKS = 4;
/** Isi satu potong foto lewat WebSocket, sebelum base64. Muat di batas 16 KB per pesan. */
export const POTONG_WS = 10_500;
export const POTONG_RTC = 16_000;
/** Foto terpanjang yang dikirim kalau orangnya tiga atau lebih, dalam piksel. */
export const SISI_FOTO_RAMAI = 1_400;
/** Gambar bergerak cadangan lewat server: 4 kali per detik, paling besar segini. */
export const GAMBAR_CADANGAN = { jeda: 250, besar: 12 * 1024, sisi: 240 } as const;
/** Byte kedua di pesan biner photobooth. Byte pertamanya daftar kursi penerima, satu bit per kursi. */
export const BINER_GAMBAR = 1;
