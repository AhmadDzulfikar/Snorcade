/**
 * Uji ketahanan: enam orang bermain terus, sambil mengukur memori browser dan servernya.
 *   npx tsx scripts/awet.ts [menit] [KELUARAN.json]
 * Butuh server mode uji di port 4173. Satu browser sungguhan, lima teman dari `npm run bot`.
 */
import { execSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium, type Page } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { berdiriDi, kodeAcak } from "../tests/e2e/bantu";

const menit = Number(process.argv[2] ?? 30);
const keluar = process.argv[3] ?? "docs/visual/rame-rame/awet-30-menit.json";
const room = kodeAcak();
const mulai = Date.now();
const lewat = () => (Date.now() - mulai) / 60_000;
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const p: Page = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage();
const galat: string[] = [];
p.on("pageerror", (e) => galat.push(e.message));
await p.addInitScript((v) => { localStorage.setItem("kd.profil", v); for (const id of ["balap", "kata"]) localStorage.setItem(`kd.cara.${id}`, "1"); }, JSON.stringify({ name: "Awet", look: lookAcak("cowok", () => 0.3) }));
await p.goto(`http://localhost:4173/?room=${room}`);
await p.waitForFunction(() => window.__kd?.lobby?.aku);
const bot = spawn(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/bot.ts", `http://localhost:4173/?room=${room}`, "--jumlah", "5"], { stdio: "ignore" });
const cdp = await p.context().newCDPSession(p);
/** Memori workerd, tempat Durable Object berjalan. */
const server = () => { try { return Math.round(Number(execSync('powershell -NoProfile -Command "(Get-Process workerd | Where-Object { $_.Id -in ((Get-CimInstance Win32_Process -Filter \\"Name=\'workerd.exe\'\\") | Where-Object { $_.CommandLine -match \'4173|serve\' }).ProcessId } | Sort-Object StartTime | Select-Object -Last 1).WorkingSet64"', { encoding: "utf8" }).trim()) / 1e6); } catch { return -1; } };
const catatan: { menit: number; apa: string; browserMB: number; serverMB: number; orang: number }[] = [];
async function ukur(apa: string) {
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.collectGarbage");
  const { usedSize } = await cdp.send("Runtime.getHeapUsage");
  const x = { menit: Math.round(lewat() * 10) / 10, apa, browserMB: Math.round(usedSize / 1e5) / 10, serverMB: server(), orang: await p.evaluate(() => 1 + [...document.querySelectorAll(".status")].filter((e) => e.textContent).length) };
  x.orang = 1 + Number((await p.locator(".status").getAttribute("title"))?.split(",").length ?? 0);
  catatan.push(x);
  console.log(JSON.stringify(x));
}
const keluarMesin = async () => { await p.evaluate(() => { const t = [...document.querySelectorAll("button")].find((x) => x.textContent === "Balik ke lobby" || x.getAttribute("aria-label") === "Kembali"); t?.click(); }); await p.waitForTimeout(2_500); };
async function balapan() {
  await berdiriDi(p, "balap");
  await p.getByRole("button", { name: /^Main/ }).click();
  await p.locator(".ruangTunggu.ramai").waitFor({ timeout: 90_000 });
  await p.waitForTimeout(9_000);
  await p.evaluate(() => (document.querySelector('[aria-label="Tempurung Mini"]') as HTMLButtonElement).click());
  await p.waitForTimeout(500);
  await p.evaluate(() => { delete window.__balap; (document.querySelector(".tombolKoin") as HTMLButtonElement).click(); });
  await p.waitForFunction(() => !!window.__balap?.bareng, null, { timeout: 90_000 });
  await p.evaluate(() => { window.__balap!.otomatis = true; });
  await p.locator(".hasilBalap tbody tr").first().waitFor({ state: "attached", timeout: 240_000 });
  await p.waitForTimeout(3_000);
  await keluarMesin();
}
async function kubah() {
  await berdiriDi(p, "kubah");
  await p.getByRole("button", { name: /^Masuk/ }).waitFor();
  await p.keyboard.press("e");
  await p.waitForFunction(() => Boolean(window.__kubah?.panggung.r?.aku), null, { timeout: 30_000 });
  await p.waitForTimeout(20_000);
  await p.evaluate(() => window.__kubah!.pergi());
  await p.waitForFunction(() => !window.__kubah, null, { timeout: 15_000 });
  await p.waitForTimeout(1_500);
}
try {
  await p.waitForTimeout(12_000);
  await ukur("mulai");
  for (let n = 1; lewat() < menit; n++) {
    await balapan();
    await ukur(`balapan ${n}`);
    if (n % 3 === 0) { await kubah(); await ukur("kubah"); }
  }
} finally {
  const banding = catatan.filter((x) => x.apa.startsWith("balapan"));
  writeFileSync(keluar, `${JSON.stringify({ menit, galat, catatan }, null, 1)}\n`);
  console.log("galat:", galat.length, "| browser", banding[0]?.browserMB, "->", banding.at(-1)?.browserMB, "MB | server", banding[0]?.serverMB, "->", banding.at(-1)?.serverMB, "MB");
  if (process.platform === "win32" && bot.pid) execSync(`taskkill /F /T /PID ${bot.pid}`, { stdio: "ignore" }); else bot.kill();
  await b.close();
}
