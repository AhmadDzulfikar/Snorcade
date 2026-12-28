/** `npm run audio:ukur`: render "Simulasi ramai" ke WAV, lalu ukur. Butuh server build uji di port 4173. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const url = process.argv[2] ?? "http://localhost:4173";
const b = await chromium.launch({ channel: "chromium" });
const page = await b.newPage();
await page.goto(url);
for (const [nama, o] of [["laptop", { batas: 24 }], ["hp", { batas: 14 }], ["tanpa-limiter", { batas: 24, tanpaLimiter: true }]] as const) {
  const r = await page.evaluate(async (o) => {
    const m = await window.__ramai();
    const t = performance.now();
    const x = await m.renderRamai(o);
    const wav = m.jadiWav(x.kiri, x.kanan, x.sr);
    let s = "";
    for (let i = 0; i < wav.length; i += 32768) s += String.fromCharCode(...wav.subarray(i, i + 32768));
    return { ukur: x.ukur, lama: performance.now() - t, batal: x.hasil.filter((h) => !h.main).map((h) => `${h.nama}(${h.tingkat})`), penting: x.hasil.filter((h) => h.tingkat <= 2).length, pentingMain: x.hasil.filter((h) => h.tingkat <= 2 && h.main).length, wav: btoa(s) };
  }, o);
  mkdirSync("audio-hasil", { recursive: true });
  writeFileSync(`audio-hasil/simulasi-ramai-${nama}.wav`, Buffer.from(r.wav, "base64"));
  const { wav: _w, ...sisa } = r;
  console.log(nama, JSON.stringify(sisa));
}
await b.close();
