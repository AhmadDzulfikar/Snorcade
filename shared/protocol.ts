import { ROOM_MAX } from "./config";
import type { Barang, KeadaanBarang, Pemberian } from "./barang";
import type { Profile } from "./look";

/** Naikkan setiap kali bentuk pesan berubah. Client lama akan diminta refresh. */
export const PROTOCOL_VERSION = 9;
export const MAX_PESAN = 16 * 1024;
/** Satu bagian gambar puzzle, ditambah kepalanya. */
export const MAKS_BINER = 210 * 1024;

/** Nomor pemain di room. Sama selama dia ada di room, juga setelah refresh. */
export type Pid = 0 | 1 | 2 | 3 | 4 | 5;
export const SEMUA_PID: readonly Pid[] = Array.from({ length: ROOM_MAX }, (_, i) => i as Pid);
/** Warna nama tiap pemain. Sama di semua tempat: lobby, papan skor, dan tangan di puzzle. */
export const WARNA_PEMAIN = ["#C93A24", "#F6B73C", "#2E7D5B", "#2B6CB0", "#7A4E9E", "#B8437A"] as const;
/** Tulisan yang terbaca di atas warna itu. */
export const TINTA_PEMAIN = ["#FFFDF6", "#16303D", "#FFFDF6", "#FFFDF6", "#FFFDF6", "#FFFDF6"] as const;

/** Kursi di mesin berdua. Bukan nomor pemain: dua orang mana pun duduk di kursi 0 dan 1. */
export type SlotId = 0 | 1;
export type Arah = "bawah" | "atas" | "kiri" | "kanan";
export interface Posisi { x: number; y: number; arah: Arah }

/** Data pemain yang boleh dilihat orang lain di room. ID rahasia tidak pernah ada di sini. */
export interface PemainPublik extends Posisi {
  profile: Profile;
  online: boolean;
  /** Mesin yang sedang dibuka, dan apakah sedang main sendiri di sana. */ mesin: string | null;
  solo: boolean;
  /** Sedang memakai HP. */ hp: boolean;
  /** Kursi sofa yang diduduki. */ kursi: SlotId | null;
}
/** `dari` mengajak `ke`. Setelah `jadi`, `dari` yang menuntun. */
export interface Gandengan { dari: Pid; ke: Pid; jadi: boolean }
export interface Skor {
  /** Urut nomor pemain. */ menang: number[];
  main: number;
  /** Lap balapan tercepat di sesi ini. */ lapCepat: { nama: string; ms: number } | null;
}
export type StatusSesi = "waiting" | "countdown" | "playing" | "result";
/** Keadaan satu mesin. Server yang menentukan. */
export interface Sesi {
  mesin: string;
  /** Siapa yang duduk di kursi mana. Panjangnya sama dengan kapasitas mesin. */ pemain: (Pid | null)[];
  status: StatusSesi;
  /** Semua daftar berikut ini urut kursi. */
  hadir: boolean[];
  siap: boolean[];
  /** Pilihan bersama, misalnya tingkat bot. */ opsi: number;
  /** Pilihan masing-masing, misalnya warna kart. */ bawaan: number[];
  /** Kursi yang ikut di permainan yang sedang berjalan. Yang lain menunggu putaran berikutnya. */ ikut: boolean[];
  /** Kursi orang pertama yang masuk. Mulai dari tiga orang, hanya dia yang menentukan pilihan bersama. */ pemilik: number;
  /** Usul pilihan dari yang lain. */ usul: (number | null)[];
  /** Jam server saat permainan mulai tanpa menunggu yang belum siap. */ tenggat: number | null;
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
  | { t: "gandeng"; aksi: "ajak"; ke: Pid }
  | { t: "gandeng"; aksi: "mau" | "nanti" | "lepas" }
  | { t: "duduk"; kursi: SlotId | null }
  | { t: "barang"; aksi: "ambil"; jenis: Barang }
  | { t: "barang"; aksi: "kasih"; ke: Pid }
  | { t: "barang"; aksi: "terima" | "simpan" }
  | { t: "mesin"; id: string | null }
  | { t: "solo"; v: boolean }
  | { t: "siap"; v: boolean; bawaan: number }
  /** `awal`: pilihan tersimpan saat baru masuk mesin. Diabaikan kalau pasangan sudah ada di sana. */
  | { t: "opsi"; n: number; awal?: boolean }
  /** Usul pilihan bersama ke orang yang menentukan. */ | { t: "usul"; n: number }
  | { t: "lagi" }
  | { t: "game"; tipe: string; isi: unknown }
  /** Foto di dinding diturunkan oleh salah satu. Fotonya sendiri tidak pernah lewat server. */ | { t: "turun"; id: string }
  | { t: "keluar" };

export type AlasanTolak = "penuh" | "tab-lain" | "versi";
export type ServerMsg =
  | { t: "halo"; v: number; kamu: Pid; now: number; /** Urut nomor pemain. */ pemain: (PemainPublik | null)[]; skor: Skor; gandengan: Gandengan[]; barang: KeadaanBarang; /** Semua mesin yang sedang dipakai. */ sesi: Sesi[] }
  | { t: "pemain"; slot: Pid; p: PemainPublik | null; /** Dia baru muncul di ruangan ini, jadi posisinya langsung dipakai. */ muncul?: boolean }
  | ({ t: "gerak"; dari: Pid; jalan: boolean; at: number } & Posisi)
  | { t: "emote"; dari: Pid; n: number }
  | { t: "gandengan"; daftar: Gandengan[] }
  | { t: "duduk"; slot: Pid; kursi: SlotId | null }
  /** Siapa memegang apa, dan siapa sedang menawari siapa. Selalu lengkap, bukan selisih. */ | ({ t: "barang" } & KeadaanBarang)
  /** Barang berpindah tangan. Datang sebelum "barang", supaya animasinya sempat mulai. */ | ({ t: "beri" } & Pemberian)
  | { t: "simpan"; slot: Pid; barang: Barang }
  | { t: "mesin"; slot: Pid; id: string | null; solo: boolean }
  /** Kursinya habis. `nama` adalah yang sedang memakainya. */ | { t: "mesinPenuh"; id: string; nama: string[] }
  /** Tadi penuh, sekarang ada kursi kosong. */ | { t: "giliran"; id: string }
  | { t: "sesi"; sesi: Sesi }
  | { t: "skor"; skor: Skor }
  /** `dari` adalah nomor kursi. */ | { t: "game"; dari: number | null; tipe: string; isi: unknown }
  | { t: "turun"; id: string }
  | { t: "pong"; c: number; s: number }
  | { t: "tolak"; alasan: AlasanTolak }
  | { t: "error"; kode: "pesan-tidak-sah" | "terlalu-cepat" };

export const TUTUP = { tabLain: 4001, penuh: 4002, versi: 4003, basi: 4004, keluar: 4005, bandel: 4008, terlaluBesar: 1009 } as const;

export const JUMLAH_EMOTE = 6;
/** Jarak untuk bisa mengajak gandengan. */
export const JARAK_GANDENG = 120;
/** Kalau sudah ada dua orang yang siap, yang lain ditunggu paling lama segini. */
export const TUNGGU_SIAP = 20_000;
/** Jeda antara koin kedua masuk dan permainan mulai: koin jatuh, game dimuat, lampu 3 2 1. */
export const JEDA_MULAI = 7_000;
/** Lampu start pertama menyala 3 detik sebelum mulai, ditambah waktu untuk kabar di jalan. */
export const AMBANG_LAMPU = 3_700;
