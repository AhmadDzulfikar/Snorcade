import type { Keadaan, Kiriman, Laporan } from "./pertarungan";
import type { SlotId } from "../protocol";

/** Pilihan di ruang tunggu, digabung jadi satu nomor supaya bisa lewat jalur `opsi` yang sudah ada. */
export const MODE = ["bot", "petualangan", "pasangan", "bos"] as const;
export type ModeKata = (typeof MODE)[number];
export interface PilihanKata { mode: ModeKata; /** 0 sampai 5, urut URUT_LAWAN. */ lawan: number; /** Santai, Seru, Jago. */ tingkat: number; tanpaWaktu: boolean; /** Kata lawan memakai cara lama. Kalau tidak, lawannya Naik Kelas: kata B2 sampai C2. */ biasa?: boolean }
export const gabungPilihan = (p: PilihanKata) => MODE.indexOf(p.mode) + 4 * (p.lawan + 6 * (p.tingkat + 3 * (Number(p.tanpaWaktu) + 2 * Number(p.biasa ?? false))));
export const pisahPilihan = (n: number): PilihanKata => ({ mode: MODE[n % 4]!, lawan: Math.floor(n / 4) % 6, tingkat: Math.floor(n / 24) % 3, tanpaWaktu: Math.floor(n / 72) % 2 === 1, biasa: Math.floor(n / 144) % 2 === 1 });
export const OPSI_KATA = 4 * 6 * 3 * 2 * 2;
export const butuhBerdua = (m: ModeKata) => m === "pasangan" || m === "bos";

export type Fase = "muat" | "susun" | "periksa" | "adu" | "selesai";
/** Yang boleh dilihat satu pemain. Papan pasangan dan kiriman yang belum dibuka tidak pernah ada di sini. */
export interface Pandangan {
  fase: Fase;
  k: Keadaan;
  /** Jam server saat waktu menyusun habis, urut slot. */ batas: [number, number];
  siap: [boolean, boolean];
  /** Kata yang sudah kita kunci di ronde ini. */ kirimanku: Kiriman | null;
  /** Waktu dijeda menunggu yang terputus, sampai jam server ini. */ jeda: number | null;
  menunggu: SlotId | null;
  laporan: Laporan | null;
}
export interface HasilKata { pemenang: 0 | 1 | "seri" | null; ronde: number; mode: "pasangan" | "bos"; /** Keluar di tengah jalan. */ keluar: SlotId | null }
