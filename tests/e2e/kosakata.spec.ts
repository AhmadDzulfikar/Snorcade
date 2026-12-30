import { type Browser, devices, expect, type Page, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gabungPilihan, type PilihanKata } from "../../shared/adu-kata/jaringan";
import { Kosakata } from "../../shared/adu-kata/kosakata";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

const LAPTOP_ASLI = (b: Browser) => ({ hasTouch: false, isMobile: false, userAgent: devices[b.browserType().name() === "webkit" ? "Desktop Safari" : "Desktop Chrome"]!.userAgent });
const kos = new Kosakata(readFileSync("public/kata/v1/sulit.txt", "utf8"));
test.skip(({ browserName, hasTouch }) => browserName === "chromium" && !!hasTouch, "Khusus laptop");
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

/** `simpanan` ditaruh di localStorage sekali saja, jadi catatan yang ditulis permainannya tidak tertimpa. */
async function buka(browser: Browser, o: Partial<PilihanKata>, simpanan: Record<string, unknown> = {}, [width, height] = [1366, 625]): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width: width!, height: height! }, deviceScaleFactor: 1, ...LAPTOP_ASLI(browser) })).newPage();
  await p.addInitScript((isi) => { try { if (localStorage.getItem("kd.profil")) return; for (const [k, v] of Object.entries(isi)) localStorage.setItem(k, v); } catch { /* about:blank */ } },
    Object.fromEntries(Object.entries({ "kd.profil": { name: "Syavy", look: lookAcak("cewek", () => 0.3) }, "kd.mesin2.kata": { opsi: gabungPilihan({ mode: "bot", lawan: 0, tingkat: 2, tanpaWaktu: true, ...o }), bawaan: 1 }, ...simpanan }).map(([k, v]) => [k, JSON.stringify(v)])));
  // Papan klip tidak bisa dibaca di semua browser, jadi tulisannya ditangkap di sini.
  await p.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: (t: string) => { (window as unknown as { __salin: string }).__salin = t; return Promise.resolve(); } } }); });
  await lewatiCara(p);
  await p.goto(`/?room=${kodeAcak()}`);
  await p.waitForFunction(() => Boolean(window.__kd?.lobby?.aku), null, { timeout: 30_000 });
  await berdiriDi(p, "kata");
  await p.getByRole("button", { name: /^Main/ }).click();
  await expect(p.locator(".ruangTunggu.di-kata")).toBeVisible();
  return p;
}
const susun = (p: Page, ronde = 1) => p.waitForFunction((r) => { const k = window.__kata; return Boolean((k?.p?.fase === "susun" && k.p.k.ronde >= r && !document.querySelector(".tiraiKatak") && !document.querySelector(".terkunciKata")) || document.querySelector(".layarAkhir")); }, ronde, { timeout: 40_000 });
/** Kata yang bisa kita susun: kalau bisa dari daftar sulit, supaya bisa dicuri. */
const pilihKata = (p: Page, sulit: boolean) => p.evaluate(async (sulit) => {
  const { p: x, otak, kendali } = window.__kata!;
  const s = x!.k.pemain[kendali.aku]!;
  if (sulit) for (const y of otak.kos.semua()) { const h = s.papan.filter((u) => !u.kunci).map((u) => u.huruf); if (!s.dipakai.includes(y.kata) && (y.kata.match(/qu|./g) ?? []).every((c) => { const i = h.indexOf(c); if (i < 0) return false; h.splice(i, 1); return true; })) return y.kata; }
  return (await otak.terbaik(s.papan, s.dipakai))!;
}, sulit);
const lama = Object.fromEntries(kos.semua().map((x) => [x.kata, { di: [1], lihat: 1, waktu: 1, tahap: 0, ulang: 3 }]));

test("kata yang pernah muncul ditanyakan dulu, papannya tidak berubah tinggi, dan Kata Curian menambah 20%", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await buka(browser, {}, { "kd.kata.belajar": { ke: 5, kata: lama } });
  await p.locator(".tombolKoin").click();
  const lihat = { ingat: false, curian: false };
  for (let r = 1; r < 14 && !(lihat.ingat && lihat.curian); r++) {
    await susun(p, r);
    if (await p.locator(".layarAkhir").isVisible()) break;
    const kata = await pilihKata(p, true);
    await p.keyboard.type(kata);
    await expect(p.locator(".papanKata")).toHaveClass(/sah/);
    if (kos.cari(kata)) {
      await expect(p.locator(".perkiraan .curian")).toHaveText("Kata Curian");
      const n = await p.evaluate(() => window.__kata!.p!.k.curian!.length);
      expect(n).toBeGreaterThan(1_000);
      lihat.curian = true;
    }
    await p.keyboard.press("Enter");
    const papan = p.locator(".papanAdu.sisiKa .kataAdu");
    await expect(papan).toBeVisible({ timeout: 30_000 });
    const awal = await papan.evaluate((e) => ({ tinggi: (e as HTMLElement).offsetHeight, ingat: e.classList.contains("ingat"), teks: e.querySelector("span")!.textContent, level: e.querySelector(".level")?.textContent ?? "", kata: e.querySelector("b")!.firstChild!.textContent!.toLowerCase() }));
    const s = kos.cari(awal.kata);
    expect(awal.level).toBe(s?.level ?? "");
    if (!s) continue;
    lihat.ingat = true;
    expect(awal).toMatchObject({ ingat: true, teks: "Ingat artinya?" });
    await expect(p.locator(".lanjutSpasi")).toBeVisible();
    // Terbuka sendiri, tanpa diketik apa pun.
    await expect(papan.locator("span")).toHaveText(s.arti, { timeout: 4_000 });
    await expect(papan.locator("small")).toHaveText(s.baca);
    expect(await papan.evaluate((e) => (e as HTMLElement).offsetHeight)).toBe(awal.tinggi);
    const kotak = await papan.evaluate((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0; });
    expect(kotak).toBe(true);
    // Spasi menyudahi jedanya.
    await p.keyboard.press("Space");
    await expect(p.locator(".lanjutSpasi")).toBeHidden({ timeout: 700 });
    if (kos.cari(kata)) await expect(p.locator(".angkaPukul.kompak")).toHaveText("Kata Curian! +20%", { timeout: 15_000 });
  }
  expect(lihat).toEqual({ ingat: true, curian: true });
  // Catatannya bertambah di browser ini saja.
  expect(await p.evaluate(() => (JSON.parse(localStorage.getItem("kd.kata.belajar")!) as { ke: number }).ke)).toBe(6);
});

test("Naik Kelas dari awal sampai layar hasil, lalu yang Biasa berjalan seperti dulu", async ({ browser }) => {
  test.setTimeout(150_000);
  const p = await buka(browser, {});
  await expect(p.getByRole("group", { name: "Kata lawan" }).getByRole("button", { name: "Naik Kelas" })).toHaveAttribute("aria-pressed", "true");
  const terkirim: string[] = [];
  p.on("websocket", (w) => w.on("framesent", (f) => terkirim.push(String(f.payload))));
  const tarung = async () => {
    await p.locator(".tombolKoin, .tombolHasil .utama").first().click();
    const lawan: { kata: string; level: string; arti: string; baca: number }[] = [];
    for (let r = 1; r < 25; r++) {
      await susun(p, r);
      if (await p.locator(".layarAkhir").isVisible()) break;
      await p.keyboard.type(await pilihKata(p, false));
      await p.keyboard.press("Enter");
      const papan = p.locator(".papanAdu.sisiKa .kataAdu");
      await expect(papan).toBeVisible({ timeout: 30_000 });
      lawan.push(await papan.evaluate((e) => ({ kata: e.querySelector("b")!.firstChild!.textContent!.toLowerCase(), level: e.querySelector(".level")?.textContent ?? "", arti: e.querySelector("span")!.textContent!, baca: e.querySelectorAll("small").length })));
      for (let i = 0; i < 3; i++) { await p.keyboard.press("Space"); await p.waitForTimeout(120); }
    }
    await expect(p.locator(".layarAkhir")).toBeVisible({ timeout: 20_000 });
    return lawan;
  };
  const baru = await tarung();
  for (const x of baru) { expect(x.arti, x.kata).not.toBe(""); expect(x.level).toBe(kos.cari(x.kata)?.level ?? ""); expect(x.baca).toBe(1); }
  expect(baru.some((x) => x.level)).toBe(true);
  // Kata baru: paling banyak tiga, lengkap dengan contohnya, dan tidak ada yang terpotong.
  const satu = p.locator(".satuBaru");
  expect(await satu.count()).toBeGreaterThan(0);
  expect(await satu.count()).toBeLessThanOrEqual(3);
  const nama = (await satu.first().locator("b").textContent())!;
  await expect(satu.first().locator("small").first()).toHaveText(kos.cari(nama)!.contoh);
  expect(await p.locator(".kartuAkhir").evaluate((e) => { const a = e.getBoundingClientRect(); const t = document.querySelector(".tombolHasil")!.getBoundingClientRect(); return a.top >= 0 && a.bottom <= t.top + 2 && e.scrollHeight <= e.clientHeight + 1; })).toBe(true);
  // Daftar katanya boleh panjang: yang di-scroll cuma daftarnya, baris kata barunya tetap kelihatan utuh.
  const utuh = await p.evaluate(() => { const ul = document.querySelector(".kananAkhir ul")!; for (let i = 0; i < 25; i++) ul.append(ul.firstElementChild!.cloneNode(true)); const [k, b] = [document.querySelector(".kartuAkhir")!.getBoundingClientRect(), document.querySelector(".kataBaru")!.getBoundingClientRect()]; return b.bottom <= k.bottom && b.height > 60 && k.bottom <= innerHeight - 60; });
  expect(utuh).toBe(true);
  const catatan = await p.evaluate(() => localStorage.getItem("kd.kata.belajar"));
  expect(Object.keys((JSON.parse(catatan!) as { kata: object }).kata).sort()).toEqual(baru.map((x) => x.kata).filter((x) => x !== "...").sort());
  // Catatan belajar tidak pernah dikirim ke server.
  expect(terkirim.join("\n")).not.toContain("belajar");
  for (const x of baru) if (x.kata.length > 4) expect(terkirim.join("\n")).not.toContain(x.kata);
  await p.getByRole("button", { name: "Balik ke lobby" }).click();
  await expect(p.locator(".aduKata")).toHaveCount(0);
  if (!(await p.locator(".ruangTunggu.di-kata").isVisible())) { await berdiriDi(p, "kata"); await p.getByRole("button", { name: /^Main/ }).click(); }
  await p.getByRole("button", { name: "Biasa", exact: true }).click();
  await expect(p.getByRole("button", { name: "Biasa", exact: true })).toHaveAttribute("aria-pressed", "true");
  const dulu = await tarung();
  for (const x of dulu) expect(x).toMatchObject({ level: "", baca: 0 });
  await expect(p.locator(".kataBaru")).toHaveCount(0);
  expect(await p.evaluate(() => localStorage.getItem("kd.kata.belajar"))).toBe(catatan);
});

test("Buku Kata: kartu lengkap, saringan level, kemajuan, latihan, dan Salin semua", async ({ browser }) => {
  const isi = ["meticulous", "bout", "resilient", "avid", "reluctant", "gout"];
  const p = await buka(browser, {}, { "kd.kata.buku": Object.fromEntries([...isi, "house"].map((k, i) => [k, { arti: k === "house" ? "rumah" : "arti lama", bintang: false, waktu: 1_000 - i }])) });
  await p.locator(".bukuTunggu").click();
  const buku = p.getByRole("dialog", { name: "Buku Kata" });
  await expect(buku.locator(".majuBuku")).toHaveText(`B2: 1 dari ${kos.jumlah.B2}C1: 2 dari ${kos.jumlah.C1}C2: 3 dari ${kos.jumlah.C2}`);
  await buku.getByRole("button", { name: "C1", exact: true }).click();
  await expect(buku.locator(".barisKata b")).toHaveText(["resilient", "avid"]);
  await expect(buku.locator(".majuBuku")).toHaveText(`C1: 2 dari ${kos.jumlah.C1}`);
  await buku.getByRole("button", { name: "Semua", exact: true }).click();
  await expect(buku.locator(".barisKata")).toHaveCount(7);
  await buku.getByRole("button", { name: "Salin semua" }).click();
  const teks = await p.evaluate(() => (window as unknown as { __salin: string }).__salin);
  expect(teks).toContain("meticulous (C2) = sangat teliti\n  She is meticulous about her work.\n  Dia sangat teliti dalam pekerjaannya.");
  expect(teks).toContain("house = rumah");
  await buku.getByRole("button", { name: "Buka kartu meticulous" }).click();
  const kartu = p.getByRole("dialog", { name: "Kartu meticulous" });
  for (const t of ["C2", "muh-TIK-yuh-lus", "sangat teliti", "She is meticulous about her work.", "Dia sangat teliti dalam pekerjaannya."]) await expect(kartu.getByText(t, { exact: true })).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(kartu).toHaveCount(0);
  await expect(buku).toBeVisible();
  await buku.getByRole("button", { name: "Latihan 1 menit" }).click();
  const latihan = p.getByRole("dialog", { name: "Latihan 1 menit" });
  for (let i = 0; i < 5; i++) {
    const kata = (await latihan.locator(".kataKartu b").textContent())!;
    const benar = kos.cari(kata)!.arti;
    const pilihan = latihan.locator(".pilihArti button");
    await expect(pilihan).toHaveCount(4);
    expect(new Set(await pilihan.allTextContents()).size).toBe(4);
    if (i === 1) {
      // Jawaban salah membuka kartunya, lalu lanjut.
      await pilihan.filter({ hasNotText: benar }).first().click();
      await expect(latihan.locator(".kertasKartu")).toContainText(benar);
      await latihan.getByRole("button", { name: "Lanjut" }).click();
    } else await pilihan.getByText(benar, { exact: true }).click();
    if (i < 4) await expect(latihan.locator(".kataKartu b")).not.toHaveText(kata);
  }
  await expect(latihan.locator("h3")).toHaveText("4 dari 5 benar");
  await latihan.getByRole("button", { name: "Selesai" }).click();
  await p.keyboard.press("Escape");
  await expect(buku).toHaveCount(0);
});
