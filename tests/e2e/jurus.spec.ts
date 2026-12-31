import { expect, type Page, test } from "@playwright/test";
import { gabungBawaan } from "../../shared/balap/lintasan";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

test.skip(({ browserName }) => browserName !== "chromium", "WebGL Safari dicek di tes lain");
test.use({ viewport: { width: 900, height: 420 }, deviceScaleFactor: 1 });

/** Balapan pulau sendirian, dengan jurus tertentu. */
async function balapan(page: Page, jurus: number) {
  await lewatiCara(page);
  await page.addInitScript(([v, o]) => { try { localStorage.setItem("kd.profil", v!); localStorage.setItem("kd.mesin2.balap", o!); } catch { /* about:blank */ } }, [JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }), JSON.stringify({ opsi: 0, bawaan: gabungBawaan({ warna: 2, bentuk: 0, jurus }) })]);
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.locator(".tombolKoin").click();
}

test("layar loading dengan tips, lalu jurus dipakai tepat sekali", async ({ page, hasTouch }) => {
  test.setTimeout(60_000);
  await balapan(page, 3);
  // Kura-kura tidur tampil duluan, dengan satu tips. Tombol keluar tetap bisa ditekan.
  await expect(page.locator(".layarMuat p")).toContainText("Tips");
  await page.waitForFunction(() => Boolean(window.__balap));
  await expect(page.locator(".layarMuat")).toHaveCount(0, { timeout: 15_000 });
  await page.evaluate(() => { window.__balap!.otomatis = false; });
  const foto = page.locator(".fotoJurus");
  await expect(foto).toContainText("Karpet Terbang");
  await expect(foto).toHaveAttribute("data-jurus", "siap", { timeout: 30_000 });
  // F di laptop, ketuk foto karakter di HP.
  if (hasTouch) await foto.tap(); else await page.keyboard.press("f");
  await expect(foto).toHaveAttribute("data-jurus", "jalan");
  await expect(page.locator(".balonBalap.teriak")).toHaveText("TERBANG!");
  await expect(foto).toHaveAttribute("data-jurus", "habis", { timeout: 8_000 });
  if (hasTouch) await foto.tap(); else await page.keyboard.press("f");
  await page.waitForTimeout(400);
  await expect(foto).toHaveAttribute("data-jurus", "habis");
});

test("tanda pulau muncul 3 detik sebelum air naik, dan jalan pasirnya tertutup", async ({ page, hasTouch }) => {
  test.skip(hasTouch === true, "Sama di HP, cukup sekali");
  test.setTimeout(60_000);
  await balapan(page, 0);
  await page.waitForFunction(() => (window.__balap?.r.waktu ?? -9) > 0.5, null, { timeout: 40_000 });
  await page.evaluate(() => { const b = window.__balap!; b.r.barang!.jadwal[0] = b.r.waktu + 3; });
  await expect(page.locator(".tandaPulau")).toContainText("Air lautnya naik!");
  expect(await page.evaluate(() => window.__balap!.r.barang!.fase)).toBe(1);
  await page.waitForFunction(() => window.__balap!.r.barang!.fase === 2);
  await expect(page.locator(".minimap path[stroke='#4FC1BA']")).toHaveCount(1);
  await expect(page.locator(".tandaPulau")).toBeHidden({ timeout: 4_000 });
  expect(await page.evaluate(() => window.__balap!.r.terbuka("pasir"))).toBe(false);
});
