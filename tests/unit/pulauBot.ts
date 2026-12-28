import { expect } from "vitest";
import { Balapan } from "../../shared/balap/balapan";
import { DT } from "../../shared/balap/kart";
import { PULAU } from "../../shared/balap/lintasan";
import { acakDari, bentukBot, LAWAN, type Tingkat } from "../../shared/balap/supir";

const N = Number(process.env.BALAPAN ?? 60);
/** Batas wajar rata-rata total waktu tiap tingkat, dalam detik. Urut dari yang paling santai. */
const TOTAL = [[163, 180], [150, 163], [136, 150]] as const;

/** Lima bot dan satu "pemain" yang dikemudikan komputer. Satu tingkat per file, supaya jalan paralel. */
export function ujiPulau(tingkat: Tingkat) {
  const total: number[] = [];
  let menang = 0;
  let sebaran = 0;
  let bagian = 0;
  for (let u = 0; u < N; u++) {
    const bentuk = bentukBot(u + 1, tingkat, true);
    const urut = LAWAN.map((s, i) => [acakDari(u * 31 + i)(), s] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const r = new Balapan(PULAU, [
      ...urut.map((s, i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat, bentuk: bentuk[i], rnd: acakDari(u * 97 + i) })),
      { id: "aku", nama: "Aku", manusia: true, lokal: true, tingkat, bentuk: 0.97, rnd: acakDari(u * 5 + 77) },
    ], 0.5, u + 1);
    const aku = r.peserta.at(-1)!;
    const diam = new Map<string, number>();
    const kena = new Map<string, number>();
    let pemimpin: string | null = null;
    let hitung = 0;
    while (r.peserta.some((p) => p.total === null) && r.waktu < 400) {
      r.langkah(new Map());
      if (++hitung % 18 === 0 && aku.total === null) r.barang!.putuskanBot(aku, 1);
      for (const e of r.barang!.kejadian) if (e.jenis === "kena") {
        const lalu = kena.get(e.siapa) ?? -9;
        expect(r.waktu - lalu, "kena dua serangan dalam 2,5 detik").toBeGreaterThan(2.45);
        kena.set(e.siapa, r.waktu);
      }
      const p1 = r.peserta.find((p) => p.posisi === 1)!;
      if (!pemimpin && r.lapKe(p1) === 3) pemimpin = p1.id;
      if (r.waktu > 2) for (const p of r.peserta) {
        if (p.total !== null || p.kart.camar > 0) continue;
        const m = Math.hypot(p.kart.vx, p.kart.vz) < 1.5 ? (diam.get(p.id) ?? 0) + DT : 0;
        diam.set(p.id, m);
        if (m > 3) throw new Error(`${p.nama} tersangkut di ruas ${p.kart.di.r} meter ${p.kart.di.s.toFixed(0)}`);
      }
    }
    for (const p of r.peserta) expect(p.total, `${p.nama} tidak finish`).not.toBeNull();
    const t = r.peserta.map((p) => p.total!);
    total.push(...t);
    sebaran += (Math.max(...t) - Math.min(...t)) / 1000 / N;
    bagian += r.barang!.bagianKePemain() / N;
    if (r.peserta.find((p) => p.posisi === 1)!.id === pemimpin) menang++;
  }
  const rata = total.reduce((a, b) => a + b, 0) / total.length / 1000;
  if (process.env.STAT) console.log(`STAT tingkat ${tingkat}: total ${rata.toFixed(1)}, sebaran ${sebaran.toFixed(1)}, pemimpin lap 3 menang ${((menang / N) * 100).toFixed(0)}%, serangan ke pemain ${(bagian * 100).toFixed(0)}%`);
  expect(rata).toBeGreaterThan(TOTAL[tingkat][0]);
  expect(rata).toBeLessThan(TOTAL[tingkat][1]);
  expect(bagian).toBeLessThanOrEqual(0.4);
  if (tingkat === 1) { expect(sebaran).toBeGreaterThan(6); expect(sebaran).toBeLessThan(12); }
  if (N >= 60) { expect(menang / N).toBeGreaterThanOrEqual(0.45); expect(menang / N).toBeLessThanOrEqual(0.65); }
}
