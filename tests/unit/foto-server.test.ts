import { beforeEach, describe, expect, test } from "vitest";
import { BATAS, type Conn, RoomCore } from "../../server/core";
import { LAMA_BUKA_SUIT, menangSuit, type StatusFoto } from "../../shared/foto";
import { lookAcak } from "../../shared/look";
import { MAX_PESAN, PROTOCOL_VERSION, type ServerMsg } from "../../shared/protocol";

const look = lookAcak("cewek", () => 0.5);
let now = 0;
let core: RoomCore;
class Laptop implements Conn {
  mentah: string[] = [];
  constructor(readonly id: string, readonly nama: string) { this.sambung(); }
  sambung() { core.buka(this); this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: this.id.repeat(32), profile: { name: this.nama, look } }); return this; }
  send(d: string) { this.mentah.push(d); }
  close() {}
  kirim(m: unknown) { core.pesan(this, JSON.stringify(m)); return this; }
  game(tipe: string, isi: unknown = {}) { now += 30; return this.kirim({ t: "game", tipe, isi }); }
  get pesan() { return this.mentah.map((x) => JSON.parse(x) as ServerMsg); }
  get status() { return this.pesan.flatMap((m) => (m.t === "game" && m.tipe === "status" ? [m.isi as StatusFoto] : [])).at(-1)!; }
}
const lewat = (ms: number) => { const akhir = now + ms; while (now < akhir) { now = Math.min(akhir, Math.max(now + 1, core.berikutnya() ?? akhir)); a.kirim({ t: "ping", c: 1 }); b.kirim({ t: "ping", c: 1 }); core.detak(); } };
let a: Laptop;
let b: Laptop;
const P = (frame: string, latar: string, warna = "#8fd3b6") => ({ frame, latar, warna });

beforeEach(() => {
  now = 1_000_000;
  core = new RoomCore(() => now);
  a = new Laptop("a", "Delf");
  b = new Laptop("b", "Kirana");
  for (const x of [a, b]) x.kirim({ t: "mesin", id: "foto" });
});
const keStudio = () => { for (const x of [a, b]) x.game("siap", { v: true }); for (const x of [a, b]) x.game("pilih", P("lidah", "teras")); };

describe("photobooth dua laptop di server", () => {
  test("langsung hidup tanpa koin, dan tidak masuk papan skor", () => {
    expect(a.status).toMatchObject({ langkah: "kamera", nama: ["Delf", "Kirana", "", ""], siap: [false, false, false, false] });
    expect(a.pesan.filter((m) => m.t === "skor")).toHaveLength(0);
    a.game("siap", { v: true });
    expect(b.status).toMatchObject({ langkah: "kamera", siap: [true, false, false, false] });
    b.game("siap", { v: true });
    expect(a.status.langkah).toBe("pilih");
  });
  test("pilihan sama langsung ke studio", () => {
    keStudio();
    expect(a.status).toMatchObject({ langkah: "studio", pilihan: P("lidah", "teras"), milik: { frame: null, latar: null } });
  });
  test("pilihan dan tangan suit tidak pernah bocor sebelum dibuka", () => {
    for (const x of [a, b]) x.game("siap", { v: true });
    const m0 = b.mentah.length;
    a.game("pilih", P("tiket", "festival", "#123456"));
    expect(b.mentah.slice(m0).join()).not.toMatch(/tiket|festival|123456/);
    b.game("pilih", P("roll", "kebun"));
    expect(a.status.langkah).toBe("suit");
    expect(b.mentah.slice(m0).join()).not.toMatch(/tiket|festival|123456/);
    // Semua yang dilihat pasangan harus sama persis, apa pun tangan yang dipilih.
    const lihat = (t: number) => {
      const c = new RoomCore(() => 5_000);
      const [x, y] = [new Diam(c, "a"), new Diam(c, "b")];
      for (const z of [x, y]) { z.kirim({ t: "mesin", id: "foto" }); z.g("siap", { v: true }); }
      x.g("pilih", P("tiket", "festival")); y.g("pilih", P("roll", "kebun"));
      const n = y.masuk.length;
      x.g("tangan", { t });
      return y.masuk.slice(n).map((s) => s.replace(/"sesi":\d+/, "")).join();
    };
    expect(lihat(0)).toBe(lihat(1));
    expect(lihat(1)).toBe(lihat(2));
    const m1 = b.mentah.length;
    a.game("tangan", { t: 2 });
    expect(b.status.suit).toMatchObject({ sudah: [true, false], lalu: null });
    expect(b.mentah.slice(m1).join()).not.toContain("tangan");
    // Tangan yang sudah masuk tidak bisa diganti.
    a.game("tangan", { t: 0 });
    b.game("tangan", { t: 0 });
    expect(b.status.suit!.lalu).toEqual({ ronde: 1, tangan: [2, 0], menang: 0 });
  });
  test("aturan suit, seri diulang, pemenang dapat frame dan yang kalah dapat latar", () => {
    expect([menangSuit(0, 1), menangSuit(1, 2), menangSuit(2, 0)]).toEqual([0, 0, 0]);
    expect([menangSuit(1, 0), menangSuit(2, 1), menangSuit(0, 2)]).toEqual([1, 1, 1]);
    for (const x of [a, b]) x.game("siap", { v: true });
    a.game("pilih", P("tiket", "festival"));
    b.game("pilih", P("roll", "kita"));
    for (const x of [a, b]) x.game("tangan", { t: 1 });
    expect(a.status).toMatchObject({ langkah: "suit", suit: { ronde: 2, sudah: [false, false], lalu: { menang: null } } });
    a.game("tangan", { t: 0 });
    b.game("tangan", { t: 1 });
    expect(a.status.langkah).toBe("suit");
    lewat(LAMA_BUKA_SUIT + 100);
    expect(b.status).toMatchObject({ langkah: "studio", pilihan: { frame: "tiket", latar: "kita" }, milik: { frame: 0, latar: 1 } });
  });
  test("kalau cuma satu yang beda, pemenang mendapat yang beda itu", () => {
    for (const x of [a, b]) x.game("siap", { v: true });
    a.game("pilih", P("tiket", "festival"));
    b.game("pilih", P("tiket", "kebun"));
    a.game("tangan", { t: 0 });
    b.game("tangan", { t: 2 });
    lewat(LAMA_BUKA_SUIT + 100);
    expect(a.status).toMatchObject({ pilihan: { frame: "tiket", latar: "kebun" }, milik: { frame: null, latar: 1 } });
  });
  test("terserah kamu menyerahkan pilihan tanpa suit", () => {
    for (const x of [a, b]) x.game("siap", { v: true });
    b.game("terserah");
    a.game("pilih", P("tiket", "festival"));
    expect(b.status).toMatchObject({ langkah: "studio", pilihan: P("tiket", "festival"), milik: { frame: 0, latar: 0 } });
    a.game("baru");
    a.game("pilih", P("tiket", "festival"));
    b.game("pilih", P("roll", "kebun"));
    a.game("terserah");
    expect(a.status).toMatchObject({ langkah: "studio", pilihan: P("roll", "kebun") });
  });
  test("jepret bersama, tunggu, ulang, lalu cetak bersamaan", () => {
    keStudio();
    a.game("jepret", { ke: 0, detik: 3, jumlah: 4 });
    const j = b.status.jepret!;
    expect(j).toMatchObject({ ke: 0, id: 1, oleh: 0 });
    expect(j.saat - now).toBeGreaterThan(3000);
    expect(a.status.jepret).toEqual(j);
    b.game("tunggu");
    expect(a.status.jepret).toBeNull();
    expect(a.status.foto).toEqual([0, 0, 0, 0]);
    for (let i = 0; i < 4; i++) { (i % 2 ? a : b).game("jepret", { ke: i, detik: 3, jumlah: 4 }); lewat(3400); }
    expect(a.status.foto).toEqual([2, 3, 4, 5]);
    b.game("ulang", { ke: [1] });
    a.game("selesai");
    expect(a.status).toMatchObject({ langkah: "studio", foto: [2, 0, 4, 5] });
    a.game("jepret", { ke: 1, detik: 3, jumlah: 4 });
    lewat(3400);
    a.game("selesai");
    expect(b.status).toMatchObject({ langkah: "hasil", cetakAt: null });
    a.game("siapCetak");
    expect(a.status.cetakAt).toBeNull();
    b.game("siapCetak");
    expect(a.status.cetakAt).toBe(b.status.cetakAt);
    expect(a.status.cetakAt! - now).toBeGreaterThan(400);
  });
  test("terputus 10 detik di tengah sesi: status dan daftar foto tetap", () => {
    keStudio();
    a.game("jepret", { ke: 0, detik: 3, jumlah: 1 });
    lewat(3400);
    core.tutup(b);
    now += 10_000;
    a.kirim({ t: "ping", c: 1 });
    core.detak();
    b.mentah = [];
    b.sambung().game("minta");
    expect(b.status).toMatchObject({ langkah: "studio", foto: [1] });
    expect(b.pesan.find((m) => m.t === "halo")).toMatchObject({ sesi: [{ mesin: "foto", status: "playing" }] });
  });
  test("potongan foto hanya diteruskan, dan tidak pernah tersisa di server", () => {
    keStudio();
    const rahasia = "FOTORAHASIA".repeat(900);
    expect(JSON.stringify({ t: "game", tipe: "berkas", isi: { d: rahasia } }).length).toBeLessThan(MAX_PESAN);
    a.game("berkas", { d: rahasia });
    expect(b.mentah.at(-1)).toContain(rahasia);
    expect(a.mentah.join()).not.toContain("FOTORAHASIA");
    // Telusuri seluruh isi memori room, termasuk Map dan closure yang terjangkau.
    const lihat = new Set<unknown>();
    const cari = (x: unknown): boolean => {
      if (typeof x === "string") return x.includes("FOTORAHASIA");
      if (typeof x !== "object" || x === null || lihat.has(x) || x instanceof Laptop) return false;
      lihat.add(x);
      if (x instanceof Map) return [...x.entries()].some(([k, v]) => cari(k) || cari(v));
      return Object.values(x).some(cari);
    };
    expect(cari(core)).toBe(false);
  });
  test("pesan aneh ditolak, dan orang di luar mesin tidak bisa ikut campur", () => {
    a.game("jepret", { ke: 99, detik: 1, jumlah: 1 });
    a.game("pilih", { frame: "../x", latar: "a", warna: "merah" });
    a.game("ngarang", {});
    expect(a.pesan.filter((m) => m.t === "error")).toHaveLength(3);
    const n = b.mentah.length;
    a.kirim({ t: "mesin", id: null });
    a.game("siap", { v: true });
    expect(b.mentah.slice(n).join()).not.toContain('"siap":[true');
  });
  test("ditinggal lama: tempatnya kosong, dan yang tersisa tetap bisa mencetak", () => {
    keStudio();
    a.game("jepret", { ke: 0, detik: 3, jumlah: 1 });
    lewat(3400);
    a.game("selesai");
    a.game("siapCetak");
    b.kirim({ t: "keluar" });
    expect(a.status.cetakAt).not.toBeNull();
    expect(BATAS.kosongkan).toBeGreaterThan(60_000);
  });
});
class Diam implements Conn {
  masuk: string[] = [];
  constructor(private c: RoomCore, id: string) { c.buka(this); this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: id.repeat(32), profile: { name: id, look } }); }
  send(d: string) { this.masuk.push(d); }
  close() {}
  kirim(m: unknown) { this.c.pesan(this, JSON.stringify(m)); }
  g(tipe: string, isi: unknown) { this.kirim({ t: "game", tipe, isi }); }
}
