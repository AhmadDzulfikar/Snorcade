import { readFileSync } from "node:fs";
import { type Browser, expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { kodeAcak as kode } from "./bantu";

test.skip(({ browserName }) => browserName !== "chromium", "Kamera palsu hanya ada di Chromium");
test.use({ launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-satu.mjpeg`] } });
// Laptop dari tes sebelumnya ditutup. Kalau tidak, AI-nya terus berjalan dan membebani tes berikutnya.
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

const LAYAR = { baseURL: "http://localhost:4173", viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1, acceptDownloads: true };
interface Catatan { masalah: string[]; url: string[]; ws: string[] }
async function laptop(browser: Browser, nama: string | null, c: Catatan): Promise<Page> {
  const k = await browser.newContext(LAYAR);
  if (nama) await k.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
  const p = await k.newPage();
  p.on("pageerror", (e) => c.masalah.push(`${nama ?? "baru"}: ${e.message}`));
  p.on("request", (r) => c.url.push(r.url()));
  p.on("websocket", (w) => w.on("framesent", (f) => c.ws.push(String(f.payload))));
  return p;
}
/** Dari kode room sampai studio. Yang kedua masuk lewat link ajakan, tanpa punya karakter. */
async function keStudio(browser: Browser, ekstra = "", frame: [string, string] = ["Frame Polos Klasik", "Frame Polos Klasik"]) {
  const room = kode();
  const ca: Catatan = { masalah: [], url: [], ws: [] };
  const cb: Catatan = { masalah: [], url: [], ws: [] };
  const a = await laptop(browser, "Delf", ca);
  const b = await laptop(browser, null, cb);
  await a.goto(`/?room=${room}&ke=foto${ekstra}`);
  await expect(a.getByRole("button", { name: "Siapin kamera" })).toBeDisabled();
  await expect(a.getByText("Nunggu pasangan...")).toBeVisible();
  await b.goto(`/?room=${room}&ke=foto${ekstra}`);
  await b.getByLabel("Nama kamu").fill("Kirana");
  await b.getByRole("button", { name: "Masuk photobooth" }).click();
  for (const p of [a, b]) await expect(p.getByText("sudah di room")).toHaveCount(2);
  for (const p of [a, b]) await p.getByRole("button", { name: "Siapin kamera" }).click();
  for (const p of [a, b]) await p.getByRole("button", { name: "Nyalain kamera" }).click();
  await Promise.all([a, b].map(async (p) => { await expect(p.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 45_000 }); await p.getByRole("button", { name: "Sip, lanjut" }).click(); }));
  await a.getByRole("button", { name: frame[0] }).click();
  await a.getByRole("button", { name: "Pilih ini" }).click();
  await b.getByRole("button", { name: frame[1] }).click();
  await b.getByRole("button", { name: "Pilih ini" }).click();
  for (const p of [a, b]) await expect(p.getByRole("button", { name: "Jepret" })).toBeVisible({ timeout: 15_000 });
  return { a, b, ca, cb, room };
}
async function jepret(siapa: Page, dua: Page[], n: number) {
  await siapa.getByRole("button", { name: "Jepret" }).click();
  for (const p of dua) await expect(p.locator(".angkaMundur")).toBeVisible();
  for (const p of dua) await expect(p.locator(".pitaFoto")).toContainText(`Foto ${n} tersimpan`, { timeout: 9_000 });
}
/** Lewati animasinya di dua laptop, lalu bandingkan PNG-nya. */
async function hasilSama(a: Page, b: Page) {
  await b.getByRole("button", { name: "Lihat hasil" }).click();
  const png = await Promise.all([a, b].map(async (p) => {
    await p.getByRole("button", { name: "Lewati" }).click();
    await expect(p.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 45_000 });
    const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download PNG" }).click()]);
    return readFileSync(await d.path());
  }));
  expect(png[0]!.length).toBeGreaterThan(200_000);
  expect(png[0]!.equals(png[1]!), "PNG di dua laptop sama persis").toBe(true);
}
const isi = (p: Page) => p.evaluate(() => { const d = window.__foto.booth.dua!; return { foto: d.status!.foto, langkah: d.status!.langkah, utuh: window.__foto.booth.s.foto.map((x) => x?.orang.length ?? 0), mutu: d.sambungan.mutu }; });

test("dua laptop: link ajakan, hitung mundur bersamaan, video langsung, dan PNG sama persis @berat", async ({ browser }) => {
  test.setTimeout(150_000);
  const { a, b, ca, cb } = await keStudio(browser);
  // Link ajakan langsung ke photobooth: lobby (Phaser) dan balapan (Three.js) tidak ikut dimuat.
  expect(cb.url.filter((u) => /lobby|phaser|ruang|balap|three/i.test(u))).toEqual([]);

  for (const p of [a, b]) await expect(p.locator(".mutuFoto")).toHaveText(/Bagus|Kurang stabil/, { timeout: 25_000 });
  await expect.poll(() => a.evaluate(() => window.__foto.booth.dua!.dia.sumber?.jadi !== null && window.__foto.booth.dua!.dia.ada), { timeout: 15_000 }).toBe(true);
  // Geser di satu laptop terlihat di laptop lain.
  const area = (await a.locator(".areaStudio").boundingBox())!;
  await a.waitForTimeout(1500);
  await a.mouse.move(area.x + 200, area.y + 200); await a.mouse.down(); await a.mouse.move(area.x + 150, area.y + 190, { steps: 4 }); await a.mouse.up();
  const x = await a.evaluate(() => window.__foto.booth.p!.orang.letak.x);
  await expect.poll(() => b.evaluate(() => window.__foto.booth.dua!.dia.orang.letak.x)).toBeCloseTo(x, 3);

  // "Tunggu!" dari pasangan membatalkan di dua layar.
  await a.getByRole("button", { name: "Jepret" }).click();
  await b.getByRole("button", { name: "Tunggu!" }).click();
  for (const p of [a, b]) await expect(p.locator(".angkaMundur")).toBeHidden();
  expect((await isi(a)).foto).toEqual([0]);

  await jepret(b, [a, b], 1);
  const w = await Promise.all([a, b].map((p) => p.evaluate(() => [...window.__foto.booth.dua!.waktuJepret.values()].at(-1)!)));
  console.log(`selisih saat jepret ${Math.abs(w[0]! - w[1]!).toFixed(0)} ms`);
  expect(Math.abs(w[0]! - w[1]!)).toBeLessThan(150);
  await hasilSama(a, b);
  // Fotonya lewat jalur langsung: tidak ada satu pun potongan foto yang lewat server.
  expect([...ca.ws, ...cb.ws].filter((m) => m.includes('"berkas"') || m.length > 12_000)).toEqual([]);
  expect([...ca.masalah, ...cb.masalah]).toEqual([]);
});

test("WebRTC diblokir: tanpa video, countdown dan foto tetap jadi lewat WebSocket @berat", async ({ browser }) => {
  test.setTimeout(150_000);
  const { a, b, ca, cb } = await keStudio(browser, "&rtc=mati");
  for (const p of [a, b]) await expect(p.locator(".mutuFoto")).toHaveText("Tanpa video", { timeout: 40_000 });
  // Pasangan tetap kelihatan sebagai gambar yang berganti pelan.
  await expect.poll(() => a.evaluate(() => window.__foto.booth.dua!.dia.sumber?.jadi != null), { timeout: 10_000 }).toBe(true);
  await jepret(a, [a, b], 1);
  await hasilSama(a, b);
  expect([...ca.ws, ...cb.ws].filter((m) => m.includes('"error"'))).toEqual([]);
  expect([...ca.masalah, ...cb.masalah]).toEqual([]);
});

test("terputus 10 detik dan refresh di tengah sesi: tidak ada foto yang hilang @berat", async ({ browser }) => {
  test.setTimeout(200_000);
  const { a, b, ca, cb } = await keStudio(browser, "", ["Frame Kereta Malam", "Frame Kereta Malam"]);
  for (const p of [a, b]) await expect(p.locator(".mutuFoto")).toHaveText(/Bagus|Kurang stabil/, { timeout: 25_000 });
  // Laptop Kirana lambat: potongan foto pertamanya belum jadi waktu foto kedua sudah dijepret.
  await b.evaluate(() => { const { otak } = window.__foto.booth.p!; const asli = otak.foto.bind(otak); otak.foto = async (bm) => { await new Promise((ok) => setTimeout(ok, 6000)); return asli(bm); }; });
  await jepret(a, [a, b], 1);
  await jepret(b, [a, b], 2);
  for (const p of [a, b]) await expect.poll(async () => (await isi(p)).utuh.slice(0, 2), { timeout: 25_000 }).toEqual([2, 2]);
  // Dua-duanya putus: WebSocket 10 detik, dan jalur langsungnya ikut mati.
  await b.evaluate(() => { window.__kd.net.putusSebentar(10_000); window.__foto.booth.dua!.sambungan.putuskan(); });
  await expect(a.locator(".mutuFoto")).toContainText(/hilang|Terputus|Menyambung/);
  await expect.poll(() => b.evaluate(() => window.__kd.net.status), { timeout: 25_000 }).toBe("tersambung");
  for (const p of [a, b]) await expect(p.locator(".mutuFoto")).toHaveText(/Bagus|Kurang stabil/, { timeout: 40_000 });
  for (const p of [a, b]) expect((await isi(p)).utuh.slice(0, 2)).toEqual([2, 2]);
  // Refresh di tengah sesi. Foto diambil lagi dari simpanan sementara, atau dikirim ulang oleh pasangan.
  await b.reload();
  await expect(b.getByRole("button", { name: "Jepret" })).toBeVisible({ timeout: 45_000 });
  await expect.poll(async () => (await isi(b)).utuh.slice(0, 2), { timeout: 30_000 }).toEqual([2, 2]);
  await expect(b.locator(".pitaFoto")).toContainText("Foto 3 dari 3");
  await b.evaluate(() => new Promise((ok) => setTimeout(ok, 500)));
  await jepret(a, [a, b], 3);
  await hasilSama(a, b);
  // Selesai: foto sementara di laptop dihapus.
  await a.getByRole("button", { name: "Balik ke lobby" }).click();
  await expect.poll(() => a.evaluate(() => new Promise((ok) => { const r = indexedDB.open("kd-foto", 1); r.onsuccess = () => { const g = r.result.transaction("foto").objectStore("foto").count(); g.onsuccess = () => ok(g.result); }; }))).toBe(0);
  expect([...ca.masalah, ...cb.masalah]).toEqual([]);
});

test("Sip ditekan tepat saat sambungannya putus: tekanannya tidak hilang @berat", async ({ browser }) => {
  test.setTimeout(120_000);
  const room = kode();
  const c: Catatan = { masalah: [], url: [], ws: [] };
  const dua = [await laptop(browser, "Delf", c), await laptop(browser, "Kirana", c)] as const;
  for (const p of dua) await p.goto(`/?room=${room}&ke=foto`);
  for (const p of dua) await expect(p.getByText("sudah di room")).toHaveCount(2);
  for (const p of dua) await p.getByRole("button", { name: "Siapin kamera" }).click();
  for (const p of dua) await p.getByRole("button", { name: "Nyalain kamera" }).click();
  for (const p of dua) await expect(p.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 60_000 });
  await dua[1].evaluate(() => window.__kd.net.putusSebentar(4_000));
  await dua[1].getByRole("button", { name: "Sip, lanjut" }).click();
  await dua[0].getByRole("button", { name: "Sip, lanjut" }).click();
  // Tidak ada yang menekan lagi setelah ini.
  for (const p of dua) await expect(p.getByRole("button", { name: "Pilih ini" })).toBeVisible({ timeout: 25_000 });
  expect(c.masalah).toEqual([]);
});
