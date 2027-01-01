import { type Browser, expect, type Page, test } from "@playwright/test";
import type { Kubah } from "../../shared/kubah/aturan";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "./bantu";

test.skip(({ browserName, hasTouch }) => browserName !== "chromium" || !!hasTouch, "Dicek di Chromium laptop");
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

async function masuk(browser: Browser, room: string, nama: string, i: number): Promise<Page> {
  const p = await (await browser.newContext({ baseURL: "http://localhost:4173", viewport: { width: 1000, height: 520 }, deviceScaleFactor: 1, reducedMotion: "reduce" })).newPage();
  await p.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: nama, look: lookAcak(i % 2 ? "cewek" : "cowok", () => 0.2 + i * 0.25) }));
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  await berdiriDi(p, "kubah");
  await expect(p.getByRole("button", { name: /^Masuk/ })).toBeVisible();
  await p.keyboard.press("e");
  await p.waitForFunction(() => Boolean(window.__kubah?.panggung.r?.aku), null, { timeout: 25_000 });
  return p;
}
const aksi = (t: Tamu, isi: object) => t.kirim({ t: "game", tipe: "aksi", isi });
const keadaan = (t: Tamu) => t.dapat("game").filter((m) => m.tipe === "keadaan").at(-1)!.isi as Kubah;

test("semua orang di room masuk: dua orang makan, dua pasang berdansa bersamaan, dan semuanya sama di setiap layar", async ({ browser }) => {
  test.setTimeout(120_000);
  const room = kodeAcak();
  const a = await masuk(browser, room, "Delf", 0);
  const b = await masuk(browser, room, "Dia", 1);
  const t: Tamu[] = [];
  for (const n of ["Kai", "Zhafif", "Kirana", "Oyen"]) { const x = await Tamu.baru(room, n); x.kirim({ t: "mesin", id: "kubah" }); t.push(x); }
  for (const p of [a, b]) await p.waitForFunction(() => window.__kubah!.panggung.r.lain.size === 5);
  // Kai dan Zhafif makan. Delf mengajak Dia lewat layar: berdiri di dekatnya, tekan E, dan Dia menerima.
  aksi(t[0]!, { j: "duduk", di: "meja0" }); aksi(t[1]!, { j: "duduk", di: "meja1" });
  aksi(t[0]!, { j: "kartu", tumpukan: 1 });
  await a.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(440, 600, "kanan", false));
  await b.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(512, 600, "kiri", false));
  for (const p of [a, b]) await p.keyboard.press("ArrowDown", { delay: 160 });
  await expect(a.getByRole("button", { name: /^Ajak dansa/ })).toBeVisible();
  await a.keyboard.press("e");
  await a.getByRole("dialog", { name: "Ajak Dia dansa?" }).getByRole("button", { name: /^Dansa santai/ }).click();
  await expect(b.locator(".tanyaKubah")).toContainText("Delf ngajak dansa santai");
  await b.getByRole("button", { name: "Ayo!" }).click();
  // Setiap orang punya sambungannya sendiri, jadi urutannya hanya pasti kalau ditunggu. Di layar sungguhan tombolnya pun baru muncul setelah ajakannya sampai.
  await expect.poll(() => keadaan(t[3]!).lantai.map((d) => d.orang)).toEqual([[0, 1]]);
  aksi(t[2]!, { j: "ajakDansa", santai: false, ke: 5 });
  await expect.poll(() => keadaan(t[3]!).ajakDansa?.dari).toBe(4);
  aksi(t[3]!, { j: "jawabDansa", v: true });
  await expect.poll(() => keadaan(t[0]!).lantai.map((d) => d.orang)).toEqual([[0, 1], [4, 5]]);
  // Pasangan lain berpanah, tapi panahnya hanya muncul di layar mereka sendiri.
  for (const p of [a, b]) await expect(p.locator(".panahDansa")).toBeHidden();
  // Dua layar menggambar dua pasang di tempat yang sama, dan tidak bertumpuk.
  await a.waitForTimeout(1_200);
  const letak = (p: Page) => p.evaluate(() => { const { r } = window.__kubah!.panggung; return [0, 1, 4, 5].map((i) => { const x = r.avatar(i as 0)!; return Math.round(x.x); }); });
  const [x, y] = [await letak(a), await letak(b)];
  x.forEach((v, i) => expect(Math.abs(v - y[i]!)).toBeLessThan(60));
  expect(Math.min(...[x[2]!, x[3]!]) - Math.max(...[x[0]!, x[1]!])).toBeGreaterThan(40);
  // Isi Kartu Ngobrol tidak sampai ke yang berdansa.
  for (const p of [a, b]) await expect(p.locator(".kartuNgobrol")).toBeHidden();
  expect(keadaan(t[1]!).kartu).not.toBeNull();
  expect(keadaan(t[3]!).kartu).toBeNull();
  for (const x of t) x.pergi();
});

test("pesan dalam botol: pilih penerimanya dulu, dan hanya dia yang bisa membacanya", async ({ browser }) => {
  test.setTimeout(90_000);
  const room = kodeAcak();
  const a = await masuk(browser, room, "Delf", 0);
  const [b, c] = [await Tamu.baru(room, "Kirana"), await Tamu.baru(room, "Oyen")];
  for (const x of [b, c]) x.kirim({ t: "mesin", id: "kubah" });
  await a.waitForFunction(() => window.__kubah!.panggung.r.lain.size === 2);
  await a.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(150, 690, "atas", false));
  await expect(a.getByRole("button", { name: /^Tulis/ })).toBeVisible();
  await a.keyboard.press("e");
  await a.getByRole("dialog", { name: "Buat siapa?" }).getByRole("button", { name: "Oyen" }).click();
  await a.getByRole("textbox").fill("Ini buat Oyen aja");
  await a.getByRole("button", { name: /Gulung/ }).click();
  await expect.poll(() => c.dapat("game").filter((m) => m.tipe === "jadi").map((m) => m.isi)).toContainEqual({ j: "botol", teks: "Ini buat Oyen aja", dari: 0 });
  expect(JSON.stringify(b.masuk)).not.toContain("Ini buat Oyen aja");
  // Tiga orang berdoa bersamaan: balonnya bersusun, dan fotonya tidak tertutup.
  await a.evaluate(() => window.__kubah!.panggung.r.aku!.pindah(700, 356, "atas", false));
  for (const x of [b, c]) { x.kirim({ t: "gerak", x: 760, y: 356, arah: "atas", jalan: false, at: 1 }); aksi(x, { j: "ucap", f: 0 }); }
  await a.evaluate(() => window.__kd.net.kirim({ t: "game", tipe: "aksi", isi: { j: "ucap", f: 0 } }));
  await expect(a.locator(".ucapKubah")).toHaveCount(3);
  await a.waitForTimeout(1_500);
  const bertumpuk = await a.evaluate(() => {
    const kotak = [...document.querySelectorAll(".ucapKubah")].map((e) => e.getBoundingClientRect());
    const f = window.__kubah!.panggung.letakUcap(0)!.foto;
    const kena = (p: { left: number; right: number; top: number; bottom: number }, q: { left: number; right: number; top: number; bottom: number }) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;
    return { foto: kotak.some((k) => kena(k, { left: f.kiri, right: f.kanan, top: f.atas, bottom: f.bawah })), sesama: kotak.some((k, i) => kotak.slice(i + 1).some((l) => kena(k, l))) };
  });
  expect(bertumpuk).toEqual({ foto: false, sesama: false });
  for (const x of [b, c]) x.pergi();
});
