import { z } from "zod";
import { bacaOpsi, DATA_PETA, MINI } from "../../shared/balap/lintasan";
import type { SlotId } from "../../shared/protocol";
import type { BikinGame } from "./kontrak";

const LAP_MAKS = 10 * 60_000;
const angka = z.number().min(-1000).max(1000);
const pos = z.strictObject({ at: z.number().min(0).max(1e15), x: angka, z: angka, a: angka, vx: angka, vz: angka, d: z.int().min(-1).max(1), b: z.boolean(), c: z.int().min(0).max(1000) });
const finish = z.strictObject({ lap: z.array(z.int().min(1000).max(LAP_MAKS)).length(MINI.lap) });

/** Setelah yang pertama finish, yang lain punya 30 detik. */
export const SISA = 30_000;
/** Balapan yang tidak selesai-selesai tetap ditutup. */
const PALING_LAMA = 6 * 60_000;

export interface HasilBalap { urutan: { slot: SlotId; total: number | null; lap: number[] }[] }

export const balap: BikinGame = (k) => {
  const total: [number | null, number | null] = [null, null];
  const lap: [number[], number[]] = [[], []];
  const pergi: [boolean, boolean] = [false, false];
  const { lapMin } = DATA_PETA[bacaOpsi(k.opsi).peta];
  let batas = k.mulaiAt + PALING_LAMA;
  let tutup = false;

  const cek = () => {
    const beres = ([0, 1] as const).every((s) => total[s] !== null || pergi[s]);
    if (tutup || (!beres && k.now() < batas)) return;
    tutup = true;
    const urutan = ([0, 1] as SlotId[]).map((slot) => ({ slot, total: total[slot], lap: lap[slot] })).sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));
    k.selesai({ urutan } satisfies HasilBalap, urutan[0]!.total === null ? null : urutan[0]!.slot);
  };

  return {
    pesan(dari, tipe, isi) {
      if (tipe === "pos") {
        const p = pos.safeParse(isi);
        if (!p.success) return false;
        k.kirim(dari === 0 ? 1 : 0, "pos", p.data, dari);
        return true;
      }
      if (tipe === "finish") {
        const f = finish.safeParse(isi);
        if (!f.success || f.data.lap.some((x) => x < lapMin)) return false;
        if (total[dari] !== null) return true;
        const jumlah = f.data.lap.reduce((a, b) => a + b, 0);
        // Waktu yang diaku harus cocok dengan jam server, dengan kelonggaran untuk delay.
        const jam = k.now() - k.mulaiAt;
        if (jumlah > jam + 750 || jumlah < jam - 8_000) return false;
        total[dari] = jumlah;
        lap[dari] = f.data.lap;
        k.lap(dari, Math.min(...f.data.lap));
        batas = Math.min(batas, k.now() + SISA);
        k.kirim(dari === 0 ? 1 : 0, "finish", { total: jumlah }, dari);
        cek();
        return true;
      }
      return false;
    },
    pergi(s) { pergi[s] = true; cek(); },
    detak: cek,
    berikutnya: () => (tutup ? null : batas),
  };
};
