import type { DataLatar } from "../latar";
/** Foto berlisensi CC0, dan satu tirai yang dirender sendiri. Sumbernya ada di CREDITS.md. Tidak ada orang di dalamnya. */
export default [
  { id: "tirai", nama: "Studio Tirai", kategori: "nyata", urut: 40, foto: "/foto/latar/tirai.jpg", cahaya: { arah: [-0.3, -0.95], warna: [1, 0.86, 0.76], terang: 0.62 } },
  { id: "kafe", nama: "Kafe", kategori: "nyata", urut: 41, foto: "/foto/latar/kafe.jpg", cahaya: { arah: [0.35, -0.95], warna: [1, 0.94, 0.85], terang: 0.78 } },
  { id: "stasiun", nama: "Stasiun Tua", kategori: "nyata", urut: 42, foto: "/foto/latar/stasiun.jpg", cahaya: { arah: [-0.45, -0.9], warna: [0.98, 0.98, 1], terang: 0.86 } },
  { id: "pustaka", nama: "Perpustakaan", kategori: "nyata", urut: 43, foto: "/foto/latar/pustaka.jpg", cahaya: { arah: [0.25, -0.95], warna: [1, 0.78, 0.52], terang: 0.5 } },
  { id: "taman", nama: "Taman Kota", kategori: "nyata", urut: 44, foto: "/foto/latar/taman.jpg", cahaya: { arah: [0.2, -1], warna: [0.95, 1, 0.86], terang: 0.68 } },
  { id: "atap", nama: "Atap Gedung Malam", kategori: "nyata", urut: 45, foto: "/foto/latar/atap.jpg", cahaya: { arah: [-0.2, -0.95], warna: [0.7, 0.8, 1], terang: 0.42 } },
] satisfies DataLatar[];
