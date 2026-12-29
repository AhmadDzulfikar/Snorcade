import type { Profile } from "./look";

/** Naikkan setiap kali bentuk pesan berubah. Client lama akan diminta refresh. */
export const PROTOCOL_VERSION = 7;
export const MAX_PESAN = 16 * 1024;

export type SlotId = 0 | 1;
export type Arah = "bawah" | "atas" | "kiri" | "kanan";
export interface Posisi { x: number; y: number; arah: Arah }

/** Data pemain yang boleh dilihat pasangan. ID rahasia tidak pernah ada di sini. */
export interface PemainPublik extends Posisi {
  profile: Profile;
  online: boolean;
  /** Mesin yang sedang dibuka, dan apakah sedang main sendiri di sana. */ mesin: string | null;
  solo: boolean;
  /** Sedang memakai HP. */ hp: boolean;
  /** Kursi sofa yang diduduki. */ kursi: SlotId | null;
  /** Memegang minuman sampai jam server ini. */ minumSampai: number;
}
/** Status gandengan. `ajakan` adalah pengajak yang belum dijawab. */
export interface Gandengan { ajakan: SlotId | null; penuntun: SlotId | null }
export interface Skor {
  menang: [number, number];
  main: number;
  /** Lap balapan tercepat di sesi ini. */ lapCepat: { nama: string; ms: number } | null;
}
export type StatusSesi = "waiting" | "countdown" | "playing" | "result";
/** Keadaan satu mesin untuk mode berdua. Server yang menentukan. */
export interface Sesi {
  mesin: string;
  status: StatusSesi;
  hadir: [boolean, boolean];
  siap: [boolean, boolean];
  /** Pilihan bersama, misalnya tingkat bot. */ opsi: number;
  /** Pilihan masing-masing, misalnya warna kart. */ bawaan: [number, number];
  /** Jam server saat permainan mulai. */ mulaiAt: number;
  seed: number;
  hasil: unknown;
}

export type ClientMsg =
  | { t: "hello"; v: number; id: string; profile: Profile; /** Memakai layar sentuh, jadi beberapa mesin tidak bisa dibuka. */ hp?: boolean }
  | { t: "profil"; profile: Profile }
  | ({ t: "gerak"; jalan: boolean; at: number } & Posisi)
  | { t: "ping"; c: number }
  | { t: "emote"; n: number }
  | { t: "gandeng"; aksi: "ajak" | "mau" | "nanti" | "lepas" }
  | { t: "duduk"; kursi: SlotId | null }
  | { t: "minum" }
  | { t: "mesin"; id: string | null }
  | { t: "solo"; v: boolean }
  | { t: "siap"; v: boolean; bawaan: number }
  /** `awal`: pilihan tersimpan saat baru masuk mesin. Diabaikan kalau pasangan sudah ada di sana. */
  | { t: "opsi"; n: number; awal?: boolean }
  | { t: "lagi" }
  | { t: "game"; tipe: string; isi: unknown }
  /** Foto di dinding diturunkan oleh salah satu. Fotonya sendiri tidak pernah lewat server. */ | { t: "turun"; id: string }
  | { t: "keluar" };

export type AlasanTolak = "penuh" | "tab-lain" | "versi";
export type ServerMsg =
  | { t: "halo"; v: number; kamu: SlotId; now: number; pemain: [PemainPublik | null, PemainPublik | null]; skor: Skor; gandengan: Gandengan; sesi: Sesi | null }
  | { t: "pemain"; slot: SlotId; p: PemainPublik | null }
  | ({ t: "gerak"; dari: SlotId; jalan: boolean; at: number } & Posisi)
  | { t: "emote"; dari: SlotId; n: number }
  | ({ t: "gandengan" } & Gandengan)
  | { t: "duduk"; slot: SlotId; kursi: SlotId | null }
  | { t: "minum"; slot: SlotId; sampai: number }
  | { t: "mesin"; slot: SlotId; id: string | null; solo: boolean }
  | { t: "sesi"; sesi: Sesi }
  | { t: "skor"; skor: Skor }
  | { t: "game"; dari: SlotId | null; tipe: string; isi: unknown }
  | { t: "turun"; id: string }
  | { t: "pong"; c: number; s: number }
  | { t: "tolak"; alasan: AlasanTolak }
  | { t: "error"; kode: "pesan-tidak-sah" | "terlalu-cepat" };

export const TUTUP = { tabLain: 4001, penuh: 4002, versi: 4003, basi: 4004, keluar: 4005, bandel: 4008, terlaluBesar: 1009 } as const;

export const JUMLAH_EMOTE = 6;
export const LAMA_MINUM = 30_000;
/** Jarak untuk bisa mengajak gandengan. */
export const JARAK_GANDENG = 120;
/** Jeda antara koin kedua masuk dan permainan mulai: koin jatuh, game dimuat, lampu 3 2 1. */
export const JEDA_MULAI = 7_000;
/** Lampu start pertama menyala 3 detik sebelum mulai, ditambah waktu untuk kabar di jalan. */
export const AMBANG_LAMPU = 3_700;
