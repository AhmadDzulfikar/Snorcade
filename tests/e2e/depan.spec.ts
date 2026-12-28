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
  expect(masalah).toEqual([]);
});
