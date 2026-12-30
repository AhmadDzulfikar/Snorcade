import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NAIK_KELAS, TINGKAT, type Tingkat } from "../../shared/adu-kata/balance";
import { type CatatanBelajar, catatLihat, JARAK, riwayatDari } from "../../shared/adu-kata/belajar";
import { gabungPilihan, OPSI_KATA, pisahPilihan } from "../../shared/adu-kata/jaringan";
import { Kamus } from "../../shared/adu-kata/kamus";
import { kataNaikKelas, Kosakata, LEVEL } from "../../shared/adu-kata/kosakata";
import { acakDari, papanBaru, papanSah, type Ubin, uraikan } from "../../shared/adu-kata/papan";
import { adu, type IdLawan, type Keadaan, mulai, nilai, niat } from "../../shared/adu-kata/pertarungan";
import { kataBot, Pencari, susun } from "../../shared/adu-kata/solver";

const kamus = new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8"));
const teks = readFileSync("public/kata/v1/sulit.txt", "utf8");
const kos = new Kosakata(teks);
const cari = new Pencari(kamus);
cari.aturDiperiksa(kos.diperiksa());
const daftarAsli = readFileSync("content/kosakata/kosakata-sulit.csv", "utf8").trim().split(/\r?\n/).slice(1).map((b) => b.split(","));
const ubin = (h: string): Ubin[] => uraikan(h).map((huruf, id) => ({ id, huruf, jenis: "biasa", kunci: false }));
const bisa = (papan: readonly Ubin[], kata: string) => susun(kata, papan) !== null;

describe("data kosakata", () => {
  it("setiap kata sah, artinya paling banyak dua, dan contohnya memuat katanya dalam 4 sampai 10 kata", () => {
    const d = kos.semua();
    expect(d.length).toBeGreaterThan(1_100);
    for (const x of d) {
      expect(kamus.ada(x.kata), x.kata).toBe(true);
      expect(x.arti.split(", ").length, x.kata).toBeLessThanOrEqual(2);
      const n = x.contoh.split(" ").length;
      expect(n >= 4 && n <= 10, `${x.kata}: ${x.contoh}`).toBe(true);
      expect(x.contoh.toLowerCase(), x.kata).toContain(x.kata.slice(0, Math.max(3, x.kata.length - 2)));
      expect(x.artiContoh.length, x.kata).toBeGreaterThan(5);
      if (x.baca) expect(x.baca, x.kata).toMatch(/[A-Z]/);
    }
    expect(d.filter((x) => !x.baca).length).toBeLessThan(20);
    expect(teks).not.toMatch(/[\u2013\u2014]/);
    expect(Buffer.byteLength(teks)).toBeLessThan(400_000);
  });
  it("16 kata dari foto catatan ada semua dan kartunya lengkap, enam di antaranya bertanda perkiraan", () => {
    const foto = daftarAsli.filter((x) => x[3] === "foto").map((x) => x[0]!);
    expect(foto).toHaveLength(16);
    for (const k of foto) { const x = kos.cari(k)!; expect(x, k).not.toBeNull(); expect([x.level, x.arti, x.contoh, x.artiContoh].every(Boolean), k).toBe(true); }
    expect(foto.filter((k) => !kos.cari(k)!.baca)).toEqual(["juristic"]);
    expect(kos.semua().filter((x) => x.kira).map((x) => x.kata).sort()).toEqual(["allocate", "compelling", "deteriorate", "juristic", "optimize", "validate"]);
  });
  it("levelnya persis seperti di daftar, kata biasa tidak pernah diberi level, dan hinaan tidak ikut", () => {
    for (const [k, l] of daftarAsli) if (kos.cari(k!)) expect(kos.cari(k!)!.level).toBe(l);
    for (const k of kos.biasa) { expect(kos.cari(k)).toBeNull(); expect(kamus.cari(k), k).not.toBeNull(); }
    for (const k of ["lust", "deviant", "damn", "retard"]) { expect(kos.cari(k)).toBeNull(); expect(kos.biasa.includes(k)).toBe(false); }
  });
  it("tema ada sekitar 25 kata per lawan", () => { for (const l of ["bebi", "oyen", "tapi"]) { const n = kos.semua().filter((x) => x.tema === l).length; expect(n >= 22 && n <= 32, `${l} ${n}`).toBe(true); } });
  it("pilihan lama tetap terbaca, dan awalnya Naik Kelas", () => {
    expect(pisahPilihan(gabungPilihan({ mode: "bot", lawan: 4, tingkat: 2, tanpaWaktu: true })).biasa).toBe(false);
    // Nomor yang disimpan sebelum ada pilihan ini tetap berarti sama.
    expect(pisahPilihan(0 + 4 * (4 + 6 * (2 + 3)))).toEqual({ mode: "bot", lawan: 4, tingkat: 2, tanpaWaktu: true, biasa: false });
    for (let n = 0; n < OPSI_KATA; n++) expect(gabungPilihan(pisahPilihan(n))).toBe(n);
    expect(OPSI_KATA).toBeLessThanOrEqual(512);
  });
});

describe("Kata Curian", () => {
  const k: Keadaan = (() => { const x = mulai({ mode: "bot", seed: 3, jimat: [null], lawan: "bebi" }); const papan = ubin("bogusaeiortnlmdp"); return { ...x, pemain: x.pemain.map((p) => ({ ...p, papan, idBerikut: 100 })) }; })();
  it("hanya untuk kata yang benar-benar pernah dipakai bot, dan tambahannya 20%", () => {
    const kata = susun("bogus", k.pemain[0]!.papan)!;
    const biasa = nilai(k, 0, kata);
    expect(biasa.curian).toBe(false);
    expect(nilai({ ...k, curian: ["gout"] }, 0, kata)).toEqual(biasa);
    const curi = nilai({ ...k, curian: ["gout", "bogus"] }, 0, kata);
    expect(curi).toMatchObject({ curian: true, total: Math.round(biasa.dasar * 1.2 + biasa.langka * 1.2) });
    // Bot tidak pernah mendapat bonus dari katanya sendiri.
    expect(nilai({ ...k, curian: ["bogus"] }, 1, kata)).toMatchObject({ curian: false, total: biasa.total });
  });
  it("papan titipan selalu bisa membentuk salah satu katanya, dan tetap papan yang adil", () => {
    const punya = kos.semua().filter((x) => x.kata.length > 3).map((x) => x.kata);
    let bisaSemua = 0;
    for (let seed = 1; seed <= 300; seed++) {
      let x = mulai({ mode: "bot", seed, jimat: [null], lawan: "bebi" });
      const r = acakDari(seed);
      const titip = Array.from({ length: 12 }, () => punya[Math.floor(r() * punya.length)]!);
      const kata = kataBot(cari, x.pemain[0]!.papan, TINGKAT[1], [], r);
      x = adu(x, [kata, null], titip).k;
      const papan = x.pemain[0]!.papan;
      expect(papan).toHaveLength(16);
      expect(papanSah(papan.map((u) => u.huruf)), `seed ${seed}`).toBe(true);
      if (titip.some((w) => bisa(papan, w))) bisaSemua++;
    }
    expect(bisaSemua).toBeGreaterThanOrEqual(297);
  });
  it("tanpa titipan, papannya persis sama seperti sebelumnya", () => {
    for (let seed = 1; seed <= 40; seed++) { const x = mulai({ mode: "bot", seed, jimat: [null], lawan: "oyen" }); const kata = kataBot(cari, x.pemain[0]!.papan, TINGKAT[1], [], acakDari(seed)); expect(adu(x, [kata, null], [])).toEqual(adu(x, [kata, null])); }
  });
});

describe("pengulangan berjarak", () => {
  it("diulang setelah 2, 5, lalu 12 pertarungan, dan muncul terlalu cepat tidak memajukan jadwalnya", () => {
    let c = catatLihat(undefined, 10, 0);
    expect(c.ulang).toBe(12);
    c = catatLihat(c, 11, 0);
    expect(c).toMatchObject({ ulang: 12, tahap: 0, lihat: 2 });
    c = catatLihat(c, 12, 0);
    expect(c.ulang).toBe(12 + JARAK[1]);
    c = catatLihat(c, 20, 0);
    expect(c.ulang).toBe(20 + JARAK[2]);
    c = catatLihat(c, 40, 0);
    expect(c.ulang).toBeNull();
    const r = riwayatDari({ gout: catatLihat(undefined, 5, 0) }, 6).get("gout");
    expect(r).toEqual({ akhir: 1, ulang: false });
    expect(riwayatDari({ gout: catatLihat(undefined, 5, 0) }, 7).get("gout")!.ulang).toBe(true);
    expect(riwayatDari({ gout: catatLihat(undefined, 5, 0) }, 30).get("gout")).toEqual({ akhir: 0, ulang: true });
  });
});

// ---- Simulasi ----
const MENENGAH: Tingkat = { nama: "menengah", kosakata: 4_500, panjang: [1, 3, 4, 2.2, 0.7], pikir: [0, 0], buntu: 0.06, mujur: 0 };
interface Hasil { rusak: number; ronde: number; kata: string[]; menang: boolean }
/** Satu pertarungan. `belajar` meniru catatan di browser, jadi kata yang baru muncul memang dihindari. */
function tarung(seed: number, t: 0 | 1 | 2, naik: boolean, o: { lawan?: IdLawan; belajar?: { ke: number; kata: Record<string, CatatanBelajar> } } = {}): Hasil {
  let k = mulai({ mode: "bot", seed, jimat: [null], lawan: o.lawan });
  const [a, b] = [acakDari(seed * 7 + 1), acakDari(seed * 7 + 2)];
  const riwayat = o.belajar ? riwayatDari(o.belajar.kata, ++o.belajar.ke) : undefined;
  const h: Hasil = { rusak: 0, ronde: 0, kata: [], menang: false };
  while (k.selesai === null && k.ronde < 40) {
    const n = niat(k.pemain[1]!.lawan, k.ronde);
    const dia = n === "tidur" ? null : naik ? kataNaikKelas(cari, kos, k, 1, t, b, riwayat) : kataBot(cari, k.pemain[1]!.papan, TINGKAT[t], k.pemain[1]!.dipakai, b, n === "bangun" ? 1 : 0);
    const x = adu(k, [kataBot(cari, k.pemain[0]!.papan, MENENGAH, k.pemain[0]!.dipakai, a), dia]);
    k = x.k;
    h.ronde++;
    h.rusak += x.laporan.kata[1]?.total ?? 0;
    if (dia) { const w = dia.huruf.join(""); h.kata.push(w); if (o.belajar) o.belajar.kata[w] = catatLihat(o.belajar.kata[w], o.belajar.ke, 0); }
  }
  h.menang = k.selesai === 0;
  return h;
}
const rata = (d: Hasil[]) => d.reduce((x, y) => x + y.rusak, 0) / d.reduce((x, y) => x + y.ronde, 0);
describe("bot Naik Kelas", () => {
  it.each([[0, 0.23], [1, 0.45], [2, 0.5]] as const)("tingkat %i, 400 pertarungan: C1 dan C2 cukup sering, dan sama sulitnya dengan bot biasa", { timeout: 120_000 }, (t, minimal) => {
    const baru = Array.from({ length: 400 }, (_, i) => tarung(i + 1, t, true));
    const lama = Array.from({ length: 400 }, (_, i) => tarung(i + 1, t, false));
    const kata = baru.flatMap((x) => x.kata);
    const sulit = kata.filter((w) => LEVEL.indexOf(kos.cari(w)?.level ?? "B1") >= 2).length / kata.length;
    const beda = rata(baru) / rata(lama) - 1;
    const menang = [baru, lama].map((d) => d.filter((x) => x.menang).length / d.length);
    console.log(`${TINGKAT[t].nama}: C1+C2 ${(sulit * 100).toFixed(0)}%, kerusakan ${rata(lama).toFixed(2)} jadi ${rata(baru).toFixed(2)} (${(beda * 100).toFixed(1)}%), kita menang ${menang.map((x) => `${(x * 100).toFixed(0)}%`).reverse().join(" jadi ")}`);
    expect(sulit).toBeGreaterThanOrEqual(minimal);
    expect(Math.abs(beda)).toBeLessThanOrEqual(0.1);
    // Setiap katanya punya arti yang sudah diperiksa, dan tidak ada yang diulang dalam satu pertarungan.
    const periksa = new Set(kos.diperiksa());
    expect(kata.filter((w) => !periksa.has(w))).toEqual([]);
    for (const x of baru) expect(new Set(x.kata).size).toBe(x.kata.length);
  });
  it("dalam 20 pertarungan memakai minimal 100 kata berbeda, dengan pengulangan yang berjalan", { timeout: 60_000 }, () => {
    for (const t of [0, 1, 2] as const) {
      const belajar = { ke: 0, kata: {} as Record<string, CatatanBelajar> };
      for (let i = 1; i <= 20; i++) tarung(500 + i, t, true, { belajar });
      const beda = Object.keys(belajar.kata).length;
      expect(beda, TINGKAT[t].nama).toBeGreaterThanOrEqual(100);
      // Yang waktunya diulang memang kembali.
      expect(Object.values(belajar.kata).filter((c) => c.tahap > 0).length, TINGKAT[t].nama).toBeGreaterThan(3);
    }
  });
  it("Profesor Uhu hanya memakai C1 dan C2 selama ada, dan pilihannya di bawah 50 ms", () => {
    const lama: number[] = [];
    for (let i = 1; i <= 25; i++) for (const w of tarung(i, 1, true, { lawan: "uhu" }).kata) expect(["C1", "C2"], w).toContain(kos.cari(w)?.level);
    const r = acakDari(9);
    for (let i = 0; i < 200; i++) { const k = { ...mulai({ mode: "bot", seed: i, jimat: [null], lawan: "bebi" }) }; k.pemain[1]!.papan = papanBaru(r, 0); const t0 = performance.now(); kataNaikKelas(cari, kos, k, 1, 2, r); lama.push(performance.now() - t0); }
    lama.sort((a, b) => a - b);
    expect(lama[Math.floor(lama.length * 0.95)]!).toBeLessThan(50);
  });
  it("jatah levelnya tetap seperti di permintaan", () => expect(NAIK_KELAS.tingkat.map((x) => x.jatah)).toEqual([[15, 40, 28, 17], [5, 30, 38, 27], [0, 20, 42, 38]]));
});
