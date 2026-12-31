import { describe, expect, it } from "vitest";
import { Balapan, type BahanPeserta } from "../../shared/balap/balapan";
import { EFEK_ITEM, INFO_ITEM, type Item, ITEM_TABLE, undiItem } from "../../shared/balap/itemTable";
import { DT, type Setir } from "../../shared/balap/kart";
import { PULAU } from "../../shared/balap/lintasan";
import { LAWAN } from "../../shared/balap/supir";

const DIAM: Setir = { gas: 0, rem: false, belok: 0, drift: false };
/** Tiga manusia di jalan lurus pantai, posisinya bisa diatur. */
function arena(seed = 3) {
  const bahan: BahanPeserta[] = ["a", "b", "c"].map((id) => ({ id, nama: id, manusia: true, lokal: true }));
  const r = new Balapan(PULAU, bahan, 0, seed);
  r.waktu = 20;
  const taruh = (id: string, s: number, d: number, v = 0) => {
    const p = r.peserta.find((x) => x.id === id)!;
    const t = r.jalur.titik(s, d);
    Object.assign(p.kart, { x: t.x, y: t.y, z: t.z, arah: t.arah, vx: Math.cos(t.arah) * v, vz: Math.sin(t.arah) * v, kebal: 0, pusing: 0, boost: 0 });
    p.kart.di = r.jalur.proyeksi(t.x, t.z);
    p.cek = Math.floor(s / 60) + 1;
    p.sudahStart = true;
    return p;
  };
  const jalan = (detik: number, setir: Record<string, Partial<Setir>> = {}) => { for (let t = 0; t < detik; t += DT) r.langkah(new Map(r.peserta.map((p) => [p.id, { ...DIAM, ...setir[p.id] }]))); };
  return { r, b: r.barang!, taruh, jalan };
}

describe("kotak bekal", () => {
  it("tiap posisi punya peluang, dan posisi belakang lebih sering dapat item mengejar", () => {
    const hitung = (pos: number) => { const n: Partial<Record<Item, number>> = {}; for (let i = 0; i < 4000; i++) { const x = undiItem(pos, (i + 0.5) / 4000); n[x] = (n[x] ?? 0) + 1; } return n; };
    const [depan, belakang] = [hitung(1), hitung(6)];
    const jumlah = (n: Partial<Record<Item, number>>, isi: Item[]) => isi.reduce((t, i) => t + (n[i] ?? 0), 0);
    expect(jumlah(depan, ["tudung", "boba", "kerupuk"])).toBeGreaterThan(2000);
    expect(jumlah(belakang, ["sambal", "cilok", "layangan", "awan", "esteh"])).toBeGreaterThan(2800);
    expect(Object.keys(ITEM_TABLE).sort()).toEqual(Object.keys(INFO_ITEM).sort());
  });
  it("diundi 0,8 detik, kotaknya muncul lagi setelah 4 detik, dan paling banyak bawa dua", () => {
    const { r, b, taruh, jalan } = arena();
    const k = b.kotak[1]!;
    const a = taruh("a", k.s, k.d);
    jalan(0.1);
    expect(a.undianItem).not.toBeNull();
    expect(a.slot).toHaveLength(0);
    jalan(0.85);
    expect(a.slot).toHaveLength(1);
    expect(k.lagi - r.waktu).toBeGreaterThan(2.5);
    jalan(12);
    expect(a.slot).toHaveLength(2);
  });
  it("semua baris bisa diambil tanpa keluar dari jalur normal", () => {
    const { r, b } = arena();
    for (const k of b.kotak) { const u = r.jalur.semua[k.r]!; expect(Math.abs(k.d)).toBeLessThan(u.setengah[u.indeks(k.s)]! - 0.8); expect(u.lubang[u.indeks(k.s)]).toBe(0); }
    for (const c of PULAU.kotak) expect(c.geser.length).toBeGreaterThanOrEqual(2);
  });
  it("isi kotak sama kalau seed-nya sama", () => {
    const main = () => { const { r, b, taruh, jalan } = arena(99); void r; const a = taruh("a", b.kotak[0]!.s, b.kotak[0]!.d); jalan(12); return a.slot.join(); };
    expect(main()).toBe(main());
  });
  it("belum bisa dipakai di 5 detik pertama", () => {
    const { r, b, taruh } = arena();
    const a = taruh("a", 40, 0);
    a.slot.push("esteh");
    r.waktu = EFEK_ITEM.mulaiBoleh - 0.5;
    expect(b.pakai(a)).toBe(false);
    r.waktu = EFEK_ITEM.mulaiBoleh + 0.1;
    expect(b.pakai(a)).toBe(true);
  });
});

describe("serangan", () => {
  it("klepon mengenai yang di depan: pusing paling lama 1 detik, lalu kebal 2,5 detik", () => {
    const { b, taruh, jalan } = arena();
    const a = taruh("a", 20, 0, 10);
    const c = taruh("b", 45, 0);
    a.slot.push("klepon", "klepon");
    b.pakai(a);
    jalan(1);
    expect(c.kena).toBe(1);
    expect(c.kart.pusing).toBeLessThanOrEqual(EFEK_ITEM.pusing);
    expect(c.kart.kebal).toBeGreaterThan(EFEK_ITEM.kebal - 0.6);
    b.pakai(a);
    jalan(1);
    expect(c.kena).toBe(1);
  });
  it("tudung saji menangkis satu serangan saja", () => {
    const { b, taruh, jalan } = arena();
    const a = taruh("a", 20, 0);
    const c = taruh("b", 45, 0);
    c.slot.push("tudung");
    b.pakai(c);
    a.slot.push("klepon", "klepon");
    b.pakai(a);
    jalan(1);
    expect(c.kena).toBe(0);
    expect(c.tudung).toBe(0);
    b.pakai(a);
    jalan(1);
    expect(c.kena).toBe(1);
  });
  it("cilok mengejar yang diam, tapi drift tajam di saat terakhir bisa menghindar", () => {
    for (const [hindar, kena] of [[false, 1], [true, 0]] as const) {
      const { r, b, taruh, jalan } = arena();
      const a = taruh("a", 5, 0);
      const c = hindar ? taruh("b", 30, -5, 27) : taruh("b", 62, -4, 0);
      r.urutkan();
      c.posisi = 1; a.posisi = 2;
      a.slot.push("cilok");
      b.pakai(a);
      expect(b.ancaman(c)).toBe("cilok");
      for (let t = 0; t < 7 && b.benda.length; t += DT) {
        const o = b.benda[0]!;
        const dekat = hindar && c.kart.di.s - o.s < 15;
        r.langkah(new Map([["a", DIAM], ["c", DIAM], ["b", { ...DIAM, gas: hindar ? 1 : 0, belok: dekat ? 1 : 0, drift: dekat }]]));
      }
      jalan(0);
      expect(c.kena, `hindar: ${hindar}`).toBe(kena);
    }
  });
  it("boba, kerupuk, dan kelapa memakai aturan kebal yang sama", () => {
    const { b, taruh, jalan } = arena();
    const a = taruh("a", 40, 0);
    a.slot.push("boba", "kerupuk");
    b.pakai(a);
    b.pakai(a);
    const c = taruh("b", 30, 0, 14);
    taruh("a", 90, 3);
    jalan(1.6, { b: { gas: 1 } });
    expect(c.kena).toBe(1);
  });
  it("ayam cuma memperlambat dan kabur, tidak pernah tersakiti", () => {
    const { r, b, taruh, jalan } = arena();
    const u = PULAU.unsur.ayam[0]!;
    r.waktu = 12 + 2.75;
    const a = taruh("a", u.di - 12, 0, 20);
    jalan(1.2, { a: { gas: 1 } });
    expect(b.kabur.size).toBe(1);
    expect(a.kena).toBe(0);
    expect(a.kart.pusing).toBeLessThanOrEqual(0);
  });
  it("geiser diam di lap 1, dan selalu ada gelembung 1 detik sebelum menyembur", () => {
    const { r, b } = arena();
    // Laut masih surut: belum ada jadwal perubahan pulau.
    for (let t = 0; t < 12; t += 0.1) { r.waktu = t; expect(b.geiser(0)).toBe("diam"); }
    b.jadwal[0] = 6;
    let gelembung = 0;
    let tadi = "diam";
    for (let t = 6; t < 40; t += DT) {
      r.waktu = t;
      const s = b.geiser(1);
      if (s === "sembur" && tadi !== "sembur" && t > 7.5) expect(gelembung).toBeGreaterThan(0.95);
      gelembung = s === "gelembung" ? gelembung + DT : s === "sembur" ? gelembung : 0;
      tadi = s;
    }
  });
});

describe("bot memakai item", () => {
  it("bot memakai isi slotnya sesuai peran", () => {
    const r = new Balapan(PULAU, LAWAN.map((s) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat: 1 as const })), 0.2, 5);
    const dipakai = new Set<Item>();
    while (r.waktu < 110) { r.langkah(new Map()); for (const e of r.barang!.kejadian) if (e.jenis === "pakai") dipakai.add(e.item); }
    expect(dipakai.size).toBeGreaterThanOrEqual(6);
  });
});
