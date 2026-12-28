import { spawn } from "node:child_process";
import { expect, test } from "@playwright/test";

test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !hasTouch, "Simulasi sentuhan lewat CDP hanya ada di Chromium");

test("joystick muncul di jempol dan bot jalan-jalan", async ({ page, baseURL }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Bikin room" }).click();
  await page.getByRole("button", { name: "Cowok" }).click();
  await page.getByLabel("Nama kamu").fill("Jempol");
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  const x0 = await page.evaluate(() => window.__kd.lobby.aku.x);

  const cdp = await page.context().newCDPSession(page);
  const sentuh = (type: "touchStart" | "touchMove" | "touchEnd", x = 0, y = 0) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await sentuh("touchStart", 120, 600);
  await expect(page.locator(".joystick")).toBeVisible();
  await sentuh("touchMove", 60, 600);
  await expect.poll(() => page.evaluate(() => window.__kd.lobby.aku.x)).toBeLessThan(x0 - 60);
  await sentuh("touchEnd");
  await expect(page.locator(".joystick")).toBeHidden();
  const diam = await page.evaluate(() => window.__kd.lobby.aku.x);
  await page.waitForTimeout(300);
  expect(Math.abs((await page.evaluate(() => window.__kd.lobby.aku.x)) - diam)).toBeLessThan(12);

  const room = new URL(page.url()).searchParams.get("room");
  const bot = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/bot.ts", `${baseURL}/?room=${room}`]);
  try {
    await expect(page.locator(".status")).toHaveText("Bareng Bot Tahu", { timeout: 10_000 });
    const awal = await page.evaluate(() => ({ x: window.__kd.lobby.dia!.x, y: window.__kd.lobby.dia!.y }));
    await expect.poll(() => page.evaluate((a) => Math.hypot(window.__kd.lobby.dia!.x - a.x, window.__kd.lobby.dia!.y - a.y), awal), { timeout: 10_000 }).toBeGreaterThan(40);
  } finally { bot.kill(); }
});
