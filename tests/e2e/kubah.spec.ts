import { type Browser, expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "./bantu";

const LAPTOP = [[1366, 625], [1440, 780], [1911, 907]] as const;
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

async function buka(browser: Browser, room: string, nama = "Delf", [width, height]: readonly [number, number] = [1366, 625], ekstra = ""): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  await p.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
  await p.goto(`/?room=${room}${ekstra}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  return p;
}
async function masuk(p: Page) {
  await berdiriDi(p, "kubah");
  await expect(p.getByRole("button", { name: /^Masuk/ })).toBeVisible();
  await p.keyboard.press("e");
  // Harus boolean: kalau yang dikembalikan objeknya, Playwright menahannya di memori dan tes kebocoran jadi salah.
  await p.waitForFunction(() => Boolean(window.__kubah?.panggung.r?.aku), null, { timeout: 25_000 });
}
const aksi = (p: Page, isi: object) => p.evaluate((isi) => window.__kd.net.kirim({ t: "game", tipe: "aksi", isi }), isi);
const kunci = (t: Tamu, isi: object) => t.kirim({ t: "game", tipe: "aksi", isi });

test.describe("Kubah Laut di laptop", () => {
  test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Dicek di Chromium laptop");

  test("masuk tanpa mengetik apa pun, foto tampil, dan alamatnya 404 untuk orang luar", async ({ browser, request }) => {
    test.setTimeout(60_000);
    const room = kodeAcak();
    const a = await buka(browser, room);
    // Sebelum masuk, dan dari jendela lain: tidak ada apa-apa di sana.
    for (const u of ["/rahasia/", "/rahasia/foto", "/rahasia/info", "/rahasia/kami.webp", "/privat/GAMBARR.jpg", "/privat/kami.json", "/GAMBARR.jpg", "/%72ahasia/foto"]) {
      expect((await a.request.get(u, { maxRedirects: 3 })).status(), u).toBe(404);
      expect((await request.get(u, { maxRedirects: 3 })).status(), u).toBe(404);
    }
    expect((await request.post(`/api/kubah/masuk?room=${room}`, { headers: { Origin: "http://localhost:4173", "X-Kd-Tiket": "0".repeat(48) } })).status()).toBe(403);
    await masuk(a);
    await expect(a.locator(".kubah input")).toHaveCount(0);
    const f = await a.request.get("/rahasia/foto");
    const kue = (await a.context().cookies()).find((c) => c.name === "kubah")!;
    expect(kue).toMatchObject({ httpOnly: true, sameSite: "Strict", path: "/rahasia" });
    expect(kue.expires - Date.now() / 1000).toBeLessThanOrEqual(12 * 3600 + 5);
    if ((await (await a.request.get("/rahasia/info")).json()).foto) {
      expect(f.status()).toBe(200);
      expect(f.headers()["cache-control"]).toBe("private, no-store");
      expect(f.headers()["content-type"]).toBe("image/webp");
      // Tanpa metadata sama sekali.
      expect(Buffer.from(await f.body()).toString("latin1")).not.toMatch(/EXIF|XMP |Exif/);
      const kotak = await a.evaluate(() => window.__kubah!.panggung.kotakBenda().find((b) => b.id === "kami")!);
      await a.mouse.click(kotak.x + kotak.w / 2, kotak.y + kotak.h / 2);
      await expect(a.getByAltText("Foto kami")).toBeVisible();
      // Tampil utuh: rasionya sama dengan aslinya.
      expect(await a.getByAltText("Foto kami").evaluate((e) => { const i = e as HTMLImageElement; const g = getComputedStyle(i); return Math.abs((i.clientWidth) / (i.clientHeight) - i.naturalWidth / i.naturalHeight) < 0.02 && g.filter === "none"; })).toBe(true);
    }
    // Tanda masuknya milik room ini saja. Tanda palsu tetap 404.
    expect((await request.get("/rahasia/foto", { headers: { Cookie: `kubah=${room}.${"0".repeat(48)}` } })).status()).toBe(404);
    expect((await request.get("/rahasia/foto", { headers: { Cookie: `kubah=${kodeAcak()}.${kue.value.split(".")[1]}` } })).status()).toBe(404);
  });

  test("seluruh ruangan kelihatan, tombol tidak menutupi benda, dan memudar sendiri", async ({ browser }) => {
    test.setTimeout(80_000);
    for (const u of LAPTOP) {
      const p = await buka(browser, kodeAcak(), "Delf", u);
      await masuk(p);
      await p.waitForFunction(() => window.__kubah!.panggung.kotakBenda().some((b) => b.id === "kami"));
      const masalah = await p.evaluate(() => {
        const benda = window.__kubah!.panggung.kotakBenda();
        const s = benda.filter((b) => b.x < -1 || b.y < -1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1).map((b) => `${b.id} terpotong`);
        for (const e of document.querySelectorAll<HTMLElement>(".hud button, .barMeja button, .suaraPojok button")) { if (!e.checkVisibility()) continue; const r = e.getBoundingClientRect(); for (const b of benda) if (r.left < b.x + b.w && b.x < r.right && r.top < b.y + b.h && b.y < r.bottom) s.push(`${e.getAttribute("aria-label") ?? e.textContent} menutupi ${b.id}`); }
        return s;
      });
      expect(masalah, String(u)).toEqual([]);
      await p.context().close();
    }
    const p = await buka(browser, kodeAcak());
    await masuk(p);
    await p.waitForTimeout(5_600);
    await expect(p.locator(".ruang")).toHaveClass(/tenangKubah/);
    await p.mouse.move(300, 300);
    await expect(p.locator(".ruang")).not.toHaveClass(/tenangKubah/);
  });

  test("pintu keluar: didekati lalu E, atau diklik dari jauh dan saat duduk, selalu balik ke lobby", async ({ browser }) => {
    test.setTimeout(80_000);
    const p = await buka(browser, kodeAcak());
    const keluar = async () => { await expect.poll(() => p.evaluate(() => Boolean(window.__kubah)), { timeout: 8_000 }).toBe(false); await expect(p.locator(".ruang")).not.toHaveClass(/diKubah/); await expect(p.locator(".kodeLobby")).toBeVisible(); };
    const klikPintu = async () => { const b = await p.evaluate(() => window.__kubah!.panggung.kotakBenda().find((x) => x.id === "palka")!); await p.mouse.click(b.x + b.w / 2, b.y + b.h * 0.6); };
    // Berjalan ke pintunya.
    await masuk(p);
    await p.waitForFunction(() => window.__kubah!.panggung.kotakBenda().length > 0);
    await p.evaluate(() => { const q = window.__kubah!.panggung; q.lewati(); q.r.aku!.pindah(1432, 350, "atas", false); });
    await expect(p.getByRole("button", { name: /^Keluar/ }).last()).toBeVisible();
    await p.keyboard.press("e", { delay: 60 });
    await keluar();
    // Diklik dari jauh.
    await masuk(p);
    await p.waitForTimeout(600);
    await p.evaluate(() => window.__kubah!.panggung.lewati());
    await klikPintu();
    await keluar();
    // Diklik sambil duduk di bangku.
    await masuk(p);
    await p.waitForTimeout(600);
    await p.evaluate(() => { const q = window.__kubah!.panggung; q.lewati(); q.r.aku!.pindah(1250, 480, "atas", false); });
    await p.waitForTimeout(200);
    await p.keyboard.press("e", { delay: 60 });
    await p.waitForFunction(() => window.__kubah!.panggung.menyender);
    await p.waitForTimeout(1_800);
    await klikPintu();
    await keluar();
  });

  test("makan malam, refresh balik ke kursi, dan orang ketiga boleh masuk tapi mejanya tetap untuk berdua", async ({ browser }) => {
    test.setTimeout(80_000);
    const room = kodeAcak();
    const a = await buka(browser, room);
    const b = await Tamu.baru(room, "Kirana");
    const c = await buka(browser, room, "Oyen");
    await masuk(a);
    b.kirim({ t: "mesin", id: "kubah" });
    await a.waitForFunction(() => window.__kubah!.panggung.r.lain.size === 1);
    await a.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(700, 545, "atas", false));
    await expect(a.getByRole("button", { name: /^Duduk/ })).toBeVisible();
    await a.keyboard.press("e");
    await expect(a.getByRole("dialog", { name: "Menu makan malam" })).toBeVisible();
    kunci(b, { j: "duduk", di: "meja1" });
    kunci(b, { j: "pesan", makan: 2, minum: 0 });
    await expect(a.locator(".kakiMenu span")).toHaveText("Kirana pesan Bakso dan Es teh manis");
    await a.getByRole("button", { name: "Bakso" }).click();
    await a.getByRole("button", { name: /^Es teh manis/ }).click();
    await a.getByRole("button", { name: "Pesan", exact: true }).click();
    await a.getByRole("button", { name: "Makan", exact: true }).click({ timeout: 8_000 });
    await a.getByRole("button", { name: "Suapin" }).click();
    const meja = () => (b.dapat("game").filter((m) => m.tipe === "keadaan").at(-1)!.isi as { meja: { suapin: number | null; pesan: { sisa: number }[] } }).meja;
    // Sendoknya harus sudah disodorkan sebelum dia mangap.
    await expect.poll(() => meja().suapin).toBe(0);
    kunci(b, { j: "mangap" });
    await expect.poll(() => meja().pesan[0]!.sisa).toBe(4);
    await a.reload();
    await a.waitForFunction(() => window.__kubah?.panggung.r?.aku?.duduk === true, null, { timeout: 25_000 });
    await expect(a.getByRole("button", { name: "Cheers" })).toBeVisible();
    // Orang ketiga masuk tanpa ditahan. Mejanya penuh, jadi tidak ada tombolnya, dan kameranya tidak ikut mendekat.
    await masuk(c);
    const zoom = () => c.evaluate(() => window.__kubah!.panggung.cameras.main.zoom);
    await c.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(520, 640, "atas", false));
    await c.waitForTimeout(800);
    const biasa = await zoom();
    await c.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(700, 545, "atas", false));
    await expect(c.getByRole("button", { name: /^Duduk/ })).toHaveCount(0);
    await c.keyboard.press("e");
    await c.waitForTimeout(700);
    expect(await zoom()).toBeCloseTo(biasa, 2);
    expect(await c.evaluate(() => window.__kubah!.panggung.r.aku!.duduk)).toBe(false);
    await expect(c.locator(".barMeja")).toBeHidden();
    // Yang duduk pergi: kursinya bisa dipakai orang ketiga.
    b.kirim({ t: "mesin", id: null });
    await expect(c.getByRole("button", { name: /^Duduk/ })).toBeVisible();
    b.pergi();
  });

  test("botol, harapan, dan nama yang berisi HTML hanya tampil sebagai huruf", async ({ browser }) => {
    test.setTimeout(60_000);
    const room = kodeAcak();
    const a = await buka(browser, room);
    let bahaya = false;
    a.on("dialog", () => { bahaya = true; });
    const b = await Tamu.baru(room, "<img src=x>");
    await masuk(a);
    b.kirim({ t: "mesin", id: "kubah" });
    await a.waitForFunction(() => window.__kubah!.panggung.r.lain.size === 1);
    const html = "<img src=x onerror=alert(1)>\n<b>tebal</b>";
    kunci(b, { j: "botol", teks: html });
    kunci(b, { j: "harapan", teks: "<script>alert(2)</script>" });
    await a.waitForTimeout(3_400);
    // Botolnya ada di dekat kita: klik untuk membukanya.
    const titik = await a.evaluate(() => { for (let y = 0; y < innerHeight; y += 8) for (let x = 0; x < innerWidth; x += 8) if (window.__kubah!.panggung.di(x, y)?.j === "botol") return { x, y }; return null; });
    await a.mouse.click(titik!.x + 4, titik!.y + 4);
    await expect(a.locator(".isiSurat")).toHaveText(html);
    await expect(a.getByRole("heading", { name: "Dari <img src=x>" })).toBeVisible();
    expect(await a.locator(".kertasKubah img, .kertasKubah b, .kubah script").count()).toBe(0);
    expect(bahaya).toBe(false);
    b.pergi();
  });

  test("dansa dengan delay 200 ms: langkah yang tepat tetap menyambung sampai berputar", async ({ browser }) => {
    test.setTimeout(80_000);
    const room = kodeAcak();
    const [a, b] = [await buka(browser, room, "Delf", [900, 420], "&lag=200"), await buka(browser, room, "Kirana", [900, 420], "&lag=200")];
    await a.mouse.click(5, 300); await b.mouse.click(5, 300);
    await masuk(a); await masuk(b);
    await a.waitForFunction(() => window.__kubah!.panggung.r.lain.size === 1);
    await aksi(a, { j: "ajakDansa", santai: false });
    await b.getByRole("button", { name: "Ayo!" }).click();
    // Pemain tiruan menekan panah yang benar dengan selip sampai 120 ms, seperti tangan manusia.
    for (const p of [a, b]) await p.evaluate(() => {
      const k = window.__kubah as unknown as { dansa: { nol: number; jeda: number; arah: number[] } | null; jamDansa(): number; tekanPanah(a: number): void };
      let n = 0;
      const jam = setInterval(() => { const d = k.dansa; if (!d || n > 8) { if (n > 8) clearInterval(jam); return; } const t = k.jamDansa() - d.nol - n * d.jeda; if (t > -0.1 + (n % 3) * 0.08) { k.tekanPanah(d.arah[n]!); n++; } }, 8);
    });
    await expect.poll(() => a.evaluate(() => (window.__kubah as unknown as { k: { dansa: { sambung: number } | null } }).k.dansa?.sambung ?? 0), { timeout: 25_000 }).toBeGreaterThanOrEqual(6);
  });

  test("masuk dan keluar 20 kali tanpa memori yang terus bertambah @berat", async ({ browser }) => {
    test.setTimeout(170_000);
    const p = await buka(browser, kodeAcak(), "Delf", [900, 420]);
    const cdp = await p.context().newCDPSession(p);
    const ukur = async () => { await p.waitForTimeout(1_500); for (let i = 0; i < 3; i++) await cdp.send("HeapProfiler.collectGarbage"); const m = (await cdp.send("Performance.getMetrics")).metrics; const n = (x: string) => m.find((y) => y.name === x)!.value; return { heap: n("JSHeapUsedSize") / 1e6, simpul: n("Nodes"), pendengar: n("JSEventListeners"), tekstur: await p.evaluate(() => Object.keys((window.__kd.lobby as unknown as { textures: { list: object } }).textures.list).length) }; };
    await cdp.send("Performance.enable");
    const putaran = async () => {
      await masuk(p);
      await p.waitForFunction(() => window.__kubah!.panggung.kotakBenda().some((b) => b.id === "kami"));
      await p.evaluate(() => window.__kubah!.pergi());
      await p.waitForFunction(() => !document.querySelector(".kubah") && !document.querySelector(".gelapKubah"));
    };
    for (let i = 0; i < 3; i++) await putaran();
    const awal = await ukur();
    for (let i = 0; i < 17; i++) await putaran();
    const akhir = await ukur();
    console.log("Kubah 20x", JSON.stringify({ awal, akhir }));
    expect(akhir.tekstur).toBe(awal.tekstur);
    expect(akhir.heap - awal.heap).toBeLessThan(12);
    expect(akhir.pendengar - awal.pendengar).toBeLessThan(30);
    expect(akhir.simpul - awal.simpul).toBeLessThan(400);
  });
});
