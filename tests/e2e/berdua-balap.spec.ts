import { type Browser, expect, type Page, test } from "@playwright/test";
import { berdiriDi, lewatiCara } from "./bantu";

const LAYAR = { baseURL: "http://localhost:4173", viewport: { width: 760, height: 400 }, deviceScaleFactor: 1 };
const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

async function masuk(browser: Browser, room: string, nama: string, masalah: string[]): Promise<Page> {
  const page = await (await browser.newContext(LAYAR)).newPage();
  page.on("pageerror", (e) => masalah.push(`${nama}: ${e.message}`));
  await lewatiCara(page);
  await page.goto(`/?room=${room}&lag=150`);
  await page.getByRole("button", { name: "Masuk room" }).click();
  await page.getByRole("button", { name: nama === "Ayam" ? "Cowok" : "Cewek" }).click();
  await page.getByLabel("Nama kamu").fill(nama);
  await page.getByRole("button", { name: "Masuk lobby" }).click();
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await berdiriDi(page, "balap");
  return page;
}
/** Dua orang masuk mesin, pilih peta, dan memasukkan koin. */
async function mulai(browser: Browser, peta: string, masalah: string[]) {
  const room = kode();
  const a = await masuk(browser, room, "Ayam", masalah);
  const b = await masuk(browser, room, "Bebek", masalah);
  for (const p of [a, b]) await p.getByRole("button", { name: /^Main/ }).click();
  await a.getByRole("button", { name: peta }).click();
  await expect(b.getByRole("button", { name: peta })).toHaveAttribute("aria-pressed", "true");
  for (const p of [a, b]) await p.getByRole("button", { name: "Masukin koin" }).click();
  for (const p of [a, b]) await otomatis(p);
  return { a, b };
}
async function otomatis(p: Page) {
  await p.waitForFunction(() => !!window.__balap?.bareng, null, { timeout: 25_000 });
  await p.evaluate(() => { window.__balap!.otomatis = true; });
}
const waktu = (p: Page, w: number) => p.waitForFunction((x) => window.__balap!.r.waktu > x, w, { timeout: 120_000 });
const keadaan = (p: Page) => p.evaluate(() => { const { r, bareng } = window.__balap!; const b = bareng!; return { waktu: r.waktu, host: b.host, tempuh: r.tempuh(b.aku), dia: r.tempuh(b.dia), lap: b.aku.lap.length, botLokal: b.bot.filter((x) => x.lokal).length, tunda: b.tunda }; });
const tabel = (p: Page) => p.locator(".hasilBalap tbody tr").evaluateAll((r) => r.map((x) => x.textContent));

test.describe("balapan berdua di dua browser, delay 150 ms @berat", () => {
  // HP dari tes sebelumnya ditutup. Kalau tidak, balapannya terus berjalan di belakang dan membebani tes berikutnya.
  test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });
  test.skip(({ browserName }) => browserName !== "chromium", "WebKit di Windows tidak punya GPU, terlalu lambat untuk balapan penuh");
  test.describe.configure({ mode: "serial" });

  test("Pulau Tempurung penuh: bot sama, item sinkron, hasil sama, lalu main lagi", async ({ browser }) => {
    test.setTimeout(330_000);
    const masalah: string[] = [];
    const { a, b } = await mulai(browser, "Pulau Tempurung", masalah);
    await expect(a.locator(".posisiBalap")).toContainText("/ 6");
    // Start bersamaan di jam server yang sama.
    await Promise.all([waktu(a, 0.5), waktu(b, 0.5)]);
    const awal = await Promise.all([keadaan(a), keadaan(b)]);
    expect([awal[0].botLokal, awal[1].botLokal].sort()).toEqual([0, 4]);

    // Rekam posisi bot terhadap waktu balapan di dua layar selama 20 detik, plus lama tiap frame.
    const rekam = (p: Page) => p.evaluate(() => new Promise<{ bot: Record<string, number[][]>; kena: string[]; fps: number; loncat: number }>((ok) => {
      const { r, bareng } = window.__balap!;
      const bot: Record<string, number[][]> = {};
      const kena: string[] = [];
      const asli = r.barang!.terima.bind(r.barang);
      r.barang!.terima = (e) => { if (e.j !== "habis") kena.push(e.j); asli(e); };
      const mulai = performance.now();
      let n = 0;
      let loncat = 0;
      const tadi = new Map<string, [number, number, number]>();
      const f = () => {
        n++;
        for (const p of bareng!.bot) {
          const k = p.kart as unknown as { x: number; z: number; vx: number; vz: number };
          (bot[p.id] ??= []).push([r.waktu - (p.lokal ? 0 : bareng!.tunda / 1000), k.x, k.z]);
          const t = tadi.get(p.id);
          if (t && !p.lokal) loncat = Math.max(loncat, Math.hypot(k.x - t[0], k.z - t[1]) - Math.hypot(k.vx, k.vz) * (r.waktu - t[2]) * 1.15);
          tadi.set(p.id, [k.x, k.z, r.waktu]);
        }
        if (performance.now() - mulai < 20_000) requestAnimationFrame(f);
        else { r.barang!.terima = asli; ok({ bot, kena, fps: n / 20, loncat }); }
      };
      f();
    }));
    await waktu(a, 15);
    const [ra, rb] = await Promise.all([rekam(a), rekam(b)]);
    await a.screenshot({ path: "test-results/berdua-ayam.png" });
    await b.screenshot({ path: "test-results/berdua-bebek.png" });
    const beda: number[] = [];
    for (const id of Object.keys(ra.bot)) for (const [w, x, z] of rb.bot[id]!) {
      const isi = ra.bot[id]!;
      const i = isi.findIndex((q) => q[0]! >= w!);
      if (i < 1) continue;
      const [p, q] = [isi[i - 1]!, isi[i]!];
      const t = (w! - p[0]!) / Math.max(1e-6, q[0]! - p[0]!);
      beda.push(Math.hypot(p[1]! + (q[1]! - p[1]!) * t - x!, p[2]! + (q[2]! - p[2]!) * t - z!));
    }
    beda.sort((x, y) => x - y);
    console.log(`fps ${ra.fps.toFixed(0)} dan ${rb.fps.toFixed(0)}, beda posisi bot: tengah ${beda[beda.length >> 1]!.toFixed(2)} m, 95% ${beda[Math.floor(beda.length * 0.95)]!.toFixed(2)} m, loncatan terbesar ${Math.max(ra.loncat, rb.loncat).toFixed(2)} m, kabar item ${ra.kena.length} dan ${rb.kena.length}`);
    expect(beda.length).toBeGreaterThan(500);
    expect(beda[Math.floor(beda.length * 0.95)]!).toBeLessThan(2);
    expect(ra.kena.length + rb.kena.length).toBeGreaterThan(4);

    for (const p of [a, b]) await expect(p.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 200_000 });
    const [ta, tb] = [await tabel(a), await tabel(b)];
    console.log(ta.join(" | "));
    expect(ta).toEqual(tb);
    expect(await a.locator(".hasilBalap h2").textContent()).toBe(await b.locator(".hasilBalap h2").textContent());
    await a.waitForTimeout(1500);
    await a.screenshot({ path: "test-results/berdua-hasil.png" });

    // Satu poin untuk salah satu, dan bisa main lagi.
    for (const p of [a, b]) await p.getByRole("button", { name: "Main lagi" }).click();
    for (const p of [a, b]) await expect(p.getByRole("button", { name: "Masukin koin" })).toBeEnabled();
    const skor = await a.evaluate(() => (window.__kd.lobby as unknown as { skorTeks: { text: string }[] }).skorTeks.map((t) => Number(t.text)));
    expect(skor[0]! + skor[1]!).toBe(1);
    for (const p of [a, b]) { await p.evaluate(() => { delete window.__balap; }); await p.getByRole("button", { name: "Masukin koin" }).click(); }
    for (const p of [a, b]) await otomatis(p);
    await waktu(a, 2);
    // Keluar di tengah jalan tidak menggantung pasangannya.
    await a.getByRole("button", { name: "Keluar dari permainan" }).click();
    await expect.poll(async () => (await keadaan(b)).botLokal).toBe(4);
    expect(masalah).toEqual([]);
  });

  test("Tempurung Mini: host refresh di tengah balapan, lalu koneksi pasangan putus 5 detik", async ({ browser }) => {
    test.setTimeout(240_000);
    const masalah: string[] = [];
    const { a, b } = await mulai(browser, "Tempurung Mini", masalah);
    await waktu(a, 12);
    const tadi = await keadaan(a);
    expect(tadi.host).toBe(0);
    // Refresh yang selesai dalam 1,5 detik tidak memindahkan host. Jadi halamannya ditinggal dulu, seperti di HP yang lambat.
    const alamat = a.url();
    await a.goto("about:blank");
    await a.waitForTimeout(2500);
    await a.goto(alamat);
    await otomatis(a);
    await a.waitForFunction(() => window.__balap!.bareng!.siap && !window.__balap!.bareng!.menyusul && window.__balap!.r.waktu > 13, null, { timeout: 20_000 });
    const kini = await keadaan(a);
    // Balik ke kart yang sama, sudah dibawa maju autopilot, dan bot sekarang dihitung pasangannya.
    expect(kini.tempuh).toBeGreaterThan(tadi.tempuh + 20);
    expect(kini.host).toBe(1);
    expect((await keadaan(b)).botLokal).toBe(4);
    await expect.poll(async () => { const [x, y] = await Promise.all([keadaan(a), keadaan(b)]); return Math.abs(x.tempuh - y.dia); }, { timeout: 8000 }).toBeLessThan(14);

    // Sekarang giliran Bebek, yang jadi host, kehilangan sinyal.
    const bebek = await keadaan(b);
    // Notifikasinya cuma sebentar dan bisa digantikan kabar lain, jadi semuanya dicatat.
    for (const p of [a, b]) await p.evaluate(() => { const el = document.querySelector(".notifBalap")!; const w = window as unknown as { kabar: string[] }; w.kabar = []; new MutationObserver(() => w.kabar.push(el.textContent!)).observe(el, { childList: true, subtree: true, characterData: true }); });
    const kabar = (p: Page) => p.evaluate(() => (window as unknown as { kabar: string[] }).kabar.join(" | "));
    await b.evaluate(() => window.__kd.net.putusSebentar(5000));
    await expect.poll(async () => (await keadaan(a)).botLokal, { timeout: 8000 }).toBe(4);
    await expect.poll(() => kabar(a), { timeout: 20_000 }).toMatch(/Bebek terputus.*Bebek balik lagi/);
    const punyaBebek = await kabar(b);
    expect(punyaBebek).toMatch(/Koneksi kamu putus.*Nyambung lagi/);
    expect(punyaBebek).not.toContain("Ayam terputus");
    expect((await keadaan(b)).tempuh).toBeGreaterThan(bebek.tempuh + 40);

    for (const p of [a, b]) await expect(p.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 120_000 });
    const [ta, tb] = [await tabel(a), await tabel(b)];
    expect(ta).toEqual(tb);
    expect(ta.filter((x) => x!.includes("Belum finish"))).toEqual([]);
    expect(masalah).toEqual([]);
  });
});
