import { acakDari, type Ubin } from "../../../shared/adu-kata/papan";
import type { Tingkat } from "../../../shared/adu-kata/balance";
import { Kamus } from "../../../shared/adu-kata/kamus";
import { Kosakata, kataNaikKelas, type Riwayat } from "../../../shared/adu-kata/kosakata";
import type { Keadaan } from "../../../shared/adu-kata/pertarungan";
import { kataBot, Pencari, susun } from "../../../shared/adu-kata/solver";

/** Bagian yang berat: mencari kata bot, petunjuk, dan "Bisa juga". Jalan di worker supaya mengetik tidak pernah tersendat. */
export type Tanya =
  | { id: number; t: "siap"; padat: string; arti: string; sulit: string }
  | { id: number; t: "naik"; k: Keadaan; pemain: number; tingkat: 0 | 1 | 2; seed: number; riwayat: ReadonlyMap<string, Riwayat> }
  | { id: number; t: "bot"; papan: Ubin[]; tingkat: Tingkat; dipakai: string[]; seed: number; tambah: number }
  | { id: number; t: "terbaik"; papan: Ubin[]; tanpa: string[] }
  | { id: number; t: "petunjuk"; papan: Ubin[]; tanpa: string[] };
let c: Pencari | null = null;
let kos: Kosakata | null = null;
const jawab = (t: Tanya): unknown => {
  if (t.t === "siap") { c = new Pencari(new Kamus(t.padat, t.arti)); kos = new Kosakata(t.sulit); c.aturDiperiksa(kos.diperiksa()); return true; }
  if (!c || !kos) return null;
  if (t.t === "naik") return kataNaikKelas(c, kos, t.k, t.pemain, t.tingkat, acakDari(t.seed), t.riwayat);
  if (t.t === "bot") return kataBot(c, t.papan, t.tingkat, t.dipakai, acakDari(t.seed), t.tambah);
  const k = c.terbaik(t.papan, t.tanpa, t.t === "petunjuk" ? 5_000 : 8_000);
  return t.t === "terbaik" ? k : k ? (susun(k, t.papan)?.kotak.slice(0, 4) ?? null) : null;
};
const w = self as unknown as { onmessage: ((e: MessageEvent<Tanya>) => void) | null; postMessage: (x: unknown) => void };
w.onmessage = (e) => { let hasil: unknown = null; try { hasil = jawab(e.data); } catch { /* dijawab null */ } w.postMessage({ id: e.data.id, hasil }); };
