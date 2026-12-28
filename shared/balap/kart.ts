import { type Jalur, type Proyeksi, putarMaks, selisihSudut } from "./jalur";
import { TUNING as T } from "./tuning";

export const DT = 1 / 60;
export interface Setir { gas: number; rem: boolean; belok: number; drift: boolean; /** Gas otomatis di HP. Start cepat memakai tombol drift. */ otomatis?: boolean }
export type Kejadian = { jenis: "bentur"; kuat: number } | { jenis: "boost"; tingkat: 1 | 2 | 3 } | { jenis: "drift" } | { jenis: "pulih" };

/** Satu go-kart. Model arcade: arah hadap dan arah laju dipisah, bedanya itulah yang terasa sebagai selip. */
export interface Kart {
  x: number;
  z: number;
  arah: number;
  vx: number;
  vz: number;
  setir: number;
  /** 0 tidak drift, 1 ke kanan, -1 ke kiri. */
  drift: number;
  isiDrift: number;
  boost: number;
  boostKali: number;
  selip: number;
  tempel: number;
  macet: number;
  tombolDrift: boolean;
  diArea: boolean;
  di: Proyeksi;
}
export function kartBaru(j: Jalur, s: number, d: number): Kart {
  const p = j.titik(s, d);
  return { x: p.x, z: p.z, arah: p.arah, vx: 0, vz: 0, setir: 0, drift: 0, isiDrift: 0, boost: 0, boostKali: 1, selip: 0, tempel: 0, macet: 0, tombolDrift: false, diArea: false, di: j.proyeksi(p.x, p.z) };
}
export const laju = (k: Kart) => k.vx * Math.cos(k.arah) + k.vz * Math.sin(k.arah);
export const tingkatDrift = (k: Kart): 0 | 1 | 2 => (k.drift === 0 || k.isiDrift < T.driftKecil ? 0 : k.isiDrift < T.driftBesar ? 1 : 2);

export function beriBoost(k: Kart, kali: number, lama: number) {
  k.boostKali = k.boost > 0 ? Math.max(k.boostKali, kali) : kali;
  k.boost = Math.max(k.boost, lama);
}
/** Kembali ke tengah lintasan, menghadap ke depan. */
export function pulihkan(k: Kart, j: Jalur) {
  const p = j.titik(k.di.s, 0);
  Object.assign(k, { x: p.x, z: p.z, arah: p.arah, vx: Math.cos(p.arah) * 3, vz: Math.sin(p.arah) * 3, setir: 0, drift: 0, isiDrift: 0, boost: 0, selip: 0, macet: 0 });
  k.di = j.proyeksi(k.x, k.z, k.di.i);
}

/** Maju satu langkah 1/60 detik. */
export function langkahKart(k: Kart, i: Setir, j: Jalur, kejadian: Kejadian[] = []) {
  const dt = DT;
  let c = Math.cos(k.arah);
  let s = Math.sin(k.arah);
  let maju = k.vx * c + k.vz * s;
  let samping = -k.vx * s + k.vz * c;
  const belok = Math.min(1, Math.max(-1, i.belok));
  const gas = k.selip > 0 ? 0.25 : Math.min(1, Math.max(0, i.gas));

  const cepat = Math.abs(belok) < Math.abs(k.setir) || belok * k.setir < 0 ? T.setirBalik : T.setir;
  k.setir += Math.min(cepat * dt, Math.max(-cepat * dt, belok - k.setir));

  // Drift: ditahan sambil belok, dilepas untuk melesat.
  if (i.drift && k.drift === 0 && Math.abs(belok) > 0.25 && maju > T.driftMin && Math.abs(k.di.d) < j.data.tembok - 1) {
    k.drift = Math.sign(belok);
    k.isiDrift = 0;
    kejadian.push({ jenis: "drift" });
  }
  if (k.drift !== 0) {
    k.isiDrift += dt * (0.8 + 0.35 * Math.max(0, belok * k.drift));
    if (!i.drift || maju < T.driftMin * 0.75) {
      const t = tingkatDrift(k);
      if (!i.drift && t === 1) { beriBoost(k, T.boostKecil, T.boostKecilLama); kejadian.push({ jenis: "boost", tingkat: 1 }); }
      if (!i.drift && t === 2) { beriBoost(k, T.boostBesar, T.boostBesarLama); kejadian.push({ jenis: "boost", tingkat: 2 }); }
      k.drift = 0;
      k.isiDrift = 0;
    }
  }
  k.tombolDrift = i.drift;

  const putar = k.drift !== 0 ? k.drift * (T.driftPutar + T.driftAtur * k.setir * k.drift) : k.setir * putarMaks(Math.abs(maju)) * Math.min(1, Math.abs(maju) / 3) * (maju < -0.3 ? -1 : 1);
  k.arah += putar * dt;

  // Gas, rem, dan batas kecepatan.
  const rumput = Math.abs(k.di.d) > j.data.setengah + 0.3;
  if (k.boost > 0) k.boost -= dt;
  const boost = k.boost > 0 ? k.boostKali : 1;
  const rugi = 1 - (k.drift !== 0 ? T.driftRugi : T.rugiBelok * k.setir * k.setir * Math.min(1, Math.abs(maju) / 12));
  // Boost tetap menolong di rumput, tapi tidak menghapus hukumannya.
  const maks = T.kecepatanMaks * gas * boost * rugi * (rumput ? T.rumput * (boost > 1 ? 1.35 : 1) : 1) * (k.tempel >= T.tempelWaktu ? 1 + T.tempelTambah : 1);
  const a = Math.LN10 / T.waktu90;
  if (i.rem) maju = maju > 0.2 ? Math.max(0, maju - T.rem * dt) : Math.max(-T.mundurMaks, maju - 7 * dt);
  else if (gas > 0) maju += (maks - maju) * (maju < maks ? a * (boost > 1 ? T.boostDorong : 1) : rumput ? 2.8 : 1.3) * dt;
  else maju -= maju * T.lepasGas * dt;
  samping *= Math.exp(-(k.drift !== 0 ? T.driftCengkeram : k.selip > 0 ? 2 : T.cengkeram) * dt);
  if (k.selip > 0) k.selip -= dt;

  // Kecepatan lama tidak ikut berputar, jadi selip muncul dengan sendirinya.
  const vx = maju * c - samping * s;
  const vz = maju * s + samping * c;
  c = Math.cos(k.arah);
  s = Math.sin(k.arah);
  k.vx = vx;
  k.vz = vz;
  k.x += vx * dt;
  k.z += vz * dt;
  k.di = j.proyeksi(k.x, k.z, k.di.i);

  // Pembatas: meluncur di sepanjang tembok, tidak berhenti mendadak.
  const batas = j.data.tembok - 0.9;
  if (Math.abs(k.di.d) > batas) {
    const sisi = Math.sign(k.di.d);
    const tx = j.tx[k.di.i]!;
    const tz = j.tz[k.di.i]!;
    const nx = -tz * sisi;
    const nz = tx * sisi;
    const lebih = Math.abs(k.di.d) - batas;
    k.x -= nx * lebih;
    k.z -= nz * lebih;
    const keluar = k.vx * nx + k.vz * nz;
    if (keluar > 0) {
      const sisa = 1 - Math.min(0.45, keluar * 0.045);
      k.vx = (k.vx - nx * keluar * 1.15) * sisa;
      k.vz = (k.vz - nz * keluar * 1.15) * sisa;
      if (keluar > 1.5) { kejadian.push({ jenis: "bentur", kuat: Math.min(1, keluar / 9) }); k.drift = 0; k.isiDrift = 0; }
    }
    const rem = Math.exp(-T.tembokGesek * dt);
    k.vx *= rem;
    k.vz *= rem;
    // Hidung kart diluruskan pelan ke arah lintasan.
    const searah = Math.cos(k.arah) * tx + Math.sin(k.arah) * tz >= 0 ? 1 : -1;
    k.arah += selisihSudut(Math.atan2(tz * searah, tx * searah), k.arah) * Math.min(1, 3.5 * dt);
    k.di = j.proyeksi(k.x, k.z, k.di.i);
  }

  // Area boost.
  const area = j.data.boost.some((b) => { const mulai = b.di * j.panjang; return k.di.s >= mulai && k.di.s <= mulai + b.panjang && Math.abs(k.di.d - b.geser) < 1.9; });
  if (area && !k.diArea) { beriBoost(k, T.boostArea, T.boostAreaLama); kejadian.push({ jenis: "boost", tingkat: 3 }); }
  k.diArea = area;

  k.macet = (gas > 0.2 || i.rem) && Math.hypot(k.vx, k.vz) < 1.4 ? k.macet + dt : 0;
  if (k.macet > T.macet) { pulihkan(k, j); kejadian.push({ jenis: "pulih" }); }
}
