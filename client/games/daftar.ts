import { NAMA_TINGKAT, PETA, WARNA_KART } from "../../shared/balap/lintasan";
import { type MachineDefinition, MESIN } from "../../shared/machines";
import { CARA, GAMBAR_PETA } from "./balap/gambar";
import { garasi } from "./balap/garasi";
import { catatRekor } from "./balap/rekor";

/** Mesin yang sudah bisa dimainkan. Isi gamenya baru diunduh saat mesinnya dibuka. */
export const DAFTAR: Partial<Record<string, MachineDefinition>> = {
  balap: {
    ...MESIN.balap!,
    supportsSolo: true,
    orientation: "landscape",
    howTo: [
      { image: CARA[0]!, laptop: "A dan D buat belok", hp: "Geser jempol kiri buat belok" },
      { image: CARA[1]!, laptop: "Tahan Space di tikungan, lepas buat ngebut", hp: "Tahan Drift di tikungan, lepas buat ngebut" },
      { image: CARA[2]!, laptop: "Ambil kotak bekal, pakai isinya dengan E", hp: "Ambil kotak bekal, tekan gambarnya buat pakai" },
    ],
    label: { berdua: "Masukin koin", sendiri: "Main sendiri" },
    opsi: [
      { judul: "Peta", awal: 0, pilihan: PETA.map((p, i) => ({ nama: p.nama, gambar: GAMBAR_PETA[i]!, ket: p.ket })) },
      { judul: "Bot lawan", awal: 1, pilihan: NAMA_TINGKAT.map((nama) => ({ nama })) },
    ],
    bawaan: { judul: "Warna kart", warna: WARNA_KART },
    load: () => import("./balap/index"),
    panggung: garasi,
    catat: catatRekor,
  },
};
