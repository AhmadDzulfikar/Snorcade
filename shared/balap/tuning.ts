/**
 * Semua angka rasa mengemudi. Bisa diubah langsung lewat /dev/kart (development).
 * Satuan: meter, detik, radian.
 */
export const TUNING = {
  kecepatanMaks: 20,
  /** Waktu mencapai 90% kecepatan maksimal. */
  waktu90: 2.2,
  rem: 21,
  mundurMaks: 5,
  /** Melambat sendiri saat gas dilepas. */
  lepasGas: 0.55,
  rumput: 0.45,

  /** Kecepatan putar saat pelan dan saat kencang. */
  belokPelan: 2.1,
  belokKencang: 0.92,
  /** Seberapa cepat setir mengikuti tombol. */
  setir: 7,
  setirBalik: 11,
  /** Kecepatan yang hilang saat setir penuh. */
  rugiBelok: 0.13,
  cengkeram: 9,

  driftMin: 9,
  driftPutar: 0.78,
  driftAtur: 0.6,
  driftCengkeram: 4,
  driftRugi: 0.03,
  driftKecil: 0.7,
  driftBesar: 1.5,
  boostKecil: 1.2,
  boostKecilLama: 0.6,
  boostBesar: 1.3,
  boostBesarLama: 1.1,
  boostArea: 1.25,
  boostAreaLama: 0.9,
  /** Dorongan awal saat boost, dalam kelipatan percepatan biasa. */
  boostDorong: 3.4,

  startJendela: 0.28,
  startBoost: 1.22,
  startBoostLama: 0.8,
  startSelip: 0.7,

  tempelJarak: 9,
  tempelWaktu: 1,
  tempelTambah: 0.045,

  tembokGesek: 0.9,
  macet: 2,

  gravitasi: 16,
  /** Belok di udara, dibanding di tanah. */
  belokUdara: 0.22,
  /** Tekan drift sedekat ini (detik) dari bibir ramp untuk bergaya. */
  gayaJendela: 0.3,
  gayaBoost: 1.18,
  gayaBoostLama: 0.7,
  /** Lama burung camar mengangkat kart. */
  camar: 1.5,
};
export type Tuning = typeof TUNING;

/** Pulau Tempurung lebih kencang, jadi setirnya disesuaikan supaya tetap enak. */
export const TUNING_PULAU: Tuning = {
  ...TUNING,
  kecepatanMaks: 28,
  waktu90: 2.4,
  rem: 27,
  belokPelan: 2.05,
  belokKencang: 0.62,
  rugiBelok: 0.17,
  driftMin: 12,
  driftPutar: 0.62,
  driftAtur: 0.5,
  tempelJarak: 15,
  tempelTambah: 0.07,
  boostArea: 1.22,
  boostAreaLama: 0.8,
};
