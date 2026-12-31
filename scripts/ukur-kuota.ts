/**
 * Menghitung pesan yang benar-benar dikirim satu orang ke server, lalu mengubahnya jadi pemakaian kuota gratis.
 *   npx tsx scripts/ukur-kuota.ts [berdua|berenam|puzzle|semua] [KELUARAN.json]
 * Tiap bagian sekitar satu sampai dua menit, dan hasilnya digabung ke file yang sama.
 * Butuh server mode uji di port 4173. 20 pesan WebSocket masuk dihitung satu permintaan, pesan keluar server gratis.
 */
import { execSync, spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "../tests/e2e/bantu";

const [bagian = "semua", keluar = "docs/visual/rame-rame/kuota.json"] = process.argv.slice(2);
const perlu = (x: string) => bagian === "semua" || bagian === x;
const DETIK = 20;
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const hasil: Record<string, { pesanPerDetik: number; orang: number; permintaanPerJam: number; jamPerHari: number }> = {};

async function buka(room: string) {
  const p = await (await b.newContext({ viewport: { width: 1200, height: 620 } })).newPage();
  await p.addInitScript((v) => { localStorage.setItem("kd.profil", v); for (const id of ["balap", "kata", "puzzle"]) localStorage.setItem(`kd.cara.${id}`, "1"); }, JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await p.goto(`http://localhost:4173/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  return p;
}
const bot = (room: string, n: number) => spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/bot.ts", `http://localhost:4173/?room=${room}`, "--jumlah", String(n)], { stdio: "ignore" });
const matikan = (x: ReturnType<typeof bot>) => { if (process.platform === "win32" && x.pid) execSync(`taskkill /F /T /PID ${x.pid}`, { stdio: "ignore" }); else x.kill(); };
const terkirim = (p: Page) => p.evaluate(() => window.__kd.net.hitung.keluar);
async function hitung(p: Page, nama: string, orang: number, sambil?: () => Promise<void>) {
  const [a, t] = [await terkirim(p), Date.now()];
  while (Date.now() - t < DETIK * 1000) { if (sambil) await sambil(); else await p.waitForTimeout(500); }
  const n = (await terkirim(p) - a) / ((Date.now() - t) / 1000);
  const jam = (n * orang * 3600) / 20;
  hasil[nama] = { pesanPerDetik: Math.round(n * 100) / 100, orang, permintaanPerJam: Math.round(jam), jamPerHari: Math.round((100_000 / jam) * 10) / 10 };
  console.log(nama, JSON.stringify(hasil[nama]));
}

for (const n of [2, 6]) {
  if (!perlu(n === 2 ? "berdua" : "berenam")) continue;
  const room = kodeAcak();
  const p = await buka(room);
  if (n === 2) {
    await hitung(p, "lobby, diam", 2);
    let kanan = false;
    await hitung(p, "lobby, jalan terus", 2, async () => { kanan = !kanan; const k = kanan ? "ArrowRight" : "ArrowLeft"; await p.keyboard.down(k); await p.waitForTimeout(900); await p.keyboard.up(k); });
  }
  const teman = bot(room, n - 1);
  await p.waitForFunction((n) => (document.querySelector(".status")?.getAttribute("title") ?? "").split(",").length === n - 1 && document.querySelector(".status")!.textContent !== "Sendirian dulu", n, { timeout: 40_000 });
  await berdiriDi(p, "balap");
  await p.getByRole("button", { name: /^Main/ }).click();
  await p.waitForTimeout(6_000);
  // Hanya berdua: bertiga ke atas, garasinya tidak menunggu yang belum siap lebih dari 20 detik.
  if (n === 2) await hitung(p, "garasi, menunggu", 2);
  await p.evaluate(() => (document.querySelector(".tombolKoin") as HTMLButtonElement).click());
  await p.waitForFunction(() => !!window.__balap?.bareng, null, { timeout: 90_000 });
  await p.evaluate(() => { window.__balap!.otomatis = true; });
  await p.waitForFunction(() => window.__balap!.r.waktu > 3, null, { timeout: 60_000 });
  await hitung(p, `balapan ${n} orang`, n);
  matikan(teman);
  await p.context().close();
}
if (perlu("puzzle")) {
  const room = kodeAcak();
  const p = await buka(room);
  await berdiriDi(p, "puzzle");
  await p.getByRole("button", { name: /^Main/ }).click();
  await p.locator('[data-gambar="great-wave"]').click();
  // Belakangan, karena yang duduk pertama yang memegang kotaknya.
  const t = await Tamu.baru(room, "Kai");
  t.kirim({ t: "mesin", id: "puzzle" });
  await p.getByRole("button", { name: "60", exact: true }).click();
  await p.getByRole("button", { name: "TUMPAHKAN" }).click();
  await p.waitForFunction(() => { const m = (window as unknown as { __puzzle?: { main?: { meja?: { siap: boolean; sedangTumpah: boolean } } } }).__puzzle?.main?.meja; return !!m?.siap && !m.sedangTumpah; }, null, { timeout: 60_000 });
  let s = 0;
  await hitung(p, "puzzle, tangan bergerak terus", 6, async () => { for (let i = 0; i < 20; i++) { s += 0.12; await p.mouse.move(600 + Math.cos(s) * 260, 300 + Math.sin(s) * 150); await p.waitForTimeout(8); } });
  await hitung(p, "puzzle, tangan diam", 6);
  t.pergi();
}
await b.close();
const lama = existsSync(keluar) ? (JSON.parse(readFileSync(keluar, "utf8")) as typeof hasil) : {};
writeFileSync(keluar, `${JSON.stringify({ ...lama, ...hasil }, null, 1)}\n`);
