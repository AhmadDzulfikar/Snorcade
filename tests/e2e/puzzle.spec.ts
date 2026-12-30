import { type Browser, expect, type Page, test, webkit } from "@playwright/test";
import sharp from "sharp";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak } from "./bantu";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global { interface Window { __puzzle: any } }
test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Puzzle khusus laptop");
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

async function buka(b: Browser, room: string, nama: string, o: { ctx?: Awaited<ReturnType<Browser["newContext"]>>; w?: number; h?: number } = {}): Promise<Page> {
  const ctx = o.ctx ?? (await b.newContext({ baseURL: "http://localhost:4173", viewport: { width: o.w ?? 1366, height: o.h ?? 625 }, deviceScaleFactor: 1, acceptDownloads: true }));
  const p = await ctx.newPage();
  p.on("pageerror", (e) => { throw e; });
  await p.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); localStorage.setItem("kd.cara.puzzle", "1"); }, JSON.stringify({ name: nama, look: lookAcak("cewek", () => 0.4) }));
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => Boolean(window.__kd?.lobby?.aku));
  return p;
}
async function kePuzzle(p: Page) {
  await berdiriDi(p, "puzzle");
  await expect(p.locator(".aksi")).toHaveText("Main");
  await p.keyboard.press("e", { delay: 60 });
  await expect(p.locator(".ruangTunggu.di-puzzle .tempatKotak").first()).toBeVisible({ timeout: 20_000 });
}
const atur = (p: Page, o: Record<string, unknown>) => p.evaluate((o) => window.__puzzle.ruang.atur(o), o);
async function tumpahkan(p: Page) { await p.getByRole("button", { name: "TUMPAHKAN" }).click(); await siap(p); }
const siap = async (p: Page) => { await p.waitForFunction(() => Boolean(window.__puzzle?.main?.meja?.siap && !window.__puzzle.main.meja.sedangTumpah), null, { timeout: 60_000 }); };
/** Seret satu keping lepas dengan mouse sungguhan ke tempat aslinya di papan. */
async function seretKeTempat(p: Page) {
  const t = await p.evaluate(() => {
    const s = window.__puzzle.main.meja;
    for (const g of s.m.kelompok.values()) {
      if (g.kunci || g.isi.length > 1) continue;
      const [x, y] = s.titikTengah(g);
      const a = s.keLayar(x, y);
      if (a[0] < 60 || a[0] > 1080 || a[1] < 70 || a[1] > 530 || s.cari(a[0], a[1]) !== g) continue;
      return { id: g.isi[0] as number, a, b: s.keLayar(x - g.x, y - g.y) };
    }
    return null;
  });
  await p.mouse.move(t!.a[0], t!.a[1]);
  await p.mouse.down();
  await p.mouse.move((t!.a[0] + t!.b[0]) / 2, (t!.a[1] + t!.b[1]) / 2, { steps: 6 });
  await p.mouse.move(t!.b[0] + 2, t!.b[1] - 2, { steps: 6 });
  await p.waitForTimeout(80);
  await p.mouse.up();
  return t!.id;
}
const terkunci = (p: Page) => p.evaluate(() => [...window.__puzzle.pemain.meja.kelompok.values()].filter((g: any) => g.kunci).length as number);

test("sendirian: seret, zoom ke kursor, alat, sampai selesai, lalu simpan gambar, pajang, dan rekor", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await buka(browser, kodeAcak(), "Delf");
  await kePuzzle(p);
  // Jumlah yang tampil adalah jumlah yang sebenarnya, dan contoh kepingnya dari gambar yang dipilih.
  await p.locator('[data-gambar="great-wave"]').click();
  await p.getByRole("button", { name: "60", exact: true }).click();
  await expect(p.locator(".contohKeping canvas")).toHaveCount(6);
  await tumpahkan(p);
  const n = await p.evaluate(() => window.__puzzle.status.info.n as number);
  await expect(p.locator(".judulPuzzle")).toContainText(`${n} keping`);
  await expect(p.locator(".jamPuzzle")).toHaveText("0:00:00");

  // Taruh sembarangan: diam saja, tanpa pesan apa pun.
  const id = await seretKeTempat(p);
  expect(await terkunci(p)).toBe(1);
  expect(await p.evaluate((i) => window.__puzzle.pemain.meja.kelompok.get(window.__puzzle.pemain.meja.di[i]).kunci, id)).toBe(true);
  await expect(p.locator(".persenPuzzle")).not.toHaveText("0%");
  await expect(p.locator(".jamPuzzle")).not.toHaveText("0:00:00");

  // Zoom mengarah ke kursor: titik di bawahnya tidak bergeser.
  await p.mouse.move(420, 260);
  const titik = () => p.evaluate(() => window.__puzzle.main.meja.titik(420, 260) as [number, number]);
  const awal = await titik();
  for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(40); }
  await p.waitForTimeout(500);
  const akhir = await titik();
  const unit = await p.evaluate(() => 1 / (0.1 * window.__puzzle.main.meja.pandangan().z));
  expect(Math.hypot(akhir[0] - awal[0], akhir[1] - awal[1]) / unit).toBeLessThan(6);
  await p.keyboard.press("0", { delay: 40 });

  // Pinggiran: yang lain memudar dan tidak bisa diambil.
  await p.keyboard.press("p", { delay: 40 });
  await expect(p.locator('[data-alat="pinggiran"]')).toHaveAttribute("aria-pressed", "true");
  expect(await p.evaluate(() => { const s = window.__puzzle.main.meja; let kena = 0; for (const g of s.m.kelompok.values()) { if (g.kunci || g.isi.some((i: number) => s.pinggir[i])) continue; const [x, y] = s.keLayar(...s.titikTengah(g)); if (s.cari(x, y) === g) kena++; } return kena; })).toBe(0);
  await p.keyboard.press("p", { delay: 40 });

  // Intip gambar selama Q ditahan.
  await p.keyboard.down("q");
  await expect(p.locator(".intipPuzzle")).toBeVisible();
  await p.keyboard.up("q");
  await expect(p.locator(".intipPuzzle")).toBeHidden();

  // Nampan: bikin, isi lewat pilih banyak, lalu keluarkan lagi satu.
  await p.locator('[data-alat="nampan"]').click();
  await p.locator(".tambahNampan").click();
  await expect(p.locator(".nampan")).toHaveCount(1);
  await p.waitForTimeout(500);
  const pilih = await p.evaluate(() => { const s = window.__puzzle.main.meja; const l: number[] = []; for (const g of s.m.kelompok.values()) { if (g.kunci || g.isi.length > 1) continue; const [x, y] = s.keLayar(...s.titikTengah(g)); if (l.length < 6 && x > 250 && x < 1050 && y > 80 && y < 520 && s.cari(x, y) === g) l.push(x, y); } return l; });
  await p.keyboard.down("Shift");
  for (let i = 0; i < 6; i += 2) await p.mouse.click(pilih[i]!, pilih[i + 1]!);
  await p.keyboard.up("Shift");
  const kotak = (await p.locator(".nampan").boundingBox())!;
  await p.mouse.move(pilih[0]!, pilih[1]!); await p.mouse.down(); await p.mouse.move(kotak.x + 60, kotak.y + 20, { steps: 8 }); await p.mouse.up();
  await expect(p.locator(".bukaNampan")).toHaveText("3 keping");
  await p.locator(".bukaNampan").click();
  await expect(p.locator(".petakNampan button")).toHaveCount(3);
  await p.locator(".petakNampan button").first().click();
  await expect(p.locator(".petakNampan button")).toHaveCount(2);

  // Petunjuk paling banyak tiga kali, dan tercatat.
  for (let i = 0; i < 4; i++) { await p.locator('[data-alat="petunjuk"]').click(); await p.waitForTimeout(150); }
  expect(await p.evaluate(() => window.__puzzle.status.petunjuk)).toBe(3);

  await p.evaluate(() => window.__puzzle.susunSampai(0));
  await expect(p.locator(".hasilPuzzle")).toBeVisible({ timeout: 20_000 });
  await expect(p.locator(".selisihHasil")).toHaveText("Yang pertama untuk puzzle ini");
  await expect(p.locator(".ceritaHasil")).toContainText("Petunjuk dipakai 3 kali");
  const [unduh] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Simpan gambar" }).click()]);
  const png = await sharp(await unduh.path()).metadata();
  expect(png.format).toBe("png");
  expect(Math.max(png.width!, png.height!)).toBeGreaterThan(2000);
  await p.getByRole("button", { name: "Pajang di lobby" }).click();
  expect(await p.evaluate(() => window.__kd.dinding.daftar.length)).toBe(1);
  await p.getByRole("button", { name: "Buku rekor" }).click();
  await expect(p.locator(".bukuRekor tbody tr")).toHaveCount(1);
  await expect(p.locator(".bukuRekor tbody tr td").last()).toHaveText("3x");
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(p.locator(".puzzle")).toHaveCount(0);
  await expect(p.locator(".hud")).toBeVisible();
});

test("tutup semua tab di tengah permainan, lalu lanjutkan dari rak: posisi, kelompok, nampan, dan waktunya sama", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await buka(browser, kodeAcak(), "Delf");
  await kePuzzle(p);
  await atur(p, { gambar: "the-kiss", jumlah: 60, gaya: "liar", kejutan: true, mode: "polos", putar: true });
  await tumpahkan(p);
  await p.evaluate(() => window.__puzzle.susunSampai(30));
  await p.evaluate(() => { const z = window.__puzzle; z.kirim("nampan", { n: 2, isi: { nama: "langit", warna: 1 } }); const g = [...z.pemain.meja.kelompok.values()].find((x: any) => x.isi.length === 1); z.kirim("masuk", { g: [g.id], n: 2 }); });
  await p.waitForTimeout(400);
  const ambil = (q: Page) => q.evaluate(() => { const m = window.__puzzle.pemain.meja; return { nampan: m.nampan, g: [...m.kelompok.values()].map((g: any) => ({ isi: [...g.isi].sort((a: number, b: number) => a - b), k: g.k, x: g.x, y: g.y, nampan: g.nampan })).sort((a: any, b: any) => a.isi[0] - b.isi[0]) }; });
  const tadi = await ambil(p);
  const lama = await p.evaluate(() => window.__puzzle.main.lama as number);
  await p.evaluate(() => window.__puzzle.main.simpan());
  const ctx = p.context();
  await p.close();

  // Room lain, browser yang sama. Kotaknya ada di rak "Belum selesai".
  const q = await buka(browser, kodeAcak(), "Delf", { ctx });
  await kePuzzle(q);
  await expect(q.locator(".belumJadi")).toHaveCount(1);
  // Unduh, hapus, lalu buka lagi dari filenya.
  await q.locator(".belumJadi").hover();
  const [unduh] = await Promise.all([q.waitForEvent("download"), q.getByRole("button", { name: "Unduh" }).click()]);
  const jalur = await unduh.path();
  await q.locator(".belumJadi").hover();
  await q.getByRole("button", { name: "Hapus", exact: true }).click();
  await q.getByRole("button", { name: "Yakin?" }).click();
  await expect(q.locator(".belumJadi")).toHaveCount(0);
  await q.locator('.lemariPuzzle input[type="file"]').setInputFiles({ name: "kotak.sepermainan", mimeType: "application/octet-stream", buffer: (await import("node:fs")).readFileSync(jalur) });
  await expect(q.locator(".belumJadi")).toHaveCount(1);
  await q.locator(".belumJadi .kotakRak").click();
  await siap(q);
  expect(await ambil(q)).toEqual(tadi);
  expect(Math.abs((await q.evaluate(() => window.__puzzle.main.lama as number)) - lama)).toBeLessThan(3_000);
  await expect(q.locator(".nampan input")).toHaveValue("langit");
});

/** Foto dari HP: disimpan rebah, dengan catatan "putar 90 derajat" dan lokasi GPS. Pojok kiri atasnya merah kalau arahnya benar. */
async function fotoHP(): Promise<Buffer> {
  const [w, h] = [900, 1200];
  const petak = Array.from({ length: 48 }, (_, i) => `<rect x="${(i % 6) * 150}" y="${Math.floor(i / 6) * 150}" width="150" height="150" fill="hsl(${i * 41} 70% ${40 + (i % 5) * 8}%)"/>`).join("");
  const tegak = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${petak}<rect width="300" height="300" fill="#ff0000"/></svg>`)).png().toBuffer();
  return sharp(tegak).rotate(-90).jpeg({ quality: 92 }).withExif({ IFD0: { Make: "HP Uji" }, IFD3: { GPSLatitudeRef: "S", GPSLatitude: "6/1 12/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "106/1 49/1 0/1" } }).withMetadata({ orientation: 6 }).toBuffer();
}

test("unggah foto HP: arahnya benar, lokasinya hilang, dan sampai utuh di laptop temannya", async ({ browser }) => {
  test.setTimeout(120_000);
  const foto = await fotoHP();
  expect(foto.includes(Buffer.from("HP Uji"))).toBe(true);
  const room = kodeAcak();
  const [a, b] = [await buka(browser, room, "Delf"), await buka(browser, room, "Kirana")];
  await kePuzzle(a);
  await kePuzzle(b);
  await a.locator('.lemariPuzzle input[type="file"]').setInputFiles({ name: "IMG_2041.jpg", mimeType: "image/jpeg", buffer: foto });
  await expect(a.locator(".panelPotong")).toBeVisible();
  await a.getByRole("button", { name: "1:1" }).click();
  await a.getByLabel("Nama kotak").fill("Liburan");
  await a.getByRole("button", { name: "Taruh di rak" }).click();
  await expect(a.locator(".infoKotak h3")).toHaveText("Liburan");
  // Temannya baru melihat gambarnya setelah ditumpahkan.
  await expect(b.locator(".infoKotak h3")).toHaveText("Kotak misteri dari Delf");
  await atur(a, { jumlah: 60 });
  await tumpahkan(a);
  await siap(b);
  const lihat = (p: Page) => p.evaluate(async () => {
    const { berkas, gambar } = window.__puzzle.bahan;
    const sandi = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", berkas))).join();
    const d = gambar.getContext("2d").getImageData(60, 60, 1, 1).data;
    return { sandi, teks: new TextDecoder("latin1").decode(berkas), w: gambar.width, h: gambar.height, pojok: [...d.slice(0, 3)] as number[] };
  });
  const [x, y] = [await lihat(a), await lihat(b)];
  expect(y.sandi).toBe(x.sandi);
  expect([x.w, x.h]).toEqual([900, 900]);
  // Dipotong 1:1 dari tengah, jadi kotak merahnya terpotong di atas tapi tetap di kiri.
  for (const p of [x, y]) { expect(p.pojok[0]).toBeGreaterThan(200); expect(p.pojok[1]).toBeLessThan(70); expect(p.teks).not.toMatch(/Exif|HP Uji|GPS/); }
  // Keping yang dipegang satu orang langsung terlihat dipegang di laptop lain, dan tidak bisa diambil.
  const id = await a.evaluate(() => { const z = window.__puzzle; const g = [...z.pemain.meja.kelompok.values()].find((q: any) => !q.kunci) as any; z.pemain.ambil([g.id]); return g.id as number; });
  await b.waitForFunction((i) => window.__puzzle.pemain.meja.kelompok.get(i).pegang === 0, id);
  expect(await b.evaluate((i) => window.__puzzle.pemain.ambil([i]).length, id)).toBe(0);
});

test("file yang bukan gambar, terlalu besar, atau rusak ditolak dengan pesan yang jelas", async ({ browser }) => {
  const p = await buka(browser, kodeAcak(), "Delf");
  await kePuzzle(p);
  const kirim = (name: string, buffer: Buffer) => p.locator('.lemariPuzzle input[type="file"]').setInputFiles({ name, mimeType: "image/jpeg", buffer });
  const pesan = p.locator(".kabarRuangPuzzle");
  await kirim("catatan.jpg", Buffer.from("ini cuma teks biasa, bukan foto"));
  await expect(pesan).toHaveText("Ini bukan gambar. Pakai JPG, PNG, atau WebP");
  await kirim("besar.jpg", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(26 * 1024 * 1024)]));
  await expect(pesan).toHaveText("Filenya lebih dari 25 MB. Pilih yang lebih kecil, ya");
  await kirim("rusak.jpg", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(4000, 7)]));
  await expect(pesan).toHaveText("Gambarnya rusak dan tidak bisa dibuka");
  await kirim("foto.heic", Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypheic"), Buffer.alloc(400)]));
  await expect(pesan).toHaveText("Browser ini belum bisa membuka HEIC. Ubah dulu ke JPG, ya");
  await kirim("kotak.sepermainan", Buffer.from("bukan simpanan"));
  await expect(pesan).toHaveText("Ini bukan file simpanan Sepermainan");
  await expect(p.locator(".panelPotong")).toHaveCount(0);
});

test("Chrome dan Safari melihat potongan yang sama persis", async ({ browser }) => {
  test.setTimeout(150_000);
  const room = kodeAcak();
  const safari = await webkit.launch({ channel: undefined, args: [] });
  try {
    const a = await buka(browser, room, "Delf");
    const b = await buka(safari, room, "Kirana");
    await kePuzzle(a);
    await kePuzzle(b);
    await atur(a, { gambar: "childrens-games", jumlah: 300, gaya: "liar", kejutan: true });
    await tumpahkan(a);
    await b.waitForFunction(() => Boolean(window.__puzzle?.bahan), null, { timeout: 60_000 });
    const sidik = (p: Page) => p.evaluate(async () => { const { potongan: q } = window.__puzzle.bahan; const s = JSON.stringify([q.w, q.h, q.keping, q.figur, q.sisi.map((x: any) => [x.a, x.b, [...x.t]])]); return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).join(); });
    expect(await sidik(b)).toBe(await sidik(a));
    await siap(b);
  } finally { await safari.close(); }
});

test("1.000 keping: zoom, geser, dan seret tetap mulus @berat", async ({ browser }) => {
  test.setTimeout(150_000);
  const p = await buka(browser, kodeAcak(), "Delf");
  await kePuzzle(p);
  await atur(p, { gambar: "peta-dunia", jumlah: 1000, gaya: "klasik", kejutan: false, mode: "polos" });
  await tumpahkan(p);
  await p.waitForTimeout(1_000);
  const ukur = async (aksi: () => Promise<void>) => {
    await p.evaluate(() => { const d: number[] = []; let l = 0; const f = (n: number) => { if (l) d.push(n - l); l = n; (window as any).__ukur = d; (window as any).__rq = requestAnimationFrame(f); }; (window as any).__rq = requestAnimationFrame(f); });
    await aksi();
    return p.evaluate(() => { cancelAnimationFrame((window as any).__rq); const d = (window as any).__ukur as number[]; return 1000 / (d.reduce((a, b) => a + b, 0) / d.length); });
  };
  await p.mouse.move(520, 220);
  expect(await ukur(async () => { for (let i = 0; i < 24; i++) { await p.mouse.wheel(0, i % 12 < 6 ? -120 : 120); await p.waitForTimeout(50); } })).toBeGreaterThan(54);
  expect(await ukur(async () => { await p.keyboard.down("Space"); await p.mouse.down(); for (let i = 0; i < 60; i++) { await p.mouse.move(520 + Math.sin(i / 6) * 200, 280 + Math.cos(i / 6) * 100); await p.waitForTimeout(12); } await p.mouse.up(); await p.keyboard.up("Space"); })).toBeGreaterThan(54);
  await p.keyboard.press("0", { delay: 40 });
  await p.waitForTimeout(500);
  const d = await p.evaluate(() => { const s = window.__puzzle.main.meja; for (const g of s.m.kelompok.values()) { const [x, y] = s.keLayar(...s.titikTengah(g)); if (x > 200 && x < 1000 && y > 90 && y < 500 && s.cari(x, y) === g) return [x, y] as [number, number]; } return null; });
  await p.mouse.move(...d!); await p.mouse.down();
  expect(await ukur(async () => { for (let i = 0; i < 60; i++) { await p.mouse.move(520 + Math.sin(i / 6) * 200, 280 + Math.cos(i / 6) * 100); await p.waitForTimeout(12); } })).toBeGreaterThan(54);
  await p.mouse.up();
});

test("buka dan tutup 20 kali tanpa memori yang terus bertambah @berat", async ({ browser }) => {
  test.setTimeout(400_000);
  const p = await buka(browser, kodeAcak(), "Delf");
  const c = await p.context().newCDPSession(p);
  const ukur = async () => { await c.send("HeapProfiler.collectGarbage"); await p.waitForTimeout(150); await c.send("HeapProfiler.collectGarbage"); const m = (await c.send("Performance.getMetrics")).metrics; const n = (k: string) => m.find((x) => x.name === k)!.value; return { heap: n("JSHeapUsedSize") / 1e6, node: n("Nodes"), dengar: n("JSEventListeners") }; };
  await c.send("Performance.enable");
  const daftar: Awaited<ReturnType<typeof ukur>>[] = [];
  for (let i = 0; i < 20; i++) {
    await kePuzzle(p);
    await atur(p, { gambar: i % 2 ? "the-kiss" : "great-wave", jumlah: 60, gaya: "klasik" });
    await p.getByRole("button", { name: "TUMPAHKAN" }).click();
    await siap(p);
    await p.evaluate(() => window.__puzzle.tutup());
    await expect(p.locator(".puzzle")).toHaveCount(0);
    if (i === 5 || i === 12 || i === 19) daftar.push(await ukur());
  }
  const [a, , z] = daftar;
  expect(z!.heap - a!.heap).toBeLessThan(12);
  expect(z!.node - a!.node).toBeLessThan(400);
  expect(z!.dengar - a!.dengar).toBeLessThan(60);
});
