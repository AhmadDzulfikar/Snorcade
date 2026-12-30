import type { SlotId } from "../../shared/protocol";

/** `S` adalah nomor kursi di mesin, bukan nomor pemain di room. Mesin berdua memakai 0 dan 1. */
export interface KonteksServer<S extends number = SlotId> {
  now: () => number;
  /** Bisa mundur selama ada yang masih memuat. */ mulaiAt: () => number;
  seed: number;
  /** Pilihan bersama dari waiting room. */ opsi: number;
  /** Pilihan masing-masing, urut kursi. */ bawaan: readonly [number, number];
  nama: (s: S) => string;
  kirim: (ke: S, tipe: string, isi: unknown, dari: S | null) => void;
  /** Permainan selesai. `pemenang` null berarti tidak ada yang mendapat poin. */
  selesai: (hasil: unknown, pemenang: S | null) => void;
  /** Laporkan lap untuk rekor sesi. */
  lap: (s: S, ms: number) => void;
}
/** Aturan satu game di server. Room tidak tahu isi pesannya. */
export interface GameServer<S extends number = SlotId> {
  pesan(dari: S, tipe: string, isi: unknown): boolean;
  /** Semua pemain sudah selesai memuat. Kalau belum, start diundur. */
  siap(): boolean;
  /** Pemain yang tadi pergi masuk lagi di tengah permainan. */
  masuk(s: S): void;
  /** Pemain keluar dari mesin, atau tempatnya sudah dikosongkan. */
  pergi(s: S): void;
  /** Koneksinya hilang, tapi tempatnya masih disimpan. */ putus?(s: S): void;
  /** Yang tadi putus tersambung lagi. */ sambung?(s: S): void;
  /** Kursi yang keluar sebentar tetap disimpan, jadi orang lain belum boleh menggantikan. */ terkunci?(): boolean;
  detak(): void;
  berikutnya(): number | null;
}
export interface BikinGame<S extends number = SlotId> {
  (k: KonteksServer<S>): GameServer<S>;
  /** Hidup begitu mesinnya dibuka: tanpa koin, tanpa hitung mundur, dan tidak dihitung di papan skor. */ langsung?: boolean;
  /** Bawaannya dua. */ kapasitas?: number;
}
