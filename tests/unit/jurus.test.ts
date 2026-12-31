import { describe, expect, it } from "vitest";
import { Balapan, DIAM } from "../../shared/balap/balapan";
import { BABAK, type KejadianItem } from "../../shared/balap/barang";
import { EFEK_JURUS, GANDENG, JURUS_BOT, JURUS_PEMAIN } from "../../shared/balap/jurus";
import { DT, type Kejadian, laju, type Setir } from "../../shared/balap/kart";
import { PULAU } from "../../shared/balap/lintasan";
import { acakDari, LAWAN } from "../../shared/balap/supir";

const GAS: Setir = { gas: 1, rem: false, belok: 0, drift: false };
/** Arena kecil: beberapa pemain di tempat yang ditentukan, waktu sudah berjalan 10 detik. */
function arena(orang: { id: string; jurus?: number; bot?: string }[], waktu = 10) {
  const r = new Balapan(PULAU, orang.map((o, i) => ({ id: o.id, nama: o.id, manusia: !o.bot, lokal: true, jurus: o.jurus, ...(o.bot ? { sifat: LAWAN.find((l) => l.id === o.bot)! } : {}), rnd: acakDari(i + 1) })), 0.1, 7);
  r.waktu = waktu;
  const taruh = (id: string, s: number, d: number, v = 24) => {
    const p = r.peserta.find((x) => x.id === id)!;
    const q = r.jalur.titik(s, d);
    Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: Math.cos(q.arah) * v, vz: Math.sin(q.arah) * v, udara: false });
    p.kart.di = r.jalur.proyeksi(q.x, q.z);
    p.cek = Math.max(1, Math.floor(s / 60) + 1);
    p.sudahStart = true;
    return p;
  };
  const kejadian: KejadianItem[] = [];
  const gerak: Kejadian[] = [];
  const jalan = (detik: number, setir: Record<string, Partial<Setir>> = {}) => {
    for (let t = 0; t < detik; t += DT) {
      r.langkah(new Map(Object.entries(setir).map(([k, v]) => [k, { ...GAS, ...v }])));
      kejadian.push(...r.barang!.kejadian);
      for (const p of r.peserta) gerak.push(...p.kejadian);
      for (const v of Object.values(setir)) delete v.jurus;
    }
  };
  return { r, b: r.barang!, taruh, jalan, kejadian, gerak };
}

describe("jurus pemain", () => {
  it("hanya sekali per balapan, dan belum boleh di detik-detik pertama", () => {
    const x = arena([{ id: "a", jurus: 1 }], 2);
    const a = x.taruh("a", 20, 0);
    x.jalan(0.1, { a: { jurus: true } });
    expect(a.jurusSudah).toBe(false);
    x.r.waktu = EFEK_JURUS.mulaiBoleh + 1;
    x.jalan(0.1, { a: { jurus: true } });
    expect(a.jurusSudah).toBe(true);
    x.jalan(6, { a: {} });
    x.jalan(0.1, { a: { jurus: true } });
    expect(x.kejadian.filter((e) => e.jenis === "jurus")).toHaveLength(1);
  });
  it("Klakson Telolet mendorong yang dekat ke samping, tidak yang jauh", () => {
    const x = arena([{ id: "a", jurus: 0 }, { id: "b" }, { id: "c" }, { id: "d" }]);
    x.taruh("a", 30, 0);
    const [b, c, d] = [x.taruh("b", 36, 1.2), x.taruh("c", 24, -1.2), x.taruh("d", 70, 1.2)];
    x.jalan(1.1, { a: { jurus: true }, b: {}, c: {}, d: {} });
    expect(b.kart.di.d).toBeGreaterThan(3.5);
    expect(c.kart.di.d).toBeLessThan(-3.5);
    expect(Math.abs(d.kart.di.d - 1.2)).toBeLessThan(0.8);
    expect(b.kart.pusing).toBeLessThanOrEqual(0);
    expect(x.kejadian.filter((e) => e.jenis === "dorong").map((e) => e.siapa).sort()).toEqual(["b", "c"]);
  });
  it("Mode Bajaj belok jauh lebih tajam tanpa kehilangan laju", () => {
    const putar = (jurus: boolean) => {
      const x = arena([{ id: "a", jurus: 1 }]);
      const a = x.taruh("a", 20, -4);
      x.jalan(0.6, { a: { jurus } });
      const [arah, v] = [a.kart.arah, laju(a.kart)];
      x.jalan(0.45, { a: { belok: 1 } });
      return { putar: a.kart.arah - arah, laju: laju(a.kart) / v };
    };
    const [biasa, bajaj] = [putar(false), putar(true)];
    expect(bajaj.putar).toBeGreaterThan(biasa.putar * 1.6);
    expect(bajaj.laju).toBeGreaterThan(0.97);
  });
  it("Bekal Ibu mengisi dua slot, dan tidak terpakai kalau slotnya penuh", () => {
    const x = arena([{ id: "a", jurus: 2 }]);
    const a = x.taruh("a", 20, 0);
    a.slot = ["boba", "boba"];
    x.jalan(0.1, { a: { jurus: true } });
    expect(a.jurusSudah).toBe(false);
    a.slot = [];
    x.jalan(0.1, { a: { jurus: true } });
    expect(a.slot).toHaveLength(2);
    expect(a.slot[0]).not.toBe(a.slot[1]);
    for (const i of a.slot) expect(EFEK_JURUS.bekal).toContain(i);
  });
  it("Karpet Terbang tidak melambat di medan gembur dan kebal jebakan", () => {
    const lari = (jurus: boolean) => {
      const x = arena([{ id: "a", jurus: 3 }, { id: "b" }]);
      const a = x.taruh("a", 20, 9);
      x.taruh("b", 400, 0, 0);
      x.jalan(0.2, { a: { jurus } });
      const q = x.r.jalur.titik(a.kart.di.s + 22, 9);
      x.b.benda.push({ id: 99, jenis: "boba", pemilik: "b", target: null, r: 0, s: a.kart.di.s + 22, d: 9, vs: 0, vd: 0, pantul: 0, lahir: 0, mati: 99, x: q.x, y: q.y, z: q.z });
      x.jalan(1.6, { a: {} });
      return { v: laju(a.kart), kena: a.kena };
    };
    expect(lari(true).v).toBeGreaterThan(lari(false).v * 1.2);
    expect(lari(true).kena).toBe(0);
    expect(lari(false).kena).toBe(1);
  });
});

describe("jurus lawan", () => {
  it("tiap bot punya jurusnya sendiri, dan pemain punya empat pilihan", () => {
    const r = new Balapan(PULAU, LAWAN.map((s) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s })), 0.1);
    expect(r.peserta.map((p) => p.jurus)).toEqual(LAWAN.map((s) => JURUS_BOT[s.id as keyof typeof JURUS_BOT]));
    expect(new Set(JURUS_PEMAIN).size).toBe(4);
  });
  it("barisan anak bebek menangkis tepat satu serangan", () => {
    const x = arena([{ id: "a" }, { id: "bebi", bot: "bebi" }]);
    const b = x.taruh("bebi", 40, 0);
    x.taruh("a", 10, 4);
    x.b.jurus.pakai(b);
    const lempar = () => { const q = x.r.jalur.titik(b.kart.di.s - 4, b.kart.di.d); x.b.benda.push({ id: 90 + Math.floor(x.r.waktu), jenis: "klepon", pemilik: "a", target: null, r: 0, s: b.kart.di.s - 4, d: b.kart.di.d, vs: 60, vd: 0, pantul: 0, lahir: x.r.waktu - 1, mati: 99, x: q.x, y: q.y, z: q.z }); };
    lempar();
    x.jalan(0.5, { a: {} });
    expect(b.kena).toBe(0);
    expect(b.bebek).toBeLessThanOrEqual(0);
    expect(x.kejadian.some((e) => e.jenis === "tangkis" && e.siapa === "bebi")).toBe(true);
    x.jalan(1, { a: {} });
    lempar();
    x.jalan(0.5, { a: {} });
    expect(b.kena).toBe(1);
  });
  it("Seruduk melesat dan mendorong yang di depannya", () => {
    const x = arena([{ id: "a" }, { id: "joni", bot: "joni" }]);
    const a = x.taruh("a", 42, 0.5);
    const j = x.taruh("joni", 32, 0);
    x.r.urutkan();
    x.b.jurus.pakai(j);
    expect(j.kart.boost).toBeGreaterThan(1);
    x.jalan(EFEK_JURUS.seruduk.geser - 0.1, { a: {} });
    expect(Math.abs(a.kart.di.d - 0.5)).toBeLessThan(0.6);
    x.jalan(1.2, { a: {} });
    expect(a.kart.di.d).toBeGreaterThan(3);
  });
  it("Tapi merem dulu, lalu boost panjang", () => {
    const x = arena([{ id: "tapi", bot: "tapi" }]);
    const p = x.taruh("tapi", 20, 0);
    x.b.jurus.pakai(p);
    const v = laju(p.kart);
    x.jalan(EFEK_JURUS.tidur.merem - 0.05);
    expect(laju(p.kart)).toBeLessThan(v);
    x.jalan(0.3);
    expect(p.kart.boost).toBeGreaterThan(2.5);
  });
});

describe("Boost Gandengan", () => {
  const berdua = (samping: number) => { const x = arena([{ id: "p0" }, { id: "p1" }]); const [a, c] = [x.taruh("p0", 20, -samping / 2), x.taruh("p1", 20, samping / 2)]; return { ...x, a, c }; };
  it("berdampingan dua detik: dua-duanya boost, lalu jeda 15 detik", () => {
    const x = berdua(2.4);
    x.jalan(GANDENG.lama - 0.1, { p0: {}, p1: {} });
    expect(x.a.kart.boost).toBeLessThanOrEqual(0);
    x.jalan(0.2, { p0: {}, p1: {} });
    expect(x.a.kart.boost).toBeGreaterThan(1);
    expect(x.c.kart.boost).toBeGreaterThan(1);
    expect(x.kejadian.filter((e) => e.jenis === "gandeng")).toHaveLength(2);
    // Terus berdampingan tidak langsung memberi boost lagi.
    const lagi = x.b.jurus.gandeng.lagi;
    expect(lagi).toBeCloseTo(12 + GANDENG.jeda, 0);
    for (let k = 0; k < 6; k++) { x.taruh("p0", 20, -1.2); x.taruh("p1", 20, 1.2); x.jalan(2, { p0: {}, p1: {} }); }
    expect(x.kejadian.filter((e) => e.jenis === "gandeng")).toHaveLength(2);
  });
  it("terlalu jauh, atau bukan dua pemain: tidak terjadi apa-apa", () => {
    const x = berdua(8);
    x.jalan(3, { p0: {}, p1: {} });
    expect(x.b.jurus.gandeng.isi).toBe(0);
    const y = arena([{ id: "a" }, { id: "bebi", bot: "bebi" }]);
    y.taruh("a", 20, -1.2);
    y.taruh("bebi", 20, 1.2);
    y.jalan(3, { a: {} });
    expect(y.b.jurus.gandeng.isi).toBe(0);
  });
});

describe("pulau yang berubah", () => {
  it("perubahannya selalu didahului tanda 3 detik", () => {
    const x = arena([{ id: "a" }]);
    const a = x.taruh("a", 20, 0);
    expect(x.b.fase).toBe(1);
    a.cek = 21;
    x.jalan(DT, { a: DIAM });
    expect(x.b.tanda()?.ke).toBe(2);
    expect(x.b.tanda()!.sisa).toBeCloseTo(BABAK.tanda, 1);
    expect(x.b.air()).toBe(0);
    x.jalan(BABAK.tanda, { a: DIAM });
    expect(x.b.fase).toBe(2);
    expect(x.b.tanda()).toBeNull();
    a.cek = 41;
    x.jalan(DT, { a: DIAM });
    expect(x.b.tanda()?.ke).toBe(3);
    expect(x.b.sirip()).toBe(0);
    x.jalan(BABAK.tanda + BABAK.sirip, { a: DIAM });
    expect(x.b.sirip()).toBe(1);
  });
  const pasir = arena([{ id: "a" }]).r.jalur.cabang.find((c) => c.id === "pasir")!;
  it("jalan pasir yang tertutup tidak bisa dimasuki", () => {
    for (const tutup of [false, true]) {
      const x = arena([{ id: "a" }], 60);
      if (tutup) x.b.jadwal[0] = 40;
      const a = x.taruh("a", pasir.masuk + 2, 3);
      const ruas = new Set<number>();
      // Membelok sekuat tenaga ke mulut jalan pasir.
      for (let t = 0; t < 1.6; t += DT) { const q = pasir.ruas.titik(30, 0); const beda = Math.atan2(q.z - a.kart.z, q.x - a.kart.x) - a.kart.arah; x.jalan(DT, { a: { belok: Math.max(-1, Math.min(1, Math.atan2(Math.sin(beda), Math.cos(beda)) * 3)) } }); ruas.add(a.kart.di.r); }
      expect(ruas.has(pasir.ruas.nomor), `tertutup: ${tutup}`).toBe(!tutup);
      // Yang menabrak pelampungnya cuma meluncur di sepanjang garis itu, tidak tersangkut.
      if (tutup) { for (let t = 0; t < 2.2; t += DT) { const q = x.r.jalur.titik(a.kart.di.s + 10, 0); const beda = Math.atan2(q.z - a.kart.z, q.x - a.kart.x) - a.kart.arah; x.jalan(DT, { a: { belok: Math.max(-1, Math.min(1, Math.atan2(Math.sin(beda), Math.cos(beda)) * 3)) } }); } expect(laju(a.kart)).toBeGreaterThan(14); }
    }
  });
  it("air yang naik tidak menjebak kart yang sedang di jalan pasir", () => {
    for (const mulai of [6, 40, 90, 140]) {
      const x = arena([{ id: "a" }], 40);
      const a = x.r.peserta[0]!;
      const q = pasir.ruas.titik(mulai, 0);
      Object.assign(a.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: Math.cos(q.arah) * 20, vz: Math.sin(q.arah) * 20 });
      a.kart.di = { r: pasir.ruas.nomor, i: q.i, s: mulai, d: 0, maju: x.r.jalur.maju(pasir.ruas.nomor, mulai) };
      a.cek = 4;
      a.sudahStart = true;
      a.supir.rute = new Set([pasir.ruas.nomor]);
      a.supir.pilihRute = () => {};
      x.r.terbuka = () => true;
      x.b.jadwal[0] = 40;
      let t = 0;
      for (; t < 14 && a.kart.di.r !== 0; t += DT) x.r.langkah(new Map());
      expect(a.kart.di.r, `mulai di meter ${mulai}`).toBe(0);
      expect(t).toBeLessThan(13);
    }
  });
  it("sirip melontarkan kart di semua kecepatan, mendarat di jalan sebelum garis finish", () => {
    for (const v of [9, 16, 24, 30, 37]) for (const d of [-5, 0, 5]) {
      const x = arena([{ id: "a" }], 130);
      x.b.jadwal[0] = 40;
      x.b.jadwal[1] = 90;
      const a = x.taruh("a", 1060, d, v);
      let tertinggi = 0;
      let mendarat = -1;
      for (let t = 0; t < 12 && mendarat < 0; t += DT) {
        const q = x.r.jalur.titik(a.kart.di.s + 9, d);
        const beda = Math.atan2(q.z - a.kart.z, q.x - a.kart.x) - a.kart.arah;
        x.jalan(DT, { a: { gas: Math.min(1, v / 28), belok: Math.max(-1, Math.min(1, Math.atan2(Math.sin(beda), Math.cos(beda)) * 2)) } });
        tertinggi = Math.max(tertinggi, a.kart.y - 2);
        if (x.gerak.some((e) => e.jenis === "raksasa") && !a.kart.udara) mendarat = a.kart.di.s;
      }
      expect(x.gerak.some((e) => e.jenis === "raksasa"), `${v} m/s`).toBe(true);
      expect(x.gerak.some((e) => e.jenis === "cemplung"), `${v} m/s`).toBe(false);
      expect(tertinggi).toBeGreaterThan(8);
      expect(mendarat, `${v} m/s, geser ${d}`).toBeGreaterThan(1095);
      expect(mendarat, `${v} m/s, geser ${d}`).toBeLessThan(1196);
      expect(Math.abs(a.kart.di.d)).toBeLessThan(x.r.jalur.tembok[a.kart.di.i]!);
    }
  });
  it("kart yang sedang di atas sirip saat terangkat ikut naik, tidak tertelan", () => {
    for (const s of [1068, 1080, 1092]) for (const udara of [false, true]) {
      const x = arena([{ id: "a" }], 100);
      x.b.jadwal[1] = 100.1;
      const a = x.taruh("a", s, 0, 6);
      if (udara) Object.assign(a.kart, { udara: true, vy: 3, lamaUdara: 0 });
      x.jalan(3, { a: { gas: 0.4 } });
      expect(x.gerak.some((e) => e.jenis === "cemplung" || e.jenis === "pulih"), `meter ${s}`).toBe(false);
      expect(a.kart.y).toBeGreaterThan(1.9);
    }
  });
  it("benda di jalan dan kelapa menyesuaikan dengan siripnya", () => {
    const x = arena([{ id: "a" }], 130);
    x.b.jadwal[1] = 90;
    const n = PULAU.unsur.kelapa.findIndex((k) => k.di === 1082);
    for (let t = 100; t < 112; t += 0.1) { x.r.waktu = t; expect(x.b.kelapa(n)).toBeNull(); }
  });
});
