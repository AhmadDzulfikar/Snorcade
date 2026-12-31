import { z } from "zod";
import type { SlotId } from "../../shared/protocol";
import type { BikinGame } from "./kontrak";

/** Yang duluan sampai segini menang. Layarnya memakai angka yang sama. */
export const SASARAN = 20;
const kosong = z.strictObject({});

/** Tepuk Cepat: dua orang menekan tombol secepat mungkin. Skornya dihitung di sini, bukan di laptop pemain. */
export const tepuk: BikinGame = (k) => {
  const skor: [number, number] = [0, 0];
  const muat: [boolean, boolean] = [false, false];
  const terakhir: [number, number] = [-Infinity, -Infinity];
  let tutup = false;
  const lain = (s: SlotId): SlotId => (s === 0 ? 1 : 0);
  const selesai = (pemenang: SlotId) => { if (tutup) return; tutup = true; k.selesai({ skor }, pemenang); };
  return {
    // `true` berarti pesannya sah. `false` dihitung sebagai pelanggaran.
    pesan(dari, tipe, isi) {
      if (!kosong.safeParse(isi).success) return false;
      if (tipe === "muat") { muat[dari] = true; return true; }
      if (tipe !== "tepuk") return false;
      // Sebelum mulai, sesudah selesai, atau lebih cepat dari jari manusia: diabaikan.
      if (tutup || k.now() < k.mulaiAt() || k.now() - terakhir[dari] < 40) return true;
      terakhir[dari] = k.now();
      skor[dari]++;
      for (const s of [0, 1] as const) k.kirim(s, "skor", { skor }, null);
      if (skor[dari] >= SASARAN) selesai(dari);
      return true;
    },
    // Hitung mundurnya ditahan sampai dua layar siap.
    siap: () => muat[0] && muat[1],
    masuk() {},
    pergi(s) { selesai(lain(s)); },
    detak() {},
    berikutnya: () => null,
  };
};
