import { beforeEach, describe, expect, it } from "vitest";
import { TUTUP } from "../../shared/protocol";
import { type Orang, RuangPalsu } from "./ruangPalsu";

let r: RuangPalsu;
beforeEach(() => { r = new RuangPalsu(); });
const berenam = () => [0, 1, 2, 3, 4, 5].map((i) => r.orang(i)) as [Orang, Orang, Orang, Orang, Orang, Orang];
const di = (x: number, y = 700) => ({ t: "gerak", x, y, arah: "kiri", jalan: true, at: 1 });
const sesi = (o: Orang) => o.akhir("sesi")!.sesi;

describe("enam orang satu room", () => {
  it("enam orang masuk, orang ketujuh melihat penuh", () => {
    const o = berenam();
    expect(o.map((x) => x.akhir("halo")!.kamu)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(o[5].akhir("halo")!.pemain.map((p) => p?.profile.name)).toEqual(["Ayam", "Bebek", "Cicak", "Domba", "Elang", "Flamingo"]);
    const tujuh = r.orang(6);
    expect(tujuh.akhir("tolak")?.alasan).toBe("penuh");
    expect(tujuh.kode).toBe(TUTUP.penuh);
    o[2].kirim({ t: "keluar" });
    expect(r.orang(6).akhir("halo")?.kamu).toBe(2);
  });
  it("gerak dan emote sampai ke lima orang lainnya", () => {
    const o = berenam();
    o[3].kirim(di(640)).kirim({ t: "emote", n: 1 });
    for (const x of [o[0], o[1], o[2], o[4], o[5]]) { expect(x.akhir("gerak")).toMatchObject({ dari: 3, x: 640 }); expect(x.akhir("emote")).toMatchObject({ dari: 3, n: 1 }); }
    expect(o[3].dapat("gerak")).toHaveLength(0);
  });
  it("dua pasang bisa gandengan bersamaan, dan yang kelima tidak bisa merebut", () => {
    const o = berenam();
    o.forEach((x, i) => x.kirim(di(400 + i * 60)));
    o[0].kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    expect(o[4].akhir("gandengan")!.daftar).toEqual([{ dari: 0, ke: 1, jadi: false }]);
    // Yang tidak diajak tidak bisa menjawab.
    o[2].kirim({ t: "gandeng", aksi: "mau" });
    expect(o[0].akhir("gandengan")!.daftar[0]!.jadi).toBe(false);
    o[1].kirim({ t: "gandeng", aksi: "mau" });
    o[2].kirim({ t: "gandeng", aksi: "ajak", ke: 3 });
    o[3].kirim({ t: "gandeng", aksi: "mau" });
    expect(o[4].akhir("gandengan")!.daftar).toEqual([{ dari: 0, ke: 1, jadi: true }, { dari: 2, ke: 3, jadi: true }]);
    o[4].kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    expect(o[4].akhir("gandengan")!.daftar).toHaveLength(2);
    // Satu orang putus hanya melepas gandengannya sendiri.
    o[0].putus();
    expect(o[4].akhir("gandengan")!.daftar).toEqual([{ dari: 2, ke: 3, jadi: true }]);
  });
  it("mesin berdua hanya untuk dua orang pertama, siapa pun mereka", () => {
    const o = berenam();
    o[3].kirim({ t: "mesin", id: "kata" });
    o[1].kirim({ t: "mesin", id: "kata" });
    expect(sesi(o[0]).pemain).toEqual([3, 1]);
    o[4].kirim({ t: "mesin", id: "kata" });
    expect(o[4].akhir("mesinPenuh")).toMatchObject({ id: "kata", nama: ["Bebek", "Domba"] });
    expect(o[4].dapat("mesin").some((m) => m.slot === 4)).toBe(false);
    // Kursinya kosong lagi begitu salah satu pergi.
    o[3].kirim({ t: "mesin", id: null });
    o[4].kirim({ t: "mesin", id: "kata" });
    expect(sesi(o[0]).pemain).toEqual([4, 1]);
  });
  it("orang ketiga dan keempat main balapan: poin masuk ke orang yang benar, dan yang lain tidak menerima pesan gamenya", () => {
    const o = berenam();
    for (const x of [o[2], o[4]]) x.kirim({ t: "mesin", id: "kata" });
    expect(sesi(o[0]).pemain).toEqual([2, 4]);
    for (const x of [o[2], o[4]]) x.kirim({ t: "siap", v: true, bawaan: 0 });
    for (const x of [o[2], o[4]]) x.kirim({ t: "game", tipe: "muat", isi: { versi: "x" } });
    r.jalan(9_000);
    expect(sesi(o[0]).status).toBe("playing");
    expect(o[2].dapat("game").length).toBeGreaterThan(0);
    for (const x of [o[0], o[1], o[3]]) expect(x.dapat("game")).toHaveLength(0);
    // Orang ketiga tidak bisa menyelinap lewat pesan game.
    const tadi = o[4].dapat("game").length;
    o[0].kirim({ t: "game", tipe: "emote", isi: { n: 1 } });
    expect(o[4].dapat("game")).toHaveLength(tadi);
    o[2].kirim({ t: "mesin", id: null });
    expect(o[0].akhir("skor")!.skor.menang).toEqual([0, 0, 0, 0, 1, 0]);
  });
  it("kursi yang sedang dipakai main tetap milik orangnya walau dia sempat keluar, dan orang baru menunggu di kursi lain", () => {
    const o = berenam();
    for (const x of [o[1], o[2], o[3]]) x.kirim({ t: "mesin", id: "balap" });
    for (const x of [o[1], o[2], o[3]]) x.kirim({ t: "siap", v: true, bawaan: 0 });
    for (const x of [o[1], o[2], o[3]]) x.kirim({ t: "game", tipe: "muat", isi: {} });
    r.jalan(12_000);
    expect(sesi(o[0])).toMatchObject({ status: "playing", pemain: [null, 1, 2, 3, null, null], ikut: [false, true, true, true, false, false] });
    o[1].kirim({ t: "keluar" });
    // Orang baru mendapat nomor pemain yang sama, tapi bukan kursi balapnya.
    const baru = r.orang(6).kirim({ t: "mesin", id: "balap" });
    expect(baru.akhir("halo")!.kamu).toBe(1);
    expect(sesi(baru).pemain).toEqual([1, null, 2, 3, null, null]);
    expect(baru.dapat("game").at(-1)).toMatchObject({ tipe: "tonton", isi: { lap: 1, dari: 3 } });
    // Yang keluar sebentar tetap balik ke kart-nya sendiri.
    o[2].kirim({ t: "mesin", id: null }).kirim({ t: "mesin", id: "balap" });
    expect(sesi(o[2])).toMatchObject({ status: "playing", pemain: [1, null, 2, 3, null, null] });
  });
  it("garasi bertiga ke atas: hanya orang pertama yang memilih peta, yang lain mengusulkan, dan penentunya digantikan kalau pergi", () => {
    const o = berenam();
    const [a, b, c] = [o[2], o[0], o[4]];
    for (const x of [a, b, c]) x.kirim({ t: "mesin", id: "balap" });
    expect(sesi(o[5]).pemilik).toBe(2);
    b.kirim({ t: "siap", v: true, bawaan: 0 });
    a.kirim({ t: "opsi", n: 3 });
    expect(sesi(o[5])).toMatchObject({ opsi: 3, siap: Array(6).fill(false) });
    b.kirim({ t: "opsi", n: 4 }).kirim({ t: "usul", n: 0 });
    expect(sesi(o[5])).toMatchObject({ opsi: 3, usul: [0, null, null, null, null, null] });
    a.kirim({ t: "mesin", id: null });
    expect(sesi(o[5]).pemilik).toBe(0);
    // Tinggal berdua: siapa pun boleh memilih lagi, seperti biasa.
    c.kirim({ t: "opsi", n: 4 });
    expect(sesi(o[5]).opsi).toBe(4);
  });
  it("yang mundur saat hitung mundur digantikan bot, dan kalau tinggal satu orang mesinnya kembali menunggu", () => {
    const o = berenam();
    const tiga = [o[0], o[1], o[3]];
    for (const x of tiga) x.kirim({ t: "mesin", id: "balap" });
    for (const x of tiga) x.kirim({ t: "siap", v: true, bawaan: 0 });
    expect(sesi(o[5])).toMatchObject({ status: "countdown", ikut: [true, true, false, true, false, false] });
    o[1].kirim({ t: "mesin", id: null });
    expect(sesi(o[5])).toMatchObject({ status: "countdown", ikut: [true, false, false, true, false, false], pemain: [0, null, null, 3, null, null] });
    o[3].kirim({ t: "mesin", id: null });
    expect(sesi(o[5])).toMatchObject({ status: "waiting", siap: Array(6).fill(false) });
  });
  it("poin ikut orangnya saat dia balik, dan tidak diwarisi orang baru", () => {
    const o = berenam();
    for (const x of [o[0], o[1]]) x.kirim({ t: "mesin", id: "kata" }).kirim({ t: "siap", v: true, bawaan: 0 });
    for (const x of [o[0], o[1]]) x.kirim({ t: "game", tipe: "muat", isi: { versi: "x" } });
    r.jalan(9_000);
    o[0].kirim({ t: "mesin", id: null });
    expect(o[2].akhir("skor")!.skor.menang[1]).toBe(1);
    o[1].kirim({ t: "keluar" });
    const baru = r.orang(6);
    expect(baru.akhir("halo")!.kamu).toBe(1);
    expect(baru.akhir("halo")!.skor.menang[1]).toBe(0);
    baru.kirim({ t: "keluar" });
    expect(r.orang(1).akhir("halo")!.skor.menang[1]).toBe(1);
  });
  it("yang datang belakangan tahu mesin mana yang sedang dipakai", () => {
    const [a, b] = [r.orang(0), r.orang(1)];
    for (const x of [a, b]) x.kirim({ t: "mesin", id: "foto" });
    const c = r.orang(2);
    expect(c.akhir("halo")!.sesi).toMatchObject([{ mesin: "foto", pemain: [0, 1, null, null] }]);
    // Orang kelima ditolak, dan dipanggil begitu ada kursi kosong.
    const [d, e] = [r.orang(3), r.orang(4)];
    for (const x of [c, d, e]) x.kirim({ t: "mesin", id: "foto" });
    expect(e.akhir("mesinPenuh")?.nama).toEqual(["Ayam", "Bebek", "Cicak", "Domba"]);
    b.kirim({ t: "mesin", id: null });
    expect(e.akhir("giliran")?.id).toBe("foto");
    for (const x of [a, c, d]) expect(x.dapat("giliran")).toHaveLength(0);
  });
});
