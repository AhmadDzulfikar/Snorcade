import type { Barang } from "../../shared/barang";
import type { Posisi, SlotId } from "../../shared/protocol";

import type { Paket } from "./paket";

/** `S` adalah nomor kursi di mesin, bukan nomor pemain di room. Mesin berdua memakai 0 dan 1. */
export interface KonteksServer<S extends number = SlotId> {
  now: () => number;
  /** Bisa mundur selama ada yang masih memuat. */ mulaiAt: () => number;
  seed: number;
  /** Pilihan bersama dari waiting room. */ opsi: number;
  /** Pilihan masing-masing, urut kursi. */ bawaan: readonly number[];
  /** Kursi yang ikut di permainan ini. */ ikut: readonly boolean[];
  nama: (s: S) => string;
  kirim: (ke: S, tipe: string, isi: unknown, dari: S | null) => void;
  /** Permainan selesai. `pemenang` null berarti tidak ada yang mendapat poin. */
  selesai: (hasil: unknown, pemenang: S | null) => void;
  /** Laporkan lap untuk rekor sesi. */
  lap: (s: S, ms: number) => void;
  /** Ingatan mesin ini. Bertahan walau semua orang keluar dari mesinnya, sampai room-nya kosong. */ ingat: Record<string, unknown>;
  /** Tulis ingatan ini ke penyimpanan room, supaya tidak hilang kalau server tertidur. */ simpanIngatan: () => void;
  kirimBiner: (ke: S, d: Uint8Array) => void;
  /** Barang yang sedang dipegang pemain di kursi ini. */ lihatBarang: (s: S) => Barang | null;
  habiskanBarang: (s: S) => void;
  /** Tiket sekali pakai untuk membuka file pribadi. */ buatTiket: () => string;
  /** Keluarkan orang ini dari mesin. */ usir: (s: S) => void;
  /** Keluarkan orang ini, dan kursinya langsung boleh dipakai orang lain. */ lepasKursi: (s: S) => void;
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
  /** Kursi ini tetap milik orangnya walau dia sedang tidak di sini. */ simpanKursi?(s: S): boolean;
  /** Mesin yang punya lantai sendiri: posisi pemain tidak lagi berarti posisi di lobby. */ gerak?(s: S, p: Posisi): void;
  /** Pesan biner. Byte pertamanya kursi tujuan. */ biner?(dari: S, d: Uint8Array): boolean;
  /** Pesan yang menyusul selagi layar hasilnya masih terbuka, misalnya rekaman Ghost. */ susulan?(dari: S, tipe: string, isi: unknown): boolean;
  /** Posisi yang dikumpulkan jadi satu paket. */ paket?: Paket<unknown>;
  detak(): void;
  berikutnya(): number | null;
}
export interface BikinGame<S extends number = SlotId> {
  (k: KonteksServer<S>): GameServer<S>;
  /** Hidup begitu mesinnya dibuka: tanpa koin, tanpa hitung mundur, dan tidak dihitung di papan skor. */ langsung?: boolean;
  /** Pilihan bersama sesaat sebelum mulai. `orang`: yang sedang menunggu di mesin ini. */ rapikanOpsi?: (opsi: number, orang: number) => number;
  /** Kursi khusus untuk mesin yang tidak ada di `MESIN`. Kosong berarti sebanyak isi room. */ kapasitas?: number;
}
