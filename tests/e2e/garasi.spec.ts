import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

const LOOK = [0.1, 0.35, 0.6, 0.85].map((x) => lookAcak(x < 0.5 ? "cowok" : "cewek", () => x));
const WARNA = ["#E4572E", "#5FB597", "#F2B134", "#4F7CAC", "#E98BB1", "#8E6BBF"];

async function buka(page: Page) {
  await lewatiCara(page);
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Montir", look: LOOK[0] }));
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.waitForFunction(() => window.__garasi?.tiga, null, { timeout: 40_000 });
  await page.evaluate(() => { window.__garasi!.tiga.beku = true; });
}
/** Menunggu putarannya selesai dan kartnya benar-benar diam. */
async function diam(page: Page) {
  await page.waitForFunction(() => window.__garasi!.tiga.diam);
  await page.waitForTimeout(1_200);
}
/** Bagian kotak kart ke-i (0 kiri, 1 kanan) yang warnanya berbeda, dibanding luas gambar kart yang seharusnya. */
const beda = (page: Page, a: string, b: string, i: number) => page.evaluate(async ([a, b, i]) => {
  const baca = async (u: string) => {
    const g = new Image();
    g.src = u;
    await g.decode();
    const kanvas = document.createElement("canvas");
    [kanvas.width, kanvas.height] = [g.width, g.height];
    const k = kanvas.getContext("2d")!;
    k.drawImage(g, 0, 0);
    return k.getImageData(Number(i) * Math.floor(g.width / 2), 0, Math.floor(g.width / 2), g.height).data;
  };
  const [x, y] = [await baca(String(a)), await baca(String(b))];
  let [salah, isi] = [0, 0];
  for (let n = 0; n < x.length; n += 4) {
    if (x[n + 3]! > 20) isi++;
    if ([0, 1, 2, 3].some((k) => Math.abs(x[n + k]! - y[n + k]!) > 24)) salah++;
  }
  return { bagian: salah / isi, isi };
}, [a, b, i] as const);

test("ganti kart, warna, dan baju berkali-kali: kartnya tetap satu dan utuh", async ({ page, browserName }) => {
  test.setTimeout(browserName === "webkit" ? 180_000 : 90_000);
  await buka(page);
  for (const i of [0, 1] as const) {
    const atur = (look: number, warna: number, bentuk: number) => page.evaluate(([i, look, warna, bentuk]) => window.__garasi!.tiga.atur(i as 0 | 1, { look: look as never, warna: warna as string, bentuk: bentuk as number }), [i, LOOK[look]!, WARNA[warna]!, bentuk] as const);
    // Gambar acuannya: kart yang sama, dipotret saat baru dipasang.
    await atur(1, 2, 1);
    await diam(page);
    const acuan = await page.evaluate(() => window.__garasi!.tiga.potret());
    // Dua puluh kali ganti dengan cepat, sering kali sebelum putaran sebelumnya selesai.
    for (let n = 0; n < 20; n++) { await atur(n % 4, n % 6, n % 3); await page.waitForTimeout(n % 4 === 3 ? 900 : 90); }
    await atur(3, 5, 2);
    await diam(page);
    await atur(1, 2, 1);
    await diam(page);
    const akhir = await page.evaluate(() => window.__garasi!.tiga.potret());
    const b = await beda(page, acuan, akhir, i);
    expect(b.isi, "kartnya tergambar").toBeGreaterThan(2_000);
    expect(b.bagian, `kart ${i ? "pasangan" : "kita"} setelah 20 kali ganti`).toBeLessThan(0.004);
  }
});

test("kart yang baru diputar sama persis dengan kart yang sama saat garasi baru dibuka", async ({ page, browserName }) => {
  test.setTimeout(browserName === "webkit" ? 180_000 : 90_000);
  await buka(page);
  const kart = (n: string) => page.getByRole("button", { name: n, exact: true });
  await kart("Bemo").click();
  await page.getByRole("button", { name: "Warna kart 2", exact: true }).click();
  await diam(page);
  // Keluar lalu masuk lagi: garasinya dibuat baru, dengan pilihan yang sama.
  await page.reload();
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  await page.waitForTimeout(500);
  if (!(await page.locator(".papanGarasi").isVisible())) { await berdiriDi(page, "balap"); await page.getByRole("button", { name: /^Main/ }).click(); }
  await page.waitForFunction(() => window.__garasi?.tiga, null, { timeout: 40_000 });
  await page.evaluate(() => { window.__garasi!.tiga.beku = true; });
  await expect(kart("Bemo")).toHaveAttribute("aria-pressed", "true");
  await diam(page);
  const baru = await page.evaluate(() => window.__garasi!.tiga.potret());
  for (const n of ["Buggy", "Bak Mandi", "Bemo"]) { await kart(n).click(); await page.waitForTimeout(400); }
  for (const w of [1, 3, 4, 5, 6, 2]) { await page.getByRole("button", { name: `Warna kart ${w}`, exact: true }).click(); await page.waitForTimeout(150); }
  await diam(page);
  const b = await beda(page, baru, await page.evaluate(() => window.__garasi!.tiga.potret()), 0);
  expect(b.bagian).toBeLessThan(0.004);
});

test("susunan berganti dari berdua ke ramai dan balik lagi: tidak ada sisa gambar, dan kart yang diam tidak digambar ulang", async ({ page, browserName }) => {
  test.setTimeout(browserName === "webkit" ? 180_000 : 90_000);
  await buka(page);
  const atur = (i: number, x: number | null) => page.evaluate(([i, o]) => window.__garasi!.tiga.atur(i as number, o as never), [i, x === null ? null : { look: LOOK[x % 4], warna: WARNA[x]!, bentuk: x % 3 }] as const);
  const isi = async (ramai: boolean) => { await page.evaluate((v) => window.__garasi!.tiga.tata(v), ramai); for (let i = 0; i < (ramai ? 6 : 2); i++) await atur(i, i === 4 ? null : i); await diam(page); return page.evaluate(() => window.__garasi!.tiga.potret()); };
  const [dua, ramai] = [await isi(false), await isi(true)];
  const [dua2, ramai2] = [await isi(false), await isi(true)];
  for (const i of [0, 1]) { expect((await beda(page, dua, dua2, i)).bagian).toBeLessThan(0.004); expect((await beda(page, ramai, ramai2, i)).bagian).toBeLessThan(0.004); }
  // Di luar petaknya benar-benar kosong: pojok kiri bawah milik podium lama.
  const sisa = await page.evaluate(async (u) => { const g = new Image(); g.src = u; await g.decode(); const k = document.createElement("canvas"); [k.width, k.height] = [g.width, g.height]; const c = k.getContext("2d")!; c.drawImage(g, 0, 0); return c.getImageData(0, Math.ceil(g.height * 0.42), Math.floor(g.width * 0.19), Math.floor(g.height * 0.57)).data.filter((v, n) => n % 4 === 3 && v > 0).length; }, ramai2);
  expect(sisa).toBe(0);
});
