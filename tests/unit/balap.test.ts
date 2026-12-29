import { describe, expect, it } from "vitest";
import { Balapan, type BahanPeserta } from "../../shared/balap/balapan";
import { Jalur } from "../../shared/balap/jalur";
import { DT, kartBaru, laju, langkahKart, type Setir } from "../../shared/balap/kart";
import { MINI } from "../../shared/balap/lintasan";
import { acakDari, LAWAN, type Tingkat } from "../../shared/balap/supir";
import { TUNING } from "../../shared/balap/tuning";

const GAS: Setir = { gas: 1, rem: false, belok: 0, drift: false };
const bots = (tingkat: Tingkat, seed: number): BahanPeserta[] => LAWAN.map((s, i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat, rnd: acakDari(seed * 97 + i) }));

describe("lintasan", () => {
  const j = new Jalur(MINI);
  it("ukurannya sesuai rencana dan ruas yang berbeda tidak bertabrakan", () => {
    expect(j.panjang).toBeGreaterThan(400);
    expect(j.panjang).toBeLessThan(450);
    for (let a = 0; a < j.n; a += 2) for (let b = a + 36; b < j.n && b - a < j.n - 36; b += 2)
      expect(Math.hypot(j.x[a]! - j.x[b]!, j.z[a]! - j.z[b]!)).toBeGreaterThan(MINI.tembok * 2 + 1.5);
  });
  it("proyeksi dan titik saling cocok", () => {
    for (let s = 0; s < j.panjang; s += 7.3) for (const d of [-4, 0, 3]) {
      const p = j.titik(s, d);
      const q = j.proyeksi(p.x, p.z);
      expect(q.d).toBeCloseTo(d, 0);
      expect(Math.abs(q.s - s) % j.panjang).toBeLessThan(1.2);
    }
  });
});

describe("rasa mengemudi", () => {
  const j = new Jalur(MINI);
  it("mencapai 90% kecepatan maksimal dalam 2,2 detik", () => {
    const k = kartBaru(j, 2, 3.2);
    for (let t = 0; t < TUNING.waktu90; t += DT) langkahKart(k, GAS, j);
    expect(laju(k) / TUNING.kecepatanMaks).toBeCloseTo(0.9, 1);
  });
  it("hasilnya sama di 30 fps dan 120 fps", () => {
    const main = (fps: number) => {
      const k = kartBaru(j, 2, 0);
      let sisa = 0;
      let langkah = 0;
      while (langkah < 600) {
        sisa += 1 / fps;
        while (sisa >= DT - 1e-9 && langkah < 600) { langkahKart(k, { ...GAS, belok: Math.sin(langkah / 50) * 0.4, drift: langkah % 200 > 120 }, j); sisa -= DT; langkah++; }
      }
      return [k.x, k.z, k.arah];
    };
    const [a, b] = [main(30), main(120)];
    a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));
  });
  it("menabrak tembok: tetap meluncur, tidak berhenti dan tidak berputar balik", () => {
    const k = kartBaru(j, 5, 0);
    for (let i = 0; i < 120; i++) langkahKart(k, GAS, j);
    k.arah += 0.5;
    let min = Infinity;
    for (let i = 0; i < 90; i++) { langkahKart(k, GAS, j); min = Math.min(min, Math.hypot(k.vx, k.vz)); }
    expect(min).toBeGreaterThan(4);
    expect(Math.abs(k.di.d)).toBeLessThanOrEqual(MINI.tembok - 0.85);
    expect(Math.cos(k.arah) * j.tx[k.di.i]! + Math.sin(k.arah) * j.tz[k.di.i]!).toBeGreaterThan(0.7);
  });
  it("drift 0,7 dan 1,5 detik memberi boost kecil dan besar", () => {
    for (const [lama, kali] of [[0.8, TUNING.boostKecil], [1.7, TUNING.boostBesar], [0.3, 1]] as const) {
      const k = kartBaru(j, 90, -2);
      k.vx = Math.cos(k.arah) * 18;
      k.vz = Math.sin(k.arah) * 18;
      for (let t = 0; t < lama; t += DT) langkahKart(k, { ...GAS, belok: 0.5, drift: true }, j);
      langkahKart(k, GAS, j);
      expect(k.boost > 0 ? k.boostKali : 1).toBe(kali);
    }
  });
});

describe("start cepat", () => {
  const coba = (tekanDi: number, otomatis: boolean) => {
    const r = new Balapan(MINI, [{ id: "a", nama: "A", manusia: true, lokal: true }], 1);
    let boost = false;
    let selip = false;
    while (r.waktu < 1) {
      const t = r.waktu >= tekanDi;
      r.langkah(new Map([["a", otomatis ? { ...GAS, drift: t && r.waktu < tekanDi + 1, otomatis } : { ...GAS, gas: t ? 1 : 0 }]]));
      boost ||= r.peserta[0]!.kart.boost > 0;
      selip ||= r.peserta[0]!.kart.selip > 0;
    }
    return { boost, selip, jalan: laju(r.peserta[0]!.kart) > 3 };
  };
  it.each([false, true])("tepat waktu dapat boost, kecepatan membuat selip, telat biasa saja (HP: %s)", (hp) => {
    expect(coba(-0.1, hp)).toEqual({ boost: true, selip: false, jalan: true });
    expect(coba(-0.8, hp)).toMatchObject({ boost: false, selip: true });
    expect(coba(0.6, hp)).toMatchObject({ boost: false, selip: false });
  });
});

describe("aturan lap", () => {
  it("mundur melewati garis start atau memotong jalan tidak menambah lap", () => {
    const r = new Balapan(MINI, [{ id: "a", nama: "A", manusia: true, lokal: true }], 0);
    const p = r.peserta[0]!;
    const taruh = (s: number) => { const t = r.jalur.titik(s, 0); Object.assign(p.kart, { x: t.x, z: t.z, arah: t.arah, vx: 0, vz: 0 }); p.kart.di = r.jalur.proyeksi(t.x, t.z); r.langkah(new Map([["a", { ...GAS, gas: 0 }]])); };
    const L = r.jalur.panjang;
    for (let u = 0; u < 5; u++) for (const s of [3, L - 6, L - 40, L - 6, 3]) taruh(s);
    expect(p.lap).toHaveLength(0);
    for (const s of [3, L * 0.5, L * 0.9, 3]) taruh(s);
    expect(p.lap).toHaveLength(0);
    for (let u = 0; u < 2; u++) for (let s = 1; s < L; s += 8) taruh(s);
    taruh(2);
    expect(p.lap.length).toBe(2);
  });
});

describe("bot", () => {
  it("20 balapan per tingkat: semua finish, tidak ada yang tersangkut, dan urutan tingkatnya benar", () => {
    const rata = ([0, 1, 2] as const).map((tingkat) => {
      const semua: number[] = [];
      const menang: Record<string, number> = {};
      for (let u = 0; u < 20; u++) {
        const r = new Balapan(MINI, bots(tingkat, u + 1), 0.5);
        const pelan = new Map<string, number>();
        while (r.peserta.some((p) => p.total === null) && r.waktu < 200) {
          r.langkah(new Map());
          if (r.waktu > 2) for (const p of r.peserta) {
            if (p.total !== null) continue;
            const m = Math.hypot(p.kart.vx, p.kart.vz) < 1.5 ? (pelan.get(p.id) ?? 0) + DT : 0;
            pelan.set(p.id, m);
            expect(m, `${p.nama} tersangkut`).toBeLessThan(3);
          }
        }
        for (const p of r.peserta) { expect(p.total, `${p.nama} tidak finish`).not.toBeNull(); semua.push(p.total!); }
        const juara = r.peserta.find((p) => p.posisi === 1)!.nama;
        menang[juara] = (menang[juara] ?? 0) + 1;
      }
      semua.sort((a, b) => a - b);
      const r = semua.reduce((a, b) => a + b, 0) / semua.length;
      if (process.env.STAT) console.log(tingkat, "rata", (r / 1000).toFixed(1), "tercepat", semua[0]! / 1000, "terlama", semua.at(-1)! / 1000, JSON.stringify(menang));
      return r;
    });
    expect(rata[0]).toBeGreaterThan(rata[1]!);
    expect(rata[1]).toBeGreaterThan(rata[2]!);
    // Hitungannya sendiri makan sekitar 50 detik di laptop ini, dan lebih lama kalau tes lain ikut berjalan.
  }, 180_000);
});
