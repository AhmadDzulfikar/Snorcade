/**
 * `npm run audio:build`: rekaman di audio-source/ dipotong, dirapikan, disamakan kerasnya, lalu ditulis ke public/audio/.
 * Dibaca lewat Chromium milik Playwright, jadi mp3, wav, ogg, dan flac semua bisa. Hasilnya WAV 16 bit mono,
 * karena jalan di semua browser dan tidak punya jeda kosong di awal seperti mp3.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { SUARA } from "../client/audio/mix";
import { jedaAwal, keDb, keras, puncak, rapikan, SR } from "../client/audio/olah";

interface Sumber { nama: string; file: string; dari: number; lama: number; masuk?: number; keluar?: number; judul: string; pembuat: string; tautan: string }
const daftar = JSON.parse(readFileSync("audio-source/daftar.json", "utf8")) as Sumber[];
const b = await chromium.launch({ channel: "chromium" });
const page = await b.newPage();
mkdirSync("public/audio", { recursive: true });
for (const f of readdirSync("public/audio")) if (f.endsWith(".wav")) rmSync(`public/audio/${f}`);
const ke = new Map<string, number>();
let total = 0;
for (const s of daftar) {
  if (!(s.nama in SUARA)) throw new Error(`${s.nama} tidak ada di mix.ts`);
  const isi = await page.evaluate(async ([data, sr]) => {
    const c = new OfflineAudioContext(1, 1, sr as number);
    const a = await c.decodeAudioData(Uint8Array.from(atob(data as string), (x) => x.charCodeAt(0)).buffer);
    const n = a.numberOfChannels;
    return Array.from({ length: a.length }, (_x, i) => { let v = 0; for (let k = 0; k < n; k++) v += a.getChannelData(k)[i]!; return Math.round((v / n) * 32767); });
  }, [readFileSync(`audio-source/${s.file}`).toString("base64"), SR] as const);
  let d = Float32Array.from(isi.slice(Math.round(s.dari * SR), Math.round((s.dari + s.lama) * SR)), (x) => x / 32767);
  // Buang jeda kosong di awal, lalu fade di kedua ujung.
  d = d.slice(Math.max(0, Math.floor(jedaAwal(d) * SR) - 32));
  const [masuk, keluar] = [Math.round((s.masuk ?? 0.002) * SR), Math.round((s.keluar ?? 0.05) * SR)];
  for (let i = 0; i < d.length; i++) d[i]! *= Math.min(1, i / masuk) * Math.min(1, (d.length - 1 - i) / keluar);
  rapikan(d);
  const v = ke.get(s.nama) ?? 0;
  ke.set(s.nama, v + 1);
  const buf = Buffer.alloc(44 + d.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + d.length * 2, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(d.length * 2, 40);
  for (let i = 0; i < d.length; i++) buf.writeInt16LE(Math.round(d[i]! * 32767), 44 + i * 2);
  writeFileSync(`public/audio/${s.nama}-${v}.wav`, buf);
  total += buf.length;
  console.log(`${s.nama}-${v}`.padEnd(20), (d.length / SR).toFixed(2), "dtk, keras", keras(d).toFixed(1), "puncak", keDb(puncak(d)).toFixed(1), "jeda", (jedaAwal(d) * 1000).toFixed(0), "ms");
}
await b.close();
writeFileSync("client/audio/berkas.ts", `/** Dibuat oleh \`npm run audio:build\`. Jumlah rekaman untuk tiap suara, menggantikan resep sintetisnya. */\nexport const BERKAS: Readonly<Record<string, number>> = ${JSON.stringify(Object.fromEntries(ke), null, 2)};\n`);
const kredit = readFileSync("CREDITS.md", "utf8");
const tabel = ["| File | Rekaman asli | Pembuat | Lisensi |", "|---|---|---|---|", ...daftar.map((s, i) => `| \`${s.nama}-${daftar.slice(0, i).filter((x) => x.nama === s.nama).length}.wav\` | [${s.judul}](${s.tautan}) | ${s.pembuat} | CC0 1.0 |`)].join("\n");
writeFileSync("CREDITS.md", kredit.replace(/<!-- rekaman -->[\s\S]*<!-- \/rekaman -->/, `<!-- rekaman -->\n${tabel}\n<!-- /rekaman -->`));
console.log(`Total ${(total / 1e6).toFixed(2)} MB, batasnya 4 MB`);
