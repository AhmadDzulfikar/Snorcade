import type { Profile } from "./look";

/** Naikkan setiap kali bentuk pesan berubah. Client lama akan diminta refresh. */
export const PROTOCOL_VERSION = 1;
export const MAX_PESAN = 16 * 1024;

export type SlotId = 0 | 1;
export type Arah = "bawah" | "atas" | "kiri" | "kanan";
export interface Posisi { x: number; y: number; arah: Arah }

/** Data pemain yang boleh dilihat pasangan. ID rahasia tidak pernah ada di sini. */
export interface PemainPublik extends Posisi { profile: Profile; online: boolean }
export interface Skor { menang: [number, number]; main: number }

export type ClientMsg =
  | { t: "hello"; v: number; id: string; profile: Profile }
  | { t: "profil"; profile: Profile }
  | ({ t: "gerak"; jalan: boolean; at: number } & Posisi)
  | { t: "ping"; c: number }
  | { t: "keluar" };

export type AlasanTolak = "penuh" | "tab-lain" | "versi";
export type ServerMsg =
  | { t: "halo"; v: number; kamu: SlotId; now: number; pemain: [PemainPublik | null, PemainPublik | null]; skor: Skor }
  | { t: "pemain"; slot: SlotId; p: PemainPublik | null }
  | ({ t: "gerak"; dari: SlotId; jalan: boolean; at: number } & Posisi)
  | { t: "pong"; c: number; s: number }
  | { t: "tolak"; alasan: AlasanTolak }
  | { t: "error"; kode: "pesan-tidak-sah" | "terlalu-cepat" };

export const TUTUP = { tabLain: 4001, penuh: 4002, versi: 4003, basi: 4004, keluar: 4005, bandel: 4008, terlaluBesar: 1009 } as const;
