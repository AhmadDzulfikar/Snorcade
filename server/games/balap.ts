import { z } from "zod";
import { type BarisAkhir, botBareng, type CatatanLap, ID_ORANG, type KabarLengkap, type Keadaan, kursiDari, type PaketRamai, PANJANG_KEADAAN } from "../../shared/balap/bareng";
import { ISI_POTONG, MAKS_POTONG, tercepat } from "../../shared/balap/bayangan";
import { BABAK } from "../../shared/balap/barang";
import { INFO_JURUS, type Jurus } from "../../shared/balap/jurus";
import { EFEK_ITEM, INFO_ITEM, type Item } from "../../shared/balap/itemTable";
import { bacaOpsi, DATA_PETA } from "../../shared/balap/lintasan";
import type { BikinGame } from "./kontrak";
import { Paket } from "./paket";

const LAP_MAKS = 10 * 60_000;
/** Setelah pemain pertama finish, yang lain punya 30 detik. */
export const SISA = 30_000;
/** Balapan yang tidak selesai-selesai tetap ditutup. */
const PALING_LAMA = 10 * 60_000;
/** Host yang diam selama ini diganti, asal masih ada pemain lain yang mengirim kabar. */
export const HOST_DIAM = 1_500;
/** Kabar terakhir paling lama segini supaya boleh jadi host. */
const HOST_HIDUP = 1_000;
const LAJU_POS = 1000 / 15;
/** Sebelum lampu hijau, host dipilih dari sambungan yang paling stabil. */
const PILIH_HOST = -1_300;

export interface HasilBalap { urutan: BarisAkhir[] }

const angka = z.number().min(-1e5).max(1e5);
const bulat = (maks: number) => z.int().min(0).max(maks);
const waktu = z.number().min(-60_000).max(PALING_LAMA * 2);
const detik = z.number().min(0).max(PALING_LAMA / 500);
const keadaan: z.ZodType<Keadaan> = z.array(angka).length(PANJANG_KEADAAN)
  .refine((k) => bulat(8191).safeParse(k[7]).success && bulat(400).safeParse(k[8]).success && bulat(99).safeParse(k[10]).success && bulat(9).safeParse(k[11]).success);
const pos = z.strictObject({ w: waktu, k: keadaan, b: z.array(keadaan).max(6).optional() });
const lapSah = z.strictObject({ id: z.string().max(8), lap: z.array(bulat(LAP_MAKS)).min(1).max(9) });
const siapa = z.string().max(8);
const item = z.enum(Object.keys(INFO_ITEM) as [Item, ...Item[]]);
const serangan = z.enum([...(Object.keys(INFO_ITEM) as Item[]), "kelapa"]);
const nomor = bulat(1e6);
const pesanItem = z.discriminatedUnion("j", [
  z.strictObject({ j: z.literal("ambil"), siapa, n: bulat(63), w: detik }),
  z.strictObject({ j: z.literal("pakai"), siapa, item, w: detik, ke: siapa.nullable(), b: z.tuple([nomor, bulat(9), angka, angka, angka, angka, z.int().min(-1).max(9), angka]).nullable() }),
  z.strictObject({ j: z.literal("kena"), siapa, oleh: serangan, dari: siapa.nullable(), tahan: z.boolean() }),
  z.strictObject({ j: z.literal("habis"), siapa, id: nomor }),
  z.strictObject({ j: z.literal("ayam"), siapa, n: bulat(9), ke: bulat(9999), w: detik }),
  z.strictObject({ j: z.literal("jurus"), siapa, jurus: z.enum(Object.keys(INFO_JURUS) as [Jurus, ...Jurus[]]), w: detik, ke: z.array(z.tuple([siapa, z.union([z.literal(-1), z.literal(1)])])).max(6) }),
  z.strictObject({ j: z.literal("gandeng"), siapa, ke: siapa.optional(), w: detik }),
]);
/** Rekaman Ghost, dipotong-potong. Isinya diperiksa laptop penerima sebelum dipakai. */
const potongan = z.strictObject({ ke: bulat(MAKS_POTONG - 1), dari: bulat(MAKS_POTONG), isi: z.string().min(1).max(ISI_POTONG) }).refine((x) => x.ke < x.dari);
const emote = z.strictObject({ n: bulat(5) });
/** Jeda antar emote, dijaga juga di sini. Sedikit lebih longgar daripada di layar, karena jaringannya tidak rata. */
const JEDA_EMOTE = 1_700;
const punyaGhost = z.strictObject({ tgl: z.number().min(0).max(1e14).nullable() });
const kosong = z.strictObject({});

export const balap: BikinGame<number> = (k) => {
  /** Kursi yang ikut balapan ini. Yang lain sedang di Garasi. */
  const S = k.ikut.flatMap((v, i) => (v ? [i] : []));
  const perKursi = <T>(v: () => T): T[] => k.ikut.map(v);
  const ramai = S.length > 2;
  const { peta } = bacaOpsi(k.opsi);
  const data = DATA_PETA[peta]!;
  const bot = botBareng(k.seed, k.opsi, S.length).map((b) => b.id);
  const peserta = [...bot, ...S.map((s) => ID_ORANG[s]!)];
  const penuh = data.panjang * data.lap;

  let host = S[0]!;
  let hostDipilih = !ramai;
  const muat = perKursi(() => false);
  const pergi = perKursi(() => false);
  /** Kapan terakhir mengirim posisi, dan total waktu tanpa kabar. */
  const dengar = perKursi(() => k.now());
  const sunyi = perKursi(() => 0);
  /** Rata-rata telat dan goyangnya kabar tiap pemain. Yang paling kecil paling cocok jadi host. */
  const lancar = perKursi(() => ({ telat: -1, goyang: 0 }));
  const catatan: Record<string, CatatanLap> = Object.fromEntries(peserta.map((id) => [id, { lap: [], total: null }]));
  const orang: KabarLengkap["orang"] = perKursi(() => null);
  let kabarBot: KabarLengkap["bot"] = null;
  const kotak: number[] = data.kotak.flatMap((x) => x.geser.map(() => 0));
  /** Perubahan pulau: waktunya ditentukan di sini, begitu ada yang masuk lap 2 dan lap 3. */
  const babak: KabarLengkap["babak"] = [null, null];
  /** Yang jurusnya sudah terpakai. Satu kali per balapan, dijaga juga di sini. */
  const jurus = new Set<string>();
  const gandengLagi = new Map<string, number>();
  let batas: number | null = null;
  let tutup = false;
  /** Yang boleh mengirim rekaman setelah balapan: laptop yang menghitung pembalap tercepat. */
  let perekam: number | null = null;
  /** Rekaman paling banyak dikirim dua kali per orang: saat menyamakan di awal, dan setelah finish. */
  const potong = perKursi(() => 0);
  /** Tanggal Ghost tiap orang. Undefined berarti belum mengabarkan. */
  const tglGhost = perKursi<number | null | undefined>(() => undefined);

  const jam = () => k.now() - k.mulaiAt();
  const keSemua = (tipe: string, isi: unknown) => { for (const s of S) k.kirim(s, tipe, isi, null); };
  const keLain = (dari: number, tipe: string, isi: unknown) => { for (const s of S) if (s !== dari) k.kirim(s, tipe, isi, dari); };
  /** Yang menunggu di Garasi diberi tahu balapannya sudah sampai mana. */
  const lapKini = () => ({ lap: Math.min(data.lap, 1 + Math.max(0, ...Object.values(catatan).map((c) => c.lap.length))), dari: data.lap });
  let lapTadi = 1;
  const kabariGarasi = () => { const x = lapKini(); if (x.lap === lapTadi) return; lapTadi = x.lap; k.ikut.forEach((v, s) => { if (!v) k.kirim(s, "tonton", x, null); }); };
  /** Mulai dari tiga pemain, posisi semua orang digabung jadi satu paket 15 kali per detik. */
  const paket = new Paket<PaketRamai[number]>(k.now, LAJU_POS, (isi) => keSemua("pos2", isi));
  /** Tiap pemain hanya boleh bicara tentang kart-nya sendiri. Host juga boleh bicara tentang bot. */
  const berhak = (dari: number, id: string) => id === ID_ORANG[dari] || (dari === host && bot.includes(id));
  const kenal = (id: string | null) => id === null || peserta.includes(id);

  const gantiHost = (s: number) => { host = s; dengar[s] = k.now(); if (bot.length) keSemua("host", { slot: s }); };
  /** Pemain dengan sambungan paling stabil, selain yang disebut. */
  const calonHost = (kecuali: number, hidup: number) => {
    const nilai = (s: number) => (lancar[s]!.telat < 0 ? 1e6 : lancar[s]!.telat + 4 * lancar[s]!.goyang + sunyi[s]! / 20);
    return S.filter((s) => s !== kecuali && muat[s] && !pergi[s] && k.now() - dengar[s]! < hidup).sort((a, b) => nilai(a) - nilai(b))[0];
  };
  const cek = () => {
    if (tutup) return;
    const beres = S.every((s) => catatan[ID_ORANG[s]!]!.total !== null || pergi[s]);
    if (!beres && k.now() < (batas ?? k.mulaiAt() + PALING_LAMA)) return;
    tutup = true;
    // Yang belum finish diberi waktu perkiraan dari kecepatan rata-ratanya. Pemain tetap tertulis "belum finish".
    const baris = peserta.map((id) => {
      const { lap, total } = catatan[id]!;
      const s = kursiDari(id);
      const akhir = s >= 0 ? orang[s] ? { w: orang[s]!.w, k: orang[s]!.k } : null : kabarBot ? { w: kabarBot.w, k: kabarBot.b[bot.indexOf(id)]! } : null;
      const kira = total ?? Math.round(Math.max(jam() + 1, akhir?.k ? (Math.max(1000, akhir.w) * penuh) / Math.max(20, akhir.k[9]!) : LAP_MAKS * 3));
      return { id, lap, kira, orang: s >= 0, total };
    }).sort((a, b) => a.kira - b.kira);
    const urutan: BarisAkhir[] = baris.map((b) => ({ id: b.id, lap: b.lap, total: b.total ?? (b.orang ? null : b.kira), perkiraan: b.total === null && !b.orang }));
    const juara = baris.find((b) => b.orang && b.total !== null);
    const cepat = tercepat(urutan);
    if (cepat) { const o = kursiDari(cepat.id); perekam = o >= 0 ? o : host; }
    k.selesai({ urutan } satisfies HasilBalap, juara ? kursiDari(juara.id) : null);
  };

  /** Lap dan finish. Mengembalikan false kalau waktunya tidak masuk akal. */
  const terimaLap = (dari: number, id: string, lap: number[]): boolean => {
    const c = catatan[id]!;
    if (lap.length > data.lap || lap.some((x) => x < data.lapMin)) return false;
    // Kabar ulangan karena jawaban kita belum sampai.
    if (c.total !== null || lap.length <= c.lap.length) { k.kirim(dari, "lap", { id, ...c }, null); return true; }
    const jumlah = lap.reduce((a, b) => a + b, 0);
    // Waktu yang diaku harus cocok dengan jam server. Yang sempat terputus boleh telat sebanyak lama putusnya.
    if (jumlah > jam() + 750 || (id === ID_ORANG[dari] && lap.length === data.lap && jumlah < jam() - 8_000 - sunyi[dari]! - (k.now() - dengar[dari]!))) return false;
    c.lap = lap;
    if (id === ID_ORANG[dari]) k.lap(dari, Math.min(...lap));
    if (lap.length === data.lap) {
      c.total = jumlah;
      if (id === ID_ORANG[dari]) batas = Math.min(batas ?? Infinity, k.now() + SISA);
    }
    keSemua("lap", { id, ...c });
    kabariGarasi();
    // Tandanya tampil 3 detik sebelumnya, ditambah sedikit waktu untuk kabarnya di jalan.
    const n = lap.length - 1;
    if (data.babak && (n === 0 || n === 1) && lap.length < data.lap && babak[n] === null) { const w = Math.round(jam() + BABAK.tanda * 1000 + 300) / 1000; babak[n] = w; keSemua("babak", { ke: n + 2, w }); }
    cek();
    return true;
  };

  const emoteTerakhir = perKursi(() => -Infinity);
  const terimaEmote = (dari: number, isi: unknown) => {
    const p = emote.safeParse(isi);
    if (p.success && k.now() - emoteTerakhir[dari]! >= JEDA_EMOTE) { emoteTerakhir[dari] = k.now(); keLain(dari, "emote", p.data); }
    return p.success;
  };
  const teruskanRekaman = (dari: number, isi: unknown) => {
    const p = potongan.safeParse(isi);
    if (!p.success || ++potong[dari]! > MAKS_POTONG * 2) return false;
    keLain(dari, "rekaman", p.data);
    return true;
  };
  /** Semua sudah menyebut tanggal Ghost-nya: yang paling baru mengirim punyanya, sekali untuk semua orang. */
  const samakanGhost = () => {
    const ada = S.filter((s) => !pergi[s]);
    if (ada.some((s) => tglGhost[s] === undefined)) return;
    const baru = ada.reduce((a, s) => ((tglGhost[s] ?? -1) > (tglGhost[a] ?? -1) ? s : a), ada[0]!);
    if (ada.some((s) => tglGhost[s] !== tglGhost[baru])) k.kirim(baru, "mintaGhost", {}, null);
    for (const s of ada) tglGhost[s] = tglGhost[baru];
  };
  return {
    paket: paket as Paket<unknown>,
    susulan: (dari, tipe, isi) => (!S.includes(dari) ? true : tipe === "emote" ? terimaEmote(dari, isi) : tipe !== "rekaman" ? true : dari === perekam ? teruskanRekaman(dari, isi) : true),
    pesan(dari, tipe, isi) {
      // Yang di Garasi tidak ikut campur di balapan orang lain.
      if (tutup || !S.includes(dari)) return true;
      switch (tipe) {
        // Menyamakan Ghost sebelum start: yang tanggalnya lebih baru mengirim punyanya.
        case "punyaGhost": {
          const p = punyaGhost.safeParse(isi);
          if (!p.success) return false;
          if (ramai) { tglGhost[dari] = p.data.tgl; samakanGhost(); } else keLain(dari, "punyaGhost", p.data);
          return true;
        }
        case "rekaman": return teruskanRekaman(dari, isi);
        case "emote": return terimaEmote(dari, isi);
        case "pos": {
          const p = pos.safeParse(isi);
          if (!p.success) return false;
          const now = k.now();
          if (now - dengar[dari]! > 1_000) sunyi[dari]! += now - dengar[dari]!;
          dengar[dari] = now;
          const { w, k: diri, b } = p.data;
          const l = lancar[dari]!;
          const telat = Math.min(2_000, Math.max(0, jam() - w));
          if (l.telat < 0) l.telat = telat; else { l.goyang += (Math.abs(telat - l.telat) - l.goyang) * 0.12; l.telat += (telat - l.telat) * 0.12; }
          orang[dari] = { w, k: diri };
          // Host lama yang baru bangun masih mengirim bot. Punya dia diabaikan.
          const sah = dari === host && b?.length === bot.length ? b : undefined;
          if (sah) kabarBot = { w, b: sah };
          const kabar = sah ? { w, k: diri, b: sah } : { w, k: diri };
          // Berdua langsung diteruskan, tanpa ditahan sedikit pun.
          if (ramai) paket.taruh(dari, { s: dari, ...kabar }); else keLain(dari, "pos", kabar);
          return true;
        }
        case "item": {
          const p = pesanItem.safeParse(isi);
          if (!p.success || !peserta.includes(p.data.siapa)) return false;
          const m = p.data;
          if (!berhak(dari, m.siapa)) return bot.includes(m.siapa);
          if (m.j === "pakai" && !kenal(m.ke)) return false;
          if (m.j === "kena" && !kenal(m.dari)) return false;
          if (m.j === "jurus") {
            if (!m.ke.every(([id]) => kenal(id))) return false;
            if (jurus.has(m.siapa)) return true;
            jurus.add(m.siapa);
          }
          if (m.j === "gandeng") {
            // Diputuskan laptop yang kursinya lebih depan, paling cepat 14 detik sekali per orang.
            const ke = m.ke ?? ID_ORANG[S.find((s) => s !== dari)!]!;
            if (m.siapa !== ID_ORANG[dari] || !S.includes(kursiDari(ke)) || kursiDari(ke) <= dari) return false;
            if ([m.siapa, ke].some((id) => k.now() < (gandengLagi.get(id) ?? 0))) return true;
            for (const id of [m.siapa, ke]) gandengLagi.set(id, k.now() + 14_000);
          }
          if (m.j === "ambil") {
            // Kotak yang sama diambil beberapa orang: yang kabarnya sampai duluan yang dapat.
            const lagi = kotak[m.n];
            if (lagi === undefined) return false;
            if (m.w < lagi) { k.kirim(dari, "ambilTolak", { n: m.n, siapa: m.siapa, lagi }, null); return true; }
            kotak[m.n] = Math.min(m.w, jam() / 1000 + 1) + EFEK_ITEM.kotakMuncul;
          }
          keLain(dari, "item", m);
          return true;
        }
        case "lap": {
          const p = lapSah.safeParse(isi);
          if (!p.success || !peserta.includes(p.data.id)) return false;
          if (!berhak(dari, p.data.id)) return bot.includes(p.data.id);
          return terimaLap(dari, p.data.id, p.data.lap);
        }
        case "muat":
          if (!kosong.safeParse(isi).success) return false;
          muat[dari] = true;
          return true;
        case "minta":
          if (!kosong.safeParse(isi).success) return false;
          k.kirim(dari, "keadaan", { host, lap: catatan, kotak, babak, jurus: [...jurus], orang, bot: kabarBot } satisfies KabarLengkap, null);
          return true;
      }
      return false;
    },
    siap: () => S.every((s) => muat[s] || pergi[s]),
    masuk(s) { if (S.includes(s)) pergi[s] = false; else k.kirim(s, "tonton", lapKini(), null); },
    pergi(s) {
      if (!S.includes(s)) return;
      pergi[s] = true;
      if (host === s) { const c = calonHost(s, Infinity) ?? S.find((x) => !pergi[x]); if (c !== undefined) gantiHost(c); }
      cek();
    },
    detak() {
      if (tutup) return;
      // Kabar selama hitung mundur sudah cukup untuk tahu sambungan siapa yang paling rata.
      if (!hostDipilih && jam() >= PILIH_HOST) { hostDipilih = true; const c = calonHost(-1, 2_500); if (c !== undefined && c !== host) gantiHost(c); }
      if (k.now() - dengar[host]! >= HOST_DIAM) { const c = calonHost(host, HOST_HIDUP); if (c !== undefined) gantiHost(c); }
      cek();
    },
    berikutnya: () => (tutup ? null : Math.min(k.now() + 500, batas ?? Infinity)),
  };
};
/** Berdua, sakelar bot belum ada di layar, jadi pilihan lama dari main ramai-ramai tidak berlaku. */
balap.rapikanOpsi = (opsi, orang) => (orang > 2 ? opsi : opsi % 8);
