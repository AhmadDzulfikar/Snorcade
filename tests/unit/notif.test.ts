import { acakDari } from "../../shared/balap/supir";
import { describe, expect, test } from "vitest";
import { Gigi, putaranDari } from "../../client/audio/gigi";
import { MESIN } from "../../client/audio/mix";
import { Antrean, kabarSerangan } from "../../client/games/balap/notif";
import { Balapan } from "../../shared/balap/balapan";
import type { KejadianItem } from "../../shared/balap/barang";
import { DT } from "../../shared/balap/kart";
import { PULAU } from "../../shared/balap/lintasan";

describe("mesin", () => {
  test("berakselerasi: naik, jatuh sebentar di tiap gigi, naik lagi, dan santai di kecepatan penuh", () => {
    const g = new Gigi();
    let [naik, jatuh, maks] = [0, 0, 0];
    let gigi = 0;
    let puncak = 0;
    for (let t = 0; t < 8; t += DT) {
      const lalu = g.rpm;
      g.langkah(DT, { v: 1 - Math.exp(-t / 1.4), gas: 1 });
      if (g.gigi > gigi) { naik++; gigi = g.gigi; puncak = lalu; }
      if (puncak && g.rpm < puncak * 0.8) { jatuh++; puncak = 0; }
      maks = Math.max(maks, g.rpm);
    }
    expect(naik).toBe(MESIN.gigi.length);
    expect(jatuh).toBeGreaterThanOrEqual(2);
    expect(maks).toBeLessThan(1);
    expect(g.rpm).toBeLessThan(0.85);
  });
  test("tidak bolak-balik gigi saat kecepatannya bergetar di batas", () => {
    const g = new Gigi();
    for (let t = 0; t < 2; t += DT) g.langkah(DT, { v: 0.6, gas: 1 });
    let ganti = 0;
    let lalu = g.gigi;
    for (let t = 0; t < 5; t += DT) { g.langkah(DT, { v: MESIN.gigi[2]! + Math.sin(t * 9) * 0.02, gas: 1 }); if (g.gigi !== lalu) { ganti++; lalu = g.gigi; } }
    expect(ganti).toBeLessThanOrEqual(1);
  });
  test("nitro melonjakkan putaran, gas dilepas menurunkannya", () => {
    const jalan = (o: { gas: number; boost?: boolean }) => { const g = new Gigi(); for (let t = 0; t < 3; t += DT) g.langkah(DT, { v: 0.9, ...o }); return g.rpm; };
    expect(jalan({ gas: 1, boost: true })).toBeGreaterThan(jalan({ gas: 1 }) + 0.15);
    expect(jalan({ gas: 0 })).toBeLessThan(jalan({ gas: 1 }));
    expect(putaranDari(0)).toBe(MESIN.langsam);
  });
});

describe("antrean notifikasi", () => {
  test("paling banyak dua, yang penting menggantikan yang kurang penting, info menyusul", () => {
    const a = new Antrean();
    a.tambah("info", "lap", 0);
    a.tambah("mantap", "Mantap!", 0.1);
    a.tambah("kena", "Aduh!", 0.2);
    expect(a.aktif.map((n) => n.jenis).sort()).toEqual(["kena", "mantap"]);
    expect(a.tambah("info", "Lap terakhir!", 0.3)).toBeNull();
    a.perbarui(1.75, false);
    expect(a.aktif.map((n) => n.teks)).toEqual(["Aduh!", "Lap terakhir!"]);
    a.perbarui(1.85, false);
    expect(a.aktif).toHaveLength(1);
    a.perbarui(9, false);
    expect(a.aktif).toEqual([]);
  });
  test("sedang dikejar ikut dihitung", () => {
    const a = new Antrean();
    a.tambah("mengenai", "x", 0);
    a.tambah("info", "y", 0);
    a.perbarui(0.1, true);
    expect(a.aktif.map((n) => n.jenis)).toEqual(["mengenai"]);
  });
  test("beberapa korban digabung, korban yang sama tidak dihitung dua kali", () => {
    const a = new Antrean();
    a.tambah("mengenai", "Kena! Oyen keok sama Boba", 0, { korban: "oyen" });
    expect(a.tambah("mengenai", "Kena! Oyen keok sama Klepon", 0.3, { korban: "oyen" })!.teks).toBe("Kena! Oyen keok sama Klepon");
    a.tambah("mengenai", "x", 0.6, { korban: "bebi" });
    expect(a.tambah("mengenai", "x", 0.9, { korban: "cici" })!.teks).toBe("Kena 3 orang!");
    expect(a.aktif).toHaveLength(1);
    expect(a.tambah("mengenai", "Kena! Bebi keok sama Klepon", 5, { korban: "bebi" })!.teks).toContain("Bebi");
  });
});

describe("kalimat serangan dari kejadian asli di simulasi", () => {
  const NAMA: Record<string, string> = { aku: "Ayam", oyen: "Oyen", joni: "Kambing Joni" };
  function coba(siapkan: (r: Balapan) => void, langkah = 200) {
    const r = new Balapan(PULAU, ["oyen", "joni", "aku"].map((id, i) => ({ id, nama: NAMA[id]!, manusia: true, lokal: true, rnd: acakDari(i + 1) })), 0, 3);
    for (const p of r.peserta) p.sudahStart = true;
    while (r.waktu < 5.2) r.langkah(new Map());
    // Tiga kart berjejer lurus di pantai: oyen di depan, aku di tengah, joni di belakang.
    [["oyen", 60], ["aku", 50], ["joni", 40]].forEach(([id, s]) => { const p = r.peserta.find((x) => x.id === id)!; const q = r.jalur.titik(s as number, 0); Object.assign(p.kart, { x: q.x, y: q.y, z: q.z, arah: q.arah, vx: 0, vz: 0, kebal: 0, pusing: 0 }); p.kart.di = r.jalur.proyeksi(q.x, q.z); });
    r.langkah(new Map());
    siapkan(r);
    const kabar: string[] = [];
    const catat = () => { for (const e of r.barang!.kejadian) { const k = kabarSerangan(e, "aku", (id) => NAMA[id ?? ""] ?? ""); if (k) kabar.push(`${k.jenis}: ${k.teks}`); } };
    catat();
    for (let i = 0; i < langkah; i++) { r.langkah(new Map()); catat(); }
    return kabar;
  }
  const kasih = (r: Balapan, id: string, item: "klepon" | "cilok") => { const p = r.peserta.find((x) => x.id === id)!; p.slot.push(item); expect(r.barang!.pakai(p)).toBe(true); };
  test("kita mengenai, dengan korban dan item yang benar", () => expect(coba((r) => kasih(r, "aku", "klepon"))).toContain("mengenai: Kena! Oyen keok sama Klepon"));
  test("kita kena, dengan pelaku dan item yang benar", () => expect(coba((r) => kasih(r, "joni", "klepon"))).toContain("kena: Aduh! Kena Klepon dari Kambing Joni"));
  test("menangkis menyebut pelakunya", () => expect(coba((r) => { r.peserta.find((p) => p.id === "aku")!.tudung = 6; kasih(r, "joni", "klepon"); })).toContain("tangkis: Ditangkis! Klepon dari Kambing Joni mental"));
  test("serangan antar lawan dan benda jatuh", () => {
    const e = (o: object) => ({ x: 0, y: 0, z: 0, ...o }) as KejadianItem;
    const n = (id: string | null) => NAMA[id ?? ""] ?? "";
    expect(kabarSerangan(e({ jenis: "kena", siapa: "oyen", oleh: "cilok", dari: "joni" }), "aku", n)).toBeNull();
    expect(kabarSerangan(e({ jenis: "tangkis", siapa: "oyen", oleh: "cilok", dari: "joni" }), "aku", n)).toBeNull();
    expect(kabarSerangan(e({ jenis: "kena", siapa: "aku", oleh: "kelapa", dari: null }), "aku", n)!.teks).toBe("Aduh! Kejatuhan Kelapa");
    expect(kabarSerangan(e({ jenis: "kena", siapa: "aku", oleh: "klepon", dari: "aku" }), "aku", n)!.teks).toBe("Aduh! Kena Klepon sendiri");
  });
});
