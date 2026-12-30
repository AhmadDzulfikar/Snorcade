import type { MejaRingkas } from "../../shared/puzzle/aturan";
import type { InfoPuzzle } from "../../shared/puzzle/jaringan";
import { gabungRekor, type Rekor, sah } from "../../shared/puzzle/rekor";

/** Puzzle yang belum selesai. Gambarnya ikut disimpan, jadi bisa dilanjutkan di room mana pun. */
export interface SimpananPuzzle { kunci: string; info: InfoPuzzle; meja: MejaRingkas; /** Waktu bermain, dalam milidetik. */ lama: number; persen: number; diubah: number; potongan: Uint8Array<ArrayBuffer>; /** null untuk gambar bawaan. */ gambar: Uint8Array<ArrayBuffer> | null; kecil: string }
/** Gambar yang pernah diunggah di browser ini. */
export interface GambarSendiri { id: string; judul: string; data: Uint8Array<ArrayBuffer>; w: number; h: number; kecil: string; diubah: number }
export const SIMPANAN_MAKS = 8;
const DB = "sepermainan-puzzle";
type Toko = "simpanan" | "gambar" | "atur";

let janji: Promise<IDBDatabase | null> | null = null;
/** Mode privat bisa menolak. Puzzle-nya tetap jalan, hanya tidak tersimpan. */
const cadangan: Record<Toko, Map<string, unknown>> = { simpanan: new Map(), gambar: new Map(), atur: new Map() };
const buka = () => (janji ??= new Promise((ok) => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("simpanan", { keyPath: "kunci" }); r.result.createObjectStore("gambar", { keyPath: "id" }); r.result.createObjectStore("atur"); };
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
}));
async function kerja<T>(toko: Toko, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  const db = await buka();
  if (!db) return undefined;
  return new Promise((ok) => { try { const t = db.transaction(toko, mode); const r = f(t.objectStore(toko)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ok(undefined); } catch { ok(undefined); } });
}
const urut = <T extends { diubah: number }>(x: T[]) => x.sort((a, b) => b.diubah - a.diubah);

export const simpanan = {
  async daftar(): Promise<SimpananPuzzle[]> { return urut((await kerja<SimpananPuzzle[]>("simpanan", "readonly", (s) => s.getAll())) ?? [...(cadangan.simpanan.values() as Iterable<SimpananPuzzle>)]); },
  async ambil(kunci: string): Promise<SimpananPuzzle | null> { return (await kerja<SimpananPuzzle>("simpanan", "readonly", (s) => s.get(kunci) as IDBRequest<SimpananPuzzle>)) ?? (cadangan.simpanan.get(kunci) as SimpananPuzzle | undefined) ?? null; },
  /** Mengembalikan false kalau browser menolak, misalnya karena penuh. */
  async tulis(x: SimpananPuzzle): Promise<boolean> {
    cadangan.simpanan.set(x.kunci, x);
    if ((await kerja("simpanan", "readwrite", (s) => s.put(x))) === undefined) return false;
    cadangan.simpanan.delete(x.kunci);
    // Diminta sekali, supaya browser tidak menghapusnya sendiri saat penyimpanan sempit.
    if (!diminta) { diminta = true; void navigator.storage?.persist?.().catch(() => false); }
    return true;
  },
  async hapus(kunci: string) { cadangan.simpanan.delete(kunci); await kerja("simpanan", "readwrite", (s) => s.delete(kunci)); },
};
let diminta = false;

export const koleksi = {
  async daftar(): Promise<GambarSendiri[]> { return urut((await kerja<GambarSendiri[]>("gambar", "readonly", (s) => s.getAll())) ?? [...(cadangan.gambar.values() as Iterable<GambarSendiri>)]); },
  async tulis(x: GambarSendiri) { if ((await kerja("gambar", "readwrite", (s) => s.put(x))) === undefined) cadangan.gambar.set(x.id, x); },
  async hapus(id: string) { cadangan.gambar.delete(id); await kerja("gambar", "readwrite", (s) => s.delete(id)); },
};

let catatan: Rekor[] | null = null;
export const rekor = {
  async daftar(): Promise<Rekor[]> { return (catatan ??= ((await kerja<unknown[]>("atur", "readonly", (s) => s.get("rekor") as IDBRequest<unknown[]>)) ?? []).filter(sah)); },
  /** Satukan dengan catatan lain. Mengembalikan true kalau ada yang baru. */
  async gabung(lain: readonly Rekor[]): Promise<boolean> { const lama = await this.daftar(); const baru = gabungRekor(lama, lain); if (baru.length === lama.length && baru.every((r, i) => r.id === lama[i]?.id)) return false; catatan = baru; await kerja("atur", "readwrite", (s) => s.put(baru, "rekor")); return true; },
};

// ---- File .sepermainan ----
const TANDA = new TextEncoder().encode("SEPERMAINAN-PUZZLE-1\n");
/** Satu file berisi semuanya: gambar, potongan, dan posisi. */
export function keFile(x: SimpananPuzzle): Blob {
  const { potongan, gambar, ...lain } = x;
  const kepala = new TextEncoder().encode(JSON.stringify({ ...lain, potongan: potongan.length, gambar: gambar?.length ?? 0 }));
  return new Blob([TANDA, new Uint8Array(Uint32Array.of(kepala.length).buffer), kepala, potongan, ...(gambar ? [gambar] : [])], { type: "application/octet-stream" });
}
export async function dariFile(f: Blob): Promise<SimpananPuzzle> {
  const d = new Uint8Array(await f.arrayBuffer());
  if (d.length < TANDA.length + 4 || !TANDA.every((b, i) => d[i] === b)) throw new Error("Ini bukan file simpanan Sepermainan");
  const n = new DataView(d.buffer).getUint32(TANDA.length, true);
  const mulai = TANDA.length + 4;
  if (n > d.length) throw new Error("Filenya terpotong");
  let k: Omit<SimpananPuzzle, "potongan" | "gambar"> & { potongan: number; gambar: number };
  try { k = JSON.parse(new TextDecoder().decode(d.subarray(mulai, mulai + n))) as typeof k; } catch { throw new Error("Filenya rusak"); }
  if (!k.kunci || !k.info || !k.meja || mulai + n + k.potongan + k.gambar !== d.length) throw new Error("Filenya terpotong atau rusak");
  const p = mulai + n;
  return { ...k, potongan: d.slice(p, p + k.potongan), gambar: k.gambar ? d.slice(p + k.potongan) : null };
}
