import { Denah } from "../denah";

/** Denah Kubah Laut, dalam satuan yang sama dengan lobby. Karakternya lebih besar, jadi ruangannya lebih sempit. */
export const KUBAH = { w: 1500, h: 737, dinding: 300 };
/** Karakter 25% lebih besar daripada di lobby. Kameranya juga lebih dekat, jadi di layar selisihnya lebih terasa. */
export const SKALA_KUBAH = 1.05;

export type TempatDuduk = "meja0" | "meja1" | "bangku0" | "bangku1";
export const DUDUK: Record<TempatDuduk, { x: number; y: number; arah: "kiri" | "kanan" | "bawah" | "atas"; /** Titik saat berdiri lagi. */ turun: { x: number; y: number } }> = {
  meja0: { x: 622, y: 486, arah: "kanan", turun: { x: 590, y: 560 } },
  meja1: { x: 878, y: 486, arah: "kiri", turun: { x: 910, y: 560 } },
  bangku0: { x: 1205, y: 430, arah: "bawah", turun: { x: 1193, y: 500 } },
  bangku1: { x: 1295, y: 430, arah: "bawah", turun: { x: 1307, y: 500 } },
};
export type IdBenda = "meja" | "panggung" | "bangku" | "botol" | "harapan" | "dansa" | "periskop" | "kamera" | "kartu" | "palka" | "kami" | "lukisan0" | "lukisan1" | "lukisan2";
export interface Benda { id: IdBenda; x: number; y: number; alas?: { w: number; h: number }; berdiri: { x: number; y: number }; /** Setengah lebar daerah yang dianggap dekat. */ jangkau: number }
/** Pintu balik ke lobby, menempel di dinding kanan. */
export const PINTU_KELUAR = { x: 1432, y: 304 };
export const BENDA: Benda[] = [
  { id: "meja", x: 750, y: 500, alas: { w: 250, h: 64 }, berdiri: { x: 0, y: 44 }, jangkau: 120 },
  { id: "panggung", x: 240, y: 470, alas: { w: 390, h: 70 }, berdiri: { x: 0, y: 40 }, jangkau: 170 },
  { id: "bangku", x: 1250, y: 440, alas: { w: 220, h: 50 }, berdiri: { x: 0, y: 40 }, jangkau: 90 },
  { id: "botol", x: 150, y: 640, alas: { w: 96, h: 36 }, berdiri: { x: 0, y: 36 }, jangkau: 40 },
  { id: "harapan", x: 330, y: 690, alas: { w: 90, h: 34 }, berdiri: { x: 0, y: -52 }, jangkau: 40 },
  { id: "dansa", x: 750, y: 640, berdiri: { x: 0, y: 0 }, jangkau: 120 },
  { id: "periskop", x: 1370, y: 662, alas: { w: 80, h: 34 }, berdiri: { x: 0, y: 34 }, jangkau: 40 },
  { id: "kamera", x: 1060, y: 482, alas: { w: 60, h: 24 }, berdiri: { x: 0, y: 40 }, jangkau: 40 },
  { id: "palka", ...PINTU_KELUAR, berdiri: { x: 0, y: 44 }, jangkau: 64 },
  { id: "kami", x: 750, y: 304, berdiri: { x: 0, y: 48 }, jangkau: 245 },
];
/** Kalimat di depan foto. Persis seperti ini. */
export const UCAPAN = "Sungguh romantis mereka. Kudoakan mereka akan terus bersama selamanya.";
/** Lingkaran lantai dansa. */
export const DANSA = { x: 750, y: 640, rx: 230, ry: 74 };
/** Tempat mendarat dari gelembung, urut kursi. */
export const MASUK = [{ x: 1100, y: 630 }, { x: 1200, y: 640 }, { x: 1150, y: 690 }, { x: 1050, y: 690 }, { x: 1250, y: 696 }, { x: 1010, y: 640 }] as const;
const kotakBenda = () => BENDA.flatMap((o) => (o.alas ? [{ x: o.x - o.alas.w / 2, y: o.y - o.alas.h, w: o.alas.w, h: o.alas.h }] : []));
const denahKursi = new Map<string, Denah>();
/** Ramai-ramai, kursi yang sedang diduduki tidak bisa ditembus atau didorong. */
export function denahBerkursi(terisi: readonly TempatDuduk[]): Denah {
  const kunci = [...terisi].sort().join();
  let d = denahKursi.get(kunci);
  if (!d) { d = new Denah(KUBAH, [...kotakBenda(), ...terisi.map((k) => ({ x: DUDUK[k].x - 36, y: DUDUK[k].y - 46, w: 72, h: 48 }))]); denahKursi.set(kunci, d); }
  return d;
}
export const denahKubah = new Denah(KUBAH, BENDA.flatMap((o) => (o.alas ? [{ x: o.x - o.alas.w / 2, y: o.y - o.alas.h, w: o.alas.w, h: o.alas.h }] : [])));
