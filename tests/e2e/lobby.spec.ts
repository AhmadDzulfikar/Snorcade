import { type Browser, expect, type Page, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { tampilKode } from "../../shared/room";
import { berdiriDi, kodeAcak, lewatiCara, Tamu } from "./bantu";

const LAPTOP = [[1366, 625], [1440, 780], [1911, 907]] as const;
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

async function buka(browser: Browser, room: string, nama: string, [width, height]: readonly [number, number], cara = true): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await p.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
  if (cara) await lewatiCara(p);
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  return p;
}
/** Benda yang keluar dari layar atau tertutup tombol. */
const masalahLobby = (p: Page) => p.evaluate(() => {
  const hasil: string[] = [];
  const benda = window.__kd.lobby.kotakBenda();
  if (benda.length < 24) hasil.push(`cuma ${benda.length} benda`);
  for (const b of benda) if (b.x < -1 || b.y < -1 || b.x + b.w > innerWidth + 1 || b.y + b.h > innerHeight + 1) hasil.push(`${b.id} terpotong`);
  const tombol = [...document.querySelectorAll<HTMLElement>(".hud button, .hud .kodeLobby, .suaraPojok button")].filter((e) => e.checkVisibility({ checkVisibilityCSS: true }));
  for (const t of tombol) {
    const r = t.getBoundingClientRect();
    for (const b of benda) if (r.left < b.x + b.w && b.x < r.right && r.top < b.y + b.h && b.y < r.bottom) hasil.push(`${t.getAttribute("aria-label") ?? t.textContent} menutupi ${b.id}`);
  }
  if (document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth) hasil.push("halamannya bisa di-scroll");
  return hasil;
});

test.describe("laptop", () => {
  test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Ukuran laptop, dan WebKit di Windows tidak punya GPU");

  test("seluruh lobby kelihatan, tidak ada yang terpotong atau tertutup tombol, sendirian dan berdua", async ({ browser }) => {
    test.setTimeout(90_000);
    for (const u of LAPTOP) {
      const room = kodeAcak();
      const a = await buka(browser, room, "Delf", u);
      await expect(a.locator(".kodeLobby")).toBeVisible();
      await expect(a.locator(".kodeLobby .kodeTeks")).toHaveText(tampilKode(room));
      expect(await masalahLobby(a), `sendirian ${u}`).toEqual([]);
      const b = await buka(browser, room, "Kirana", [500, 400]);
      await expect(a.locator(".kodeLobby")).toBeVisible();
      // Keadaan dengan tombol paling banyak: di depan mesin, dan pasangan di sebelahnya.
      await berdiriDi(a, "gerobak");
      await a.getByRole("button", { name: /^Ambil/ }).click();
      await a.getByRole("button", { name: /^Buket campur/ }).click();
      await berdiriDi(a, "balap");
      await b.waitForFunction(() => window.__kd.lobby.dia !== null);
      await berdiriDi(b, "balap");
      await b.keyboard.press("ArrowLeft");
      await b.keyboard.down("ArrowLeft");
      await b.waitForTimeout(260);
      await b.keyboard.up("ArrowLeft");
      await expect(a.getByRole("button", { name: "Gandeng" })).toBeVisible();
      await expect(a.getByRole("button", { name: /^Main/ })).toBeVisible();
      await expect(a.getByRole("button", { name: /Kasih/ })).toBeVisible();
      await expect(a.getByRole("button", { name: /Simpan/ })).toBeVisible();
      expect(await masalahLobby(a), `berdua ${u}`).toEqual([]);
      // Karakter minimal 9% tinggi layar. Tinggi gambarnya 145 satuan dunia.
      expect(await a.evaluate(() => { const [x] = window.__kd.lobby.kotakBenda().filter((k) => k.id === "sofa"); return (x!.w / 270) * 145 / innerHeight; })).toBeGreaterThan(0.09);
      await a.context().close();
      await b.context().close();
    }
  });

  test("ruang tunggu tanpa scroll, warna kart terlihat pasangan dalam satu detik, dan petunjuknya untuk keyboard", async ({ browser }) => {
    test.setTimeout(90_000);
    for (const u of LAPTOP) {
      const room = kodeAcak();
      const a = await buka(browser, room, "Delf", u, false);
      const b = await buka(browser, room, "Kirana", [1366, 625]);
      for (const p of [a, b]) { await berdiriDi(p, "balap"); await p.getByRole("button", { name: /^Main/ }).click(); }
      // Petunjuk muncul sekali saja, lalu pindah ke tombolnya.
      await expect(a.locator(".panelCara")).toContainText("Space");
      expect(await a.locator(".panelCara").textContent()).not.toMatch(/jempol|geser|sentuh/i);
      await a.getByRole("button", { name: "Siap!" }).click();
      await expect(a.locator(".panelCara")).toHaveCount(0);
      for (const p of [a, b]) await p.waitForFunction(() => window.__garasi && window.__garasi.warna[1]! >= 0, null, { timeout: 20_000 });
      const lebih = await a.evaluate(() => {
        const s = [...document.querySelectorAll<HTMLElement>(".ruangTunggu, .kertasPapan, .isiTunggu, .papanJepit")].filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1).map((e) => `${e.className} ${e.scrollHeight}>${e.clientHeight}`);
        for (const e of document.querySelectorAll<HTMLElement>(".ruangTunggu button, .namaPodium, .papanCatatan, .papanJepit, .suaraPojok button")) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) s.push(`${e.className || e.textContent} terpotong`); }
        return s;
      });
      expect(lebih, `ruang tunggu ${u}`).toEqual([]);
      const mau = (await b.evaluate(() => window.__garasi!.warna[1]!)) === 2 ? 5 : 2;
      // Jamnya dicatat di dalam halaman, jadi lamanya Playwright bekerja tidak ikut terhitung.
      const terlihat = b.evaluate((n) => new Promise<number>((ok) => { const f = () => (window.__garasi!.warna[1] === n ? ok(Date.now()) : setTimeout(f, 10)); f(); }), mau);
      const mulai = await a.evaluate((n) => { const t = Date.now(); (document.querySelector(`[aria-label="Warna kart ${n + 1}"]`) as HTMLElement).click(); return t; }, mau);
      expect((await terlihat) - mulai).toBeLessThan(1_000);
      await a.context().close();
      await b.context().close();
    }
  });
});

test("di HP petunjuknya memakai jari, tanpa nama tombol keyboard", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "Khusus layar sentuh");
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Jempol", look: lookAcak("cewek", () => 0.3) }));
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  await berdiriDi(page, "balap");
  await page.getByRole("button", { name: /^Main/ }).click();
  await expect(page.locator(".panelCara")).toContainText("jempol");
  expect(await page.locator(".panelCara").textContent()).not.toMatch(/Space|A dan D|dengan E/);
  await page.getByRole("button", { name: "Siap!" }).click();
  expect(await page.evaluate(() => { const e = document.querySelector(".ruangTunggu")!; return e.scrollWidth <= e.clientWidth && [...e.querySelectorAll("button")].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }); })).toBe(true);
});

test("foto yang dipajang tetap ada setelah refresh, bisa ditukar dan dihapus, dan tidak pernah lewat jaringan", async ({ page }) => {
  const kirim: string[] = [];
  page.on("request", (r) => { if (r.method() !== "GET" || r.postData()) kirim.push(r.url()); });
  page.on("websocket", (w) => w.on("framesent", (f) => { if (String(f.payload).length > 2_000 || /data:image|base64|blob:/.test(String(f.payload))) kirim.push(String(f.payload).slice(0, 80)); }));
  await page.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => window.__kd?.lobby?.aku);
  const pajang = (id: string, warna: string) => page.evaluate(([id, warna]) => { const k = document.createElement("canvas"); k.width = 400; k.height = 1200; const c = k.getContext("2d")!; c.fillStyle = warna!; c.fillRect(0, 0, 400, 1200); window.__kd.dinding.pajang(id!, k); }, [id, warna]);
  const isi = () => page.evaluate(() => ({ pigura: window.__kd.dinding.pigura.map((x) => x?.id ?? null), semua: window.__kd.dinding.daftar.map((x) => x.id) }));
  // Sepuluh foto: yang tersimpan paling banyak delapan, dan empat pigura berisi yang terbaru.
  for (let i = 0; i < 10; i++) { await pajang(`satu-${i}`, `hsl(${i * 36} 80% 60%)`); await page.waitForTimeout(12); }
  const tadi = await isi();
  expect(tadi.semua).toHaveLength(8);
  expect([...tadi.pigura].sort()).toEqual(["satu-6", "satu-7", "satu-8", "satu-9"]);
  await page.waitForTimeout(700);
  await page.reload();
  await page.waitForFunction(() => window.__kd?.lobby?.aku && window.__kd.dinding.daftar.length > 0);
  expect(await isi()).toEqual(tadi);
  await berdiriDi(page, "dinding-foto");
  await page.getByRole("button", { name: /^Lihat/ }).click();
  await page.getByRole("button", { name: "Pasang foto 1", exact: true }).click();
  const tukar = await isi();
  expect(tukar.pigura[0]).not.toBe(tadi.pigura[0]);
  await page.getByRole("button", { name: "Hapus foto" }).click();
  await page.getByRole("button", { name: "Yakin, hapus" }).click();
  await expect.poll(async () => (await isi()).semua.length).toBe(7);
  await page.waitForTimeout(300);
  await page.reload();
  await page.waitForFunction(() => window.__kd?.lobby?.aku && window.__kd.dinding.daftar.length > 0);
  expect((await isi()).semua).not.toContain(tukar.pigura[0]);
  expect(kirim).toEqual([]);
});

test("masuk room lewat enam ubin: diketik, ditempel, salah, penuh, dan terlalu sering", async ({ browser, page }) => {
  test.setTimeout(60_000);
  const kolom = page.getByLabel("Kode room");
  const kabar = page.locator(".kabarKode");
  const ubin = page.locator(".nampanKode i.isi");
  await page.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Kirana", look: lookAcak("cewek", () => 0.3) }));
  await page.addInitScript(() => localStorage.setItem("kd.room", "ABCDEFGH23"));
  await page.goto("/");
  // Room terakhir dengan kode lama dilupakan.
  await expect(page.getByRole("button", { name: "Balik ke room terakhir" })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("kd.room"))).toBeNull();
  await page.getByRole("button", { name: "Masuk pakai kode" }).click();
  await expect(page.getByRole("button", { name: "Colek katak" })).toHaveAttribute("data-mood", "bangun");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(kabar).toContainText("Isi kodenya");
  // Huruf kecil jadi besar, huruf yang gampang tertukar tidak masuk, dan backspace mundur satu.
  await kolom.pressSequentially("km05oi", { delay: 15 });
  await expect(ubin).toHaveText(["K", "M", "5"]);
  await page.keyboard.press("Backspace");
  await expect(ubin).toHaveText(["K", "M"]);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(kabar).toContainText("6 huruf");
  const tempel = async (p: Page, t: string) => { await p.getByLabel("Kode room").evaluate((e, t) => { (e as HTMLInputElement).value = ""; e.dispatchEvent(new Event("input")); const d = new DataTransfer(); d.setData("text", t); e.dispatchEvent(new ClipboardEvent("paste", { clipboardData: d, bubbles: true, cancelable: true })); }, t); };
  // Ubin keenam terisi: langsung dicek tanpa menekan tombol. Kode yang salah tidak membawa kita ke mana pun, dan tidak membuat room.
  const asing = kodeAcak();
  for (let i = 0; i < 2; i++) { await tempel(page, asing); await expect(kabar).toContainText("nggak ketemu"); }
  expect(new URL(page.url()).searchParams.get("room")).toBeNull();

  const room = kodeAcak();
  const a = await buka(browser, room, "Delf", [500, 400]);
  await kolom.evaluate((e) => { (e as HTMLInputElement).value = ""; e.dispatchEvent(new Event("input")); });
  await kolom.pressSequentially(room.toLowerCase(), { delay: 15 });
  await expect(page.locator(".nampanKode")).toHaveAttribute("data-keadaan", "benar");
  await expect(a.locator(".status")).toHaveText("Berdua", { timeout: 15_000 });
  expect(new URL(page.url()).searchParams.get("room")).toBe(room);

  // Orang ketujuh diberi tahu sebelum masuk. Yang sudah punya tempat tetap bisa balik lagi.
  const tamu = await Promise.all(["Cicak", "Domba", "Elang", "Flamingo"].map((n) => Tamu.baru(room, n)));
  const c = await (await browser.newContext({ baseURL: "http://localhost:4173" })).newPage();
  await c.goto("/");
  await c.getByRole("button", { name: "Masuk pakai kode" }).click();
  await tempel(c, `Main bareng yuk di Sepermainan! http://localhost:4173/?room=${room}`);
  await expect(c.locator(".kabarKode")).toContainText("sudah penuh, isinya 6 orang");
  await a.goto("/");
  await a.getByRole("button", { name: "Masuk pakai kode" }).click();
  await tempel(a, ` ${tampilKode(room).toLowerCase()} `);
  await expect(a.locator(".status")).toHaveText("Berenam", { timeout: 15_000 });
  for (const t of tamu) t.pergi();
  // Menebak terus: ditahan sebentar.
  for (let i = 0; i < 14 && !(await c.locator(".kabarKode").textContent())!.includes("Pelan-pelan"); i++) { await tempel(c, kodeAcak()); await expect(c.locator(".nampanKode")).toHaveAttribute("data-keadaan", "salah"); }
  await expect(c.locator(".kabarKode")).toContainText("Pelan-pelan");
});

test("bunga: diambil dengan angka, dikasih dengan F, bertukar, lalu disimpan, dan semua layar sepakat", async ({ browser }) => {
  const room = kodeAcak();
  const a = await buka(browser, room, "Delf", [1366, 625]);
  const b = await buka(browser, room, "Kirana", [500, 400]);
  const c = await Tamu.baru(room, "Oyen");
  await a.waitForFunction(() => window.__kd.lobby.dia !== null);
  await berdiriDi(a, "gerobak");
  await expect(a.getByRole("button", { name: /^Ambil/ })).toBeVisible();
  await a.keyboard.press("e");
  await expect(a.getByRole("dialog", { name: "Gerobak Bunga" })).toBeVisible();
  await a.keyboard.press("ArrowRight");
  await expect(a.getByRole("button", { name: /^Tulip/ })).toBeFocused();
  await a.keyboard.press("3");
  await expect(a.getByRole("dialog")).toHaveCount(0);
  const pegang = () => c.dapat("barang").at(-1)?.pegang.slice(0, 3);
  await expect.poll(pegang).toEqual(["matahari", null, null]);
  // Berdiri bersebelahan, jauh dari orang ketiga.
  await a.evaluate(() => window.__kd.lobby.aku.pindah(500, 640, "kanan", false));
  await b.evaluate(() => window.__kd.lobby.aku.pindah(590, 640, "kiri", false));
  // Ditahan sebentar, karena tekanan yang lebih singkat dari satu frame tidak pernah menjadi langkah.
  for (const p of [a, b]) await p.keyboard.press("ArrowUp", { delay: 160 });
  await expect(a.getByRole("button", { name: /Kasih Kirana/ })).toBeVisible();
  // Server menilai jaraknya dari posisi yang sudah sampai ke sana.
  await expect.poll(() => [[0, 500], [1, 590]].every(([s, x]) => c.dapat("gerak").some((m) => m.dari === s && Math.abs(m.x - x!) < 40))).toBe(true);
  await a.keyboard.press("f");
  await expect(b.getByRole("button", { name: /Terima/ })).toBeVisible();
  await b.keyboard.press("f");
  await expect.poll(pegang).toEqual([null, "matahari", null]);
  // Orang ketiga bisa menerima kabarnya lebih dulu daripada layar B sendiri.
  await expect(b.getByRole("button", { name: /Simpan/ })).toBeVisible();
  await b.keyboard.press("x");
  await expect.poll(pegang).toEqual([null, null, null]);
  expect(c.dapat("simpan")).toHaveLength(1);
  // Kata "buang" tidak pernah muncul di layar.
  for (const p of [a, b]) { await expect(p.getByRole("button", { name: /Simpan/ })).toHaveCount(0); expect(await p.locator("body").textContent()).not.toMatch(/buang/i); }
  c.pergi();
});

test("tiga orang: papan skor per baris, mesin yang penuh menyebut pemakainya, dan nama ruangan ikut berubah", async ({ browser }) => {
  const room = kodeAcak();
  const a = await buka(browser, room, "Delf", [1366, 625]);
  const [b, c] = [await Tamu.baru(room, "Kirana"), await Tamu.baru(room, "Oyen")];
  await expect(a.locator(".status")).toHaveText("Bertiga");
  await berdiriDi(a, "papan-skor");
  await a.getByRole("button", { name: /^Skor/ }).click();
  await expect(a.locator(".skorRamai li")).toHaveCount(3);
  await a.keyboard.press("Escape");
  for (const x of [b, c]) x.kirim({ t: "mesin", id: "balap" });
  await berdiriDi(a, "balap");
  await expect(a.locator(".penunjuk")).toHaveText("Lagi dipakai Kirana dan Oyen");
  await a.keyboard.press("e");
  await expect(a.locator(".kabar")).toHaveText("Lagi dipakai Kirana dan Oyen");
  await expect(a.locator(".ruangTunggu")).toHaveCount(0);
  c.kirim({ t: "mesin", id: null });
  await expect(a.getByRole("button", { name: /^Main/ })).toBeVisible();
  for (const x of [b, c]) x.pergi();
});
