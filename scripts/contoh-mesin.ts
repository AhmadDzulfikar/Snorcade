/**
 * `npm run contoh:mesin`: membuktikan panduan docs/tambah-mesin.md masih benar.
 * Project disalin ke folder sementara, langkah di docs/contoh-mesin/langkah.json dijalankan persis, lalu mesinnya dimainkan di dua browser.
 * Project aslinya tidak diubah sama sekali.
 */
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { chromium } from "@playwright/test";
import { lookAcak } from "../shared/look";

const PORT = 4179;
const asal = resolve(".");
const tujuan = mkdtempSync(join(tmpdir(), "contoh-mesin-"));
let server: ChildProcess | null = null;
const cek = (nama: string, ok: boolean) => { console.log(`${ok ? "OK   " : "GAGAL"} ${nama}`); if (!ok) throw new Error(nama); };
try {
  for (const f of ["client", "server", "shared", "content", "scripts", "tests", "docs/contoh-mesin", "index.html", "package.json", "tsconfig.json", "vite.config.ts", "vitest.config.ts", "wrangler.jsonc", "worker-configuration.d.ts", "dev"]) if (existsSync(f)) cpSync(f, join(tujuan, f), { recursive: true });
  for (const f of ["node_modules", "public"]) symlinkSync(join(asal, f), join(tujuan, f), "junction");
  const L = JSON.parse(readFileSync("docs/contoh-mesin/langkah.json", "utf8")) as { salin: [string, string][]; sisip: { file: string; setelah: string; isi: string }[] };
  for (const [a, b] of L.salin) { mkdirSync(dirname(join(tujuan, b)), { recursive: true }); cpSync(join(tujuan, a), join(tujuan, b)); }
  for (const s of L.sisip) {
    const f = join(tujuan, s.file);
    const t = readFileSync(f, "utf8").replaceAll("\r\n", "\n");
    const bagian = t.split(s.setelah);
    cek(`Tempat menyisipkan di ${s.file} masih ada`, bagian.length === 2);
    writeFileSync(f, `${bagian[0]}${s.setelah}${s.isi}${bagian[1]}`);
  }
  const node = (args: string[]) => execFileSync(process.execPath, args, { cwd: tujuan, stdio: ["ignore", "pipe", "inherit"] });
  node([join(asal, "node_modules/typescript/bin/tsc"), "--noEmit", "-p", "."]);
  cek("TypeScript bersih", true);
  node([join(asal, "node_modules/vite/bin/vite.js"), "build", "--mode", "uji", "--logLevel", "error"]);
  server = spawn(process.execPath, [join(asal, "node_modules/vite/bin/vite.js"), "preview", "--port", String(PORT), "--strictPort"], { cwd: tujuan, stdio: "ignore" });
  const url = `http://localhost:${PORT}`;
  for (let i = 0; i < 100; i++) { try { if ((await fetch(url)).ok) break; } catch { /* belum siap */ } await new Promise((ok) => setTimeout(ok, 200)); }

  const b = await chromium.launch({ channel: "chromium" });
  try {
    const masuk = async (nama: string) => {
      const p = await (await b.newContext({ viewport: { width: 1100, height: 600 } })).newPage();
      await p.addInitScript(([v]) => { localStorage.setItem("kd.profil", v!); localStorage.setItem("kd.cara.tepuk", "1"); }, [JSON.stringify({ name: nama, look: lookAcak("cewek", () => 0.4) })]);
      await p.goto(`${url}/?room=KM5Y7T`);
      await p.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
      await p.evaluate(() => window.__kd.lobby.aku.pindah(1130, 680, "atas", false));
      await p.getByRole("button", { name: /^Main/ }).click();
      return p;
    };
    const [a, c] = [await masuk("Satu"), await masuk("Dua")];
    for (const p of [a, c]) await p.getByRole("button", { name: "Masukin koin" }).click();
    const tombol = a.getByRole("button", { name: "TEPUK!" });
    await tombol.waitFor({ timeout: 20_000 });
    for (let i = 0; i < 200 && !(await a.getByText("Satu menang!").count()); i++) { if (await tombol.isEnabled()) await tombol.click({ timeout: 2_000 }).catch(() => {}); await a.waitForTimeout(45); }
    cek("Yang menekan lebih cepat menang di dua layar", (await a.getByText("Satu menang!").count()) === 1 && (await c.getByText("Satu menang!").count()) === 1);
    await a.getByRole("button", { name: "Main lagi" }).click();
    await a.getByRole("button", { name: "Masukin koin" }).waitFor({ timeout: 10_000 });
    cek("Bisa kembali ke ruang tunggu", true);
  } finally { await b.close(); }
  console.log("Panduannya masih benar.");
} finally {
  if (server?.pid) {
    const s = server;
    const mati = new Promise((ok) => s.once("exit", ok));
    // Di Windows, server lokalnya punya proses anak yang harus ikut dimatikan. Hanya milik proses yang dinyalakan skrip ini.
    if (process.platform === "win32") try { execFileSync("taskkill", ["/F", "/T", "/PID", String(s.pid)], { stdio: "ignore" }); } catch { /* sudah mati */ } else s.kill();
    await Promise.race([mati, new Promise((ok) => setTimeout(ok, 4_000))]);
  }
  // Tautannya dilepas dulu. rmdir tidak pernah menghapus isi folder, jadi node_modules dan public yang asli aman.
  const tautan = ["node_modules", "public"].map((f) => join(tujuan, f));
  for (const f of tautan) if (existsSync(f)) rmdirSync(f);
  if (tautan.some((f) => existsSync(f))) console.log(`Tautannya masih ada, jadi folder ini dibiarkan: ${tujuan}`);
  else rmSync(tujuan, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
