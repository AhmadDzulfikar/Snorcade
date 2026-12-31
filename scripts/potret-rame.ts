import { type Browser, chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { gabungBawaan } from "../shared/balap/lintasan";
import { lookAcak } from "../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "../tests/e2e/bantu";

/**
 * Screenshot bermain ramai-ramai, di dua ukuran laptop. Butuh server mode uji di 4173.
 * npx tsx scripts/potret-rame.ts <bagian> [folder]. Bagian: lobby, garasi, atau semua.
 */
const [bagian = "lobby", folder = "docs/visual/rame-rame"] = process.argv.slice(2);
const UKURAN = [[1366, 625], [1911, 907]] as const;
const NAMA = ["Dia", "Kai", "Zhafif", "Kirana", "Oyen"];

async function buka(b: Browser, room: string, w: number, h: number, nama = "Delf"): Promise<Page> {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  p.on("pageerror", (e) => console.log("GALAT", e.message));
  await p.addInitScript((v) => { try { localStorage.setItem("kd.profil", v!); for (const id of ["balap", "kata"]) localStorage.setItem(`kd.cara.${id}`, "1"); } catch { /* about:blank */ } }, JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
  await p.goto(`http://localhost:4173/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  return p;
}
const jepret = async (p: Page, nama: string) => { const [w, h] = [p.viewportSize()!.width, p.viewportSize()!.height]; mkdirSync(`${folder}/${w}x${h}`, { recursive: true }); await p.screenshot({ path: `${folder}/${w}x${h}/${nama}.jpg`, quality: 82, type: "jpeg" }); };

const BAGIAN: Record<string, (b: Browser, w: number, h: number) => Promise<void>> = {
  async lobby(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    for (const n of NAMA) t.push(await Tamu.baru(room, n));
    // Dua kelompok yang berdekatan, supaya kelihatan label siapa yang mengalah.
    ([[1190, 790], [1120, 640], [780, 640], [830, 650], [1240, 690]] as const).forEach(([x, y], i) => t[i]!.kirim({ t: "gerak", x, y, arah: "bawah", jalan: false, at: 1 }));
    await p.waitForTimeout(2_200);
    await jepret(p, "01-lobby-enam-orang");
    for (const x of t) x.pergi();
  },
  async garasi(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    await berdiriDi(p, "balap");
    await p.getByRole("button", { name: /^Main/ }).click();
    for (const [i, n] of NAMA.entries()) {
      const x = await Tamu.baru(room, n);
      t.push(x);
      x.kirim({ t: "mesin", id: "balap" });
      x.kirim({ t: "siap", v: i > 1, bawaan: gabungBawaan({ warna: (i * 3 + 1) % 8, bentuk: i % 3, jurus: i % 4 }) });
      if (i === 1) { x.kirim({ t: "usul", n: 1 }); await p.waitForTimeout(2_600); await jepret(p, "02-garasi-tiga-orang"); }
    }
    await p.waitForTimeout(2_600);
    await jepret(p, "03-garasi-enam-orang");
    for (const x of t) x.pergi();
  },
};

const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [w, h] of UKURAN) for (const x of bagian === "semua" ? Object.keys(BAGIAN) : [bagian]) await BAGIAN[x]!(b, w, h);
await b.close();
console.log("selesai");
