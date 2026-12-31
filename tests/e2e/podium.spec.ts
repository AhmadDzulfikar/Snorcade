import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

test.skip(({ browserName }) => browserName !== "chromium", "WebGL Safari dicek di tes lain");
test.use({ viewport: { width: 900, height: 420 }, deviceScaleFactor: 1 });

/** Mulai balapan, lalu tetapkan urutan finish-nya. Pemain ada di posisi `posisi`. */
async function finish(page: Page, posisi: number) {
  await lewatiCara(page);
  await page.addInitScript((v) => { try { localStorage.setItem("kd.profil", v); localStorage.setItem("kd.mesin2.balap", JSON.stringify({ opsi: 0, bawaan: 2 })); } catch { /* about:blank */ } }, JSON.stringify({ name: "Delf", look: lookAcak("cewek", () => 0.3) }));
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.locator(".tombolKoin").click();
  await page.waitForFunction(() => (window.__balap?.r.waktu ?? -9) > 0.3, null, { timeout: 40_000 });
  return page.evaluate((posisi) => {
    const r = window.__balap!.r as unknown as { peserta: { id: string; manusia: boolean; total: number | null; lap: number[] }[]; urutkan(): void };
    const lain = r.peserta.filter((p) => !p.manusia);
    const urut = [...lain.slice(0, posisi - 1), r.peserta.find((p) => p.manusia)!, ...lain.slice(posisi - 1)];
    urut.forEach((p, i) => { p.total = 150_000 + i * 900; p.lap = [50_000, 50_000, 50_000 + i * 900]; });
    r.urutkan();
    return urut.map((p) => p.id);
  }, posisi);
}
/** Letak kepala tiap pembalap di layar. */
const kepala = (page: Page, id: string[]) => page.evaluate((id) => { const { podium, kamera } = window.__balap!; return id.map((x) => { const v = podium!.kepala(x)!.project(kamera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight }; }); }, id);

test("podium: tiga teratas berdiri, tabel tampil di samping, dan emote tetap bisa dipakai", async ({ page }) => {
  test.setTimeout(80_000);
  const urut = await finish(page, 2);
  await page.waitForFunction(() => Boolean(window.__balap!.podium), null, { timeout: 15_000 });
  // Pembukanya belum menampilkan tabel.
  await expect(page.locator(".hasilBalap")).toHaveCount(0);
  await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 8_000 });
  await page.waitForTimeout(1_600);
  const tabel = (await page.locator(".hasilBalap table").boundingBox())!;
  const [satu, dua, tiga] = await kepala(page, urut.slice(0, 3));
  // Tabelnya tidak menutupi podium, dan juara satu paling tinggi di tengah.
  for (const p of [satu!, dua!, tiga!]) { expect(p.x).toBeGreaterThan(0); expect(p.x).toBeLessThan(tabel.x); expect(p.y).toBeGreaterThan(0); }
  expect(satu!.y).toBeLessThan(dua!.y);
  expect(dua!.x).toBeLessThan(satu!.x);
  expect(tiga!.x).toBeGreaterThan(satu!.x);
  await page.keyboard.press("2");
  await expect(page.locator(".balonBalap:not(.npc) img")).toBeVisible();
  const balon = (await page.locator(".balonBalap:not(.npc)").boundingBox())!;
  expect(Math.abs(balon.x + balon.width / 2 - dua!.x)).toBeLessThan(50);
  await expect(page.getByRole("button", { name: "Main lagi" })).toBeVisible();
});

test("podium: bisa dilewati setelah satu detik, tidak sebelumnya", async ({ page, hasTouch }) => {
  test.setTimeout(80_000);
  await finish(page, 5);
  await page.waitForFunction(() => Boolean(window.__balap!.podium), null, { timeout: 15_000 });
  const lewati = () => (hasTouch ? page.locator(".wadahGame").tap({ position: { x: 300, y: 250 } }) : page.keyboard.press("Space"));
  await lewati();
  expect(await page.evaluate(() => window.__balap!.podium!.siap)).toBe(false);
  await expect(page.locator(".lewatPodium")).toBeVisible({ timeout: 3_000 });
  expect(await page.evaluate(() => window.__balap!.podium!.umur)).toBeLessThan(2.2);
  await lewati();
  await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 1_000 });
  // Yang tidak naik podium tetap ada di bawah, dan namanya ada di tabel.
  await expect(page.locator(".hasilBalap tr.kita")).toContainText("Delf");
});
