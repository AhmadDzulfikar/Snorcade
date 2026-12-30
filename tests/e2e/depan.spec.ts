import { expect, test } from "@playwright/test";

test("halaman depan hidup, CSP aktif, dan tidak ada error", async ({ page }) => {
  const masalah: string[] = [];
  page.on("console", (m) => m.type() === "error" && masalah.push(m.text()));
  page.on("pageerror", (e) => masalah.push(e.message));
  const res = await page.goto("/");
  expect(res?.headers()["content-security-policy"]).toContain("default-src 'none'");
  expect(res?.headers()["x-robots-tag"]).toContain("noindex");
  const katak = page.getByRole("button", { name: "Colek katak" });
  await expect(katak).toHaveAttribute("data-mood", "tidur");
  await katak.click();
  await expect(katak).toHaveAttribute("data-mood", "bangun");
  await katak.click();
  await expect(katak).toHaveAttribute("data-mood", "senang");
  expect(await page.evaluate(() => document.fonts.check('20px "Lilita One"') && document.fonts.check('16px "Nunito"'))).toBe(true);
  // Lobby juga harus jalan di bawah CSP asli.
  await page.getByRole("button", { name: "Bikin room" }).click();
  await page.getByRole("button", { name: "Cowok" }).click();
  await page.getByLabel("Nama kamu").fill("Tes");
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await expect(page.locator(".status")).toHaveText("Sendirian dulu", { timeout: 20_000 });
  await expect(page.locator(".kanvas canvas")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("room")).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
  // Emote lewat laci, lalu keluar room mengembalikan ke halaman depan.
  await page.getByRole("button", { name: "Emote", exact: true }).click();
  await page.getByRole("button", { name: "Hati" }).click();
  await expect(page.locator(".laci")).toBeHidden();
  await page.getByRole("button", { name: "Keluar room" }).click();
  await expect(page.getByRole("button", { name: "Balik ke room terakhir" })).toBeVisible();
  expect(masalah).toEqual([]);
});
