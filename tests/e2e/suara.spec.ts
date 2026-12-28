import { expect, type Page, test } from "@playwright/test";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
async function kePasangMesin(page: Page) {
  await page.goto(`/?room=${kode()}`);
  await page.getByRole("button", { name: "Masuk room" }).click();
  await page.getByRole("button", { name: "Cowok" }).click();
  await page.getByLabel("Nama kamu").fill("Kuping");
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await page.evaluate(() => window.__kd.lobby.aku.pindah(1412, 545, "atas", false));
}
const speaker = (page: Page) => page.getByRole("button", { name: "Suara", exact: true });
const bisu = (page: Page) => page.evaluate(() => window.__audio.pilihan.bisu);

test("tombol suara ada di semua layar, tersimpan setelah refresh, dan punya panel volume", async ({ page, browserName }) => {
  test.setTimeout(60_000);
  await kePasangMesin(page);
  await expect(speaker(page)).toHaveCount(1);
  await speaker(page).click();
  expect(await bisu(page)).toBe(true);
  await expect(speaker(page)).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await expect(speaker(page)).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("m");
  expect(await bisu(page)).toBe(false);

  // Klik kanan membuka panel, dan isinya tersimpan.
  await speaker(page).click({ button: "right" });
  await page.getByRole("slider", { name: "Mesin" }).fill("40");
  await expect(page.locator(".panelSuara label")).toHaveCount((await page.evaluate(() => "audioSession" in navigator)) ? 6 : 5);
  await page.keyboard.press("Escape");
  await expect(page.locator(".panelSuara")).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("kd.suara")!).volume.mesin)).toBe(40);

  // Tekan lama juga membuka panel, tanpa mematikan suara.
  const k = (await speaker(page).boundingBox())!;
  await page.mouse.move(k.x + 20, k.y + 20);
  await page.mouse.down();
  await expect(page.locator(".panelSuara")).toBeVisible();
  await page.mouse.up();
  expect(await bisu(page)).toBe(false);
  await page.keyboard.press("Escape");

  await page.evaluate(() => window.__kd.lobby.aku.pindah(1412, 545, "atas", false));
  await page.getByRole("button", { name: /^Main/ }).click();
  await expect(page.getByRole("button", { name: "Main sendiri" })).toBeVisible();
  await speaker(page).click();
  expect(await bisu(page)).toBe(true);
  await speaker(page).click();
  if (browserName !== "chromium") return;
  await page.getByRole("button", { name: "Main sendiri" }).click();
  await page.waitForFunction(() => window.__balap);
  await speaker(page).click();
  expect(await bisu(page)).toBe(true);
  // Spasi dipakai untuk drift, jadi tidak boleh menekan tombol speaker lagi.
  await page.keyboard.press("Space");
  expect(await bisu(page)).toBe(true);
  await page.keyboard.press("m");
  expect(await bisu(page)).toBe(false);
});

test("simulasi ramai tidak pecah, tidak melewati batas, dan suara penting selalu main", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Render bertahap hanya ada di Chromium");
  test.setTimeout(60_000);
  await page.goto("/");
  for (const batas of [24, 14, 11]) {
    const r = await page.evaluate(async (batas) => { const x = await (await window.__ramai()).renderRamai({ batas }); return { ukur: x.ukur, hasil: x.hasil }; }, batas);
    expect(r.ukur.mentok).toBe(0);
    expect(r.ukur.puncakDb).toBeLessThan(-0.5);
    expect(r.ukur.tekuk).toBeLessThan(0.05);
    expect(r.ukur.bersamaan).toBeLessThanOrEqual(batas);
    expect(r.hasil.filter((h) => h.tingkat <= 2 && !h.main)).toEqual([]);
  }
});
