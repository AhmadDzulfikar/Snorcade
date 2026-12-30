/**
 * Potret Loteng Gajah dan meja puzzle untuk diperiksa mata. Butuh server mode uji di port 4173.
 *   npx tsx scripts/potret-puzzle.ts FOLDER [ukuran] [tunggu]
 * "tunggu" berarti cukup sampai ruang tunggunya saja.
 */
import { chromium } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { kodeBaru } from "../shared/room";
import { berdiriDi } from "../tests/e2e/bantu";
import { TamuPuzzle } from "./bot-puzzle";

const [folder = "test-results/potret-puzzle", ukuran = "1366x625"] = process.argv.slice(2);
const [width, height] = ukuran.split("x").map(Number) as [number, number];
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ baseURL: "http://localhost:4173", viewport: { width, height } });
const p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message));
const foto = (n: string) => p.screenshot({ path: `${folder}/${width}-${n}.jpg`, type: "jpeg", quality: 84 });
await p.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
const room = kodeBaru();
await p.goto(`/?room=${room}`);
await p.waitForFunction(() => Boolean(window.__kd?.lobby?.aku));
await berdiriDi(p, "puzzle");
await p.waitForTimeout(900);
await foto("0-lobby");
await p.keyboard.press("e", { delay: 60 });
await p.waitForSelector(".tempatKotak");
await p.waitForTimeout(500);
await foto("11-cara");
await p.getByRole("button", { name: "Siap!" }).click();
const tamu = ["Kirana", "Bagas", "Mbak Sari", "Oyen"].map((n) => new TamuPuzzle(room, n, 1.1));
await Promise.all(tamu.map((t) => t.duduk));
tamu[0]!.mau("the-kiss"); tamu[1]!.mau("great-wave"); tamu[2]!.mau("great-wave"); tamu[3]!.mau("childrens-games");
for (const t of tamu) t.bot!.rajin = false;
await p.evaluate(() => window.__puzzle.ruang.atur({ gambar: "childrens-games", jumlah: 500, gaya: "liar", kejutan: true, mode: "garis" }));
await p.waitForTimeout(700);
await p.waitForFunction(() => window.__puzzle.ruang.jumlahAsli?.kunci === window.__puzzle.ruang.kunciPilihan(), null, { timeout: 30_000 });
await p.waitForTimeout(400);
await foto("1-tunggu");
if (process.argv[4] === "tunggu") process.exit(0);
await p.getByRole("button", { name: "TUMPAHKAN" }).click();
await p.waitForFunction(() => Boolean(window.__puzzle?.main?.meja?.siap), null, { timeout: 60_000 });
await p.waitForTimeout(850);
await foto("2-tumpah");
await p.waitForTimeout(2200);
await foto("3-berantakan");
await p.evaluate(() => window.__puzzle.susunSampai(250));
for (const t of tamu) t.bot!.rajin = true;
await p.waitForTimeout(6000);
await foto("4-setengah");
// Lima tangan sekaligus: tunggu sampai minimal tiga orang sedang memegang keping.
for (let i = 0; i < 80; i++) { if (await p.evaluate(() => window.__puzzle.main.meja.daftarOrang().filter((o: { gaya: string }) => o.gaya === "jepit").length >= 3)) break; await p.waitForTimeout(80); }
await foto("5-lima-tangan");
const v = await p.evaluate(() => { const m = window.__puzzle.main.meja; return m.keLayar(m.m.w * 0.08, m.m.h * 0.5) as [number, number]; });
await p.mouse.move(...v);
for (let i = 0; i < 7; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(60); }
await p.waitForTimeout(700);
await foto("6-dekat");
for (const t of tamu) t.bot!.rajin = false;
await p.keyboard.press("0", { delay: 40 });
await p.locator('[data-alat="nampan"]').click();
await p.locator(".tambahNampan").click();
await p.waitForTimeout(200);
await p.locator(".tambahNampan").click();
await p.evaluate(() => { const z = window.__puzzle; const g = [...z.pemain.meja.kelompok.values()].filter((x: { kunci: boolean; isi: number[] }) => !x.kunci && x.isi.length === 1).slice(0, 14).map((x: { id: number }) => x.id); z.pemain.masuk(g, 0); z.main.meja.segarkanKelompok(g); });
await p.waitForTimeout(500);
await p.locator(".bukaNampan").first().click();
await p.waitForTimeout(400);
await foto("7-nampan");
await p.evaluate(() => window.__puzzle.susunSampai(1));
await p.waitForTimeout(900);
await p.evaluate(() => window.__puzzle.susunSampai(0));
await p.waitForTimeout(1500);
await foto("8-cahaya");
await p.waitForTimeout(1500);
await foto("8b-tepuk");
if (!(await p.waitForSelector(".hasilPuzzle", { timeout: 20_000 }).catch(() => null))) { console.log("BELUM SELESAI", JSON.stringify(await p.evaluate(() => { const z = window.__puzzle; return { status: z.status.tahap, sisa: [...z.pemain.meja.kelompok.values()].filter((g: { kunci: boolean }) => !g.kunci).slice(0, 5) }; })), tamu.map((t) => JSON.stringify([...t.bot!.m.meja!.kelompok.values()].filter((g) => !g.kunci).slice(0, 3)))); process.exit(1); }
await p.waitForTimeout(1600);
await foto("9-selesai");
await p.getByRole("button", { name: "Buku rekor" }).click();
await p.waitForTimeout(500);
await foto("10-buku");
for (const t of tamu) t.tutup();
await b.close();
process.exit(0);
