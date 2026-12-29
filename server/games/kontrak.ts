import type { SlotId } from "../../shared/protocol";

export interface KonteksServer {
  now: () => number;
  /** Bisa mundur selama ada yang masih memuat. */ mulaiAt: () => number;
  seed: number;
  /** Pilihan bersama dari waiting room. */ opsi: number;
  /** Pilihan masing-masing, urut slot. */ bawaan: readonly [number, number];
  nama: (s: SlotId) => string;
  kirim: (ke: SlotId, tipe: string, isi: unknown, dari: SlotId | null) => void;
  /** Permainan selesai. `pemenang` null berarti tidak ada yang mendapat poin. */
  selesai: (hasil: unknown, pemenang: SlotId | null) => void;
  /** Laporkan lap untuk rekor sesi. */
  lap: (s: SlotId, ms: number) => void;
}
/** Aturan satu game di server. Room tidak tahu isi pesannya. */
export interface GameServer {
  pesan(dari: SlotId, tipe: string, isi: unknown): boolean;
  /** Semua pemain sudah selesai memuat. Kalau belum, start diundur. */
  siap(): boolean;
  /** Pemain yang tadi pergi masuk lagi di tengah permainan. */
  masuk(s: SlotId): void;
  /** Pemain keluar dari mesin, atau tempatnya sudah dikosongkan. */
  pergi(s: SlotId): void;
  /** Koneksinya hilang, tapi tempatnya masih disimpan. */ putus?(s: SlotId): void;
  /** Yang tadi putus tersambung lagi. */ sambung?(s: SlotId): void;
  detak(): void;
  berikutnya(): number | null;
}
export interface BikinGame {
  (k: KonteksServer): GameServer;
  /** Hidup begitu mesinnya dibuka: tanpa koin, tanpa hitung mundur, dan tidak dihitung di papan skor. */ langsung?: boolean;
}
