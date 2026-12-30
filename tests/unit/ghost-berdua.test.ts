import { describe, expect, it } from "vitest";
import { Pemutar, periksaRekaman, type Rekaman, tercepat } from "../../shared/balap/bayangan";
import { berdua, type Klien } from "./duniaPalsu";

/** Tingkat supir pemain menentukan siapa yang menang: 2 lebih cepat dari semua bot Santai, 0 lebih lambat dari bot Ngebut. */
function main(seed: number, opsi: number, tingkat: 0 | 1 | 2, ghost: [Rekaman | null, Rekaman | null] = [null, null], jitter = 40) {
  const x = berdua(seed, { opsi, jitter, a: { tingkat, ghost: ghost[0] }, b: { tingkat, ghost: ghost[1], fps: 40 } });
  x.d.sampai(() => x.a.hasil !== null && x.b.hasil !== null, 260);
  x.d.maju(2_500);
  return x;
}
const juara = (k: Klien) => tercepat(k.hasil!.urutan)!;
const MINI_SANTAI = 1;
const MINI_NGEBUT = 5;

describe("Ghost balapan berdua, delay 150 ms", () => {
  it("pemain menang: Ghost-nya pemain itu, sama di dua laptop, dan namanya benar", { timeout: 60_000 }, () => {
    const { a, b } = main(3, MINI_SANTAI, 2);
    const j = juara(a);
    expect(j.id).toMatch(/^p[01]$/);
    expect(a.ghost).not.toBeNull();
    expect(b.ghost).toEqual(a.ghost);
    expect(a.ghost).toMatchObject({ id: j.id, ms: j.total, peta: 1, nama: j.id === "p0" ? "a" : "b" });
    expect(periksaRekaman(a.ghost)).toEqual(a.ghost);
    expect(a.ghost!.rupa.look).not.toBeNull();
    for (const x of [a, b]) expect(x.galat).toEqual([]);
  });
  it("bot menang: rekamannya dari laptop yang menghitung bot, dan gerakannya mulus", { timeout: 60_000 }, () => {
    const { a, b } = main(5, MINI_NGEBUT, 0);
    const j = juara(a);
    expect(j.id).not.toMatch(/^p[01]$/);
    expect(b.ghost).toEqual(a.ghost);
    expect(a.ghost).toMatchObject({ id: j.id, ms: j.total, rupa: { bot: j.id, look: null } });
    const m = new Pemutar(a.ghost!);
    let v = m.pada(4_000);
    for (let t = 4_016; t < a.ghost!.ms - 500; t += 16) { const s = m.pada(t); expect(Math.hypot(s.x - v.x, s.z - v.z)).toBeLessThan(0.9); v = s; }
  });
  it("balapan berikutnya lebih lambat: Ghost tetap diganti dengan yang terbaru, dan yang tanggalnya paling baru dipakai dua-duanya", { timeout: 90_000 }, () => {
    const cepat = main(5, MINI_NGEBUT, 0).a.ghost!;
    // Hanya B yang punya Ghost lama. A menerimanya sebelum start.
    const { a, b } = main(3, MINI_SANTAI, 0, [null, { ...cepat, tgl: 10 }]);
    expect(a.ghostDipakai?.tgl).toBe(10);
    expect(b.ghostDipakai?.tgl).toBe(10);
    expect(a.ghost!.ms).toBeGreaterThan(cepat.ms);
    expect(b.ghost).toEqual(a.ghost);
    expect(a.ghost!.tgl).toBeGreaterThan(10);
  });
});

describe("emote balapan lewat server", () => {
  it("sampai ke pasangan, ada jedanya, dan tidak mengubah balapan", () => {
    const { d, a, b } = berdua(6, { opsi: MINI_SANTAI });
    d.sampai(() => (a.r?.waktu ?? -9) > 3, 40);
    const emote = (n: unknown) => a.kirim({ t: "game", tipe: "emote", isi: { n } });
    for (let i = 0; i < 5; i++) { emote(1); d.maju(100); }
    d.maju(600);
    expect(b.pesan.filter((x) => x.tipe === "emote").map((x) => x.isi)).toEqual([{ n: 1 }]);
    expect(a.pesan.filter((x) => x.tipe === "emote")).toEqual([]);
    d.maju(1_500);
    emote(5);
    d.maju(400);
    expect(b.pesan.filter((x) => x.tipe === "emote")).toHaveLength(2);
    // Di luar daftar ditolak.
    d.maju(2_000);
    emote(6);
    d.maju(400);
    expect(b.pesan.filter((x) => x.tipe === "emote")).toHaveLength(2);
    expect(a.galat).toEqual(["pesan-tidak-sah"]);
  });
});
