import { readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { BERKAS } from "../../client/audio/berkas";
import { LETAK_BICARA } from "../../client/audio/bicara";
import { type Aturan, aturanSuara, GACHA_TIK, type NamaSuara, SUARA } from "../../client/audio/mix";
import { jedaAwal, keras, panggang, puncak } from "../../client/audio/olah";
import { RESEP_BALAP } from "../../client/audio/resep/balap";
import { RESEP_FOTO } from "../../client/audio/resep/foto";
import { RESEP_KATA } from "../../client/audio/resep/kata";
import { RESEP_KUBAH } from "../../client/audio/resep/kubah";
import { RESEP_PUZZLE } from "../../client/audio/resep/puzzle";
import { RESEP_UMUM } from "../../client/audio/resep/umum";
import { Selubung } from "../../client/audio/sistem";

const semua = { ...RESEP_UMUM, ...RESEP_BALAP, ...RESEP_FOTO, ...RESEP_KATA, ...RESEP_KUBAH, ...RESEP_PUZZLE };
const nama = Object.keys(SUARA) as NamaSuara[];
/** Suara yang memang datang perlahan. */
const PELAN: NamaSuara[] = ["mulai.ombak", "penonton.ramai", "penonton.sorak", "finish.kembangApi", "kura.napas", "kura.igau", "pulau.air"];

describe("bahan suara", () => {
  test("tiap suara punya tepat satu resep, dan suara balapan tidak ikut dimuat di lobby", () => {
    for (const n of nama) expect([n in RESEP_UMUM, n in RESEP_BALAP, n in RESEP_FOTO, n in RESEP_KATA, n in RESEP_KUBAH, n in RESEP_PUZZLE].filter(Boolean), n).toHaveLength(1);
    expect(Object.keys(semua).sort()).toEqual([...nama].sort());
    expect(Object.keys(RESEP_UMUM).filter((n) => /^(mesin|nitro|gacha|mendarat|notif|foto|kata)\./.test(n))).toEqual([]);
  });
  test("semua variasi sama kerasnya, tidak pecah, tidak kosong di awal, dan berakhir halus", { timeout: 150_000 }, () => {
    for (const n of nama) {
      const a: Aturan = aturanSuara(n);
      for (let v = 0; v < (a.variasi ?? 1); v++) {
        const d = panggang(n, semua[n]!, v, a.loop === true);
        expect(d.every(Number.isFinite), n).toBe(true);
        expect(puncak(d), n).toBeLessThan(0.9);
        expect(keras(d), n).toBeGreaterThan(-20.5);
        expect(keras(d), n).toBeLessThan(-17.5);
        if (!PELAN.includes(n) && !a.loop) expect(jedaAwal(d), n).toBeLessThan(0.01);
        if (!a.loop) expect(Math.abs(d.at(-1)!), n).toBeLessThan(0.01);
      }
    }
  });
  test("loop menyambung tanpa lompatan yang lebih besar dari isinya sendiri", () => {
    for (const n of nama.filter((x) => (aturanSuara(x) as Aturan).loop)) {
      const d = panggang(n, semua[n]!, 0, true);
      let maks = 0;
      for (let i = 1; i < d.length; i++) maks = Math.max(maks, Math.abs(d[i]! - d[i - 1]!));
      expect(Math.abs(d[0]! - d.at(-1)!), n).toBeLessThanOrEqual(maks * 1.05);
    }
  }, 30_000);
  test("suara yang sering muncul punya 3 sampai 5 variasi yang memang berbeda", () => {
    for (const n of ["bentur", "mesin.letup", "gacha.buka", "mendarat.pasir", "mendarat.kayu", "nitro.kecil", "loncat.whoop"] as const) {
      const v = (aturanSuara(n) as Aturan).variasi ?? 1;
      expect(v, n).toBeGreaterThanOrEqual(3);
      expect(v, n).toBeLessThanOrEqual(5);
      const [a, b] = [panggang(n, semua[n]!, 0, false), panggang(n, semua[n]!, 1, false)];
      expect(a.some((x, i) => Math.abs(x - (b[i] ?? 0)) > 0.02), n).toBe(true);
    }
  });
  test("kocokan gacha melambat", () => {
    const jeda = GACHA_TIK.slice(1).map((x, i) => x - GACHA_TIK[i]!);
    for (let i = 1; i < jeda.length; i++) expect(jeda[i]!).toBeGreaterThan(jeda[i - 1]!);
  });
});

test("ducking: turun 40 ms, bertahan, balik 300 ms, dan yang bertumpuk tidak melompat", () => {
  const p = { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} } as unknown as AudioParam;
  const s = new Selubung(p);
  s.turun(1, 0.5, 0.2);
  expect(s.nilai(0.9)).toBe(1);
  expect(s.nilai(1.02)).toBeCloseTo(0.75);
  expect(s.nilai(1.1)).toBe(0.5);
  expect(s.nilai(1.39)).toBeCloseTo(0.75);
  const tadi = s.nilai(1.39);
  s.turun(1.39, 0.5, 0.2);
  expect(s.nilai(1.39)).toBeCloseTo(tadi);
  expect(s.nilai(1.45)).toBe(0.5);
  s.turun(1.45, 0.7, 0.01);
  expect(s.nilai(1.5)).toBe(0.5);
  expect(s.nilai(3)).toBe(1);
});

test("semua file rekaman tercatat di CREDITS.md dengan lisensinya, dan totalnya di bawah 4 MB", () => {
  const kredit = readFileSync("CREDITS.md", "utf8");
  const isi = readdirSync("public/audio").filter((f) => f.endsWith(".wav"));
  let total = 0;
  // Suara bicara: satu file per orang, dan asalnya tertulis juga.
  const bicara = readdirSync("public/audio/bicara");
  expect(bicara.sort()).toEqual(Object.keys(LETAK_BICARA).map((x) => `${x}.mp3`).sort());
  for (const f of bicara) { total += statSync(`public/audio/bicara/${f}`).size; expect(kredit).toContain(`\`bicara/${f}\``); }
  expect(kredit).toMatch(/Kokoro.*Apache License 2\.0/);
  for (const f of isi) {
    total += statSync(`public/audio/${f}`).size;
    expect(kredit.split("\n").find((b) => b.includes(`\`${f}\``)), f).toMatch(/https:\/\/freesound\.org\/s\/\d+\/.*CC0/);
  }
  expect(isi).toHaveLength(Object.values(BERKAS).reduce((a, b) => a + b, 0));
  for (const [n, v] of Object.entries(BERKAS)) expect((aturanSuara(n as NamaSuara) as Aturan).variasi ?? 1, n).toBe(v);
  expect(total).toBeLessThan(4e6);
});
