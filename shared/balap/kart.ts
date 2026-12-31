import { type Jalur, type Proyeksi, putarMaks, selisihSudut } from "./jalur";
import { MEDAN, type Medan } from "./lintasan";

export const DT = 1 / 60;
export interface Setir { gas: number; rem: boolean; belok: number; drift: boolean; /** Gas otomatis di HP. Start cepat memakai tombol drift. */ otomatis?: boolean; /** Tombol item ditekan pada langkah ini. */ item?: boolean; /** Tombol jurus ditekan pada langkah ini. */ jurus?: boolean }
export type Kejadian = { jenis: "bentur"; kuat: number } | { jenis: "boost"; tingkat: 1 | 2 | 3 } | { jenis: "drift" } | { jenis: "pulih" }
  | { jenis: "lepas" } | { jenis: "mendarat"; kuat: number; gaya: boolean } | { jenis: "gaya" } | { jenis: "cemplung" } | { jenis: "pantul" } | { jenis: "raksasa" };

/** Satu kart. Model arcade: arah hadap dan arah laju dipisah, bedanya itulah yang terasa sebagai selip. */
export interface Kart {
  x: number;
  y: number;
  z: number;
  arah: number;
  vx: number;
  vy: number;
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
  medan: Medan;
  /** Sedang terbang. */
  udara: boolean;
  lamaUdara: number;
  /** Detik sejak tombol drift terakhir ditekan. */
  sejakTekan: number;
  gaya: boolean;
  /** Sisa waktu diangkat burung camar. */
  camar: number;
  dariCamar: [number, number, number];
  /** Berputar karena kena serangan, lalu kebal. */
  pusing: number;
  kebal: number;
  /** Pengaruh sementara dari item dan rintangan. */
  licin: number;
  lambat: number;
  lambatKali: number;
  /** Belok lebih berat, misalnya saat Sambal. */
  kaku: number;
  /** Belok lebih tajam tanpa kehilangan laju, dari jurus. */
  lincah: number;
  lincahKali: number;
  /** Melayang di atas karpet: medan lambat dan jebakan tidak terasa. */
  melayang: number;
  /** Terdorong ke samping (m/s, positif ke kanan jalan), mulai setelah `geserTunda` detik. */
  geser: number;
  geserSisa: number;
  geserTunda: number;
  /** Cabang yang sedang tertutup air, satu bit per nomor ruas. */
  larang: number;
  /** Terangkatnya sirip: 0 rebah, 1 penuh. */
  sirip: number;
}
export function kartBaru(j: Jalur, s: number, d: number): Kart {
  const p = j.titik(s, d);
  return {
    x: p.x, y: p.y, z: p.z, arah: p.arah, vx: 0, vy: 0, vz: 0, setir: 0, drift: 0, isiDrift: 0, boost: 0, boostKali: 1, selip: 0, tempel: 0, macet: 0, tombolDrift: false, diArea: false,
    di: j.proyeksi(p.x, p.z), medan: "aspal", udara: false, lamaUdara: 0, sejakTekan: 9, gaya: false, camar: 0, dariCamar: [0, 0, 0], pusing: 0, kebal: 0, licin: 0, lambat: 0, lambatKali: 1, kaku: 0,
    lincah: 0, lincahKali: 1, melayang: 0, geser: 0, geserSisa: 0, geserTunda: 0, larang: 0, sirip: 0,
  };
}
export const laju = (k: Kart) => k.vx * Math.cos(k.arah) + k.vz * Math.sin(k.arah);
export const tingkatDrift = (k: Kart, j: Jalur): 0 | 1 | 2 => (k.drift === 0 || k.isiDrift < j.T.driftKecil ? 0 : k.isiDrift < j.T.driftBesar ? 1 : 2);

export function beriBoost(k: Kart, kali: number, lama: number) {
  k.boostKali = k.boost > 0 ? Math.max(k.boostKali, kali) : kali;
  k.boost = Math.max(k.boost, lama);
}
export function perlambat(k: Kart, kali: number, lama: number) {
  k.lambatKali = k.lambat > 0 ? Math.min(k.lambatKali, kali) : kali;
  k.lambat = Math.max(k.lambat, lama);
}
/** Tambahan tinggi jalan di atas sirip yang terangkat. */
export function tinggiSirip(j: Jalur, p: Proyeksi, naik: number) {
  const s = j.data.babak?.sirip;
  if (!s || naik <= 0 || p.r !== 0 || p.s <= s.dari || p.s > s.bibir) return 0;
  return s.tinggi * ((p.s - s.dari) / (s.bibir - s.dari)) ** 1.6 * naik;
}
/** Kemiringan tambahannya, untuk gambar kart dan kamera. */
export function lerengSirip(j: Jalur, p: Proyeksi, naik: number) {
  const s = j.data.babak?.sirip;
  if (!s || naik <= 0 || p.r !== 0 || p.s <= s.dari || p.s > s.bibir) return 0;
  return ((s.tinggi * 1.6) / (s.bibir - s.dari)) * ((p.s - s.dari) / (s.bibir - s.dari)) ** 0.6 * naik;
}
/** Tinggi tanah di bawah kart, termasuk siripnya. null kalau tidak ada tanah. */
export function tanahKart(k: Kart, j: Jalur) { const t = j.tanah(k.di); return t === null ? null : t + tinggiSirip(j, k.di, k.sirip); }
/** Tempat kembali: tengah jalan, tidak di dalam celah atau tepat di depannya. */
function tempatPulih(k: Kart, j: Jalur) {
  const u = j.semua[k.di.r]!;
  let s = k.di.s;
  for (const l of u.lompat) if (s > l.di - 22 && s < l.di + l.celah + 3) s = Math.max(0, l.di - 40);
  return { r: k.di.r, s, ...u.titik(s, 0) };
}
/** Kembali ke tengah lintasan, menghadap ke depan. */
export function pulihkan(k: Kart, j: Jalur, v = 3) {
  const p = tempatPulih(k, j);
  Object.assign(k, { x: p.x, y: p.y, z: p.z, arah: p.arah, vx: Math.cos(p.arah) * v, vy: 0, vz: Math.sin(p.arah) * v, setir: 0, drift: 0, isiDrift: 0, boost: 0, selip: 0, macet: 0, udara: false, gaya: false, pusing: 0 });
  k.di = { r: p.r, i: p.i, s: p.s, d: 0, maju: j.maju(p.r, p.s) };
}

/** Permukaan di posisi ini. `ombak` adalah hasil dari luar, misalnya air laut yang naik ke pantai. */
export function medanDi(j: Jalur, p: Proyeksi): Medan {
  const u = j.semua[p.r]!;
  const b = u.bagian[p.i]!;
  return Math.abs(p.d) > u.setengah[p.i]! + 0.3 ? b.bahu : b.medan;
}

/** Maju satu langkah 1/60 detik. */
export function langkahKart(k: Kart, masuk: Setir, j: Jalur, kejadian: Kejadian[] = [], medanLuar: Medan | null = null) {
  const T = j.T;
  const dt = DT;
  if (k.kebal > 0) k.kebal -= dt;
  if (k.licin > 0) k.licin -= dt;
  if (k.lambat > 0) k.lambat -= dt;
  if (k.kaku > 0) k.kaku -= dt;
  if (k.lincah > 0) k.lincah -= dt;
  if (k.melayang > 0) k.melayang -= dt;
  k.sejakTekan = masuk.drift && !k.tombolDrift ? 0 : k.sejakTekan + dt;
  k.tombolDrift = masuk.drift;

  if (k.camar > 0) {
    k.camar -= dt;
    const p = tempatPulih(k, j);
    const f = 1 - Math.max(0, k.camar) / T.camar;
    const h = f * f * (3 - 2 * f);
    k.x = k.dariCamar[0] + (p.x - k.dariCamar[0]) * h;
    k.z = k.dariCamar[2] + (p.z - k.dariCamar[2]) * h;
    k.y = k.dariCamar[1] + (p.y - k.dariCamar[1]) * h + Math.sin(f * Math.PI) * 5;
    k.arah += selisihSudut(p.arah, k.arah) * Math.min(1, dt * 6);
    k.vx = k.vz = k.vy = 0;
    if (k.camar <= 0) { pulihkan(k, j, 15); k.kebal = Math.max(k.kebal, 1.5); }
    return;
  }

  const i: Setir = k.pusing > 0 ? { gas: 0, rem: false, belok: 0, drift: false } : masuk;
  if (k.pusing > 0) k.pusing -= dt;
  let c = Math.cos(k.arah);
  let s = Math.sin(k.arah);
  let maju = k.vx * c + k.vz * s;
  let samping = -k.vx * s + k.vz * c;
  const belok = Math.min(1, Math.max(-1, i.belok)) * (k.kaku > 0 ? 0.72 : 1);
  const gas = k.selip > 0 ? 0.25 : Math.min(1, Math.max(0, i.gas));
  const ruas = j.semua[k.di.r]!;

  const cepat = Math.abs(belok) < Math.abs(k.setir) || belok * k.setir < 0 ? T.setirBalik : T.setir;
  k.setir += Math.min(cepat * dt, Math.max(-cepat * dt, belok - k.setir));
  k.medan = k.melayang > 0 ? "aspal" : medanLuar ?? medanDi(j, k.di);
  const medan = MEDAN[k.medan];

  // Drift: ditahan sambil belok, dilepas untuk melesat.
  if (!k.udara && i.drift && k.drift === 0 && Math.abs(belok) > 0.25 && maju > T.driftMin && Math.abs(k.di.d) < ruas.tembok[k.di.i]! - 1) {
    k.drift = Math.sign(belok);
    k.isiDrift = 0;
    kejadian.push({ jenis: "drift" });
  }
  if (k.drift !== 0) {
    k.isiDrift += dt * (0.8 + 0.35 * Math.max(0, belok * k.drift)) * medan.drift;
    if (k.udara || !i.drift || maju < T.driftMin * 0.75) {
      const t = tingkatDrift(k, j);
      if (maju >= T.driftMin * 0.75 && t === 1) { beriBoost(k, T.boostKecil, T.boostKecilLama); kejadian.push({ jenis: "boost", tingkat: 1 }); }
      if (maju >= T.driftMin * 0.75 && t === 2) { beriBoost(k, T.boostBesar, T.boostBesarLama); kejadian.push({ jenis: "boost", tingkat: 2 }); }
      k.drift = 0;
      k.isiDrift = 0;
    }
  }

  const putar = k.drift !== 0 ? k.drift * (T.driftPutar + T.driftAtur * k.setir * k.drift) : k.setir * putarMaks(Math.abs(maju), T) * (k.lincah > 0 ? k.lincahKali : 1) * Math.min(1, Math.abs(maju) / 3) * (maju < -0.3 ? -1 : 1);
  k.arah += putar * dt * (k.udara ? T.belokUdara : 1);

  if (k.boost > 0) k.boost -= dt;
  if (!k.udara) {
    // Gas, rem, dan batas kecepatan.
    const boost = k.boost > 0 ? k.boostKali : 1;
    const rugi = k.lincah > 0 ? 1 : 1 - (k.drift !== 0 ? T.driftRugi : T.rugiBelok * k.setir * k.setir * Math.min(1, Math.abs(maju) / 12));
    // Boost menolong di medan lambat, tapi tidak menghapus hukumannya.
    const jalan = k.medan === "rumput" ? T.rumput * (boost > 1 ? 1.35 : 1) : boost > 1 ? medan.laju + (1 - medan.laju) * 0.4 : medan.laju;
    const maks = T.kecepatanMaks * gas * boost * rugi * jalan * (k.lambat > 0 ? k.lambatKali : 1) * (k.tempel >= T.tempelWaktu ? 1 + T.tempelTambah : 1);
    const a = Math.LN10 / T.waktu90;
    if (k.pusing > 0) maju -= maju * 1.5 * dt;
    else if (i.rem) maju = maju > 0.2 ? Math.max(0, maju - T.rem * dt) : Math.max(-T.mundurMaks, maju - 7 * dt);
    else if (gas > 0) maju += (maks - maju) * (maju < maks ? a * (boost > 1 ? T.boostDorong : 1) : jalan < 1 ? 2.8 : 1.3) * dt;
    else maju -= maju * T.lepasGas * dt;
    maju -= ruas.lereng[k.di.i]! * 5 * dt;
    const cengkeram = k.licin > 0 ? 1.4 : k.lincah > 0 && k.drift === 0 ? T.cengkeram * 1.8 : k.drift !== 0 ? T.driftCengkeram : k.selip > 0 ? 2 : T.cengkeram;
    samping *= Math.exp(-cengkeram * dt);
  }
  if (k.selip > 0) k.selip -= dt;

  // Kecepatan lama tidak ikut berputar, jadi selip muncul dengan sendirinya.
  k.vx = maju * c - samping * s;
  k.vz = maju * s + samping * c;
  k.x += k.vx * dt;
  k.z += k.vz * dt;
  const tadi = k.di;
  if (k.geserTunda > 0) k.geserTunda -= dt;
  else if (k.geserSisa > 0) {
    const g = k.geser * Math.min(1, k.geserSisa / 0.3) * dt;
    k.x -= ruas.tz[tadi.i]! * g;
    k.z += ruas.tx[tadi.i]! * g;
    k.geserSisa -= dt;
  }
  k.di = j.proyeksi(k.x, k.z, k.di, k.larang);

  // Bibir ramp: lama terbang ditentukan data lintasan, jadi sama di semua kecepatan dan fps.
  if (!k.udara && k.di.r === tadi.r) {
    for (const l of ruas.lompat) {
      if (tadi.s > l.di || k.di.s <= l.di || k.di.s - tadi.s > 5) continue;
      k.udara = true;
      k.lamaUdara = 0;
      k.vy = l.vy;
      k.y = ruas.tinggi(l.di);
      kejadian.push({ jenis: l.jamur ? "pantul" : "lepas" });
    }
  }
  // Bibir sirip: ramp raksasa. Arahnya diluruskan ke jalan di depannya, jadi selalu mendarat di jalan.
  const sr = j.data.babak?.sirip;
  if (!k.udara && sr && k.sirip > 0.3 && tadi.r === 0 && k.di.r === 0 && tadi.s <= sr.bibir && k.di.s > sr.bibir && k.di.s - tadi.s < 5) {
    k.udara = true;
    k.lamaUdara = 0;
    k.vy = sr.vy * k.sirip;
    k.y = j.tinggi(sr.bibir) + sr.tinggi * k.sirip;
    const p = j.titik(sr.bibir + 58, k.di.d * 0.6);
    const v = Math.hypot(k.vx, k.vz);
    const kini = Math.atan2(k.vz, k.vx);
    const beda = selisihSudut(Math.atan2(p.z - k.z, p.x - k.x), kini) * 0.85;
    if (v > 4 && Math.abs(beda) < 1) { k.vx = Math.cos(kini + beda) * v; k.vz = Math.sin(kini + beda) * v; k.arah += beda; }
    kejadian.push({ jenis: "lepas" }, { jenis: "raksasa" });
  }
  if (k.udara) terbang(k, j, kejadian);
  else {
    const tanah = tanahKart(k, j);
    if (tanah === null) { k.udara = true; k.lamaUdara = 0.5; k.vy = Math.min(0, k.vy); } else {
      // Undakan ke bawah yang tajam membuat kart terbang sebentar.
      if (k.y - tanah > 0.7) { k.udara = true; k.lamaUdara = 0.3; k.vy = 0; } else { k.y = tanah; k.vy = j.semua[k.di.r]!.lereng[k.di.i]! * maju; }
    }
  }

  tahanTembok(k, j, kejadian);

  // Area boost. Yang punya `dorong` menjamin kecepatan cukup untuk loncatan wajib.
  let area = false;
  const u = j.semua[k.di.r]!;
  if (!k.udara) for (const b of u.boost) {
    if (k.di.s < b.di || k.di.s > b.di + b.panjang || Math.abs(k.di.d - b.geser) > (b.lebar ?? 1.9)) continue;
    area = true;
    if (b.dorong) {
      const v = k.vx * u.tx[k.di.i]! + k.vz * u.tz[k.di.i]!;
      if (v >= 0 && v < b.dorong && k.pusing <= 0) { const beda = b.dorong - v; k.vx += u.tx[k.di.i]! * beda; k.vz += u.tz[k.di.i]! * beda; }
    }
  }
  if (area && !k.diArea) { beriBoost(k, T.boostArea, T.boostAreaLama); kejadian.push({ jenis: "boost", tingkat: 3 }); }
  k.diArea = area;

  k.macet = (gas > 0.2 || i.rem) && k.pusing <= 0 && !k.udara && Math.hypot(k.vx, k.vz) < 1.4 ? k.macet + dt : 0;
  if (k.macet > T.macet) { pulihkan(k, j); kejadian.push({ jenis: "pulih" }); }
}

/** Lempar kart ke atas, misalnya karena geiser. */
export function lontarkan(k: Kart, vy: number) {
  if (k.camar > 0) return;
  k.udara = true;
  k.lamaUdara = 0;
  k.vy = vy;
}

function terbang(k: Kart, j: Jalur, kejadian: Kejadian[]) {
  const T = j.T;
  k.lamaUdara += DT;
  k.vy -= T.gravitasi * DT;
  k.y += k.vy * DT;
  if (!k.gaya && k.lamaUdara < T.gayaJendela && k.sejakTekan < T.gayaJendela) { k.gaya = true; kejadian.push({ jenis: "gaya" }); }
  const tanah = tanahKart(k, j);
  // Sirip bisa sedang naik tepat di bawah kart yang melayang, jadi di atasnya selalu dianggap mendarat.
  const diSirip = tinggiSirip(j, k.di, k.sirip) > 0;
  if (tanah !== null && k.y <= tanah && (diSirip || (k.y > tanah - 1.6 && k.vy <= 0))) {
    k.y = tanah;
    k.udara = false;
    const kuat = Math.min(1, -k.vy / 11);
    const miring = Math.abs(selisihSudut(Math.atan2(k.vz, k.vx), k.arah));
    if (k.gaya && miring < 0.35) beriBoost(k, T.gayaBoost, T.gayaBoostLama);
    if (miring > 0.5) { k.vx *= 0.92; k.vz *= 0.92; }
    kejadian.push({ jenis: "mendarat", kuat, gaya: k.gaya && miring < 0.35 });
    k.gaya = false;
    k.vy = 0;
  } else if (k.y < j.data.air - 0.4 || (tanah !== null && k.y <= tanah - 1.6)) {
    k.camar = T.camar;
    k.dariCamar = [k.x, k.y, k.z];
    k.udara = k.gaya = false;
    k.drift = k.isiDrift = k.boost = 0;
    kejadian.push({ jenis: "cemplung" });
  }
}

/** Pembatas: meluncur di sepanjang tembok, tidak berhenti mendadak. */
function tahanTembok(k: Kart, j: Jalur, kejadian: Kejadian[]) {
  const u = j.semua[k.di.r]!;
  const batas = u.tembok[k.di.i]! - 0.9;
  if (Math.abs(k.di.d) <= batas || !u.bagian[k.di.i]!.pagar) return;
  const sisi = Math.sign(k.di.d);
  const tx = u.tx[k.di.i]!;
  const tz = u.tz[k.di.i]!;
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
  const rem = Math.exp(-j.T.tembokGesek * DT);
  k.vx *= rem;
  k.vz *= rem;
  // Hidung kart diluruskan pelan ke arah lintasan.
  const searah = Math.cos(k.arah) * tx + Math.sin(k.arah) * tz >= 0 ? 1 : -1;
  k.arah += selisihSudut(Math.atan2(tz * searah, tx * searah), k.arah) * Math.min(1, 3.5 * DT);
  k.di = j.proyeksi(k.x, k.z, k.di, k.larang);
}
