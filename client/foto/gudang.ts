import type { Orang } from "./adegan";
import type { Potongan } from "./panggung";

/**
 * Simpanan sementara di laptop sendiri, supaya refresh tidak menghilangkan foto. Dihapus begitu sesinya selesai.
 * Kalau browser menolak IndexedDB (mode privat), semuanya tetap jalan, hanya tidak tahan refresh.
 */
const DB = "kd-foto";
const UMUR = 3 * 3600_000;
export interface BarisFoto { kunci: string; sesi: string; id: number; ke: number; slot: number; potongan: Potongan; orang: Orang; efek: unknown; waktu: number }
export interface BarisSesi { sesi: string; mode: "satu" | "dua"; isi: unknown; latar: Blob | null; waktu: number }

let janji: Promise<IDBDatabase | null> | null = null;
const buka = () => (janji ??= new Promise((ok) => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("foto", { keyPath: "kunci" }).createIndex("sesi", "sesi"); r.result.createObjectStore("sesi", { keyPath: "sesi" }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ok(null);
    r.onblocked = () => ok(null);
  } catch { ok(null); }
}));
async function kerja<T>(toko: "foto" | "sesi", mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T> | null): Promise<T | null> {
  const db = await buka();
  if (!db) return null;
  return new Promise((ok) => {
    try {
      const t = db.transaction(toko, mode);
      const r = f(t.objectStore(toko));
      t.oncomplete = () => ok(r?.result ?? null);
      t.onerror = t.onabort = () => ok(null);
    } catch { ok(null); }
  });
}
export const simpanFoto = (b: Omit<BarisFoto, "kunci" | "waktu">) => kerja("foto", "readwrite", (s) => s.put({ ...b, kunci: `${b.sesi}/${b.id}/${b.slot}`, waktu: Date.now() }));
export const bacaFoto = async (sesi: string): Promise<BarisFoto[]> => (await kerja<BarisFoto[]>("foto", "readonly", (s) => s.index("sesi").getAll(sesi))) ?? [];
export const simpanSesi = (b: Omit<BarisSesi, "waktu">) => kerja("sesi", "readwrite", (s) => s.put({ ...b, waktu: Date.now() }));
export const bacaSesi = (sesi: string): Promise<BarisSesi | null> => kerja<BarisSesi>("sesi", "readonly", (s) => s.get(sesi));
export async function hapusSesi(sesi: string) {
  for (const b of await bacaFoto(sesi)) await kerja("foto", "readwrite", (s) => s.delete(b.kunci));
  await kerja("sesi", "readwrite", (s) => s.delete(sesi));
}
/** Sisa sesi lama yang tidak sempat dihapus, misalnya karena laptopnya mati. */
export async function bersihkanLama(kecuali?: string) {
  const batas = Date.now() - UMUR;
  for (const toko of ["foto", "sesi"] as const) for (const b of (await kerja<{ waktu: number; sesi: string; kunci?: string }[]>(toko, "readonly", (s) => s.getAll())) ?? []) if (b.waktu < batas && b.sesi !== kecuali) await kerja(toko, "readwrite", (s) => s.delete(toko === "foto" ? b.kunci! : b.sesi));
}
