import { z } from "zod";
import { ambil, bukaRingkas, kemajuan, kunci, type Meja, type MejaRingkas, NAMPAN_MAKS, pindah, ringkas, satukan, selesai } from "../../shared/puzzle/aturan";
import { type GerakTangan, type InfoPuzzle, JUMLAH_KEPING, kelompokDi, KURSI_PUZZLE, LAJU_TANGAN, type PilihanPuzzle, type SimpananServer, type StatusPuzzle, tempatDari, terapkan, type UbahPuzzle } from "../../shared/puzzle/jaringan";
import { GAYA } from "../../shared/puzzle/potong";
import type { BikinGame } from "./kontrak";
import { Paket } from "./paket";

/** Tidak ada gerakan selama ini: waktunya berhenti. */
export const DIAM = 3 * 60_000;
/** Paling cepat menulis ke penyimpanan. */
export const JEDA_SIMPAN = 5_000;
const N = 2600;
const bulat = (a: number, b: number) => z.int().min(a).max(b);
const keping = bulat(0, N - 1);
const posisi = z.number().min(-400_000).max(400_000);
const tempat = z.tuple([bulat(0, 3), posisi, posisi]);
const teks = (n: number) => z.string().trim().min(1).max(n * 4).refine((s) => [...s].length <= n && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s.replace(/\u200d|\ufe0f/g, "")));
const idGambar = z.string().regex(/^[a-z0-9-]{1,64}$/);
const pilihan = z.strictObject({ gambar: idGambar, jumlah: z.union(JUMLAH_KEPING.map((n) => z.literal(n))), gaya: z.enum(GAYA), kejutan: z.boolean(), mode: z.enum(["garis", "polos"]), putar: z.boolean(), bayangan: z.boolean() });
const info = pilihan.extend({ kunci: z.string().regex(/^[a-z0-9-]{8,64}$/), judul: teks(40), n: bulat(2, N), w: bulat(1000, 32_767), h: bulat(1000, 32_767), benih: z.int().min(0).max(2 ** 32), bawaan: z.boolean() });
const S = {
  minta: z.strictObject({}),
  lepas: z.strictObject({}),
  pilih: pilihan,
  mau: z.strictObject({ gambar: idGambar.nullable() }),
  mulai: z.strictObject({ info, lama: z.number().min(0).max(4e9), petunjuk: bulat(0, 3), z: bulat(0, 2 ** 31), nampan: z.array(z.strictObject({ nama: teks(16), warna: bulat(0, 5) }).nullable()).max(NAMPAN_MAKS) }),
  usul: z.strictObject({ kunci: z.string().max(64), lama: z.number().min(0).max(4e9), petunjuk: bulat(0, 3), z: bulat(0, 2 ** 31), nampan: z.array(z.strictObject({ nama: teks(16), warna: bulat(0, 5) }).nullable()).max(NAMPAN_MAKS) }),
  isiUsul: z.strictObject({ g: z.array(z.array(z.int()).min(6).max(N + 6)).max(600) }),
  isi: z.strictObject({ g: z.array(z.array(z.int()).min(6).max(N + 6)).max(600) }),
  ambil: z.strictObject({ g: z.array(keping).min(1).max(400), u: bulat(0, 2 ** 31) }),
  taruh: z.strictObject({ g: z.array(keping).min(1).max(400), t: z.array(tempat).min(1).max(400), gabung: z.array(keping).max(24), kunci: z.boolean(), pinggir: bulat(0, 24), u: bulat(0, 2 ** 31) }),
  putar: z.strictObject({ g: keping, t: tempat }),
  gerak: z.strictObject({ x: posisi, y: posisi, d: z.tuple([posisi, posisi]).optional() }),
  ratakan: z.strictObject({ t: z.array(z.tuple([keping, posisi, posisi])).min(1).max(600) }),
  nampan: z.strictObject({ n: bulat(0, NAMPAN_MAKS - 1), isi: z.strictObject({ nama: teks(16), warna: bulat(0, 5) }).nullable() }),
  masuk: z.strictObject({ g: z.array(keping).min(1).max(400), n: bulat(-1, NAMPAN_MAKS - 1) }),
  tunjuk: z.strictObject({ x: posisi, y: posisi }),
  petunjuk: z.strictObject({}),
  punya: z.strictObject({ v: bulat(0, 100) }),
  butuh: z.strictObject({}),
  rekor: z.strictObject({ daftar: z.array(z.unknown()).max(60) }),
  lagi: z.strictObject({}),
} as const;
type Pesan = { [K in keyof typeof S]: z.infer<(typeof S)[K]> };
const BAWAAN: PilihanPuzzle = { gambar: "starry-night", jumlah: 150, gaya: "ombak", kejutan: false, mode: "garis", putar: false, bayangan: false };
const SEMUA = Array.from({ length: KURSI_PUZZLE }, (_, i) => i);

/** Puzzle untuk satu sampai enam orang. Server menjaga siapa memegang apa, dan tidak pernah tahu bentuk keping atau melihat gambarnya. */
export const puzzle: BikinGame<number> = (k) => {
  const ada = SEMUA.map(() => false);
  const online = SEMUA.map(() => false);
  let tahap: StatusPuzzle["tahap"] = "pilih";
  let pemegang = -1;
  let pilih: PilihanPuzzle = (k.ingat.pilihan as PilihanPuzzle | undefined) ?? BAWAAN;
  let mau: (string | null)[] = SEMUA.map(() => null);
  let kini: InfoPuzzle | null = null;
  let meja: Meja | null = null;
  let datang: { r: MejaRingkas; g: number[][] } | null = null;
  /** Versi yang lebih jauh dari pemain lain. Hanya diterima selama belum ada yang bergerak. */
  const usulan: ({ r: MejaRingkas; g: number[][]; lama: number } | null)[] = SEMUA.map(() => null);
  let disentuh = false;
  let punya = SEMUA.map(() => 0);
  let sumbangan = new Map<string, { pasang: number; pinggir: number; akhir: boolean }>();
  let lama = 0;
  let sejak: number | null = null;
  let gerakAkhir = 0;
  let petunjuk = 0;
  let kotor = false;
  let simpanAkhir = 0;
  /** Yang sedang mengirim berkas ke kursi ini, supaya tidak diminta dua kali. */
  const antar: (number | null)[] = SEMUA.map(() => null);

  const semua = (tipe: string, isi: unknown, dari: number | null = null) => { for (const s of SEMUA) if (ada[s] && s !== dari) k.kirim(s, tipe, isi, dari); };
  const status = (): StatusPuzzle => ({ tahap, pemegang, pilihan: pilih, mau: [...mau], info: kini, waktu: { lama, sejak }, punya: [...punya], sumbangan: [...sumbangan].map(([nama, x]) => ({ nama, ...x })), petunjuk });
  const kabari = () => semua("status", status());
  /** Mulai dari tiga orang, gerakan semua tangan digabung. Berdua langsung diteruskan, tanpa ditahan sedikit pun. */
  const paket = new Paket<GerakTangan & { s: number }>(k.now, LAJU_TANGAN, (isi) => semua("gerak2", isi));
  const ubah = (u: UbahPuzzle) => { if ("s" in u) paket.buang(u.s); terapkan(meja!, u); semua("ubah", u); kotor = true; };
  const jalan = () => { const now = k.now(); gerakAkhir = now; disentuh = true; if (tahap === "main" && sejak === null) { sejak = now; kabari(); } };
  const berhenti = () => { if (sejak !== null) { lama += k.now() - sejak; sejak = null; } };
  /** Yang datang pertama memegang kotak. Kalau dia pergi, orang berikutnya menggantikan. */
  const gantiPemegang = () => { if (pemegang >= 0 && ada[pemegang]) return; pemegang = SEMUA.find((s) => ada[s] && online[s]) ?? SEMUA.find((s) => ada[s]) ?? -1; };
  const lamaKini = () => lama + (sejak === null ? 0 : k.now() - sejak);
  const catat = () => { if (tahap === "main" && meja && kini) { k.ingat.main = { status: { pilihan: pilih, info: kini, petunjuk, waktu: lamaKini(), tahap: "main" }, meja: { ...ringkas(meja), pegang: [] } } satisfies SimpananServer; } else delete k.ingat.main; k.simpanIngatan(); kotor = false; simpanAkhir = k.now(); };
  const mulaiMain = (m: Meja) => { meja = m; disentuh = false; usulan.fill(null); tahap = "main"; datang = null; sumbangan = new Map(); sejak = null; mau = SEMUA.map(() => null); catat(); };
  /** Minta satu orang yang sudah punya berkasnya mengirim ke kursi ini. */
  const carikan = (s: number) => { const dari = SEMUA.find((x) => x !== s && ada[x] && online[x] && punya[x] === 100); if (dari === undefined) return; antar[s] = dari; k.kirim(dari, "kirimKe", { ke: s }, null); };
  const samakan = (s: number) => { if (meja) k.kirim(s, "meja", ringkas(meja), null); };
  const lepasTangan = (s: number) => { if (meja && [...meja.kelompok.values()].some((g) => g.pegang === s)) ubah({ j: "lepas", s }); };
  /** Balik ke rak. Progresnya sudah tersimpan di browser semua pemain. */
  const kembali = () => { berhenti(); tahap = "pilih"; kini = null; meja = null; datang = null; lama = 0; petunjuk = 0; punya = SEMUA.map(() => 0); catat(); };
  const usai = () => { berhenti(); tahap = "selesai"; catat(); kabari(); };

  // Server sempat tertidur atau dimulai ulang: lanjut dari posisi terakhir yang tersimpan.
  const lalu = k.ingat.main as SimpananServer | undefined;
  if (lalu) { const m = bukaRingkas(lalu.meja); if (m && lalu.status.info) { meja = m; kini = lalu.status.info; pilih = lalu.status.pilihan; petunjuk = lalu.status.petunjuk; lama = lalu.status.waktu; tahap = "main"; } }

  const aksi: { [K in keyof Pesan]: (s: number, d: Pesan[K]) => void } = {
    minta(s) { k.kirim(s, "status", status(), null); if (meja) k.kirim(s, "meja", ringkas(meja), null); },
    lepas(s) { lepasTangan(s); },
    pilih(s, d) { if (s !== pemegang || (tahap !== "pilih" && tahap !== "selesai")) return; pilih = d; k.ingat.pilihan = d; kabari(); },
    mau(s, d) { mau[s] = d.gambar; kabari(); },
    mulai(s, d) {
      if (s !== pemegang || (tahap !== "pilih" && tahap !== "selesai")) return;
      kini = d.info;
      pilih = pilihan.parse({ gambar: kini.gambar, jumlah: kini.jumlah, gaya: kini.gaya, kejutan: kini.kejutan, mode: kini.mode, putar: kini.putar, bayangan: kini.bayangan });
      lama = d.lama; sejak = null; petunjuk = d.petunjuk;
      punya = SEMUA.map((x) => (x === s ? 100 : 0));
      meja = null;
      datang = { r: { n: kini.n, w: kini.w, h: kini.h, mode: kini.mode, putar: kini.putar, z: d.z, nampan: d.nampan, petunjuk, g: [] }, g: [] };
      tahap = "siap";
      kabari();
    },
    isi(s, d) {
      if (s !== pemegang || tahap !== "siap" || !datang) return;
      datang.g.push(...d.g);
      if (datang.g.reduce((n, g) => n + g.length - 5, 0) < datang.r.n) return;
      const m = bukaRingkas({ ...datang.r, g: datang.g });
      // Isinya tidak lengkap atau kembar: balik ke pilihan, bukan memulai puzzle yang rusak.
      if (!m) { tahap = "pilih"; kini = null; datang = null; k.kirim(s, "gagalMulai", {}, null); return kabari(); }
      mulaiMain(m);
      kabari();
      semua("meja", ringkas(m));
      for (const x of SEMUA) if (ada[x] && x !== s) carikan(x);
    },
    usul(s, d) { if (tahap === "main" && kini && meja && !disentuh && d.kunci === kini.kunci) usulan[s] = { r: { n: kini.n, w: kini.w, h: kini.h, mode: kini.mode, putar: kini.putar, z: d.z, nampan: d.nampan, petunjuk: d.petunjuk, g: [] }, g: [], lama: d.lama }; },
    isiUsul(s, d) {
      const u = usulan[s];
      if (!u || !meja) return;
      u.g.push(...d.g);
      const banyak = u.g.reduce((n, g) => n + g.length - 5, 0);
      if (banyak < u.r.n) return;
      usulan[s] = null;
      const m = disentuh || banyak > u.r.n ? null : bukaRingkas({ ...u.r, g: u.g });
      if (!m || kemajuan(m) <= kemajuan(meja)) return;
      meja = m; lama = u.lama; petunjuk = u.r.petunjuk;
      catat();
      kabari();
      semua("meja", ringkas(m));
    },
    ambil(s, d) {
      if (!meja || tahap !== "main") return;
      const z0 = meja.z + 1;
      const [dapat, tidak]: [number[], number[]] = [[], []];
      for (const i of new Set(d.g)) (i < meja.n && ambil(meja, meja.di[i]!, s) ? dapat : tidak).push(i);
      jalan();
      if (dapat.length) ubah({ j: "ambil", s, g: dapat, z: z0, u: d.u });
      // Yang kalah cepat: kepingnya lepas pelan dari tangannya, balik ke tempat menurut server.
      if (tidak.length) k.kirim(s, "tolak", { g: tidak.filter((i) => i < meja!.n).map((i) => { const g = kelompokDi(meja!, i); return [i, g.k, g.x, g.y, g.pegang ?? -1, g.kunci ? 1 : 0]; }) }, null);
    },
    putar(s, d) { if (!meja?.putar || d.g >= meja.n || !pindah(meja, meja.di[d.g]!, s, tempatDari(d.t))) return; jalan(); semua("putar", { s, g: d.g, t: d.t }, s); },
    taruh(s, d) {
      if (!meja || tahap !== "main" || d.g.length !== d.t.length) return;
      const m = meja;
      const boleh = d.g.map((i, n) => ({ i, t: d.t[n]! })).filter(({ i, t }) => i < m.n && pindah(m, m.di[i]!, s, tempatDari(t)));
      // Laptopnya sudah lebih dulu menebak hasil yang ternyata tidak terjadi, misalnya karena kepingnya diambil orang lain. Kirim meja yang benar.
      if (!boleh.length) return samakan(s);
      jalan();
      const pertama = boleh[0]!.i;
      const gabung: number[] = [];
      // Yang diam menentukan tempatnya. Kelompok yang sedang dipegang orang lain tidak ikut.
      if (boleh.length === 1) for (const i of d.gabung) if (i < m.n && satukan(m, m.di[i]!, m.di[pertama]!, s)) gabung.push(i);
      const kunciIni = d.kunci && boleh.filter(({ i }) => kunci(m, m.di[i]!, s)).length > 0;
      const g0 = kelompokDi(m, pertama);
      const t = boleh.map(({ i }) => { const g = kelompokDi(m, i); return [g.k, g.x, g.y]; });
      ubah({ j: "taruh", s, g: boleh.map((x) => x.i), t, gabung, kunci: kunciIni, z: g0.kunci ? 0 : m.z + 1, u: d.u });
      if (boleh.length < d.g.length || gabung.length < d.gabung.length || kunciIni !== d.kunci) samakan(s);
      if (gabung.length || kunciIni) {
        const nama = k.nama(s) || "Dia";
        const c = sumbangan.get(nama) ?? { pasang: 0, pinggir: 0, akhir: false };
        c.pasang += Math.max(1, gabung.length); c.pinggir += d.pinggir;
        sumbangan.set(nama, c);
        if (selesai(m)) { for (const x of sumbangan.values()) x.akhir = false; c.akhir = true; usai(); }
      }
    },
    gerak(s, d) { if (tahap !== "main") return; if (d.d) jalan(); if (ada.filter(Boolean).length > 2) paket.taruh(s, { s, ...d }); else semua("gerak", { s, ...d } satisfies GerakTangan & { s: number }, s); },
    ratakan(s, d) { if (!meja || tahap !== "main") return; const m = meja; const t = d.t.filter(([i]) => { if (i >= m.n) return false; const g = kelompokDi(m, i); return g.pegang === null && !g.kunci; }); if (t.length) { jalan(); ubah({ j: "ratakan", s, t: t.map(([i, x, y]) => [i, Math.round(x), Math.round(y)]) }); } },
    nampan(_s, d) { if (!meja) return; ubah({ j: "nampan", n: d.n, isi: d.isi }); },
    masuk(s, d) { if (!meja || (d.n >= 0 && !meja.nampan[d.n])) return; const m = meja; const g = d.g.filter((i) => { if (i >= m.n) return false; const q = kelompokDi(m, i); return !q.kunci && (q.pegang === null || q.pegang === s); }); if (g.length) { jalan(); ubah({ j: "masuk", g, n: d.n, z: m.z + 1 }); } },
    tunjuk(s, d) { semua("tunjuk", { s, ...d }); },
    petunjuk(s) { if (tahap !== "main" || petunjuk >= 3) return; petunjuk++; if (meja) meja.petunjuk = petunjuk; kotor = true; kabari(); k.kirim(s, "petunjuk", {}, null); },
    punya(s, d) { punya[s] = d.v; if (d.v === 100) antar[s] = null; kabari(); },
    butuh(s) { if (kini && punya[s] !== 100) carikan(s); },
    rekor(s, d) { semua("rekor", { daftar: d.daftar }, s); },
    lagi(s) { if (s !== pemegang || (tahap !== "selesai" && tahap !== "main")) return; lepasTangan(s); kembali(); kabari(); },
  };
  const pergi = (s: number) => {
    /** Menekan Keluar, bukan sekadar terputus. */ const sengaja = online[s];
    ada[s] = online[s] = false;
    mau[s] = null; punya[s] = 0;
    lepasTangan(s);
    SEMUA.forEach((x) => { if (antar[x] === s) { antar[x] = null; if (ada[x]) carikan(x); } });
    if (pemegang === s) { pemegang = -1; gantiPemegang(); if (tahap === "siap") { tahap = "pilih"; kini = null; datang = null; } }
    // Semua orang keluar baik-baik: mejanya dibereskan, dan puzzlenya menunggu di rak "Belum selesai". Kalau cuma terputus, mejanya ditahan.
    if (!SEMUA.some((x) => ada[x] && online[x])) { if (sengaja && !SEMUA.some((x) => ada[x])) kembali(); else { berhenti(); catat(); } }
    kabari();
  };
  const masuk = (s: number) => { ada[s] = online[s] = true; punya[s] = 0; gantiPemegang(); aksi.minta(s, {}); kabari(); if (tahap === "main") carikan(s); };

  return {
    paket: paket as Paket<unknown>,
    pesan(s, tipe, mentah) {
      const skema = S[tipe as keyof typeof S];
      const h = skema?.safeParse(mentah);
      if (!h?.success) return false;
      (aksi[tipe as keyof typeof S] as (s: number, d: unknown) => void)(s, h.data);
      return true;
    },
    // Gambar dan potongan hanya lewat. Boleh dikirim ke orang yang memang ada di meja ini saja.
    biner(s, d) { const ke = d[0]!; if (ke === s || !ada[ke]) return false; d[0] = s; k.kirimBiner(ke, d); return true; },
    siap: () => true,
    masuk,
    sambung: masuk,
    putus(s) { online[s] = false; lepasTangan(s); if (pemegang === s && tahap !== "siap") { pemegang = -1; gantiPemegang(); } if (!SEMUA.some((x) => ada[x] && online[x])) { berhenti(); catat(); } kabari(); },
    pergi,
    detak() {
      const now = k.now();
      if (sejak !== null && now - gerakAkhir >= DIAM) { lama += gerakAkhir - sejak; sejak = null; kotor = true; kabari(); }
      if (kotor && now - simpanAkhir >= JEDA_SIMPAN) catat();
    },
    berikutnya: () => { const t = Math.min(sejak === null ? Infinity : gerakAkhir + DIAM, kotor ? simpanAkhir + JEDA_SIMPAN : Infinity); return t === Infinity ? null : t; },
  };
};
puzzle.langsung = true;
