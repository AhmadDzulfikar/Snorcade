import { beforeEach, describe, expect, it } from "vitest";
import { look, type Orang, RuangPalsu } from "./ruangPalsu";

/** Perilaku room saat isinya dua orang. Ditulis sebelum room diperbesar jadi lima, dan harus tetap sama sesudahnya. */
let r: RuangPalsu;
let a: Orang;
let b: Orang;
beforeEach(() => { r = new RuangPalsu(); a = r.orang(0); b = r.orang(1); });
const gerak = (x: number, y = 700) => ({ t: "gerak", x, y, arah: "kiri", jalan: true, at: 1 });

describe("room berisi dua orang", () => {
  it("gerak dan emote hanya sampai ke yang lain, tidak balik ke pengirim", () => {
    a.kirim(gerak(500)).kirim({ t: "emote", n: 2 });
    expect(b.akhir("gerak")).toMatchObject({ dari: 0, x: 500, y: 700, arah: "kiri" });
    expect(b.akhir("emote")).toMatchObject({ dari: 0, n: 2 });
    expect(a.dapat("gerak")).toHaveLength(0);
    expect(a.dapat("emote")).toHaveLength(0);
  });
  it("ganti baju terlihat oleh yang lain", () => {
    a.kirim({ t: "profil", profile: { name: "Baru", look } });
    expect(b.akhir("pemain")).toMatchObject({ slot: 0, p: { profile: { name: "Baru" } } });
  });
  it("mesin dan main sendiri dikabarkan, dan kursi di mesin sama dengan urutan masuk room", () => {
    b.kirim({ t: "mesin", id: "balap" });
    expect(a.akhir("mesin")).toMatchObject({ slot: 1, id: "balap", solo: false });
    expect(a.akhir("sesi")!.sesi).toMatchObject({ mesin: "balap", hadir: [false, true, false, false, false, false] });
    a.kirim({ t: "mesin", id: "balap" });
    expect(b.akhir("sesi")!.sesi.hadir.slice(0, 2)).toEqual([true, true]);
    b.kirim({ t: "solo", v: true });
    expect(a.akhir("mesin")).toMatchObject({ slot: 1, id: "balap", solo: true });
  });
  it("photobooth: pesan pasangan diteruskan dengan nomor pengirimnya", () => {
    a.kirim({ t: "mesin", id: "foto" });
    b.kirim({ t: "mesin", id: "foto" });
    b.kirim({ t: "game", tipe: "sdp", isi: { mulai: true } });
    expect(a.akhir("game")).toMatchObject({ dari: 1, tipe: "sdp", isi: { mulai: true } });
  });
  it("menang Adu Kata menambah poin orang yang benar", () => {
    a.kirim({ t: "mesin", id: "kata" });
    b.kirim({ t: "mesin", id: "kata" });
    for (const p of [a, b]) p.kirim({ t: "siap", v: true, bawaan: 0 });
    for (const p of [a, b]) p.kirim({ t: "game", tipe: "muat", isi: { versi: "x" } });
    r.jalan(9_000);
    expect(a.akhir("sesi")!.sesi.status).toBe("playing");
    a.kirim({ t: "mesin", id: null });
    expect(b.akhir("skor")!.skor).toMatchObject({ main: 1 });
    expect([...b.akhir("skor")!.skor.menang].slice(0, 2)).toEqual([0, 1]);
  });
  it("duduk membatalkan gandengan, dan terputus mengosongkan sofa", () => {
    a.kirim({ t: "duduk", kursi: 1 });
    expect(b.akhir("duduk")).toMatchObject({ slot: 0, kursi: 1 });
    a.putus();
    b.kirim({ t: "duduk", kursi: 1 });
    expect(b.akhir("duduk")).toMatchObject({ slot: 1, kursi: 1 });
  });
  it("skor baru lagi setelah dua-duanya pergi", () => {
    a.kirim({ t: "keluar" });
    b.kirim({ t: "keluar" });
    expect(r.orang(2).akhir("halo")!.skor).toMatchObject({ main: 0, lapCepat: null });
  });
});
