/**
 * Menyusun bahan Kubah Laut dari sumber bebas: sampel alat musik, not empat lagu, dan tiga lukisan.
 *   npx tsx scripts/kubah-build.ts
 * Unduhannya disimpan di kata-source/unduhan (tidak masuk git). Hasilnya di public/kubah/v1. Sumber dan lisensinya di CREDITS.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import sharp from "sharp";

const SIMPAN = "kata-source/unduhan";
const HASIL = "public/kubah/v1";
mkdirSync(SIMPAN, { recursive: true });
mkdirSync(HASIL, { recursive: true });
const ambil = (url: string) => fetch(url, { headers: { "User-Agent": "image-downloader/1.0" }, signal: AbortSignal.timeout(90_000) });
async function unduh(url: string, nama: string): Promise<Buffer> {
  const p = `${SIMPAN}/${nama}`;
  if (!existsSync(p)) {
    let r = await ambil(url);
    // Diminta pelan-pelan: tunggu sesuai permintaan servernya.
    for (let i = 0; i < 4 && r.status === 429; i++) { await new Promise((ok) => setTimeout(ok, 1000 * Math.min(60, Number(r.headers.get("retry-after")) || 15))); r = await ambil(url); }
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    writeFileSync(p, Buffer.from(await r.arrayBuffer()));
  }
  return readFileSync(p);
}

// ---- Sampel alat musik: VSCO 2 Community Edition, CC0 ----
const VSCO = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/";
type Alat = "biola" | "cello" | "harpa" | "triangle";
const SAMPEL: { alat: Alat; berkas: string; midi: number; lama: number; sr: number }[] = [
  ...([["G3", 55], ["C4", 60], ["E4", 64], ["A4", 69], ["C5", 72], ["E5", 76], ["A5", 81], ["C6", 84], ["E6", 88]] as const).map(([n, midi]) => ({ alat: "biola" as const, berkas: `Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_${n}_p.wav`, midi, lama: 2.9, sr: 24_000 })),
  ...([["C1", 36], ["G1", 43], ["D2", 50], ["A2", 57], ["E3", 64], ["B3", 71]] as const).map(([n, midi]) => ({ alat: "cello" as const, berkas: `Strings/Cello Section/susvib/susvib_${n}_v1_1.wav`, midi, lama: 3.0, sr: 16_000 })),
  ...([["D2", 38], ["A2", 45], ["E3", 52], ["B3", 59], ["F4", 65], ["C5", 72], ["G5", 79], ["D6", 86], ["A6", 93]] as const).map(([n, midi]) => ({ alat: "harpa" as const, berkas: `Strings/Harp/KSHarp_${n}_mf.wav`, midi, lama: 2.4, sr: 24_000 })),
  { alat: "triangle", berkas: "VSCO 1 Percussion/varMetal/triangle/2/triangle2_hit_p.wav", midi: 96, lama: 1.5, sr: 44_100 },
];
function bacaWav(b: Buffer): { sr: number; d: Float64Array } {
  let i = 12;
  let [ch, sr, bit] = [1, 44_100, 16];
  for (;;) {
    const id = b.toString("latin1", i, i + 4);
    const n = b.readUInt32LE(i + 4);
    if (id === "fmt ") { ch = b.readUInt16LE(i + 10); sr = b.readUInt32LE(i + 12); bit = b.readUInt16LE(i + 22); }
    if (id === "data") {
      const s = bit / 8;
      const m = Math.floor(Math.min(n, b.length - i - 8) / (s * ch));
      const d = new Float64Array(m);
      for (let k = 0; k < m; k++) { let x = 0; for (let c = 0; c < ch; c++) x += b.readIntLE(i + 8 + (k * ch + c) * s, s); d[k] = x / ch / 2 ** (bit - 1); }
      return { sr, d };
    }
    i += 8 + n + (n % 2);
  }
}
/** Turunkan sample rate dengan saringan sinc, supaya tidak ada nada palsu. */
function sampelUlang(d: Float64Array, dari: number, ke: number): Float64Array {
  const r = dari / ke;
  if (r <= 1) return d;
  const W = 16;
  const h = Math.ceil(W * r);
  const hasil = new Float64Array(Math.floor(d.length / r));
  for (let i = 0; i < hasil.length; i++) {
    const c = i * r;
    let [s, w] = [0, 0];
    for (let k = Math.max(0, Math.ceil(c - h)); k <= Math.min(d.length - 1, c + h); k++) { const x = (k - c) / r; const q = (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / W)); s += d[k]! * q; w += q; }
    hasil[i] = s / w;
  }
  return hasil;
}
/** Nada dasar sebenarnya, dicari di sekitar nada yang tertulis. Nama file kadang meleset satu oktaf. */
function nadaDasar(d: Float64Array, sr: number, midi: number): number {
  const a = d.subarray(Math.floor(sr * 0.5), Math.floor(sr * 0.5) + Math.floor(sr * 0.35));
  const cor = (f: number) => { const L = sr / f; const l = Math.floor(L); const t = L - l; let [s, e] = [0, 0]; for (let i = 0; i + l + 1 < a.length; i++) { const y = a[i + l]! * (1 - t) + a[i + l + 1]! * t; s += a[i]! * y; e += a[i]! ** 2 + y * y; } return (2 * s) / e; };
  let [terbaik, nilai] = [midi, -1];
  for (const o of [0, -12, 12]) for (let c = -70; c <= 70; c += 5) { const m = midi + o + c / 100; const v = cor(440 * 2 ** ((m - 69) / 12)) - (o === 0 ? 0 : 0.06); if (v > nilai) { nilai = v; terbaik = m; } }
  return terbaik;
}
async function susunAlat() {
  const isi: Int16Array[] = [];
  const daftar: { a: Alat; m: number; sr: number; o: number; n: number }[] = [];
  let o = 0;
  const wav = await Promise.all(SAMPEL.map((s) => unduh(VSCO + s.berkas.split("/").map(encodeURIComponent).join("/"), `vsco-${s.berkas.split("/").at(-1)!}`)));
  SAMPEL.forEach((s, i) => {
    const { sr, d } = bacaWav(wav[i]!);
    const keras = d.reduce((x, y) => Math.max(x, Math.abs(y)), 0);
    const awal = Math.max(0, d.findIndex((x) => Math.abs(x) > keras * (s.alat === "biola" || s.alat === "cello" ? 0.06 : 0.03)) - Math.floor(sr * 0.004));
    const m = s.alat === "triangle" ? s.midi : nadaDasar(d.subarray(awal), sr, s.midi);
    const p = sampelUlang(d.subarray(awal, awal + Math.ceil(sr * s.lama)), sr, s.sr);
    // Semua sampel disamakan kerasnya, supaya pindah sampel di tengah lagu tidak terdengar.
    const rms = Math.sqrt(p.reduce((x, y) => x + y * y, 0) / p.length);
    const k = Math.min(0.94 / p.reduce((x, y) => Math.max(x, Math.abs(y)), 0), 0.13 / rms);
    const n = p.length;
    const pudar = Math.floor(s.sr * (s.alat === "biola" || s.alat === "cello" ? 0.06 : 0.5));
    isi.push(Int16Array.from(p, (x, j) => Math.round(Math.max(-1, Math.min(1, x * k * Math.min(1, (n - j) / pudar))) * 32_767)));
    daftar.push({ a: s.alat, m: Math.round(m * 100) / 100, sr: s.sr, o, n });
    o += n;
    if (Math.abs(m - s.midi) > 0.3) console.log(`  ${s.berkas.split("/").at(-1)} tertulis ${s.midi}, terukur ${m.toFixed(2)}`);
  });
  const semua = new Int16Array(o);
  isi.forEach((x, i) => semua.set(x, daftar[i]!.o));
  writeFileSync(`${HASIL}/alat.bin`, Buffer.from(semua.buffer));
  console.log(`Alat musik: ${daftar.length} sampel, ${(semua.byteLength / 1e6).toFixed(2)} MB`);
  return daftar;
}

// ---- Not ----
/** [mulai, lama, nada, keras] dalam detik. */
type Not = [number, number, number, number];
interface Partitur { id: string; lama: number; ketuk: number; biola: Not[]; cello: Not[]; harpa: Not[]; triangle: Not[] }
const D = (x: number) => Math.round(x * 1000) / 1000;
/** Alat gesek hanya memainkan satu nada pada satu waktu. */
const tunggal = (n: Not[]) => n.sort((a, b) => a[0] - b[0] || b[2] - a[2]).filter((x, i, s) => i === 0 || x[0] > s[i - 1]![0] + 0.02).map((x, i, s): Not => [x[0], s[i + 1] ? Math.min(x[1], s[i + 1]![0] - x[0] + 0.06) : x[1], x[2], x[3]]);
/** `n` dalam ketukan. Ikan badut hanya memukul sekali tiap beberapa bar. */
function rapikan(id: string, tempo: number, bar: number, tiap: number, p: { biola: Not[]; cello: Not[]; harpa: Not[] }): Partitur {
  const s = 60 / tempo;
  const kali = (n: Not[]) => n.map(([t, l, m, v]): Not => [D(t * s), D(l * s), m, Math.round(v * 100) / 100]);
  const akhir = Math.max(...[...p.biola, ...p.cello, ...p.harpa].map((x) => x[0] + x[1]));
  const lama = Math.ceil(akhir / bar) * bar;
  const triangle: Not[] = [];
  for (let b = tiap * bar - bar; b < lama; b += tiap * bar) triangle.push([b, 1, 96, 0.5]);
  return { id, lama: D((lama + bar) * s), ketuk: D(s), biola: kali(tunggal(p.biola)), cello: kali(tunggal(p.cello)), harpa: kali(p.harpa.sort((a, b) => a[0] - b[0])), triangle: kali(triangle) };
}

/** Canon in D: susunan sendiri. Bas delapan nada, lalu tiga suara yang saling menyusul. */
function pachelbel(): Partitur {
  const BAS = [50, 45, 47, 42, 43, 38, 43, 45];
  const AKOR = [[62, 66, 69], [61, 64, 69], [62, 66, 71], [61, 66, 69], [62, 67, 71], [62, 66, 69], [62, 67, 71], [61, 64, 69]];
  const q = (m: number[], l: number): [number, number][] => m.map((x) => [x, l]);
  const VAR: [number, number][][] = [
    q([78, 76, 74, 73, 71, 69, 71, 73], 1), q([74, 73, 71, 69, 67, 66, 67, 64], 1),
    q([74, 78, 81, 79, 78, 74, 78, 76, 74, 71, 74, 81, 79, 83, 81, 79], 0.5), q([78, 74, 76, 85, 86, 90, 81, 83, 79, 81, 78, 74, 86, 86, 85, 85], 0.5),
    q([86, 85, 86, 74, 73, 81, 76, 78, 74, 86, 85, 83, 85, 90, 93, 95], 0.5), q([90, 88, 86, 85, 83, 81, 83, 85], 1), q([78, 76, 74, 73, 71, 69, 71, 73], 1), [[74, 4]],
  ];
  const biola: Not[] = [];
  let t = 8;
  for (const v of VAR) for (const [m, l] of v) { biola.push([t, l * 0.98, m, 0.78]); t += l; }
  const cello: Not[] = [];
  const harpa: Not[] = [];
  for (let b = 0; b < (t - 4) / 8; b++) for (let i = 0; i < 8; i++) {
    const x = b * 8 + i;
    if (x >= t - 4) break;
    cello.push([x, 0.98, BAS[i]!, 0.62]);
    const a = AKOR[i]!;
    // Mulai putaran kedua harpanya memecah akor jadi empat.
    if (b < 1) harpa.push([x, 1, a[0]!, 0.5], [x + 0.03, 1, a[1]!, 0.45], [x + 0.06, 1, a[2]!, 0.45]);
    else [a[0]! - 12, a[1]!, a[2]!, a[1]!].forEach((m, k) => harpa.push([x + k * 0.25, 1, m + (b % 3 === 2 && k > 0 ? 12 : 0), k ? 0.34 : 0.48]));
  }
  cello.push([t - 4, 4, 38, 0.62]);
  harpa.push(...[50, 57, 62, 66, 69, 74].map((m, k): Not => [t - 4 + k * 0.09, 4, m, 0.5]));
  return rapikan("pachelbel", 58, 4, 4, { biola, cello, harpa });
}
/** Salut d'amour: temanya 16 bar, dimainkan biola lalu cello. Nadanya dibaca dari rekaman domain publik. */
function elgar(): Partitur {
  const TEMA: [number, number][] = [[80, 1], [71, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [81, 3], [71, 1], [80, 1], [71, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [78, 3.5], [79, 0.5],
    [80, 1], [71, 0.5], [80, 0.5], [78, 0.5], [76, 0.5], [75, 0.5], [76, 0.5], [85, 3], [83, 0.5], [81, 0.5], [80, 1], [78, 1], [73, 1], [75, 1], [76, 4]];
  // Bas dan tiga nada akor untuk tiap bar 2/4.
  const BAR: [number, number[]][] = [[40, [64, 68, 71]], [44, [64, 68, 71]], [42, [61, 66, 69]], [47, [63, 66, 69]], [40, [64, 68, 71]], [37, [61, 64, 68]], [42, [61, 66, 69]], [47, [63, 66, 69]],
    [40, [64, 68, 71]], [40, [62, 68, 71]], [45, [61, 64, 69]], [45, [60, 64, 69]], [47, [64, 68, 71]], [47, [63, 66, 69]], [40, [64, 68, 71]], [40, [64, 68, 71]]];
  const biola: Not[] = [];
  const cello: Not[] = [];
  const harpa: Not[] = [];
  const iringi = (t0: number, basDiHarpa: boolean) => BAR.forEach(([b, a], i) => {
    const t = t0 + i * 2;
    if (basDiHarpa) harpa.push([t, 2, b, 0.5], [t + 0.02, 2, b + 12, 0.35]); else cello.push([t, 1.96, b, 0.55]);
    // Irama khasnya: akor di setengah ketukan.
    for (const [x, v] of [[0.5, 0.36], [1, 0.3], [1.5, 0.36]] as const) a.forEach((m, k) => harpa.push([t + x + k * 0.025, 0.8, m, v]));
  });
  harpa.push([0, 2, 40, 0.5], ...[0.5, 1, 1.5, 2.5, 3, 3.5].flatMap((x) => [64, 68, 71].map((m, k): Not => [x + k * 0.025, 0.8, m, 0.34])));
  let t = 4;
  for (const [m, l] of TEMA) { biola.push([t, l * 0.98, m, 0.8]); t += l; }
  iringi(4, false);
  const t2 = t;
  for (const [m, l] of TEMA) { cello.push([t, l * 0.98, m - 24, 0.82]); t += l; }
  iringi(t2, true);
  // Biola menjawab pelan di atas cello.
  for (const [x, l, m] of [[4, 3.9, 85], [12, 3.9, 87], [20, 3.9, 88], [28, 3.9, 88]] as const) biola.push([t2 + x, l, m, 0.42]);
  return rapikan("elgar", 66, 2, 8, { biola, cello, harpa });
}
/** Je te veux: transkripsi OpenScore (CC0). Suara penyanyinya jadi biola, bas pianonya jadi cello, sisanya harpa. */
async function satie(): Promise<Partitur> {
  const zip = await unduh("https://raw.githubusercontent.com/OpenScore/Lieder/main/scores/Satie,_Erik/_/Je_te_veux/lc6986302.mxl", "jtv.mxl");
  const xml = bukaZip(zip, "score.xml").toString("utf8");
  const bagian = [...xml.matchAll(/<part id="[^"]+">([\s\S]*?)<\/part>/g)].map((m) => m[1]!);
  const baca = (p: string, bar: number) => {
    const hasil: { t: number; l: number; m: number; staf: number }[] = [];
    let [t, div, awal] = [0, 1, 0];
    [...p.matchAll(/<measure[^>]*>([\s\S]*?)<\/measure>/g)].slice(0, bar).forEach((b) => {
      let [akhir, tadi] = [0, 0];
      t = awal;
      for (const e of b[1]!.matchAll(/<(note|backup|forward|attributes)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
        const isi = e[2]!;
        const n = (k: string) => Number(new RegExp(`<${k}>([-\\d.]+)</${k}>`).exec(isi)?.[1] ?? 0);
        if (e[1] === "attributes") { div = n("divisions") || div; continue; }
        const l = n("duration") / div;
        if (e[1] === "backup") { t -= l; continue; }
        if (e[1] === "forward") { t += l; continue; }
        if (/<grace/.test(isi)) continue;
        const akor = /<chord\s*\/>/.test(isi);
        const mulai = akor ? tadi : t;
        if (/<pitch>/.test(isi)) {
          const m = 12 * (n("octave") + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[/<step>(\w)/.exec(isi)![1] as "C"] + n("alter");
          const sambung = /<tie type="stop"/.test(isi) && hasil.findLast((x) => x.m === m && Math.abs(x.t + x.l - mulai) < 0.01);
          if (sambung) sambung.l += l; else hasil.push({ t: mulai, l, m, staf: n("staff") || 1 });
        }
        if (!akor) { tadi = t; t += l; }
        akhir = Math.max(akhir, t - awal);
      }
      awal += akhir;
    });
    return hasil;
  };
  const BAR = 68;
  const lagu = baca(bagian[0]!, BAR);
  const piano = baca(bagian[1]!, BAR);
  const bas = piano.filter((x) => x.m < 55 && !piano.some((y) => Math.abs(y.t - x.t) < 0.01 && y.m < x.m));
  const mulai = Math.min(...[...lagu, ...piano].map((x) => x.t));
  const not = (x: { t: number; l: number; m: number }, v: number, naik = 0): Not => [x.t - mulai, x.l * 0.97, x.m + naik, v];
  console.log(`  Satie: ${lagu.length} nada lagu, dari ${Math.min(...lagu.map((x) => x.m))} sampai ${Math.max(...lagu.map((x) => x.m))}, mulai ketukan ${lagu[0]!.t}`);
  return rapikan("satie", 150, 3, 8, { biola: lagu.map((x) => not(x, 0.8, 12)), cello: bas.map((x) => ({ ...not(x, 0.6), 1: Math.max(x.l, 1.9) }) as Not), harpa: piano.filter((x) => !bas.includes(x)).map((x) => not(x, x.t % 3 < 0.01 ? 0.42 : 0.32)) });
}
/** Clair de lune: MIDI dari Mutopia (domain publik), 27 bar pertama. */
async function debussy(): Promise<Partitur> {
  const b = await unduh("https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.mid", "clair.mid");
  const tpq = b.readUInt16BE(12);
  const not: { t: number; l: number; m: number }[] = [];
  let i = 14;
  for (let tr = 0; tr < b.readUInt16BE(10); tr++) {
    const akhir = i + 8 + b.readUInt32BE(i + 4);
    i += 8;
    let [t, st] = [0, 0];
    const nyala = new Map<number, number>();
    const varlen = () => { let v = 0; for (;;) { const x = b[i++]!; v = v * 128 + (x & 127); if (x < 128) return v; } };
    while (i < akhir) {
      t += varlen();
      if (b[i]! & 128) st = b[i++]!;
      const j = st >> 4;
      if (st === 255) { i++; const n = varlen(); i += n; } else if (st === 240 || st === 247) { const n = varlen(); i += n; } else if (j === 12 || j === 13) i++; else {
        const [m, v] = [b[i]!, b[i + 1]!];
        i += 2;
        if (j === 9 && v > 0) nyala.set(m, t); else if (j === 8 || j === 9) { const a = nyala.get(m); if (a !== undefined) { not.push({ t: a / tpq, l: (t - a) / tpq, m }); nyala.delete(m); } }
      }
    }
    i = akhir;
  }
  // Bar 9/8 berisi 4,5 ketukan seperempat.
  const batas = 27 * 4.5;
  const p = not.filter((x) => x.t < batas);
  const atas = p.filter((x) => x.m >= 65 && !p.some((y) => y.t <= x.t + 0.01 && y.t + y.l > x.t + 0.05 && y.m > x.m));
  const bawah = p.filter((x) => x.m <= 56 && !p.some((y) => Math.abs(y.t - x.t) < 0.03 && y.m < x.m));
  const n = (v: number) => (x: { t: number; l: number; m: number }): Not => [x.t, x.l * 0.98, x.m, v];
  return rapikan("debussy", 58, 4.5, 6, { biola: atas.map(n(0.62)), cello: bawah.map(n(0.55)), harpa: p.filter((x) => !atas.includes(x) && !bawah.includes(x)).map(n(0.42)) });
}
function bukaZip(b: Buffer, nama: string): Buffer {
  const akhir = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let i = b.readUInt32LE(akhir + 16);
  for (let k = 0; k < b.readUInt16LE(akhir + 10); k++) {
    const [n, x, c] = [b.readUInt16LE(i + 28), b.readUInt16LE(i + 30), b.readUInt16LE(i + 32)];
    if (b.toString("utf8", i + 46, i + 46 + n) === nama) { const o = b.readUInt32LE(i + 42); const d = o + 30 + b.readUInt16LE(o + 26) + b.readUInt16LE(o + 28); const isi = b.subarray(d, d + b.readUInt32LE(i + 20)); return b.readUInt16LE(i + 10) ? inflateRawSync(isi) : isi; }
    i += 46 + n + x + c;
  }
  throw new Error(`${nama} tidak ada di dalam zip`);
}

// ---- Lukisan ----
const LUKISAN = [
  ["rhone", "https://upload.wikimedia.org/wikipedia/commons/9/94/Starry_Night_Over_the_Rhone.jpg"],
  ["ombak", "https://upload.wikimedia.org/wikipedia/commons/a/a5/Tsunami_by_hokusai_19th_century.jpg"],
  ["ciuman", "https://upload.wikimedia.org/wikipedia/commons/4/40/The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg"],
] as const;
async function lukisan() {
  // Satu per satu, supaya tidak membebani servernya.
  for (const [n, u] of LUKISAN) {
    const h = await sharp(await unduh(u, `lukisan-${n}.jpg`), { limitInputPixels: false }).resize(1600, 1600, { fit: "inside" }).webp({ quality: 78 }).toFile(`${HASIL}/${n}.webp`);
    console.log(`Lukisan ${n}: ${h.width}x${h.height}, ${(h.size / 1e3).toFixed(0)} KB`);
  }
}
const [alat, s, d] = await Promise.all([susunAlat(), satie(), debussy(), lukisan()]);
const lagu = [s, d, elgar(), pachelbel()];
for (const l of lagu) console.log(`${l.id}: ${l.lama.toFixed(0)} detik, biola ${l.biola.length}, cello ${l.cello.length}, harpa ${l.harpa.length}, nada biola ${Math.min(...l.biola.map((x) => x[2]))}-${Math.max(...l.biola.map((x) => x[2]))}, cello ${Math.min(...l.cello.map((x) => x[2]))}-${Math.max(...l.cello.map((x) => x[2]))}`);
writeFileSync(`${HASIL}/lagu.json`, JSON.stringify({ alat, lagu }));
