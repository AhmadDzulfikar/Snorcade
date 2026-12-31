import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { botBareng, PANJANG_KEADAAN } from "../../shared/balap/bareng";
import { DATA_PETA } from "../../shared/balap/lintasan";
import type { ServerMsg } from "../../shared/protocol";
import { type Orang, RuangPalsu } from "./ruangPalsu";

/**
 * Semua pesan yang diterima dua orang dalam satu permainan, direkam sebelum room dibesarkan jadi enam.
 * Bermain berdua harus tetap persis seperti ini. Perekaman ulang: REKAM=1 npm test rekaman-berdua.
 */
const FILE = new URL("./rekaman/berdua.json", import.meta.url);

/** Daftar per kursi boleh jadi lebih panjang, asal tambahannya kosong. */
const rapi = (x: unknown): unknown => {
  if (Array.isArray(x)) { const r = x.map(rapi); while (r.length && (r.at(-1) === null || r.at(-1) === false || r.at(-1) === 0 || r.at(-1) === "")) r.pop(); return r; }
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, rapi(v)]));
  return x;
};
const catat = (o: Orang) => o.masuk.filter((m: ServerMsg) => m.t !== "pong" && m.t !== "halo").map(rapi);

function balapan() {
  const r = new RuangPalsu();
  const [a, b] = [r.orang(0), r.orang(1)];
  const game = (o: Orang, tipe: string, isi: unknown) => o.kirim({ t: "game", tipe, isi });
  a.kirim({ t: "mesin", id: "balap" }).kirim({ t: "opsi", n: 2, awal: true });
  b.kirim({ t: "mesin", id: "balap" }).kirim({ t: "opsi", n: 4, awal: true });
  b.kirim({ t: "siap", v: true, bawaan: 4 });
  a.kirim({ t: "opsi", n: 2 });
  a.kirim({ t: "siap", v: true, bawaan: 1 });
  b.kirim({ t: "siap", v: true, bawaan: 4 });
  r.jalan(2_000);
  game(a, "muat", {});
  r.jalan(4_000);
  game(b, "muat", {});
  r.jalan(5_000, 250);
  const { mulaiAt, seed, opsi } = a.akhir("sesi")!.sesi;
  const jam = () => r.now - mulaiAt;
  const k = (x: number) => { const p = Array.from({ length: PANJANG_KEADAAN }, () => 0); p[0] = x; p[9] = x; return p; };
  const bot = botBareng(seed, opsi, 2);
  for (let i = 0; i < 6; i++) {
    game(a, "pos", { w: jam(), k: k(10 + i), b: bot.map((_, n) => k(i + n)) });
    game(b, "pos", { w: jam(), k: k(20 + i) });
    r.jalan(70, 70);
  }
  game(a, "item", { j: "ambil", siapa: "p0", n: 0, w: 1 });
  game(b, "item", { j: "ambil", siapa: "p1", n: 0, w: 1.1 });
  game(b, "item", { j: "ambil", siapa: "p1", n: 1, w: 1.1 });
  game(a, "item", { j: "jurus", siapa: "p0", jurus: "telolet", w: 2, ke: [["p1", 1]] });
  game(a, "item", { j: "gandeng", siapa: "p0", w: 3 });
  game(b, "emote", { n: 2 });
  const { lap, lapMin } = DATA_PETA[0]!;
  const satu = lapMin + 5_000;
  for (let n = 1; n <= lap; n++) {
    r.jalan(satu * n - jam() + 100, 500);
    game(a, "lap", { id: "p0", lap: Array.from({ length: n }, () => satu) });
    game(a, "pos", { w: jam(), k: k(50 * n), b: bot.map((_, i) => k(40 * n + i)) });
    game(b, "pos", { w: jam(), k: k(45 * n) });
  }
  r.jalan(3_000, 500);
  b.putus();
  r.jalan(2_000, 500);
  r.jalan(31_000, 500);
  a.kirim({ t: "lagi" });
  a.kirim({ t: "mesin", id: null });
  return { a: catat(a), b: catat(b) };
}
function photobooth() {
  const r = new RuangPalsu();
  const [a, b] = [r.orang(0), r.orang(1)];
  const game = (o: Orang, tipe: string, isi: unknown = {}) => o.kirim({ t: "game", tipe, isi });
  for (const o of [a, b]) o.kirim({ t: "mesin", id: "foto" });
  game(a, "sdp", { jenis: "tawar", isi: "x" });
  game(b, "ice", { c: 1 });
  game(a, "nama", { nama: "Delf" });
  for (const o of [a, b]) game(o, "siap", { v: true });
  game(a, "pilih", { frame: "lidah", latar: "mulut", warna: "#8fd3b6" });
  game(b, "pilih", { frame: "strip", latar: "kita", warna: "#ffffff" });
  for (const [x, y] of [[1, 1], [0, 2]] as const) { game(a, "tangan", { t: x }); game(b, "tangan", { t: y }); }
  r.jalan(6_000, 250);
  for (let i = 0; i < 2; i++) { game(b, "jepret", { ke: i, detik: 3, jumlah: 2 }); r.jalan(4_000, 250); }
  game(a, "rt", { x: 1 });
  game(a, "berkas", { ke: 0, isi: "abc" });
  game(b, "depan", { s: 1 });
  game(a, "selesai");
  for (const o of [a, b]) game(o, "siapCetak");
  game(b, "pajang", { v: true });
  game(a, "ulang", { ke: [1] });
  game(a, "jepret", { ke: 1, detik: 3, jumlah: 2 });
  game(b, "tunggu");
  b.kirim({ t: "mesin", id: null });
  a.kirim({ t: "mesin", id: null });
  return { a: catat(a), b: catat(b) };
}

it("bermain berdua: Balapan dan Photobooth mengirim pesan yang sama persis dengan sebelum ada rame-rame", () => {
  const acak = vi.spyOn(Math, "random").mockReturnValue(0.37);
  const kini = JSON.parse(JSON.stringify({ balapan: balapan(), photobooth: photobooth() })) as Record<string, Record<string, unknown[]>>;
  acak.mockRestore();
  if (process.env.REKAM || !existsSync(FILE)) writeFileSync(FILE, JSON.stringify(kini, null, 1));
  const dulu = JSON.parse(readFileSync(FILE, "utf8")) as typeof kini;
  for (const [mesin, x] of Object.entries(dulu)) for (const [siapa, daftar] of Object.entries(x)) {
    const baru = kini[mesin]![siapa]!;
    expect(baru.map((m) => (m as { t: string; tipe?: string }).tipe ?? (m as { t: string }).t), `${mesin} ${siapa}`).toEqual(daftar.map((m) => (m as { t: string; tipe?: string }).tipe ?? (m as { t: string }).t));
    daftar.forEach((m, i) => expect(rapi(baru[i]), `${mesin} ${siapa} pesan ke-${i}`).toMatchObject(rapi(m) as object));
  }
});
