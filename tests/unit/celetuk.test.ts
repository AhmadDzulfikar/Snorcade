import { describe, expect, it } from "vitest";
import { LETAK_BICARA } from "../../client/audio/bicara";
import { nomorSeruan } from "../../client/games/balap/suaraArena";
import { type Seruan, SERUAN } from "../../content/player-lines";
import { CELETUKAN, type IdBot, SITUASI } from "../../content/voice-lines";
import { Balapan } from "../../shared/balap/balapan";
import { ATURAN_CELETUK as S, ATURAN_SERUAN, kalimat, nomorKalimat, type Omongan, PengaturCeletuk, PengaturSeruan } from "../../shared/balap/celetuk";
import { PULAU } from "../../shared/balap/lintasan";
import { acakDari, bentukBot, LAWAN } from "../../shared/balap/supir";

const BOT = Object.keys(CELETUKAN) as IdBot[];
const lama = (o: Omongan) => (o.n < 0 ? 0.8 : LETAK_BICARA[o.siapa]![nomorKalimat(o)]![1]);

describe("naskah celetukan", () => {
  it("lima bot, tujuh situasi, dengan satu variasi tambahan di tiap situasi", () => {
    expect(BOT.sort()).toEqual(LAWAN.map((l) => l.id).sort());
    for (const b of BOT) for (const s of SITUASI) {
      const isi = CELETUKAN[b][s];
      expect(isi.length, `${b} ${s}`).toBe(["mulai", "menang", "kalah"].includes(s) ? 2 : 3);
      for (const [inggris, indonesia] of isi) { expect(inggris.length).toBeGreaterThan(3); expect(indonesia.length).toBeGreaterThan(3); expect(inggris + indonesia).not.toMatch(/—/); }
    }
  });
  it("tiap kalimat punya potongan suaranya sendiri, tidak saling tumpang tindih", () => {
    for (const b of BOT) {
      const letak = LETAK_BICARA[b]!;
      const nomor = SITUASI.flatMap((situasi) => CELETUKAN[b][situasi].map((_k, n) => nomorKalimat({ siapa: b, situasi, n })));
      expect(nomor).toEqual(letak.map((_x, i) => i));
      letak.forEach(([t, l], i) => { expect(l).toBeGreaterThan(0.2); expect(l, `${b} ${i}`).toBeLessThan(5); if (i) expect(t).toBeGreaterThan(letak[i - 1]![0] + letak[i - 1]![1] + 0.1); });
    }
    const semua = (Object.keys(SERUAN) as Seruan[]).flatMap((s) => SERUAN[s].map((_x, v) => nomorSeruan(s, v)));
    expect(semua).toEqual(LETAK_BICARA.cowok!.map((_x, i) => i));
    expect(LETAK_BICARA.cewek).toHaveLength(semua.length);
  });
});

describe("kapan lawan bicara", () => {
  /** Satu balapan simulasi, dengan kejadian yang sama seperti yang dibaca layar. */
  function balapan(seed: number) {
    const bentuk = bentukBot(seed, 1, true);
    const r = new Balapan(PULAU, [...LAWAN.map((s, i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat: 1 as const, bentuk: bentuk[i], rnd: acakDari(seed * 97 + i) })), { id: "aku", nama: "Aku", manusia: true, lokal: true, tingkat: 1 as const, bentuk: 0.97, rnd: acakDari(seed + 77) }], 3.2, seed);
    const aku = r.peserta.at(-1)!;
    const c = new PengaturCeletuk(seed, lama);
    const hasil: (Omongan & { w: number; jauh: number; dikejar: boolean; sejakKena: number })[] = [];
    let depan: Set<string> | null = null;
    let kena = -99;
    while (aku.total === null && r.waktu < 300) {
      r.langkah(new Map());
      if (Math.round(r.waktu * 60) % 18 === 0) r.barang!.putuskanBot(aku, 1);
      const w = r.waktu;
      for (const e of r.barang!.kejadian) if (e.jenis === "kena") { if (e.siapa === "aku") { kena = w; c.kena(w); if (e.dari) c.picu(e.dari, "mengenai", w, 2.05); } else if (e.dari === "aku") c.picu(e.siapa, "kena", w, 0.5); }
      const kini = new Set(r.peserta.filter((p) => p !== aku && p.posisi < aku.posisi).map((p) => p.id));
      if (depan && w > 3) for (const p of r.peserta) if (p !== aku) { if (kini.has(p.id) && !depan.has(p.id)) c.picu(p.id, "nyalip", w); else if (!kini.has(p.id) && depan.has(p.id)) c.picu(p.id, "disalip", w); }
      depan = kini;
      const jarak = (id: string) => { const p = r.peserta.find((q) => q.id === id)!; return Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z); };
      const dikejar = r.barang!.pengancam(aku) !== null;
      const x = c.langkah({ waktu: w, jarak, dikejar });
      if (x) hasil.push({ ...x, w, jauh: jarak(x.siapa), dikejar, sejakKena: w - kena });
    }
    return hasil;
  }
  it("30 balapan: tidak pernah bersamaan, dan semua jedanya dipatuhi", { timeout: 150_000 }, () => {
    let total = 0;
    for (let u = 1; u <= 30; u++) {
      const h = balapan(u);
      total += h.length;
      h.forEach((x, i) => {
        expect(x.w).toBeGreaterThan(0);
        expect(x.jauh).toBeLessThanOrEqual(S.jauh);
        expect(x.dikejar).toBe(false);
        expect(x.sejakKena).toBeGreaterThanOrEqual(S.kena);
        const lalu = h[i - 1];
        if (lalu) { expect(x.w - lalu.w).toBeGreaterThanOrEqual(S.semua); expect(x.w).toBeGreaterThanOrEqual(lalu.w + lama(lalu)); }
        const sama = h.slice(0, i).filter((y) => y.siapa === x.siapa);
        if (sama.length) expect(x.w - sama.at(-1)!.w).toBeGreaterThanOrEqual(S.satu);
        const tigaLalu = sama.filter((y) => y.n >= 0).slice(-3).map((y) => `${y.situasi}.${y.n}`);
        if (x.n >= 0) { expect(tigaLalu).not.toContain(`${x.situasi}.${x.n}`); expect(kalimat(x)).not.toBeNull(); }
      });
    }
    // Terdengar, tapi tidak cerewet.
    expect(total / 30).toBeGreaterThan(1.5);
    expect(total / 30).toBeLessThan(14);
  });
  it("dua layar dengan seed yang sama memilih kalimat yang sama", () => {
    const urut = () => { const c = new PengaturCeletuk(99, lama); return BOT.flatMap((b) => SITUASI.map((s) => c.pilih(b, s).n)); };
    expect(urut()).toEqual(urut());
  });
  it("diam selama hitung mundur, dan komentar yang basi dibuang", () => {
    const c = new PengaturCeletuk(1, lama);
    c.picu("oyen", "nyalip", -1);
    expect(c.langkah({ waktu: 0.5, jarak: () => 5, dikejar: false })).toBeNull();
    for (let i = 0; i < 40; i++) c.picu("oyen", "mengenai", 10);
    expect(c.langkah({ waktu: 11, jarak: () => 5, dikejar: true })).toBeNull();
    expect(c.langkah({ waktu: 10 + S.basi + 0.1, jarak: () => 5, dikejar: false })).toBeNull();
  });
});

describe("seruan pemain", () => {
  it("peluang 40%, dan paling cepat 6 detik sekali", () => {
    const p = new PengaturSeruan(acakDari(5));
    let [ya, coba, lalu] = [0, 0, -99];
    for (let t = 0; t < 40_000; t += 0.5) {
      const bisa = t >= lalu + ATURAN_SERUAN.jeda;
      const v = p.boleh(t);
      if (v !== null) { expect(bisa).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(3); lalu = t; ya++; }
      if (bisa) coba++;
    }
    expect(ya / coba).toBeGreaterThan(0.36);
    expect(ya / coba).toBeLessThan(0.44);
  });
});
