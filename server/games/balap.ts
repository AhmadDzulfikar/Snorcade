import { z } from "zod";
import { type BarisAkhir, botBerdua, type CatatanLap, ID_ORANG, type KabarLengkap, type Keadaan, PANJANG_KEADAAN } from "../../shared/balap/bareng";
import { ISI_POTONG, MAKS_POTONG, tercepat } from "../../shared/balap/bayangan";
import { BABAK } from "../../shared/balap/barang";
import { INFO_JURUS, type Jurus } from "../../shared/balap/jurus";
import { EFEK_ITEM, INFO_ITEM, type Item } from "../../shared/balap/itemTable";
import { bacaOpsi, DATA_PETA } from "../../shared/balap/lintasan";
import type { SlotId } from "../../shared/protocol";
import type { BikinGame } from "./kontrak";

const LAP_MAKS = 10 * 60_000;
/** Setelah pemain pertama finish, pemain satunya punya 30 detik. */
export const SISA = 30_000;
/** Balapan yang tidak selesai-selesai tetap ditutup. */
const PALING_LAMA = 10 * 60_000;
/** Host yang diam selama ini diganti, asal pemain satunya masih mengirim kabar. */
export const HOST_DIAM = 1_500;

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
  z.strictObject({ j: z.literal("gandeng"), siapa, w: detik }),
]);
/** Rekaman Ghost, dipotong-potong. Isinya diperiksa laptop penerima sebelum dipakai. */
const potongan = z.strictObject({ ke: bulat(MAKS_POTONG - 1), dari: bulat(MAKS_POTONG), isi: z.string().min(1).max(ISI_POTONG) }).refine((x) => x.ke < x.dari);
const emote = z.strictObject({ n: bulat(5) });
/** Jeda antar emote, dijaga juga di sini. Sedikit lebih longgar daripada di layar, karena jaringannya tidak rata. */
const JEDA_EMOTE = 1_700;
const punyaGhost = z.strictObject({ tgl: z.number().min(0).max(1e14).nullable() });
const kosong = z.strictObject({});
const lain = (s: SlotId): SlotId => (s === 0 ? 1 : 0);

export const balap: BikinGame = (k) => {
  const { peta } = bacaOpsi(k.opsi);
  const data = DATA_PETA[peta]!;
  const bot = botBerdua(k.seed, k.opsi).map((b) => b.id);
  const peserta = [...bot, ...ID_ORANG];
  const penuh = data.panjang * data.lap;

  let host: SlotId = 0;
  const muat: [boolean, boolean] = [false, false];
  const pergi: [boolean, boolean] = [false, false];
  /** Kapan terakhir mengirim posisi, dan total waktu tanpa kabar. */
  const dengar: [number, number] = [k.now(), k.now()];
  const sunyi: [number, number] = [0, 0];
  const catatan: Record<string, CatatanLap> = Object.fromEntries(peserta.map((id) => [id, { lap: [], total: null }]));
  const orang: KabarLengkap["orang"] = [null, null];
  let kabarBot: KabarLengkap["bot"] = null;
  const kotak: number[] = data.kotak.flatMap((x) => x.geser.map(() => 0));
  /** Perubahan pulau: waktunya ditentukan di sini, begitu ada yang masuk lap 2 dan lap 3. */
  const babak: KabarLengkap["babak"] = [null, null];
  /** Yang jurusnya sudah terpakai. Satu kali per balapan, dijaga juga di sini. */
  const jurus = new Set<string>();
  let gandengLagi = -Infinity;
  let batas: number | null = null;
  let tutup = false;
  /** Yang boleh mengirim rekaman setelah balapan: laptop yang menghitung pembalap tercepat. */
  let perekam: SlotId | null = null;
  /** Rekaman paling banyak dikirim dua kali per orang: saat menyamakan di awal, dan setelah finish. */
  const potong: [number, number] = [0, 0];

  const jam = () => k.now() - k.mulaiAt();
  const keSemua = (tipe: string, isi: unknown) => { for (const s of [0, 1] as const) k.kirim(s, tipe, isi, null); };
  /** Tiap pemain hanya boleh bicara tentang kart-nya sendiri. Host juga boleh bicara tentang bot. */
  const berhak = (dari: SlotId, id: string) => id === ID_ORANG[dari] || (dari === host && bot.includes(id));
  const kenal = (id: string | null) => id === null || peserta.includes(id);

  const gantiHost = (s: SlotId) => { host = s; dengar[s] = k.now(); keSemua("host", { slot: s }); };
  const cek = () => {
    if (tutup) return;
    const beres = ([0, 1] as const).every((s) => catatan[ID_ORANG[s]]!.total !== null || pergi[s]);
    if (!beres && k.now() < (batas ?? k.mulaiAt() + PALING_LAMA)) return;
    tutup = true;
    // Yang belum finish diberi waktu perkiraan dari kecepatan rata-ratanya. Pemain tetap tertulis "belum finish".
    const baris = peserta.map((id) => {
      const { lap, total } = catatan[id]!;
      const s = ID_ORANG.indexOf(id as "p0");
      const akhir = s >= 0 ? orang[s] ? { w: orang[s]!.w, k: orang[s]!.k } : null : kabarBot ? { w: kabarBot.w, k: kabarBot.b[bot.indexOf(id)]! } : null;
      const kira = total ?? Math.round(Math.max(jam() + 1, akhir?.k ? (Math.max(1000, akhir.w) * penuh) / Math.max(20, akhir.k[9]!) : LAP_MAKS * 3));
      return { id, lap, kira, orang: s >= 0, total };
    }).sort((a, b) => a.kira - b.kira);
    const urutan: BarisAkhir[] = baris.map((b) => ({ id: b.id, lap: b.lap, total: b.total ?? (b.orang ? null : b.kira), perkiraan: b.total === null && !b.orang }));
    const juara = baris.find((b) => b.orang && b.total !== null);
    const cepat = tercepat(urutan);
    if (cepat) { const o = ID_ORANG.indexOf(cepat.id as "p0"); perekam = o >= 0 ? (o as SlotId) : host; }
    k.selesai({ urutan } satisfies HasilBalap, juara ? (ID_ORANG.indexOf(juara.id as "p0") as SlotId) : null);
  };

  /** Lap dan finish. Mengembalikan false kalau waktunya tidak masuk akal. */
  const terimaLap = (dari: SlotId, id: string, lap: number[]): boolean => {
    const c = catatan[id]!;
    if (lap.length > data.lap || lap.some((x) => x < data.lapMin)) return false;
    // Kabar ulangan karena jawaban kita belum sampai.
    if (c.total !== null || lap.length <= c.lap.length) { k.kirim(dari, "lap", { id, ...c }, null); return true; }
    const jumlah = lap.reduce((a, b) => a + b, 0);
    // Waktu yang diaku harus cocok dengan jam server. Yang sempat terputus boleh telat sebanyak lama putusnya.
    if (jumlah > jam() + 750 || (id === ID_ORANG[dari] && lap.length === data.lap && jumlah < jam() - 8_000 - sunyi[dari] - (k.now() - dengar[dari]))) return false;
    c.lap = lap;
    if (id === ID_ORANG[dari]) k.lap(dari, Math.min(...lap));
    if (lap.length === data.lap) {
      c.total = jumlah;
      if (id === ID_ORANG[dari]) batas = Math.min(batas ?? Infinity, k.now() + SISA);
    }
    keSemua("lap", { id, ...c });
    // Tandanya tampil 3 detik sebelumnya, ditambah sedikit waktu untuk kabarnya di jalan.
    const n = lap.length - 1;
    if (data.babak && (n === 0 || n === 1) && lap.length < data.lap && babak[n] === null) { const w = Math.round(jam() + BABAK.tanda * 1000 + 300) / 1000; babak[n] = w; keSemua("babak", { ke: n + 2, w }); }
    cek();
    return true;
  };

  const emoteTerakhir: [number, number] = [-Infinity, -Infinity];
  const terimaEmote = (dari: SlotId, isi: unknown) => {
    const p = emote.safeParse(isi);
    if (p.success && k.now() - emoteTerakhir[dari] >= JEDA_EMOTE) { emoteTerakhir[dari] = k.now(); k.kirim(lain(dari), "emote", p.data, dari); }
    return p.success;
  };
  const teruskanRekaman = (dari: SlotId, isi: unknown) => {
    const p = potongan.safeParse(isi);
    if (!p.success || ++potong[dari] > MAKS_POTONG * 2) return false;
    k.kirim(lain(dari), "rekaman", p.data, dari);
    return true;
  };
  return {
    susulan: (dari, tipe, isi) => (tipe === "emote" ? terimaEmote(dari, isi) : tipe !== "rekaman" ? true : dari === perekam ? teruskanRekaman(dari, isi) : true),
    pesan(dari, tipe, isi) {
      if (tutup) return true;
      switch (tipe) {
        // Menyamakan Ghost sebelum start: yang tanggalnya lebih baru mengirim punyanya.
        case "punyaGhost": {
          const p = punyaGhost.safeParse(isi);
          if (p.success) k.kirim(lain(dari), "punyaGhost", p.data, dari);
          return p.success;
        }
        case "rekaman": return teruskanRekaman(dari, isi);
        case "emote": return terimaEmote(dari, isi);
        case "pos": {
          const p = pos.safeParse(isi);
          if (!p.success) return false;
          const now = k.now();
          if (now - dengar[dari] > 1_000) sunyi[dari] += now - dengar[dari];
          dengar[dari] = now;
          const { w, k: diri, b } = p.data;
          orang[dari] = { w, k: diri };
          // Host lama yang baru bangun masih mengirim bot. Punya dia diabaikan.
          const sah = dari === host && b?.length === bot.length ? b : undefined;
          if (sah) kabarBot = { w, b: sah };
          k.kirim(lain(dari), "pos", sah ? { w, k: diri, b: sah } : { w, k: diri }, dari);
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
            // Diputuskan laptop pemain pertama, paling cepat 14 detik sekali.
            if (m.siapa !== ID_ORANG[0]) return false;
            if (k.now() < gandengLagi) return true;
            gandengLagi = k.now() + 14_000;
          }
          if (m.j === "ambil") {
            // Kotak yang sama diambil dua orang: yang kabarnya sampai duluan yang dapat.
            const lagi = kotak[m.n];
            if (lagi === undefined) return false;
            if (m.w < lagi) { k.kirim(dari, "ambilTolak", { n: m.n, siapa: m.siapa, lagi }, null); return true; }
            kotak[m.n] = Math.min(m.w, jam() / 1000 + 1) + EFEK_ITEM.kotakMuncul;
          }
          k.kirim(lain(dari), "item", m, dari);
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
    siap: () => ([0, 1] as const).every((s) => muat[s] || pergi[s]),
    masuk(s) { pergi[s] = false; },
    pergi(s) { pergi[s] = true; if (host === s && !pergi[lain(s)]) gantiHost(lain(s)); cek(); },
    detak() {
      if (tutup) return;
      const now = k.now();
      const dia = lain(host);
      if (muat[dia] && !pergi[dia] && now - dengar[host] >= HOST_DIAM && now - dengar[dia] < 700) gantiHost(dia);
      cek();
    },
    berikutnya: () => (tutup ? null : Math.min(k.now() + 500, batas ?? Infinity)),
  };
};
