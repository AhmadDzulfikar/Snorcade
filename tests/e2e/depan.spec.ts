import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { kodeAcak } from "./bantu";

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

/** Server yang jatah hariannya habis: WebSocket ditolak, dan pertanyaan biasa dijawab "kuota". */
const habiskanKuota = async (page: Page) => {
  await page.route("**/ada?**", (r) => r.fulfill({ status: 503, contentType: "application/json", body: '{"status":"kuota"}' }));
  await page.routeWebSocket(/\/ws\?/, (ws) => ws.close({ code: 1011 }));
};
const TEKS = "Kuota hari ini habis, balik lagi jam 7 pagi ya";

test("kuota habis: lobby menjelaskan kapan boleh balik, lalu nyambung lagi sendiri", async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await habiskanKuota(page);
  await page.goto(`/?room=${kodeAcak()}`);
  const layar = page.locator(".layarKuota");
  await expect(layar).toBeVisible({ timeout: 20_000 });
  await expect(layar).toContainText(TEKS);
  // Percobaan berikutnya tetap gagal, dan layarnya tidak boleh berkedip hilang.
  const kedip = await page.evaluate(() => new Promise<number>((ok) => { const l = document.querySelector<HTMLElement>(".layarKuota")!; let n = 0; const o = new MutationObserver(() => { if (l.hidden) n++; }); o.observe(l, { attributes: true }); dispatchEvent(new Event("online")); setTimeout(() => { o.disconnect(); ok(n); }, 2_500); }));
  expect(kedip).toBe(0);
  await expect(layar).toBeVisible();
  await page.unrouteAll();
  await page.routeWebSocket(/\/ws\?/, (ws) => { ws.connectToServer(); });
  await page.evaluate(() => dispatchEvent(new Event("online")));
  await expect(layar).toBeHidden({ timeout: 10_000 });
  await expect(page.locator(".status")).toHaveText("Sendirian dulu", { timeout: 10_000 });
});

test("kuota habis: halaman depan tidak bilang kodenya salah", async ({ page }) => {
  await habiskanKuota(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Masuk pakai kode" }).click();
  await page.getByLabel("Kode room").pressSequentially(kodeAcak(), { delay: 15 });
  await expect(page.locator(".kabarKode")).toContainText(TEKS);
});
