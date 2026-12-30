import { kataHidup } from "../../content/kata-hidup";
import { BERDUA, DARAH, DARAH_LAWAN, DASAR, EFEK, JIMAT, KOCOK_GRATIS, LANGKA, WAKTU } from "./balance";
import { acakDari, campur, isiUlang, type JenisUbin, papanBaru, type Ubin, UKURAN, VOKAL } from "./papan";

/** Aturan pertarungan sebagai fungsi murni: dipakai server, layar, bot, dan tes. Tidak ada gambar dan tidak ada kamus di sini. */
export type Mode = "pasangan" | "bot" | "petualangan" | "bos";
export type IdLawan = keyof typeof DARAH_LAWAN;
export const URUT_LAWAN: readonly IdLawan[] = ["bebi", "tapi", "cici", "joni", "oyen", "uhu"];
export const NAMA_JIMAT = ["kacamata", "pulpen", "pembatas", "teh", "tipex"] as const;
export type Jimat = (typeof NAMA_JIMAT)[number];

export interface Kiriman { /** Nomor kotak, sesuai urutan hurufnya. */ kotak: number[]; /** Huruf tiap kotak. Pelangi sudah menjadi huruf yang dipilih. */ huruf: string[] }
export interface Pemain {
  papan: Ubin[];
  idBerikut: number;
  /** Kocok gratis yang tersisa. */ kocok: number;
  /** Mengocok lagi di ronde ini, jadi tidak menyerang. */ lewat: boolean;
  dikocok: number;
  dipakai: string[];
  jimat: Jimat | null;
  /** Sisa pemakaian jimat. */ sisaJimat: number;
  /** Id ubin yang diselipi pembatas buku. */ simpan: number | null;
  lawan: IdLawan | null;
}
export interface Sisi { darah: number; maks: number; anggota: number[]; /** Sisa ronde terbakar. */ bakar: number; /** Ronde ini kedinginan. */ dingin: boolean }
export type Tantangan = { jenis: "huruf"; huruf: string } | { jenis: "panjang"; panjang: number };
export interface Keadaan {
  mode: Mode;
  seed: number;
  ronde: number;
  sisi: [Sisi, Sisi];
  pemain: Pemain[];
  /** Tantangan Profesor Uhu untuk ronde ini. */ tantangan: Tantangan | null;
  /** Dingin mengurangi waktu (berdua) atau kekuatan serangan (bot dan tanpa waktu). */ pakaiWaktu: boolean;
  selesai: 0 | 1 | "seri" | null;
  /** Kata yang pernah dipakai bot melawan kita. Hanya ada saat main sendirian lawan bot Naik Kelas, dan tidak pernah dikirim ke server. */ curian?: readonly string[];
}
/** Kejutan tiap lawan di sebuah ronde. Selalu diumumkan satu ronde sebelumnya. */
export type Niat = "pulih" | "tidur" | "bangun" | "curi" | "seruduk" | "cakar" | "tantangan";
export function niat(l: IdLawan | null, ronde: number): Niat | null {
  switch (l) {
    case "bebi": return ronde % 3 === 0 ? "pulih" : null;
    case "tapi": return ronde % 3 === 0 ? "bangun" : "tidur";
    case "cici": return ronde % 3 === 0 ? "curi" : null;
    case "joni": return "seruduk";
    case "oyen": return ronde % 2 === 0 ? "cakar" : null;
    case "uhu": return ronde % 3 === 0 ? "tantangan" : null;
    default: return null;
  }
}
export const CIRI = { pulihBebi: 6, bangunTapi: 3.400, pulihCici: 5, serudukJoni: 1.250 };

const pemainBaru = (papan: Ubin[], jimat: Jimat | null, lawan: IdLawan | null): Pemain => ({ papan: papan.map((u) => ({ ...u })), idBerikut: UKURAN, kocok: KOCOK_GRATIS, lewat: false, dikocok: 0, dipakai: [], jimat, sisaJimat: jimat === "tipex" ? JIMAT.tipex : jimat === "kacamata" || jimat === "pembatas" ? 1 : 0, simpan: null, lawan });
export function mulai(o: { mode: Mode; seed: number; jimat: (Jimat | null)[]; lawan?: IdLawan; pakaiWaktu?: boolean }): Keadaan {
  // Semua orang mulai dengan papan yang isinya sama.
  const papan = papanBaru(acakDari(campur(o.seed, 0)), 0);
  const lawan = o.lawan ?? null;
  const darah = (j: Jimat | null | undefined) => (j === "teh" ? JIMAT.teh : DARAH);
  const sisi = (maks: number, anggota: number[]): Sisi => ({ darah: maks, maks, anggota, bakar: 0, dingin: false });
  const tim = BERDUA.tim + o.jimat.filter((j) => j === "teh").length * (JIMAT.teh - DARAH);
  const k: Keadaan = {
    mode: o.mode, seed: o.seed, ronde: 1, tantangan: null, selesai: null, pakaiWaktu: o.pakaiWaktu ?? o.mode === "pasangan",
    pemain: o.mode === "bos" ? [...o.jimat.slice(0, 2).map((j) => pemainBaru(papan, j, null)), pemainBaru(papan, null, "uhu")] : [pemainBaru(papan, o.jimat[0] ?? null, null), pemainBaru(papan, o.mode === "pasangan" ? (o.jimat[1] ?? null) : null, lawan)],
    sisi: o.mode === "bos" ? [sisi(tim, [0, 1]), sisi(BERDUA.bos, [2])]
      : [sisi(darah(o.jimat[0]), [0]), sisi(o.mode === "pasangan" ? darah(o.jimat[1]) : o.mode === "petualangan" && lawan ? DARAH_LAWAN[lawan] : DARAH, [1])],
  };
  return k;
}
export const sisiDari = (k: Keadaan, pemain: number): 0 | 1 => (k.sisi[0].anggota.includes(pemain) ? 0 : 1);
/** Detik untuk menyusun kata di ronde ini. */
export const waktuSusun = (k: Keadaan, pemain: number) => WAKTU.susun - (k.pakaiWaktu && k.sisi[sisiDari(k, pemain)].dingin ? WAKTU.dingin : 0);

/** Periksa kiriman terhadap papan pemiliknya. Hasilnya kata utuh, atau null kalau hurufnya tidak cocok. Kamus diperiksa terpisah. */
export function bacaKiriman(p: Pemain, x: Kiriman): string | null {
  if (x.kotak.length !== x.huruf.length || x.kotak.length > UKURAN || new Set(x.kotak).size !== x.kotak.length) return null;
  for (const [i, n] of x.kotak.entries()) {
    const u = p.papan[n];
    const h = x.huruf[i]!;
    if (!u || u.kunci || !(u.jenis === "pelangi" ? /^(qu|[a-z])$/.test(h) : u.huruf === h)) return null;
  }
  const kata = x.huruf.join("");
  return kata.length >= 3 && !p.dipakai.includes(kata) ? kata : null;
}
export interface Nilai { kata: string; panjang: number; dasar: number; langka: number; hidup: boolean; emas: boolean; tantangan: boolean; /** Kata Curian: pernah dipakai bot. */ curian: boolean; spesial: JenisUbin[]; total: number }
export const penuhiTantangan = (t: Tantangan | null, kata: string) => t !== null && (t.jenis === "huruf" ? kata.includes(t.huruf) : kata.length >= t.panjang);
/** Kekuatan satu kata sebelum dikurangi perlindungan lawan. Dipakai juga untuk perkiraan di papan kata. */
export function nilai(k: Keadaan, pemain: number, x: Kiriman): Nilai {
  const p = k.pemain[pemain]!;
  const kata = x.huruf.join("");
  const ubin = x.kotak.map((n) => p.papan[n]!);
  // Lumpur tetap membentuk kata, tapi tidak menambah kekuatannya.
  const bersih = x.huruf.filter((_, i) => ubin[i]!.jenis !== "lumpur");
  const panjang = bersih.join("").length;
  const dasar = DASAR[Math.min(panjang, DASAR.length - 1)]!;
  const langka = bersih.reduce((a, h) => a + (LANGKA[h] ?? 0), 0);
  const hidup = kataHidup(kata) !== null;
  const emas = ubin.some((u) => u.jenis === "emas");
  const tantangan = penuhiTantangan(k.tantangan, kata) && p.lawan === null;
  const curian = p.lawan === null && (k.curian?.includes(kata) ?? false);
  const s = k.sisi[sisiDari(k, pemain)];
  const total = (dasar + langka + (p.jimat === "pulpen" && kata.length === 5 ? JIMAT.pulpen : 0)) * (hidup ? 1 + EFEK.kataHidup : 1) * (emas ? EFEK.emas : 1) * (tantangan ? EFEK.tantangan : 1) * (curian ? 1 + EFEK.curian : 1) * (s.dingin && !k.pakaiWaktu ? 1 - EFEK.dinginBot : 1);
  return { kata, panjang: kata.length, dasar, langka, hidup, emas, tantangan, curian, spesial: ubin.map((u) => u.jenis).filter((j) => j !== "biasa" && j !== "lumpur"), total: Math.round(total) };
}
export const hadiah = (panjang: number): JenisUbin | null => (panjang >= 10 ? "pelangi" : (([null, null, null, null, null, "madu", "cabai", "es", "tempurung", "emas"] as const)[panjang] ?? null));

export interface Serangan { dari: 0 | 1; /** Setelah semua bonus dan perlindungan. */ kerusakan: number; pulih: number; bakar: boolean; dingin: boolean; lindung: boolean; samaHuruf: boolean; seruduk: boolean; bangun: boolean }
export interface Laporan {
  ronde: number;
  kata: (Nilai | null)[];
  /** Urut dari yang menyerang lebih dulu. */ serangan: Serangan[];
  /** Terbakar di akhir ronde. */ bakar: [number, number];
  sebelum: [number, number];
  sesudah: [number, number];
  hadiah: (JenisUbin | null)[];
  /** [pemain, kotak] yang terkena. */ lumpur: [number, number][];
  curi: [number, number][];
  cakar: [number, number][];
  /** Ciri khas lawan yang terjadi di ronde ini. */ niat: Niat | null;
  selesai: Keadaan["selesai"];
}

/**
 * Satu ronde penuh. `kiriman` null berarti tidak menyerang. Kata yang salah harus sudah disaring sebelumnya.
 * `tanam`: papan baru pemain pertama diusahakan memuat salah satu kata ini.
 */
export function adu(k: Keadaan, kiriman: readonly (Kiriman | null)[], tanam: readonly string[] = []): { k: Keadaan; laporan: Laporan } {
  const r = acakDari(campur(k.seed, k.ronde, 991));
  const pakai = k.pemain.map((p, i) => { const x = kiriman[i]; return x && !p.lewat && bacaKiriman(p, x) ? x : null; });
  const kata = pakai.map((x, i) => (x ? nilai(k, i, x) : null));
  const khas = k.pemain.map((p) => niat(p.lawan, k.ronde));
  const seranganSisi = ([0, 1] as const).map((s): Serangan => {
    const a = k.sisi[s].anggota;
    const n = a.map((i) => kata[i]).filter((x): x is Nilai => !!x);
    const samaHuruf = a.length === 2 && n.length === 2 && n[0]!.kata[0] === n[1]!.kata[0];
    const lain = k.sisi[s ? 0 : 1].anggota.map((i) => kata[i]);
    const bangun = a.some((i) => khas[i] === "bangun") && n.length > 0;
    const seruduk = a.some((i) => khas[i] === "seruduk") && n.length > 0 && lain.every((x) => !x || x.panjang <= 4);
    const jenis = (j: JenisUbin) => n.reduce((t, x) => t + x.spesial.filter((y) => y === j).length, 0);
    const total = n.reduce((t, x) => t + x.total, 0) * (samaHuruf ? 1 + EFEK.samaHuruf : 1) * (bangun ? CIRI.bangunTapi : 1) * (seruduk ? CIRI.serudukJoni : 1) * (k.mode === "bos" && s === 1 ? BERDUA.serang : 1);
    return { dari: s, kerusakan: Math.round(total), pulih: jenis("madu") * EFEK.madu + (a.some((i) => khas[i] === "pulih") ? CIRI.pulihBebi : 0), bakar: jenis("cabai") > 0, dingin: jenis("es") > 0, lindung: jenis("tempurung") > 0, samaHuruf, seruduk, bangun };
  }) as [Serangan, Serangan];
  for (const s of [0, 1] as const) if (seranganSisi[s ? 0 : 1]!.lindung) seranganSisi[s]!.kerusakan = Math.round(seranganSisi[s]!.kerusakan * EFEK.tempurung);

  // Papan: huruf yang dipakai diganti, lalu lumpur, curian, dan cakaran.
  const dapat = kata.map((n) => (n ? hadiah(n.panjang) : null));
  const pemain = k.pemain.map((p, i): Pemain => {
    const x = pakai[i];
    const papan = x ? isiUlang(p.papan, x.kotak, p.idBerikut, acakDari(campur(k.seed, k.ronde, i + 1)), dapat[i]!, i === 0 ? tanam : []) : p.papan.map((u) => ({ ...u, kunci: false }));
    return { ...p, papan, idBerikut: Math.max(p.idBerikut, ...papan.map((u) => u.id + 1)), lewat: false, dipakai: x ? [...p.dipakai, x.huruf.join("")] : p.dipakai, simpan: p.simpan !== null && papan.some((u) => u.id === p.simpan) ? p.simpan : null };
  });
  const acakKotak = (i: number, boleh: (u: Ubin) => boolean) => { const c = pemain[i]!.papan.map((u, n) => [u, n] as const).filter(([u]) => boleh(u)); return c.length ? c[Math.floor(r() * c.length)]![1] : null; };
  const lempar = (sisi: 0 | 1) => { const a = k.sisi[sisi ? 0 : 1].anggota; return a[Math.floor(r() * a.length)]!; };
  const lumpur: [number, number][] = [];
  const curi: [number, number][] = [];
  const cakar: [number, number][] = [];
  const pulihCuri: [number, number] = [0, 0];
  k.pemain.forEach((_, i) => {
    const s = sisiDari(k, i);
    if ((kata[i]?.panjang ?? 0) >= EFEK.lumpurDari) {
      const t = lempar(s);
      if (pemain[t]!.papan.filter((u) => u.jenis === "lumpur").length < EFEK.lumpurMaks) { const n = acakKotak(t, (u) => u.jenis === "biasa"); if (n !== null) { pemain[t]!.papan[n] = { ...pemain[t]!.papan[n]!, jenis: "lumpur" }; lumpur.push([t, n]); } }
    }
    if (khas[i] === "curi") { const t = lempar(s); const n = acakKotak(t, (u) => u.jenis !== "biasa" && u.jenis !== "lumpur"); if (n !== null) { const u = pemain[t]!.papan[n]!; pemain[t]!.papan[n] = { ...u, jenis: "biasa", huruf: u.huruf === "?" ? "e" : u.huruf }; curi.push([t, n]); pulihCuri[s] += CIRI.pulihCici; } }
    if (khas[i] === "cakar") { const t = lempar(s); const n = acakKotak(t, (u) => u.jenis === "biasa"); if (n !== null) { pemain[t]!.papan[n] = { ...pemain[t]!.papan[n]!, kunci: true }; cakar.push([t, n]); } }
  });

  // Darah: sembuh dulu, lalu kena serangan, lalu terbakar. Dua-duanya selalu sempat menyerang.
  const sebelum: [number, number] = [k.sisi[0].darah, k.sisi[1].darah];
  const bakar: [number, number] = [0, 0];
  const sisi = ([0, 1] as const).map((s): Sisi => {
    const a = k.sisi[s];
    const kena = seranganSisi[s ? 0 : 1]!;
    const terbakar = kena.bakar ? EFEK.lamaBakar : a.bakar;
    bakar[s] = terbakar > 0 ? EFEK.bakar : 0;
    const sehat = Math.min(a.maks, a.darah + seranganSisi[s]!.pulih + pulihCuri[s]);
    return { ...a, darah: Math.max(0, sehat - kena.kerusakan - bakar[s]), bakar: Math.max(0, terbakar - 1), dingin: kena.dingin };
  }) as [Sisi, Sisi];
  seranganSisi.forEach((x, s) => { x.pulih += pulihCuri[s]!; });
  const habis = sisi.map((s) => s.darah <= 0);
  const selesai: Keadaan["selesai"] = habis[0] && habis[1] ? (sebelum[0] === sebelum[1] ? "seri" : sebelum[0] > sebelum[1] ? 0 : 1) : habis[0] ? 1 : habis[1] ? 0 : null;
  const baru: Keadaan = { ...k, ronde: k.ronde + 1, sisi, pemain, selesai, tantangan: null };
  if (!selesai && selesai !== 0) baru.tantangan = bikinTantangan(baru);
  const kuat = seranganSisi[1]!.kerusakan > seranganSisi[0]!.kerusakan ? [1, 0] : [0, 1];
  return { k: baru, laporan: { ronde: k.ronde, kata, serangan: kuat.map((s) => seranganSisi[s]!), bakar, sebelum, sesudah: [sisi[0].darah, sisi[1].darah], hadiah: dapat, lumpur, curi, cakar, niat: khas.find((x) => x !== null) ?? null, selesai } };
}
/** Tantangan selalu bisa dikerjakan: hurufnya ada di papan semua pemain. */
function bikinTantangan(k: Keadaan): Tantangan | null {
  if (!k.pemain.some((p) => niat(p.lawan, k.ronde) === "tantangan")) return null;
  const r = acakDari(campur(k.seed, k.ronde, 555));
  const orang = k.pemain.filter((p) => p.lawan === null);
  const ada = [..."bcdfghklmnpwyv"].filter((h) => orang.every((p) => p.papan.some((u) => u.huruf === h && !u.kunci)));
  return ada.length && r() < 0.7 ? { jenis: "huruf", huruf: ada[Math.floor(r() * ada.length)]! } : { jenis: "panjang", panjang: 5 };
}

// ---- Aksi selama menyusun. Hasilnya keadaan baru, atau null kalau tidak boleh. ----
const ganti = (k: Keadaan, i: number, p: Pemain): Keadaan => ({ ...k, pemain: k.pemain.map((x, n) => (n === i ? p : x)) });
/** Kocok semua huruf kecuali yang spesial dan yang diselipi pembatas. Yang pertama gratis, berikutnya berarti tidak menyerang. */
export function kocok(k: Keadaan, i: number): Keadaan | null {
  const p = k.pemain[i]!;
  if (p.lewat) return null;
  const papan = papanBaru(acakDari(campur(k.seed, k.ronde, i + 1, 77 + p.dikocok)), p.idBerikut, p.papan.map((u) => ((u.jenis !== "biasa" && u.jenis !== "lumpur") || u.id === p.simpan || u.kunci ? u : null)));
  return ganti(k, i, { ...p, papan, idBerikut: Math.max(...papan.map((u) => u.id)) + 1, dikocok: p.dikocok + 1, kocok: Math.max(0, p.kocok - 1), lewat: p.kocok <= 0 });
}
export function tipex(k: Keadaan, i: number, kotak: number, vokal: string): Keadaan | null {
  const p = k.pemain[i]!;
  const u = p.papan[kotak];
  if (p.jimat !== "tipex" || p.sisaJimat <= 0 || !u || u.kunci || u.jenis === "pelangi" || !(vokal.length === 1 && VOKAL.includes(vokal)) || u.huruf === vokal) return null;
  return ganti(k, i, { ...p, sisaJimat: p.sisaJimat - 1, papan: p.papan.map((x, n) => (n === kotak ? { ...x, huruf: vokal } : x)) });
}
export function selipkan(k: Keadaan, i: number, kotak: number | null): Keadaan | null {
  const p = k.pemain[i]!;
  if (p.jimat !== "pembatas" || (kotak !== null && !p.papan[kotak])) return null;
  return ganti(k, i, { ...p, simpan: kotak === null ? null : p.papan[kotak]!.id });
}
export function pakaiKacamata(k: Keadaan, i: number): Keadaan | null {
  const p = k.pemain[i]!;
  return p.jimat === "kacamata" && p.sisaJimat > 0 ? ganti(k, i, { ...p, sisaJimat: p.sisaJimat - 1 }) : null;
}
