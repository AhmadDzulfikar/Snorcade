import { TINGKAT, TINGKAT_LAWAN } from "../../../shared/adu-kata/balance";
import type { HasilKata, Pandangan } from "../../../shared/adu-kata/jaringan";
import { acakDari, campur } from "../../../shared/adu-kata/papan";
import { adu, type IdLawan, type Jimat, type Keadaan, type Kiriman, kocok, mulai, niat, pakaiKacamata, selipkan, tipex, waktuSusun } from "../../../shared/adu-kata/pertarungan";
import { VERSI_KATA } from "../../../shared/adu-kata/versi";
import type { Riwayat } from "../../../shared/adu-kata/kosakata";
import type { GameContext } from "../../../shared/machines";
import type { Otak } from "./data";

export type Aksi = { j: "kocok" } | { j: "kacamata" } | { j: "tipex"; kotak: number; vokal: string } | { j: "simpan"; kotak: number | null };
/** Yang didengar layar. Bentuknya sama, baik lawannya bot maupun pasangan. */
export interface Pendengar {
  ronde(p: Pandangan): void;
  /** Papan kita berubah di tengah ronde: dikocok, dihapus Tip-Ex, atau dikembalikan setelah refresh. */ papan(p: Pandangan): void;
  siap(s: readonly [boolean, boolean]): void;
  /** Kedua kata terbuka. */ buka(kata: readonly (Kiriman | null)[]): void;
  adu(p: Pandangan): void;
  jeda(p: Pandangan): void;
  selesai(h: { pemenang: 0 | 1 | "seri" | null; keluar: boolean }): void;
  beda(): void;
  emote(n: number): void;
}
export interface Pengendali {
  /** Nomor kita di daftar pemain. */ readonly aku: number;
  kirim(k: Kiriman | null): void;
  aksi(a: Aksi): void;
  /** Animasinya sudah selesai ditonton. */ lanjut(): void;
  emote(n: number): void;
  jeda(v: boolean): void;
  mulai(): void;
  tutup(): void;
}
const terapkan = (k: Keadaan, i: number, a: Aksi) => (a.j === "kocok" ? kocok(k, i) : a.j === "kacamata" ? pakaiKacamata(k, i) : a.j === "tipex" ? tipex(k, i, a.kotak, a.vokal) : selipkan(k, i, a.kotak));

/** Bahan bot Naik Kelas dari catatan belajar di browser ini. Null berarti botnya memakai cara lama. */
export type Belajar = { curian: readonly string[]; riwayat: ReadonlyMap<string, Riwayat> } | null;
/** Sesering ini papan kita dititipi satu kata yang pernah dipakai bot. */
const TITIP = 3;

/** Main sendirian lawan bot. Semua aturannya dijalankan di sini. */
export function lawanBot(o: { otak: Otak; seed: number; jimat: Jimat | null; lawan: IdLawan; petualangan: boolean; tingkat: number; tanpaWaktu: boolean; belajar: Belajar; sekarang: () => number; dengar: Pendengar }): Pengendali {
  let k: Keadaan = { ...mulai({ mode: o.petualangan ? "petualangan" : "bot", seed: o.seed, jimat: [o.jimat], lawan: o.lawan, pakaiWaktu: false }), ...(o.belajar ? { curian: o.belajar.curian } : {}) };
  const nomor = o.petualangan ? TINGKAT_LAWAN[o.lawan] : (o.tingkat as 0 | 1 | 2);
  const tingkat = TINGKAT[nomor];
  let sejakTitip = 0;
  let fase: Pandangan["fase"] = "muat";
  let batas = Infinity;
  let kirimanku: Kiriman | null = null;
  let siap: [boolean, boolean] = [false, false];
  let bot: Kiriman | null = null;
  let laporan: Pandangan["laporan"] = null;
  let ditahan: number | null = null;
  let mati = false;
  let timer = 0;
  let botSiapAt = 0;
  const pandangan = (): Pandangan => ({ fase, k, batas: [batas, batas], siap, kirimanku, jeda: null, menunggu: null, laporan });
  const buka = () => {
    fase = "periksa";
    o.dengar.buka([kirimanku, bot]);
    // Papan baru kita sesekali memuat kata yang pernah dia pakai, supaya ada kesempatan mencurinya. Pemainnya tidak diberi tahu.
    const titip = ++sejakTitip >= TITIP && kirimanku ? (k.curian ?? []).filter((w) => w.length > 3 && !k.pemain[0]!.dipakai.includes(w)).slice(-300) : [];
    if (titip.length) sejakTitip = 0;
    const x = adu(k, [kirimanku, bot], titip);
    k = x.k;
    if (k.curian && bot) { const w = bot.huruf.join(""); if (!k.curian.includes(w)) k = { ...k, curian: [...k.curian, w] }; }
    laporan = x.laporan;
    fase = "adu";
    o.dengar.adu(pandangan());
  };
  const cek = () => { if (fase === "susun" && siap[0] && siap[1]) buka(); };
  const ronde = async () => {
    fase = "susun";
    laporan = null;
    kirimanku = bot = null;
    siap = [false, false];
    batas = o.tanpaWaktu ? Infinity : o.sekarang() + 900 + waktuSusun(k, 0) * 1000;
    const ini = k.ronde;
    const r = acakDari(campur(o.seed, k.ronde, 31));
    const [a, b] = tingkat.pikir;
    // Tanpa waktu, bot tidak perlu berlama-lama. Yang ditunggu cuma kita.
    botSiapAt = o.sekarang() + (o.tanpaWaktu ? 2_500 + r() * 4_000 : (a + r() * (b - a)) * 1000);
    o.dengar.ronde(pandangan());
    const n = niat(o.lawan, k.ronde);
    const p = k.pemain[1]!;
    const seed = campur(o.seed, k.ronde, 17);
    const jawab = n === "tidur" ? null : (o.belajar ? await o.otak.naik(k, 1, nomor, seed, o.belajar.riwayat) : null) ?? await o.otak.bot(p.papan, tingkat, p.dipakai, seed, n === "bangun" ? 1 : 0);
    if (mati || k.ronde !== ini) return;
    bot = jawab;
  };
  const detak = () => {
    if (mati || ditahan !== null || fase !== "susun" || siap[1]) return;
    // Kalau kita sudah selesai duluan, dia ikut mempercepat.
    if (o.sekarang() >= (siap[0] ? Math.min(botSiapAt, o.sekarang()) : botSiapAt)) { siap = [siap[0], true]; o.dengar.siap(siap); cek(); }
  };
  timer = window.setInterval(detak, 200);
  return {
    aku: 0,
    mulai: () => void ronde(),
    kirim(x) {
      if (fase !== "susun" || siap[0]) return;
      kirimanku = x;
      siap = [true, siap[1]];
      if (!siap[1]) botSiapAt = Math.min(botSiapAt, o.sekarang() + 900);
      o.dengar.siap(siap);
      cek();
    },
    aksi(a) { if (fase !== "susun" || siap[0]) return; const b = terapkan(k, 0, a); if (b) { k = b; o.dengar.papan(pandangan()); } },
    lanjut() { if (fase !== "adu") return; if (k.selesai !== null) { fase = "selesai"; o.dengar.selesai({ pemenang: k.selesai, keluar: false }); } else void ronde(); },
    emote() {},
    jeda(v) {
      if (v) ditahan ??= o.sekarang();
      else if (ditahan !== null) { const lama = o.sekarang() - ditahan; ditahan = null; batas += lama; botSiapAt += lama; if (fase === "susun") o.dengar.jeda(pandangan()); }
    },
    tutup() { mati = true; clearInterval(timer); },
  };
}

/** Lawan pasangan, atau berdua lawan bos. Server yang menentukan semuanya. */
export function lewatServer(o: { ctx: GameContext; otak: Otak; bos: boolean; belajar: Belajar; dengar: Pendengar }): Pengendali {
  const { ctx, dengar } = o;
  const aku = ctx.me.slot;
  let p: Pandangan | null = null;
  let mati = false;
  /** Kiriman terakhir kita. Dikirim ulang kalau hilang bersama koneksinya. */
  let terkirim: { ronde: number; kata: Kiriman | null } | null = null;
  const lepas: (() => void)[] = [];
  const kirimBos = (x: Pandangan) => {
    // Dua laptop menghitung kata bos yang sama. Server memakai yang pertama sampai.
    if (!o.bos || x.fase !== "susun") return;
    const b = x.k.pemain[2]!;
    const seed = campur(x.k.seed, x.k.ronde, 17);
    const lama = () => o.otak.bot(b.papan, TINGKAT[1], b.dipakai, seed, 0);
    void (o.belajar ? o.otak.naik(x.k, 2, 1, seed, o.belajar.riwayat).then((kata) => kata ?? lama()) : lama()).then((kata) => { if (!mati) ctx.send("bos", { ronde: x.k.ronde, kata }); });
  };
  const dengarkan = <T,>(tipe: string, f: (isi: T) => void) => lepas.push(ctx.on(tipe, (isi) => { if (!mati) f(isi as T); }));
  dengarkan<Pandangan>("ronde", (x) => { p = x; dengar.ronde(x); kirimBos(x); });
  dengarkan<Pandangan>("papan", (x) => { p = x; dengar.papan(x); });
  dengarkan<Pandangan>("keadaan", (x) => {
    // Habis refresh atau terputus: papan, darah, dan waktunya sama seperti tadi.
    const baru = p === null || p.k.ronde !== x.k.ronde || p.fase !== x.fase;
    p = x;
    if (x.fase === "susun" && !x.siap[aku] && terkirim?.ronde === x.k.ronde) { ctx.send("kirim", terkirim); x.siap[aku] = true; }
    if (x.fase === "susun") { if (baru) dengar.ronde(x); else dengar.jeda(x); dengar.siap(x.siap); kirimBos(x); } else if (x.fase === "adu") { if (baru) dengar.adu(x); } else if (x.fase !== "muat") dengar.papan(x);
  });
  dengarkan<{ siap: [boolean, boolean] }>("siap", (x) => { if (p) p.siap = x.siap; dengar.siap(x.siap); });
  dengarkan<{ ronde: number; kata: (Kiriman | null)[] }>("buka", (x) => {
    const lawan = x.kata[aku === 0 ? 1 : 0];
    ctx.send("sah", { ronde: x.ronde, v: !lawan || o.otak.kamus.ada(lawan.huruf.join("")) });
    dengar.buka(x.kata);
  });
  dengarkan<Pandangan>("adu", (x) => { p = x; dengar.adu(x); });
  dengarkan<Pandangan>("jeda", (x) => { p = x; dengar.jeda(x); });
  // Server tidak menerima katanya: papannya dibuka lagi supaya bisa menyusun ulang.
  dengarkan("tolak", () => { terkirim = null; if (p) { p.siap[aku] = false; dengar.ronde(p); } });
  dengarkan("beda", () => dengar.beda());
  dengarkan<{ n: number }>("emote", (x) => dengar.emote(x.n));
  dengarkan("sambung", () => ctx.send("minta", {}));
  dengarkan<HasilKata>("hasil", (h) => dengar.selesai({ pemenang: h.pemenang, keluar: h.keluar !== null }));
  return {
    aku,
    mulai() { ctx.send("muat", { versi: VERSI_KATA }); ctx.send("minta", {}); },
    kirim(x) { if (!p) return; terkirim = { ronde: p.k.ronde, kata: x }; ctx.send("kirim", terkirim); },
    aksi(a) { ctx.send("aksi", a); },
    lanjut() { if (p?.laporan) ctx.send("lanjut", { ronde: p.laporan.ronde }); },
    emote(n) { ctx.send("emote", { n }); },
    jeda() {},
    tutup() { mati = true; for (const f of lepas) f(); },
  };
}
