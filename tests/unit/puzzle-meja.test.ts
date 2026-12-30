import { describe, expect, it } from "vitest";
import { ambil, batasMeja, bukaRingkas, cariCocok, dariMeja, jarakTempel, keMeja, kemajuan, mejaBaru, ringkas, satukan, selesai, tempatDi, tumpahkan, ukuranKeping } from "../../shared/puzzle/aturan";
import { MejaPemain } from "../../shared/puzzle/pemain";
import { garisKeping, luas, pinggiran, potong, pusatKeping, tetanggaSemua } from "../../shared/puzzle/potong";
import { gabungRekor, jamPuzzle, papanRekor, papanSemuaGambar, type Rekor, sah, sebelumnya, setara, tulisLama, tulisSelisih } from "../../shared/puzzle/rekor";

const siapkan = (o: { gaya?: "klasik" | "liar" | "beling"; jumlah?: number; mode?: "garis" | "polos"; putar?: boolean } = {}) => {
  const p = potong({ gaya: o.gaya ?? "klasik", jumlah: o.jumlah ?? 60, rasio: 1.5, benih: 11, kejutan: o.gaya !== "beling" });
  const n = p.keping.length;
  const pusat = pusatKeping(p);
  const dasar = { n, w: p.w, h: p.h, mode: o.mode ?? "polos", putar: o.putar ?? false } as const;
  const meja = mejaBaru(dasar, tumpahkan(dasar, pusat, 77));
  const pemain = new MejaPemain(() => {});
  pemain.meja = meja;
  pemain.tetangga = tetanggaSemua(p);
  return { p, meja, pemain, pusat, n };
};

describe("tumpahan", () => {
  it.each([[60, false], [500, true], [2000, false]] as const)("%i keping: di dalam meja, papannya kosong, dan tidak ada yang tertutup lebih dari setengahnya", (jumlah, putar) => {
    const p = potong({ gaya: "klasik", jumlah, rasio: 1.5, benih: 2, kejutan: false });
    const d = { n: p.keping.length, w: p.w, h: p.h, putar };
    const pusat = pusatKeping(p);
    const t = tumpahkan(d, pusat, 9);
    const b = batasMeja(d);
    const u = ukuranKeping(d);
    const di = t.map((q, i) => keMeja(q, ...pusat[i]!));
    expect(di.every(([x, y]) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)).toBe(true);
    expect(di.some(([x, y]) => x > -u * 0.45 && x < d.w + u * 0.45 && y > -u * 0.45 && y < d.h + u * 0.45)).toBe(false);
    // Tertutup dihitung sebagai kotak sebesar keping. Yang di atasnya hanya yang nomornya lebih besar.
    let parah = 0;
    for (let i = 0; i < di.length; i++) {
      let tutup = 0;
      for (let j = i + 1; j < di.length; j++) { const [dx, dy] = [Math.abs(di[i]![0] - di[j]![0]), Math.abs(di[i]![1] - di[j]![1])]; if (dx < u && dy < u) tutup += (1 - dx / u) * (1 - dy / u); }
      parah = Math.max(parah, tutup);
    }
    expect(parah).toBeLessThan(0.62);
    expect(new Set(t.map((q) => q.k)).size).toBe(putar ? 4 : 1);
  }, 20_000);
});

describe("menempel", () => {
  it("tempat dan putaran bolak-balik persis", () => {
    for (const k of [0, 1, 2, 3]) { const t = { k, x: 120, y: -45 }; expect(dariMeja(t, ...keMeja(t, 700, 333))).toEqual([700, 333]); expect(keMeja(tempatDi(k, 10, 20, 500, 600), 10, 20)).toEqual([500, 600]); }
  });
  it("hanya ke tetangga aslinya, juga saat diputar, dan tidak pernah kalau miringnya beda", () => {
    const { meja, pemain, p, n } = siapkan({ putar: true });
    const t = pemain.tetangga;
    const u = jarakTempel(meja, 0);
    for (let i = 0; i < n; i++) for (const k of [0, 1, 2, 3]) {
      const g = meja.kelompok.get(i)!;
      const tetangga = new Set(t[i]!.map((x) => x.keping));
      for (let j = 0; j < n; j++) if (j !== i) Object.assign(meja.kelompok.get(j)!, { k: 0, x: 900_000 + j * 50_000, y: 0 });
      // Tetangga asli di tempat yang pas dan miring yang sama.
      for (const j of tetangga) {
        const q = meja.kelompok.get(j)!;
        Object.assign(g, { k, x: 1000, y: 2000 }); Object.assign(q, { k, x: 1000 + u * 0.6, y: 2000 - u * 0.6 });
        expect(cariCocok(meja, i, t, u)).toBe(j);
        q.k = (k + 1) % 4;
        expect(cariCocok(meja, i, t, u)).toBeNull();
        Object.assign(q, { k, x: 1000 + u * 1.1, y: 2000 });
        expect(cariCocok(meja, i, t, u)).toBeNull();
        q.x = 900_000 + j * 50_000;
      }
      // Bukan tetangga, walau ditaruh persis: diam saja.
      const asing = [...Array(n).keys()].find((j) => j !== i && !tetangga.has(j) && !t[j]!.some((x) => x.keping === i))!;
      Object.assign(meja.kelompok.get(asing)!, { k, x: 1000, y: 2000 });
      expect(cariCocok(meja, i, t, u)).toBeNull();
    }
    expect(p.keping.length).toBe(n);
  });
  it("jarak tempelnya 22% dari ukuran keping, dan minimal 10 piksel di layar", () => {
    const { meja } = siapkan();
    const u = ukuranKeping(meja);
    expect(jarakTempel(meja, u / 200)).toBeCloseTo(u * 0.22);
    expect(jarakTempel(meja, u / 30)).toBeCloseTo(u / 3);
  });
  it("menyatukan yang jauh atau sedang dipegang orang lain ditolak", () => {
    const { meja } = siapkan();
    expect(satukan(meja, 0, 1, 0)).toBeNull();
    const [a, b] = [meja.kelompok.get(0)!, meja.kelompok.get(1)!];
    Object.assign(b, { x: a.x, y: a.y });
    ambil(meja, 1, 3);
    expect(satukan(meja, 0, 1, 0)).toBeNull();
    expect(ambil(meja, 1, 0)).toBe(false);
    b.pegang = null;
    expect(satukan(meja, 0, 1, 0)!.isi).toEqual([0, 1]);
  });
});

describe("dari awal sampai selesai", () => {
  it.each([["garis", false], ["garis", true], ["polos", false], ["polos", true]] as const)("mode %s, terputar %s", (mode, putar) => {
    for (const gaya of ["klasik", "liar", "beling"] as const) {
      const { meja, pemain, n, p } = siapkan({ mode, putar, gaya });
      const tepi = pinggiran(p);
      let langkah = 0;
      expect(kemajuan(meja)).toBe(0);
      while (!selesai(meja) && langkah++ < n * 3) {
        const g = [...meja.kelompok.values()].filter((x) => !x.kunci).sort((a, b) => a.isi.length - b.isi.length)[0]!;
        pemain.ambil([g.id]);
        if (mode === "garis") { while (g.k) pemain.putar(g.id, 0, 0); pemain.geser(g.id, { k: 0, x: 40, y: -60 }); } else {
          // Dibawa ke salah satu tetangganya, dengan tangan yang tidak persis.
          const luar = g.isi.flatMap((i) => pemain.tetangga[i]!).find((t) => meja.di[t.keping] !== g.id)!;
          const q = meja.kelompok.get(meja.di[luar.keping]!)!;
          while (g.k !== q.k) pemain.putar(g.id, 0, 0);
          pemain.geser(g.id, { k: q.k, x: q.x + 55, y: q.y - 35 });
        }
        const sebelum = kemajuan(meja);
        expect(pemain.taruh([g.id], 0, tepi)).not.toBeNull();
        expect(kemajuan(meja)).toBeGreaterThan(sebelum);
      }
      expect(selesai(meja), `${gaya} ${mode}`).toBe(true);
      expect(kemajuan(meja)).toBe(1);
    }
  });
  it("simpanan ringkas bisa dibuka lagi persis sama, dan yang rusak ditolak", () => {
    const { meja, pemain } = siapkan({ jumlah: 150 });
    meja.nampan[2] = { nama: "langit", warna: 2 };
    meja.kelompok.get(4)!.nampan = 2;
    const [a, b] = [meja.kelompok.get(0)!, meja.kelompok.get(1)!];
    Object.assign(b, { x: a.x, y: a.y });
    pemain.ambil([1]); pemain.taruh([1], 0);
    const r = ringkas(meja);
    const m = bukaRingkas(JSON.parse(JSON.stringify(r)))!;
    expect(ringkas(m)).toEqual(r);
    expect(m.kelompok.get(4)!.nampan).toBe(2);
    expect(bukaRingkas({ ...r, g: r.g.slice(1) })).toBeNull();
    expect(bukaRingkas({ ...r, g: [...r.g, r.g[0]!] })).toBeNull();
    expect(bukaRingkas({ ...r, n: 9_999 })).toBeNull();
  });
  it("luas semua keping sama dengan luas gambarnya", () => { const { p } = siapkan(); expect(p.keping.reduce((s, _, i) => s + luas(garisKeping(p, i)), 0)).toBe(p.w * p.h); });
});

describe("rekor", () => {
  const r = (id: string, lama: number, tanggal: number, x: Partial<Rekor> = {}): Rekor => ({ id, gambar: "ombak", judul: "Ombak", jumlah: 150, gaya: "ombak", kejutan: false, mode: "garis", putar: false, lama, pemain: ["Delf"], tanggal, petunjuk: 0, ...x });
  const semua = [r("a", 900_000, 1), r("b", 700_000, 2), r("c", 800_000, 3), r("d", 100, 4, { mode: "polos" }), r("e", 100, 5, { jumlah: 300 }), r("f", 100, 6, { gaya: "liar" }), r("g", 100, 7, { putar: true }), r("h", 100, 8, { kejutan: true }), r("i", 650_000, 9, { gambar: "kota" })];
  it("tidak pernah membandingkan mode, jumlah, gaya, atau pilihan putar yang berbeda", () => {
    const p = papanRekor(semua, semua[0]!);
    expect(p.map((x) => [x.id, x.peringkat, x.selisih])).toEqual([["b", 1, -200_000], ["c", 2, 100_000], ["a", 3, null]]);
    expect(papanSemuaGambar(semua, semua[0]!).map((x) => x.id)).toEqual(["i", "b", "c", "a"]);
    for (const k of ["d", "e", "f", "g", "h", "i"]) expect(setara(semua[0]!, semua.find((x) => x.id === k)!)).toBe(false);
    expect(sebelumnya(semua, semua[2]!)!.id).toBe("b");
  });
  it("catatan dua laptop disatukan tanpa kembar, dan yang ngawur tidak ikut", () => {
    const g = gabungRekor([semua[0]!, semua[1]!], [semua[1]!, semua[2]!, { ...semua[3]!, lama: -5 }, { id: "x" } as Rekor]);
    expect(g.map((x) => x.id)).toEqual(["a", "b", "c"]);
    expect(sah({ ...semua[0]!, pemain: ["<b>x</b>"] })).toBe(true);
    expect(sah({ ...semua[0]!, mode: "curang" })).toBe(false);
  });
  it("menulis waktu dengan bahasa manusia", () => {
    expect([tulisLama(6_130_000), tulisLama(725_000), tulisLama(9_000)]).toEqual(["1j 42m", "12m 5d", "9d"]);
    expect(tulisSelisih(-720_000)).toBe("12 menit lebih cepat dari terakhir");
    expect(tulisSelisih(3_720_000)).toBe("1 jam 2 menit lebih lama dari terakhir");
    expect(jamPuzzle(2_530_000)).toBe("0:42:10");
  });
});
