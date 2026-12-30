/**
 * Menyusun kosakata sulit (B2 sampai C2) untuk Adu Kata.
 *   npm run kosakata:build
 * Sumbernya content/kosakata/: levelnya di kosakata-sulit.csv, arti dan contohnya di arti.csv.
 * Kolom "cara baca" di arti.csv diisi ulang dari CMU Pronouncing Dictionary, yang diunduh ke kata-source/ (tidak ikut git).
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { brotliCompressSync } from "node:zlib";
import { Kamus } from "../shared/adu-kata/kamus";
import { bacaCmu, caraBaca } from "./kosakata-baca";

const D = "content/kosakata";
const CMU = { file: "kata-source/baca/cmudict.dict", url: "https://raw.githubusercontent.com/cmusphinx/cmudict/master/cmudict.dict", sha: "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22" };
const BATAS = 400_000;
/** Hinaan atau tidak pantas. Tetap ada di daftar aslinya, tapi tidak pernah dipakai. */
const DIBUANG = ["lust", "deviant", "damn", "retard"];

if (!existsSync(CMU.file)) {
  console.log("Mengunduh CMU Pronouncing Dictionary...");
  mkdirSync("kata-source/baca", { recursive: true });
  const r = await fetch(CMU.url);
  if (!r.ok) throw new Error(`Gagal mengunduh ${CMU.url} (${r.status}).`);
  writeFileSync(CMU.file, Buffer.from(await r.arrayBuffer()));
}
const mentah = readFileSync(CMU.file);
const sha = createHash("sha256").update(mentah).digest("hex");
if (sha !== CMU.sha) throw new Error(`cmudict.dict isinya berubah (${sha}). Periksa dulu sebelum dipakai.`);
const cmu = bacaCmu(mentah.toString("utf8"));

/** Satu baris CSV. Kolom yang berisi koma atau kutip dibungkus kutip. */
const belah = (b: string) => [...b.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2]!));
const bungkus = (x: string) => (/[",]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x);
const baca = (f: string) => readFileSync(`${D}/${f}`, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
const catatan = (f: string) => baca(f).filter((x) => !x.startsWith("#"));

const pilihan = new Map(catatan("baca-pilihan.txt").map((x) => x.split(" ") as [string, string]));
const tema = new Map<string, string>();
for (const b of catatan("tema.txt")) { const [siapa, isi] = b.split(": "); for (const k of isi!.split(" ")) { if (tema.has(k)) throw new Error(`${k} ada di dua tema.`); tema.set(k, siapa!); } }
const level = new Map(baca("kosakata-sulit.csv").slice(1).map((b) => { const [k, l, , , kira] = belah(b); return [k!, l! + (kira ? "?" : "")] as const; }));

const [kepala, ...isi] = baca("arti.csv");
const salah: string[] = [];
const baris = isi.map((b) => {
  const [kata, arti, contoh, artiContoh, , cek = ""] = belah(b) as [string, string, string, string, string, string?];
  if (!level.has(kata)) salah.push(`${kata}: tidak ada di daftar`);
  if (!arti || !contoh || !artiContoh) salah.push(`${kata}: belum lengkap`);
  if (arti.split(", ").length > 2) salah.push(`${kata}: artinya lebih dari dua`);
  if (/[\t\u2013\u2014]/.test(b)) salah.push(`${kata}: ada tab atau garis panjang`);
  const ragam = [...new Set((cmu.get(kata) ?? []).map(caraBaca))];
  const mau = pilihan.get(kata);
  if (mau && mau !== "-" && !ragam.includes(mau)) salah.push(`${kata}: cara baca ${mau} tidak ada di CMU (${ragam.join(" / ")})`);
  return { kata, arti, contoh, artiContoh, suara: mau === "-" ? "" : (mau ?? ragam[0] ?? ""), cek };
});
const ada = new Set(baris.map((x) => x.kata));
if (ada.size !== baris.length) salah.push("ada kata yang tertulis dua kali");
for (const k of level.keys()) if (!ada.has(k) && !DIBUANG.includes(k)) salah.push(`${k}: belum ditulis`);
for (const k of [...tema.keys(), ...pilihan.keys()]) if (!ada.has(k)) salah.push(`${k}: ada di tema atau pilihan baca, tapi tidak di arti.csv`);
if (salah.length) throw new Error(`Perbaiki dulu:\n${salah.join("\n")}`);

writeFileSync(`${D}/arti.csv`, `${[kepala, ...baris.map((x) => [x.kata, x.arti, x.contoh, x.artiContoh, x.suara, x.cek].map(bungkus).join(","))].join("\n")}\n`);
/** Kata biasa yang artinya ditulis sendiri di arti-tambahan.csv. Dipakai bot untuk sasaran B1, tanpa label level. */
const kamus = new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8"));
const biasa = [...new Set(readFileSync("content/arti-tambahan.csv", "utf8").split(/\r?\n/).slice(1).map((b) => b.split(",")[0]!))].filter((k) => k.length >= 3 && kamus.ada(k) && !level.has(k)).sort();
/** Yang bertanda cek tidak ikut, jadi tidak mungkin dipakai bot. */
const dipakai = baris.filter((x) => !x.cek);
const teks = dipakai.map((x) => [x.kata, level.get(x.kata), x.arti, x.contoh, x.artiContoh, x.suara, tema.get(x.kata) ?? ""].join("\t").trimEnd()).join("\n") + `\n#\n${biasa.join(" ")}`;
if (Buffer.byteLength(teks) > BATAS) throw new Error(`Terlalu besar: ${Buffer.byteLength(teks)} byte.`);
writeFileSync("public/kata/v1/sulit.txt", teks);
writeFileSync("shared/adu-kata/versi-sulit.ts", `/** Dibuat oleh npm run kosakata:build. */\nexport const VERSI_SULIT = "${createHash("sha256").update(teks).digest("hex").slice(0, 12)}";\n`);
const n = (l: string) => dipakai.filter((x) => level.get(x.kata)!.startsWith(l)).length;
console.log(`${dipakai.length} kata sulit dan ${biasa.length} kata biasa (B1 ${n("B1")}, B2 ${n("B2")}, C1 ${n("C1")}, C2 ${n("C2")}), ditahan ${baris.length - dipakai.length}, tanpa cara baca ${dipakai.filter((x) => !x.suara).map((x) => x.kata).join(" ")}`);
console.log(`sulit.txt ${(Buffer.byteLength(teks) / 1e3).toFixed(0)} KB, terkompres ${(brotliCompressSync(teks).length / 1e3).toFixed(0)} KB`);
