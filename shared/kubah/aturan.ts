import type { Bunga } from "../barang";
import type { Posisi } from "../protocol";
import { BENDA, DUDUK, MASUK, type TempatDuduk } from "./denah";
import { ISI_TUMPUKAN, SUAPAN } from "./menu";

export interface OrangKubah extends Posisi { duduk: TempatDuduk | null; /** Koneksinya sedang hidup. */ online: boolean }
export interface Piring { makan: number; minum: number; /** Sisa suapan. */ sisa: number; /** Kursi mejanya, 0 kiri dan 1 kanan. */ di: 0 | 1 }
export interface Meja {
  /** Pilihan tiap orang, urut kursi room. Terisi begitu dia memesan. */ pesan: (Piring | null)[];
  /** Jam server saat tudung saji datang dan dibuka. */ datang: number | null;
  /** Yang sedang menyodorkan sendok ke seberang. */ suapin: number | null;
}
/** Dansa berpanah: langkah ke-n jatuh di ketukan yang sama untuk semua laptop, dihitung dari `mulaiAt`. */
export interface Dansa {
  /** Satu orang, atau sepasang. Yang kedua yang diangkat. */ orang: number[];
  /** Tempatnya di lantai. Tetap sama walau pasangan lain selesai. */ tempat: number;
  mulaiAt: number;
  seed: number;
  santai: boolean;
  /** Tidak ada pasangan, jadi garisnya menyambung dari langkah sendiri. */ sendiri: boolean;
  /** Berapa kali garisnya menyambung berturut-turut. */ sambung: number;
  /** Laporan yang sudah masuk per langkah, urut `orang`, sampai semuanya ada. */ lapor: Record<number, (boolean | null)[]>;
}
export interface AjakDansa { dari: number; ke: number; santai: boolean; sampai: number }
/** Semua yang diketahui server. */
export interface RuangKubah {
  /** Urut kursi room. */ orang: (OrangKubah | null)[];
  meja: Meja;
  /** Bunga di vas. Tetap ada sampai room ditutup. */ vas: Bunga[];
  lagu: { n: number; mulaiAt: number } | null;
  ajak: AjakDansa[];
  lantai: Dansa[];
  /** Waltz-nya satu untuk semua pasangan, mulai dari pasangan pertama. */ waltz: number | null;
  /** Paus boleh lewat lagi mulai jam ini. */ paus: number;
  kartu: { tumpukan: number; n: number; giliran: number } | null;
  /** Yang sudah melepas ubur-ubur sejak taman terakhir menyala. */ harapan: boolean[];
  /** 0 Dasar Laut, 1 Puncak Malam. */ pemandangan: number;
  /** Periskopnya boleh diputar lagi mulai jam ini. */ periskop: number;
}
/** Yang dilihat satu orang. Kartu Ngobrol hanya ada di layar yang berhak membacanya. */
export interface Kubah {
  orang: (OrangKubah | null)[];
  meja: Meja;
  vas: Bunga[];
  lagu: { n: number; mulaiAt: number } | null;
  /** Ajakan dari atau untuk orang ini. */ ajakDansa: AjakDansa | null;
  /** Dansa yang diikuti orang ini. */ dansa: Dansa | null;
  /** Semua yang sedang berdansa. */ lantai: Dansa[];
  waltz: number | null;
  kartu: { tumpukan: number; n: number; giliran: number } | null;
  harapan: boolean[];
  pemandangan: number;
  periskop: number;
}
export type AksiKubah =
  | { j: "duduk"; di: TempatDuduk | null }
  | { j: "pesan"; makan: number; minum: number }
  | { j: "suap" } | { j: "suapin" } | { j: "mangap" } | { j: "cheers" } | { j: "bunga" } | { j: "bersihkan" }
  | { j: "lagu"; n: number | null } | { j: "solo"; hewan: number; kali: number }
  | { j: "ajakDansa"; santai: boolean; /** Siapa yang diajak. Kosong: pasangan satu-satunya, atau joget sendiri kalau ramai. */ ke?: number } | { j: "jawabDansa"; v: boolean } | { j: "langkah"; n: number; tepat: boolean } | { j: "berhentiDansa" }
  | { j: "kartu"; tumpukan: number } | { j: "giliran" } | { j: "tutupKartu" }
  | { j: "botol"; teks: string; ke?: number } | { j: "harapan"; teks: string } | { j: "foto" } | { j: "pandang"; n: number }
  | { j: "ucap"; /** 0 mulai, 1 langsung lengkap, 2 tutup. */ f: 0 | 1 | 2 };
/** Hal yang terjadi sekali dan tidak perlu diingat. `untuk` kosong berarti semua yang di dalam. */
export type KejadianKubah =
  | { j: "suap"; s: number } | { j: "disuapin"; dari: number; ke: number } | { j: "angkatGelas"; s: number } | { j: "cheers" } | { j: "samaan" }
  | { j: "bunga"; s: number; bunga: Bunga } | { j: "solo"; hewan: number; kali: number }
  | { j: "sambung"; n: number; kali: number; /** Putaran di 6, diangkat di 12. */ hadiah: "putar" | "angkat" | null; /** Tempat pasangannya. */ di: number; /** Paus ikut lewat. */ paus: boolean } | { j: "terinjak"; n: number; di: number }
  | { j: "botol"; teks: string; dari: number } | { j: "botolLewat"; dari: number; ke: number } | { j: "botolBalik" } | { j: "harapan"; teks: string; dari: number } | { j: "mekar"; sampai: number }
  | { j: "foto"; saat: number; dari: number } | { j: "dansaSelesai" }
  | { j: "ucap"; s: number; f: 0 | 1 | 2 } | { j: "ucapBareng" };
export interface Hasil { k: RuangKubah; jadi: { k: KejadianKubah; /** Hanya untuk kursi ini. */ untuk?: number; /** Untuk semua kecuali kursi-kursi ini. */ kecuali?: number[] }[] }
export interface Bantuan { now: number; acak: () => number; /** Ambil bunga dari tangan pemain, atau null kalau dia tidak membawa bunga. */ ambilBunga: (s: number) => Bunga | null }

export const WAKTU_KUBAH = { /** Dapur. */ masak: 3_200, /** Dua gelas dalam jarak ini berarti cheers. */ cheers: 1_500, ajakan: 12_000, mekar: 10_000, /** Kursi yang ditinggal karena koneksi putus. */ tahan: 60_000, /** Jeda sebelum langkah dansa pertama. */ ancang: 4_200, foto: 3_300, /** Jeda antar kunjungan paus, dan antar putaran periskop, kalau ramai. */ paus: 60_000, periskop: 15_000 };
/** Satu bar waltz, dalam milidetik. Pasangan yang datang belakangan masuk tepat di awal bar. */
export const BAR_WALTZ = 1_200;
export const LANGKAH_DANSA = 36;
export const VAS_MAKS = 7;
const kosong = <T>(n: number, v: T): T[] => Array.from({ length: n }, () => v);
export const kubahBaru = (kursi: number, vas: Bunga[] = []): RuangKubah => ({ orang: kosong(kursi, null), meja: { pesan: kosong(kursi, null), datang: null, suapin: null }, vas, lagu: null, ajak: [], lantai: [], waltz: null, paus: 0, kartu: null, harapan: kosong(kursi, false), pemandangan: 0, periskop: 0 });

const isi = <T>(a: readonly T[], s: number, v: T): T[] => a.map((x, i) => (i === s ? v : x));
/** Siapa saja yang ada di dalam, termasuk yang koneksinya sedang putus. */
export const penghuni = (k: Pick<RuangKubah, "orang">) => k.orang.flatMap((o, i) => (o ? [i] : []));
/** Tiga orang ke atas: ada aturan siapa memakai apa. Berdua, semuanya sama seperti biasa. */
export const kubahRamai = (k: Pick<RuangKubah, "orang">) => penghuni(k).length > 2;
const diMeja = (k: Pick<RuangKubah, "orang">, s: number) => k.orang[s]?.duduk?.startsWith("meja") ?? false;
export const dudukMeja = (k: Pick<RuangKubah, "orang">) => penghuni(k).filter((s) => diMeja(k, s));
/** Teman semeja, atau orang satunya kalau sedang berdua. */
const seberang = (k: RuangKubah, s: number) => dudukMeja(k).find((x) => x !== s) ?? (kubahRamai(k) ? -1 : (penghuni(k).find((x) => x !== s) ?? -1));
const setOrang = (k: RuangKubah, s: number, o: OrangKubah | null): RuangKubah => ({ ...k, orang: isi(k.orang, s, o) });
export const dansaDi = (k: Pick<RuangKubah, "lantai">, s: number) => k.lantai.find((d) => d.orang.includes(s)) ?? null;
/** Yang boleh melihat dan memakai Kartu Ngobrol: berdua siapa saja, ramai hanya yang duduk di meja. */
const pembacaKartu = (k: RuangKubah, s: number) => !kubahRamai(k) || diMeja(k, s);

/** Yang boleh dilihat satu orang. Daftarnya dipotong sampai kursi terakhir yang terisi. */
export function pandangKubah(k: RuangKubah, s: number): Kubah {
  const n = Math.max(2, ...penghuni(k).map((i) => i + 1));
  const { orang, meja, vas, lagu, lantai, waltz, harapan, pemandangan, periskop } = k;
  return {
    orang: orang.slice(0, n), meja: { ...meja, pesan: meja.pesan.slice(0, n) }, vas, lagu, lantai, waltz, harapan: harapan.slice(0, n), pemandangan, periskop,
    ajakDansa: k.ajak.find((a) => a.ke === s) ?? k.ajak.find((a) => a.dari === s) ?? null, dansa: dansaDi(k, s), kartu: pembacaKartu(k, s) ? k.kartu : null,
  };
}

/** Selesai berdansa. Lagu sebelumnya balik lagi setelah lantainya kosong. */
function hentikan(k: RuangKubah, yang: (d: Dansa) => boolean, now: number): RuangKubah {
  if (!k.lantai.some(yang)) return k;
  const lantai = k.lantai.filter((d) => !yang(d));
  if (lantai.length) return { ...k, lantai };
  // Lagu yang dipilih selama dansa baru mulai sekarang.
  return { ...k, lantai, waltz: null, lagu: k.lagu && k.lagu.mulaiAt > now ? { ...k.lagu, mulaiAt: now + 700 } : k.lagu };
}
const tanpaAjakan = (k: RuangKubah, s: number): RuangKubah => (k.ajak.some((a) => a.dari === s || a.ke === s) ? { ...k, ajak: k.ajak.filter((a) => a.dari !== s && a.ke !== s) } : k);
/** Ramai-ramai, kartunya tutup begitu mejanya kosong. */
const rapikanKartu = (k: RuangKubah): RuangKubah => (k.kartu && kubahRamai(k) && !dudukMeja(k).length ? { ...k, kartu: null } : k);

export function masukKubah(k: RuangKubah, s: number): RuangKubah {
  const lama = k.orang[s];
  return rapikanKartu(setOrang(k, s, lama ? { ...lama, online: true } : { ...MASUK[s % MASUK.length]!, arah: "bawah", duduk: null, online: true }));
}
/** Pergi sungguhan. Piringnya dibereskan, dansanya berhenti, tapi bunganya tetap di vas. */
export function keluarKubah(k: RuangKubah, s: number, now: number): RuangKubah {
  const m = k.meja;
  const pesan = isi(m.pesan, s, null);
  const n = hentikan(tanpaAjakan(k, s), (d) => d.orang.includes(s), now);
  return rapikanKartu({ ...setOrang(n, s, null), meja: { pesan, datang: pesan.some(Boolean) ? m.datang : null, suapin: diMeja(k, s) || !kubahRamai(k) ? null : m.suapin }, harapan: isi(k.harapan, s, false) });
}
export const putusKubah = (k: RuangKubah, s: number, now: number): RuangKubah => { const o = k.orang[s]; return o ? hentikan(tanpaAjakan(setOrang(k, s, { ...o, online: false }), s), (d) => d.orang.includes(s), now) : k; };
export const gerakKubah = (k: RuangKubah, s: number, p: Posisi): RuangKubah => { const o = k.orang[s]; return o && !o.duduk ? setOrang(k, s, { ...o, ...p }) : k; };

/** Pesanan lengkap kalau semua yang duduk di meja sudah memilih. */
const lengkap = (k: RuangKubah) => dudukMeja(k).every((s) => k.meja.pesan[s]);
export const terbuka = (m: Meja, now: number) => m.datang !== null && now >= m.datang;

/** Satu aksi satu orang. Mengembalikan null kalau aksinya tidak mungkin sekarang. */
export function aksiKubah(k: RuangKubah, s: number, a: AksiKubah, b: Bantuan, gelas: readonly number[]): Hasil | null {
  const o = k.orang[s];
  if (!o) return null;
  const l = seberang(k, s);
  const { now } = b;
  const m = k.meja;
  const ramai = kubahRamai(k);
  const menari = dansaDi(k, s);
  const ubah = (x: Partial<RuangKubah>, ...jadi: Hasil["jadi"]): Hasil => ({ k: { ...k, ...x }, jadi });
  const cuma = (...x: KejadianKubah[]): Hasil => ({ k, jadi: x.map((y) => ({ k: y })) });
  switch (a.j) {
    // Hanya sambil berdiri. Yang duduk atau berdansa tidak ada di depan fotonya.
    case "ucap": return o.duduk || menari ? null : cuma({ j: "ucap", s, f: a.f });
    case "duduk": {
      if (a.di === o.duduk) return null;
      if (a.di !== null && k.orang.some((x, i) => i !== s && x?.duduk === a.di)) return null;
      const t = a.di ? DUDUK[a.di] : o.duduk ? { ...DUDUK[o.duduk].turun, arah: "bawah" as const } : o;
      const n = hentikan(tanpaAjakan(setOrang(k, s, { ...o, x: t.x, y: t.y, arah: t.arah, duduk: a.di }), s), (d) => d.orang.includes(s), now);
      const sisi = a.di === "meja0" ? 0 : a.di === "meja1" ? 1 : null;
      // Bangkit dari meja sebelum makanannya datang membatalkan pesanannya. Piring orang yang sudah pergi dari kursi ini dibereskan.
      let pesan = sisi === null && m.datang === null ? isi(m.pesan, s, null) : m.pesan;
      if (sisi !== null) pesan = pesan.map((p, i) => (p && p.di === sisi && !diMeja(n, i) && (i !== s) ? null : i === s && p ? { ...p, di: sisi } : p));
      const meja: Meja = { pesan, datang: pesan.some(Boolean) ? m.datang : null, suapin: ramai && !diMeja(k, s) ? m.suapin : null };
      const semua = { ...n, meja };
      return { k: rapikanKartu({ ...semua, meja: { ...meja, datang: meja.datang ?? (pesan.some(Boolean) && lengkap(semua) ? now + WAKTU_KUBAH.masak : null) } }), jadi: [] };
    }
    case "pesan": {
      if (!diMeja(k, s) || m.pesan[s]) return null;
      const pesan = isi<Piring | null>(m.pesan, s, { makan: a.makan, minum: a.minum, sisa: SUAPAN, di: o.duduk === "meja1" ? 1 : 0 });
      const n: RuangKubah = { ...k, meja: { ...m, pesan } };
      if (!lengkap(n)) return { k: n, jadi: [] };
      const dia = pesan[l] ?? null;
      const samaan = m.datang === null && dia !== null && dia.makan === a.makan && dia.minum === a.minum;
      return { k: { ...n, meja: { ...n.meja, datang: now + WAKTU_KUBAH.masak } }, jadi: samaan ? (ramai ? [s, l].map((untuk) => ({ k: { j: "samaan" as const }, untuk })) : [{ k: { j: "samaan" } }]) : [] };
    }
    case "suap": {
      const p = m.pesan[s];
      if (!p || !diMeja(k, s) || !terbuka(m, now) || p.sisa <= 0) return null;
      return ubah({ meja: { ...m, pesan: isi<Piring | null>(m.pesan, s, { ...p, sisa: p.sisa - 1 }) } }, { k: { j: "suap", s } });
    }
    case "suapin": {
      const p = m.pesan[s];
      if (!p || !terbuka(m, now) || p.sisa <= 0 || !diMeja(k, s) || !diMeja(k, l) || m.suapin === s) return null;
      return ubah({ meja: { ...m, suapin: s } });
    }
    case "mangap": {
      const p = m.pesan[l];
      if (l < 0 || m.suapin !== l || !p || (ramai && !diMeja(k, s))) return null;
      return ubah({ meja: { ...m, suapin: null, pesan: isi<Piring | null>(m.pesan, l, { ...p, sisa: Math.max(0, p.sisa - 1) }) } }, { k: { j: "disuapin", dari: l, ke: s } });
    }
    case "cheers": {
      if (!m.pesan[s] || !terbuka(m, now) || !diMeja(k, s)) return null;
      return now - (gelas[l] ?? -Infinity) <= WAKTU_KUBAH.cheers && diMeja(k, l) ? cuma({ j: "angkatGelas", s }, { j: "cheers" }) : cuma({ j: "angkatGelas", s });
    }
    case "bersihkan": {
      const p = m.pesan[s];
      if (!p || !terbuka(m, now)) return null;
      const pesan = isi<Piring | null>(m.pesan, s, null);
      return ubah({ meja: { ...m, pesan, datang: pesan.some(Boolean) ? m.datang : null, suapin: null } });
    }
    case "bunga": {
      if (k.vas.length >= VAS_MAKS) return null;
      const bunga = b.ambilBunga(s);
      return bunga ? ubah({ vas: [...k.vas, bunga] }, { k: { j: "bunga", s, bunga } }) : null;
    }
    // Selama ada yang berdansa, yang dipilih adalah lagu sesudahnya.
    case "lagu": return ubah({ lagu: a.n === null ? null : { n: a.n, mulaiAt: ramai && k.lantai.length ? Number.MAX_SAFE_INTEGER : now + 700 } });
    case "solo": return cuma({ j: "solo", hewan: a.hewan, kali: a.kali });
    case "ajakDansa": {
      if (menari || o.duduk) return null;
      const ke = a.ke ?? (ramai ? -1 : l);
      // Sendirian juga boleh. Kalau ramai, jogetnya tanpa panah.
      if (ke < 0 || ke === s || !k.orang[ke]?.online) return a.ke !== undefined && ramai ? null : { k: mulaiDansa(tanpaAjakan(k, s), [s], ramai || a.santai, b), jadi: [] };
      if (dansaDi(k, ke)) return null;
      const balik = k.ajak.find((x) => x.dari === ke && x.ke === s);
      if (balik) return { k: mulaiDansa(k, [ke, s], balik.santai, b), jadi: [] };
      return ubah({ ajak: [...k.ajak.filter((x) => x.dari !== s), { dari: s, ke, santai: a.santai, sampai: now + WAKTU_KUBAH.ajakan }] });
    }
    case "jawabDansa": {
      const x = k.ajak.find((y) => y.ke === s);
      if (!x) return null;
      if (!a.v || dansaDi(k, x.dari)) return ubah({ ajak: k.ajak.filter((y) => y !== x) });
      return { k: mulaiDansa(k, [x.dari, s], x.santai, b), jadi: [] };
    }
    case "langkah": return langkah(k, menari, s, a.n, a.tepat, now);
    case "berhentiDansa": return menari ? { k: hentikan(k, (d) => d === menari, now), jadi: menari.orang.map((untuk) => ({ k: { j: "dansaSelesai" as const }, untuk })) } : null;
    case "kartu": return pembacaKartu(k, s) ? ubah({ kartu: { tumpukan: a.tumpukan, n: Math.floor(b.acak() * ISI_TUMPUKAN), giliran: k.kartu && l >= 0 ? (k.kartu.giliran === s ? l : s) : s } }) : null;
    case "giliran": return k.kartu && pembacaKartu(k, s) && l >= 0 ? ubah({ kartu: { ...k.kartu, giliran: k.kartu.giliran === s ? l : s } }) : null;
    case "tutupKartu": return k.kartu && pembacaKartu(k, s) ? ubah({ kartu: null }) : null;
    case "botol": {
      // Pesannya hanya lewat, dan hanya ke penerimanya. Kalau dia sedang tidak ada, botolnya balik ke pengirim.
      const ke = a.ke ?? (ramai ? -1 : l);
      if (ke === s || (ramai && a.ke === undefined)) return null;
      return { k, jadi: k.orang[ke]?.online ? [{ k: { j: "botol", teks: a.teks, dari: s }, untuk: ke }, ...(ramai ? [{ k: { j: "botolLewat" as const, dari: s, ke }, kecuali: [s, ke] }] : [])] : [{ k: { j: "botolBalik" }, untuk: s }] };
    }
    case "harapan": {
      const h = isi(k.harapan, s, true);
      const semua = penghuni(k).every((x) => h[x]);
      return ubah({ harapan: semua ? h.map(() => false) : h }, { k: { j: "harapan", teks: a.teks, dari: s } }, ...(semua ? [{ k: { j: "mekar", sampai: now + 3_500 + WAKTU_KUBAH.mekar } as const }] : []));
    }
    case "foto": return cuma({ j: "foto", saat: now + WAKTU_KUBAH.foto, dari: s });
    case "pandang": return ramai && now < k.periskop ? null : ubah({ pemandangan: a.n, periskop: now + WAKTU_KUBAH.periskop });
  }
}
/** Yang diajak dansa dan sedang duduk ikut berdiri. Pasangan kedua dan seterusnya masuk di awal bar waltz yang sedang berjalan. */
function mulaiDansa(k: RuangKubah, orang: number[], santai: boolean, b: Bantuan): RuangKubah {
  const terisi = new Set(k.lantai.map((d) => d.tempat));
  let tempat = 0;
  while (terisi.has(tempat)) tempat++;
  const siap = b.now + WAKTU_KUBAH.ancang;
  const mulaiAt = k.waltz === null ? siap : k.waltz + Math.max(0, Math.ceil((siap - k.waltz) / BAR_WALTZ)) * BAR_WALTZ;
  const d: Dansa = { orang, tempat, mulaiAt, seed: Math.floor(b.acak() * 2 ** 31), santai, sendiri: orang.length < 2, sambung: 0, lapor: {} };
  return rapikanKartu({
    ...k, lantai: [...k.lantai, d], waltz: k.waltz ?? mulaiAt, ajak: k.ajak.filter((a) => !orang.includes(a.dari) && !orang.includes(a.ke)),
    orang: k.orang.map((o, i) => (o?.duduk && orang.includes(i) ? { ...o, ...DUDUK[o.duduk].turun, arah: "bawah" as const, duduk: null } : o)),
  });
}

/** Satu langkah dianggap menyambung kalau dua-duanya tepat. Urutan dan telatnya laporan tidak berpengaruh, jadi jarak jauh tidak merusaknya. */
function langkah(k: RuangKubah, d: Dansa | null, s: number, n: number, tepat: boolean, now: number): Hasil | null {
  if (!d || d.santai || n < 0 || n >= LANGKAH_DANSA) return null;
  const aku = d.orang.indexOf(s);
  const lama = d.lapor[n] ?? d.orang.map(() => null);
  if (lama[aku] !== null) return null;
  const baru = isi<boolean | null>(lama, aku, tepat);
  const lapor = { ...d.lapor, [n]: baru };
  const ganti = (x: Partial<Dansa>): Dansa[] => k.lantai.map((y) => (y === d ? { ...d, lapor, ...x } : y));
  if (baru.includes(null)) return { k: { ...k, lantai: ganti({}) }, jadi: [] };
  // Dihitung ulang dari awal, supaya laporan langkah 5 yang datang sebelum langkah 4 tetap benar.
  let sambung = 0;
  for (let i = 0; i < LANGKAH_DANSA; i++) { const x = lapor[i]; if (!x || x.includes(null)) break; sambung = x.every(Boolean) ? sambung + 1 : 0; }
  const naik = sambung > d.sambung;
  const hadiah = !naik ? null : d.sambung < 6 && sambung >= 6 ? "putar" as const : d.sambung < 12 && sambung >= 12 ? "angkat" as const : null;
  const paus = hadiah === "angkat" && (!kubahRamai(k) || now >= k.paus);
  return { k: { ...k, lantai: ganti({ sambung }), paus: paus ? now + WAKTU_KUBAH.paus : k.paus }, jadi: [{ k: baru.every(Boolean) ? { j: "sambung", n, kali: sambung, hadiah, di: d.tempat, paus } : { j: "terinjak", n, di: d.tempat } }] };
}
export const dekatBenda = (o: Posisi) => BENDA.find((x) => Math.abs(o.x - x.x - x.berdiri.x) < x.jangkau && Math.abs(o.y - x.y - x.berdiri.y) < 50) ?? null;
