import { NAMA_TINGKAT, PETA, WARNA_KART } from "../../shared/balap/lintasan";
import { type MachineDefinition, MESIN } from "../../shared/machines";
import { CARA, GAMBAR_PETA } from "./balap/gambar";

/** Mesin yang sudah bisa dimainkan. Isi gamenya baru diunduh saat mesinnya dibuka. */
export const DAFTAR: Partial<Record<string, MachineDefinition>> = {
  balap: {
    ...MESIN.balap!,
    supportsSolo: true,
    orientation: "landscape",
    howTo: [
      { image: CARA[0]!, text: "Belok: A dan D, atau geser jempol kiri" },
      { image: CARA[1]!, text: "Tahan Space atau Drift di tikungan, lepas buat ngebut" },
      { image: CARA[2]!, text: "Ambil kotak bekal, pakai isinya dengan E atau tombolnya" },
    ],
    label: { berdua: "Balapan berdua", sendiri: "Main sendiri" },
    opsi: [
      { judul: "Peta", awal: 0, pilihan: PETA.map((p, i) => ({ nama: p.nama, gambar: GAMBAR_PETA[i]!, ket: p.ket })) },
      { judul: "Bot lawan", awal: 1, pilihan: NAMA_TINGKAT.map((nama) => ({ nama })) },
    ],
    bawaan: { judul: "Warna kart", warna: WARNA_KART },
    load: () => import("./balap/index"),
  },
};
