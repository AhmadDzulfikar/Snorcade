import { type Browser, expect, type Page, test } from "@playwright/test";

// Layar kecil, karena GPU di browser tes hanya simulasi CPU.
const KECIL = { baseURL: "http://localhost:4173", viewport: { width: 480, height: 400 }, deviceScaleFactor: 1 };


async function buka(browser: Browser, room: string, nama: string, ekstra = ""): Promise<Page> {
  const page = await (await browser.newContext(KECIL)).newPage();
  await page.goto(`/?room=${room}${ekstra}`);
  await page.getByLabel("Nama kamu").fill(nama);
  await page.getByRole("button", { name: "Masuk room" }).click();
  await expect(page.locator(".status")).not.toContainText("Menyambung", { timeout: 20_000 });
  return page;
}
const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

test("dua browser bergerak halus dengan delay 150 ms", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam", "&lag=150");
  const b = await buka(browser, room, "Bebek", "&lag=150");
  await expect(a.locator(".status")).toHaveText("Bareng Bebek");
  await expect(b.locator(".status")).toHaveText("Bareng Ayam");
  await b.waitForFunction(() => window.__kd.lobby.dia !== null);

  const rekam = b.evaluate(() => new Promise<{ t: number; x: number }[]>((ok) => {
    const isi: { t: number; x: number }[] = [];
    const mulai = performance.now();
    const { lobby } = window.__kd;
    // Dicatat tepat setelah Phaser memperbarui posisi, supaya waktu dan jaraknya berpasangan.
    const f = () => {
      isi.push({ t: performance.now(), x: lobby.dia!.x });
      if (performance.now() - mulai > 3200) { lobby.events.off("postupdate", f); ok(isi); }
    };
    lobby.events.on("postupdate", f);
  }));
  await a.keyboard.down("KeyA");
  await a.waitForTimeout(1800);
  await a.keyboard.up("KeyA");
  const r = await rekam;
  const akhirA = await a.evaluate(() => window.__kd.lobby.aku.x);
  // Laju per frame tidak boleh jauh di atas laju jalan (0,235 px per ms).
  let laju = 0;
  for (let i = 1; i < r.length; i++) laju = Math.max(laju, Math.abs(r[i]!.x - r[i - 1]!.x) / Math.max(12, r[i]!.t - r[i - 1]!.t));
  expect(Math.abs(r[0]!.x - r.at(-1)!.x)).toBeGreaterThan(200);
  expect(laju).toBeLessThan(0.235 * 3);
  await expect.poll(() => b.evaluate(() => window.__kd.lobby.dia!.x)).toBeCloseTo(akhirA, 0);
});

test("orang ketiga ditolak, refresh kembali ke room, tab lama berhenti", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam");
  const b = await buka(browser, room, "Bebek");
  const c = await (await browser.newContext(KECIL)).newPage();
  await c.goto(`/?room=${room}`);
  await c.getByLabel("Nama kamu").fill("Cicak");
  await c.getByRole("button", { name: "Masuk room" }).click();
  await expect(c.getByText("Room-nya sudah penuh")).toBeVisible();

  await a.reload();
  await expect(a.locator(".status")).toHaveText("Bareng Bebek");
  const a2 = await a.context().newPage();
  await a2.goto(`/?room=${room}`);
  await expect(a2.locator(".status")).toHaveText("Bareng Bebek");
  await expect(a.getByText("Pindah ke tab lain")).toBeVisible();
  await expect(b.locator(".status")).toHaveText("Bareng Ayam");
});

test("sambung lagi sendiri setelah koneksi putus", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam");
  const b = await buka(browser, room, "Bebek");
  await a.evaluate(() => window.__kd.net.putusSebentar(2000));
  await expect(b.locator(".status")).toHaveText("Ayam lagi hilang");
  await expect(a.locator(".status")).toHaveText("Bareng Bebek", { timeout: 12_000 });
  await expect(b.locator(".status")).toHaveText("Bareng Ayam");
});

test("Origin asing dan kode ngawur ditolak", async ({ request }) => {
  const h = { Upgrade: "websocket", Connection: "Upgrade", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version": "13" };
  const asing = await request.get(`/ws?room=${kode()}`, { headers: { ...h, Origin: "https://jahat.example" } });
  expect(asing.status()).toBe(403);
  const ngawur = await request.get("/ws?room=abc", { headers: { ...h, Origin: "http://localhost:4173" } });
  expect(ngawur.status()).toBe(400);
  expect((await request.get(`/ws?room=${kode()}`)).status()).toBe(426);
});
