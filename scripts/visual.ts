/**
 * Potret Pulau Tempurung dari 10 titik kamera tetap, untuk menilai gambarnya.
 *   npm run visual -- FOLDER [hp|laptop|1366x625|1911x907] [bagian]
 * Butuh server mode uji di port 4173.
 */
import { chromium, type Page } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { OBJEK } from "../shared/world";
import { TITIK } from "./visual-titik";

const MESIN_BALAP = OBJEK.find((o) => o.id === "balap")!;

async function potret(page: Page, folder: string, ukuran: string, hanya: string | undefined) {
  await page.addInitScript(() => localStorage.setItem("kd.cara.balap", "1"));
  await page.goto(`http://localhost:4173/?room=${Array.from({ length: 6 }, () => "ABCDEFGHJK"[Math.floor(Math.random() * 10)]).join("")}`);
  await page.waitForFunction(() => window.__kd?.lobby.aku);
  await page.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [MESIN_BALAP.x, MESIN_BALAP.y + 40]);
  await page.getByRole("button", { name: /^Main/ }).click();
  await page.getByRole("button", { name: "Pulau Tempurung" }).click();
  await page.getByRole("button", { name: "Main sendiri" }).click();
  await page.waitForFunction(() => window.__balap && window.__balap.r.waktu > 0.2, null, { timeout: 40_000 });
  for (const t of TITIK.filter((x) => !hanya || x.bagian === hanya)) {
    await page.evaluate((t) => {
      const b = window.__balap!;
      const j = b.r.jalur;
      b.beku = true;
      b.r.peserta.forEach((p, i) => {
        const s = t.s + [0, 9, 15, 24, 33, 5][(i + 1) % 6]!;
        const q = j.titik(s, [0, -3, 2.4, -1, 3, 3.2][(i + 1) % 6]!);
        Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah + (i % 2 ? 0.05 : -0.04), vx: Math.cos(q.arah) * 24, vz: Math.sin(q.arah) * 24, udara: false, camar: 0, pusing: 0, setir: 0, boost: i === 2 ? 1 : 0 });
        p.kart.di = j.proyeksi(q.x, q.z);
      });
      const a = j.titik(t.s - t.mundur, t.geser);
      const c = j.titik(t.s + t.depan, 0);
      b.sudut = { dari: [a.x, a.y + t.tinggi, a.z], ke: [c.x, c.y + t.lihat, c.z] };
    }, t);
    await page.waitForTimeout(700);
    await page.addStyleTag({ content: "" }).catch(() => {});
    await page.locator(".wadahGame canvas").screenshot({ path: `${folder}/${t.nama}-${ukuran}.png` });
  }
}
async function utama() {
  const [folder = "docs/visual/kini", ukuran, bagian] = process.argv.slice(2);
  const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
  for (const u of ukuran && ukuran !== "semua" ? [ukuran] : ["laptop", "hp"]) {
    const c = await b.newContext(u === "hp" ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: /^\d+x\d+$/.test(u) ? { width: Number(u.split("x")[0]), height: Number(u.split("x")[1]) } : { width: 1440, height: 810 } });
    await c.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Syafiq", look: { ...lookAcak("cowok", () => 0.2), rambut: 1, baju: 2, warnaBaju: 5, topi: false, peci: false, headphone: false, tas: false } }));
    const p = await c.newPage();
    p.on("pageerror", (e) => console.log("ERR", e.message));
    p.on("console", (m) => { if (m.type() === "error") console.log("console", m.text().slice(0, 500)); });
    await potret(p, folder, u, bagian);
    await c.close();
  }
  await b.close();
}
void utama();
