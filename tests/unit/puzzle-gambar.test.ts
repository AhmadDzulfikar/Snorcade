import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { GAMBAR } from "../../client/puzzle/gambar";
import { cerita } from "../../client/puzzle/hasil";
import { bidangTengah, tarikBidang } from "../../client/puzzle/unggah";
import { BISA_KEJUTAN } from "../../shared/puzzle/potong";

const FOLDER = "public/puzzle/v1";
describe("gambar bawaan puzzle", () => {
  it("minimal 16, semuanya ada, tajam, ringan, tanpa metadata, dan rasionya sesuai catatan", async () => {
    expect(GAMBAR.length).toBeGreaterThanOrEqual(16);
    for (const g of GAMBAR) {
      const f = `${FOLDER}/${g.id}.webp`;
      expect(existsSync(f), g.id).toBe(true);
      expect(statSync(f).size, g.id).toBeLessThan(2.5 * 1024 * 1024);
      const m = await sharp(f).metadata();
      expect(Math.max(m.width, m.height), g.id).toBeGreaterThanOrEqual(2900);
      expect(m.exif, g.id).toBeUndefined();
      expect(Math.abs(m.width / m.height - g.rasio), g.id).toBeLessThan(0.002);
      const k = await sharp(`${FOLDER}/kecil/${g.id}.webp`).metadata();
      expect(Math.abs(k.width / k.height - g.rasio), g.id).toBeLessThan(0.012);
      if (g.kejutan) expect(BISA_KEJUTAN).toContain(g.gaya);
    }
  });
  it("tidak ada file lain di folder itu, dan semuanya tercatat di CREDITS.md", () => {
    const id = GAMBAR.map((g) => `${g.id}.webp`).sort();
    expect(readdirSync(FOLDER).filter((f) => f !== "kecil").sort()).toEqual(id);
    expect(readdirSync(`${FOLDER}/kecil`).sort()).toEqual(id);
    const kredit = readFileSync("CREDITS.md", "utf8");
    for (const f of id) expect(kredit).toContain(`\`${f}\``);
  });
});

describe("memotong gambar unggahan", () => {
  it("bidangnya selalu di dalam gambar dan rasionya tepat, ke mana pun sudutnya ditarik", () => {
    for (const gambar of [0.6, 1, 1.5, 2.2]) for (const rasio of [null, 1.5, 4 / 3, 1, 16 / 9]) for (const p of ["geser", "kiriAtas", "kananAtas", "kiriBawah", "kananBawah"] as const) {
      let b = bidangTengah(rasio, gambar);
      for (let i = 0; i < 60; i++) {
        b = tarikBidang(b, p, Math.sin(i * 1.7) * 0.4, Math.cos(i * 2.3) * 0.4, rasio, gambar);
        expect(Math.min(b.x, b.y, 1 - b.x - b.w, 1 - b.y - b.h)).toBeGreaterThan(-1e-9);
        expect(Math.min(b.w, b.h)).toBeGreaterThan(0.02);
        if (rasio !== null) expect((b.w * gambar) / b.h).toBeCloseTo(rasio, 6);
      }
    }
  });
});

describe("cerita di layar hasil", () => {
  it("menyebut siapa melakukan apa, tanpa angka dan tanpa peringkat", () => {
    const isi = cerita([{ nama: "Delf", pasang: 40, pinggir: 22, akhir: false }, { nama: "Dia", pasang: 38, pinggir: 3, akhir: true }], false);
    expect(isi).toEqual(["Delf paling banyak memasang pinggiran", "Dia pemegang kepingan terakhir", "Dia rajin di bagian tengah"]);
    expect(isi.join()).not.toMatch(/\d/);
    expect(cerita([{ nama: "Delf", pasang: 40, pinggir: 22, akhir: true }], true)).toHaveLength(1);
  });
});
