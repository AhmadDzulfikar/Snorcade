import { expect, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
test.skip(({ isMobile }) => !isMobile, "Khusus HP");

test("di HP, photobooth menjelaskan kenapa tidak bisa dibuka, dan lobby tetap jalan", async ({ page }) => {
  const masalah: string[] = [];
  const berat: string[] = [];
  page.on("pageerror", (e) => masalah.push(e.message));
  page.on("request", (r) => { if (/\.wasm|\.tflite|\.task/.test(r.url())) berat.push(r.url()); });
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  const room = kode();
  await page.goto(`/?room=${room}`);
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await page.evaluate(() => window.__kd.lobby.aku.pindah(896, 515, "atas", false));
  await page.getByRole("button", { name: /^Foto/ }).click();
  await expect(page.getByText("Photobooth cuma bisa dibuka di laptop")).toBeVisible();
  // Kartunya muat di layar HP, tidak ada yang keluar ke samping.
  const k = (await page.locator(".panelFoto").boundingBox())!;
  const layar = page.viewportSize()!;
  expect(k.x).toBeGreaterThanOrEqual(0);
  expect(k.x + k.width).toBeLessThanOrEqual(layar.width);
  await page.getByRole("button", { name: "Balik ke lobby" }).click();
  await expect(page.locator(".foto")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Foto/ })).toBeVisible();
  // Link ajakan yang dibuka di HP juga sampai ke penjelasan yang sama, lalu ke lobby di room yang sama.
  await page.goto(`/?room=${room}&ke=foto`);
  await expect(page.getByText("Photobooth cuma bisa dibuka di laptop")).toBeVisible();
  await page.getByRole("button", { name: "Balik ke lobby" }).click();
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  expect(new URL(page.url()).searchParams.get("room")).toBe(room);
  expect(berat).toEqual([]);
  expect(masalah).toEqual([]);
});
