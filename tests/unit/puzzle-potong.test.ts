import { describe, expect, it } from "vitest";
import { BISA_KEJUTAN, GAYA, garisKeping, luas, periksa, perkiraanKeping, pinggiran, potong, tetanggaSemua } from "../../shared/puzzle/potong";
import { bukaPotongan, tutupPotongan } from "../../shared/puzzle/paket";

/** Tes lengkap 20 benih ada di puzzle-potong-*.test.ts, dibagi supaya berjalan bersamaan. Di sini sifat-sifat satu potongan. */
const satu = (gaya: (typeof GAYA)[number], kejutan = false, jumlah = 150, benih = 5) => potong({ gaya, jumlah, rasio: 1.5, benih, kejutan });

describe("mesin pemotong", () => {
  it("jumlah keping mengikuti rasio, contoh dari spec: 1.000 di gambar 3:2 menjadi 39 x 26", () => {
    expect(perkiraanKeping(1000, 1.5)).toBe(1014);
    expect(potong({ gaya: "beling", jumlah: 300, rasio: 1.5, benih: 1, kejutan: false }).keping).toHaveLength(perkiraanKeping(300, 1.5));
    const tegak = potong({ gaya: "klasik", jumlah: 150, rasio: 0.6, benih: 1, kejutan: false });
    expect(tegak.h).toBeGreaterThan(tegak.w);
    expect(periksa(tegak).ok).toBe(true);
  });
  it("setiap sisi dibuat satu kali dan dipakai tepat dua keping, satu maju dan satu mundur", () => {
    for (const g of GAYA) {
      const p = satu(g);
      const pakai = new Map<number, number[]>();
      p.keping.forEach((k, i) => { for (const s of k) { const n = Math.abs(s) - 1; const x = pakai.get(n) ?? []; x.push(s > 0 ? 1 : -1); pakai.set(n, x); expect(s > 0 ? p.sisi[n]!.a : p.sisi[n]!.b).toBe(i); } });
      p.sisi.forEach((s, n) => expect(pakai.get(n)!.sort(), `${g} sisi ${n}`).toEqual(s.b < 0 ? [1] : [-1, 1]));
    }
  });
  it("sisi di tepi gambar selalu lurus, dan benih yang sama selalu menghasilkan potongan yang sama", () => {
    for (const g of GAYA) {
      const p = satu(g);
      for (const { t, b } of p.sisi) if (b < 0) for (let k = 2; k < t.length - 2; k += 2) expect(t[0] === t[t.length - 2] ? t[k] === t[0] : t[k + 1] === t[1]).toBe(true);
      expect(satu(g)).toEqual(p);
      expect(satu(g, false, 150, 6).sisi).not.toEqual(p.sisi);
      expect(pinggiran(p).filter(Boolean).length).toBeGreaterThan(30);
    }
  });
  it("tetangganya timbal balik, dan setiap keping punya tetangga", () => {
    for (const g of GAYA) { const t = tetanggaSemua(satu(g, BISA_KEJUTAN.includes(g))); t.forEach((x, i) => { expect(x.length).toBeGreaterThan(0); for (const { keping } of x) expect(t[keping]!.some((y) => y.keping === i) || t[keping]!.length === 1).toBe(true); }); }
  });
  it("kepingan kejutan sekitar satu per 40, berbagai bentuk, dan tetangganya mengikuti lekuknya", () => {
    const p = potong({ gaya: "klasik", jumlah: 500, rasio: 1.5, benih: 3, kejutan: true });
    const f = p.figur.filter(Boolean);
    expect(f.length).toBeGreaterThanOrEqual(10);
    expect(f.length).toBeLessThanOrEqual(14);
    expect(new Set(f).size).toBe(8);
    expect(periksa(p)).toMatchObject({ ok: true, luas: 1, rusak: 0 });
    // Tidak ada serpihan kecil yang tersisa.
    const u = (p.w * p.h) / p.keping.length;
    for (let i = 0; i < p.keping.length; i++) expect(luas(garisKeping(p, i))).toBeGreaterThan(u * 0.22);
  });
  it("tiap potongan bisa dikemas untuk dikirim, dan dibuka lagi persis sama", async () => {
    for (const [g, k] of [["klasik", true], ["beling", false], ["ombak", false]] as const) {
      const p = satu(g, k, 300);
      const b = await tutupPotongan(p);
      expect(await bukaPotongan(b)).toEqual(p);
      expect(b.length).toBeLessThan(120_000);
    }
    await expect(bukaPotongan(new Uint8Array([1, 2, 3]))).rejects.toThrow();
  });
});
