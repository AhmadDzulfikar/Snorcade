import { describe, expect, it } from "vitest";
import { keAdegan, orangBaru, rapikanRamai, tempatFoto, tinggiRamai, urutLukis } from "../../client/foto/adegan";
import { FRAME } from "../../client/foto/data/frame";

/** Muka di kamera laptop biasa: jarak, tinggi duduk, dan geseran yang berbeda-beda. */
const muka = (h: number, u: number, mata: number) => ({ x: u - h * 0.28, y: mata - h * 0.38, w: h * 0.56, h, terang: 0.5, puncak: 0.8, kulit: [0.4, 0.33, 0.27] as [number, number, number] });
const ORANG = [muka(0.3, 0.5, 0.42), muka(0.22, 0.36, 0.5), muka(0.38, 0.62, 0.4), muka(0.27, 0.55, 0.33), muka(0.44, 0.48, 0.38)];
const S = 16 / 9;
interface Badan { x: number; mata: number; t: number }
/** Ada di balik kepala atau bahu orang ini. Ukurannya sengaja sedikit lebih besar daripada orang sungguhan. */
const tertutup = (b: Badan, X: number, Y: number) => {
  const [dx, dy] = [(X - b.x) / b.t, (Y - b.mata) / b.t];
  return (dx / 0.52) ** 2 + ((dy + 0.12) / 0.82) ** 2 < 1 || (Math.abs(dx) < 1.3 && dy > 0.74 + 0.35 * (dx / 1.3) ** 2);
};

describe("susunan foto ramai-ramai", () => {
  const aspek = [...new Set(FRAME.flatMap((f) => f.foto.map((k) => k.w / k.h)))];
  it("tidak ada wajah yang tertutup atau terpotong di posisi awal, untuk 3 dan 4 orang di semua frame", () => {
    expect(aspek.length).toBeGreaterThan(3);
    let dicek = 0;
    for (const a of aspek) for (const n of [3, 4]) for (let geser = 0; geser < ORANG.length; geser++) {
      const m = Array.from({ length: n }, (_, i) => ORANG[(i * 2 + geser) % ORANG.length]!);
      const badan = m.map((q, i): Badan => {
        const o = rapikanRamai(i, m, S, a, orangBaru());
        const [x, mata] = keAdegan(o, S, a, q.x + q.w / 2, q.y + q.h * 0.38);
        return { x, mata, t: q.h * o.letak.z };
      });
      const urut = urutLukis(n, -1);
      badan.forEach((b, i) => {
        // Ukuran kepala sama, dan yang di belakang 10% lebih kecil.
        expect(b.t / tinggiRamai(n, a)).toBeCloseTo(tempatFoto(n)[i]!.skala, 5);
        const diDepan = urut.slice(urut.indexOf(i) + 1).map((k) => badan[k]!);
        for (let s = 0; s < 24; s++) for (const j of [0.5, 1]) {
          const [X, Y] = [b.x + Math.cos((s / 24) * 6.2832) * 0.34 * b.t * j, b.mata + 0.12 * b.t + Math.sin((s / 24) * 6.2832) * 0.5 * b.t * j];
          expect(X > 0 && X < a && Y > 0 && Y < 1, `aspek ${a.toFixed(2)}, ${n} orang, wajah ${i} keluar`).toBe(true);
          expect(diDepan.some((d) => tertutup(d, X, Y)), `aspek ${a.toFixed(2)}, ${n} orang, wajah ${i} tertutup`).toBe(false);
          dicek++;
        }
      });
      // Tidak ada badan yang melayang: tepi bawah kamera sampai ke tepi foto, atau tersembunyi di balik baris depan.
      m.forEach((_, i) => {
        const o = rapikanRamai(i, m, S, a, orangBaru());
        const bawah = keAdegan(o, S, a, 0.5, 1)[1];
        if (tempatFoto(n)[i]!.naik <= 0) expect(bawah).toBeGreaterThan(0.999);
        else expect((bawah - badan[0]!.mata) / badan[0]!.t).toBeGreaterThan(0.95);
      });
    }
    expect(dicek).toBeGreaterThan(5_000);
  });
  it("yang minta di depan digambar paling akhir, selebihnya menurut barisannya", () => {
    expect(urutLukis(3, -1)).toEqual([0, 2, 1]);
    expect(urutLukis(4, -1)).toEqual([1, 2, 0, 3]);
    expect(urutLukis(4, 1)).toEqual([2, 0, 3, 1]);
  });
});
