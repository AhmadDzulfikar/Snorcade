import { z } from "zod";
import { WAKTU } from "../../shared/adu-kata/balance";
import { type Fase, type HasilKata, type Pandangan, pisahPilihan } from "../../shared/adu-kata/jaringan";
import { UKURAN } from "../../shared/adu-kata/papan";
import { adu, bacaKiriman, type Keadaan, type Kiriman, kocok, type Laporan, mulai, NAMA_JIMAT, pakaiKacamata, selipkan, tipex, waktuSusun } from "../../shared/adu-kata/pertarungan";
import type { SlotId } from "../../shared/protocol";
import type { BikinGame } from "./kontrak";

/** Kelonggaran untuk kiriman yang berangkat tepat saat waktunya habis. */
const TELAT = 1_600;
/** Paling lama menunggu kedua laptop memeriksa kamus. */
const PERIKSA = 2_500;
/** Paling lama menunggu animasi adu di kedua layar. */
const TONTON = 16_000;
/** Jeda sebelum ronde baru berjalan, supaya huruf barunya sempat jatuh. */
const NAPAS = 900;

const kotak = z.int().min(0).max(UKURAN - 1);
const skema = {
  muat: z.strictObject({ versi: z.string().max(24) }),
  aksi: z.discriminatedUnion("j", [
    z.strictObject({ j: z.literal("kocok") }), z.strictObject({ j: z.literal("kacamata") }),
    z.strictObject({ j: z.literal("tipex"), kotak, vokal: z.string().length(1) }), z.strictObject({ j: z.literal("simpan"), kotak: kotak.nullable() }),
  ]),
  kirim: z.strictObject({ ronde: z.int().min(1).max(999), kata: z.strictObject({ kotak: z.array(kotak).max(UKURAN), huruf: z.array(z.string().regex(/^(qu|[a-z])$/)).max(UKURAN) }).nullable() }),
  /** Kata bos dipilih laptop pemain, karena server tidak menyimpan kamus. */
  bos: z.strictObject({ ronde: z.int().min(1).max(999), kata: z.strictObject({ kotak: z.array(kotak).max(UKURAN), huruf: z.array(z.string().regex(/^(qu|[a-z])$/)).max(UKURAN) }).nullable() }),
  sah: z.strictObject({ ronde: z.int().min(1).max(999), v: z.boolean() }),
  lanjut: z.strictObject({ ronde: z.int().min(1).max(999) }),
  minta: z.strictObject({}),
  emote: z.strictObject({ n: z.int().min(0).max(5) }),
} as const;
const lain = (s: SlotId): SlotId => (s === 0 ? 1 : 0);
const DUA = [0, 1] as const;

export const kata: BikinGame = (g) => {
  const pilihan = pisahPilihan(g.opsi);
  const mode = pilihan.mode === "bos" ? "bos" : "pasangan";
  let k: Keadaan = mulai({ mode, seed: g.seed, jimat: DUA.map((s) => NAMA_JIMAT[g.bawaan[s] ?? -1] ?? null), lawan: mode === "bos" ? "uhu" : undefined, pakaiWaktu: true });
  let fase: Fase = "muat";
  let versi: [string | null, string | null] = [null, null];
  let beda = false;
  let batas: [number, number] = [0, 0];
  /** Rahasia sampai dua-duanya terkunci. */
  let kiriman: [Kiriman | null, Kiriman | null] = [null, null];
  let siap: [boolean, boolean] = [false, false];
  let kataBos: Kiriman | null = null;
  let sah: [boolean | null, boolean | null] = [null, null];
  let lanjut: [boolean, boolean] = [false, false];
  let sampai = 0;
  let laporan: Laporan | null = null;
  const ada: [boolean, boolean] = [true, true];
  let jeda: { sampai: number; sejak: number; siapa: SlotId } | null = null;
  /** Jatah menunggu yang terputus, dihitung per orang untuk satu pertarungan. */
  const jatah: [number, number] = [WAKTU.putus * 1000, WAKTU.putus * 1000];
  let tutup = false;

  const pandangan = (s: SlotId): Pandangan => ({
    fase, batas, siap, kirimanku: kiriman[s], jeda: jeda?.sampai ?? null, menunggu: jeda?.siapa ?? null, laporan,
    k: { ...k, pemain: k.pemain.map((p, i) => (i === lain(s) ? { ...p, papan: [] } : p)) },
  });
  const kabari = (tipe: string) => { for (const s of DUA) g.kirim(s, tipe, pandangan(s), null); };
  const akhiri = (keluar: SlotId | null) => {
    if (tutup) return;
    tutup = true;
    fase = "selesai";
    const pemenang = keluar !== null ? (mode === "bos" ? null : lain(keluar)) : k.selesai;
    g.selesai({ pemenang, ronde: k.ronde - 1, mode, keluar } satisfies HasilKata, mode === "pasangan" && (pemenang === 0 || pemenang === 1) ? pemenang : null);
  };
  const rondeBaru = () => {
    fase = "susun";
    laporan = null;
    kiriman = [null, null];
    siap = [false, false];
    kataBos = null;
    sah = [null, null];
    lanjut = [false, false];
    const mulaiAt = g.now() + NAPAS;
    batas = [mulaiAt + waktuSusun(k, 0) * 1000, mulaiAt + waktuSusun(k, 1) * 1000];
    if (jeda) jeda = { ...jeda, sejak: g.now() };
    kabari("ronde");
  };
  const buka = () => {
    fase = "periksa";
    sampai = g.now() + PERIKSA;
    // Baru di sini kata lawan dikirim. Laptop penerima memeriksanya di kamusnya sendiri.
    for (const s of DUA) g.kirim(s, "buka", { ronde: k.ronde, kata: kiriman }, null);
    // Yang tidak punya lawan untuk diperiksa langsung dianggap selesai.
    for (const s of DUA) if (!kiriman[lain(s)] || !ada[s]) sah[s] = true;
    if (sah[0] !== null && sah[1] !== null) hitung();
  };
  const hitung = () => {
    // `sah[s]` adalah penilaian pemain s atas kata lawannya.
    const x = adu(k, [sah[1] === false ? null : kiriman[0], sah[0] === false ? null : kiriman[1], ...(mode === "bos" ? [kataBos] : [])]);
    k = x.k;
    laporan = x.laporan;
    fase = "adu";
    sampai = g.now() + TONTON;
    kabari("adu");
  };
  const kunci = () => { if (fase === "susun" && siap[0] && siap[1]) buka(); };

  return {
    pesan(dari, tipe, isi) {
      if (tutup) return true;
      const baca = <T extends keyof typeof skema>(t: T) => skema[t].safeParse(isi) as { success: boolean; data?: z.infer<(typeof skema)[T]> };
      switch (tipe) {
        case "muat": {
          const p = baca("muat");
          if (!p.success) return false;
          versi[dari] = p.data!.versi;
          if (versi[0] !== null && versi[1] !== null && versi[0] !== versi[1] && !beda) { beda = true; for (const s of DUA) g.kirim(s, "beda", {}, null); }
          return true;
        }
        case "minta":
          if (!baca("minta").success) return false;
          g.kirim(dari, "keadaan", pandangan(dari), null);
          return true;
        case "emote": {
          const p = baca("emote");
          if (p.success) g.kirim(lain(dari), "emote", p.data!, dari);
          return p.success;
        }
        case "aksi": {
          const p = baca("aksi");
          if (!p.success) return false;
          if (fase !== "susun" || siap[dari]) return true;
          const a = p.data!;
          const baru = a.j === "kocok" ? kocok(k, dari) : a.j === "kacamata" ? pakaiKacamata(k, dari) : a.j === "tipex" ? tipex(k, dari, a.kotak, a.vokal) : selipkan(k, dari, a.kotak);
          if (baru) k = baru;
          g.kirim(dari, "papan", pandangan(dari), null);
          return true;
        }
        case "kirim": {
          const p = baca("kirim");
          if (!p.success) return false;
          const { ronde, kata } = p.data!;
          if (fase !== "susun" || ronde !== k.ronde || siap[dari]) return true;
          // Hurufnya harus benar-benar ada di papan pengirim, dan katanya belum pernah dia pakai.
          if (kata && !bacaKiriman(k.pemain[dari]!, kata)) { g.kirim(dari, "tolak", { ronde }, null); return true; }
          kiriman[dari] = kata;
          siap[dari] = true;
          for (const s of DUA) g.kirim(s, "siap", { siap, ronde }, null);
          kunci();
          return true;
        }
        case "bos": {
          const p = baca("bos");
          if (!p.success || mode !== "bos") return false;
          if (p.data!.ronde === k.ronde && fase === "susun" && !kataBos && p.data!.kata && bacaKiriman(k.pemain[2]!, p.data!.kata)) kataBos = p.data!.kata;
          return true;
        }
        case "sah": {
          const p = baca("sah");
          if (!p.success) return false;
          if (fase === "periksa" && p.data!.ronde === k.ronde && sah[dari] === null) { sah[dari] = p.data!.v; if (sah[0] !== null && sah[1] !== null) hitung(); }
          return true;
        }
        case "lanjut": {
          const p = baca("lanjut");
          if (!p.success) return false;
          if (fase === "adu" && p.data!.ronde === laporan!.ronde) { lanjut[dari] = true; if (DUA.every((s) => lanjut[s] || !ada[s])) { if (k.selesai !== null) akhiri(null); else rondeBaru(); } }
          return true;
        }
      }
      return false;
    },
    siap: () => DUA.every((s) => versi[s] !== null || !ada[s]),
    masuk() {},
    pergi(s) { ada[s] = false; akhiri(s); },
    /** Koneksi hilang tapi tempatnya masih disimpan: waktunya dijeda. */
    putus(s) {
      ada[s] = false;
      if (tutup || jeda || jatah[s] <= 0) return;
      jeda = { siapa: s, sejak: g.now(), sampai: g.now() + jatah[s] };
      g.kirim(lain(s), "jeda", pandangan(lain(s)), null);
    },
    sambung(s) {
      ada[s] = true;
      if (jeda?.siapa === s) lepasJeda();
      g.kirim(s, "keadaan", pandangan(s), null);
    },
    detak() {
      if (tutup) return;
      const now = g.now();
      if (jeda && now >= jeda.sampai) lepasJeda();
      if (fase === "muat" && now >= g.mulaiAt()) return rondeBaru();
      if (fase === "susun" && !jeda && DUA.every((s) => siap[s] || now >= batas[s] + TELAT)) { siap = [true, true]; buka(); } else if (fase === "periksa" && now >= sampai) { sah = [sah[0] ?? true, sah[1] ?? true]; hitung(); } else if (fase === "adu" && now >= sampai) { if (k.selesai !== null) akhiri(null); else rondeBaru(); }
    },
    berikutnya() {
      if (tutup) return null;
      const t = [jeda?.sampai ?? Infinity];
      if (fase === "muat") t.push(g.mulaiAt());
      if (fase === "susun" && !jeda) t.push(Math.max(...DUA.map((s) => (siap[s] ? 0 : batas[s] + TELAT))));
      if (fase === "periksa" || fase === "adu") t.push(sampai);
      return Math.max(g.now() + 50, Math.min(...t));
    },
  };
  /** Waktu yang terbuang selama jeda dikembalikan ke dua-duanya. */
  function lepasJeda() {
    if (!jeda) return;
    const lama = g.now() - jeda.sejak;
    jatah[jeda.siapa] = Math.max(0, jeda.sampai - g.now());
    if (fase === "susun") batas = [batas[0] + lama, batas[1] + lama];
    jeda = null;
    kabari("jeda");
  }
};
