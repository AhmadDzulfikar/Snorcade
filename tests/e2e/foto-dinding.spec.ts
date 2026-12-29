import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi } from "./bantu";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
test.skip(({ browserName }) => browserName !== "chromium", "Kamera palsu hanya ada di Chromium");
test.use({ launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-satu.mjpeg`] } });
// Laptop dari tes sebelumnya ditutup. Kalau tidak, AI-nya terus berjalan dan membebani tes berikutnya.
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

test("dinding foto: harus dua-duanya setuju, muncul di dua lobby, dan siapa pun bisa menurunkan @berat", async ({ browser }) => {
  test.setTimeout(170_000);
  const room = kode();
  const masalah: string[] = [];
  const buka = async (nama: string) => {
    const k = await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width: 1000, height: 600 }, deviceScaleFactor: 1 });
    await k.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: nama, look: lookAcak("cewek", () => 0.4) }));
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
  // Satu memilih, satu menyerahkan.
  await b.getByRole("button", { name: "Terserah kamu" }).click();
  await a.getByRole("button", { name: "Frame Sampul Album" }).click();
  await a.getByRole("button", { name: "Pilih ini" }).click();
  for (const p of dua) await expect(p.locator(".judulStudio")).toContainText("Sampul Album");
  for (const p of dua) await expect(p.locator(".mutuFoto")).toHaveText(/Bagus|Kurang stabil/, { timeout: 30_000 });
  await a.getByRole("button", { name: "Jepret" }).click();
  for (const p of dua) await expect(p.locator(".pitaFoto")).toContainText("Foto 1 tersimpan", { timeout: 9_000 });
  await a.getByRole("button", { name: "Lihat hasil" }).click();
  for (const p of dua) { await p.getByRole("button", { name: "Lewati" }).click(); await expect(p.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 45_000 }); }

  // Salah satu mengganti latar dari halaman hasil: dua laptop ikut berubah, tanpa foto ulang.
  await b.getByRole("button", { name: "Ganti frame atau latar" }).click();
  await b.getByRole("button", { name: "Ilustrasi" }).click();
  await b.getByRole("button", { name: "Latar Kebun Teh" }).click();
  await b.getByRole("button", { name: "Pakai ini" }).click();
  for (const p of dua) { await expect.poll(() => p.evaluate(() => window.__foto.booth.p!.pilihan.latar)).toBe("kebun"); await expect(p.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 45_000 }); }

  await a.getByRole("button", { name: "Pajang di lobby" }).click();
  await expect(b.getByText(/Delf mau majang foto ini/)).toBeVisible();
  await a.waitForTimeout(600);
  const pajangan = (p: Page) => p.evaluate(() => (window.__kd.lobby as unknown as { pajangan?: unknown[] } | undefined)?.pajangan?.length ?? -1);
  await b.getByRole("button", { name: "Pajang di lobby" }).click();
  for (const p of dua) await expect(p.getByText(/Sudah dipajang di lobby/)).toBeVisible({ timeout: 20_000 });
  for (const p of dua) { await p.getByRole("button", { name: "Balik ke lobby" }).click(); await p.getByRole("button", { name: "Tetap keluar" }).click(); await p.waitForFunction(() => window.__kd?.lobby?.aku); }
  for (const p of dua) await expect.poll(() => pajangan(p)).toBe(1);
  // Alamatnya kembali ke lobby, bukan ke photobooth.
  expect(new URL(a.url()).searchParams.get("ke")).toBeNull();
  await berdiriDi(a, "dinding-foto");
  await a.waitForTimeout(500);
  await a.screenshot({ path: "test-results/dinding.png" });
  // Fotonya tetap ada setelah refresh.
  await a.reload();
  await a.waitForFunction(() => window.__kd?.lobby?.aku);
  await expect.poll(() => pajangan(a)).toBe(1);
  await berdiriDi(a, "dinding-foto");
  await a.getByRole("button", { name: /^Lihat/ }).click();
  await expect(a.locator(".fotoBesar > canvas")).toHaveCount(1);
  await a.getByRole("button", { name: "Hapus foto" }).click();
  await a.getByRole("button", { name: "Yakin, hapus" }).click();
  for (const p of dua) await expect.poll(() => pajangan(p)).toBe(0);
  expect(masalah).toEqual([]);
});
