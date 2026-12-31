import { type Browser, expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

// Enam layar sekaligus di satu kartu grafis, jadi ukurannya dikecilkan.
const LAYAR = { baseURL: "http://localhost:4173", viewport: { width: 420, height: 250 }, deviceScaleFactor: 0.6 };
const NAMA = ["Ayam", "Bebek", "Cicak", "Domba", "Elang", "Flamingo"];

async function masuk(browser: Browser, room: string, i: number, masalah: string[], ekstra = "&lag=150&jitter=50"): Promise<Page> {
  const page = await (await browser.newContext(LAYAR)).newPage();
  page.on("pageerror", (e) => masalah.push(`${NAMA[i]}: ${e.message}`));
  await lewatiCara(page);
  await page.addInitScript((v) => { try { localStorage.setItem("kd.profil", v); } catch { /* about:blank */ } }, JSON.stringify({ name: NAMA[i], look: lookAcak(i % 2 ? "cewek" : "cowok", () => (i * 0.17) % 1) }));
  await page.goto(`/?room=${room}${ekstra}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku, null, { timeout: 40_000 });
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await expect(page.locator(".papanGarasi")).toBeAttached();
  return page;
}
const siap = (p: Page) => p.evaluate(() => (document.querySelector(".tombolKoin") as HTMLButtonElement).click());
const otomatis = async (p: Page) => { await p.waitForFunction(() => !!window.__balap?.bareng, null, { timeout: 60_000 }); await p.evaluate(() => { window.__balap!.otomatis = true; }); };
const tabel = (p: Page) => p.locator(".hasilBalap tbody tr").evaluateAll((r) => r.map((x) => x.textContent));

test.describe("balapan ramai-ramai @berat", () => {
  test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });
  test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Enam balapan sekaligus, dicek di Chromium laptop");
  test.describe.configure({ mode: "serial" });

  test("enam pemain, delay 150 ms dan jitter 50 ms: semua finish, dan tabel hasilnya sama di enam layar", async ({ browser }) => {
    test.setTimeout(420_000);
    const masalah: string[] = [];
    const room = kodeAcak();
    const p: Page[] = [];
    for (let i = 0; i < 6; i++) p.push(await masuk(browser, room, i, masalah));
    // Peta yang pendek, dan tidak ada kursi tersisa untuk bot.
    await p[0]!.evaluate(() => (document.querySelector('[aria-label="Tempurung Mini"]') as HTMLButtonElement).click());
    await expect(p[5]!.locator('[aria-label="Tempurung Mini"]')).toHaveAttribute("aria-pressed", "true");
    // Yang lain hanya bisa mengusulkan.
    await p[3]!.evaluate(() => (document.querySelector('[aria-label="Pulau Tempurung"]') as HTMLButtonElement).click());
    await expect(p[0]!.locator(".usulPeta")).toHaveAttribute("aria-label", "Diusulkan Domba");
    await expect(p[3]!.locator('[aria-label="Tempurung Mini"]')).toHaveAttribute("aria-pressed", "true");
    for (const x of p) await siap(x);
    for (const x of p) await otomatis(x);
    await Promise.all(p.map((x) => x.waitForFunction(() => window.__balap!.r.waktu > 3, null, { timeout: 60_000 })));
    expect(await p[4]!.evaluate(() => window.__balap!.r.peserta.map((q) => q.nama))).toEqual(NAMA);
    // Panah tepi layar paling banyak dua, walau lima orang lain ada di luar pandangan.
    for (const x of p) expect(await x.evaluate(() => document.querySelectorAll(".namaDia.luar:not([hidden])").length)).toBeLessThanOrEqual(2);
    await Promise.all(p.map((x) => x.locator(".hasilBalap tbody tr").first().waitFor({ state: "attached", timeout: 330_000 })));
    const acuan = await tabel(p[0]!);
    expect(acuan).toHaveLength(6);
    expect(acuan.join(" ")).not.toContain("Belum finish");
    for (const x of p) expect(await tabel(x)).toEqual(acuan);
    expect(masalah).toEqual([]);
  });

  test("bertiga dengan satu orang yang diam: balapannya tetap mulai, dan dia melihat lapnya dari garasi", async ({ browser }) => {
    test.setTimeout(180_000);
    const masalah: string[] = [];
    const room = kodeAcak();
    const p: Page[] = [];
    for (let i = 0; i < 3; i++) p.push(await masuk(browser, room, i, masalah, ""));
    await p[0]!.evaluate(() => (document.querySelector('[aria-label="Tempurung Mini"]') as HTMLButtonElement).click());
    await expect(p[1]!.locator('[aria-label="Tempurung Mini"]')).toHaveAttribute("aria-pressed", "true");
    for (const x of p.slice(0, 2)) await siap(x);
    await expect(p[2]!.locator(".hitungSiap")).toContainText(/2 dari 3 siap, mulai \d+ detik lagi/);
    for (const x of p.slice(0, 2)) await otomatis(x);
    await expect(p[2]!.locator(".tombolKoin")).toHaveText("Balapan lagi jalan, lap 1 dari 3");
    expect(await p[0]!.evaluate(() => window.__balap!.r.peserta.map((q) => q.manusia).filter(Boolean).length)).toBe(2);
    expect(await p[0]!.evaluate(() => window.__balap!.r.peserta.length)).toBe(6);
    await expect(p[2]!.locator(".tombolKoin")).toHaveText("Balapan lagi jalan, lap 2 dari 3", { timeout: 70_000 });
    expect(masalah).toEqual([]);
  });
});
