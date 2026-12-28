import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { bukaBungkus, bungkus, dari64, type Jalur, type Kabar, ke64, Kiriman } from "../../client/foto/dua/kirim";
import { rapikanDua, keAdegan, melayang, orangBaru, sesuaikanAspek } from "../../client/foto/adegan";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
const isi = (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 31 + (i >> 8) * 7) & 255);

/** Dua ujung dengan jalur yang bisa hilang, putus, dan berganti ukuran. */
function sepasang(hilang: () => boolean) {
  const o = { hidup: true, ukuran: 1000, bagian: 0 };
  const utuh: { id: number; d: Uint8Array; meta: unknown }[] = [];
  const buat = (lawan: () => Kiriman): Jalur => ({
    get ukuran() { return o.ukuran; },
    kabar: (k: Kabar) => { if (o.hidup) { const s = JSON.stringify(k); setTimeout(() => o.hidup && lawan().terimaKabar(JSON.parse(s) as Kabar), 5); } },
    bagian: async (id, n, d) => { if (!o.hidup) throw new Error("putus"); o.bagian++; if (!hilang()) { const c = d.slice(); setTimeout(() => o.hidup && lawan().terimaBagian(id, n, c), 5); } await new Promise((ok) => setTimeout(ok, 1)); },
  });
  const a: Kiriman = new Kiriman(() => (o.hidup ? buat(() => b) : null), () => {});
  let b: Kiriman = new Kiriman(() => (o.hidup ? buat(() => a) : null), (id, d, meta) => { utuh.push({ id, d, meta }); });
  return { o, a, utuh, gantiB: () => { b.tutup(); b = new Kiriman(() => (o.hidup ? buat(() => a) : null), (id, d, meta) => { utuh.push({ id, d, meta }); }); } };
}

describe("mengirim foto antar laptop", () => {
  test("30% bagian hilang: hanya yang hilang dikirim lagi, dan isinya sama persis", async () => {
    let n = 0;
    const { o, a, utuh } = sepasang(() => n++ % 10 < 3);
    const d = isi(123_456);
    let beres = false;
    void a.kirim(7, d, { ke: 2 }).then((v) => { beres = v; });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(beres).toBe(true);
    expect(utuh).toHaveLength(1);
    expect(utuh[0]!.meta).toEqual({ ke: 2 });
    expect(Buffer.from(utuh[0]!.d).equals(Buffer.from(d))).toBe(true);
    // 124 bagian. Mengulang dari awal akan butuh jauh lebih banyak.
    expect(o.bagian).toBeLessThan(124 * 1.6);
  });
  test("putus 10 detik di tengah kirim, lalu pindah ke jalur dengan ukuran lain", async () => {
    const { o, a, utuh } = sepasang(() => false);
    const d = isi(80_000);
    void a.kirim(1, d, null);
    await vi.advanceTimersByTimeAsync(30);
    o.hidup = false;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(utuh).toHaveLength(0);
    o.hidup = true;
    o.ukuran = 640;
    a.lanjutkan();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(utuh).toHaveLength(1);
    expect(Buffer.from(utuh[0]!.d).equals(Buffer.from(d))).toBe(true);
  });
  test("penerima refresh di tengah jalan tetap mendapat fotonya", async () => {
    const { a, utuh, gantiB } = sepasang(() => false);
    const d = isi(60_000);
    void a.kirim(3, d, null);
    await vi.advanceTimersByTimeAsync(25);
    gantiB();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(utuh).toHaveLength(1);
    expect(Buffer.from(utuh[0]!.d).equals(Buffer.from(d))).toBe(true);
  });
  test("bungkus beberapa berkas dan base64 bolak-balik", async () => {
    vi.useRealTimers();
    const { data, panjang } = await bungkus([new Blob([isi(1000)]), new Blob([isi(77)])]);
    const [x, y] = bukaBungkus(data as Uint8Array<ArrayBuffer>, panjang, ["a/a", "b/b"]);
    expect([x!.size, y!.size, y!.type]).toEqual([1000, 77, "b/b"]);
    expect(Buffer.from(dari64(ke64(isi(20_000)))).equals(Buffer.from(isi(20_000)))).toBe(true);
  });
});

describe("dua orang dari dua kamera", () => {
  const m = (h: number, x = 0.42, y = 0.25) => ({ x, y, w: h * 0.56, h, terang: 0.55, puncak: 0.75, kulit: [0.7, 0.55, 0.45] as [number, number, number] });
  test("besar kepala sama, garis mata sejajar, dan badan tidak melayang", () => {
    for (const aspek of [1.34, 1.5, 0.98, 0.93, 0.8]) for (const [ma, mb] of [[m(0.3), m(0.22, 0.5, 0.3)], [m(0.5, 0.3, 0.1), m(0.2)], [m(0.35), m(0.33)]] as const) {
      const a = rapikanDua(0, [ma, mb], 16 / 9, aspek, orangBaru());
      const b = rapikanDua(1, [ma, mb], 4 / 3, aspek, orangBaru());
      expect(ma.h * a.letak.z).toBeCloseTo(mb.h * b.letak.z, 5);
      const [xa, ya] = keAdegan(a, 16 / 9, aspek, ma.x + ma.w / 2, ma.y + ma.h * 0.38);
      const [xb, yb] = keAdegan(b, 4 / 3, aspek, mb.x + mb.w / 2, mb.y + mb.h * 0.38);
      expect(Math.abs(ya - yb)).toBeLessThan(0.02);
      expect(xa).toBeLessThan(xb);
      expect(xa).toBeGreaterThan(0.1);
      expect(xb).toBeLessThan(aspek - 0.1);
      expect(melayang(a)).toBeLessThan(1e-6);
      expect(melayang(b)).toBeLessThan(1e-6);
    }
  });
  test("pindah ke bentuk foto lain: tetap muat dan tidak melayang", () => {
    const o = { ...orangBaru(), letak: { x: 0.28, y: 0, z: 1 } };
    const k = sesuaikanAspek(o, 1.34, 0.93);
    expect(Math.abs(k.letak.x)).toBeLessThan(0.28);
    expect(melayang(k)).toBeLessThan(1e-9);
    expect(sesuaikanAspek(o, 1.34, 1.34)).toBe(o);
  });
});
