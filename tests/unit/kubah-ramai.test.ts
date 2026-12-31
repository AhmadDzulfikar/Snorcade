import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { BAR_WALTZ, type KejadianKubah, type Kubah, WAKTU_KUBAH } from "../../shared/kubah/aturan";
import { ROOM_MAX } from "../../shared/config";
import { MESIN } from "../../shared/mesin";
import { GAME } from "../../server/games/daftar";
import { type Orang, RuangPalsu } from "./ruangPalsu";

let r: RuangPalsu;
let o: Orang[];
const aksi = (x: Orang, isi: object) => x.kirim({ t: "game", tipe: "aksi", isi });
const game = (x: Orang, tipe: string) => x.dapat("game").filter((m) => m.tipe === tipe).map((m) => m.isi);
const keadaan = (x: Orang) => game(x, "keadaan").at(-1) as Kubah;
const jadi = (x: Orang) => game(x, "jadi") as KejadianKubah[];
beforeEach(() => { r = new RuangPalsu(); o = [0, 1, 2, 3, 4, 5].map((i) => r.orang(i)); for (const x of o) x.kirim({ t: "mesin", id: "kubah" }); });
const dansa = (a: number, b: number, santai = false) => { aksi(o[a]!, { j: "ajakDansa", santai, ke: b }); aksi(o[b]!, { j: "jawabDansa", v: true }); };

describe("Kubah Laut untuk semua orang", () => {
  it("ruangannya tidak punya angka batas sendiri, jadi ikut isi room", () => {
    expect(MESIN.kubah).toBeUndefined();
    expect(GAME.kubah!.kapasitas).toBeUndefined();
    expect(o[0]!.dapat("sesi").filter((m) => m.sesi.mesin === "kubah").at(-1)?.sesi.pemain).toHaveLength(ROOM_MAX);
    for (const x of o) expect(keadaan(x).orang.filter(Boolean)).toHaveLength(ROOM_MAX);
  });
  it("meja dan bangku tetap dua kursi: dua orang berebut kursi terakhir, hanya satu yang mendapatkannya", () => {
    aksi(o[0]!, { j: "duduk", di: "meja0" });
    aksi(o[1]!, { j: "duduk", di: "meja1" });
    aksi(o[2]!, { j: "duduk", di: "meja1" });
    aksi(o[3]!, { j: "duduk", di: "meja0" });
    aksi(o[4]!, { j: "duduk", di: "bangku0" });
    aksi(o[5]!, { j: "duduk", di: "bangku0" });
    for (const x of o) expect(keadaan(x).orang.map((p) => p!.duduk)).toEqual(["meja0", "meja1", null, null, "bangku0", null]);
    // Orang ketiga juga tidak bisa ikut memesan, menyuapi, atau mengangkat gelas.
    for (const x of [{ j: "pesan", makan: 1, minum: 1 }, { j: "suapin" }, { j: "mangap" }, { j: "cheers" }]) aksi(o[2]!, x);
    expect(keadaan(o[2]!).meja).toMatchObject({ pesan: [null, null, null, null, null, null], suapin: null });
  });
  it("isi Kartu Ngobrol hanya sampai ke dua orang yang duduk di meja", () => {
    aksi(o[2]!, { j: "kartu", tumpukan: 1 });
    expect(keadaan(o[0]!).kartu).toBeNull();
    aksi(o[4]!, { j: "duduk", di: "meja0" }); aksi(o[1]!, { j: "duduk", di: "meja1" });
    for (const x of o) x.bersih();
    aksi(o[4]!, { j: "kartu", tumpukan: 2 });
    expect(keadaan(o[1]!).kartu).toMatchObject({ tumpukan: 2, giliran: 4 });
    expect(keadaan(o[4]!).kartu).toEqual(keadaan(o[1]!).kartu);
    for (const i of [0, 2, 3, 5]) { expect(keadaan(o[i]!).kartu).toBeNull(); expect(JSON.stringify(o[i]!.masuk)).not.toContain("tumpukan"); }
    aksi(o[0]!, { j: "giliran" });
    expect(keadaan(o[1]!).kartu!.giliran).toBe(4);
    aksi(o[1]!, { j: "giliran" });
    expect(keadaan(o[4]!).kartu!.giliran).toBe(1);
    // Mejanya ditinggal: kartunya ikut dibereskan.
    aksi(o[4]!, { j: "duduk", di: null }); aksi(o[1]!, { j: "duduk", di: null });
    aksi(o[4]!, { j: "duduk", di: "meja0" });
    expect(keadaan(o[4]!).kartu).toBeNull();
  });
  it("pesan dalam botol hanya sampai ke penerimanya, yang lain cuma melihat botolnya lewat", () => {
    for (const x of o) x.bersih();
    aksi(o[3]!, { j: "botol", teks: "cuma buat kamu", ke: 5 });
    expect(jadi(o[5]!)).toEqual([{ j: "botol", teks: "cuma buat kamu", dari: 3 }]);
    for (const i of [0, 1, 2, 4]) { expect(jadi(o[i]!)).toEqual([{ j: "botolLewat", dari: 3, ke: 5 }]); expect(JSON.stringify(o[i]!.masuk)).not.toContain("cuma buat kamu"); }
    // Tanpa penerima, botolnya tidak dilempar ke siapa pun.
    aksi(o[3]!, { j: "botol", teks: "buat siapa" });
    expect(jadi(o[3]!)).toEqual([]);
    o[5]!.putus();
    aksi(o[3]!, { j: "botol", teks: "halo", ke: 5 });
    expect(jadi(o[3]!)).toEqual([{ j: "botolBalik" }]);
  });
  it("dua pasang berdansa bersamaan: hitungannya sendiri-sendiri, waltz-nya satu, dan pasangan kedua masuk tepat di awal bar", () => {
    aksi(o[0]!, { j: "lagu", n: 2 });
    dansa(0, 1);
    const awal = keadaan(o[4]!);
    r.now += 7_777;
    dansa(3, 2);
    const k = keadaan(o[4]!);
    expect(k.lantai.map((d) => d.orang)).toEqual([[0, 1], [3, 2]]);
    expect(k.waltz).toBe(awal.waltz);
    expect((k.lantai[1]!.mulaiAt - k.waltz!) % BAR_WALTZ).toBe(0);
    expect(k.lantai[1]!.mulaiAt - r.now).toBeGreaterThanOrEqual(WAKTU_KUBAH.ancang);
    expect(k.dansa).toBeNull();
    expect(keadaan(o[2]!).dansa).toMatchObject({ orang: [3, 2] });
    for (let n = 0; n < 7; n++) { for (const i of [0, 1]) aksi(o[i]!, { j: "langkah", n, tepat: true }); aksi(o[3]!, { j: "langkah", n, tepat: true }); aksi(o[2]!, { j: "langkah", n, tepat: n !== 3 }); }
    expect(keadaan(o[5]!).lantai.map((d) => d.sambung)).toEqual([7, 3]);
    // Selama berdansa, papan lagu memilih lagu berikutnya. Balik begitu lantainya kosong.
    aksi(o[5]!, { j: "lagu", n: 3 });
    aksi(o[0]!, { j: "berhentiDansa" });
    expect(keadaan(o[5]!)).toMatchObject({ waltz: awal.waltz, lagu: { n: 3 } });
    expect(keadaan(o[5]!).lantai).toHaveLength(1);
    aksi(o[2]!, { j: "berhentiDansa" });
    expect(keadaan(o[5]!)).toMatchObject({ waltz: null, lantai: [], lagu: { n: 3, mulaiAt: r.now + 700 } });
  });
  it("tiga pasang menempati tempat yang berbeda, dan tempatnya tidak bergeser waktu satu pasang selesai", () => {
    dansa(0, 1); dansa(2, 3); dansa(4, 5);
    expect(keadaan(o[0]!).lantai.map((d) => d.tempat)).toEqual([0, 1, 2]);
    aksi(o[2]!, { j: "berhentiDansa" });
    expect(keadaan(o[0]!).lantai.map((d) => d.tempat)).toEqual([0, 2]);
    // Yang sudah berdansa tidak bisa diajak, dan joget sendiri selalu tanpa panah.
    aksi(o[2]!, { j: "ajakDansa", santai: false, ke: 0 });
    expect(keadaan(o[0]!).ajakDansa).toBeNull();
    aksi(o[3]!, { j: "ajakDansa", santai: false });
    expect(keadaan(o[3]!).dansa).toMatchObject({ orang: [3], tempat: 1, santai: true, sendiri: true });
  });
  it("ajakan hanya terlihat oleh yang mengajak dan yang diajak", () => {
    aksi(o[1]!, { j: "ajakDansa", santai: true, ke: 4 });
    expect(o.map((x) => keadaan(x).ajakDansa?.dari ?? null)).toEqual([null, 1, null, null, 1, null]);
    r.jalan(WAKTU_KUBAH.ajakan + 1_000);
    expect(keadaan(o[4]!).ajakDansa).toBeNull();
  });
  it("paus lewat paling sering sekali semenit, dan periskop punya jeda 15 detik", () => {
    dansa(0, 1); dansa(2, 3);
    const lewat = (p: [number, number]) => { for (let n = 0; n < 12; n++) for (const i of p) aksi(o[i]!, { j: "langkah", n, tepat: true }); return jadi(o[5]!).filter((x) => x.j === "sambung" && x.hadiah === "angkat").map((x) => (x as { paus: boolean }).paus); };
    expect(lewat([0, 1])).toEqual([true]);
    expect(lewat([2, 3])).toEqual([true, false]);
    aksi(o[4]!, { j: "pandang", n: 1 });
    aksi(o[5]!, { j: "pandang", n: 0 });
    expect(keadaan(o[0]!).pemandangan).toBe(1);
    r.jalan(WAKTU_KUBAH.periskop, 5_000);
    aksi(o[5]!, { j: "pandang", n: 0 });
    expect(keadaan(o[0]!).pemandangan).toBe(0);
  });
  it("taman menyala setelah semua yang di dalam melepas ubur-ubur", () => {
    for (const x of o.slice(0, 5)) aksi(x, { j: "harapan", teks: "semoga" });
    expect(jadi(o[0]!).some((x) => x.j === "mekar")).toBe(false);
    aksi(o[5]!, { j: "harapan", teks: "semoga" });
    expect(jadi(o[0]!).some((x) => x.j === "mekar")).toBe(true);
  });
  it("panjang bar waltz sama dengan partiturnya, dan lagunya berulang tepat di awal bar", () => {
    const { lagu } = JSON.parse(readFileSync("public/kubah/v1/lagu.json", "utf8")) as { lagu: { ketuk: number; lama: number }[] };
    expect(lagu[0]!.ketuk * 3_000).toBeCloseTo(BAR_WALTZ, 6);
    expect((lagu[0]!.lama * 1000) / BAR_WALTZ).toBeCloseTo(Math.round((lagu[0]!.lama * 1000) / BAR_WALTZ), 6);
  });
});
