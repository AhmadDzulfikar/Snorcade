/** Worker: memotong dan membuka potongan di belakang layar, supaya gajahnya tetap menggunting dengan mulus. */
import { bukaPotongan, tutupPotongan } from "../../shared/puzzle/paket";
import { type OpsiPotong, potong, type Potongan } from "../../shared/puzzle/potong";

export type TugasPotong = { j: "potong"; o: OpsiPotong } | { j: "buka"; b: Uint8Array<ArrayBuffer> };
export type HasilPotong = { ok: true; p: Potongan; b: Uint8Array<ArrayBuffer> } | { ok: false; pesan: string };
self.onmessage = async (e: MessageEvent<TugasPotong>) => {
  try {
    const t = e.data;
    const p = t.j === "potong" ? potong(t.o) : await bukaPotongan(t.b);
    const b = t.j === "potong" ? await tutupPotongan(p) : t.b;
    (self as unknown as Worker).postMessage({ ok: true, p, b } satisfies HasilPotong);
  } catch (x) { (self as unknown as Worker).postMessage({ ok: false, pesan: x instanceof Error ? x.message : "gagal" } satisfies HasilPotong); }
};
