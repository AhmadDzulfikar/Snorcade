import { expect, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { kodeAcak as kode } from "./bantu";

test.skip(({ hasTouch }) => !!hasTouch, "Photobooth cuma untuk laptop");

test("ruang tunggu Banyak laptop: panah mundur ke pilihan laptop, Keluar langsung ke lobby", async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  const room = kode();
  await page.goto(`/?room=${room}&ke=foto`);
  const siapin = page.getByRole("button", { name: "Siapin kamera" });
  await expect(siapin).toBeVisible();

  // Mundur satu langkah. Refresh sesudahnya tidak melempar balik ke ruang tunggu.
  await page.getByRole("button", { name: "Kembali", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Satu laptop/ })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("ke")).toBeNull();

  // Masih bisa masuk lagi ke room yang sama.
  await page.getByRole("button", { name: /^Banyak laptop/ }).click();
  await expect(siapin).toBeVisible();
  await expect(page.getByText("Delf, sudah di room")).toBeVisible();
  await expect(page.locator(".kodeRoom b")).toHaveText(room);

  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page.getByRole("button", { name: "Keluar room" })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".foto")).toHaveCount(0);
  const u = new URL(page.url());
  expect([u.searchParams.get("room"), u.searchParams.get("ke")]).toEqual([room, null]);
});
