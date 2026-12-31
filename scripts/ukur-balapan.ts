/**
 * Mengukur beratnya Pulau Tempurung di 10 titik kamera tetap yang sama dengan `npm run visual`, dengan enam kart di sekitar pemain.
 *   npx tsx scripts/ukur-balapan.ts KELUARAN.json [laptop|hp|semua] [folder potret titik paling ramai] [orang]
 * Dengan `orang`, keenam kart-nya pemain dengan baju dan rambut yang paling banyak segitiganya, bukan bot.
 * Butuh server mode uji di port 4173. Jalankan sendirian: program lain ikut menurunkan fps-nya.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { Balapan } from "../shared/balap/balapan";
import { Perekam } from "../shared/balap/bayangan";
import { gabungBawaan, PULAU } from "../shared/balap/lintasan";
import { acakDari, LAWAN } from "../shared/balap/supir";
import { lookAcak } from "../shared/look";
import { OBJEK } from "../shared/world";
import { Tamu } from "../tests/e2e/bantu";
import { karakterTerberat } from "./karakter-terberat";
import { TITIK } from "./visual-titik";

/** Satu balapan simulasi untuk Ghost-nya. */
function rekam() {
  const r = new Balapan(PULAU, [{ id: "oyen", nama: "Oyen", manusia: false, lokal: true, sifat: LAWAN[0]!, tingkat: 2, rnd: acakDari(3) }], 0.1);
  const p = new Perekam(r);
  while (r.peserta[0]!.total === null && r.waktu < 300) { r.langkah(new Map()); p.langkah(); }
  return p.ambil("oyen", { peta: 0, rupa: { bot: "oyen", look: null, warna: 0, bentuk: 0 }, tgl: Date.now() });
}
const [keluar = "ukur.json", pilihan, potret, isi] = process.argv.slice(2);
const hanya = pilihan === "semua" ? undefined : pilihan;
const berat = isi === "orang" ? karakterTerberat(6) : null;
const mesin = OBJEK.find((o) => o.id === "balap")!;
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const hasil: Record<string, Record<string, { draw: number; segitiga: number; fps: number; ghost?: boolean }>> = existsSync(keluar) ? JSON.parse(readFileSync(keluar, "utf8")) : {};
for (const u of hanya ? [hanya] : ["laptop", "hp"]) {
  const c = await b.newContext(u === "hp" ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 810 } });
  await c.addInitScript((v) => { localStorage.setItem("kd.profil", v); localStorage.setItem("kd.cara.balap", "1"); }, JSON.stringify({ name: "Ukur", look: berat?.[0] ?? { ...lookAcak("cowok", () => 0.2), rambut: 1 } }));
  // Rekaman Ghost pendek yang sah, supaya bayangannya ikut diukur.
  await c.addInitScript((g) => localStorage.setItem("kd.ghost.0", g), JSON.stringify(rekam()));
  // tsx menyisipkan pemanggilan __name ke dalam fungsi yang dikirim ke halaman.
  await c.addInitScript("window.__name = (f) => f");
  const p = await c.newPage();
  const room = Array.from({ length: 6 }, () => "ABCDEFGHJK"[Math.floor(Math.random() * 10)]).join("");
  await p.goto(`http://localhost:4173/?room=${room}`);
  await p.waitForFunction(() => Boolean(window.__kd?.lobby.aku));
  await p.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [mesin.x, mesin.y + 40]);
  await p.getByRole("button", { name: /^Main/ }).click();
  await p.getByRole("button", { name: "Pulau Tempurung" }).click();
  const tamu: Tamu[] = [];
  if (berat) {
    for (const [i, l] of berat.slice(1).entries()) { const x = await Tamu.baru(room, `Teman ${i + 1}`, undefined, l); x.kirim({ t: "mesin", id: "balap" }); tamu.push(x); }
    await p.waitForTimeout(1_200);
    for (const [i, x] of tamu.entries()) { x.kirim({ t: "siap", v: true, bawaan: gabungBawaan({ warna: i, bentuk: i % 3, jurus: 0 }) }); }
    await p.evaluate(() => (document.querySelector(".tombolKoin") as HTMLButtonElement).click());
    for (const x of tamu) x.kirim({ t: "game", tipe: "muat", isi: {} });
  } else await p.getByRole("button", { name: "Main sendiri" }).click();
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
  // Paling ramai: enam kart berdekatan, Ghost, semua item, jurus, air naik, dan kura-kura bangun, dilihat dari kamera pemain.
  hasil[u]!["11-ramai"] = await p.evaluate(async () => {
    const b = window.__balap!;
    const { r } = b as unknown as { r: import("../shared/balap/balapan").Balapan };
    const j = r.jalur;
    const g = r.barang!;
    b.sudut = null;
    r.waktu = 130;
    g.jadwal[0] = 40;
    g.jadwal[1] = 90;
    const s = 1038;
    r.peserta.forEach((p, i) => { const q = j.titik(s + [6, 11, 16, 8, 20, 0][i]!, [-3, 2.4, -1, 3.4, 3, 0][i]!); Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: Math.cos(q.arah) * 24, vz: Math.sin(q.arah) * 24, udara: false, camar: 0, pusing: 0, boost: 1, sirip: 1 }); p.kart.di = j.proyeksi(q.x, q.z); p.jurusSudah = true; p.jurusSisa = 1; if (p.jurus === "bebek") p.bebek = 5; });
    (["klepon", "cilok", "boba", "kerupuk"] as const).forEach((jenis, k) => { for (const d of [-3, 0, 3]) { const q = j.titik(s + 14 + k * 5, d); g.benda.push({ id: 900 + k * 10 + d, jenis, pemilik: "oyen", target: null, r: 0, s: s + 14 + k * 5, d, vs: 0, vd: 0, pantul: 0, lahir: 100, mati: 999, x: q.x, y: q.y, z: q.z }); } });
    g.awan = { target: r.peserta[1]!.id, sisa: 9 };
    g.tali.push({ dari: r.peserta[0]!.id, ke: r.peserta[2]!.id, sisa: 9 });
    r.peserta[3]!.tudung = 9;
    // Ghost buatan yang berhenti di samping pemain.
    if (b.hantu) { const q = j.titik(s + 5, -4.5); b.hantu.pemutar.pada = () => ({ ...b.hantu!.kini, x: q.x, y: q.y, z: q.z, arah: q.arah, selesai: false }); }
    await new Promise((ok) => setTimeout(ok, 900));
    const i = (b.renderer as unknown as { info: { render: { calls: number; triangles: number } } }).info.render;
    let [draw, segitiga, n] = [0, 0, 0];
    const t0 = performance.now();
    await new Promise<void>((ok) => { const f = () => { draw = Math.max(draw, i.calls); segitiga = Math.max(segitiga, i.triangles); n++; if (performance.now() - t0 > 3_000) ok(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    return { draw, segitiga, fps: Math.round((n / (performance.now() - t0)) * 1000), ghost: b.hantu !== null };
  });
  if (potret) await p.screenshot({ path: `${potret}/ramai-${u}.png` });
  const d = Object.entries(hasil[u]!);
  console.log(u);
  console.table(Object.fromEntries(d.map(([k, v]) => [k, { draw: v.draw, "segitiga (ribu)": Math.round(v.segitiga / 1000), fps: v.fps }])));
  for (const x of tamu) x.pergi();
  await c.close();
}
writeFileSync(keluar, `${JSON.stringify(hasil, null, 1)}\n`);
await b.close();
