/** `npm run audio:rekam`: rekam 40 detik balapan sungguhan (disetir otomatis) dan ukur tiap jalur. Butuh server build uji di port 4173. */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { OBJEK } from "../shared/world";

const MESIN_BALAP = OBJEK.find((o) => o.id === "balap")!;

const LAMA = Number(process.argv[2] ?? 40);
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const page = await b.newPage({ viewport: { width: 900, height: 480 } });
page.on("pageerror", (e) => console.log("ERROR", e.message));
// tsx menyisipkan pemanggilan __name ke dalam fungsi yang dikirim ke halaman.
await page.addInitScript("window.__name = (f) => f");
await page.addInitScript(() => localStorage.setItem("kd.cara.balap", "1"));
await page.goto(`http://localhost:4173/?room=${Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 23)]).join("")}`);
await page.getByRole("button", { name: "Masuk room" }).click();
await page.getByRole("button", { name: "Cowok" }).click();
await page.getByLabel("Nama kamu").fill("Kuping");
await page.getByRole("button", { name: "Masuk lobby" }).click();
await page.waitForFunction(() => window.__kd?.lobby.aku);
await page.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [MESIN_BALAP.x, MESIN_BALAP.y + 40]);
await page.getByRole("button", { name: /^Main/ }).click();
await page.evaluate(() => {
  const w = window as unknown as { __rekam: Record<string, Float32Array[]>; __audio: { ctx: AudioContext; tujuan(n: string): AudioNode; ujung: AudioNode; meter(): AnalyserNode } };
  w.__rekam = {};
  const pasang = (n: string, dari: AudioNode) => {
    const p = w.__audio.ctx.createScriptProcessor(4096, 2, 1);
    w.__rekam[n] = [];
    p.onaudioprocess = (e) => { const [a, c] = [e.inputBuffer.getChannelData(0), e.inputBuffer.getChannelData(1)]; w.__rekam[n]!.push(Float32Array.from(a, (x, i) => (x + c[i]!) / 2)); };
    dari.connect(p).connect(w.__audio.ctx.destination);
  };
  for (const n of ["musik", "mesin", "efek", "karakter", "suasana", "info"]) pasang(n, w.__audio.tujuan(n));
  pasang("total", w.__audio.ujung);
});
await page.getByRole("button", { name: "Main sendiri" }).click();
await page.waitForFunction(() => window.__balap);
await page.evaluate(() => { window.__balap!.otomatis = true; });
await page.waitForTimeout(LAMA * 1000);
const r = await page.evaluate(async () => {
  const w = window as unknown as { __rekam: Record<string, Float32Array[]>; __audio: { ctx: AudioContext } };
  const m = await window.__ramai() as unknown as { keras(d: Float32Array, sr: number): number; jadiWav(a: Float32Array, b: Float32Array, sr: number): Uint8Array };
  const sr = w.__audio.ctx.sampleRate;
  const hasil: Record<string, { tengah: number; keras10: number; puncak: number }> = {};
  let wav = "";
  for (const [n, isi] of Object.entries(w.__rekam)) {
    const d = new Float32Array(isi.length * 4096);
    isi.forEach((x, i) => d.set(x, i * 4096));
    const s: number[] = [];
    for (let i = 0; i + sr / 2 < d.length; i += sr / 2) s.push(m.keras(d.subarray(i, i + sr / 2), sr));
    s.sort((a, c) => a - c);
    let p = 0;
    for (const x of d) p = Math.max(p, Math.abs(x));
    hasil[n] = { tengah: Math.round(s[Math.floor(s.length / 2)]!), keras10: Math.round(s[Math.floor(s.length * 0.9)]!), puncak: Math.round(20 * Math.log10(p + 1e-6)) };
    if (n === "total") { const b = m.jadiWav(d, d, sr); for (let i = 0; i < b.length; i += 32768) wav += String.fromCharCode(...b.subarray(i, i + 32768)); }
  }
  return { hasil, wav: btoa(wav) };
});
mkdirSync("audio-hasil", { recursive: true });
writeFileSync("audio-hasil/balapan.wav", Buffer.from(r.wav, "base64"));
console.table(r.hasil);
await b.close();
