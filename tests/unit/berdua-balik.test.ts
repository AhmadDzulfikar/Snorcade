import { describe, expect, it } from "vitest";
import { berdua, type Klien } from "./duniaPalsu";

const w = (x: Klien) => x.r?.waktu ?? -99;
const beres = (a: Klien, b: Klien) => {
  expect(a.hasil).toEqual(b.hasil);
  const orang = a.hasil!.urutan.filter((x) => x.id.startsWith("p"));
  for (const x of orang) { expect(x.total).not.toBeNull(); expect(x.lap).toHaveLength(3); expect(x.lap.reduce((p, q) => p + q, 0)).toBe(x.total); }
};
describe("putus lalu kembali", () => {
  it("koneksi putus 5 detik: kart yang sama, tidak kehilangan jarak, lalu finish", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(7, { opsi: 3 });
    d.sampai(() => w(b) > 20, 60);
    const tadi = b.r!.tempuh(b.bareng!.aku);
    b.putus(300);
    d.maju(5000);
    // Di layar pasangannya kart itu tetap jalan.
    expect(a.r!.tempuh(a.bareng!.dia) - tadi).toBeGreaterThan(40);
    b.sambung();
    d.maju(1500);
    expect(b.r!.tempuh(b.bareng!.aku) - tadi).toBeGreaterThan(60);
    expect(a.bareng!.dia.tebak).toBe(false);
    d.sampai(() => a.hasil !== null && b.hasil !== null, 200);
    beres(a, b);
  });
  for (const [nama, siapa] of [["host", 0], ["pemain kedua", 1]] as const) {
    it(`${nama} refresh di lap 2: balik ke kart, lap, dan posisi yang sama`, { timeout: 90_000 }, () => {
      const { d, a, b } = berdua(8 + siapa, { opsi: 3 });
      const [x, y] = siapa === 0 ? [a, b] : [b, a];
      d.sampai(() => x.bareng?.aku.lap.length === 1 && w(x) > 32, 90);
      const [tadi, lap] = [x.r!.tempuh(x.bareng!.aku), [...x.bareng!.aku.lap]];
      x.refresh();
      d.maju(3000);
      x.sambung();
      d.sampai(() => x.bareng?.siap === true && !x.bareng.menyusul && w(x) > 36, 20);
      d.maju(300);
      const maju = x.r!.tempuh(x.bareng!.aku) - tadi;
      expect(maju).toBeGreaterThan(30);
      expect(maju).toBeLessThan(160);
      expect(x.bareng!.aku.lap[0]).toBe(lap[0]);
      expect(y.r!.tempuh(y.bareng!.dia)).toBeGreaterThan(tadi);
      d.sampai(() => a.hasil !== null && b.hasil !== null, 200);
      beres(a, b);
    });
  }
  it("dua-duanya putus sebentar, balapan tetap selesai", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(10, { opsi: 3 });
    d.sampai(() => w(b) > 20, 60);
    a.putus(200);
    b.putus(200);
    d.maju(4000);
    b.sambung();
    d.maju(1000);
    a.sambung();
    d.sampai(() => a.hasil !== null && b.hasil !== null, 200);
    beres(a, b);
  });
  it("finish saat koneksi putus tetap tercatat setelah tersambung lagi", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(11, { opsi: 3 });
    d.sampai(() => (b.bareng?.aku.lap.length ?? 0) === 2 && b.r!.tempuh(b.bareng!.aku) > 434.6 * 3 - 40, 150);
    b.putus(300);
    d.sampai(() => b.bareng!.aku.total !== null, 30);
    const total = b.bareng!.aku.total;
    d.maju(4000);
    b.sambung();
    d.sampai(() => a.hasil !== null && b.hasil !== null, 60);
    beres(a, b);
    expect(a.hasil!.urutan.find((x) => x.id === "p1")!.total).toBe(total);
  });
});
