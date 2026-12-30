import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Satu balapan penuh, dicek di Chromium laptop");
test.use({ viewport: { width: 900, height: 480 }, deviceScaleFactor: 1 });

async function garasi(page: Page, opsi = 1) {
  await lewatiCara(page);
  await page.addInitScript(([v, o]) => { try { if (localStorage.getItem("kd.profil")) return; localStorage.setItem("kd.profil", v!); localStorage.setItem("kd.mesin2.balap", o!); } catch { /* about:blank */ } }, [JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }), JSON.stringify({ opsi, bawaan: 2 })]);
  await page.goto(`/?room=${kodeAcak()}`);
  await bukaGarasi(page);
}
async function bukaGarasi(page: Page) {
  await page.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
  if (await page.locator(".papanGarasi").isVisible()) return;
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await expect(page.locator(".papanGarasi")).toBeVisible();
}
async function balapan(page: Page) {
  await page.evaluate(() => { delete window.__balap; });
  await page.locator(".tombolKoin, .tombolHasil .utama").first().click();
  await page.waitForFunction(() => Boolean(window.__balap));
  await page.evaluate(() => { window.__balap!.otomatis = true; });
}
const kencangkan = async (page: Page) => { await page.waitForFunction(() => window.__balap!.r.waktu > 0.5); await page.evaluate(() => { window.__balap!.cepat = 8; }); };
const ghost = (page: Page, kunci = "kd.ghost.1") => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null") as { nama: string; id: string; ms: number; tgl: number } | null, kunci);

test("Ghost: muncul setelah balapan pertama, bisa dimatikan, dan selalu diganti yang terbaru", async ({ page }) => {
  test.setTimeout(150_000);
  await garasi(page);
  const grup = page.getByRole("group", { name: "Ghost" });
  await expect(page.locator(".namaGhost")).toHaveText("Main sekali dulu, nanti Ghost-nya muncul");
  await expect(grup.getByRole("button", { name: "Nyala" })).toBeDisabled();
  await balapan(page);
  expect(await page.evaluate(() => window.__balap!.hantu === null)).toBe(true);
  await kencangkan(page);
  await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 45_000 });
  const satu = (await ghost(page))!;
  // Pembalap tercepat di tabel, dengan nama yang sama persis.
  await expect(page.locator(".hasilBalap tbody tr").first().locator("td").nth(1)).toHaveText(satu.nama);
  await expect(page.locator(".ghostHasil")).toHaveCount(0);

  await page.getByRole("button", { name: "Main lagi" }).click();
  await page.waitForFunction(() => Boolean(window.__balap?.hantu));
  const h = await page.evaluate(() => { const { hantu, r } = window.__balap!; return { nama: hantu!.nama, ikut: r.peserta.some((p) => p.id.includes("host")), jumlah: r.peserta.length }; });
  expect(h).toEqual({ nama: `Ghost_${satu.nama}`, ikut: false, jumlah: 6 });
  // Berangkat tepat saat GO, dan posisinya mengikuti waktu balapan.
  await page.evaluate(() => { window.__balap!.otomatis = true; });
  await page.waitForFunction(() => window.__balap!.r.waktu > 3);
  const jauh = await page.evaluate(() => { const { hantu, r } = window.__balap!; const s = hantu!.pemutar.pada(r.waktu * 1000); return Math.hypot(s.x - hantu!.kini.x, s.z - hantu!.kini.z); });
  expect(jauh).toBeLessThan(2.5);
  await expect(page.locator(".minimap circle[stroke='#4FE08A']")).toHaveAttribute("visibility", "visible");
  await kencangkan(page);
  await expect(page.locator(".bedaGhost")).toContainText(`Ghost_${satu.nama}`, { timeout: 20_000 });
  await expect(page.locator(".hasilBalap tbody tr")).toHaveCount(6, { timeout: 45_000 });
  await expect(page.locator(".ghostHasil")).toHaveText(new RegExp(`^(Kamu ngalahin Ghost_${satu.nama}, lebih cepat [\\d,]+ detik!|Kurang [\\d,]+ detik lagi dari Ghost_${satu.nama})$`));
  const dua = (await ghost(page))!;
  expect(dua.tgl).toBeGreaterThan(satu.tgl);

  // Kembali ke garasi: namanya baru, dan pilihannya bertahan setelah refresh.
  await page.reload();
  await bukaGarasi(page);
  await expect(page.locator(".namaGhost")).toContainText(`Ghost_${dua.nama} ${Math.floor(dua.ms / 60_000)}:${((dua.ms / 1000) % 60).toFixed(1).padStart(4, "0")}`);
  await grup.getByRole("button", { name: "Mati" }).click();
  await page.reload();
  await bukaGarasi(page);
  await expect(grup.getByRole("button", { name: "Mati" })).toHaveAttribute("aria-pressed", "true");
  await balapan(page);
  expect(await page.evaluate(() => window.__balap!.hantu === null)).toBe(true);
});

test("rekaman yang rusak atau dari versi trek lama dibuang diam-diam, dan balapannya tetap jalan", async ({ page }) => {
  test.setTimeout(60_000);
  const galat: string[] = [];
  page.on("pageerror", (e) => galat.push(e.message));
  await page.addInitScript(() => { try { localStorage.setItem("kd.ghost.1", '{"v":0,"peta":1,"data":"zzz"}'); localStorage.setItem("kd.kejar.1", "bukan json"); } catch { /* about:blank */ } });
  await garasi(page);
  await expect(page.locator(".namaGhost")).toHaveText("Main sekali dulu, nanti Ghost-nya muncul");
  await balapan(page);
  await page.waitForFunction(() => window.__balap!.r.waktu > 1);
  expect(await page.evaluate(() => window.__balap!.hantu === null)).toBe(true);
  expect(galat).toEqual([]);
});

test("Kejar Waktu: sendirian tanpa item, rekor lap langsung jadi bayangan, dan tidak tertukar dengan Ghost", async ({ page }) => {
  test.setTimeout(90_000);
  await garasi(page, 1 + 2 * 3);
  await expect(page.getByRole("button", { name: "Kejar Waktu" })).toHaveAttribute("aria-pressed", "true");
  await balapan(page);
  expect(await page.evaluate(() => { const { r } = window.__balap!; return [r.peserta.length, r.barang === null]; })).toEqual([1, true]);
  await expect(page.locator(".posisiBalap")).toBeHidden();
  await kencangkan(page);
  await page.waitForFunction(() => window.__balap!.r.peserta[0]!.lap.length >= 1, null, { timeout: 30_000 });
  await page.waitForFunction(() => Boolean(window.__balap!.hantu));
  const satu = (await ghost(page, "kd.kejar.1"))!;
  expect(satu.ms).toBe(await page.evaluate(() => window.__balap!.r.peserta[0]!.lap[0]));
  expect(await page.evaluate(() => window.__balap!.hantu!.nama)).toBe("Rekor Delf");
  // Terus berjalan tanpa jeda. Rekornya selalu lap terbaik, bukan lap terakhir.
  await page.waitForFunction(() => window.__balap!.r.peserta[0]!.lap.length >= 4, null, { timeout: 40_000 });
  await expect(page.locator(".hasilBalap")).toHaveCount(0);
  const [rekor, lap] = [(await ghost(page, "kd.kejar.1"))!, await page.evaluate(() => [...window.__balap!.r.peserta[0]!.lap])];
  expect(rekor.ms).toBe(Math.min(...lap.slice(0, 4), ...lap));
  expect(await ghost(page)).toBeNull();
});

test("emote sambil berbelok: arah kart tidak berubah, panelnya kecil, dan angkanya langsung jalan", async ({ page }) => {
  test.setTimeout(60_000);
  await garasi(page);
  await page.locator(".tombolKoin").click();
  await page.waitForFunction(() => Boolean(window.__balap));
  await page.waitForFunction(() => window.__balap!.r.waktu > 0.2, null, { timeout: 20_000 });
  await page.keyboard.down("w");
  await page.keyboard.down("a");
  await page.waitForTimeout(400);
  const kini = () => page.evaluate(() => { const k = window.__balap!.r.peserta.find((p) => p.manusia)!.kart; return { setir: k.setir, v: Math.hypot(k.vx, k.vz) }; });
  await page.keyboard.press("3");
  await expect(page.locator(".balonBalap img[alt=Ngakak]")).toBeVisible();
  expect((await kini()).setir).toBeLessThan(-0.9);
  await expect(page.locator(".laciEmoteBalap")).toBeHidden();
  await page.keyboard.press("g");
  const panel = page.locator(".laciEmoteBalap");
  await expect(panel).toBeVisible();
  await expect(panel.locator("kbd")).toHaveText(["1", "2", "3", "4", "5", "6"]);
  const b = (await panel.boundingBox())!;
  expect(b.x + b.width).toBeLessThan(900 * 0.27);
  expect((await kini()).setir).toBeLessThan(-0.9);
  // Tertutup sendiri setelah 3 detik kalau tidak dipilih.
  await expect(panel).toBeHidden({ timeout: 4_500 });
  expect(await page.evaluate(() => window.__balap!.r.peserta.find((p) => p.manusia)!.slot.length)).toBe(0);
});
