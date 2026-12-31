import { beforeEach, describe, expect, it } from "vitest";
import { BATAS } from "../../server/core";
import { type KejadianKubah, type Kubah, LANGKAH_DANSA, WAKTU_KUBAH } from "../../shared/kubah/aturan";
import { SUAPAN } from "../../shared/kubah/menu";
import type { ServerMsg } from "../../shared/protocol";
import { type Orang, RuangPalsu } from "./ruangPalsu";

let r: RuangPalsu;
let a: Orang;
let b: Orang;
const aksi = (o: Orang, isi: object) => o.kirim({ t: "game", tipe: "aksi", isi });
const game = (o: Orang, tipe: string) => o.dapat("game").filter((m) => m.tipe === tipe).map((m) => m.isi);
const keadaan = (o: Orang) => game(o, "keadaan").at(-1) as Kubah;
const jadi = (o: Orang) => game(o, "jadi") as KejadianKubah[];
const masuk = (o: Orang) => o.kirim({ t: "mesin", id: "kubah" });
beforeEach(() => { r = new RuangPalsu(); a = r.orang(0); b = r.orang(1); masuk(a); masuk(b); });

describe("pintu Kubah Laut", () => {
  it("cukup buka pintunya: tidak ada password, dan semua orang di room boleh masuk", () => {
    const lain = [2, 3, 4, 5].map((i) => r.orang(i));
    for (const c of lain) { masuk(c); expect(c.dapat("mesinPenuh")).toHaveLength(0); }
    for (const o of [a, b, ...lain]) expect(keadaan(o).orang.filter(Boolean)).toHaveLength(6);
    b.kirim({ t: "mesin", id: null });
    expect(keadaan(a).orang[1]).toBeNull();
    masuk(b);
    expect(keadaan(lain[3]!).orang[1]).not.toBeNull();
  });
  it("orang luar tidak menerima apa pun dari dalam, dan tidak bisa mengirim ke dalam", () => {
    const [c, d] = [r.orang(2), r.orang(3)];
    for (const o of [a, b, c, d]) o.bersih();
    a.kirim({ t: "gerak", x: 700, y: 600, arah: "kiri", jalan: true, at: 1 }).kirim({ t: "emote", n: 1 });
    a.kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    b.kirim({ t: "gerak", x: 640, y: 600, arah: "kiri", jalan: true, at: 1 });
    aksi(a, { j: "botol", teks: "rahasia" });
    aksi(a, { j: "harapan", teks: "semoga" });
    aksi(a, { j: "lagu", n: 1 });
    a.kirim({ t: "barang", aksi: "simpan" });
    expect(b.dapat("gerak")).toHaveLength(1);
    expect(b.dapat("emote")).toHaveLength(1);
    expect(jadi(b)).toMatchObject([{ j: "botol", teks: "rahasia" }, { j: "harapan" }]);
    for (const o of [c, d]) expect(o.masuk.filter((m: ServerMsg) => m.t !== "pong")).toEqual([]);
    // Sebaliknya, lobby juga tidak kedengaran di dalam.
    a.bersih();
    c.kirim({ t: "emote", n: 2 }).kirim({ t: "gerak", x: 700, y: 700, arah: "kiri", jalan: true, at: 1 });
    c.kirim({ t: "game", tipe: "aksi", isi: { j: "lagu", n: 2 } }).kirim({ t: "gandeng", aksi: "ajak", ke: 0 });
    expect(a.masuk).toEqual([]);
    expect(d.dapat("emote")).toHaveLength(1);
  });
  it("barang ikut terbawa ke dalam, tidak kelihatan dari luar, dan bunganya bisa ditaruh di vas sampai room kosong", () => {
    const c = r.orang(2);
    a.kirim({ t: "mesin", id: null }).kirim({ t: "barang", aksi: "ambil", jenis: "tulip" });
    expect(c.akhir("barang")!.pegang[0]).toBe("tulip");
    masuk(a);
    expect(c.akhir("barang")!.pegang[0]).toBeNull();
    expect(b.akhir("barang")!.pegang[0]).toBe("tulip");
    aksi(a, { j: "duduk", di: "meja0" });
    aksi(a, { j: "bunga" });
    expect(keadaan(b).vas).toEqual(["tulip"]);
    expect(b.akhir("barang")!.pegang[0]).toBeNull();
    aksi(a, { j: "bunga" });
    expect(keadaan(b).vas).toEqual(["tulip"]);
    for (const o of [a, b]) o.kirim({ t: "mesin", id: null });
    masuk(b);
    expect(keadaan(b).vas).toEqual(["tulip"]);
  });
  it("tiket hanya untuk yang di dalam, sekali pakai, dan tanda masuknya berlaku 12 jam", () => {
    const { tiket } = game(a, "tiket")[0] as { tiket: string };
    expect(tiket).toMatch(/^[0-9a-f]{48}$/);
    expect(r.core.tukarTiket("0".repeat(48))).toBeNull();
    const tanda = r.core.tukarTiket(tiket)!;
    expect(r.core.tukarTiket(tiket)).toBeNull();
    expect(r.core.tandaSah(tanda)).toBe(true);
    expect(r.core.tandaSah("0".repeat(48))).toBe(false);
    const basi = (game(b, "tiket")[0] as { tiket: string }).tiket;
    r.now += BATAS.tiket;
    expect(r.core.tukarTiket(basi)).toBeNull();
    r.now += BATAS.tanda;
    expect(r.core.tandaSah(tanda)).toBe(false);
    // Orang luar yang meminta tiket diabaikan.
    const c = r.orang(2).kirim({ t: "game", tipe: "tiket", isi: {} });
    expect(c.dapat("game")).toHaveLength(0);
  });
  it("refresh kembali ke kursi yang sama, dan setelah 60 detik kursinya dilepas", () => {
    aksi(a, { j: "duduk", di: "bangku1" });
    a.putus();
    expect(keadaan(b).orang[0]).toMatchObject({ duduk: "bangku1", online: false });
    aksi(b, { j: "duduk", di: "bangku1" });
    expect(keadaan(b).orang[1]!.duduk).toBeNull();
    r.jalan(50_000, 5_000);
    const lagi = r.orang(0);
    expect(lagi.akhir("halo")!.pemain[0]!.mesin).toBe("kubah");
    expect(keadaan(lagi).orang[0]).toMatchObject({ duduk: "bangku1", online: true });
    lagi.putus();
    r.jalan(WAKTU_KUBAH.tahan + 5_000, 5_000);
    expect(keadaan(b).orang[0]).toBeNull();
    expect(b.akhir("mesin")).toMatchObject({ slot: 0, id: null });
  });
});

describe("makan malam", () => {
  const duduk = () => { aksi(a, { j: "duduk", di: "meja0" }); aksi(b, { j: "duduk", di: "meja1" }); };
  const pesan = (x = 2, y = 5) => { aksi(a, { j: "pesan", makan: x, minum: 0 }); aksi(b, { j: "pesan", makan: y, minum: 0 }); r.jalan(WAKTU_KUBAH.masak + 100, 500); };
  it("makanan datang setelah dua-duanya memesan, dan pesanan yang sama ketahuan", () => {
    duduk();
    aksi(a, { j: "pesan", makan: 3, minum: 1 });
    expect(keadaan(b).meja).toMatchObject({ pesan: [{ makan: 3, minum: 1 }, null], datang: null });
    aksi(a, { j: "suap" });
    expect(keadaan(a).meja.pesan[0]!.sisa).toBe(SUAPAN);
    aksi(b, { j: "pesan", makan: 3, minum: 1 });
    expect(jadi(a)).toMatchObject([{ j: "samaan" }]);
    expect(keadaan(a).meja.datang).toBe(r.now + WAKTU_KUBAH.masak);
  });
  it("enam suap habis, dan menyuapi mengurangi piring yang menyuapi", () => {
    duduk();
    pesan();
    for (let i = 0; i < 9; i++) aksi(b, { j: "suap" });
    expect(keadaan(a).meja.pesan[1]!.sisa).toBe(0);
    aksi(b, { j: "suapin" });
    expect(keadaan(a).meja.suapin).toBeNull();
    aksi(a, { j: "mangap" });
    aksi(a, { j: "suapin" });
    expect(keadaan(b).meja.suapin).toBe(0);
    aksi(a, { j: "mangap" }); // tidak bisa menyuapi diri sendiri
    expect(keadaan(b).meja.suapin).toBe(0);
    aksi(b, { j: "mangap" });
    expect(keadaan(b).meja).toMatchObject({ suapin: null, pesan: [{ sisa: SUAPAN - 1 }, { sisa: 0 }] });
    aksi(b, { j: "bersihkan" });
    expect(keadaan(b).meja.pesan[1]).toBeNull();
    aksi(b, { j: "pesan", makan: 1, minum: 1 });
    expect(keadaan(b).meja.pesan[1]!.sisa).toBe(SUAPAN);
  });
  it("cheers hanya kalau dua gelas terangkat dalam 1,5 detik", () => {
    duduk();
    pesan();
    aksi(a, { j: "cheers" });
    r.now += WAKTU_KUBAH.cheers + 1;
    aksi(b, { j: "cheers" });
    expect(jadi(a).some((x) => x.j === "cheers")).toBe(false);
    r.now += 700;
    aksi(a, { j: "cheers" });
    expect(jadi(b).filter((x) => x.j === "cheers")).toHaveLength(1);
  });
  it("sendirian pun bisa makan", () => {
    b.kirim({ t: "mesin", id: null });
    aksi(a, { j: "duduk", di: "meja1" });
    aksi(a, { j: "pesan", makan: 9, minum: 2 });
    r.jalan(WAKTU_KUBAH.masak + 100, 500);
    aksi(a, { j: "suap" });
    expect(keadaan(a).meja.pesan[0]!.sisa).toBe(SUAPAN - 1);
  });
});

describe("dansa, kartu, botol, dan harapan", () => {
  const dansa = () => { aksi(a, { j: "ajakDansa", santai: false }); aksi(b, { j: "jawabDansa", v: true }); };
  it("diajak, diterima, lalu enam dan dua belas sambungan mendapat hadiahnya, walau laporannya telat dan acak", () => {
    aksi(b, { j: "duduk", di: "bangku0" });
    dansa();
    expect(keadaan(b)).toMatchObject({ ajakDansa: null, dansa: { santai: false, sendiri: false } });
    expect(keadaan(b).orang[1]!.duduk).toBeNull();
    // Laptop kedua selalu telat dua langkah, seperti delay yang besar.
    for (let n = 0; n < 14; n++) { if (n < 12) aksi(a, { j: "langkah", n, tepat: true }); if (n >= 2) aksi(b, { j: "langkah", n: n % 2 ? n - 3 < 0 ? 0 : n - 3 : n - 1 > 11 ? 11 : n - 1, tepat: true }); }
    for (let n = 0; n < 12; n++) aksi(b, { j: "langkah", n, tepat: true });
    const h = jadi(a).flatMap((x) => (x.j === "sambung" && x.hadiah ? [x.hadiah] : []));
    expect(h).toEqual(["putar", "angkat"]);
    expect(keadaan(a).dansa!.sambung).toBe(12);
  });
  it("salah satu meleset: garisnya putus, dansanya lanjut, dan laporan ganda diabaikan", () => {
    dansa();
    for (const [n, x, y] of [[0, true, true], [1, true, false], [2, true, true]] as const) { aksi(a, { j: "langkah", n, tepat: x }); aksi(b, { j: "langkah", n, tepat: y }); aksi(b, { j: "langkah", n, tepat: true }); }
    expect(jadi(a).map((x) => x.j)).toEqual(["sambung", "terinjak", "sambung"]);
    expect(keadaan(a).dansa!.sambung).toBe(1);
    aksi(a, { j: "langkah", n: LANGKAH_DANSA, tepat: true });
    expect(a.dapat("error")).toHaveLength(1);
    b.putus();
    expect(keadaan(a).dansa).toBeNull();
  });
  it("sendirian langsung berdansa, ajakan yang tidak dijawab hilang sendiri", () => {
    aksi(a, { j: "ajakDansa", santai: true });
    r.jalan(WAKTU_KUBAH.ajakan + 1_000);
    expect(keadaan(a).ajakDansa).toBeNull();
    b.kirim({ t: "mesin", id: null });
    aksi(a, { j: "ajakDansa", santai: false });
    aksi(a, { j: "langkah", n: 0, tepat: true });
    expect(keadaan(a).dansa).toMatchObject({ sendiri: true, sambung: 1 });
  });
  it("kartu yang sama di dua layar, dan gilirannya berganti", () => {
    aksi(a, { j: "kartu", tumpukan: 2 });
    expect(keadaan(b).kartu).toEqual(keadaan(a).kartu);
    expect(keadaan(b).kartu).toMatchObject({ tumpukan: 2, giliran: 0 });
    aksi(b, { j: "giliran" });
    expect(keadaan(a).kartu!.giliran).toBe(1);
  });
  it("botol dan harapan diteruskan apa adanya sebagai teks, tidak disimpan, dan dibatasi panjangnya", () => {
    const html = "<img src=x onerror=alert(1)>";
    aksi(a, { j: "botol", teks: `${html}\nbaris dua` });
    expect(jadi(b)).toEqual([{ j: "botol", teks: `${html}\nbaris dua`, dari: 0 }]);
    expect(jadi(a)).toEqual([]);
    expect(JSON.stringify(keadaan(b))).not.toContain("onerror");
    aksi(a, { j: "botol", teks: "x".repeat(301) });
    aksi(a, { j: "harapan", teks: "x".repeat(61) });
    aksi(a, { j: "botol", teks: "   " });
    expect(a.dapat("error")).toHaveLength(3);
    aksi(a, { j: "botol", teks: "😀".repeat(300) });
    expect(a.dapat("error")).toHaveLength(3);
    b.putus();
    aksi(a, { j: "botol", teks: "halo" });
    expect(jadi(a)).toEqual([{ j: "botolBalik" }]);
  });
  it("taman menyala setelah dua-duanya melepas ubur-ubur", () => {
    aksi(a, { j: "harapan", teks: "semoga hujan" });
    expect(jadi(b).map((x) => x.j)).toEqual(["harapan"]);
    aksi(b, { j: "harapan", teks: "semoga cerah" });
    expect(jadi(a).map((x) => x.j)).toEqual(["harapan", "harapan", "mekar"]);
    expect(keadaan(a).harapan).toEqual([false, false]);
  });
});

describe("doa di depan foto", () => {
  it("sampai ke dua-duanya, dan dua orang dalam dua detik menyatukan hatinya", () => {
    for (const o of [a, b]) o.bersih();
    aksi(a, { j: "ucap", f: 0 });
    expect(jadi(a)).toEqual([{ j: "ucap", s: 0, f: 0 }]);
    expect(jadi(b)).toEqual([{ j: "ucap", s: 0, f: 0 }]);
    r.jalan(1_500, 500);
    aksi(b, { j: "ucap", f: 0 });
    expect(jadi(a).map((x) => x.j)).toEqual(["ucap", "ucap", "ucapBareng"]);
    expect(jadi(b).map((x) => x.j)).toEqual(["ucap", "ucap", "ucapBareng"]);
    aksi(a, { j: "ucap", f: 1 });
    aksi(a, { j: "ucap", f: 2 });
    expect(jadi(b).slice(-2)).toEqual([{ j: "ucap", s: 0, f: 1 }, { j: "ucap", s: 0, f: 2 }]);
  });
  it("lebih dari dua detik tidak menyatu, yang sedang duduk tidak bisa, dan orang luar tidak mendengar", () => {
    const c = r.orang(2);
    for (const o of [a, b, c]) o.bersih();
    aksi(a, { j: "ucap", f: 0 });
    r.jalan(2_500, 500);
    aksi(b, { j: "ucap", f: 0 });
    expect(jadi(a).map((x) => x.j)).toEqual(["ucap", "ucap"]);
    aksi(a, { j: "duduk", di: "meja0" });
    a.bersih();
    aksi(a, { j: "ucap", f: 0 });
    expect(jadi(a)).toEqual([]);
    aksi(b, { j: "ucap", f: 3 });
    expect(b.dapat("error")).toHaveLength(1);
    expect(game(c, "jadi")).toEqual([]);
  });
});
