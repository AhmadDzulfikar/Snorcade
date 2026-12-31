import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { type Conn, RoomCore } from "../../server/core";
import { gabungPilihan, type Pandangan } from "../../shared/adu-kata/jaringan";
import { Kamus } from "../../shared/adu-kata/kamus";
import type { Kiriman } from "../../shared/adu-kata/pertarungan";
import { Pencari, susun } from "../../shared/adu-kata/solver";
import { lookAcak } from "../../shared/look";
import { PROTOCOL_VERSION, type ServerMsg } from "../../shared/protocol";

const cari = new Pencari(new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8")));
const look = lookAcak("cewek", () => 0.5);
let now = 0;
let core: RoomCore;
class Palsu implements Conn {
  masuk: ServerMsg[] = [];
  constructor(public id: string) { core.buka(this); this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: id.repeat(32), profile: { name: id, look } }); }
  send(d: string) { this.masuk.push(JSON.parse(d)); }
  close() {}
  kirim(m: unknown) { core.pesan(this, JSON.stringify(m)); return this; }
  game(tipe: string, isi: unknown = {}) { return this.kirim({ t: "game", tipe, isi }); }
  pesan(tipe: string) { return this.masuk.filter((m): m is Extract<ServerMsg, { t: "game" }> => m.t === "game" && m.tipe === tipe); }
  /** Keadaan terakhir yang boleh dilihat pemain ini. */
  get p() { return this.masuk.filter((m): m is Extract<ServerMsg, { t: "game" }> => m.t === "game" && ["ronde", "papan", "keadaan", "adu", "jeda"].includes(m.tipe)).at(-1)!.isi as Pandangan; }
}
let a: Palsu;
let b: Palsu;
/** Waktu berjalan, dan pinggir-pinggirnya tetap mengirim ping seperti biasa. */
function maju(ms: number, siapa = [a, b]) { for (let t = 0; t < ms; t += 250) { now += 250; if (t % 4_000 === 0) for (const x of siapa) x.kirim({ t: "ping", c: 1 }); core.detak(); } }
function mulai(mode: "pasangan" | "bos" = "pasangan", versi = "x") {
  a = new Palsu("a");
  b = new Palsu("b");
  for (const x of [a, b]) x.kirim({ t: "mesin", id: "kata" });
  a.kirim({ t: "opsi", n: gabungPilihan({ mode, lawan: 0, tingkat: 0, tanpaWaktu: false }) });
  a.kirim({ t: "siap", v: true, bawaan: 1 });
  b.kirim({ t: "siap", v: true, bawaan: 3 });
  a.game("muat", { versi: "x" });
  b.game("muat", { versi });
  maju(7_500);
}
const kataTerbaik = (p: Pandangan, i: number, hindari: string[] = []): Kiriman => susun(cari.terbaik(p.k.pemain[i]!.papan, [...p.k.pemain[i]!.dipakai, ...hindari])!, p.k.pemain[i]!.papan)!;
const adukan = () => { for (const x of [a, b]) x.game("sah", { ronde: x.p.k.ronde, v: true }); };

beforeEach(() => { now = 1_000_000; core = new RoomCore(() => now); });

describe("lawan pasangan", () => {
  it("papan awalnya sama, dan papan pasangan tidak pernah dikirim", () => {
    mulai();
    expect(a.p.fase).toBe("susun");
    expect(a.p.k.pemain[0]!.papan.map((u) => u.huruf)).toEqual(b.p.k.pemain[1]!.papan.map((u) => u.huruf));
    expect(a.p.k.pemain[1]!.papan).toEqual([]);
    expect(b.p.k.pemain[0]!.papan).toEqual([]);
    // Teh Hangat di kursi b.
    expect(a.p.k.sisi.map((s) => s.darah)).toEqual([100, 110]);
  });
  it("kata lawan tidak pernah lewat jaringan sebelum dua-duanya terkunci", () => {
    mulai();
    const k = kataTerbaik(a.p, 0);
    const teks = k.huruf.join("");
    const sebelum = b.masuk.length;
    a.game("kirim", { ronde: 1, kata: k });
    maju(3_000);
    const lihat = JSON.stringify(b.masuk.slice(sebelum));
    expect(b.pesan("siap").at(-1)?.isi).toEqual({ siap: [true, false], ronde: 1 });
    expect(lihat).not.toContain(teks);
    expect(lihat).not.toContain(JSON.stringify(k.huruf));
    expect(lihat).not.toContain(JSON.stringify(k.kotak));
    b.game("minta");
    expect(b.p.kirimanku).toBeNull();
    expect(JSON.stringify(b.p)).not.toContain(JSON.stringify(k.huruf));
    b.game("kirim", { ronde: 1, kata: kataTerbaik(b.p, 1) });
    expect((b.pesan("buka").at(-1)!.isi as { kata: Kiriman[] }).kata[0]).toEqual(k);
  });
  it("satu ronde penuh, lalu ronde berikutnya setelah dua-duanya selesai menonton", () => {
    mulai();
    a.game("kirim", { ronde: 1, kata: kataTerbaik(a.p, 0) });
    b.game("kirim", { ronde: 1, kata: null });
    expect(a.p.fase).toBe("susun");
    adukan();
    expect(a.p.fase).toBe("adu");
    expect(a.p.laporan!.kata[0]).not.toBeNull();
    expect(a.p.k.sisi[1].darah).toBeLessThan(110);
    expect(a.p.k.sisi).toEqual(b.p.k.sisi);
    a.game("lanjut", { ronde: 1 });
    expect(a.p.fase).toBe("adu");
    b.game("lanjut", { ronde: 1 });
    expect(a.p).toMatchObject({ fase: "susun", siap: [false, false] });
    expect(a.p.k.ronde).toBe(2);
  });
  it("menolak huruf yang tidak ada di papan, dan kata yang dinilai tidak sah oleh lawannya tidak menyerang", () => {
    mulai();
    a.game("kirim", { ronde: 1, kata: { kotak: [0, 1, 2], huruf: ["z", "z", "z"] } });
    expect(a.pesan("tolak")).toHaveLength(1);
    expect(a.p.siap[0]).toBe(false);
    a.game("kirim", { ronde: 1, kata: kataTerbaik(a.p, 0) });
    b.game("kirim", { ronde: 1, kata: null });
    b.game("sah", { ronde: 1, v: false });
    expect(b.p.laporan!.kata[0]).toBeNull();
    expect(b.p.k.sisi[1].darah).toBe(110);
  });
  it("waktu habis: yang belum mengirim tidak menyerang, dan permainannya tetap jalan", () => {
    mulai();
    maju(44_000);
    expect(a.p.laporan?.ronde).toBe(1);
    expect(a.p.laporan?.kata).toEqual([null, null]);
    maju(18_000);
    expect(a.p.k.ronde).toBeGreaterThanOrEqual(2);
  });
  it("terputus lalu refresh di tengah ronde: papan, darah, dan sisa waktunya kembali benar", () => {
    mulai();
    maju(5_000);
    a.game("aksi", { j: "kocok" });
    const [papan, batas] = [a.p.k.pemain[0]!.papan, a.p.batas[0]];
    const sisa = batas - now;
    core.tutup(a);
    expect(b.p).toMatchObject({ menunggu: 0 });
    maju(12_000, [b]);
    // Selama dijeda, waktunya tidak berkurang.
    expect(b.p.fase).toBe("susun");
    const lagi = new Palsu("a");
    expect(lagi.p.k.pemain[0]!.papan).toEqual(papan);
    expect(lagi.p.k.ronde).toBe(1);
    expect(lagi.p.k.sisi.map((s) => s.darah)).toEqual([100, 110]);
    expect(Math.abs(lagi.p.batas[0] - now - sisa)).toBeLessThan(600);
    expect(lagi.p.jeda).toBeNull();
  });
  it("jedanya paling lama 30 detik, lalu yang ditinggal bisa meneruskan", () => {
    mulai();
    core.tutup(a);
    maju(31_000, [b]);
    expect(b.p.jeda).toBeNull();
    b.game("kirim", { ronde: 1, kata: kataTerbaik(b.p, 1) });
    maju(44_000, [b]);
    expect(b.p.laporan?.kata[1]).not.toBeNull();
  });
  it("sampai selesai: skor bertambah satu, dan yang keluar di tengah jalan kalah", () => {
    mulai();
    for (let n = 0; n < 30 && !a.masuk.some((m) => m.t === "sesi" && m.sesi.status === "result"); n++) {
      const r = a.p.k.ronde;
      a.game("kirim", { ronde: r, kata: kataTerbaik(a.p, 0) });
      b.game("kirim", { ronde: r, kata: null });
      for (const x of [a, b]) x.game("sah", { ronde: r, v: true });
      for (const x of [a, b]) x.game("lanjut", { ronde: r });
    }
    expect(a.masuk.filter((m) => m.t === "skor").at(-1)).toMatchObject({ skor: { menang: [1, 0, 0, 0, 0, 0], main: 1 } });
    core = new RoomCore(() => now);
    mulai();
    b.kirim({ t: "mesin", id: null });
    expect(a.masuk.filter((m) => m.t === "sesi").at(-1)).toMatchObject({ sesi: { status: "result", hasil: { pemenang: 0, keluar: 1 } } });
  });
  it("versi data yang berbeda diminta memuat ulang", () => {
    mulai("pasangan", "y");
    expect(a.pesan("beda")).toHaveLength(1);
    expect(b.pesan("beda")).toHaveLength(1);
  });
});
describe("berdua lawan bos", () => {
  it("kerusakan digabung, bosnya menyerang dengan kata dari laptop pemain, dan tidak mengubah skor", () => {
    mulai("bos");
    expect(a.p.k.pemain[2]!.papan).toHaveLength(16);
    a.game("bos", { ronde: 1, kata: kataTerbaik(a.p, 2) });
    a.game("kirim", { ronde: 1, kata: kataTerbaik(a.p, 0) });
    b.game("kirim", { ronde: 1, kata: kataTerbaik(b.p, 1) });
    adukan();
    const l = a.p.laporan!;
    expect(l.kata.every((x) => x !== null)).toBe(true);
    expect(l.serangan.find((s) => s.dari === 0)!.kerusakan).toBeGreaterThanOrEqual(l.kata[0]!.total + l.kata[1]!.total - 1);
    expect(a.p.k.sisi[0].darah).toBeLessThan(a.p.k.sisi[0].maks);
    b.kirim({ t: "mesin", id: null });
    expect(a.masuk.filter((m) => m.t === "skor").at(-1)).toMatchObject({ skor: { menang: [0, 0, 0, 0, 0, 0] } });
  });
});
