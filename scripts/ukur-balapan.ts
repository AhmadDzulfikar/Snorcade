/**
 * Mengukur beratnya Pulau Tempurung di 10 titik kamera tetap yang sama dengan `npm run visual`, dengan enam kart di sekitar pemain.
 *   npx tsx scripts/ukur-balapan.ts KELUARAN.json [laptop|hp]
 * Butuh server mode uji di port 4173. Jalankan sendirian: program lain ikut menurunkan fps-nya.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { OBJEK } from "../shared/world";
import { TITIK } from "./visual-titik";

const [keluar = "ukur.json", hanya] = process.argv.slice(2);
const mesin = OBJEK.find((o) => o.id === "balap")!;
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const hasil: Record<string, Record<string, { draw: number; segitiga: number; fps: number }>> = existsSync(keluar) ? JSON.parse(readFileSync(keluar, "utf8")) : {};
for (const u of hanya ? [hanya] : ["laptop", "hp"]) {
  const c = await b.newContext(u === "hp" ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 810 } });
  await c.addInitScript((v) => { localStorage.setItem("kd.profil", v); localStorage.setItem("kd.cara.balap", "1"); }, JSON.stringify({ name: "Ukur", look: { ...lookAcak("cowok", () => 0.2), rambut: 1 } }));
  // tsx menyisipkan pemanggilan __name ke dalam fungsi yang dikirim ke halaman.
  await c.addInitScript("window.__name = (f) => f");
  const p = await c.newPage();
  await p.goto(`http://localhost:4173/?room=${Array.from({ length: 6 }, () => "ABCDEFGHJK"[Math.floor(Math.random() * 10)]).join("")}`);
  await p.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
  await p.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [mesin.x, mesin.y + 40]);
  await p.getByRole("button", { name: /^Main/ }).click();
  await p.getByRole("button", { name: "Pulau Tempurung" }).click();
  await p.getByRole("button", { name: "Main sendiri" }).click();
  await p.waitForFunction(() => Boolean(window.__balap && window.__balap.r.waktu > 0.2), null, { timeout: 60_000 });
  hasil[u] = {};
  for (const t of TITIK) {
    hasil[u]![t.nama] = await p.evaluate(async (t) => {
      const b = window.__balap!;
      const j = b.r.jalur;
      b.beku = true;
      b.r.peserta.forEach((p, i) => {
        const q = j.titik(t.s + [0, 9, 15, 24, 33, 5][(i + 1) % 6]!, [0, -3, 2.4, -1, 3, 3.2][(i + 1) % 6]!);
        Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: Math.cos(q.arah) * 24, vz: Math.sin(q.arah) * 24, udara: false, camar: 0, pusing: 0, setir: 0 });
        (p.kart as Record<string, unknown>).di = j.proyeksi(q.x, q.z);
      });
      const [a, c] = [j.titik(t.s - t.mundur, t.geser), j.titik(t.s + t.depan, 0)];
      b.sudut = { dari: [a.x, a.y + t.tinggi, a.z], ke: [c.x, c.y + t.lihat, c.z] };
      await new Promise((ok) => setTimeout(ok, 600));
      const r = (b.renderer as unknown as { info: { render: { calls: number; triangles: number } } }).info.render;
      let [draw, segitiga, n] = [0, 0, 0];
      const t0 = performance.now();
      await new Promise<void>((ok) => { const f = () => { draw = Math.max(draw, r.calls); segitiga = Math.max(segitiga, r.triangles); n++; if (performance.now() - t0 > 1_500) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
      return { draw, segitiga, fps: Math.round((n / (performance.now() - t0)) * 1000) };
    }, t);
  }
  const d = Object.entries(hasil[u]!);
  console.log(u);
  console.table(Object.fromEntries(d.map(([k, v]) => [k, { draw: v.draw, "segitiga (ribu)": Math.round(v.segitiga / 1000), fps: v.fps }])));
  await c.close();
}
writeFileSync(keluar, `${JSON.stringify(hasil, null, 1)}\n`);
await b.close();
