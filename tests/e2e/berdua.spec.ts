import { type Browser, expect, type Page, test } from "@playwright/test";
import { kodeAcak as kode, Tamu } from "./bantu";

// Layar kecil, karena GPU di browser tes hanya simulasi CPU.
const KECIL = { baseURL: "http://localhost:4173", viewport: { width: 480, height: 400 }, deviceScaleFactor: 1 };


async function buka(browser: Browser, room: string, nama: string, ekstra = ""): Promise<Page> {
  const page = await (await browser.newContext(KECIL)).newPage();
  await page.goto(`/?room=${room}${ekstra}`);
  await page.getByRole("button", { name: "Masuk room" }).click();
  await page.getByRole("button", { name: "Cowok" }).click();
  await page.getByLabel("Nama kamu").fill(nama);
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await expect(page.locator(".status")).not.toContainText("Menyambung", { timeout: 20_000 });
  return page;
}

test("dua browser bergerak halus dengan delay 150 ms", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam", "&lag=150");
  const b = await buka(browser, room, "Bebek", "&lag=150");
  await expect(a.locator(".status")).toHaveText("Berdua");
  await expect(b.locator(".status")).toHaveText("Berdua");
  await b.waitForFunction(() => window.__kd.lobby.dia !== null);
  // Yang diukur gerakan setelah halamannya tenang, bukan detik pertama saat gambar dan suaranya masih disiapkan.
  await b.waitForTimeout(1_500);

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

test("orang ketujuh ditolak, refresh kembali ke room, tab lama berhenti", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam");
  const b = await buka(browser, room, "Bebek");
  const tamu = await Promise.all(["Cicak", "Domba", "Elang", "Flamingo"].map((n) => Tamu.baru(room, n)));
  await expect(a.locator(".status")).toHaveText("Berenam");
  await expect(a.locator(".status")).toHaveAttribute("title", /Bebek.*Cicak|Cicak.*Bebek/);
  const c = await (await browser.newContext(KECIL)).newPage();
  await c.goto(`/?room=${room}`);
  await c.getByRole("button", { name: "Masuk room" }).click();
  await c.getByRole("button", { name: "Cowok" }).click();
  await c.getByLabel("Nama kamu").fill("Kucing");
  await c.getByRole("button", { name: "Masuk lobby" }).click();
  await expect(c.getByText("Room-nya sudah penuh")).toBeVisible();
  for (const t of tamu) t.pergi();

  await a.reload();
  await expect(a.locator(".status")).toHaveText("Berdua");
  const a2 = await a.context().newPage();
  await a2.goto(`/?room=${room}`);
  await expect(a2.locator(".status")).toHaveText("Berdua");
  await expect(a.getByText("Pindah ke tab lain")).toBeVisible();
  await expect(b.locator(".status")).toHaveText("Berdua");
});

test("sambung lagi sendiri setelah koneksi putus", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam");
  const b = await buka(browser, room, "Bebek");
  await a.evaluate(() => window.__kd.net.putusSebentar(2000));
  await expect(b.locator(".status")).toHaveText("Ayam lagi hilang");
  await expect(a.locator(".status")).toHaveText("Berdua", { timeout: 12_000 });
  await expect(b.locator(".status")).toHaveText("Berdua");
});

test("Origin asing dan kode ngawur ditolak", async ({ request }) => {
  const h = { Upgrade: "websocket", Connection: "Upgrade", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==", "Sec-WebSocket-Version": "13" };
  const asing = await request.get(`/ws?room=${kode()}`, { headers: { ...h, Origin: "https://jahat.example" } });
  expect(asing.status()).toBe(403);
  const ngawur = await request.get("/ws?room=abc", { headers: { ...h, Origin: "http://localhost:4173" } });
  expect(ngawur.status()).toBe(400);
  expect((await request.get(`/ws?room=${kode()}`)).status()).toBe(426);
});

test("gandeng: diajak, setuju, jalan bareng tanpa terpisah, lalu lepas", async ({ browser }) => {
  const room = kode();
  const a = await buka(browser, room, "Ayam", "&lag=150");
  const b = await buka(browser, room, "Bebek", "&lag=150");
  await a.getByRole("button", { name: "Gandeng" }).click();
  await b.getByRole("button", { name: "Mau!" }).click();
  await expect(a.getByRole("button", { name: "Lepas" })).toBeVisible();
  await a.waitForTimeout(700);
  // Jarak terjauh yang terlihat di layar masing-masing selama jalan.
  const rekam = (p: Page) => p.evaluate(() => new Promise<number>((ok) => {
    const { lobby } = window.__kd;
    const mulai = performance.now();
    let maks = 0;
    const f = () => {
      maks = Math.max(maks, Math.hypot(lobby.aku.x - lobby.dia!.x, lobby.aku.y - lobby.dia!.y));
      if (performance.now() - mulai > 1500) { lobby.events.off("postupdate", f); ok(maks); }
    };
    lobby.events.on("postupdate", f);
  }));
  const dua = Promise.all([rekam(a), rekam(b)]);
  await a.keyboard.down("KeyA");
  await a.waitForTimeout(1100);
  await a.keyboard.up("KeyA");
  for (const maks of await dua) expect(maks).toBeLessThan(125);
  await b.getByRole("button", { name: "Lepas" }).click();
  await expect(a.getByRole("button", { name: "Lepas" })).toBeHidden();
  // Setelah dilepas, dua layar harus sepakat soal posisi.
  await expect.poll(async () => {
    const [x, y] = await Promise.all([a.evaluate(() => window.__kd.lobby.dia!.x), b.evaluate(() => window.__kd.lobby.aku.x)]);
    return Math.abs(x - y);
  }).toBeLessThan(3);
});

test("wardrobe: dari berkerudung ke cowok, pasangan langsung melihat, dan tetap cowok setelah refresh", async ({ browser }) => {
  test.slow();
  const room = kode();
  const a = await (await browser.newContext(KECIL)).newPage();
  // Karakter versi lama tidak boleh bikin error, dan pilihan jenis muncul sekali.
  await a.addInitScript(() => { if (!localStorage.getItem("kd.id")) localStorage.setItem("kd.profil", JSON.stringify({ name: "Lama", look: { penutup: "hijab", kulit: 3, baju: 5 } })); });
  await a.goto(`/?room=${room}`);
  await a.getByRole("button", { name: "Masuk room" }).click();
  await a.getByRole("button", { name: "Cewek" }).click();
  await expect(a.getByLabel("Nama kamu")).toHaveValue("Lama");
  await a.getByRole("button", { name: "Kerudung", exact: true }).click();
  await a.getByRole("button", { name: "Masuk lobby" }).click();
  const b = await buka(browser, room, "Bebek");
  await expect(a.locator(".status")).toHaveText("Berdua");
  const terlihat = b.evaluate(() => new Promise<string>((ok) => window.__kd.net.on("pemain", (m) => m.p && ok(m.p.profile.look.jenis))));

  const posisi = await a.evaluate(() => [window.__kd.lobby.aku.x, window.__kd.lobby.aku.y]);
  await a.keyboard.press("c");
  await expect(a.locator(".panel").getByRole("button", { name: "Cewek" })).toHaveAttribute("aria-pressed", "true");
  await a.locator(".panel").getByRole("button", { name: "Cowok" }).click();
  await a.getByRole("button", { name: "Batal" }).click();
  await a.getByRole("button", { name: "Ganti baju" }).click();
  await expect(a.locator(".panel").getByRole("button", { name: "Cewek" })).toHaveAttribute("aria-pressed", "true");
  await a.locator(".panel").getByRole("button", { name: "Cowok" }).click();
  await a.getByRole("button", { name: "Simpan" }).click();
  expect(await terlihat).toBe("cowok");
  expect(await a.evaluate(() => [window.__kd.lobby.aku.x, window.__kd.lobby.aku.y])).toEqual(posisi);

  await a.reload();
  await expect(a.locator(".status")).toHaveText("Berdua");
  await a.keyboard.press("c");
  await expect(a.locator(".panel").getByRole("button", { name: "Cowok" })).toHaveAttribute("aria-pressed", "true");
});
