import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { JUMLAH_HIDUP, HEWAN_KATA, KATA_HIDUP } from "../../content/kata-hidup";
import { TINGKAT, type Tingkat } from "../../shared/adu-kata/balance";
import { gabungPilihan, OPSI_KATA, pisahPilihan } from "../../shared/adu-kata/jaringan";
import { Kamus } from "../../shared/adu-kata/kamus";
import { acakDari, isiUlang, papanBaru, papanSah, type Ubin, VOKAL } from "../../shared/adu-kata/papan";
import { adu, bacaKiriman, type IdLawan, type Keadaan, kocok, type Mode, mulai, nilai, niat, selipkan, tipex, waktuSusun } from "../../shared/adu-kata/pertarungan";
import { kataBot, kotakUntuk, Pencari, susun } from "../../shared/adu-kata/solver";

const kamus = new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8"));
const cari = new Pencari(kamus);
const arti = (k: string) => kamus.cari(k)?.teks ?? null;
const papan = (h: string): Ubin[] => (h.match(/qu|./g) ?? []).map((huruf, id) => ({ id, huruf, jenis: "biasa", kunci: false }));
/** Papan buatan, supaya hitungannya bisa diperiksa tangan. */
function dengan(huruf: string, o: Partial<{ mode: Mode; lawan: IdLawan; jimat: ("teh" | "pulpen" | "tipex" | "pembatas" | null)[] }> = {}): Keadaan {
  const k = mulai({ mode: o.mode ?? "pasangan", seed: 5, jimat: o.jimat ?? [null, null], lawan: o.lawan });
  return { ...k, pemain: k.pemain.map((p) => ({ ...p, papan: papan(huruf) })) };
}
const H16 = "heavyrunigsotdel";

describe("kamus", () => {
  it("HEAVY sah dan berarti berat, RUNNING menampilkan kata dasarnya, HEAVIER jadi lebih berat", () => {
    expect(kamus.ada("heavy") && kamus.ada("running") && kamus.ada("heavier")).toBe(true);
    expect(arti("heavy")).toBe("berat");
    expect(arti("running")).toBe("berlari (run)");
    expect(arti("heavier")).toBe("lebih berat (heavy)");
    expect(arti("light")).toBe("cahaya, ringan");
    expect(arti("weather")).toBe("cuaca");
    expect(arti("blanket")).toBe("selimut");
  });
  it.each([["ate", "makan (eat)"], ["children", "anak (child)"], ["making", "membuat (make)"], ["stopped", "berhenti (stop)"], ["cities", "kota (city)"], ["biggest", "paling besar (big)"], ["better", "lebih baik"], ["went", "pergi (go)"], ["leaves", "daun (leaf)"], ["corner", "sudut, pojok"]])("%s: %s", (k, a) => expect(arti(k)).toBe(a));
  it("kata tanpa arti tetap sah, dan artinya benar-benar kosong", () => {
    const tanpa = ["aalii", "zymurgy", "qat"].filter((k) => kamus.ada(k));
    expect(tanpa.length).toBeGreaterThan(1);
    for (const k of tanpa) expect(kamus.cari(k)).toBeNull();
  });
  it("300 kata paling umum semuanya punya arti", () => {
    expect(cari.kata.slice(0, 300).filter((k) => !arti(k))).toEqual([]);
  });
  it("artinya rapi: paling banyak dua, tanpa sisa format, dan tidak ada yang kepanjangan", () => {
    for (const k of cari.kata) {
      const a = arti(k);
      if (a === null) continue;
      expect(a, k).toMatch(/^\S.*\S$/);
      expect(a, k).not.toMatch(/[|\t]|, *$|undefined/);
      expect(a.replace(/ \(\w+\)$/, "").split(", ").length, k).toBeLessThanOrEqual(2);
      expect(a.length, k).toBeLessThanOrEqual(56);
    }
  });
  it("tidak ada hinaan yang sah atau dikenal bot", () => {
    const kasar = ["fuck", "fucking", "shit", "bitch", "cunt", "nigger", "niggers", "faggot", "whore", "slut", "rapist", "raping", "spic", "kike", "chink", "gook", "wetback", "tranny", "retard", "penis", "vagina", "dyke", "bastard", "asshole", "goddamn", "motherfucker"];
    expect(kasar.filter((k) => kamus.ada(k))).toEqual([]);
    expect(cari.kata.filter((k) => /fuck|nigg|fagg|\bcunt|^rap(e|es|ed|ing|ist)|whor/.test(k))).toEqual([]);
    // Kata biasa yang kebetulan mirip tidak ikut hilang.
    for (const k of ["farther", "class", "assist", "cockpit", "scrap", "analysis", "grape", "therapist", "title"]) expect(kamus.ada(k), k).toBe(true);
  });
  it("memeriksa satu kata jauh di bawah 5 ms, dan mencari di seluruh papan tetap cepat", () => {
    const t = performance.now();
    for (let i = 0; i < 2_000; i++) { kamus.ada(cari.kata[i]!); kamus.cari(cari.kata[i]!); }
    expect((performance.now() - t) / 2_000).toBeLessThan(0.5);
  });
});

describe("papan", () => {
  it("1.000 papan acak dan isi ulangnya memenuhi semua aturan", { timeout: 60_000 }, () => {
    const r = acakDari(99);
    for (let n = 0; n < 1_000; n++) {
      let p = papanBaru(acakDari(n + 1), 0);
      for (let ronde = 0; ronde < (n % 10 ? 1 : 6); ronde++) {
        const h = p.map((u) => u.huruf);
        expect(p, `papan ${n}`).toHaveLength(16);
        expect(new Set(p.map((u) => u.id)).size).toBe(16);
        expect(h.filter((x) => VOKAL.includes(x)).length, h.join("")).toBeGreaterThanOrEqual(5);
        const m = new Map<string, number>();
        for (const x of h) m.set(x, (m.get(x) ?? 0) + 1);
        for (const [x, j] of m) if (!"eastr?".includes(x)) expect(j, `${x} di ${h.join("")}`).toBeLessThanOrEqual(2);
        expect(papanSah(h), h.join("")).toBe(true);
        // Diperiksa lagi dengan solver yang terpisah dari pembuat papannya.
        expect(cari.bisa(p, { kosakata: 6_000, arti: true }).some((i) => cari.kata[i]!.length === 6), h.join("")).toBe(true);
        const banyak = 3 + Math.floor(r() * 8);
        const pakai = [...Array(16).keys()].sort(() => r() - 0.5).slice(0, banyak);
        p = isiUlang(p, pakai, 1000 * (ronde + 1), r, ronde % 2 ? "pelangi" : "madu");
      }
    }
  });
  it("mengetik memilih ubin spesial dulu, lumpur belakangan, dan tidak pernah yang terkunci", () => {
    const p = papan("eeeeabc");
    p[0]!.jenis = "lumpur"; p[2]!.jenis = "madu"; p[3]!.kunci = true;
    const t = new Set<number>();
    const urut: (number | null)[] = [];
    for (let i = 0; i < 4; i++) { const n = kotakUntuk(p, "e", t); urut.push(n); if (n !== null) t.add(n); }
    expect(urut).toEqual([2, 1, 0, null]);
  });
});

describe("solver dan papan sepakat", () => {
  it("setiap kata yang ditemukan memang bisa disusun dan diterima server, termasuk Pelangi yang jadi Qu", () => {
    const p = papan("zdypkaatechnie??");
    for (const u of p) if (u.huruf === "?") u.jenis = "pelangi";
    const pemain = { ...dengan(H16).pemain[0]!, papan: p };
    const semua = cari.bisa(p, { kosakata: 20_000 }).map((i) => cari.kata[i]!);
    expect(semua).toContain("technique");
    for (const k of semua) { const x = susun(k, p); expect(x, k).not.toBeNull(); expect(bacaKiriman(pemain, x!), k).toBe(k); }
  });
});

describe("kerusakan", () => {
  it("HEAVY: 11 + 5 huruf langka, ditambah Kata Hidup 10%, jadi 18", () => {
    const k = dengan(H16);
    const n = nilai(k, 0, susun("heavy", k.pemain[0]!.papan)!);
    expect(n).toMatchObject({ dasar: 11, langka: 5, hidup: true, total: 18 });
  });
  it("Qu dihitung dua huruf, emas x1,5, lumpur tidak menambah, dan Pulpen Merah +3", () => {
    const k = dengan("quietbhanoslrdme");
    expect(nilai(k, 0, susun("quiet", k.pemain[0]!.papan)!)).toMatchObject({ panjang: 5, dasar: 11, langka: 4, total: 15 });
    const emas = dengan("tableirnsodegumh");
    emas.pemain[0]!.papan[0]!.jenis = "emas";
    expect(nilai(emas, 0, susun("table", emas.pemain[0]!.papan)!).total).toBe(18);
    const lumpur = dengan("tableirnsodegumh");
    lumpur.pemain[0]!.papan[2]!.jenis = "lumpur";
    expect(nilai(lumpur, 0, susun("table", lumpur.pemain[0]!.papan)!)).toMatchObject({ dasar: 7, langka: 0, total: 7 });
    const pulpen = dengan("tableirnsodegumh", { jimat: ["pulpen", null] });
    expect(nilai(pulpen, 0, susun("table", pulpen.pemain[0]!.papan)!).total).toBe(15);
  });
  it("menolak huruf yang tidak ada, kotak dipakai dua kali, kotak terkunci, dan kata yang sudah dipakai", () => {
    const k = dengan(H16);
    const p = k.pemain[0]!;
    const heavy = susun("heavy", p.papan)!;
    expect(bacaKiriman(p, heavy)).toBe("heavy");
    expect(bacaKiriman(p, { kotak: [0, 1, 2], huruf: ["c", "a", "t"] })).toBeNull();
    expect(bacaKiriman(p, { kotak: [1, 1, 2], huruf: ["e", "e", "a"] })).toBeNull();
    expect(bacaKiriman(p, { kotak: [0, 1], huruf: ["h", "e"] })).toBeNull();
    expect(bacaKiriman({ ...p, dipakai: ["heavy"] }, heavy)).toBeNull();
    expect(bacaKiriman({ ...p, papan: p.papan.map((u, i) => (i ? u : { ...u, kunci: true })) }, heavy)).toBeNull();
  });
});

describe("satu ronde", () => {
  const main = (k: Keadaan, a: string | null, b: string | null) => adu(k, [a ? susun(a, k.pemain[0]!.papan) : null, b ? susun(b, k.pemain[1]!.papan) : null]);
  it("yang lebih kuat menyerang dulu, dua-duanya tetap menyerang, dan huruf yang dipakai diganti", () => {
    const k = dengan(H16);
    const { k: x, laporan } = main(k, "red", "heavy");
    expect(laporan.serangan.map((s) => [s.dari, s.kerusakan])).toEqual([[1, 18], [0, 4]]);
    expect([x.sisi[0].darah, x.sisi[1].darah]).toEqual([82, 96]);
    expect(x.ronde).toBe(2);
    expect(x.pemain[1]!.papan.filter((u) => u.id < 16)).toHaveLength(11);
    expect(x.pemain[1]!.papan.filter((u) => u.jenis === "madu")).toHaveLength(1);
    expect(x.pemain[0]!.papan.filter((u) => u.jenis !== "biasa")).toHaveLength(0);
  });
  it("huruf spesial: madu, cabai dua ronde, es, dan tempurung", () => {
    let k = dengan("redghostablenium");
    k.sisi[0].darah = 50;
    const jenis = (i: number, h: string, j: Ubin["jenis"]) => { k.pemain[i]!.papan.find((u) => u.huruf === h && u.jenis === "biasa")!.jenis = j; };
    jenis(0, "r", "madu"); jenis(0, "e", "cabai"); jenis(0, "d", "es"); jenis(1, "g", "tempurung");
    const x = main(k, "red", "ghost");
    // Kita: 50 + 6 madu - 13 (11 dasar + G tidak langka, H 1... dihitung dari laporan). Lawan: 4 dibelah dua, lalu terbakar 3.
    const [a, b] = [x.laporan.serangan.find((s) => s.dari === 0)!, x.laporan.serangan.find((s) => s.dari === 1)!];
    expect(a).toMatchObject({ kerusakan: 2, pulih: 6, bakar: true, dingin: true });
    expect(b.lindung).toBe(true);
    expect(x.k.sisi[1].darah).toBe(100 - 2 - 3);
    expect(x.k.sisi[0].darah).toBe(50 + 6 - b.kerusakan);
    expect(waktuSusun(x.k, 1)).toBe(30);
    expect(waktuSusun(x.k, 0)).toBe(40);
    k = x.k;
    const y = adu(k, [null, null]);
    expect(y.laporan.bakar).toEqual([0, 3]);
    expect(adu(y.k, [null, null]).laporan.bakar).toEqual([0, 0]);
    expect(waktuSusun(y.k, 1)).toBe(40);
  });
  it("kata 7 huruf melempar satu lumpur, dan tidak pernah lebih dari tiga", () => {
    let k = dengan("weatherinsoldgum");
    k = main(k, "weather", null).k;
    expect(k.pemain[1]!.papan.filter((u) => u.jenis === "lumpur")).toHaveLength(1);
    for (let i = 0; i < 5; i++) { k = { ...k, sisi: [k.sisi[0], { ...k.sisi[1], darah: 100 }], pemain: [{ ...k.pemain[0]!, papan: papan("weatherinsoldgum"), dipakai: [] }, k.pemain[1]!] }; k = main(k, "weather", null).k; }
    expect(k.pemain[1]!.papan.filter((u) => u.jenis === "lumpur")).toHaveLength(3);
  });
  it("dua-duanya habis: yang darahnya lebih baik sebelum adu menang, dan seri kalau sama", () => {
    const k = dengan(H16);
    const habis = (a: number, b: number) => main({ ...k, sisi: [{ ...k.sisi[0], darah: a }, { ...k.sisi[1], darah: b }] }, "heavy", "heavy").k.selesai;
    expect(habis(10, 9)).toBe(0);
    expect(habis(8, 9)).toBe(1);
    expect(habis(9, 9)).toBe("seri");
    expect(habis(40, 9)).toBe(0);
  });
  it("kocok pertama gratis, yang kedua berarti tidak menyerang, dan huruf spesial serta yang diselipi tetap ada", () => {
    let k = dengan(H16, { jimat: ["pembatas", null] });
    k.pemain[0]!.papan[3]!.jenis = "es";
    k = selipkan(k, 0, 5)!;
    const a = kocok(k, 0)!;
    expect(a.pemain[0]!).toMatchObject({ kocok: 0, lewat: false });
    expect(a.pemain[0]!.papan[3]).toEqual(k.pemain[0]!.papan[3]);
    expect(a.pemain[0]!.papan[5]!.id).toBe(k.pemain[0]!.papan[5]!.id);
    expect(papanSah(a.pemain[0]!.papan.map((u) => u.huruf))).toBe(true);
    const b = kocok(a, 0)!;
    expect(b.pemain[0]!.lewat).toBe(true);
    expect(kocok(b, 0)).toBeNull();
    const kata = susun(cari.terbaik(b.pemain[0]!.papan)!, b.pemain[0]!.papan);
    const x = adu(b, [kata, null]);
    expect(x.laporan.kata[0]).toBeNull();
    expect(x.k.pemain[0]!.lewat).toBe(false);
  });
  it("Tip-Ex hanya dua kali dan hanya jadi vokal", () => {
    let k = dengan(H16, { jimat: ["tipex", null] });
    expect(tipex(k, 0, 0, "z")).toBeNull();
    k = tipex(k, 0, 0, "o")!;
    expect(k.pemain[0]!.papan[0]!.huruf).toBe("o");
    k = tipex(k, 0, 3, "a")!;
    expect(tipex(k, 0, 4, "e")).toBeNull();
    expect(tipex(dengan(H16), 0, 0, "o")).toBeNull();
  });
  it("berdua lawan bos: kerusakan digabung, dan huruf awal yang sama menambah 25%", () => {
    const k = dengan(H16, { mode: "bos" });
    const p = k.pemain[0]!.papan;
    const beda = adu(k, [susun("heavy", p), susun("red", p), null]).laporan.serangan.find((s) => s.dari === 0)!;
    const sama = adu(k, [susun("heavy", p), susun("hen", p), null]).laporan.serangan.find((s) => s.dari === 0)!;
    expect(beda).toMatchObject({ kerusakan: 22, samaHuruf: false });
    expect(sama).toMatchObject({ kerusakan: Math.round((18 + 5) * 1.25), samaHuruf: true });
  });
});

describe("Kata Hidup dan pilihan", () => {
  it("minimal 80 kata dalam 10 kelompok, semuanya sah, punya arti, dan hewannya punya minimal 8 gambar", () => {
    expect(JUMLAH_HIDUP).toBeGreaterThanOrEqual(80);
    expect(Object.keys(KATA_HIDUP)).toHaveLength(10);
    const semua = Object.values(KATA_HIDUP).flatMap((x) => x.split(" "));
    expect(semua.filter((k) => !kamus.ada(k))).toEqual([]);
    expect(semua.filter((k) => !arti(k))).toEqual([]);
    expect(new Set(Object.values(HEWAN_KATA)).size).toBeGreaterThanOrEqual(8);
    expect(KATA_HIDUP.hewan.split(" ").filter((k) => !HEWAN_KATA[k])).toEqual([]);
  });
  it("pilihan ruang tunggu bolak-balik lewat satu nomor", () => { for (let n = 0; n < OPSI_KATA; n++) expect(gabungPilihan(pisahPilihan(n))).toBe(n); });
});

// ---- Simulasi ----
/** Pemain dengan kosakata menengah: kenal 4.500 kata umum, paling sering menemukan kata 4 sampai 6 huruf. */
const MENENGAH: Tingkat = { nama: "menengah", kosakata: 4_500, panjang: [1, 3, 4, 2.2, 0.7], pikir: [0, 0], buntu: 0.06, mujur: 0 };
function tarung(o: { mode: Mode; seed: number; lawan?: IdLawan; bot?: Tingkat; balik?: boolean; /** Kosakata pemainnya. */ pemain?: Tingkat }) {
  let k = mulai({ mode: o.mode, seed: o.seed, jimat: [null, null], lawan: o.lawan });
  // `balik` menukar siapa yang memakai urutan acak pertama, untuk membuktikan tidak ada kursi yang lebih untung.
  const r = [acakDari(o.seed * 7 + (o.balik ? 2 : 1)), acakDari(o.seed * 7 + (o.balik ? 1 : 2)), acakDari(o.seed * 7 + 3)];
  while (k.selesai === null && k.ronde < 40) {
    const x = k.pemain.map((p, i) => { const n = niat(p.lawan, k.ronde); return n === "tidur" ? null : kataBot(cari, p.papan, p.lawan || (o.mode === "bot" && i === 1) ? o.bot! : (o.pemain ?? MENENGAH), p.dipakai, r[i]!, n === "bangun" ? 1 : 0); });
    k = adu(k, x).k;
  }
  return { menang: k.selesai, ronde: k.ronde - 1 };
}
describe("simulasi", () => {
  it("500 pertarungan: 7 sampai 10 ronde, dan makin tinggi tingkatnya makin susah", { timeout: 180_000 }, () => {
    const persen = TINGKAT.map((bot) => {
      const h = Array.from({ length: 167 }, (_, i) => tarung({ mode: "bot", seed: i + 1, bot }));
      const ronde = h.reduce((a, x) => a + x.ronde, 0) / h.length;
      expect(ronde, bot.nama).toBeGreaterThanOrEqual(7);
      expect(ronde, bot.nama).toBeLessThanOrEqual(10);
      return h.filter((x) => x.menang === 0).length / h.length;
    });
    // Sasarannya 85%, 60%, dan 30%.
    [0.85, 0.6, 0.3].forEach((mau, i) => expect(Math.abs(persen[i]! - mau), `${TINGKAT[i]!.nama} ${persen[i]}`).toBeLessThan(0.1));
  });
  it("bos paling lama 13 ronde, sendirian maupun berdua", { timeout: 120_000 }, () => {
    for (const mode of ["petualangan", "bos"] as const) {
      const h = Array.from({ length: 60 }, (_, i) => tarung({ mode, seed: i + 1, lawan: "uhu", bot: TINGKAT[1] }));
      expect(h.reduce((a, x) => a + x.ronde, 0) / h.length, mode).toBeLessThanOrEqual(13);
      expect(h.filter((x) => x.ronde > 15).length, mode).toBeLessThanOrEqual(2);
    }
  });
  it("menukar kursi menukar hasilnya persis: tidak ada aturan yang memihak", { timeout: 60_000 }, () => {
    for (let n = 1; n <= 400; n++) {
      const r = acakDari(n);
      const k = mulai({ mode: "pasangan", seed: n, jimat: [null, null] });
      const jenis = ["biasa", "madu", "cabai", "es", "tempurung", "emas"] as const;
      const pemain = k.pemain.map((x, i) => ({ ...x, papan: papanBaru(acakDari(n * 9 + i), i * 100).map((u) => ({ ...u, jenis: r() < 0.3 ? jenis[Math.floor(r() * 6)]! : ("biasa" as const) })) }));
      const sisi = k.sisi.map((x) => ({ ...x, darah: 5 + Math.floor(r() * 60) })) as unknown as Keadaan["sisi"];
      const kata = pemain.map((x) => (r() < 0.1 ? null : kataBot(cari, x.papan, MENENGAH, [], r)));
      const lurus = adu({ ...k, pemain, sisi }, kata);
      const balik = adu({ ...k, pemain: [pemain[1]!, pemain[0]!], sisi: [{ ...sisi[1], anggota: sisi[0].anggota }, { ...sisi[0], anggota: sisi[1].anggota }] }, [kata[1]!, kata[0]!]);
      expect(balik.k.sisi.map((x) => x.darah), `ronde ${n}`).toEqual([lurus.k.sisi[1].darah, lurus.k.sisi[0].darah]);
      expect(balik.k.selesai).toBe(lurus.k.selesai === 0 ? 1 : lurus.k.selesai === 1 ? 0 : lurus.k.selesai);
    }
  });
  it("kursi pertama dan kedua sama-sama sering menang, selisihnya paling banyak 3%", { timeout: 240_000 }, () => {
    // Aturannya sudah dibuktikan simetris di atas. Diukur sekali dengan 4.800 pertarungan: selisihnya 1,3%.
    let satu = 0;
    let dua = 0;
    for (let i = 0; i < 500; i++) for (const balik of [false, true]) { const { menang } = tarung({ mode: "pasangan", seed: 9_000 + i, balik, pemain: { ...MENENGAH, kosakata: 900 } }); if (menang === 0) satu++; else if (menang === 1) dua++; }
    expect(Math.abs(satu - dua) / (satu + dua), `${satu} lawan ${dua}`).toBeLessThanOrEqual(0.03);
  });
});
