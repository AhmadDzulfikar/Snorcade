import type { Profile } from "./look";

/** Naikkan setiap kali bentuk pesan berubah. Client lama akan diminta refresh. */
export const PROTOCOL_VERSION = 3;
export const MAX_PESAN = 16 * 1024;

export type SlotId = 0 | 1;
export type Arah = "bawah" | "atas" | "kiri" | "kanan";
export interface Posisi { x: number; y: number; arah: Arah }

/** Data pemain yang boleh dilihat pasangan. ID rahasia tidak pernah ada di sini. */
export interface PemainPublik extends Posisi {
  profile: Profile;
  online: boolean;
  /** Kursi sofa yang diduduki. */ kursi: SlotId | null;
  /** Memegang minuman sampai jam server ini. */ minumSampai: number;
}
/** Status gandengan. `ajakan` adalah pengajak yang belum dijawab. */
export interface Gandengan { ajakan: SlotId | null; penuntun: SlotId | null }
export interface Skor { menang: [number, number]; main: number }

export type ClientMsg =
  | { t: "hello"; v: number; id: string; profile: Profile }
  | { t: "profil"; profile: Profile }
  | ({ t: "gerak"; jalan: boolean; at: number } & Posisi)
  | { t: "ping"; c: number }
  | { t: "emote"; n: number }
  | { t: "gandeng"; aksi: "ajak" | "mau" | "nanti" | "lepas" }
  | { t: "duduk"; kursi: SlotId | null }
  | { t: "minum" }
  | { t: "keluar" };

export type AlasanTolak = "penuh" | "tab-lain" | "versi";
export type ServerMsg =
  | { t: "halo"; v: number; kamu: SlotId; now: number; pemain: [PemainPublik | null, PemainPublik | null]; skor: Skor; gandengan: Gandengan }
  | { t: "pemain"; slot: SlotId; p: PemainPublik | null }
  | ({ t: "gerak"; dari: SlotId; jalan: boolean; at: number } & Posisi)
  | { t: "emote"; dari: SlotId; n: number }
  | ({ t: "gandengan" } & Gandengan)
  | { t: "duduk"; slot: SlotId; kursi: SlotId | null }
  | { t: "minum"; slot: SlotId; sampai: number }
  | { t: "pong"; c: number; s: number }
  | { t: "tolak"; alasan: AlasanTolak }
  | { t: "error"; kode: "pesan-tidak-sah" | "terlalu-cepat" };

export const TUTUP = { tabLain: 4001, penuh: 4002, versi: 4003, basi: 4004, keluar: 4005, bandel: 4008, terlaluBesar: 1009 } as const;

export const JUMLAH_EMOTE = 6;
export const LAMA_MINUM = 60_000;
/** Jarak untuk bisa mengajak gandengan. */
export const JARAK_GANDENG = 120;
