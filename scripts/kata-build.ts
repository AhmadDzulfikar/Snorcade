/**
 * Menyusun data kata untuk Adu Kata.
 *   npm run kata:build
 * Sumbernya diunduh ke kata-source/ (tidak ikut git) kalau belum ada, dan sidik jarinya diperiksa.
 * Kalau tidak bisa mengunduh, taruh sendiri file-nya di folder itu dengan nama yang sama.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { brotliCompressSync } from "node:zlib";
import { calonDasar, cariArti, type Kelas, type Lema } from "../shared/adu-kata/arti";

const D = "kata-source";
const TUJUAN = "public/kata/v1";
const SUMBER = [
  { nama: "enable1.txt", url: "https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt", sha: "3f16130220645692ed49c7134e24a18504c2ca55b3c012f7290e3e77c63b1a89" },
  { nama: "en_50k.txt", url: "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/en/en_50k.txt", sha: "5351ff405b1126ef555791dd4d9798a48e3e9a501a9fc481a9da957752cfb458" },
  { nama: "freedict-eng-ind-2026.12.07.src.tar.xz", url: "https://download.freedict.org/dictionaries/eng-ind/2026.12.07/freedict-eng-ind-2026.12.07.src.tar.xz", sha: "37b2fe4dd5f96c305b3f119a9a4bb82ccc3096852c71be10281839addfa8860e" },
] as const;
const PANJANG = [3, 16] as const;
/** Kata umum yang dikenal bot tingkat tertinggi. */
const UMUM = 20_000;

mkdirSync(D, { recursive: true });
for (const s of SUMBER) {
  const p = `${D}/${s.nama}`;
  if (!existsSync(p)) {
    console.log(`Mengunduh ${s.nama}...`);
    const r = await fetch(s.url);
    if (!r.ok) throw new Error(`Gagal mengunduh ${s.url} (${r.status}). Unduh sendiri dan taruh di ${p}.`);
    writeFileSync(p, Buffer.from(await r.arrayBuffer()));
  }
  const sha = createHash("sha256").update(readFileSync(p)).digest("hex");
  if (sha !== s.sha) throw new Error(`${s.nama} isinya berubah (${sha}). Periksa dulu sebelum dipakai.`);
}
execFileSync("tar", ["-xJf", SUMBER[2].nama], { cwd: D });
const tei = readFileSync(`${D}/eng-ind/eng-ind.tei`, "utf8");
rmSync(`${D}/eng-ind`, { recursive: true });

// ---- Kata yang sah ----
const pola = readFileSync("content/kata-terlarang.txt", "utf8").split(/\r?\n/).map((x) => x.trim()).filter((x) => x && !x.startsWith("#"));
const cocok = (p: string, k: string) => (p.endsWith("*") ? k.startsWith(p.slice(0, -1)) : k === p);
const kecuali = pola.filter((p) => p.startsWith("!")).map((p) => p.slice(1));
const larang = pola.filter((p) => !p.startsWith("!"));
const terlarang = (k: string) => larang.some((p) => cocok(p, k)) && !kecuali.some((p) => cocok(p, k));
const sah = readFileSync(`${D}/enable1.txt`, "utf8").split(/\s+/).filter((k) => /^[a-z]+$/.test(k) && k.length >= PANJANG[0] && k.length <= PANJANG[1] && !terlarang(k)).sort();
const sahSet = new Set(sah);
const umum = readFileSync(`${D}/en_50k.txt`, "utf8").split("\n").map((b) => b.split(" ")[0]!).filter((k) => sahSet.has(k)).slice(0, UMUM);

// ---- Arti ----
/** Tulisan kita sendiri selalu menang atas kamus. */
const sendiri = new Map<string, [Kelas, string][]>();
for (const baris of readFileSync("content/arti-tambahan.csv", "utf8").split(/\r?\n/).slice(1)) {
  const m = /^([a-z]+),([nvax]),(?:"([^"]*)"|([^"]*))$/.exec(baris);
  if (!baris) continue;
  if (!m) throw new Error(`Baris arti-tambahan.csv tidak bisa dibaca: ${baris}`);
  const l = sendiri.get(m[1]!) ?? [];
  l.push([m[2] as Kelas, (m[3] ?? m[4])!.split(",").map((x) => x.trim()).join(", ")]);
  sendiri.set(m[1]!, l);
}
const KELAS: Record<string, Kelas> = { n: "n", v: "v", adj: "a", adv: "x", interjection: "x", preposition: "x", numeral: "x", pronoun: "x", determiner: "x", conjunction: "x" };
/** Kamusnya disusun sukarelawan, jadi ada makian dan akar kata di dalamnya. */
const KASAR = /\b(ngentot|kontol|memek|tempik|lonte|perek|bangsat|keparat|b?e?re?ngsek|brengsek|bajingan|bedebah|titit|peler|puki|jahanam|tetek|ngaceng|peju|crot|entot|bispak|mencret|goblok|bego|bahlul|tolol|asu|sundal|pelacur|zina|kondom|bercinta|cabul|bugil|bogel|kencing|berak|kentut|homo|lesbi|vagina|seks\w*|sialan|laknat|pantat|dada|syahwat|ganja|aborsi|merancap|anus|menggebuk|gigolo|germo|muncikari|inlander|jancuk|bacot|banci|sepong|udik|kampungan|cewek|sontoloyo|pentil|babu|jablay|pecun|cabo|jalang|senggama|sanggama|mani|sperma|pelir|zakar|kemaluan|jembut|kelentit|masturbasi|onani|rancap|tdk|bandot|idiot|dungu|cina|negro)\b/;
/** Arti di kamus aslinya menyesatkan atau kasar, dan kami tidak punya gantinya yang pasti. Katanya tetap sah, artinya dikosongkan. */
const BUANG = new Set("willy butch dork staged chained tee buff tel coping gob featured hick mod dun hock stead moderation lewd transvestite manifest paisley anon balk trogon teaser bulbul".split(" "));
const KERJA = /^(me|ber|ter)\w+|^(mandi|makan|minum|tidur|duduk|pergi|naik|turun|tiba|muncul|tinggal|jatuh|masuk|keluar|bangun|lupa|ingat)\b/;
const kamus = new Map<string, [Kelas, string][]>();
for (const [, e] of tei.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
  const k = /<orth>(.*?)<\/orth>/.exec(e!)![1]!;
  const kelas = KELAS[/<pos>(.*?)<\/pos>/.exec(e!)?.[1] ?? ""];
  if (!/^[a-z]{3,}$/.test(k) || !kelas || sendiri.has(k) || BUANG.has(k) || !sahSet.has(k)) continue;
  // Kata berimbuhan yang dasarnya sudah kita tulis lebih jelas memakai arti dasarnya.
  if (calonDasar(k).some((c) => sendiri.has(c.dasar) && cariArti(k, (x) => (x === c.dasar ? sendiri.get(x) : undefined)))) continue;
  const arti = [...e!.matchAll(/<quote>([\s\S]*?)<\/quote>/g)].map((m) => m[1]!.replace(/\s+/g, " ").trim().replace(/[.!]+$/, ""))
    .find((a) => a.length > 1 && a.length <= 26 && /^[a-z][a-z' -]*$/.test(a) && !KASAR.test(a) && a !== k && (kelas !== "v" || KERJA.test(a)));
  if (!arti) continue;
  const l = kamus.get(k) ?? [];
  if (!l.some(([x]) => x === kelas) && l.length < 2) { l.push([kelas, arti]); kamus.set(k, l); }
}
const lema = (k: string): Lema | undefined => sendiri.get(k) ?? kamus.get(k);

// ---- Tulis ----
/** Huruf awal yang sama dengan kata sebelumnya cukup ditulis jumlahnya. Daftarnya jadi separuh lebih kecil. */
let lalu = "";
const padat = sah.map((k) => { let n = 0; while (n < 35 && n < k.length && k[n] === lalu[n]) n++; lalu = k; return n.toString(36) + k.slice(n); }).join("\n");
const baris = (k: string) => { const l = lema(k); return l ? `${k}\t${l.map(([c, a]) => `${c}${a}`).join("|")}` : k; };
const umumSet = new Set(umum);
// Kata dasar dua huruf (go, do, be) tidak bisa dimainkan, tapi artinya dipakai bentuk lainnya.
const sisa = [...sendiri.keys(), ...kamus.keys()].filter((k) => !umumSet.has(k) && (sahSet.has(k) || k.length === 2)).sort();
const arti = `${umum.map(baris).join("\n")}\n#\n${[...new Set(sisa)].map(baris).join("\n")}`;
const versi = createHash("sha256").update(padat).update(arti).digest("hex").slice(0, 12);
mkdirSync(TUJUAN, { recursive: true });
writeFileSync(`${TUJUAN}/kata.txt`, padat);
writeFileSync(`${TUJUAN}/arti.txt`, arti);
writeFileSync("shared/adu-kata/versi.ts", `/** Dibuat oleh npm run kata:build. Dua laptop harus memakai data yang sama. */\nexport const VERSI_KATA = "${versi}";\n`);

/** Kata umum 6 huruf yang ditanam di papan, supaya selalu ada kata bagus yang bisa dibuat. Server ikut memakainya. */
const enam = umum.slice(0, 6000).filter((k) => k.length === 6 && !k.includes("q") && lema(k)).sort();
writeFileSync("shared/adu-kata/enam.ts", `/** Dibuat oleh npm run kata:build: ${enam.length} kata umum 6 huruf yang ditanam di papan. */\nexport const ENAM = "${enam.join(" ")}".split(" ");\n`);

const punya = (n: number) => umum.slice(0, n).filter((k) => cariArti(k, lema)).length;
const kb = (s: string) => `${(s.length / 1e3).toFixed(0)} KB, terkompres ${(brotliCompressSync(s).length / 1e3).toFixed(0)} KB`;
console.log(`${sah.length} kata sah (${kb(padat)}), ${umum.length + sisa.length} baris arti (${kb(arti)}), versi ${versi}`);
for (const n of [300, 1500, 5000, 6000, UMUM]) console.log(`Punya arti di ${n} kata teratas: ${punya(n)} (${((punya(n) / n) * 100).toFixed(0)}%)`);
console.log("300 teratas tanpa arti:", umum.slice(0, 300).filter((k) => !cariArti(k, lema)).join(" ") || "tidak ada");
if (process.argv.includes("--kosong")) console.log(umum.slice(0, 5000).filter((k) => !cariArti(k, lema)).join(" "));
