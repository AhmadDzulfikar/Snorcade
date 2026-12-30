import type { Bunga } from "../barang";
import type { Posisi, SlotId } from "../protocol";
import { BENDA, DUDUK, MASUK, type TempatDuduk } from "./denah";
import { ISI_TUMPUKAN, SUAPAN } from "./menu";

export interface OrangKubah extends Posisi { duduk: TempatDuduk | null; /** Koneksinya sedang hidup. */ online: boolean }
export interface Piring { makan: number; minum: number; /** Sisa suapan. */ sisa: number }
export interface Meja {
  /** Pilihan tiap kursi. Terisi begitu dia memesan. */ pesan: [Piring | null, Piring | null];
  /** Jam server saat tudung saji datang dan dibuka. */ datang: number | null;
  /** Yang sedang menyodorkan sendok ke seberang. */ suapin: SlotId | null;
}
/** Dansa berpanah: langkah ke-n jatuh di ketukan yang sama untuk dua laptop, dihitung dari `mulaiAt`. */
export interface Dansa {
  mulaiAt: number;
  seed: number;
  santai: boolean;
  /** Tidak ada pasangan, jadi garisnya menyambung dari langkah sendiri. */ sendiri: boolean;
  /** Berapa kali garisnya menyambung berturut-turut. */ sambung: number;
  /** Laporan yang sudah masuk per langkah, sampai dua-duanya ada. */ lapor: Record<number, [boolean | null, boolean | null]>;
}
export interface Kubah {
  orang: [OrangKubah | null, OrangKubah | null];
  meja: Meja;
  /** Bunga di vas. Tetap ada sampai room ditutup. */ vas: Bunga[];
  lagu: { n: number; mulaiAt: number } | null;
  ajakDansa: { dari: SlotId; santai: boolean; sampai: number } | null;
  dansa: Dansa | null;
  kartu: { tumpukan: number; n: number; giliran: SlotId } | null;
  /** Yang sudah melepas ubur-ubur sejak taman terakhir menyala. */ harapan: [boolean, boolean];
  /** 0 Dasar Laut, 1 Puncak Malam. */ pemandangan: number;
}
export type AksiKubah =
  | { j: "duduk"; di: TempatDuduk | null }
  | { j: "pesan"; makan: number; minum: number }
  | { j: "suap" } | { j: "suapin" } | { j: "mangap" } | { j: "cheers" } | { j: "bunga" } | { j: "bersihkan" }
  | { j: "lagu"; n: number | null } | { j: "solo"; hewan: number; kali: number }
  | { j: "ajakDansa"; santai: boolean } | { j: "jawabDansa"; v: boolean } | { j: "langkah"; n: number; tepat: boolean } | { j: "berhentiDansa" }
  | { j: "kartu"; tumpukan: number } | { j: "giliran" } | { j: "tutupKartu" }
  | { j: "botol"; teks: string } | { j: "harapan"; teks: string } | { j: "foto" } | { j: "pandang"; n: number }
  | { j: "ucap"; /** 0 mulai, 1 langsung lengkap, 2 tutup. */ f: 0 | 1 | 2 };
/** Hal yang terjadi sekali dan tidak perlu diingat. `untuk` kosong berarti dua-duanya. */
export type KejadianKubah =
  | { j: "suap"; s: SlotId } | { j: "disuapin"; dari: SlotId } | { j: "angkatGelas"; s: SlotId } | { j: "cheers" } | { j: "samaan" }
  | { j: "bunga"; s: SlotId; bunga: Bunga } | { j: "solo"; hewan: number; kali: number }
  | { j: "sambung"; n: number; kali: number; /** Putaran di 6, diangkat di 12. */ hadiah: "putar" | "angkat" | null } | { j: "terinjak"; n: number }
  | { j: "botol"; teks: string; dari: SlotId } | { j: "botolBalik" } | { j: "harapan"; teks: string; dari: SlotId } | { j: "mekar"; sampai: number }
  | { j: "foto"; saat: number; dari: SlotId } | { j: "dansaSelesai" }
  | { j: "ucap"; s: SlotId; f: 0 | 1 | 2 } | { j: "ucapBareng" };
export interface Hasil { k: Kubah; jadi: { k: KejadianKubah; untuk?: SlotId }[] }
export interface Bantuan { now: number; acak: () => number; /** Ambil bunga dari tangan pemain, atau null kalau dia tidak membawa bunga. */ ambilBunga: (s: SlotId) => Bunga | null }

export const WAKTU_KUBAH = { /** Dapur. */ masak: 3_200, /** Dua gelas dalam jarak ini berarti cheers. */ cheers: 1_500, ajakan: 12_000, mekar: 10_000, /** Kursi yang ditinggal karena koneksi putus. */ tahan: 60_000, /** Jeda sebelum langkah dansa pertama. */ ancang: 4_200, foto: 3_300 };
export const LANGKAH_DANSA = 36;
export const VAS_MAKS = 7;
const lain = (s: SlotId): SlotId => (s === 0 ? 1 : 0);
const mejaKosong = (): Meja => ({ pesan: [null, null], datang: null, suapin: null });
export const kubahBaru = (vas: Bunga[] = []): Kubah => ({ orang: [null, null], meja: mejaKosong(), vas, lagu: null, ajakDansa: null, dansa: null, kartu: null, harapan: [false, false], pemandangan: 0 });

const diMeja = (k: Kubah, s: SlotId) => k.orang[s]?.duduk?.startsWith("meja") ?? false;
const ada = (k: Kubah, s: SlotId) => k.orang[s] !== null;
const setPasang = <T>(p: [T, T], s: SlotId, v: T): [T, T] => (s === 0 ? [v, p[1]] : [p[0], v]);
const setOrang = (k: Kubah, s: SlotId, o: OrangKubah | null): Kubah => ({ ...k, orang: setPasang(k.orang, s, o) });

export function masukKubah(k: Kubah, s: SlotId): Kubah {
  const lama = k.orang[s];
  return setOrang(k, s, lama ? { ...lama, online: true } : { ...MASUK[s], arah: "bawah", duduk: null, online: true });
}
/** Pergi sungguhan. Piringnya dibereskan, dansanya berhenti, tapi bunganya tetap di vas. */
export function keluarKubah(k: Kubah, s: SlotId): Kubah {
  const m = k.meja;
  return { ...setOrang(k, s, null), meja: { ...m, pesan: setPasang(m.pesan, s, null), datang: m.pesan[lain(s)] ? m.datang : null, suapin: null }, ajakDansa: null, dansa: null, harapan: setPasang(k.harapan, s, false) };
}
export const putusKubah = (k: Kubah, s: SlotId): Kubah => { const o = k.orang[s]; return o ? { ...setOrang(k, s, { ...o, online: false }), ajakDansa: null, dansa: null } : k; };
export const gerakKubah = (k: Kubah, s: SlotId, p: Posisi): Kubah => { const o = k.orang[s]; return o && !o.duduk ? setOrang(k, s, { ...o, ...p }) : k; };

/** Pesanan lengkap kalau semua yang duduk di meja sudah memilih. */
const lengkap = (k: Kubah) => ([0, 1] as const).every((s) => !diMeja(k, s) || k.meja.pesan[s] !== null);
export const terbuka = (m: Meja, now: number) => m.datang !== null && now >= m.datang;

/** Satu aksi satu orang. Mengembalikan null kalau aksinya tidak mungkin sekarang. */
export function aksiKubah(k: Kubah, s: SlotId, a: AksiKubah, b: Bantuan, gelas: [number, number]): Hasil | null {
  const o = k.orang[s];
  if (!o) return null;
  const l = lain(s);
  const { now } = b;
  const m = k.meja;
  const ubah = (x: Partial<Kubah>, ...jadi: Hasil["jadi"]): Hasil => ({ k: { ...k, ...x }, jadi });
  const cuma = (...x: KejadianKubah[]): Hasil => ({ k, jadi: x.map((y) => ({ k: y })) });
  switch (a.j) {
    // Hanya sambil berdiri. Yang duduk atau berdansa tidak ada di depan fotonya.
    case "ucap": return o.duduk || k.dansa ? null : cuma({ j: "ucap", s, f: a.f });
    case "duduk": {
      if (a.di === o.duduk) return null;
      if (a.di !== null && k.orang[l]?.duduk === a.di) return null;
      const t = a.di ? DUDUK[a.di] : o.duduk ? { ...DUDUK[o.duduk].turun, arah: "bawah" as const } : o;
      const n = setOrang(k, s, { ...o, x: t.x, y: t.y, arah: t.arah, duduk: a.di });
      // Bangkit dari meja sebelum makanannya datang membatalkan pesanannya.
      const pesan = !a.di?.startsWith("meja") && m.datang === null ? setPasang(m.pesan, s, null) : m.pesan;
      const meja: Meja = { ...m, pesan, suapin: null };
      const semua = { ...n, meja };
      return { k: { ...semua, meja: { ...meja, datang: meja.datang ?? (pesan.some(Boolean) && lengkap(semua) ? now + WAKTU_KUBAH.masak : null) }, dansa: null, ajakDansa: null }, jadi: [] };
    }
    case "pesan": {
      if (!diMeja(k, s) || m.pesan[s]) return null;
      const pesan = setPasang<Piring | null>(m.pesan, s, { makan: a.makan, minum: a.minum, sisa: SUAPAN });
      const n: Kubah = { ...k, meja: { ...m, pesan } };
      if (!lengkap(n)) return { k: n, jadi: [] };
      const dia = pesan[l];
      const samaan = m.datang === null && dia !== null && dia.makan === a.makan && dia.minum === a.minum;
      return { k: { ...n, meja: { ...n.meja, datang: now + WAKTU_KUBAH.masak } }, jadi: samaan ? [{ k: { j: "samaan" } }] : [] };
    }
    case "suap": {
      const p = m.pesan[s];
      if (!p || !diMeja(k, s) || !terbuka(m, now) || p.sisa <= 0) return null;
      return ubah({ meja: { ...m, pesan: setPasang<Piring | null>(m.pesan, s, { ...p, sisa: p.sisa - 1 }) } }, { k: { j: "suap", s } });
    }
    case "suapin": {
      const p = m.pesan[s];
      if (!p || !terbuka(m, now) || p.sisa <= 0 || !diMeja(k, s) || !diMeja(k, l) || m.suapin === s) return null;
      return ubah({ meja: { ...m, suapin: s } });
    }
    case "mangap": {
      const p = m.pesan[l];
      if (m.suapin !== l || !p) return null;
      return ubah({ meja: { ...m, suapin: null, pesan: setPasang<Piring | null>(m.pesan, l, { ...p, sisa: Math.max(0, p.sisa - 1) }) } }, { k: { j: "disuapin", dari: l } });
    }
    case "cheers": {
      if (!m.pesan[s] || !terbuka(m, now) || !diMeja(k, s)) return null;
      return now - gelas[l] <= WAKTU_KUBAH.cheers && diMeja(k, l) ? cuma({ j: "angkatGelas", s }, { j: "cheers" }) : cuma({ j: "angkatGelas", s });
    }
    case "bersihkan": {
      const p = m.pesan[s];
      if (!p || !terbuka(m, now)) return null;
      const pesan = setPasang<Piring | null>(m.pesan, s, null);
      return ubah({ meja: { ...m, pesan, datang: pesan.some(Boolean) ? m.datang : null, suapin: null } });
    }
    case "bunga": {
      if (k.vas.length >= VAS_MAKS) return null;
      const bunga = b.ambilBunga(s);
      return bunga ? ubah({ vas: [...k.vas, bunga] }, { k: { j: "bunga", s, bunga } }) : null;
    }
    case "lagu": return ubah({ lagu: a.n === null ? null : { n: a.n, mulaiAt: now + 700 } });
    case "solo": return cuma({ j: "solo", hewan: a.hewan, kali: a.kali });
    case "ajakDansa": {
      if (k.dansa || o.duduk) return null;
      // Sendirian juga boleh.
      if (!ada(k, l) || !k.orang[l]!.online) return ubah({ ajakDansa: null, dansa: mulaiDansa(a.santai, true, b) });
      if (k.ajakDansa?.dari === l) return ubah({ ajakDansa: null, dansa: mulaiDansa(k.ajakDansa.santai, false, b), ...berdiri(k) });
      return ubah({ ajakDansa: { dari: s, santai: a.santai, sampai: now + WAKTU_KUBAH.ajakan } });
    }
    case "jawabDansa":
      if (k.ajakDansa?.dari !== l) return null;
      return a.v ? ubah({ ajakDansa: null, dansa: mulaiDansa(k.ajakDansa.santai, false, b), ...berdiri(k) }) : ubah({ ajakDansa: null });
    case "langkah": return langkah(k, s, a.n, a.tepat);
    case "berhentiDansa": return k.dansa ? ubah({ dansa: null }, { k: { j: "dansaSelesai" } }) : null;
    case "kartu": return ubah({ kartu: { tumpukan: a.tumpukan, n: Math.floor(b.acak() * ISI_TUMPUKAN), giliran: k.kartu ? lain(k.kartu.giliran) : s } }, );
    case "giliran": return k.kartu ? ubah({ kartu: { ...k.kartu, giliran: lain(k.kartu.giliran) } }) : null;
    case "tutupKartu": return k.kartu ? ubah({ kartu: null }) : null;
    case "botol":
      // Pesannya hanya lewat. Kalau penerimanya sedang tidak ada, botolnya balik ke pengirim.
      return { k, jadi: k.orang[l]?.online ? [{ k: { j: "botol", teks: a.teks, dari: s }, untuk: l }] : [{ k: { j: "botolBalik" }, untuk: s }] };
    case "harapan": {
      const h = setPasang(k.harapan, s, true);
      const semua = h[0] && h[1] || !k.orang[l];
      return ubah({ harapan: semua ? [false, false] : h }, { k: { j: "harapan", teks: a.teks, dari: s } }, ...(semua ? [{ k: { j: "mekar", sampai: now + 3_500 + WAKTU_KUBAH.mekar } as const }] : []));
    }
    case "foto": return cuma({ j: "foto", saat: now + WAKTU_KUBAH.foto, dari: s });
    case "pandang": return ubah({ pemandangan: a.n });
  }
}
/** Yang diajak dansa dan sedang duduk ikut berdiri. */
function berdiri(k: Kubah): Pick<Kubah, "orang"> {
  return { orang: k.orang.map((o) => (o?.duduk ? { ...o, ...DUDUK[o.duduk].turun, arah: "bawah" as const, duduk: null } : o)) as Kubah["orang"] };
}
const mulaiDansa = (santai: boolean, sendiri: boolean, b: Bantuan): Dansa => ({ mulaiAt: b.now + WAKTU_KUBAH.ancang, seed: Math.floor(b.acak() * 2 ** 31), santai, sendiri, sambung: 0, lapor: {} });

/** Satu langkah dianggap menyambung kalau dua-duanya tepat. Urutan dan telatnya laporan tidak berpengaruh, jadi jarak jauh tidak merusaknya. */
function langkah(k: Kubah, s: SlotId, n: number, tepat: boolean): Hasil | null {
  const d = k.dansa;
  if (!d || d.santai || n < 0 || n >= LANGKAH_DANSA) return null;
  const lama = d.lapor[n] ?? [null, null];
  if (lama[s] !== null) return null;
  const isi = setPasang<boolean | null>(lama, s, tepat);
  if (d.sendiri) isi[lain(s)] = tepat;
  const lapor = { ...d.lapor, [n]: isi };
  if (isi[0] === null || isi[1] === null) return { k: { ...k, dansa: { ...d, lapor } }, jadi: [] };
  // Dihitung ulang dari awal, supaya laporan langkah 5 yang datang sebelum langkah 4 tetap benar.
  let sambung = 0;
  for (let i = 0; i < LANGKAH_DANSA; i++) { const x = lapor[i]; if (!x || x[0] === null || x[1] === null) break; sambung = x[0] && x[1] ? sambung + 1 : 0; }
  const naik = sambung > d.sambung;
  const hadiah = !naik ? null : d.sambung < 6 && sambung >= 6 ? "putar" as const : d.sambung < 12 && sambung >= 12 ? "angkat" as const : null;
  return { k: { ...k, dansa: { ...d, lapor, sambung } }, jadi: [{ k: isi[0] && isi[1] ? { j: "sambung", n, kali: sambung, hadiah } : { j: "terinjak", n } }] };
}
export const dekatBenda = (o: Posisi) => BENDA.find((x) => Math.abs(o.x - x.x - x.berdiri.x) < x.jangkau && Math.abs(o.y - x.y - x.berdiri.y) < 50) ?? null;
