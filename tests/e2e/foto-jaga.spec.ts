import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
test.skip(({ browserName }) => browserName !== "chromium", "Kamera palsu hanya ada di Chromium");
test.use({ viewport: { width: 1000, height: 640 }, launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--js-flags=--expose-gc", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-dua.mjpeg`] } });

async function keLobby(page: Page) {
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await page.goto(`/?room=${kode()}`);
  await page.waitForFunction(() => window.__kd?.lobby.aku);
}
async function buka(page: Page) {
  await page.evaluate(() => window.__kd.lobby.aku.pindah(896, 515, "atas", false));
  await page.getByRole("button", { name: /^Foto/ }).click();
  await page.getByRole("button", { name: /^Satu laptop/ }).click();
  await page.getByRole("button", { name: "Lanjut ke kamera" }).click();
}

test("lobby dan balapan tidak memuat satu pun file photobooth", async ({ page }) => {
  test.setTimeout(60_000);
  const url: string[] = [];
  page.on("request", (r) => url.push(r.url()));
  await keLobby(page);
  await page.evaluate(() => window.__kd.lobby.aku.pindah(1412, 545, "atas", false));
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.getByRole("button", { name: "Main sendiri" }).click();
  await page.waitForFunction(() => window.__balap && window.__balap.r.waktu > 0.5, null, { timeout: 40_000 });
  expect(url.filter((u) => /foto|pekerja|mediapipe|\.wasm|\.tflite|\.task|caveat/i.test(new URL(u).pathname))).toEqual([]);
  // Isi photobooth juga tidak terselip di file yang dimuat lobby.
  for (const u of url.filter((x) => /\/assets\/.*\.js$/.test(x))) expect(await (await page.request.get(u)).text(), u).not.toMatch(/ngunyah foto|selfie_multiclass|Lidah Kuda Nil/);
});

test("buka dan tutup 20 kali: kamera mati, worker hilang, dan memori tidak terus bertambah", async ({ page }) => {
  test.setTimeout(170_000);
  await keLobby(page);
  const cdp = await page.context().newCDPSession(page);
  const ukur = async () => { await page.evaluate(() => { for (let i = 0; i < 3; i++) (globalThis as unknown as { gc: () => void }).gc(); }); await page.waitForTimeout(250); await cdp.send("HeapProfiler.collectGarbage"); const m = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value])); return { heap: m.JSHeapUsedSize! / 1e6, node: m.Nodes!, dengar: m.JSEventListeners! }; };
  await cdp.send("Performance.enable");
  await page.evaluate(() => { const w = window as unknown as { jalur: MediaStreamTrack[] }; w.jalur = []; const asli = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async (c) => { const s = await asli(c); w.jalur.push(...s.getTracks()); return s; }; });
  const catatan: Awaited<ReturnType<typeof ukur>>[] = [];
  for (let i = 0; i < 20; i++) {
    await buka(page);
    await page.getByRole("button", { name: "Nyalain kamera" }).click();
    await page.waitForFunction(() => window.__foto.booth.p!.kamera.hidup);
    // Dua kali menunggu sampai AI-nya jalan penuh, sisanya ditutup selagi masih menyiapkan.
    if (i === 3 || i === 19) await page.waitForFunction(() => window.__foto.booth.p!.muka.length > 0, null, { timeout: 40_000 }); else await page.waitForTimeout(250);
    await page.evaluate(() => window.__foto.booth.tutup());
    await expect(page.locator(".foto")).toHaveCount(0);
    await page.evaluate(() => { delete (window as { __foto?: unknown }).__foto; });
    if (i === 3 || i === 11 || i === 19) catatan.push(await ukur());
  }
  const jalur = await page.evaluate(() => (window as unknown as { jalur: MediaStreamTrack[] }).jalur.map((t) => t.readyState));
  expect(jalur.length).toBeGreaterThanOrEqual(20);
  expect(new Set(jalur)).toEqual(new Set(["ended"]));
  await expect.poll(() => page.workers().length).toBe(0);
  console.log(catatan.map((c) => `${c.heap.toFixed(1)} MB, ${c.node} elemen, ${c.dengar} pendengar`).join(" | "));
  expect(catatan[2]!.heap - catatan[0]!.heap).toBeLessThan(6);
  expect(catatan[2]!.node - catatan[0]!.node).toBeLessThan(300);
  expect(catatan[2]!.dengar - catatan[0]!.dengar).toBeLessThan(40);
});

test("mundur lalu masuk lagi selagi studionya masih diunduh tetap siap dipakai", async ({ page }) => {
  test.setTimeout(70_000);
  await keLobby(page);
  await buka(page);
  for (const n of [1, 2]) { void n; await page.getByRole("button", { name: "Kembali" }).click(); }
  await page.getByRole("button", { name: /^Satu laptop/ }).click();
  await page.getByRole("button", { name: "Lanjut ke kamera" }).click();
  await page.getByRole("button", { name: "Nyalain kamera" }).click();
  await expect(page.locator(".daftarCek .ok").nth(1)).toBeVisible({ timeout: 40_000 });
});

test("setiap masalah kamera punya penjelasan dan jalan keluarnya", async ({ page }) => {
  await keLobby(page);
  await buka(page);
  const pasang = (nama: string | null) => page.evaluate((n) => { const w = window as unknown as { asli?: MediaDevices["getUserMedia"] }; w.asli ??= navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = n ? () => Promise.reject(new DOMException("x", n)) : w.asli; }, nama);
  await pasang("NotAllowedError");
  await page.getByRole("button", { name: "Nyalain kamera" }).click();
  await expect(page.getByRole("alert")).toContainText("belum diizinkan");
  await pasang("NotReadableError");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("alert")).toContainText("dipakai app lain");
  await pasang("NotFoundError");
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByRole("alert")).toContainText("tidak ketemu");
  await expect(page.getByRole("button", { name: "Sip, lanjut" })).toBeDisabled();
  await pasang(null);
  await page.getByRole("button", { name: "Cari lagi" }).click();
  await expect(page.getByRole("button", { name: "Sip, lanjut" })).toBeEnabled();
  // Kamera dicabut di tengah jalan.
  await page.evaluate(() => { const t = (window.__foto.booth.p!.kamera.video.srcObject as MediaStream).getVideoTracks()[0]!; t.stop(); t.dispatchEvent(new Event("ended")); });
  await expect(page.getByRole("alert")).toContainText("kecabut");
  await page.getByRole("button", { name: "Sambung lagi" }).click();
  await expect(page.getByRole("button", { name: "Sip, lanjut" })).toBeEnabled();
});

test("satu laptop dua orang: berjauhan, berdempetan, dan berpelukan sama-sama terpotong utuh", async ({ page }) => {
  test.setTimeout(90_000);
  await keLobby(page);
  await buka(page);
  await page.getByRole("button", { name: "Nyalain kamera" }).click();
  await page.waitForFunction(() => window.__foto.booth.progres.siap, null, { timeout: 40_000 });
  const satu = (f: string) => { const b = readFileSync(`tests/bahan/${f}`); return b.subarray(0, b.indexOf(Buffer.from([0xff, 0xd9])) + 2).toString("base64"); };
  const hasil = await page.evaluate(async (g) => {
    const { otak } = window.__foto.booth.p!;
    const muat = async (d: string) => { const i = new Image(); i.src = `data:image/jpeg;base64,${d}`; await i.decode(); return createImageBitmap(i); };
    const [dua, peluk, sendiri] = await Promise.all(g.map(muat));
    // Berjauhan: orang yang sama ditaruh di ujung kiri dan ujung kanan.
    const c = new OffscreenCanvas(1280, 720);
    const x = c.getContext("2d")!;
    x.fillStyle = "#c9bfae"; x.fillRect(0, 0, 1280, 720);
    x.drawImage(sendiri!, 320, 0, 640, 720, 0, 200, 462, 520);
    x.save(); x.translate(1280, 0); x.scale(-1, 1); x.drawImage(sendiri!, 320, 0, 640, 720, 0, 200, 462, 520); x.restore();
    const keluar: Record<string, { bagian: number[]; muka: number; tengah: number }> = {};
    for (const [nama, bm] of [["berjauhan", c.transferToImageBitmap()], ["berdempetan", dua!], ["berpelukan", peluk!]] as const) {
      const r = await otak.foto(bm);
      // Isi tiap kolom selebar 10%: seberapa penuh orangnya di paruh bawah.
      const bagian = Array.from({ length: 10 }, (_, k) => { let n = 0; let m = 0; for (let y = Math.floor(r.h * 0.72); y < r.h * 0.95; y += 4) for (let q = Math.floor((k * r.w) / 10); q < ((k + 1) * r.w) / 10; q += 4) { n += r.alfa[y * r.w + q]!; m++; } return n / m / 255; });
      keluar[nama] = { bagian, muka: r.muka.length, tengah: bagian[4]! + bagian[5]! };
    }
    return keluar;
  }, [satu("kamera-dua.mjpeg"), satu("kamera-peluk.mjpeg"), satu("kamera-satu.mjpeg")]);
  for (const [n, h] of Object.entries(hasil)) console.log(n, "muka", h.muka, h.bagian.map((x) => x.toFixed(2)).join(" "));
  // Berjauhan: dua-duanya utuh, dan ruang di tengahnya benar-benar kosong.
  expect(hasil.berjauhan!.muka).toBe(2);
  expect(Math.max(...hasil.berjauhan!.bagian.slice(0, 4))).toBeGreaterThan(0.85);
  expect(Math.max(...hasil.berjauhan!.bagian.slice(6))).toBeGreaterThan(0.85);
  expect(hasil.berjauhan!.tengah).toBeLessThan(0.1);
  // Berdempetan dan berpelukan: badannya menyambung, tidak ada yang hilang.
  expect(hasil.berdempetan!.muka).toBe(2);
  expect(hasil.berdempetan!.bagian.filter((x) => x > 0.8).length).toBeGreaterThanOrEqual(5);
  expect(hasil.berpelukan!.bagian.filter((x) => x > 0.8).length).toBeGreaterThanOrEqual(5);
});

test("nama 14 huruf + 14 huruf selalu muat di semua frame, dan satu nama tidak meninggalkan ruang aneh", async ({ page }) => {
  await keLobby(page);
  await buka(page);
  const hasil = await page.evaluate(async () => {
    const { FRAME, gambarTeks, isiTeks, muatHuruf } = window.__foto;
    await muatHuruf();
    const c = document.createElement("canvas").getContext("2d")!;
    const keluar: { id: string; lebih: number; kecil: number; geser: number }[] = [];
    for (const f of FRAME) for (const t of f.teks) for (const nama of [["WWWWWWWWWWWWWW", "MMMMMMMMMMMMMM"], ["Bartholomeus A", "Kirana Putri W"], ["Delf", ""]] as [string, string][]) {
      const isi = isiTeks(t.isi, { nama, tanggal: "29 Des 2026", merek: true });
      const r = gambarTeks(c, t, isi);
      keluar.push({ id: `${f.id}: ${isi}`, lebih: r.lebar - t.w, kecil: nama[0]!.startsWith("W") ? 99 : r.ukuran * 3, geser: nama[1] === "" && isi.includes("♥") ? 1 : 0 });
    }
    return keluar;
  });
  expect(hasil.filter((x) => x.lebih > 0.5)).toEqual([]);
  expect(hasil.filter((x) => x.geser)).toEqual([]);
  // Di cetakan, huruf terkecil tetap terbaca.
  const kecil = hasil.filter((x) => x.kecil < 33);
  expect(kecil).toEqual([]);
});
