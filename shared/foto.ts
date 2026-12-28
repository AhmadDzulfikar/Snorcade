import type { SlotId } from "./protocol";

/** Pesan dan status photobooth dua laptop. Server hanya mempertemukan dan menyamakan langkah, tidak pernah menyimpan foto. */
export type LangkahFoto = "kamera" | "pilih" | "suit" | "studio" | "hasil";
export type Tangan = 0 | 1 | 2;
export const NAMA_TANGAN = ["Batu", "Gunting", "Kertas"] as const;
/** Batu mengalahkan gunting, gunting mengalahkan kertas, kertas mengalahkan batu. */
export const menangSuit = (a: Tangan, b: Tangan): SlotId | null => (a === b ? null : (b - a + 3) % 3 === 1 ? 0 : 1);

export interface PilihanFoto { frame: string; latar: string; warna: string }
export interface StatusFoto {
  /** Penanda sesi, supaya foto lama di laptop tidak tercampur. */ sesi: number;
  langkah: LangkahFoto;
  nama: [string, string];
  /** Sudah beres di langkah ini. Isi pilihannya tidak pernah ikut terkirim sebelum dibuka. */ siap: [boolean, boolean];
  pilihan: PilihanFoto | null;
  /** Siapa pemilik frame dan latar yang terpakai. null berarti sama-sama memilih itu. */ milik: { frame: SlotId | null; latar: SlotId | null };
  suit: { ronde: number; sudah: [boolean, boolean]; /** Ronde yang sudah dibuka. */ lalu: { ronde: number; tangan: [Tangan, Tangan]; menang: SlotId | null } | null } | null;
  /** Hitung mundur yang sedang jalan, memakai jam server. */ jepret: { ke: number; id: number; mulai: number; saat: number; oleh: SlotId } | null;
  /** Nomor jepretan yang berlaku untuk tiap foto. 0 berarti belum ada. */ foto: number[];
  /** Yang menutupi pasangannya. */ depan: SlotId;
  /** Kertas mulai keluar di dua layar pada jam ini. */ cetakAt: number | null;
  /** Setuju memajang di dinding. */ pajang: [boolean, boolean];
}
export const LAMA_BUKA_SUIT = 4_200;
export const FOTO_MAKS = 4;
/** Isi satu potong foto lewat WebSocket, sebelum base64. Muat di batas 16 KB per pesan. */
export const POTONG_WS = 10_500;
export const POTONG_RTC = 16_000;
