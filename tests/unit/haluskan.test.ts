import { describe, expect, it } from "vitest";
import { Penghalus, PengirimGerak, type Titik } from "../../client/net/haluskan";
import { kodeBaru, POLA_KODE } from "../../shared/room";
import { geser, MUNCUL, nabrak, OBJEK } from "../../shared/world";

describe("gerakan pasangan", () => {
  it("halus dengan delay 150 ms dan jitter, tanpa lompatan", () => {
    const paket: { tiba: number; t: Titik }[] = [];
    const kirim = new PengirimGerak((t) => paket.push({ tiba: t.at + 150 + Math.abs(Math.sin(t.at) * 60), t }));
    for (let ms = 0; ms <= 4000; ms += 16) kirim.perbarui({ x: 200 + Math.min(ms, 3000) * 0.235, y: 500, arah: "kanan" }, ms < 3000, ms);
    expect(paket.length).toBeLessThanOrEqual(3 * 12 + 2);

    const h = new Penghalus();
    h.reset({ x: 200, y: 500, arah: "kanan" });
    let lalu = 200;
    let maks = 0;
    let mundur = 0;
    let i = 0;
    for (let ms = 0; ms <= 4500; ms += 16) {
      while (paket[i] && paket[i]!.tiba <= ms) { h.tambah(paket[i]!.t, paket[i]!.tiba); i++; }
      const x = h.ambil(ms)!.x;
      maks = Math.max(maks, x - lalu);
      mundur = Math.max(mundur, lalu - x);
      lalu = x;
    }
    expect(mundur).toBeLessThan(0.5);
    expect(maks).toBeLessThan(0.235 * 16 * 3);
    expect(lalu).toBeCloseTo(200 + 3000 * 0.235, -1);
  });
  it("diam lama lalu jalan lagi tidak bergerak pelan-pelan dari jauh", () => {
    const h = new Penghalus(100);
    h.tambah({ x: 0, y: 0, arah: "bawah", jalan: false, at: 0 }, 0);
    h.tambah({ x: 0, y: 0, arah: "kanan", jalan: true, at: 5000 }, 5000);
    h.tambah({ x: 20, y: 0, arah: "kanan", jalan: true, at: 5083 }, 5083);
    expect(h.ambil(5100)!.x).toBeCloseTo(0, 0);
    expect(h.ambil(5160)!.x).toBeGreaterThan(5);
  });
});

describe("denah dan room", () => {
  it("titik muncul dan semua titik berdiri tidak berada di dalam halangan", () => {
    for (const p of MUNCUL) expect(nabrak(p.x, p.y)).toBe(false);
    for (const o of OBJEK) expect(nabrak(o.x + o.berdiri.x, o.y + o.berdiri.y), o.id).toBe(false);
  });
  it("tidak bisa menembus mesin dari arah mana pun", () => {
    const o = OBJEK[0]!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7]] as const) {
      let p = { x: o.x - dx * 250, y: o.y - 32 - dy * 200 };
      for (let i = 0; i < 200; i++) { p = geser(p.x, p.y, dx * 4, dy * 4); expect(nabrak(p.x, p.y)).toBe(false); }
    }
  });
  it("kode room selalu sah dan tanpa huruf yang mirip", () => {
    for (let i = 0; i < 300; i++) { const k = kodeBaru(); expect(k).toMatch(POLA_KODE); expect(k).not.toMatch(/[01OI]/); }
  });
});
