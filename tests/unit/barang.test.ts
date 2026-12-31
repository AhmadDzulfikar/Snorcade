import { beforeEach, describe, expect, it } from "vitest";
import { ambil, barangKosong, basi, kasih, LAMA_TAWARAN, simpan, terima } from "../../shared/barang";
import { type Orang, RuangPalsu } from "./ruangPalsu";

describe("aturan barang", () => {
  it("satu orang satu barang, dan yang baru menggantikan yang lama beserta tawarannya", () => {
    let k = kasih(ambil(barangKosong(), 0, "mawar"), 0, 1, 0);
    expect(k.tawaran).toHaveLength(1);
    k = ambil(k, 0, "minuman");
    expect(k).toEqual({ pegang: ["minuman", null, null, null, null, null], tawaran: [] });
    expect(kasih(barangKosong(), 0, 1, 0).tawaran).toEqual([]);
    expect(kasih(k, 0, 0, 0).tawaran).toEqual([]);
  });
  it("menerima, bertukar, dan tawaran yang habis waktunya", () => {
    const k = kasih(ambil(ambil(barangKosong(), 0, "mawar"), 1, "melati"), 0, 1, 0);
    expect(terima(k, 1, LAMA_TAWARAN)).toBeNull();
    expect(terima(k, 2, 0)).toBeNull();
    const h = terima(k, 1, 10)!;
    expect(h.beri).toEqual({ dari: 0, ke: 1, barang: "mawar", tukar: "melati" });
    expect(h.k).toEqual({ pegang: ["melati", "mawar", null, null, null, null], tawaran: [] });
    expect(basi(k, LAMA_TAWARAN).tawaran).toEqual([]);
    expect(basi(k, LAMA_TAWARAN).pegang).toEqual(k.pegang);
  });
  it("barang yang ditawarkan ke dua orang tidak pernah jadi dua", () => {
    const k = kasih(kasih(ambil(barangKosong(), 0, "buket"), 0, 1, 0), 0, 2, 0);
    expect(terima(k, 1, 1)).toBeNull();
    expect(terima(k, 2, 1)!.k.pegang.filter(Boolean)).toEqual(["buket"]);
    expect(simpan(k, 0)).toEqual(barangKosong());
  });
});

describe("barang lewat server", () => {
  let r: RuangPalsu;
  let o: Orang[];
  beforeEach(() => { r = new RuangPalsu(); o = [0, 1, 2].map((i) => r.orang(i)); });
  const pegang = (x: Orang) => (x.akhir("barang") ?? x.akhir("halo")!.barang).pegang.slice(0, 3);

  it("ambil, kasih, terima: semua layar melihat hal yang sama", () => {
    o[0]!.kirim({ t: "barang", aksi: "ambil", jenis: "tulip" }).kirim({ t: "barang", aksi: "kasih", ke: 1 });
    expect(o[2]!.akhir("barang")!.tawaran).toMatchObject([{ dari: 0, ke: 1 }]);
    o[2]!.kirim({ t: "barang", aksi: "terima" }); // tidak ditawari
    expect(pegang(o[1]!)).toEqual(["tulip", null, null]);
    o[1]!.kirim({ t: "barang", aksi: "terima" });
    for (const x of o) { expect(pegang(x)).toEqual([null, "tulip", null]); expect(x.akhir("beri")).toMatchObject({ dari: 0, ke: 1, barang: "tulip", tukar: null }); }
  });
  it("terima dan simpan di saat yang sama: jumlah barangnya selalu benar", () => {
    // Semua urutan kedatangan pesan yang mungkin. Barang tidak pernah kembar.
    const pesan = [() => o[0]!.kirim({ t: "barang", aksi: "simpan" }), () => o[1]!.kirim({ t: "barang", aksi: "terima" }), () => o[0]!.kirim({ t: "barang", aksi: "kasih", ke: 2 }), () => o[2]!.kirim({ t: "barang", aksi: "terima" })];
    const urutan = (n: number[]): number[][] => (n.length ? n.flatMap((x) => urutan(n.filter((y) => y !== x)).map((s) => [x, ...s])) : [[]]);
    for (const u of urutan([0, 1, 2, 3])) {
      r = new RuangPalsu(); o = [0, 1, 2].map((i) => r.orang(i));
      o[0]!.kirim({ t: "barang", aksi: "ambil", jenis: "mawar" }).kirim({ t: "barang", aksi: "kasih", ke: 1 });
      for (const i of u) pesan[i]!();
      const p = pegang(o[0]!);
      expect(p.filter((x) => x === "mawar").length, u.join()).toBeLessThanOrEqual(1);
      for (const x of o) expect(pegang(x)).toEqual(p);
    }
  });
  it("dua orang saling menawari bersamaan: keduanya bertukar satu kali", () => {
    o[0]!.kirim({ t: "barang", aksi: "ambil", jenis: "mawar" }).kirim({ t: "barang", aksi: "kasih", ke: 1 });
    o[1]!.kirim({ t: "barang", aksi: "ambil", jenis: "daisy" }).kirim({ t: "barang", aksi: "kasih", ke: 0 });
    o[0]!.kirim({ t: "barang", aksi: "terima" });
    o[1]!.kirim({ t: "barang", aksi: "terima" });
    expect(pegang(o[2]!)).toEqual(["daisy", "mawar", null]);
  });
  it("menjauh, diam 8 detik, atau putus membatalkan tawaran, tapi barangnya tetap", () => {
    o[0]!.kirim({ t: "barang", aksi: "ambil", jenis: "melati" });
    const tawari = () => { o[0]!.kirim({ t: "barang", aksi: "kasih", ke: 1 }); expect(o[1]!.akhir("barang")!.tawaran).toHaveLength(1); };
    tawari();
    o[1]!.kirim({ t: "gerak", x: 400, y: 700, arah: "kiri", jalan: true, at: 1 });
    expect(o[0]!.akhir("barang")!.tawaran).toEqual([]);
    // Dari jauh tidak bisa menawari.
    o[0]!.kirim({ t: "barang", aksi: "kasih", ke: 1 });
    expect(o[0]!.akhir("barang")!.tawaran).toEqual([]);
    o[1]!.kirim({ t: "gerak", x: 1100, y: 790, arah: "kiri", jalan: false, at: 2 });
    tawari();
    r.jalan(LAMA_TAWARAN);
    expect(o[0]!.akhir("barang")!.tawaran).toEqual([]);
    tawari();
    o[1]!.putus();
    expect(o[2]!.akhir("barang")).toMatchObject({ tawaran: [], pegang: ["melati", null, null, null, null, null] });
  });
  it("simpan menghilangkan barang di semua layar, dan yang baru datang melihat keadaan yang benar", () => {
    o[1]!.kirim({ t: "barang", aksi: "ambil", jenis: "minuman" });
    expect(r.orang(3).akhir("halo")!.barang.pegang[1]).toBe("minuman");
    r.jalan(120_000, 5_000);
    expect(pegang(o[0]!)[1]).toBe("minuman"); // tidak ada batas waktu
    o[1]!.kirim({ t: "barang", aksi: "simpan" });
    for (const x of o) { expect(pegang(x)).toEqual([null, null, null]); expect(x.akhir("simpan")).toMatchObject({ slot: 1, barang: "minuman" }); }
  });
  it("menolak barang yang tidak ada", () => {
    o[0]!.kirim({ t: "barang", aksi: "ambil", jenis: "berlian" }).kirim({ t: "barang", aksi: "kasih", ke: 9 });
    expect(o[0]!.dapat("error")).toHaveLength(2);
  });
});
