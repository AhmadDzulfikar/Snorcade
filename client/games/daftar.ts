import { BANYAK_BAWAAN, NAMA_TINGKAT, PETA, WARNA_KART } from "../../shared/balap/lintasan";
import { type MachineDefinition, MESIN } from "../../shared/machines";
import { CARA, GAMBAR_PETA } from "./balap/gambar";
import { garasi } from "./balap/garasi";
import { catatRekor } from "./balap/rekor";
import { gabungPilihan, OPSI_KATA } from "../../shared/adu-kata/jaringan";
import { NAMA_JIMAT } from "../../shared/adu-kata/pertarungan";
import { CARA_KATA, perpustakaan } from "./kata/tunggu";

/** Mesin yang sudah bisa dimainkan. Isi gamenya baru diunduh saat mesinnya dibuka. */
export const DAFTAR: Partial<Record<string, MachineDefinition>> = {
  kata: {
    ...MESIN.kata!,
    supportsSolo: true,
    orientation: "landscape",
    howTo: [
      { image: CARA_KATA[0]!, laptop: "Ketik huruf dari papanmu jadi kata Inggris, lalu tekan Enter", hp: "Susun huruf jadi kata Inggris" },
      { image: CARA_KATA[1]!, laptop: "Makin panjang katanya, makin keras serangannya", hp: "Makin panjang, makin keras serangannya" },
      { image: CARA_KATA[2]!, laptop: "Kata 5 huruf atau lebih memberi huruf spesial", hp: "Kata panjang memberi huruf spesial" },
    ],
    label: { berdua: "Masukin koin", sendiri: "Mulai" },
    // Mode, lawan, tingkat, dan waktunya digabung jadi satu nomor. Panelnya digambar sendiri.
    opsi: [{ judul: "Pilihan", awal: gabungPilihan({ mode: "bot", lawan: 0, tingkat: 0, tanpaWaktu: false }), pilihan: Array.from({ length: OPSI_KATA }, () => ({ nama: "" })) }],
    bawaan: { judul: "Jimat", warna: NAMA_JIMAT },
    load: () => import("./kata/index"),
    panggung: perpustakaan,
  },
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
      { judul: "Bot lawan", awal: 1, pilihan: [...NAMA_TINGKAT, "Kejar Waktu"].map((nama) => ({ nama })) },
    ],
    // Warna, bentuk kart, dan jurusnya digabung jadi satu nomor. Panelnya digambar garasi sendiri.
    bawaan: { judul: "Warna kart", warna: WARNA_KART, banyak: BANYAK_BAWAAN },
    load: () => import("./balap/index"),
    panggung: garasi,
    catat: catatRekor,
  },
};
