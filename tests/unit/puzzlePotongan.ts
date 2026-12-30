import { expect, it } from "vitest";
import { BISA_KEJUTAN, GAYA, garisKeping, periksa, potong, type Potongan } from "../../shared/puzzle/potong";

/**
 * Tidak ada tumpang tindih: di titik acak mana pun, tepat satu keping yang menutupinya.
 * Jumlah luas yang persis sama, ditambah ini, berarti tidak ada celah juga.
 */
function tutupan(p: Potongan, titik: number): string {
  const l = Math.sqrt((p.w * p.h) / p.keping.length) * 1.5;
  const gw = Math.ceil(p.w / l) + 1;
  const petak = new Map<number, number[]>();
  const garis = p.keping.map((_, i) => garisKeping(p, i));
  garis.forEach((t, i) => { let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0]; for (let k = 0; k < t.length; k += 2) { x0 = Math.min(x0, t[k]!); x1 = Math.max(x1, t[k]!); y0 = Math.min(y0, t[k + 1]!); y1 = Math.max(y1, t[k + 1]!); } for (let b = Math.floor(y0 / l); b <= Math.floor(y1 / l); b++) for (let a = Math.floor(x0 / l); a <= Math.floor(x1 / l); a++) { const id = b * gw + a; const q = petak.get(id); if (q) q.push(i); else petak.set(id, [i]); } });
  let a = 12345;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < titik; n++) {
    // Setengah satuan, jadi titiknya tidak pernah tepat di garis tegak atau mendatar.
    const [x, y] = [Math.floor(r() * p.w) + 0.5, Math.floor(r() * p.h) + 0.5];
    let kena = 0;
    for (const i of petak.get(Math.floor(y / l) * gw + Math.floor(x / l)) ?? []) {
      const t = garis[i]!;
      let d = false;
      for (let k = 0, j = t.length - 2; k < t.length; j = k, k += 2) if (t[k + 1]! > y !== t[j + 1]! > y && x < ((t[j]! - t[k]!) * (y - t[k + 1]!)) / (t[j + 1]! - t[k + 1]!) + t[k]!) d = !d;
      if (d) kena++;
    }
    if (kena !== 1) return `${kena} keping di ${x},${y}`;
  }
  return "";
}
/** Setiap gaya, 20 benih, dengan dan tanpa kepingan kejutan. */
export function ujiPotongan(jumlah: number) {
  for (const gaya of GAYA) for (const kejutan of BISA_KEJUTAN.includes(gaya) ? [false, true] : [false]) it(`${gaya}${kejutan ? " dengan kejutan" : ""}, ${jumlah} keping, 20 benih`, () => {
    for (let benih = 0; benih < 20; benih++) {
      const p = potong({ gaya, jumlah, rasio: [1.5, 1.33, 0.75, 1, 1.78][benih % 5]!, benih: benih * 31 + 1, kejutan });
      expect(periksa(p), `benih ${benih}`).toEqual({ ok: true, luas: 1, rusak: 0 });
      expect(tutupan(p, 400), `benih ${benih}`).toBe("");
      if (kejutan) expect(p.figur.filter(Boolean).length).toBeGreaterThanOrEqual(3);
    }
  }, 240_000);
}
