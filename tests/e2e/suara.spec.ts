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
  await page.waitForFunction(() => !!window.__balap);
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

test.describe("di dalam balapan", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "WebKit di Windows tidak punya GPU");
  test.use({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });

  test("notifikasi tidak menutupi tombol, minimap, atau posisi di HP 360 px", async ({ page }) => {
    test.setTimeout(60_000);
    await kePasangMesin(page);
    await page.getByRole("button", { name: /^Main/ }).click();
    await page.getByRole("button", { name: "Main sendiri" }).click();
    await page.waitForFunction(() => window.__balap && window.__balap.r.waktu > 1.5, null, { timeout: 25_000 });
    const tabrakan = await page.evaluate(async () => {
      const b = window.__balap!;
      b.beku = true;
      (document.querySelector(".tombolItem") as HTMLElement).hidden = false;
      const hasil: string[] = [];
      const kombinasi: [string, string][][] = [
        [["kena", "Aduh! Kena Awan Hujan dari Kambing Joni"], ["mengenai", "Kena! Kambing Joni keok sama Awan Hujan"]],
        [["tangkis", "Ditangkis! Klepon dari Kambing Joni mental"], ["mantap", "Mantap x12!"]],
        [["mengenai", "Kena! Kambing Joni ketarik Layangan"], ["info", "Kambing Joni nyalip kamu!"]],
        [["kena", "Aduh! Ditarik Layangan dari Kambing Joni"], ["info", "Permisi, ayam lewat!"]],
      ];
      for (const [i, k] of kombinasi.entries()) for (const dikejar of [false, true]) {
        for (const [j, t] of k) b.notif.kabari(j, t);
        b.notif.dikejar(dikejar ? "klepon" : null, i % 3 - 1);
        await new Promise((ok) => setTimeout(ok, 650));
        const kotak = (s: string) => [...document.querySelectorAll(s)].filter((e) => (e as HTMLElement).offsetParent !== null || e instanceof SVGElement).map((e) => [e.classList.value || e.getAttribute("aria-label"), e.getBoundingClientRect()] as const);
        const baru = kotak(".notif, .notifAwas");
        if (baru.length > 2) hasil.push(`${baru.length} notifikasi sekaligus`);
        for (const [n, x] of baru) {
          if (x.left < 0 || x.right > innerWidth || x.top < 0 || x.bottom > innerHeight) hasil.push(`${n} keluar layar`);
          for (const [m, y] of [...kotak(".minimap, .tombolItem, .tombolDrift, .tombolRem, .slotItem, .posisiBalap, .lapBalap, .layarGame > .ikon, .suaraPojok button"), ...baru.filter((q) => q[1] !== x)])
            if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) hasil.push(`${n} (${i}) menimpa ${m}: ${[x.left, x.top, x.right, x.bottom].map(Math.round)} vs ${[y.left, y.top, y.right, y.bottom].map(Math.round)}`);
        }
        b.notif.dikejar(null);
        await new Promise((ok) => setTimeout(ok, 1100));
      }
      return hasil;
    });
    expect(tabrakan).toEqual([]);
  });
});

test("satu balapan penuh: urutan suara benar, mesin hidup, dan semuanya berhenti setelah keluar", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "WebKit di Windows tidak punya GPU");
  test.setTimeout(100_000);
  await page.setViewportSize({ width: 760, height: 400 });
  const masalah: string[] = [];
  page.on("pageerror", (e) => masalah.push(e.message));
  await kePasangMesin(page);
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.getByRole("button", { name: "Santai" }).click();
  await page.evaluate(() => {
    const w = window as unknown as { __catat: { n: string; main: boolean; w: number }[] };
    w.__catat = [];
    window.__audio.onEmit = (n, main) => w.__catat.push({ n, main, w: window.__balap?.r.waktu ?? -99 });
  });
  await page.getByRole("button", { name: "Main sendiri" }).click();
  await page.waitForFunction(() => !!window.__balap);
  await page.evaluate(() => { window.__balap!.otomatis = true; });
  await page.waitForFunction(() => window.__balap!.r.waktu > 3, null, { timeout: 25_000 });
  const jalan = await page.evaluate(() => ({ ...window.__audio.hitung(), musik: window.__audio.musikKini, m: window.__balap!.bunyi.keadaan() }));
  expect(jalan.loop).toBeGreaterThanOrEqual(4);
  expect(jalan.musik).toBe("musik.balap");
  expect(jalan.m.rpm).toBeGreaterThan(0.4);
  await page.evaluate(() => { window.__balap!.cepat = 8; });
  await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 45_000 });
  await page.waitForTimeout(300);
  const c = await page.evaluate(() => (window as unknown as { __catat: { n: string; main: boolean; w: number }[] }).__catat);
  const saat = (n: string) => c.filter((x) => x.n === n);
  expect(saat("mulai.hitung").map((x) => Math.round(x.w))).toEqual([-3, -2, -1]);
  expect(saat("mulai.go")).toHaveLength(1);
  expect(saat("mulai.go")[0]!.w).toBeLessThan(0.2);
  expect(saat("mesin.nyala").length).toBeGreaterThanOrEqual(1);
  expect(saat("gacha.kocok").length).toBeGreaterThan(2);
  expect(c.filter((x) => /^mendarat\.(pasir|kayu|tanah|batu|air)$/.test(x.n)).length).toBeGreaterThan(3);
  expect(saat("finish.jepret")).toHaveLength(1);
  expect(c.filter((x) => /^finish\.(juara|podium|santai)$/.test(x.n))).toHaveLength(1);
  expect(saat("hasil.tik")).toHaveLength(6);
  // Suara penting hanya boleh hilang kalau digabung dengan yang sama dalam 80 ms.
  expect(c.filter((x) => /^(mulai\.(hitung|go)|finish\.)/.test(x.n) && !x.main && x.n !== "finish.kembangApi")).toEqual([]);
  await page.getByRole("button", { name: "Balik ke lobby" }).click();
  await page.waitForTimeout(1500);
  const sisa = await page.evaluate(() => ({ ...window.__audio.hitung(), balap: window.__audio.sisaBank("balap"), musik: window.__audio.musikKini }));
  expect(sisa).toMatchObject({ balap: 0, musik: "musik.lobby", tetap: 1 });
  expect(masalah).toEqual([]);
});
