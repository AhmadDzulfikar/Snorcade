import { describe, expect, it } from "vitest";
import { berdua, type Klien } from "./duniaPalsu";

const w = (x: Klien) => x.r?.waktu ?? -99;
describe("host hilang di tengah balapan", () => {
  it("host putus dan tidak kembali: bot lanjut tanpa melompat, dan balapan tetap selesai", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(3, { opsi: 3 });
    d.sampai(() => w(b) > 25, 60);
    const bot = () => b.bareng!.bot.map((p) => b.r!.tempuh(p));
    const tadi = bot();
    // Server baru sadar lama kemudian, seperti HP yang kehilangan sinyal.
    a.putus(15_000);
    d.maju(3000);
    expect(b.host).toEqual([1]);
    expect(b.bareng!.bot.every((p) => p.lokal)).toBe(true);
    bot().forEach((x, i) => expect(x - tadi[i]!).toBeGreaterThan(15));
    d.sampai(() => b.hasil !== null, 200);
    expect(b.loncat.filter((l) => l.m > 1)).toEqual([]);
    expect(b.kabar).toContain("hilang");
    const u = b.hasil!.urutan;
    expect(u.find((x) => x.id === "p1")!.total).not.toBeNull();
    expect(u.find((x) => x.id === "p0")!.total).toBeNull();
    expect(u.filter((x) => !x.id.startsWith("p")).every((x) => x.total! > 0)).toBe(true);
  });
  it("layar host tertidur 6 detik lalu bangun: kart-nya dikemudikan autopilot, bot pindah ke HP satunya", { timeout: 90_000 }, () => {
    const { d, a, b } = berdua(5, { opsi: 3 });
    d.sampai(() => w(a) > 20, 60);
    const tadi = a.r!.tempuh(a.bareng!.aku);
    a.beku = true;
    d.maju(6000);
    a.beku = false;
    d.maju(1500);
    // Enam detik autopilot, bukan berhenti di tempat.
    expect(a.r!.tempuh(a.bareng!.aku) - tadi).toBeGreaterThan(60);
    expect(a.bareng!.menyusul).toBe(false);
    expect(a.bareng!.host).toBe(1);
    expect(a.bareng!.bot.every((p) => !p.lokal)).toBe(true);
    expect(b.kabar).toEqual(["hilang", "balik"]);
    d.sampai(() => a.hasil !== null && b.hasil !== null, 200);
    expect(a.hasil).toEqual(b.hasil);
    expect(a.hasil!.urutan.filter((x) => x.id.startsWith("p") && x.total !== null)).toHaveLength(2);
    expect(b.loncat.filter((l) => l.m > 1)).toEqual([]);
  });
});
describe("memuat", () => {
  it("HP yang lambat memuat ditunggu, dan dua-duanya start bersamaan", { timeout: 60_000 }, () => {
    const { d, a, b } = berdua(6, { opsi: 3, b: { muat: 9000 } });
    d.sampai(() => a.sesi?.status === "playing" && b.sesi?.status === "playing", 40);
    d.maju(1500);
    expect(a.mulaiAt).toBe(b.mulaiAt);
    expect(Math.abs(w(a) - w(b))).toBeLessThan(0.15);
    // Belum ada yang dapat autopilot atau start duluan.
    expect(a.r!.peserta.every((p) => a.r!.tempuh(p) < 40)).toBe(true);
    expect(b.bareng!.aku.kart.selip).toBe(0);
  });
  it("yang tidak pernah selesai memuat tidak menahan balapan selamanya", { timeout: 60_000 }, () => {
    const { d, a } = berdua(6, { opsi: 3, b: { muat: 9e6 } });
    d.sampai(() => a.sesi?.status === "playing", 40);
    d.sampai(() => a.hasil !== null, 200);
    expect(a.hasil!.urutan.find((x) => x.id === "p0")!.total).not.toBeNull();
    expect(a.hasil!.urutan.find((x) => x.id === "p1")!.total).toBeNull();
  });
});
