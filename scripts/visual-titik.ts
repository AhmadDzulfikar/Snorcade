/** Posisi kart (meter dari start), lalu kamera relatif terhadap jalan: mundur, geser, tinggi, dan titik lihat. */
export const TITIK: { nama: string; bagian: string; s: number; mundur: number; geser: number; tinggi: number; depan: number; lihat: number }[] = [
  { nama: "01-pantai-start", bagian: "pantai", s: 8, mundur: 9, geser: 2.5, tinggi: 4.2, depan: 14, lihat: 2.4 },
  { nama: "02-pantai-tengah", bagian: "pantai", s: 66, mundur: 7, geser: -3, tinggi: 3.2, depan: 16, lihat: 2 },
  { nama: "03-pantai-ke-dermaga", bagian: "pantai", s: 116, mundur: 8, geser: 3.5, tinggi: 5, depan: 18, lihat: 1.6 },
  { nama: "04-dermaga", bagian: "dermaga", s: 214, mundur: 8, geser: 0, tinggi: 4, depan: 16, lihat: 1.8 },
  { nama: "05-hutan-cabang", bagian: "hutan", s: 340, mundur: 9, geser: 0, tinggi: 5, depan: 16, lihat: 1.5 },
  { nama: "06-hutan-tengah", bagian: "hutan", s: 430, mundur: 8, geser: 0, tinggi: 4, depan: 16, lihat: 1.8 },
  { nama: "07-goa", bagian: "goa", s: 590, mundur: 7, geser: 0, tinggi: 3.4, depan: 16, lihat: 1.8 },
  { nama: "08-tebing", bagian: "tebing", s: 672, mundur: 9, geser: 0, tinggi: 5, depan: 24, lihat: 4 },
  { nama: "09-kampung", bagian: "kampung", s: 822, mundur: 8, geser: 0, tinggi: 4, depan: 16, lihat: 1.8 },
  { nama: "10-sirip", bagian: "sirip", s: 1010, mundur: 8, geser: 0, tinggi: 4, depan: 18, lihat: 1.8 },
];
