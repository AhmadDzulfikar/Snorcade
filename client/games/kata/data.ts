import type { Tingkat } from "../../../shared/adu-kata/balance";
import { Kamus } from "../../../shared/adu-kata/kamus";
import type { Ubin } from "../../../shared/adu-kata/papan";
import type { Kiriman } from "../../../shared/adu-kata/pertarungan";
import { VERSI_KATA } from "../../../shared/adu-kata/versi";
import type { Tanya } from "./otak";

type TanpaId<T> = T extends unknown ? Omit<T, "id"> : never;
/** Kamus dan worker-nya. Diunduh sekali saat mesin katak dibuka, dan dilepas saat ditutup. */
export class Otak {
  private worker = new Worker(new URL("./otak.ts", import.meta.url), { type: "module" });
  private nomor = 0;
  private tunggu = new Map<number, (x: unknown) => void>();
  constructor(readonly kamus: Kamus, padat: string, arti: string) {
    this.worker.onmessage = (e: MessageEvent<{ id: number; hasil: unknown }>) => { this.tunggu.get(e.data.id)?.(e.data.hasil); this.tunggu.delete(e.data.id); };
    void this.tanya({ t: "siap", padat, arti });
  }
  private tanya<T>(t: TanpaId<Tanya>): Promise<T> { const id = ++this.nomor; return new Promise((ok) => { this.tunggu.set(id, ok as (x: unknown) => void); this.worker.postMessage({ ...t, id }); }); }
  bot(papan: Ubin[], tingkat: Tingkat, dipakai: string[], seed: number, tambah: number) { return this.tanya<Kiriman | null>({ t: "bot", papan, tingkat, dipakai, seed, tambah }); }
  terbaik(papan: Ubin[], tanpa: string[]) { return this.tanya<string | null>({ t: "terbaik", papan, tanpa }); }
  petunjuk(papan: Ubin[], tanpa: string[]) { return this.tanya<number[] | null>({ t: "petunjuk", papan, tanpa }); }
  tutup() { this.worker.terminate(); this.tunggu.clear(); }
}
const ambil = async (nama: string) => { const r = await fetch(`/kata/v1/${nama}?v=${VERSI_KATA}`); if (!r.ok) throw new Error(`${nama} ${r.status}`); return r.text(); };
let janji: Promise<Otak> | null = null;
let pemakai = 0;
/** Dipakai ruang tunggu dan permainannya. Yang terakhir menutup yang melepas worker-nya. */
export function pinjamOtak(): { siap: Promise<Otak>; kembalikan: () => void } {
  pemakai++;
  const j = (janji ??= Promise.all([ambil("kata.txt"), ambil("arti.txt")]).then(([padat, arti]) => new Otak(new Kamus(padat, arti), padat, arti)));
  j.catch(() => { if (janji === j) janji = null; });
  let sudah = false;
  return { siap: j, kembalikan: () => { if (sudah) return; sudah = true; if (--pemakai === 0) { janji = null; j.then((o) => o.tutup()).catch(() => {}); } } };
}
