import { type Browser, expect, type Page, test } from "@playwright/test";
import { UCAPAN } from "../../shared/kubah/denah";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak } from "./bantu";

/** Screenshot di sini memuat foto pribadi, jadi tesnya tidak pernah menyimpannya. */
test.use({ screenshot: "off", trace: "off", video: "off" });
test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Dicek di Chromium laptop");
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

async function buka(browser: Browser, room: string, nama: string, jenis: "cowok" | "cewek", hp = false): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: hp ? { width: 390, height: 760 } : { width: 1366, height: 625 }, hasTouch: hp, isMobile: hp, deviceScaleFactor: 1 })).newPage();
  await p.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: nama, look: lookAcak(jenis, () => 0.3) }));
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => Boolean(window.__kd?.lobby?.aku));
  await berdiriDi(p, "kubah");
  await p.getByRole("button", { name: /^Masuk/ }).click();
  await p.waitForFunction(() => Boolean(window.__kubah?.panggung.r?.aku), null, { timeout: 25_000 });
  await p.waitForFunction(() => window.__kubah!.panggung.kotakBenda().some((b) => b.id === "kami") && !window.__kubah!.panggung.r.beku);
  return p;
}
const taruh = (p: Page, x: number, y: number) => p.evaluate(([x, y]) => { const { r } = window.__kubah!.panggung; r.aku!.pindah(x!, y!, "atas", false); r.kirimPosisi(); }, [x, y]);
/** Semua yang tidak boleh menyentuh foto, dalam piksel layar. */
const susunan = (p: Page) => p.evaluate(() => {
  const g = window.__kubah!.panggung;
  const f = g.kotakBenda().find((b) => b.id === "kami")!;
  const kena = (a: { x: number; y: number; w: number; h: number }) => a.x < f.x + f.w - 2 && a.x + a.w > f.x + 2 && a.y < f.y + f.h - 2 && a.y + a.h > f.y + 2;
  const balon = [...document.querySelectorAll<HTMLElement>(".ucapKubah")].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).map((b) => ({ x: b.left, y: b.top, w: b.width, h: b.height }));
  const orang = g.kotakOrang();
  return { balon: balon.length, balonKena: balon.some(kena), badanKena: orang.filter((o) => o.mengucap && kena(o.badan)).length, label: orang.filter((o) => o.mengucap && kena(o.label)).map((o) => o.pudar), pudar: orang.filter((o) => o.mengucap).map((o) => o.pudar), keluar: balon.some((b) => b.x < 0 || b.y < 0 || b.x + b.w > innerWidth || b.y + b.h > innerHeight) };
});

test("doa di depan foto muncul di dua layar, kalimatnya persis, dan fotonya tidak tertutup apa pun", async ({ browser }) => {
  test.setTimeout(90_000);
  const room = kodeAcak();
  const a = await buka(browser, room, "Ayam", "cowok");
  const b = await buka(browser, room, "Bebek", "cewek");
  // Yang masuk belakangan langsung melihat yang sudah ada di dalam.
  for (const p of [a, b]) expect(await p.evaluate(() => window.__kubah!.panggung.kotakOrang().length)).toBe(2);
  await taruh(a, 700, 356);
  await expect(a.getByRole("button", { name: /^Lihat/ })).toBeVisible();
  await a.keyboard.press("e");
  for (const p of [a, b]) await expect(p.locator(".ucapKubah")).toHaveCount(1);
  // Hurufnya muncul satu per satu, jadi di tengah jalan belum lengkap.
  await a.waitForTimeout(900);
  const separuh = await a.locator(".ucapKubah span").textContent();
  expect(separuh!.length).toBeGreaterThan(3);
  expect(separuh!.length).toBeLessThan(UCAPAN.length);
  expect(UCAPAN.startsWith(separuh!)).toBe(true);
  // Tekan lagi: langsung lengkap di dua layar.
  await a.keyboard.press("e");
  for (const p of [a, b]) await expect(p.locator(".ucapKubah span")).toHaveText(UCAPAN, { timeout: 2_000 });
  expect(UCAPAN).toBe("Sungguh romantis mereka. Kudoakan mereka akan terus bersama selamanya.");
  await a.waitForTimeout(300);
  for (const p of [a, b]) {
    const s = await susunan(p);
    expect(s).toMatchObject({ balon: 1, balonKena: false, badanKena: 0, keluar: false });
    for (const n of s.pudar) expect(n).toBeCloseTo(0.2, 2);
  }
  // Klik fotonya tetap memperbesar, atau memberi tahu kalau fotonya belum ada.
  // Tekan sekali lagi: balonnya tertutup di dua layar.
  await a.keyboard.press("e");
  for (const p of [a, b]) await expect(p.locator(".ucapKubah")).toHaveCount(0);
  // Berdua dalam dua detik: masing-masing di sisinya sendiri, dan tetap tidak menutupi foto.
  await taruh(b, 800, 356);
  await expect(b.getByRole("button", { name: /^Lihat/ })).toBeVisible();
  await a.waitForTimeout(400);
  await Promise.all([a.keyboard.press("e"), b.keyboard.press("e")]);
  await a.waitForTimeout(1_600);
  for (const p of [a, b]) expect(await susunan(p)).toMatchObject({ balon: 2, balonKena: false, badanKena: 0, keluar: false });
  // Dibiarkan: tertutup sendiri 4 detik setelah lengkap.
  for (const p of [a, b]) await expect(p.locator(".ucapKubah")).toHaveCount(0, { timeout: 9_000 });
});

test("di HP tombolnya bertuliskan Lihat, dan balonnya turun ke bawah foto", async ({ browser }) => {
  test.setTimeout(60_000);
  const p = await buka(browser, kodeAcak(), "Cici", "cewek", true);
  await taruh(p, 760, 356);
  await p.getByRole("button", { name: /^Lihat/ }).tap();
  await expect(p.locator(".ucapKubah span")).toHaveText(UCAPAN, { timeout: 8_000 });
  await p.waitForTimeout(500);
  expect(await susunan(p)).toMatchObject({ balon: 1, balonKena: false, badanKena: 0, keluar: false });
});
