import { type ChildProcess, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "./bantu";

test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Kamera palsu hanya ada di Chromium laptop");
test.use({ launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-satu.mjpeg`] } });
// AI-nya berat, jadi laptop dari tes sebelumnya selalu ditutup.
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

const LAYAR = { baseURL: "http://localhost:4173", viewport: { width: 760, height: 480 }, deviceScaleFactor: 1, acceptDownloads: true };
const NAMA = ["Delf", "Dia", "Kai", "Zhafif"];
/** Beberapa laptop sampai semuanya siap di halaman pilih frame. `rtc` meniru jaringan yang memblokir jalur langsung. */
async function kumpul(browser: Browser, rtc: readonly string[], masalah: string[]) {
  const room = kodeAcak();
  const p: Page[] = [];
  for (const [i, x] of rtc.entries()) {
    const k = await browser.newContext(LAYAR);
    await k.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: NAMA[i], look: lookAcak(i % 2 ? "cewek" : "cowok", () => 0.15 + i * 0.2) }));
    const h = await k.newPage();
    h.on("pageerror", (e) => masalah.push(`${NAMA[i]}: ${e.message}`));
    await h.goto(`/?room=${room}&ke=foto${x ? `&rtc=${x}` : ""}`);
    await expect(h.getByRole("button", { name: "Siapin kamera" })).toBeVisible({ timeout: 30_000 });
    p.push(h);
  }
  await expect(p[0]!.locator(".labelKursi.ada")).toHaveCount(rtc.length, { timeout: 20_000 });
  for (const h of p) await h.getByRole("button", { name: "Siapin kamera" }).click();
  for (const h of p) await h.getByRole("button", { name: "Nyalain kamera" }).click();
  // Empat AI sekaligus di satu laptop: disiapkan bergantian.
  for (const h of p) { await expect(h.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 170_000 }); await h.getByRole("button", { name: "Sip, lanjut" }).click(); }
  for (const h of p) await expect(h.getByRole("button", { name: "Pilih ini" })).toBeVisible({ timeout: 20_000 });
  return { p, room };
}
/** Semua memilih frame satu foto yang sama, menjepret sekali, lalu membandingkan PNG-nya. */
async function satuFoto(p: Page[], siapa: number) {
  // Bersamaan, seperti empat orang sungguhan. Satu laptop menjalankan empat AI, jadi ada yang bisa kehabisan 40 detiknya.
  // Itu bukan kegagalan: dia dianggap "terserah", dan semuanya tetap harus sampai di studio yang sama.
  await Promise.all(p.map(async (h) => { try { await h.getByRole("button", { name: "Frame Polos Klasik" }).click({ timeout: 42_000 }); await h.getByRole("button", { name: "Pilih ini" }).click({ timeout: 42_000 }); } catch { console.log("satu laptop kehabisan waktu memilih"); } }));
  for (const h of p) await expect(h.getByRole("button", { name: "Jepret" })).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => p[0]!.evaluate(() => window.__foto.booth.dua!.temanSiap), { timeout: 40_000 }).toBe(p.length - 1);
  await p[siapa]!.waitForTimeout(1_500);
  // Seperti orang sungguhan: empat AI bisa membuat satu halaman beku sampai sambungannya putus, dan fotonya batal. Tekan lagi, paling banyak dua kali.
  for (let n = 0; ; n++) {
    await p[siapa]!.getByRole("button", { name: "Jepret" }).click();
    if (await fotoJadi(p)) break;
    console.log(`dijepret ulang, isi foto: ${(await isiFoto(p)).join(",")}`);
    expect(n, "Foto tidak jadi setelah tiga kali menekan Jepret").toBeLessThan(2);
  }
}
const isiFoto = (p: Page[]) => Promise.all(p.map((h) => h.evaluate(() => window.__foto.booth.s.foto[0]?.orang.length ?? 0)));
/** True kalau semua orang ada di foto pertama, di semua laptop. False kalau server tidak punya fotonya dan tidak sedang menghitung. */
async function fotoJadi(p: Page[]) {
  let sepi = 0;
  for (let t = 0; t < 90; t++) {
    if ((await isiFoto(p)).every((n) => n === p.length)) return true;
    const ada = await p[0]!.evaluate(() => { const s = window.__foto.booth.dua!.status!; return Boolean(s.foto[0] || s.jepret); });
    sepi = ada ? 0 : sepi + 1;
    if (sepi > 6) return false;
    await p[0]!.waitForTimeout(1_000);
  }
  throw new Error(`Fotonya tersangkut, isinya ${(await isiFoto(p)).join(",")}`);
}
async function pngSama(p: Page[]) {
  await p[0]!.getByRole("button", { name: "Lihat hasil" }).click();
  const png: Buffer[] = [];
  for (const h of p) await h.getByRole("button", { name: "Lewati" }).click();
  for (const h of p) {
    await expect(h.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 60_000 });
    const [d] = await Promise.all([h.waitForEvent("download"), h.getByRole("button", { name: "Download PNG" }).click()]);
    png.push(readFileSync(await d.path()));
  }
  expect(png[0]!.length).toBeGreaterThan(100_000);
  for (const x of png) expect(x.equals(png[0]!), "PNG sama persis di semua laptop").toBe(true);
}
const jalur = (h: Page) => h.evaluate(() => [...window.__foto.booth.dua!.teman.values()].map((t) => ({ kursi: t.kursi, tanpa: t.sambungan.tanpaVideo, gambar: t.sambungan.gambarPelan !== null, langsung: t.sambungan.langsung })).sort((a, b) => a.kursi - b.kursi));

test("empat laptop: satu PNG yang sama di semuanya, dan orang kelima diberi tahu booth-nya penuh @berat", async ({ browser }) => {
  test.setTimeout(360_000);
  const masalah: string[] = [];
  const { p, room } = await kumpul(browser, ["", "", "", ""], masalah);
  // Orang kelima tetap bebas di lobby.
  const lima = await (await browser.newContext(LAYAR)).newPage();
  await lima.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Elang", look: lookAcak("cowok", () => 0.9) }));
  await lima.goto(`/?room=${room}`);
  await lima.waitForFunction(() => window.__kd?.lobby?.aku);
  await berdiriDi(lima, "foto");
  await expect(lima.getByRole("button", { name: /^Dipakai/ })).toBeVisible();
  await lima.keyboard.press("e");
  await expect(lima.locator(".kabar")).toHaveText("Booth-nya penuh, isinya 4 orang. Tunggu giliran ya");
  await lima.context().close();

  await satuFoto(p, 2);
  for (const h of p) {
    await expect(h.locator(".mutuFoto.ramai span")).toHaveCount(3);
    expect((await jalur(h)).map((x) => x.langsung)).toEqual([true, true, true]);
  }
  // Tidak ada wajah yang tertutup: urutan menggambarnya sama di semua layar, dan semua orang digambar.
  expect(new Set(await Promise.all(p.map((h) => h.evaluate(() => JSON.stringify([window.__foto.booth.s.foto[0]!.urut, window.__foto.booth.s.foto[0]!.kursi, window.__foto.booth.s.nama]))))).size).toBe(1);
  await pngSama(p);
  expect(masalah).toEqual([]);
});

test("satu pasang sambungan diblokir: hanya pasangan itu yang memakai gambar bergerak, dan fotonya tetap jadi @berat", async ({ browser }) => {
  test.setTimeout(360_000);
  const masalah: string[] = [];
  const { p } = await kumpul(browser, ["", "tanpa-2", "tanpa-1", ""], masalah);
  await expect.poll(async () => (await jalur(p[1]!)).find((x) => x.kursi === 2), { timeout: 60_000 }).toMatchObject({ tanpa: true, gambar: true });
  // Empat AI di satu laptop bisa membuat sambungan lain telat. Yang tidak diblokir harus pulih sendiri.
  const cadangan = async () => (await Promise.all(p.map(jalur))).flatMap((l, i) => l.filter((x) => x.tanpa).map((x) => `${i}-${x.kursi}`)).sort();
  await expect.poll(cadangan, { timeout: 90_000 }).toEqual(["1-2", "2-1"]);
  await satuFoto(p, 1);
  expect(await cadangan()).toEqual(["1-2", "2-1"]);
  await pngSama(p);
  expect(masalah).toEqual([]);
});

test("semua sambungan langsung diblokir: foto tetap jadi lewat server @berat", async ({ browser }) => {
  test.setTimeout(420_000);
  const masalah: string[] = [];
  const { p } = await kumpul(browser, ["mati", "mati", "mati", "mati"], masalah);
  await expect.poll(async () => (await Promise.all(p.map(jalur))).flat().every((x) => x.tanpa && x.gambar), { timeout: 60_000 }).toBe(true);
  await satuFoto(p, 0);
  await pngSama(p);
  expect(masalah).toEqual([]);
});

test("mesin photobooth menerima sampai empat orang dari lobby", async ({ page }) => {
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  const room = kodeAcak();
  await page.goto(`/?room=${room}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  const t = [];
  for (const n of ["Dia", "Kai", "Zhafif", "Kirana"]) { const x = await Tamu.baru(room, n); x.kirim({ t: "mesin", id: "foto" }); t.push(x); }
  await berdiriDi(page, "foto");
  await expect(page.getByRole("button", { name: /^Dipakai/ })).toBeVisible();
  await page.keyboard.press("e");
  await expect(page.locator(".kabar")).toHaveText("Booth-nya penuh, isinya 4 orang. Tunggu giliran ya");
  t[2]!.kirim({ t: "mesin", id: null });
  await expect(page.locator(".kabar")).toHaveText("Giliranmu! Ada kursi kosong di Photobooth");
  for (const x of t) x.pergi();
});

test("npm run bot --jumlah 3: tiga teman palsu ikut hompimpa dan berfoto dengan kamera siluet @berat", async ({ browser }) => {
  test.setTimeout(240_000);
  const masalah: string[] = [];
  const room = kodeAcak();
  const k = await browser.newContext(LAYAR);
  await k.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  const p = await k.newPage();
  p.on("pageerror", (e) => masalah.push(e.message));
  await p.goto(`/?room=${room}&ke=foto`);
  await expect(p.getByRole("button", { name: "Siapin kamera" })).toBeVisible({ timeout: 30_000 });
  const bot: ChildProcess = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/bot.ts", `http://localhost:4173/?room=${room}`, "--jumlah", "3"]);
  try {
    await expect(p.locator(".labelKursi.ada")).toHaveCount(4, { timeout: 60_000 });
    await p.getByRole("button", { name: "Siapin kamera" }).click();
    await p.getByRole("button", { name: "Nyalain kamera" }).click();
    await expect(p.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 60_000 });
    await p.getByRole("button", { name: "Sip, lanjut" }).click();
    await p.getByRole("button", { name: "Frame Sampul Album" }).click({ timeout: 20_000 });
    await p.getByRole("button", { name: "Pilih ini" }).click();
    // Pilihan bot acak, jadi biasanya hompimpa dulu. Yang tidak memilih tangan dipilihkan setelah 5 detik.
    await expect(p.getByRole("button", { name: "Jepret" })).toBeVisible({ timeout: 100_000 });
    await expect.poll(() => p.evaluate(() => window.__foto.booth.dua!.temanSiap), { timeout: 60_000 }).toBe(3);
    // Ditekan waktu sambungannya putus: dijelaskan, bukan diam saja.
    await p.evaluate(() => window.__kd.net.putusSebentar(1_500));
    await p.getByRole("button", { name: "Jepret" }).click();
    await expect(p.locator(".pitaFoto")).toContainText("Sambunganmu lagi putus");
    await expect.poll(() => p.evaluate(() => window.__kd.net.status), { timeout: 15_000 }).toBe("tersambung");
    await p.getByRole("button", { name: "Jepret" }).click();
    await expect.poll(() => p.evaluate(() => window.__foto.booth.s.foto[0]?.orang.length ?? 0), { timeout: 60_000 }).toBe(4);
    // Satu laptop gagal menangkapnya: semua orang diberi tahu, lalu fotonya bisa diulang.
    await p.evaluate(() => window.__kd.net.kirim({ t: "game", tipe: "gagal", isi: { id: window.__foto.booth.dua!.status!.foto[0]! } }));
    await expect(p.locator(".pitaFoto")).toContainText("Foto 1 perlu dijepret lagi");
    await p.getByRole("button", { name: "Jepret" }).click();
    await expect.poll(() => p.evaluate(() => window.__foto.booth.s.foto[0]?.orang.length ?? 0), { timeout: 60_000 }).toBe(4);
    expect(masalah).toEqual([]);
  } finally {
    // Anak-anaknya ikut dihentikan.
    if (process.platform === "win32") spawn("taskkill", ["/F", "/T", "/PID", String(bot.pid)]); else bot.kill("SIGTERM");
  }
});
