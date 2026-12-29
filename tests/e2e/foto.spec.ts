import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";

const kode = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
test.skip(({ browserName }) => browserName !== "chromium", "Kamera palsu hanya ada di Chromium");
test.use({ viewport: { width: 1280, height: 720 }, launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-satu.mjpeg`] } });

async function bukaMesin(page: Page) {
  await page.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await page.goto(`/?room=${kode()}`);
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await page.evaluate(() => window.__kd.lobby.aku.pindah(896, 515, "atas", false));
  await page.getByRole("button", { name: /^Foto/ }).click();
  await expect(page.getByRole("button", { name: /^Satu laptop/ })).toBeVisible();
}
async function sampaiRak(page: Page, nama2 = "") {
  await page.getByRole("button", { name: /^Satu laptop/ }).click();
  if (nama2) await page.getByLabel("Nama pasangan").fill(nama2);
  await page.getByRole("button", { name: "Lanjut ke kamera" }).click();
  // Kamera tetap mati sampai tombolnya ditekan.
  expect(await page.evaluate(() => window.__foto.booth.p!.kamera.hidup)).toBe(false);
  await page.getByRole("button", { name: "Nyalain kamera" }).click();
  await expect(page.locator(".daftarCek .ok")).toHaveCount(3, { timeout: 40_000 });
  await page.getByRole("button", { name: "Sip, lanjut" }).click();
}
async function jepretSemua(page: Page, n: number) {
  for (let i = 1; i <= n; i++) {
    if (i === 1) await page.getByRole("button", { name: "Jepret" }).click(); else await page.keyboard.press("Space");
    await expect(page.locator(".pitaFoto")).toContainText(`Foto ${i} tersimpan`, { timeout: 8_000 });
    // Tidak pernah lanjut sendiri: tanpa ditekan, tidak ada hitung mundur baru.
    if (i === 1) { await page.waitForTimeout(700); await expect(page.locator(".angkaMundur")).toBeHidden(); }
  }
}
/** Isi PNG tanpa membuka gambarnya: ukuran dan jenis potongannya. */
function bacaPng(b: Buffer) {
  const jenis: string[] = [];
  for (let p = 8; p < b.length;) { jenis.push(b.toString("latin1", p + 4, p + 8)); p += b.readUInt32BE(p) + 12; }
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), jenis: [...new Set(jenis)] };
}

test("satu laptop: dari kuda nil sampai PNG, tanpa mengunggah apa pun", async ({ page }) => {
  test.setTimeout(100_000);
  const masalah: string[] = [];
  const kirim: string[] = [];
  page.on("pageerror", (e) => masalah.push(e.message));
  page.on("request", (r) => { if (r.method() !== "GET") kirim.push(`${r.method()} ${r.url()}`); });
  await bukaMesin(page);
  await sampaiRak(page);
  await page.getByRole("button", { name: "Frame Polos Klasik" }).click();
  await page.getByRole("button", { name: "Masuk studio" }).click();
  await jepretSemua(page, 1);
  // Satu nama: tidak ada hati di frame.
  expect(await page.evaluate(() => window.__foto.booth.s.teks.nama)).toEqual(["Delf", ""]);
  await page.getByRole("button", { name: "Lihat hasil" }).click();
  await expect(page.locator(".petunjukTarik")).toBeVisible({ timeout: 30_000 });
  // Kertasnya ditarik dengan mouse.
  const k = (await page.locator(".kertas").boundingBox())!;
  await page.mouse.move(k.x + k.width / 2, k.y + 120);
  await page.mouse.down();
  await page.mouse.move(k.x + k.width / 2 + 10, k.y + 320, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeVisible();
  const ambil = async () => { const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download PNG" }).click()]); return { nama: d.suggestedFilename(), png: bacaPng(readFileSync(await d.path())) }; };
  const satu = await ambil();
  expect(satu.nama).toMatch(/^sepermainan-delf-\d{4}-\d{2}-\d{2}\.png$/);
  expect(satu.png).toMatchObject({ w: 2400, h: 3000 });
  expect(satu.png.jenis.filter((j) => !["IHDR", "sRGB", "IDAT", "IEND"].includes(j))).toEqual([]);

  // Ganti ke frame empat foto: foto yang sudah ada dipakai lagi, sisanya diminta.
  await page.getByRole("button", { name: "Ganti frame atau latar" }).click();
  await page.getByRole("button", { name: "Frame Kotak Bekal" }).click();
  await expect(page.getByText("Frame ini butuh 3 foto lagi.")).toBeVisible();
  await page.getByRole("button", { name: "Pakai ini" }).click();
  await expect(page.locator(".pitaFoto")).toContainText("Foto 2 dari 4");
  for (let i = 2; i <= 4; i++) { await page.keyboard.press("Space"); await expect(page.locator(".pitaFoto")).toContainText(`Foto ${i} tersimpan`, { timeout: 8_000 }); }
  await page.getByRole("button", { name: "Lihat hasil" }).click();
  await page.getByRole("button", { name: "Lewati" }).click();
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 30_000 });
  expect((await ambil()).png).toMatchObject({ w: 2400, h: 2400 });

  // Keluar tanpa download diperingatkan, dan kameranya benar-benar mati.
  await page.getByRole("switch", { name: "Tanggal" }).click();
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeEnabled({ timeout: 20_000 });
  await page.getByRole("button", { name: "Balik ke lobby" }).click();
  await expect(page.getByRole("dialog")).toContainText("belum di-download");
  const jalur = await page.evaluateHandle(() => (window.__foto.booth.p!.kamera.video.srcObject as MediaStream).getTracks());
  await page.getByRole("button", { name: "Tetap keluar" }).click();
  await expect(page.locator(".foto")).toHaveCount(0);
  expect(await jalur.evaluate((t) => t.map((x) => x.readyState))).toEqual(["ended"]);
  expect(kirim).toEqual([]);
  expect(masalah).toEqual([]);
});

test("orang bisa ditarik dan di-zoom 0,4 sampai 2,5 kali, dan cetakannya sama dengan preview", async ({ page }) => {
  test.setTimeout(90_000);
  await bukaMesin(page);
  await sampaiRak(page);
  await page.getByRole("button", { name: "Masuk studio" }).click();
  const area = page.locator(".areaStudio");
  const letak = () => page.evaluate(() => ({ ...window.__foto.booth.p!.orang.letak }));
  const tadi = await letak();
  const b = (await area.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - 150, b.y + b.height / 2 - 60, { steps: 5 });
  await page.mouse.up();
  const kini = await letak();
  expect(kini.x).toBeLessThan(tadi.x - 0.15);
  expect(kini.y).toBeLessThan(tadi.y - 0.05);
  await expect(page.getByRole("button", { name: "Tempel ke bawah" })).toBeVisible();
  for (let i = 0; i < 14; i++) await page.mouse.wheel(0, 120);
  expect((await letak()).z).toBeCloseTo(0.4, 2);
  await page.getByRole("button", { name: "Tempel ke bawah" }).click();
  await expect(page.getByRole("button", { name: "Tempel ke bawah" })).toBeHidden();
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -120);
  expect((await letak()).z).toBeCloseTo(2.5, 2);

  // Bandingkan area cetak di preview dengan hasil cetak untuk potongan yang sama, di tiga ukuran.
  const beda = await page.evaluate(async () => {
    const { p } = window.__foto.booth;
    const P = p!;
    P.jedakan(true);
    const { jadi } = await P.potret();
    const s = await P.sumberDari(await jadi);
    const hasil: number[] = [];
    for (const letak of [{ x: 0, y: 0, z: 1 }, { x: 0.1, y: 0.3, z: 0.4 }, { x: -0.2, y: 0.4, z: 2.5 }]) {
      const a = P.adegan([{ sumber: s, orang: { ...P.orang, letak } }]);
      const { area, kanvas } = P;
      P.perender.preview(area, a);
      const [w, h] = [Math.round(area.w * kanvas.width), Math.round(area.h * kanvas.height)];
      const c = document.createElement("canvas");
      c.width = 200; c.height = Math.round((200 * h) / w);
      const x = c.getContext("2d", { willReadFrequently: true })!;
      x.drawImage(kanvas, area.x * kanvas.width, area.y * kanvas.height, w, h, 0, 0, c.width, c.height);
      const A = x.getImageData(0, 0, c.width, c.height).data;
      const g = P.perender.cetak(1200, Math.round((1200 * h) / w), a);
      const t = document.createElement("canvas");
      t.width = g.width; t.height = g.height;
      t.getContext("2d")!.putImageData(g, 0, 0);
      x.drawImage(t, 0, 0, c.width, c.height);
      const B = x.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 0; i < A.length; i++) n += Math.abs(A[i]! - B[i]!);
      hasil.push(n / A.length);
    }
    return hasil;
  });
  console.log("beda preview dan cetak (0-255):", beda.map((x) => x.toFixed(2)).join(", "));
  for (const x of beda) expect(x).toBeLessThan(5);
});

test("muka tidak menjadi gelap atau berubah warna di semua latar, untuk kulit terang sampai gelap", async ({ page }) => {
  test.setTimeout(90_000);
  await bukaMesin(page);
  await page.getByRole("button", { name: /^Satu laptop/ }).click();
  const hasil = await page.evaluate(async () => {
    const { booth, LATAR, orangBaru, rapikan, muatLatar } = window.__foto;
    const P = booth.p!;
    const daftar = [...LATAR.map((l) => l.id), "polos-bebas"];
    const KULIT: [number, number, number][] = [[241, 205, 180], [214, 164, 128], [168, 118, 86], [112, 74, 54], [74, 48, 38]];
    const keluar: { latar: string; kulit: number; terang: number; rona: number }[] = [];
    const [w, h] = [640, 360];
    const sumber = KULIT.map((k) => {
      // Orang sederhana: badan abu-abu, muka lonjong berwarna kulit dengan sedikit kilau.
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d")!;
      x.fillStyle = "#7c8088"; x.fillRect(0, 0, w, h);
      x.fillStyle = `rgb(${k.join(",")})`; x.beginPath(); x.ellipse(320, 130, 52, 68, 0, 0, 7); x.fill();
      const a = document.createElement("canvas"); a.width = w; a.height = h;
      const y = a.getContext("2d")!;
      y.fillStyle = "#000"; y.fillRect(0, 0, w, h); y.fillStyle = "#fff"; y.beginPath(); y.ellipse(320, 130, 60, 80, 0, 0, 7); y.ellipse(320, 380, 170, 180, 0, 0, 7); y.fill();
      const s = P.perender.sumber();
      const L = (0.299 * k[0] + 0.587 * k[1] + 0.114 * k[2]) / 255;
      s.muka = [{ x: 0.42, y: 0.18, w: 0.16, h: 0.37, terang: L, puncak: Math.min(1, L * 1.3 + 0.12), kulit: [k[0] / 255, k[1] / 255, k[2] / 255] }];
      P.perender.aturMatang(s, c, a, w, h);
      return s;
    });
    for (const id of daftar) {
      const l = await muatLatar(id, { warna: "#1230c8", skala: 0.25 });
      const gl = P.perender.latar(l, l.aspek, l.cahaya);
      sumber.forEach((s, n) => {
        const o = rapikan(orangBaru(), s.muka, w / h, 4 / 3);
        const ukur = (samakan: number) => {
          const g = P.perender.cetak(320, 240, { latar: gl, orang: [{ sumber: s, orang: { ...o, samakan } }], hapusLatar: true });
          const { x, y, z } = o.letak;
          const X = Math.round(((4 / 3) / 2 + x + (0.5 - 0.5) * z) * 240), Y = Math.round((0.5 + y + (130 / 360 - 0.5) * z) * 240);
          const t = [0, 0, 0];
          for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) for (let c = 0; c < 3; c++) t[c]! += g.data[((Y + j) * 320 + X + i) * 4 + c]! / 289;
          return t as [number, number, number];
        };
        const [a, b] = [ukur(0), ukur(1)];
        const lum = (t: number[]) => 0.299 * t[0]! + 0.587 * t[1]! + 0.114 * t[2]!;
        const rona = (t: number[]) => (t[0]! - t[2]!) / (t[0]! + t[1]! + t[2]!);
        keluar.push({ latar: id, kulit: n, terang: lum(b) / lum(a), rona: Math.abs(rona(b) - rona(a)) });
      });
      P.perender.buangLatar(gl);
    }
    return keluar;
  });
  const gelap = hasil.reduce((a, b) => (b.terang < a.terang ? b : a));
  const geser = hasil.reduce((a, b) => (b.rona > a.rona ? b : a));
  console.log(`${hasil.length} gabungan. Paling gelap ${gelap.latar} kulit ${gelap.kulit}: ${(gelap.terang * 100).toFixed(0)}% dari aslinya. Geseran warna terbesar ${geser.latar}: ${geser.rona.toFixed(3)}`);
  // Bahkan di kekuatan penuh, bukan cuma 35%.
  expect(gelap.terang).toBeGreaterThan(0.94);
  expect(geser.rona).toBeLessThan(0.07);
});
