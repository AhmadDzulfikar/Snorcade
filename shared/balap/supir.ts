import { type Jalur, selisihSudut } from "./jalur";
import { type Kart, laju, type Setir, tingkatDrift } from "./kart";
import { TUNING as T } from "./tuning";

export type Tingkat = 0 | 1 | 2;
/** Generator acak kecil yang bisa diulang dari seed. */
export function acakDari(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Sifat {
  id: string;
  nama: string;
  hewan: string;
  warna: string;
  /** Seberapa berani di tikungan. */ tikung: number;
  /** Seberapa dalam menginjak gas di jalan lurus. */ lurus: number;
  /** Goyang dari garis balap, dalam meter. */ goyang: number;
  /** Melebar keluar tikungan. */ lebar: number;
  /** Suka menutup jalan. */ tutup: number;
  /** Reaksi saat lampu start, dalam detik. */ reaksi: number;
  /** Tambahan gas di lap terakhir. */ akhir: number;
}
export const LAWAN: readonly Sifat[] = [
  { id: "oyen", nama: "Oyen", hewan: "kucing", warna: "#F08A3C", tikung: 1.05, lurus: 1, goyang: 0.7, lebar: 1.3, tutup: 0, reaksi: 0.1, akhir: 0 },
  { id: "bebi", nama: "Bebi", hewan: "bebek", warna: "#F6B73C", tikung: 0.99, lurus: 0.985, goyang: 0.15, lebar: 0, tutup: 0, reaksi: 0.2, akhir: 0 },
  { id: "joni", nama: "Kambing Joni", hewan: "kambing", warna: "#FFFDF6", tikung: 0.97, lurus: 0.99, goyang: 0.3, lebar: 0.2, tutup: 1, reaksi: 0.22, akhir: 0 },
  { id: "tapi", nama: "Tapi", hewan: "tapir", warna: "#4F6470", tikung: 0.98, lurus: 0.965, goyang: 0.3, lebar: 0.2, tutup: 0, reaksi: 0.75, akhir: 0.045 },
  { id: "cici", nama: "Cici", hewan: "cicak", warna: "#8FD3B6", tikung: 1.1, lurus: 0.945, goyang: 0.25, lebar: 0, tutup: 0, reaksi: 0.15, akhir: 0 },
];
/** Beda tingkat hanya di keputusan: gas, keberanian, drift, dan kesalahan. Fisikanya sama persis. */
export const TINGKAT_BOT = [
  { gas: 0.83, tikung: 0.85, drift: 0, salah: 1.8, kejar: 0.02 },
  { gas: 0.89, tikung: 0.94, drift: 0.45, salah: 1, kejar: 0.02 },
  { gas: 1, tikung: 1.03, drift: 0.92, salah: 0.45, kejar: 0 },
] as const;
const NETRAL: Sifat = { id: "netral", nama: "Autopilot", hewan: "", warna: "", tikung: 0.96, lurus: 0.96, goyang: 0.2, lebar: 0, tutup: 0, reaksi: 0.25, akhir: 0 };

/**
 * "Hari baik" dan "hari buruk" tiap bot, diacak per balapan. Dua atau tiga bot jadi rival dekat,
 * sisanya tertinggal wajar, jadi barisan finish tidak menumpuk.
 */
const SEBARAN = [[1, 0.985, 0.955, 0.915, 0.88], [1, 0.992, 0.975, 0.925, 0.895], [1, 0.997, 0.988, 0.965, 0.945]] as const;
export function bentukBot(seed: number, tingkat: Tingkat): number[] {
  const rnd = acakDari(seed ^ 0x5bd1e995);
  return [...SEBARAN[tingkat]].map((v) => [rnd(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
}

export interface Tetangga { kart: Kart; /** Jarak di depan (positif) atau di belakang (negatif). */ jarak: number }

export class Supir {
  private geser = 0;
  private fase: number;
  private tikungan = -1;
  private mauDrift = false;
  private drift = false;
  private lengah = 0;

  constructor(readonly sifat: Sifat = NETRAL, private tingkat: Tingkat = 1, private rnd: () => number = Math.random, private bentuk = 1) {
    this.fase = rnd() * 100;
  }

  /** `kejar` dari -1 (di depan pemain) sampai 1 (jauh di belakang pemain). */
  putuskan(k: Kart, j: Jalur, dt: number, tetangga: readonly Tetangga[], kejar: number, lapAkhir: boolean): Setir {
    const s = this.sifat;
    const t = TINGKAT_BOT[this.tingkat];
    const v = Math.max(0, laju(k));
    this.fase += dt;
    if (this.lengah > 0) this.lengah -= dt;
    else if (this.rnd() < dt * 0.035 * t.salah) this.lengah = 0.35 + this.rnd() * 0.5;

    // Pilih sisi: hindari yang di depan, dan kadang tutup jalan yang di belakang.
    let sasaran = 0;
    for (const n of tetangga) {
      const beda = n.kart.di.d - k.di.d;
      const dekat = v - laju(n.kart);
      if (n.jarak > 0 && n.jarak < 4 + v * 0.45 && Math.abs(beda) < 2.3 && dekat > -1.5) {
        // Ke sisi yang lebih kosong.
        const kanan = j.data.setengah - 1 - n.kart.di.d;
        const kiri = n.kart.di.d + j.data.setengah - 1;
        sasaran = n.kart.di.d + (kanan > kiri ? 2.5 : -2.5) - this.garisDi(j, k.di.s);
      } else if (s.tutup && n.jarak < -1.5 && n.jarak > -8 && Math.abs(beda) < 4) {
        sasaran = (n.kart.di.d - this.garisDi(j, k.di.s)) * 0.55 * s.tutup;
      }
    }
    this.geser += Math.min(3.2 * dt, Math.max(-3.2 * dt, sasaran - this.geser));

    const lihat = 4.5 + v * 0.4;
    const sLihat = k.di.s + lihat;
    const i = j.indeks(sLihat);
    const lk = j.lengkungGaris[i]!;
    const batas = j.data.setengah - 0.9;
    const goyang = Math.sin(this.fase * 0.7) * s.goyang * t.salah + Math.sin(this.fase * 0.23 + 2) * 0.4;
    // Melebar: keluar ke sisi luar tikungan.
    const melebar = -Math.sign(lk) * Math.min(1, Math.abs(lk) * 22) * s.lebar * t.salah * 0.8;
    const d = Math.min(batas, Math.max(-batas, this.garisDi(j, sLihat) + this.geser + goyang + melebar));
    const p = j.titik(sLihat, d);
    const hadap = v > 3 ? Math.atan2(k.vz, k.vx) : k.arah;
    const sudut = selisihSudut(Math.atan2(p.z - k.z, p.x - k.x), k.drift !== 0 ? hadap : k.arah);

    // Kecepatan aman di titik terdekat ke depan.
    let aman = Infinity;
    for (let m = 1; m < 12; m += 2) aman = Math.min(aman, j.aman[j.ke(k.di.i + m)]!);
    aman *= s.tikung * t.tikung * (0.5 + this.bentuk / 2) * (k.drift !== 0 ? 1.18 : 1) * (this.lengah > 0 ? 1.12 : 1);

    // Drift di tikungan yang cukup panjang. Diputuskan sekali per tikungan.
    let tajam = 0;
    for (let m = 4; m < 22; m += 3) tajam += j.lengkungGaris[j.ke(k.di.i + m)]!;
    tajam /= 6;
    if (Math.abs(tajam) > 1 / 26) {
      if (this.tikungan !== Math.sign(tajam)) { this.tikungan = Math.sign(tajam); this.mauDrift = this.rnd() < t.drift; }
    } else if (Math.abs(tajam) < 1 / 60) this.tikungan = 0;
    if (!this.drift) this.drift = this.mauDrift && Math.abs(tajam) > 1 / 26 && v > T.driftMin + 1.5 && Math.sign(sudut) === Math.sign(tajam) && Math.abs(sudut) > 0.1;
    else if (k.drift !== 0 && (sudut * k.drift < -0.22 || (Math.abs(tajam) < 1 / 45 && tingkatDrift(k) > 0) || Math.abs(k.di.d) > j.data.setengah + 0.6)) { this.drift = false; this.mauDrift = false; }
    else if (k.drift === 0 && v < T.driftMin) this.drift = false;

    const gasLurus = Math.min(1, s.lurus * t.gas * this.bentuk * (1 + t.kejar * Math.max(-1, Math.min(1, kejar))) + (lapAkhir ? s.akhir : 0));
    const lebih = v - aman;
    return {
      gas: lebih > 0.4 ? 0 : gasLurus,
      rem: lebih > 1.6,
      belok: Math.max(-1, Math.min(1, sudut * (k.drift !== 0 ? 3.4 : 2.9))),
      drift: this.drift,
    };
  }
  private garisDi(j: Jalur, s: number) { return j.garis[j.indeks(s)]!; }
}
