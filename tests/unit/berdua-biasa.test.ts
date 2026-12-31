import { describe, expect, it } from "vitest";
import { botBareng, sandi } from "../../shared/balap/bareng";
import { Jalur } from "../../shared/balap/jalur";
import { DATA_PETA } from "../../shared/balap/lintasan";
import { berdua, type Klien, selisihLayar } from "./duniaPalsu";

const p95 = (m: number[]) => m[Math.floor(m.length * 0.95)]!;
/** Serangan yang tampil di satu layar, tanpa dua detik terakhir yang bisa terpotong layar hasil. */
const serangan = (k: Klien, sampai: number) => k.item.filter((e) => (e.jenis === "kena" || e.jenis === "tangkis") && e.w < sampai).map((e) => `${e.jenis} ${e.siapa} ${"oleh" in e ? e.oleh : ""} ${"dari" in e ? e.dari : ""}`);

describe("balapan berdua, delay 150 ms", () => {
  it("Pulau Tempurung sampai finish: hasil, bot, dan serangan sama di dua layar", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(4, { opsi: 2 });
    d.sampai(() => a.hasil !== null && b.hasil !== null, 260);
    expect(a.hasil).toEqual(b.hasil);
    expect(a.hasil!.urutan).toHaveLength(6);
    expect(a.hasil!.urutan.filter((x) => x.id.startsWith("p") && x.total !== null)).toHaveLength(2);
    // Kart yang datang dari jaringan ada di tempat yang sama dengan aslinya, dan geraknya tidak melompat.
    for (const [x, y] of [[a, b], [b, a]] as const) {
      const m = selisihLayar(x, y);
      expect(m.length).toBeGreaterThan(5000);
      expect(p95(m)).toBeLessThan(1.5);
      expect(x.loncat.filter((l) => l.m > 1)).toEqual([]);
      expect(x.galat).toEqual([]);
    }
    // Urutan kejadian boleh bergeser sedikit, tapi yang terjadi harus sama.
    const akhir = Math.min(a.r!.waktu, b.r!.waktu) - 3;
    const [sa, sb] = [serangan(a, akhir).sort(), serangan(b, akhir + 1).sort()];
    expect(sa.length).toBeGreaterThan(5);
    const sisa = [...sb];
    for (const s of sa) { const i = sisa.indexOf(s); expect(i, `tidak tampil di layar satunya: ${s}`).toBeGreaterThanOrEqual(0); sisa.splice(i, 1); }
  });
  it("Tempurung Mini, koneksi buruk 300 ms dan HP 30 fps, tetap selesai dan sama", { timeout: 60_000 }, () => {
    const { d, a, b } = berdua(9, { opsi: 3, delay: 300, jitter: 120, b: { fps: 30 } });
    d.sampai(() => a.hasil !== null && b.hasil !== null, 180);
    expect(a.hasil).toEqual(b.hasil);
    for (const x of [a, b]) { expect(x.galat).toEqual([]); expect(x.loncat.filter((l) => l.m > 1)).toEqual([]); }
  });
  it("bot dan urutannya sama untuk seed yang sama, empat ekor", () => {
    expect(botBareng(77, 2, 2).map((x) => x.id)).toEqual(botBareng(77, 2, 2).map((x) => x.id));
    expect(new Set(botBareng(77, 2, 2).map((x) => x.id)).size).toBe(4);
    expect(new Set([1, 2, 3, 4, 5, 6].map((s) => botBareng(s, 2, 2).map((x) => x.id).join())).size).toBeGreaterThan(3);
  });
  it("panjang lintasan yang dicatat untuk server cocok dengan bentuk aslinya", () => {
    for (const x of DATA_PETA) expect(Math.abs(new Jalur(x).panjang - x.panjang)).toBeLessThan(0.5);
  });
  it("satu paket posisi dengan semua bot tetap kecil", () => {
    const { d, a } = berdua(2, { opsi: 2 });
    d.sampai(() => (a.r?.waktu ?? -9) > 15, 40);
    expect(JSON.stringify(a.r!.peserta.map((p) => sandi(a.r!, p))).length).toBeLessThan(700);
  }, 30_000);
});
