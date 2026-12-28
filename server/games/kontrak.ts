import type { SlotId } from "../../shared/protocol";

export interface KonteksServer {
  now: () => number;
  mulaiAt: number;
  /** Pilihan bersama dari waiting room. */ opsi: number;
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
  /** Pemain keluar dari mesin, atau tempatnya sudah dikosongkan. */
  pergi(s: SlotId): void;
  detak(): void;
  berikutnya(): number | null;
}
export type BikinGame = (k: KonteksServer) => GameServer;
