import { type ChildProcess, spawn } from "node:child_process";
import { expect, type Page, test } from "@playwright/test";
import { OBJEK } from "../../shared/world";
import { berdiriDi, lewatiCara } from "./bantu";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
async function kePasangMesin(page: Page, room: string) {
  await lewatiCara(page);
  await page.goto(`/?room=${room}`);
  await page.getByRole("button", { name: "Masuk room" }).click();
  await page.getByRole("button", { name: "Cowok" }).click();
  await page.getByLabel("Nama kamu").fill("Ayam");
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await berdiriDi(page, "balap");
}

test.describe("balapan", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "WebKit di Windows tidak punya GPU, terlalu lambat untuk satu balapan penuh");
  test.use({ viewport: { width: 760, height: 400 }, deviceScaleFactor: 1 });

  test("main sendiri lawan 5 bot sampai hasil, main lagi, lalu balik ke lobby di tempat yang sama", async ({ page }) => {
    test.setTimeout(90_000);
    const masalah: string[] = [];
    page.on("pageerror", (e) => masalah.push(e.message));
    await kePasangMesin(page, kode());
    await page.getByRole("button", { name: /^Main/ }).click();
    await page.getByRole("button", { name: "Pulau Tempurung" }).click();
    await page.getByRole("button", { name: "Santai" }).click();
    await page.getByRole("button", { name: "Main sendiri" }).click();
    await page.waitForFunction(() => !!window.__balap);
    await page.evaluate(() => { window.__balap!.otomatis = true; });
    await expect(page.locator(".posisiBalap")).toContainText("/ 6");
    // Ruang tunggunya benar-benar tertutup, tidak tembus di atas balapan.
    expect(await page.evaluate(() => { const b = document.querySelector(".tombolKoin")!.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest(".ruangTunggu") === null; })).toBe(true);
    await expect(page.locator(".tombolKoin")).toBeHidden();
    // Wardrobe tidak boleh terbuka di tengah balapan.
    await page.keyboard.press("c");
    await expect(page.locator(".panel")).toHaveCount(0);
    await page.waitForFunction(() => window.__balap!.r.waktu > 1);
    await page.evaluate(() => { window.__balap!.cepat = 8; });
    await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 45_000 });
    await expect(page.locator(".hasilBalap .kita")).toContainText("Ayam");
    await page.getByRole("button", { name: "Main lagi" }).click();
    await expect(page.locator(".posisiBalap")).toContainText("/ 6");
    await page.getByRole("button", { name: "Keluar dari permainan" }).click();
    await page.getByRole("button", { name: "Kembali" }).click();
    await expect(page.locator(".status")).toBeVisible();
    expect(await page.evaluate(() => window.__kd.lobby.aku.x)).toBe(OBJEK.find((o) => o.id === "balap")!.x);
    expect(masalah).toEqual([]);
  });

  test("Tempurung Mini masih bisa dimainkan seperti sebelumnya, tanpa item", async ({ page }) => {
    test.setTimeout(60_000);
    await kePasangMesin(page, kode());
    await page.getByRole("button", { name: /^Main/ }).click();
    await page.getByRole("button", { name: "Tempurung Mini" }).click();
    await page.getByRole("button", { name: "Main sendiri" }).click();
    await page.waitForFunction(() => !!window.__balap);
    await page.evaluate(() => { window.__balap!.otomatis = true; });
    await expect(page.locator(".slotItem")).toBeHidden();
    await page.waitForFunction(() => window.__balap!.r.waktu > 1);
    await page.evaluate(() => { window.__balap!.cepat = 8; });
    await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 30_000 });
  });

  test("berdua dengan npm run bot: dua koin, balapan sampai finish, dan skor bertambah", async ({ page, baseURL }) => {
    test.setTimeout(150_000);
    const room = kode();
    await kePasangMesin(page, room);
    const bot: ChildProcess = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/bot.ts", `${baseURL}/?room=${room}`]);
    try {
      await page.getByRole("button", { name: /^Main/ }).click();
      await page.getByRole("button", { name: "Tempurung Mini" }).click();
      await page.getByRole("button", { name: "Masukin koin" }).click({ timeout: 20_000 });
      await expect(page.locator(".slotKoin.isi")).toHaveCount(2, { timeout: 25_000 });
      await page.waitForFunction(() => window.__balap, null, { timeout: 15_000 });
      await page.evaluate(() => { window.__balap!.otomatis = true; });
      await page.waitForFunction(() => window.__balap!.r.waktu > 12, null, { timeout: 30_000 });
      const jauh = await page.evaluate(() => { const { r, bareng } = window.__balap!; return r.tempuh(bareng!.dia); });
      expect(jauh).toBeGreaterThan(80);
      await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 100_000 });
      await page.getByRole("button", { name: "Main lagi" }).click();
      await expect(page.getByRole("button", { name: "Masukin koin" })).toBeVisible();
      await page.getByRole("button", { name: "Kembali" }).click();
      const teks = await page.evaluate(() => (window.__kd.lobby as unknown as { skorTeks: { text: string }[] }).skorTeks.map((t) => Number(t.text)));
      expect(teks[0]! + teks[1]!).toBe(1);
    } finally { bot.kill(); }
  });

  test("buka dan tutup balapan 20 kali tanpa memori atau WebGL context yang menumpuk", async ({ page }) => {
    test.setTimeout(150_000);
    const peringatan: string[] = [];
    page.on("console", (m) => /too many active webgl/i.test(m.text()) && peringatan.push(m.text()));
    await kePasangMesin(page, kode());
    await page.getByRole("button", { name: /^Main/ }).click();
    const cdp = await page.context().newCDPSession(page);
    const heap = async () => { await cdp.send("HeapProfiler.collectGarbage"); return (await cdp.send("Runtime.getHeapUsage")).usedSize / 1e6; };
    let awal = 0;
    for (let i = 0; i < 20; i++) {
      await page.evaluate(() => { delete window.__balap; });
      await page.getByRole("button", { name: "Main sendiri" }).click();
      await page.waitForFunction(() => !!window.__balap);
      // Tiap putaran kelima ditunggu sampai mesinnya berbunyi, supaya loop suara ikut diuji.
      if (i % 5 === 4) await page.waitForFunction(() => window.__balap!.r.waktu > -2 && window.__audio.hitung().loop > 1);
      const sisa = await page.evaluate(async () => {
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
        const { renderer } = window.__balap!;
        (document.querySelector(".layarGame > .ikon") as HTMLElement).click();
        return renderer.info.memory.geometries;
      });
      expect(sisa).toBe(0);
      await expect(page.locator(".layarGame")).toHaveCount(0);
      // Semua suara balapan berhenti, dan bahannya dilepas. Yang tersisa hanya milik lobby.
      const s = await page.evaluate(async () => { await new Promise((ok) => setTimeout(ok, 120)); return { ...window.__audio.hitung(), balap: window.__audio.sisaBank("balap") }; });
      expect(s.balap).toBe(0);
      expect(s.tetap).toBeLessThanOrEqual(1);
      if (i === 3) awal = await heap();
    }
    await page.evaluate(() => { delete window.__balap; });
    expect((await heap()) - awal).toBeLessThan(5);
    expect(peringatan).toEqual([]);
    await page.getByRole("button", { name: "Kembali" }).click();
    await expect(page.locator(".status")).toBeVisible();
  });
});
