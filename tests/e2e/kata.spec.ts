import { type Browser, devices, expect, type Page, test } from "@playwright/test";
import { gabungPilihan, type ModeKata } from "../../shared/adu-kata/jaringan";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, lewatiCara } from "./bantu";

/** Project HP mewariskan layar sentuh ke semua jendela baru, jadi laptopnya harus disebut jelas. */
const LAPTOP_ASLI = (b: Browser) => ({ hasTouch: false, isMobile: false, userAgent: devices[b.browserType().name() === "webkit" ? "Desktop Safari" : "Desktop Chrome"]!.userAgent });
const LAPTOP = [[1366, 625], [1440, 780], [1920, 910]] as const;
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

/** `opsi` disimpan sebagai pilihan terakhir, jadi ruang tunggunya langsung terbuka di mode itu. */
async function buka(browser: Browser, room: string, nama: string, [width, height]: readonly [number, number], o: Partial<{ mode: ModeKata; lawan: number; tingkat: number; tanpaWaktu: boolean }> = {}, tenang = false): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width, height }, deviceScaleFactor: 1, ...LAPTOP_ASLI(browser), reducedMotion: tenang ? "reduce" : "no-preference" })).newPage();
  await p.addInitScript(([v, opsi]) => { try { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v!); localStorage.setItem("kd.mesin2.kata", opsi!); } catch { /* about:blank */ } }, [JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }), JSON.stringify({ opsi: gabungPilihan({ mode: "bot", lawan: 0, tingkat: 0, tanpaWaktu: false, ...o }), bawaan: 3 })]);
  await lewatiCara(p);
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku, null, { timeout: 30_000 });
  return p;
}
async function keMesin(p: Page) {
  await berdiriDi(p, "kata");
  await p.getByRole("button", { name: /^Main/ }).click();
  await expect(p.locator(".ruangTunggu.di-kata")).toBeVisible();
}
const susun = (p: Page, ronde = 1) => p.waitForFunction((r) => { const k = window.__kata; return k?.p?.fase === "susun" && k.p.k.ronde >= r && !document.querySelector(".tiraiKatak") && !document.querySelector(".terkunciKata"); }, ronde, { timeout: 40_000 });
/** Kata terbaik dari papan kita sendiri, belum dikirim. */
const terbaik = (p: Page) => p.evaluate(async () => { const { p: x, otak, kendali } = window.__kata!; const s = x!.k.pemain[kendali.aku]!; return (await otak.terbaik(s.papan, s.dipakai))!; });
/** Q di keyboard berarti ubin Qu, jadi U sesudahnya boleh diketik atau tidak. */
async function ketik(p: Page, kata: string) { await p.keyboard.type(kata); await expect(p.locator(".papanKata")).toHaveClass(/sah/); }
const tersusun = (p: Page) => p.locator(".barisHuruf").evaluate((e) => [...e.querySelectorAll(".hurufKata")].map((x) => x.textContent!.toLowerCase()).join(""));
const terpotong = (p: Page) => p.evaluate(() => {
  const hasil: string[] = [];
  if (document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth) hasil.push("halamannya bisa di-scroll");
  const semua = [...document.querySelectorAll<HTMLElement>(".aduKata .ubin, .aduKata .tombol, .papanKata, .barDarah, .layarGame > .ikon, .pasukan > *, .suaraPojok button")].filter((e) => e.checkVisibility());
  for (const e of semua) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) hasil.push(`${e.className} ${e.textContent?.slice(0, 20)} terpotong ${Math.round(r.top)} ${Math.round(r.bottom)}`); }
  const tekan = [...document.querySelectorAll<HTMLElement>(".aduKata .ubin, .mejaKata .tombol, .layarGame > .ikon, .suaraPojok button, .papanKata, .barDarah")].filter((e) => e.checkVisibility()).map((e) => ({ e, r: e.getBoundingClientRect() }));
  for (const a of tekan) for (const b of tekan) if (a !== b && !a.e.contains(b.e) && !b.e.contains(a.e) && a.r.left < b.r.right - 3 && b.r.left < a.r.right - 3 && a.r.top < b.r.bottom - 3 && b.r.top < a.r.bottom - 3) hasil.push(`${a.e.className} menutupi ${b.e.className}`);
  return [...new Set(hasil)];
});

test.describe("laptop", () => {
  test.skip(({ browserName, hasTouch }) => browserName === "chromium" && !!hasTouch, "Khusus laptop");

  test("muat tanpa scroll, papan kata tidak pernah berubah tinggi, dan artinya terbaca", async ({ browser }) => {
    test.setTimeout(150_000);
    for (const u of LAPTOP) {
      const p = await buka(browser, kodeAcak(), "Delf", u, { lawan: 4, tanpaWaktu: true });
      await keMesin(p);
      expect(await p.evaluate(() => [...document.querySelectorAll<HTMLElement>(".ruangTunggu, .kertasPapan, .isiTunggu")].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => `${e.className} ${e.scrollHeight}>${e.clientHeight}`)), `ruang tunggu ${u}`).toEqual([]);
      await p.locator(".tombolKoin").click();
      await susun(p);
      await p.waitForTimeout(900);
      expect(await terpotong(p), `kosong ${u}`).toEqual([]);
      expect(await p.locator(".ubin").first().evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(55);
      const tinggi = () => p.locator(".papanKata").evaluate((e) => (e as HTMLElement).offsetHeight);
      const awal = await tinggi();
      await ketik(p, await terbaik(p));
      await expect(p.locator(".barisArti")).not.toHaveText("");
      const gaya = await p.locator(".barisArti").evaluate((e) => ({ besar: parseFloat(getComputedStyle(e).fontSize), warna: getComputedStyle(e).color, gerak: getComputedStyle(e).animationName }));
      expect(gaya.besar).toBeGreaterThanOrEqual(14);
      expect(gaya.besar).toBeLessThanOrEqual(16);
      expect(gaya.gerak).toBe("none");
      expect(await tinggi()).toBe(awal);
      // Semua 16 huruf dipakai: mengecil, tidak turun baris.
      await p.keyboard.press("Escape");
      for (const e of await p.locator(".ubin").all()) await e.dispatchEvent("click", { detail: 0 });
      expect(await tinggi()).toBe(awal);
      await p.waitForTimeout(400);
      expect(await p.locator(".barisHuruf").evaluate((e) => new Set([...e.children].map((x) => Math.round(x.getBoundingClientRect().top))).size)).toBe(1);
      expect(await terpotong(p), `penuh ${u}`).toEqual([]);
      await p.context().close();
    }
  });

  test("mengetik cepat selalu memilih kotak yang benar, dan tidak memicu pintasan lain", async ({ browser }) => {
    test.setTimeout(90_000);
    const p = await buka(browser, kodeAcak(), "Delf", LAPTOP[0], { tanpaWaktu: true });
    await keMesin(p);
    await p.locator(".tombolKoin").click();
    await susun(p);
    const bisu = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /suara|bisu|audio/.test(k))));
    const tadi = await bisu();
    // M, C, dan G biasanya pintasan di lobby. Di sini semuanya cuma huruf.
    for (let n = 0; n < 6; n++) {
      const urut = await p.evaluate((n) => { const papan = window.__kata!.p!.k.pemain[0]!.papan; return papan.map((u, i) => ({ u, i })).sort((a, b) => ((a.i * 7 + n * 5) % 16) - ((b.i * 7 + n * 5) % 16)).slice(0, 9).map((x) => x.u.huruf); }, n);
      await p.keyboard.type([...urut, "m", "c", "g"].map((x) => (x === "qu" ? "q" : x)).join(""), { delay: 0 });
      const isi = await tersusun(p);
      expect(isi.startsWith(urut.join("")), `${isi} harus diawali ${urut.join("")}`).toBe(true);
      // Tiap kotak cuma terpakai sekali.
      const cocok = await p.evaluate(() => { const e = [...document.querySelectorAll(".barisHuruf .hurufKata")].length; return e === document.querySelectorAll(".ubin.terpilih").length; });
      expect(cocok).toBe(true);
      await p.keyboard.press("Backspace");
      expect((await tersusun(p)).length).toBeLessThan(isi.length);
      await p.keyboard.press("Escape");
      expect(await tersusun(p)).toBe("");
    }
    await expect(p.locator(".panel")).toHaveCount(0);
    expect(await bisu()).toBe(tadi);
    // Kata yang tidak sah tidak bisa dikirim, dan tidak dihukum.
    await p.keyboard.press("Enter");
    expect(await p.evaluate(() => window.__kata!.p!.siap[0])).toBe(false);
  });

  test("satu pertarungan lawan bot sampai selesai: kata lawan berarti, tidak tertutup efek, lalu Buku Kata terisi", async ({ browser }) => {
    test.setTimeout(150_000);
    const p = await buka(browser, kodeAcak(), "Delf", LAPTOP[0], { tanpaWaktu: true });
    const rusak: string[] = [];
    p.on("pageerror", (e) => rusak.push(e.message));
    await keMesin(p);
    await p.locator(".tombolKoin").click();
    let ronde = 0;
    for (; ronde < 20 && !(await p.locator(".layarAkhir").isVisible()); ronde++) {
      const lanjut = await Promise.race([susun(p, ronde + 1).then(() => true), p.locator(".layarAkhir").waitFor({ timeout: 40_000 }).then(() => false)]);
      if (!lanjut) break;
      await ketik(p, await terbaik(p));
      await p.keyboard.press("Enter");
      await expect(p.locator(".papanAdu.sisiKa")).toBeVisible({ timeout: 30_000 });
      const adu = await p.evaluate(() => {
        const z = (q: string) => Number(getComputedStyle(document.querySelector(q)!).zIndex);
        const d = [...document.querySelectorAll<HTMLElement>(".papanAdu .kataAdu")].map((e) => ({ kata: e.querySelector("b")!.textContent!, arti: e.querySelector("span")!.textContent!, r: e.getBoundingClientRect() }));
        return { diAtas: z(".papanAdu") > z(".lapisEfek") && z(".papanAdu") > z(".balonLawan"), d: d.map((x) => [x.kata, x.arti]), muat: d.every((x) => x.r.left >= 0 && x.r.right <= innerWidth && x.r.top >= 0) };
      });
      expect(adu.diAtas).toBe(true);
      expect(adu.muat).toBe(true);
      for (const [kata, arti] of adu.d) if (kata !== "...") expect(arti, kata).not.toBe("");
      if (ronde > 0) await p.keyboard.press("Space");
    }
    await expect(p.locator(".layarAkhir")).toBeVisible();
    expect(ronde).toBeGreaterThan(1);
    await expect(p.locator(".kataBesar")).not.toHaveText("...");
    await expect(p.locator(".artiBesar")).not.toHaveText("");
    for (const t of ["Main lagi", "Balik ke lobby"]) await expect(p.getByRole("button", { name: t })).toBeVisible();
    await p.locator(".layarAkhir").getByRole("button", { name: "Buku Kata" }).click();
    const buku = p.getByRole("dialog", { name: "Buku Kata" });
    await expect(buku.locator(".barisKata").first()).toBeVisible();
    const pertama = (await buku.locator(".barisKata b").first().textContent())!;
    await buku.getByRole("button", { name: `Simpan ${pertama}` }).click();
    await buku.getByRole("button", { name: "Berbintang" }).click();
    await expect(buku.locator(".barisKata")).toHaveCount(1);
    await buku.getByRole("button", { name: "Berbintang" }).click();
    await buku.getByLabel("Cari kata atau arti").fill(pertama);
    await expect(buku.locator(".barisKata b").first()).toHaveText(pertama);
    await p.keyboard.press("Escape");
    await expect(buku).toHaveCount(0);
    await p.getByRole("button", { name: "Main lagi" }).click();
    await susun(p);
    expect(rusak).toEqual([]);
  });

  test("dua laptop: kata lawan rahasia, putus dan refresh kembali ke papan yang sama, dan skornya masuk papan", async ({ browser }) => {
    test.setTimeout(240_000);
    const room = kodeAcak();
    const a = await buka(browser, room, "Ayam", LAPTOP[0], { mode: "pasangan" });
    const b = await buka(browser, room, "Bebek", LAPTOP[0], { mode: "pasangan" });
    const masukB: string[] = [];
    b.on("websocket", (w) => w.on("framereceived", (f) => masukB.push(String(f.payload))));
    for (const p of [a, b]) await keMesin(p);
    await b.reload();
    await b.waitForFunction(() => window.__kd?.lobby?.aku, null, { timeout: 30_000 });
    if (!(await b.locator(".ruangTunggu.di-kata").isVisible())) await keMesin(b);
    for (const p of [a, b]) await p.getByRole("button", { name: "Masukin koin" }).click();
    for (const p of [a, b]) await susun(p);
    const papan = (p: Page) => p.evaluate(() => window.__kata!.p!.k.pemain[window.__kata!.kendali.aku]!.papan.map((u) => `${u.huruf}${u.id}`));
    expect((await papan(a)).map((x) => x.replace(/\d+/, ""))).toEqual((await papan(b)).map((x) => x.replace(/\d+/, "")));
    // A mengirim. Di B tidak ada satu pun pesan yang memuat hurufnya.
    masukB.length = 0;
    const kataA = await terbaik(a);
    await ketik(a, kataA);
    await a.keyboard.press("Enter");
    await expect.poll(() => b.evaluate(() => window.__kata!.p!.siap[window.__kata!.kendali.aku === 0 ? 1 : 0])).toBe(true);
    await b.waitForTimeout(600);
    expect(masukB.length).toBeGreaterThan(0);
    expect(masukB.join("\n")).not.toContain(JSON.stringify([...kataA]));
    expect(masukB.join("\n")).not.toMatch(/"huruf":\[/);
    // B refresh di tengah ronde.
    const [tadi, batas] = [await papan(b), await b.evaluate(() => window.__kata!.p!.batas[window.__kata!.kendali.aku]!)];
    await b.reload();
    await susun(b);
    expect(await papan(b)).toEqual(tadi);
    const batasBaru = await b.evaluate(() => window.__kata!.p!.batas[window.__kata!.kendali.aku]!);
    expect(batasBaru).toBeGreaterThanOrEqual(batas - 50);
    expect(batasBaru - batas).toBeLessThan(25_000);
    // Lalu koneksinya putus sebentar: A diberi tahu, waktunya dijeda.
    await b.evaluate(() => window.__kd.net.putusSebentar(2500));
    await expect(a.locator(".pitaJeda")).toContainText("terputus");
    await expect(a.locator(".pitaJeda")).toBeHidden({ timeout: 15_000 });
    expect(await papan(b)).toEqual(tadi);
    // A selalu kata terbaik, B kata tiga huruf, sampai selesai.
    for (let r = 1; r < 25; r++) {
      const akhir = await Promise.race([b.locator(".layarAkhir").waitFor({ timeout: 60_000 }).then(() => true), susun(b, r).then(() => false)]);
      if (akhir) break;
      if (r > 1) { await susun(a, r); await ketik(a, await terbaik(a)); await a.keyboard.press("Enter"); }
      const pendek = await b.evaluate(() => { const { p: x, otak, kendali } = window.__kata!; const s = x!.k.pemain[kendali.aku]!; const ada = s.papan.filter((u) => !u.kunci && u.huruf.length === 1 && u.huruf !== "?").map((u) => u.huruf); for (const i of ada.keys()) for (const j of ada.keys()) for (const k of ada.keys()) { const t = ada[i]! + ada[j]! + ada[k]!; if (i !== j && j !== k && i !== k && otak.kamus.ada(t) && !s.dipakai.includes(t)) return t; } return null; });
      if (pendek) await ketik(b, pendek);
      if (pendek) await b.keyboard.press("Enter"); else await b.keyboard.press("Tab");
      for (const p of [a, b]) { await expect(p.locator(".papanAdu.sisiKa")).toBeVisible({ timeout: 30_000 }); await p.keyboard.press("Space"); }
    }
    for (const p of [a, b]) await expect(p.locator(".layarAkhir")).toBeVisible({ timeout: 30_000 });
    await expect(a.locator(".kiriAkhir h2")).toHaveText("Kamu menang!");
    await expect(b.locator(".kiriAkhir h2")).toHaveText("Ayam menang");
    await expect(b.locator(".kataBesar")).not.toHaveText("...");
    await a.getByRole("button", { name: "Balik ke lobby" }).click();
    await berdiriDi(a, "papan-skor");
    await a.getByRole("button", { name: /^Skor/ }).click();
    await expect(a.locator(".skor")).toContainText("1Ayam menang");
    await expect(a.locator(".skor")).toContainText("0Bebek menang");
  });

  test("berdua lawan bos: kerusakannya digabung, dan kata bosnya sama di dua laptop", async ({ browser }) => {
    test.setTimeout(120_000);
    const room = kodeAcak();
    const a = await buka(browser, room, "Ayam", LAPTOP[0], { mode: "bos" });
    const b = await buka(browser, room, "Bebek", LAPTOP[1], { mode: "bos" });
    for (const p of [a, b]) await keMesin(p);
    for (const p of [a, b]) await p.getByRole("button", { name: "Masukin koin" }).click();
    for (const p of [a, b]) await susun(p);
    await b.waitForTimeout(1_200);
    for (const p of [a, b]) expect(await terpotong(p)).toEqual([]);
    for (const p of [a, b]) { await ketik(p, await terbaik(p)); await p.keyboard.press("Enter"); }
    for (const p of [a, b]) await susun(p, 2);
    const hasil = await Promise.all([a, b].map((p) => p.evaluate(() => ({ darah: window.__kata!.p!.k.sisi.map((s) => s.darah), kata: window.__kata!.catatan.map((x) => x.kata).sort() }))));
    expect(hasil[0]).toEqual(hasil[1]);
    expect(hasil[0]!.kata.length).toBe(3);
    expect(hasil[0]!.darah[1]).toBeLessThan(260);
    expect(hasil[0]!.darah[0]).toBeLessThan(170);
  });

  test("buka dan tutup 20 kali tanpa memori yang terus bertambah @berat", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "Ukuran memori hanya ada di Chromium");
    test.setTimeout(240_000);
    const p = await buka(browser, kodeAcak(), "Delf", LAPTOP[0], { tanpaWaktu: true }, true);
    const cdp = await p.context().newCDPSession(p);
    const ukur = async () => { await p.waitForTimeout(300); await cdp.send("HeapProfiler.collectGarbage"); await cdp.send("HeapProfiler.collectGarbage"); const m = await cdp.send("Runtime.getHeapUsage"); const d = await cdp.send("Memory.getDOMCounters"); return { heap: m.usedSize / 1e6, node: d.nodes, dengar: d.jsEventListeners }; };
    await cdp.send("Performance.enable");
    const catatan: Awaited<ReturnType<typeof ukur>>[] = [];
    await keMesin(p);
    for (let i = 1; i <= 20; i++) {
      await p.locator(".tombolKoin").click();
      await susun(p);
      await p.keyboard.type("mcgaeiou");
      await p.getByRole("button", { name: "Keluar dari permainan" }).click();
      await expect(p.locator(".aduKata")).toHaveCount(0);
      if (i % 5 === 0) catatan.push(await ukur());
    }
    console.log(catatan.map((c) => `${c.heap.toFixed(1)} MB, ${c.node} elemen, ${c.dengar} pendengar`).join(" | "));
    expect(catatan[3]!.heap - catatan[0]!.heap).toBeLessThan(5);
    expect(catatan[3]!.node - catatan[0]!.node).toBeLessThan(600);
    expect(p.workers().length).toBeLessThanOrEqual(1);
  });
});

test("dari HP kataknya menggeleng, dan pasangannya diberi tahu sebelum memasukkan koin", async ({ browser, page, hasTouch, browserName }) => {
  test.skip(!hasTouch, "Khusus layar sentuh");
  const room = kodeAcak();
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Jempol", look: lookAcak("cewek", () => 0.3) }));
  await page.goto(`/?room=${room}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  await berdiriDi(page, "kata");
  await page.getByRole("button", { name: /^Main/ }).click();
  await expect(page.getByText("Adu Kata lebih enak di laptop, soalnya ngetik.")).toBeVisible();
  await expect(page.locator(".ruangTunggu")).toHaveCount(0);
  if (browserName !== "chromium") return;
  const a = await buka(browser, room, "Delf", LAPTOP[0], { mode: "pasangan" });
  await expect(a.locator(".status")).toHaveText("Bareng Jempol");
  await keMesin(a);
  await expect(a.locator(".ketMode")).toContainText("lagi pakai HP");
  await expect(a.locator(".tombolKoin")).toBeDisabled();
});
