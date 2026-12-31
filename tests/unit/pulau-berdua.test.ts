import { describe, expect, it } from "vitest";
import { GANDENG } from "../../shared/balap/jurus";
import { berdua, type Klien } from "./duniaPalsu";

const jurus = (k: Klien) => k.item.filter((e) => e.jenis === "jurus").map((e) => ({ siapa: e.siapa, jurus: (e as { jurus: string }).jurus, w: e.w }));
const dorong = (k: Klien) => k.item.filter((e) => e.jenis === "dorong").map((e) => `${(e as { dari: string }).dari}>${e.siapa}`).sort();

describe("pulau dan jurus berdua, delay 150 ms", () => {
  it("perubahan pulau bersamaan, jurus sama di dua layar, dan yang refresh tetap tahu keadaannya", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(12, { opsi: 2, a: { jurus: 0, jurusPada: 24 }, b: { jurus: 1, jurusPada: 40 } });
    d.sampai(() => a.hasil !== null && b.hasil !== null, 260);
    expect(a.hasil).toEqual(b.hasil);
    // Waktu balapannya sama persis, karena satu angka dari server.
    for (const x of [a, b]) { expect(x.galat).toEqual([]); expect(x.pulau.air).not.toBeNull(); expect(x.pulau.sirip).not.toBeNull(); }
    expect(Math.abs(a.pulau.air! - b.pulau.air!)).toBeLessThan(0.035);
    expect(Math.abs(a.pulau.sirip! - b.pulau.sirip!)).toBeLessThan(0.035);
    // Tandanya terlihat penuh tiga detik di dua layar.
    for (const x of [a, b]) for (const [ke, w] of [[2, x.pulau.air!], [3, x.pulau.sirip!]] as const) { expect(w - x.pulau.tanda[ke]!).toBeGreaterThan(2.85); expect(w - x.pulau.tanda[ke]!).toBeLessThan(3.1); }
    // Tiap jurus muncul sekali di tiap layar, orangnya sama, dan selisihnya hanya sebesar delay.
    const [ja, jb] = [jurus(a), jurus(b)];
    expect(ja.map((x) => `${x.siapa} ${x.jurus}`).sort()).toEqual(jb.map((x) => `${x.siapa} ${x.jurus}`).sort());
    expect(new Set(ja.map((x) => x.siapa)).size).toBe(ja.length);
    expect(ja.map((x) => x.siapa)).toEqual(expect.arrayContaining(["p0", "p1"]));
    expect(ja.length).toBeGreaterThanOrEqual(5);
    for (const x of ja) expect(Math.abs(jb.find((y) => y.siapa === x.siapa)!.w - x.w)).toBeLessThan(0.6);
    expect(dorong(a)).toEqual(dorong(b));
  });
  it("masuk lagi setelah refresh di lap 2: air tetap naik, dan jurus yang sudah terpakai tidak kembali", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(3, { opsi: 2, a: { jurus: 3, jurusPada: 8 } });
    d.sampai(() => (b.r?.barang?.air() ?? 0) >= 1, 120);
    const jadwal = b.r!.barang!.jadwal[0];
    a.refresh();
    d.maju(1500);
    a.sambung();
    d.sampai(() => (a.r?.waktu ?? -9) > 0 && a.bareng!.siap, 20);
    d.maju(1000);
    expect(a.r!.barang!.jadwal[0]).toBe(jadwal);
    expect(a.r!.barang!.air()).toBe(1);
    expect(a.r!.peserta.find((p) => p.id === "p0")!.jurusSudah).toBe(true);
    expect(a.galat).toEqual([]);
  });
  it("Boost Gandengan satu kejadian untuk dua layar", { timeout: 60_000 }, () => {
    const { d, a, b } = berdua(5, { opsi: 2 });
    d.sampai(() => (a.r?.waktu ?? -9) > 8 && (b.r?.waktu ?? -9) > 8, 60);
    // Dua pemain berjalan bersebelahan di jalan lurus.
    for (const [k, geser] of [[a, -1.3], [b, 1.3]] as const) {
      const p = k.bareng!.aku;
      const q = k.r!.jalur.titik(5, geser);
      Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: Math.cos(q.arah) * 24, vz: Math.sin(q.arah) * 24, boost: 0, pusing: 0, camar: 0, selip: 0, udara: false });
      p.cek = 1;
      p.kart.di = k.r!.jalur.proyeksi(q.x, q.z);
      k.kemudi = (x) => { const o = x.bareng!.aku.kart; const t = x.r!.jalur.titik(o.di.s + 9, geser); const beda = Math.atan2(t.z - o.z, t.x - o.x) - o.arah; return { gas: 0.9, rem: false, belok: Math.max(-1, Math.min(1, Math.atan2(Math.sin(beda), Math.cos(beda)) * 2)), drift: false }; };
    }
    d.maju(5500);
    const g = (k: Klien) => k.item.filter((e) => e.jenis === "gandeng");
    expect(g(a).map((e) => e.siapa).sort()).toEqual(["p0", "p1"]);
    expect(g(b).map((e) => e.siapa).sort()).toEqual(["p0", "p1"]);
    expect(Math.abs(g(a)[0]!.w - g(b)[0]!.w)).toBeLessThan(0.4);
    expect(a.r!.barang!.jurus.gandeng.lagi).toBe(b.r!.barang!.jurus.gandeng.lagi);
    expect(a.r!.barang!.jurus.gandeng.lagi).toBeGreaterThan(8 + GANDENG.lama + GANDENG.jeda - 0.5);
  });
});
