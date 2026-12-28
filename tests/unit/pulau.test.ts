import { describe, expect, it } from "vitest";
import { Balapan } from "../../shared/balap/balapan";
import { Jalur } from "../../shared/balap/jalur";
import { DT, kartBaru, type Kejadian, langkahKart, type Setir } from "../../shared/balap/kart";
import { PULAU } from "../../shared/balap/lintasan";
import { acakDari, LAWAN, type Tingkat } from "../../shared/balap/supir";

const GAS: Setir = { gas: 1, rem: false, belok: 0, drift: false };
const j = new Jalur(PULAU);
/** Rata-rata lap kedua dan ketiga, satu kart tanpa lawan, dengan rute yang ditentukan. */
function lap(tingkat: Tingkat, rute: number[], ulang = 2) {
  const semua: number[] = [];
  for (let u = 0; u < ulang; u++) {
    const r = new Balapan(PULAU, [{ id: "a", nama: "A", manusia: false, lokal: true, sifat: LAWAN[1]!, tingkat, rnd: acakDari(u + 1) }], 0.1);
    const p = r.peserta[0]!;
    p.supir.pilihRute = () => {};
    p.supir.rute = new Set(rute);
    while (p.total === null && r.waktu < 300) r.langkah(new Map());
    expect(p.total).not.toBeNull();
    semua.push(...p.lap.slice(1));
  }
  return semua.reduce((a, b) => a + b, 0) / semua.length / 1000;
}

describe("bentuk Pulau Tempurung", () => {
  it("sekitar 1.200 m, dengan tujuh bagian berurutan", () => {
    expect(j.panjang).toBeGreaterThan(1150);
    expect(j.panjang).toBeLessThan(1250);
    expect([...new Set(j.bagian.map((b) => b.id))]).toEqual(["pantai", "dermaga", "hutan", "goa", "tebing", "kampung", "sirip"]);
  });
  it("cabang tersambung mulus dengan jalan utama", () => {
    for (const c of j.cabang) for (const [i, s] of [[0, c.masuk], [c.ruas.n - 1, c.keluar]] as const) {
      const p = j.titik(s, 0);
      expect(Math.hypot(p.x - c.ruas.x[i]!, p.z - c.ruas.z[i]!)).toBeLessThan(7);
      expect(Math.abs(p.y - c.ruas.y[i]!)).toBeLessThan(0.15);
    }
  });
});

describe("loncatan wajib", () => {
  // Kecepatan terendah yang mungkin: berhenti total tepat sebelum daun boost, lalu cuma menekan gas.
  const loncat = (di: number, fps: number, geser: number) => {
    const b = j.boost.filter((x) => x.dorong && x.di < di).at(-1)!;
    const k = kartBaru(j, b.di - 3, geser);
    const e: Kejadian[] = [];
    let sisa = 0;
    let udara = 0;
    for (let t = 0; t < 9; t += 1 / fps) {
      sisa += 1 / fps;
      while (sisa >= DT - 1e-9) {
        sisa -= DT;
        const tuju = j.titik(k.di.s + 9, geser);
        const beda = Math.atan2(tuju.z - k.z, tuju.x - k.x) - k.arah;
        langkahKart(k, { ...GAS, belok: Math.max(-1, Math.min(1, Math.atan2(Math.sin(beda), Math.cos(beda)) * 2)) }, j, e);
        if (k.udara) udara += DT;
      }
      if (e.some((x) => x.jenis === "mendarat" || x.jenis === "cemplung")) break;
    }
    return { jenis: e.map((x) => x.jenis), udara };
  };
  it.each([30, 120])("selalu sampai walau mulai dari berhenti, di %i fps", (fps) => {
    for (const l of PULAU.lompat) for (const geser of [-3.5, 0, 3.5]) {
      const h = loncat(l.di, fps, geser);
      expect(h.jenis).toContain("mendarat");
      expect(h.jenis).not.toContain("cemplung");
      expect(h.udara).toBeGreaterThan(0.55);
      expect(h.udara).toBeLessThan(1.35);
    }
  });
  it("sebelum dan sesudah loncatan jalannya lurus", () => {
    for (const l of PULAU.lompat) for (let d = -14; d < l.celah + 22; d++) expect(Math.abs(j.lengkung[j.indeks(l.di + d)]!)).toBeLessThan(1 / 55);
  });
  it("jatuh ke air: diangkat dalam 1,5 detik, kembali ke jalan, menghadap arah yang benar", () => {
    const pasir = j.cabang.find((c) => c.id === "pasir")!.ruas;
    const p = pasir.titik(80, 0);
    const k = kartBaru(j, 0, 0);
    Object.assign(k, { x: p.x, y: p.y, z: p.z, arah: p.arah + 1.2, vx: Math.cos(p.arah + 1.2) * 15, vz: Math.sin(p.arah + 1.2) * 15 });
    k.di = j.proyeksi(p.x, p.z);
    expect(k.di.r).toBe(pasir.nomor);
    const e: Kejadian[] = [];
    let t = 0;
    while (!e.some((x) => x.jenis === "cemplung") && t < 5) { langkahKart(k, GAS, j, e); t += DT; }
    expect(t).toBeLessThan(5);
    for (t = 0; k.camar > 0; t += DT) langkahKart(k, GAS, j, e);
    expect(t).toBeLessThan(1.6);
    const u = j.semua[k.di.r]!;
    expect(Math.abs(k.di.d)).toBeLessThan(1);
    expect(Math.cos(k.arah) * u.tx[k.di.i]! + Math.sin(k.arah) * u.tz[k.di.i]!).toBeGreaterThan(0.95);
  });
});

describe("waktu dan rute", () => {
  it("lap bersih tanpa item ada di antara 48 dan 58 detik", () => {
    for (const t of [0, 1] as const) { const w = lap(t, []); expect(w).toBeGreaterThan(48); expect(w).toBeLessThan(58); }
  });
  it("jalan pintas untung paling banyak 2 detik, dan cabang hutan selisih di bawah 1 detik", () => {
    const utama = lap(1, []);
    for (const c of j.cabang) {
      const untung = utama - lap(1, [c.ruas.nomor]);
      if (process.env.STAT) console.log(c.id, untung.toFixed(2));
      if (c.jenis === "pintas") { expect(untung, c.id).toBeGreaterThan(0.2); expect(untung, c.id).toBeLessThanOrEqual(2); } else expect(Math.abs(untung), c.id).toBeLessThan(1);
    }
  }, 30_000);
  it("melompati sebagian lintasan tidak menambah lap", () => {
    const r = new Balapan(PULAU, [{ id: "a", nama: "A", manusia: true, lokal: true }], 0);
    const p = r.peserta[0]!;
    const taruh = (s: number) => { const t = j.titik(s, 0); Object.assign(p.kart, { x: t.x, y: t.y, z: t.z, arah: t.arah, vx: 0, vz: 0, vy: 0, udara: false, camar: 0 }); p.kart.di = r.jalur.proyeksi(t.x, t.z); r.langkah(new Map([["a", { ...GAS, gas: 0 }]])); };
    for (let u = 0; u < 4; u++) for (const s of [3, 300, 900, 1190, 3]) taruh(s);
    expect(p.lap).toHaveLength(0);
  });
});
