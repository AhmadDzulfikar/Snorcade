import type { MukaTerukur } from "./potong";

/** Semua file AI ada di project sendiri. Ukurannya dipakai untuk progress yang jujur. */
const D = "/foto/m1/";
export const BERKAS_AI = {
  mesinJs: { url: `${D}vision_wasm_module_internal.js`, besar: 345_266 },
  mesin: { url: `${D}vision_wasm_module_internal.wasm`, besar: 13_793_942 },
  potong: { url: `${D}selfie_multiclass_256x256.tflite`, besar: 16_371_837 },
  potongRingan: { url: `${D}selfie_segmenter.tflite`, besar: 249_537 },
  muka: { url: `${D}blaze_face_short_range.tflite`, besar: 229_746 },
  gestur: { url: `${D}gesture_recognizer.task`, besar: 8_373_440 },
  wajah: { url: `${D}face_landmarker.task`, besar: 3_758_596 },
} as const;
export type NamaBerkas = keyof typeof BERKAS_AI;
export const PAKET = {
  studio: ["mesinJs", "mesin", "potong", "potongRingan", "muka"] as NamaBerkas[],
  efek: ["gestur", "wajah"] as NamaBerkas[],
};

export type Cara = "teliti-gpu" | "teliti-cpu" | "ringan-gpu" | "ringan-cpu";
export const SISI_MASK = 256;

export interface Titik { x: number; y: number; z: number }
export interface TanganMentah { titik: Titik[]; /** Gestur bawaan MediaPipe. */ nama: string; skor: number; kanan: boolean }
export interface WajahMentah { titik: Titik[]; /** Nilai ekspresi 0 sampai 1. */ kerucut: number; corong: number; buka: number; senyum: number }

export type KePekerja =
  | { t: "siap"; paksa?: Cara }
  /** `irit`: tepi dari model cepat, model teliti hanya sesekali. */
  | { t: "bingkai"; n: number; bm: ImageBitmap; muka: boolean; irit: boolean }
  | { t: "foto"; n: number; bm: ImageBitmap }
  | { t: "efek-siap" }
  | { t: "efek"; n: number; bm: ImageBitmap; tangan: boolean; wajah: boolean; /** Jumlah orang di kamera ini. */ orang: number };
export type DariPekerja =
  | { t: "siap"; cara: Cara }
  | { t: "gagal"; pesan: string }
  | { t: "bingkai"; n: number; mask: Uint8Array<ArrayBuffer> | null; muka: MukaTerukur[] | null; lama: number }
  | { t: "foto"; n: number; w: number; h: number; warna: Uint8ClampedArray<ArrayBuffer>; alfa: Uint8Array<ArrayBuffer>; muka: MukaTerukur[] }
  | { t: "efek-siap" }
  | { t: "efek"; n: number; tangan: TanganMentah[] | null; wajah: WajahMentah[] | null; lama: number };
