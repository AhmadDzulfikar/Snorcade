import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
test.skip(({ browserName }) => browserName !== "chromium", "Kamera palsu hanya ada di Chromium");
// Kameranya berisi orang yang menunjuk ke atas dengan satu jari, jadi gesturnya dibaca sungguhan.
test.use({ launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-tunjuk.mjpeg`] } });
// Laptop dari tes sebelumnya ditutup. Kalau tidak, AI-nya terus berjalan dan membebani tes berikutnya.
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

test("petir dari gestur sungguhan muncul di tempat yang sama di dua laptop, dan ikut tercetak @berat", async ({ browser }) => {
  test.setTimeout(170_000);
  const room = kode();
  const masalah: string[] = [];
  const buka = async (nama: string) => {
    const k = await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1 });
    await k.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
    const p = await k.newPage();
    p.on("pageerror", (e) => masalah.push(`${nama}: ${e.message}`));
    await p.goto(`/?room=${room}&ke=foto`);
    return p;
  };
  const a = await buka("Delf");
  const b = await buka("Kirana");
  const dua = [a, b];
  for (const p of dua) await p.getByRole("button", { name: "Siapin kamera" }).click();
  for (const p of dua) await p.getByRole("button", { name: "Nyalain kamera" }).click();
  await Promise.all(dua.map(async (p) => { await expect(p.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 45_000 }); await p.getByRole("button", { name: "Sip, lanjut" }).click(); }));
  for (const p of dua) { await p.getByRole("button", { name: "Frame Polos Klasik" }).click(); await p.getByRole("button", { name: "Pilih ini" }).click(); }
  for (const p of dua) await expect(p.locator(".mutuFoto")).toHaveText(/Bagus|Kurang stabil/, { timeout: 30_000 });
  // Efek mati secara default. Hanya Delf yang menyalakannya, dan modelnya baru diunduh sekarang.
  expect(await a.evaluate(() => window.__foto.booth.p!.otak.efekSiap)).toBe(false);
  await a.getByRole("tab", { name: "Efek" }).click();
  await a.getByRole("switch", { name: "Petir" }).click();
  await a.waitForFunction(() => window.__foto.booth.efek!.amat.paket.aktif.some((e) => e.j === "petir" && e.t1 === null), null, { timeout: 60_000 });

  // Tukar tempat, supaya tangannya berada di tengah foto. Dua laptop ikut bertukar.
  const x0 = await b.evaluate(() => window.__foto.booth.p!.orang.letak.x);
  await a.getByRole("button", { name: "Tukar" }).click();
  await expect.poll(() => b.evaluate(() => window.__foto.booth.p!.orang.letak.x)).toBeLessThan(x0 - 0.1);

  // Ujung jarinya di adegan, menurut dua laptop pada saat yang hampir sama.
  const ujung = (p: Page, dia: boolean) => p.evaluate((d) => {
    const e = window.__foto.booth.efek as unknown as { amat: { paket: { aktif: { j: string; a: number[] }[] } }; dia: { paket: { aktif: { j: string; a: number[] }[] } } | null };
    const { booth } = window.__foto;
    const q = (d ? e.dia?.paket : e.amat.paket)?.aktif.find((x) => x.j === "petir");
    if (!q) return null;
    const o = d ? booth.dua!.dia.orang : booth.p!.orang;
    const s = d ? booth.dua!.dia.aspek : booth.p!.aspekSumber;
    return [((o.mirror ? 1 - q.a[0]! : q.a[0]!) - 0.5) * o.letak.z * s + o.letak.x, (q.a[1]! - 0.5) * o.letak.z + o.letak.y];
  }, dia);
  await expect.poll(() => ujung(b, true), { timeout: 10_000 }).not.toBeNull();
  await b.waitForTimeout(800);
  const [ua, ub] = [await ujung(a, false), await ujung(b, true)];
  console.log(`ujung petir: ${ua!.map((x) => x.toFixed(3))} dan ${ub!.map((x) => x.toFixed(3))}`);
  expect(Math.hypot(ua![0]! - ub![0]!, ua![1]! - ub![1]!)).toBeLessThan(0.04);

  await b.getByRole("button", { name: "Jepret" }).click();
  for (const p of dua) await expect(p.locator(".pitaFoto")).toContainText("Foto 1 tersimpan", { timeout: 9_000 });
  await a.getByRole("button", { name: "Lihat hasil" }).click();
  const png = await Promise.all(dua.map(async (p) => {
    await p.getByRole("button", { name: "Lewati" }).click();
    await expect(p.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 45_000 });
    const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Download PNG" }).click()]);
    return readFileSync(await d.path());
  }));
  for (const p of dua) expect(await p.evaluate(() => window.__foto.booth.s.foto[0]!.efek!.paket.map((x) => x?.aktif.map((e) => e.j) ?? []))).toEqual([["petir"], []]);
  expect(png[0]!.equals(png[1]!)).toBe(true);
  // Fotonya memang berubah karena petirnya: cetak ulang tanpa efek harus berbeda.
  const beda = await a.evaluate(async () => {
    const { booth, lukisSel } = window.__foto;
    const baca = async () => { const c = (await lukisSel(booth.p!, booth.s, 0, 0.5))!; return c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; };
    const x = await baca();
    booth.s.foto[0]!.efek = null;
    const y = await baca();
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i]! - y[i]!) + Math.abs(x[i + 1]! - y[i + 1]!) + Math.abs(x[i + 2]! - y[i + 2]!) > 60) n++;
    return n / (x.length / 4);
  });
  console.log(`piksel yang berubah karena petir: ${(beda * 100).toFixed(1)}%`);
  expect(beda).toBeGreaterThan(0.004);
  expect(masalah).toEqual([]);
});
