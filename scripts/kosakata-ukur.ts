/**
 * Mengukur bot Adu Kata lewat simulasi: kerusakan per ronde, lama pertarungan, dan level kata yang keluar.
 *   npx tsx scripts/kosakata-ukur.ts [jumlah pertarungan per tingkat]
 */
import { existsSync, readFileSync } from "node:fs";
import { TINGKAT, type Tingkat } from "../shared/adu-kata/balance";
import { Kamus } from "../shared/adu-kata/kamus";
import { Kosakata, kataNaikKelas } from "../shared/adu-kata/kosakata";
import { acakDari } from "../shared/adu-kata/papan";
import { adu, type IdLawan, mulai, niat, URUT_LAWAN } from "../shared/adu-kata/pertarungan";
import { kataBot, Pencari } from "../shared/adu-kata/solver";

const N = Number(process.argv[2] ?? 400);
const kamus = new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8"));
const cari = new Pencari(kamus);
const SULIT = "public/kata/v1/sulit.txt";
const kos = new Kosakata(existsSync(SULIT) ? readFileSync(SULIT, "utf8") : readFileSync("content/kosakata/kosakata-sulit.csv", "utf8").split(/\r?\n/).slice(1).map((b) => { const [k, l] = b.split(","); return `${k}\t${l}\tx\tx\tx`; }).join("\n"));
export const sendiri = readFileSync("content/arti-tambahan.csv", "utf8").split(/\r?\n/).slice(1).map((b) => b.split(",")[0]!).filter((k) => k && kamus.ada(k));
cari.aturDiperiksa([...kos.semua().map((x) => x.kata), ...sendiri]);
const MENENGAH: Tingkat = { nama: "menengah", kosakata: 4_500, panjang: [1, 3, 4, 2.2, 0.7], pikir: [0, 0], buntu: 0.06, mujur: 0 };
function ukur(naik: boolean, t: 0 | 1 | 2, lawan: IdLawan | undefined) {
  let [rusak, ronde, kata, menang] = [0, 0, 0, 0];
  const level: Record<string, number> = { biasa: 0, B1: 0, B2: 0, C1: 0, C2: 0 };
  const beda = new Set<string>();
  const lama: number[] = [];
  for (let s = 1; s <= N; s++) {
    let k = mulai({ mode: "bot", seed: s, jimat: [null], lawan });
    const [a, b] = [acakDari(s * 7 + 1), acakDari(s * 7 + 2)];
    while (k.selesai === null && k.ronde < 40) {
      const kita = kataBot(cari, k.pemain[0]!.papan, MENENGAH, k.pemain[0]!.dipakai, a);
      const n = niat(k.pemain[1]!.lawan, k.ronde);
      const t0 = performance.now();
      const dia = n === "tidur" ? null : naik ? kataNaikKelas(cari, kos, k, 1, t, b) : kataBot(cari, k.pemain[1]!.papan, TINGKAT[t], k.pemain[1]!.dipakai, b, n === "bangun" ? 1 : 0);
      lama.push(performance.now() - t0);
      const x = adu(k, [kita, dia]);
      k = x.k;
      ronde++;
      rusak += x.laporan.kata[1]?.total ?? 0;
      if (dia) { kata++; const w = dia.huruf.join(""); beda.add(w); level[kos.cari(w)?.level ?? "biasa"]!++; }
    }
    if (k.selesai === 0) menang++;
  }
  lama.sort((x, y) => x - y);
  const persen = (x: number) => `${((x / kata) * 100).toFixed(0)}%`;
  return { "rusak/ronde": (rusak / ronde).toFixed(2), ronde: (ronde / N).toFixed(1), "kita menang": `${((menang / N) * 100).toFixed(0)}%`, biasa: persen(level.biasa! + level.B1!), B2: persen(level.B2!), C1: persen(level.C1!), C2: persen(level.C2!), "C1+C2": persen(level.C1! + level.C2!), "kata beda": beda.size, "ms p99": lama[Math.floor(lama.length * 0.99)]!.toFixed(1) };
}
const tabel: Record<string, ReturnType<typeof ukur>> = {};
for (const t of [0, 1, 2] as const) for (const naik of [false, true]) tabel[`${TINGKAT[t].nama} ${naik ? "naik kelas" : "biasa"}`] = ukur(naik, t, undefined);
console.table(tabel);
if (process.argv.includes("--lawan")) { const l: typeof tabel = {}; for (const x of URUT_LAWAN) for (const naik of [false, true]) l[`${x} ${naik ? "naik" : "biasa"}`] = ukur(naik, x === "bebi" ? 0 : 1, x); console.table(l); }
