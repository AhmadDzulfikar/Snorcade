/**
 * `npm run bicara:build`: membuat suara celetukan lawan dan seruan pemain dari naskah di content/.
 * Memakai Kokoro TTS di folder terpisah (bawaan: ~/kokoro-tts, bisa diubah lewat KOKORO). Folder itu tidak ikut git dan tidak ikut deploy.
 * Rekaman sendiri di audio-source/players/cowok/ dan cewek/ dipakai menggantikan suara Kokoro.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { SERUAN, type Seruan } from "../content/player-lines";
import { CELETUKAN, SITUASI } from "../content/voice-lines";

/** Suara Kokoro, laju bicara, dan nadanya. 1 berarti apa adanya. */
const PEMBICARA: Record<string, { suara: string; laju: number; nada: number }> = {
  oyen: { suara: "am_puck", laju: 1.24, nada: 1.17 },
  bebi: { suara: "af_sky", laju: 1.06, nada: 1.2 },
  joni: { suara: "am_onyx", laju: 0.9, nada: 0.84 },
  tapi: { suara: "am_echo", laju: 0.74, nada: 0.95 },
  cici: { suara: "af_aoede", laju: 1.22, nada: 1.08 },
  cowok: { suara: "am_michael", laju: 1.1, nada: 1.06 },
  cewek: { suara: "af_heart", laju: 1.1, nada: 1.08 },
};
const folder = process.env.KOKORO ?? join(homedir(), "kokoro-tts");
const python = join(folder, process.platform === "win32" ? "venv/Scripts/python.exe" : "venv/bin/python");
if (!existsSync(python)) throw new Error(`Kokoro belum ada di ${folder}. Cara memasangnya ada di docs/rekam-suara.md`);

const sendiri: string[] = [];
const rekam = (siapa: string, s: Seruan, i: number) => {
  for (const x of ["wav", "flac", "ogg", "mp3"]) { const f = `audio-source/players/${siapa}/${s}-${i + 1}.${x}`; if (existsSync(f)) { sendiri.push(f); return resolve(f); } }
  return undefined;
};
const daftar = Object.entries(PEMBICARA).map(([id, p]) => ({
  id, ...p, kalimat: id in CELETUKAN ? SITUASI.flatMap((s) => CELETUKAN[id as keyof typeof CELETUKAN][s].map(([teks]) => ({ teks }))) : (Object.keys(SERUAN) as Seruan[]).flatMap((s) => SERUAN[s].map((teks, i) => ({ teks, rekaman: rekam(id, s, i) }))),
}));
const masuk = join(folder, "daftar.json");
writeFileSync(masuk, JSON.stringify(daftar));
mkdirSync("public/audio/bicara", { recursive: true });
const letak = JSON.parse(execFileSync(python, ["-I", resolve("scripts/bicara.py"), masuk, resolve("public/audio/bicara"), folder], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1e7 })) as Record<string, [number, number][]>;
writeFileSync("client/audio/bicara.ts", `/** Dibuat oleh \`npm run bicara:build\`. Letak tiap kalimat di public/audio/bicara/<pembicara>.mp3: [mulai, lama] dalam detik. */\nexport const LETAK_BICARA: Readonly<Record<string, readonly (readonly [number, number])[]>> = {\n${Object.entries(letak).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join("\n")}\n};\n`);
const total = Object.keys(letak).reduce((n, k) => n + statSync(`public/audio/bicara/${k}.mp3`).size, 0);
console.log(`Total ${(total / 1e6).toFixed(2)} MB. Rekaman sendiri yang dipakai: ${sendiri.length ? sendiri.join(", ") : "belum ada"}`);
