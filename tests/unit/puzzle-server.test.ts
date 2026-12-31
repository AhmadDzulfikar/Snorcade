import { beforeEach, describe, expect, it } from "vitest";
import { DIAM } from "../../server/games/puzzle";
import { type Meja, mejaBaru, ringkas, selesai, tumpahkan } from "../../shared/puzzle/aturan";
import { bongkar, bungkus, type InfoPuzzle, type StatusPuzzle } from "../../shared/puzzle/jaringan";
import { MejaPemain } from "../../shared/puzzle/pemain";
import { potong, pusatKeping, tetanggaSemua } from "../../shared/puzzle/potong";
import type { ServerMsg } from "../../shared/protocol";
import { type Orang, RuangPalsu } from "./ruangPalsu";

let r: RuangPalsu;
const kunciPuzzle = "puzzle-tes-1";
const bahan = (jumlah = 60, mode: "garis" | "polos" = "polos") => {
  const p = potong({ gaya: "klasik", jumlah, rasio: 1.5, benih: 4, kejutan: false });
  const d = { n: p.keping.length, w: p.w, h: p.h, mode, putar: false };
  const info: InfoPuzzle = { gambar: "starry-night", jumlah: jumlah as 60, gaya: "klasik", kejutan: false, mode, putar: false, bayangan: false, kunci: kunciPuzzle, judul: "The Starry Night", n: d.n, w: d.w, h: d.h, benih: 4, bawaan: true };
  return { p, info, meja: mejaBaru(d, tumpahkan(d, pusatKeping(p), 5)), tetangga: tetanggaSemua(p) };
};
/** Pemain dengan delay ke server dan dari server, jadi yang dia lihat selalu sedikit basi. */
class Pemain {
  readonly m: MejaPemain;
  ditolak = 0;
  constructor(readonly o: Orang, private jeda: (f: () => void) => void, tetangga: ReturnType<typeof tetanggaSemua>) {
    this.m = new MejaPemain((tipe, isi) => { const t = JSON.stringify(isi); jeda(() => o.kirim({ t: "game", tipe, isi: JSON.parse(t) as unknown })); });
    this.m.tetangga = tetangga;
    this.m.onTolak = (g) => { this.ditolak += g.length; };
    o.dengar = (m: ServerMsg) => { const s = JSON.stringify(m); this.jeda(() => this.terima(JSON.parse(s) as ServerMsg)); };
  }
  private terima(m: ServerMsg) {
    if (m.t === "sesi" && m.sesi.mesin === "puzzle") this.m.kursi = m.sesi.pemain.indexOf(this.pid);
    if (m.t === "game") this.m.terima(m.tipe, m.isi);
  }
  get pid() { return this.o.akhir("halo")!.kamu; }
}
const kirimMulai = (o: Orang, b: ReturnType<typeof bahan>, m: Meja = b.meja, lama = 0) => {
  const x = ringkas(m);
  o.kirim({ t: "game", tipe: "mulai", isi: { info: b.info, lama, petunjuk: x.petunjuk, z: x.z, nampan: x.nampan } });
  for (let i = 0; i < x.g.length; i += 200) o.kirim({ t: "game", tipe: "isi", isi: { g: x.g.slice(i, i + 200) } });
};
const status = (o: Orang) => o.dapat("game").filter((m) => m.tipe === "status").at(-1)!.isi as StatusPuzzle;
const langsung = (f: () => void) => f();
beforeEach(() => { r = new RuangPalsu(); });

describe("meja puzzle di server", () => {
  it("satu sampai enam orang, yang pertama memegang kotak, dan digantikan kalau pergi", () => {
    const o = [0, 1, 2, 3, 4, 5].map((i) => r.orang(i));
    for (const x of [o[2]!, o[0]!, o[1]!, o[3]!, o[4]!, o[5]!]) x.kirim({ t: "mesin", id: "puzzle" });
    expect(o[0]!.akhir("sesi")!.sesi.pemain.every((p) => p !== null)).toBe(true);
    const s = status(o[4]!);
    expect(o[0]!.akhir("sesi")!.sesi.pemain[s.pemegang]).toBe(2);
    const p = { ...s.pilihan, jumlah: 300 };
    o[0]!.kirim({ t: "game", tipe: "pilih", isi: p });
    expect(status(o[4]!).pilihan.jumlah).toBe(150);
    o[2]!.kirim({ t: "game", tipe: "pilih", isi: p });
    expect(status(o[4]!).pilihan.jumlah).toBe(300);
    o[1]!.kirim({ t: "game", tipe: "mau", isi: { gambar: "the-kiss" } });
    expect(status(o[3]!).mau).toContain("the-kiss");
    o[2]!.kirim({ t: "mesin", id: null });
    expect(status(o[4]!).pemegang).not.toBe(s.pemegang);
  });
  it("gerakan tangan: berdua langsung diteruskan, mulai bertiga digabung jadi satu paket 12 kali per detik", () => {
    const b = bahan(60, "garis");
    const o = [0, 1, 2, 3, 4, 5].map((i) => r.orang(i));
    const [x, y] = [o[0]!, o[1]!];
    for (const p of [x, y]) p.kirim({ t: "mesin", id: "puzzle" });
    kirimMulai(x, b);
    const dari = (p: Orang, tipe: string) => p.dapat("game").filter((m) => m.tipe === tipe);
    const goyang = (p: Orang, n: number) => p.kirim({ t: "game", tipe: "gerak", isi: { x: n, y: 1 } });
    goyang(x, 1); goyang(x, 2);
    expect(dari(y, "gerak").map((m) => m.isi)).toMatchObject([{ s: 0, x: 1 }, { s: 0, x: 2 }]);
    for (const p of o.slice(2)) p.kirim({ t: "mesin", id: "puzzle" });
    for (const p of o) p.bersih();
    // Enam tangan, masing-masing 12 kali per detik, selama dua detik.
    for (let ms = 0; ms < 2_000; ms += 1000 / 72) { r.now += 1000 / 72; goyang(o[Math.round(ms / (1000 / 72)) % 6]!, ms); r.core.siram(); }
    for (const p of o) { expect(dari(p, "gerak")).toHaveLength(0); expect(dari(p, "gerak2").length).toBeGreaterThan(20); expect(dari(p, "gerak2").length).toBeLessThan(26); }
    expect(new Set((dari(o[5]!, "gerak2").at(-3)!.isi as { s: number }[]).map((m) => m.s)).size).toBeGreaterThan(3);
    // Gerakan terakhir yang tertahan tetap berangkat, dan tidak pernah menimpa keping yang sudah ditaruh.
    for (const p of o) p.bersih();
    goyang(x, 5); goyang(x, 777);
    r.now += 100; r.core.siram();
    expect(JSON.stringify(dari(y, "gerak2").at(-1)!.isi)).toContain("777");
    expect(r.core.siramLagi()).toBeNull();
    goyang(x, 8); goyang(x, 999);
    x.kirim({ t: "game", tipe: "lepas", isi: {} }).kirim({ t: "game", tipe: "ambil", isi: { g: [3], u: 1 } });
    r.now += 100; r.core.siram();
    expect(JSON.stringify(dari(y, "gerak2").at(-1)!.isi)).not.toContain("999");
  });
  it("simpanan puzzle dari room lima orang tetap bisa dibuka, dan orang keenam ikut duduk", () => {
    const b = bahan(60, "garis");
    // Bentuk simpanan yang ditulis versi lima orang: posisi keping, tanpa daftar kursi.
    const { kunci, judul, n, w, h, benih, bawaan, ...pilihan } = b.info;
    r.core.pulihkan("puzzle", { pilihan, main: { status: { pilihan, info: { kunci, judul, n, w, h, benih, bawaan, ...pilihan }, petunjuk: 1, waktu: 61_000, tahap: "main" }, meja: { ...ringkas(b.meja), pegang: [] } } });
    const o = [0, 1, 2, 3, 4, 5].map((i) => r.orang(i).kirim({ t: "mesin", id: "puzzle" }));
    expect(status(o[5]!)).toMatchObject({ tahap: "main", petunjuk: 1, waktu: { lama: 61_000 } });
    expect(status(o[5]!).punya).toHaveLength(6);
    o[5]!.kirim({ t: "game", tipe: "ambil", isi: { g: [7], u: 1 } });
    expect(o[0]!.dapat("game").filter((m) => m.tipe === "ubah").at(-1)!.isi).toMatchObject({ j: "ambil", s: 5, g: [7] });
  });
  it("keping yang ditarik ke nampan benar-benar lepas dari tangan, dan bisa diambil orang lain lagi", () => {
    const b = bahan(60, "garis");
    const [x, y] = [0, 1].map((i) => new Pemain(r.orang(i), langsung, b.tetangga));
    x!.o.kirim({ t: "mesin", id: "puzzle" }); y!.o.kirim({ t: "mesin", id: "puzzle" });
    kirimMulai(x!.o, b);
    x!.o.kirim({ t: "game", tipe: "nampan", isi: { n: 0, isi: { nama: "langit", warna: 0 } } });
    expect(x!.m.ambil([4, 5])).toEqual([4, 5]);
    x!.m.masuk([4, 5], 0);
    for (const p of [x!, y!]) for (const i of [4, 5]) expect(p.m.meja!.kelompok.get(i)).toMatchObject({ pegang: null, nampan: 0 });
    y!.m.masuk([4], -1);
    expect(y!.m.ambil([4])).toEqual([4]);
    expect(x!.m.meja!.kelompok.get(4)).toMatchObject({ pegang: y!.m.kursi, nampan: -1 });
    expect(x!.m.ambil([4])).toEqual([]);
  });
  it("versi yang lebih jauh dari pemain lain dipakai, selama belum ada yang bergerak", () => {
    const b = bahan(60, "garis");
    const [x, y] = [0, 1].map((i) => new Pemain(r.orang(i), langsung, b.tetangga));
    x!.o.kirim({ t: "mesin", id: "puzzle" }); y!.o.kirim({ t: "mesin", id: "puzzle" });
    kirimMulai(x!.o, b, b.meja, 5_000);
    const jauh = structuredClone(b.meja);
    for (const i of [0, 1, 2]) Object.assign(jauh.kelompok.get(i)!, { x: 0, y: 0, kunci: true, z: -1 });
    const usul = (o: Orang, m: Meja, lama: number) => { const q = ringkas(m); o.kirim({ t: "game", tipe: "usul", isi: { kunci: kunciPuzzle, lama, petunjuk: 1, z: q.z, nampan: q.nampan } }); o.kirim({ t: "game", tipe: "isiUsul", isi: { g: q.g } }); };
    usul(y!.o, jauh, 90_000);
    for (const p of [x!, y!]) expect([...p.m.meja!.kelompok.values()].filter((g) => g.kunci)).toHaveLength(3);
    expect(status(x!.o).waktu.lama).toBe(90_000);
    // Yang lebih sedikit, atau yang datang setelah permainan berjalan, tidak pernah menimpa.
    usul(y!.o, b.meja, 1_000);
    expect(status(x!.o).waktu.lama).toBe(90_000);
    x!.m.ambil([9]); x!.m.taruh([9], 0);
    const lagi = structuredClone(jauh);
    for (const i of [3, 4, 5]) Object.assign(lagi.kelompok.get(i)!, { x: 0, y: 0, kunci: true, z: -1 });
    usul(y!.o, lagi, 200_000);
    expect([...x!.m.meja!.kelompok.values()].filter((g) => g.kunci)).toHaveLength(3);
  });
  it("dua orang mengambil keping yang sama: hanya satu yang mendapatkannya, dan yang lain diberi tahu", () => {
    const b = bahan();
    const [x, y] = [0, 1].map((i) => new Pemain(r.orang(i).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga)) as [Pemain, Pemain];
    for (const q of [x, y]) q.o.kirim({ t: "game", tipe: "minta", isi: {} });
    kirimMulai(x.o, b);
    expect(status(y.o).tahap).toBe("main");
    const sebelum = { ...x.m.meja!.kelompok.get(7)! };
    // Dua laptop mengira kepingnya masih bebas.
    x.m.kursi = x.o.akhir("sesi")!.sesi.pemain.indexOf(0); y.m.kursi = y.o.akhir("sesi")!.sesi.pemain.indexOf(1);
    const kirimAsli = y.o.kirim.bind(y.o);
    y.o.kirim = (m: unknown) => { antre.push(m); return y.o; };
    const antre: unknown[] = [];
    y.m.ambil([7]);
    x.m.ambil([7]);
    y.o.kirim = kirimAsli;
    for (const m of antre) y.o.kirim(m);
    expect(y.ditolak).toBe(1);
    for (const q of [x, y]) expect(q.m.meja!.kelompok.get(7)).toMatchObject({ pegang: x.m.kursi, x: sebelum.x, y: sebelum.y });
    // Yang tidak memegang tidak bisa memindahkannya.
    y.o.kirim({ t: "game", tipe: "taruh", isi: { g: [7], t: [[0, 1, 1]], gabung: [], kunci: false, pinggir: 0, u: 1 } });
    expect(x.m.meja!.kelompok.get(7)!.x).toBe(sebelum.x);
  });
  it("terputus saat memegang: kepingnya turun, dan orang lain bisa mengambilnya", () => {
    const b = bahan();
    const [x, y] = [0, 1].map((i) => new Pemain(r.orang(i).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga)) as [Pemain, Pemain];
    for (const q of [x, y]) { q.o.kirim({ t: "game", tipe: "minta", isi: {} }); q.m.kursi = q.o.akhir("sesi")!.sesi.pemain.indexOf(q.pid); }
    kirimMulai(x.o, b);
    x.m.ambil([3]);
    expect(y.m.meja!.kelompok.get(3)!.pegang).toBe(x.m.kursi);
    x.o.putus();
    expect(y.m.meja!.kelompok.get(3)!.pegang).toBeNull();
    expect(y.m.ambil([3])).toEqual([3]);
  });
  it("lima bot menyusun 300 keping bersamaan dengan delay 200 ms: tidak ada yang hilang, kembar, atau dipegang dua orang", () => {
    const b = bahan(300);
    const antre: { saat: number; f: () => void; n: number }[] = [];
    let nomor = 0;
    const jeda = (f: () => void) => { antre.push({ saat: r.now + 100, f, n: nomor++ }); };
    const q = [0, 1, 2, 3, 4].map((i) => new Pemain(r.orang(i).kirim({ t: "mesin", id: "puzzle" }), jeda, b.tetangga));
    for (const x of q) { x.m.kursi = x.o.akhir("sesi")!.sesi.pemain.indexOf(x.pid); x.o.kirim({ t: "game", tipe: "minta", isi: {} }); }
    kirimMulai(q[0]!.o, b);
    const pegang: ({ id: number; sampai: number } | null)[] = q.map(() => null);
    let acak = 99;
    const rnd = () => (acak = (acak * 16807) % 2147483647) / 2147483647;
    let detik = 0;
    while (status(q[0]!.o).tahap !== "selesai" && detik < 900) {
      r.now += 50; detik += 0.05;
      antre.sort((a, c) => a.saat - c.saat || a.n - c.n);
      while (antre.length && antre[0]!.saat <= r.now) antre.shift()!.f();
      if (Math.round(detik * 20) % 60 === 0) { for (const x of q) x.o.kirim({ t: "ping", c: 1 }); r.core.detak(); }
      q.forEach((x, i) => {
        const m = x.m.meja;
        // Di beberapa keping terakhir hanya satu yang bekerja, seperti orang sungguhan. Kalau tidak, dua kelompok terakhir selalu sedang dipegang.
        if (!m || m.kelompok.size < 2 || (m.kelompok.size < 8 && i > 0 && !pegang[i])) return;
        const p = pegang[i]!;
        if (p) {
          const g = m.kelompok.get(m.di[p.id]!)!;
          if (!x.m.pegang(p.id)) { pegang[i] = null; return; }
          if (r.now < p.sampai) return;
          const t = g.isi.flatMap((k) => b.tetangga[k]!).map((k) => m.kelompok.get(m.di[k.keping]!)!).find((k) => k !== g && k.pegang === null);
          if (t) x.m.geser(p.id, { k: 0, x: t.x + (rnd() - 0.5) * 300, y: t.y + (rnd() - 0.5) * 300 });
          x.m.taruh([p.id], 0);
          pegang[i] = null;
        } else if (rnd() < 0.5) {
          // Sering mengincar keping yang sama: selalu dari yang paling kecil.
          const bebas = [...m.kelompok.values()].filter((g) => g.pegang === null).sort((a, c) => a.isi.length - c.isi.length);
          const g = bebas[Math.floor(rnd() * Math.min(4, bebas.length))];
          if (g && x.m.ambil([g.id]).length) pegang[i] = { id: g.id, sampai: r.now + 250 + rnd() * 300 };
        }
      });
    }
    // Biarkan semua kabar sampai.
    for (let i = 0; i < 20; i++) { r.now += 50; antre.sort((a, c) => a.saat - c.saat || a.n - c.n); while (antre.length && antre[0]!.saat <= r.now) antre.shift()!.f(); }
    expect(status(q[0]!.o).tahap).toBe("selesai");
    expect(q.reduce((s, x) => s + x.ditolak, 0)).toBeGreaterThan(5); // rebutannya benar-benar terjadi
    for (const x of q) {
      const m = x.m.meja!;
      expect(selesai(m)).toBe(true);
      const isi = [...m.kelompok.values()].flatMap((g) => g.isi).sort((a, c) => a - c);
      expect(isi).toEqual(Array.from({ length: b.info.n }, (_, i) => i));
      expect([...m.kelompok.values()][0]).toMatchObject({ x: [...q[0]!.m.meja!.kelompok.values()][0]!.x, pegang: null });
    }
    const s = status(q[0]!.o).sumbangan;
    expect(s.reduce((n, x) => n + x.pasang, 0)).toBe(b.info.n - 1);
    expect(s.filter((x) => x.akhir)).toHaveLength(1);
  }, 60_000);
  it("server tertidur saat semua orang diam, lalu lanjut tanpa ada yang berubah", () => {
    const b = bahan();
    const x = new Pemain(r.orang(0).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga);
    x.o.kirim({ t: "game", tipe: "minta", isi: {} });
    x.m.kursi = 0;
    b.meja.nampan[1] = { nama: "langit", warna: 3 };
    kirimMulai(x.o, b, b.meja, 60_000);
    x.m.ambil([5]); x.m.geser(5, { k: 0, x: 777, y: -888 }); x.m.taruh([5], 0);
    r.jalan(20_000);
    x.m.ambil([9]); // sedang dipegang saat servernya mati
    r.jalan(6_000);
    const tadi = ringkas(x.m.meja!);
    const waktu = status(x.o).waktu;
    r.tidurkan();
    r.now += 30_000;
    const y = new Pemain(r.orang(1).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga);
    y.o.kirim({ t: "game", tipe: "minta", isi: {} });
    expect(ringkas(y.m.meja!)).toEqual({ ...tadi, pegang: [] });
    expect(status(y.o)).toMatchObject({ tahap: "main", info: { kunci: kunciPuzzle, judul: "The Starry Night" } });
    // Waktu selama server mati tidak ikut dihitung.
    expect(waktu.sejak).not.toBeNull();
    expect(status(y.o).waktu.lama).toBeGreaterThanOrEqual(60_000 + 20_000);
    expect(status(y.o).waktu.lama).toBeLessThan(60_000 + 30_000);
    // Yang disimpan hanya posisi dan nomor. Tidak ada nama atau ID pemain.
    expect(JSON.stringify([...r.simpanan])).not.toMatch(/Ayam|Bebek|aaaaaaaa/);
  });
  it("waktu mulai dari keping pertama, berhenti setelah 3 menit diam dan saat semua terputus, lalu dibereskan setelah semua keluar", () => {
    const b = bahan();
    const x = new Pemain(r.orang(0).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga);
    x.o.kirim({ t: "game", tipe: "minta", isi: {} });
    x.m.kursi = 0;
    kirimMulai(x.o, b);
    r.jalan(10_000);
    expect(status(x.o).waktu).toEqual({ lama: 0, sejak: null });
    x.m.ambil([1]); x.m.taruh([1], 0);
    const mulai = r.now;
    expect(status(x.o).waktu.sejak).toBe(mulai);
    r.jalan(DIAM + 5_000);
    expect(status(x.o).waktu).toEqual({ lama: 0, sejak: null });
    x.m.ambil([2]); x.m.taruh([2], 0);
    r.jalan(4_000);
    // Terputus: mejanya ditahan, dan waktunya berhenti.
    x.o.putus();
    r.jalan(9_000);
    const lagi = r.orang(0).kirim({ t: "mesin", id: "puzzle" }).kirim({ t: "game", tipe: "minta", isi: {} });
    expect(status(lagi)).toMatchObject({ tahap: "main", waktu: { lama: 4_000, sejak: null } });
    // Keluar baik-baik dan tidak ada siapa-siapa lagi: mejanya dibereskan, karena puzzlenya sudah tersimpan di rak pemain.
    lagi.kirim({ t: "mesin", id: null });
    lagi.kirim({ t: "mesin", id: "puzzle" }).kirim({ t: "game", tipe: "minta", isi: {} });
    expect(status(lagi)).toMatchObject({ tahap: "pilih", info: null, waktu: { lama: 0, sejak: null } });
  });
  it("gambar hanya lewat: sampai ke tujuannya saja, tidak tersimpan, dan yang terlalu besar diputus", () => {
    const o = [0, 1, 2].map((i) => r.orang(i));
    o[0]!.kirim({ t: "mesin", id: "puzzle" }); o[1]!.kirim({ t: "mesin", id: "puzzle" });
    const isi = new Uint8Array([9, 8, 7, 6]);
    o[0]!.kirimBiner(bungkus(1, 2, 0, 1, isi));
    expect(o[1]!.biner).toHaveLength(1);
    const x = bongkar(o[1]!.biner[0]!.buffer as ArrayBuffer)!;
    expect(x).toMatchObject({ dari: 0, jenis: 2, nomor: 0, jumlah: 1 });
    expect([...x.isi]).toEqual([9, 8, 7, 6]);
    o[2]!.kirimBiner(bungkus(1, 2, 0, 1, isi));
    expect(o[1]!.biner).toHaveLength(1);
    expect(o[2]!.dapat("error")).toHaveLength(1);
    expect(JSON.stringify([...r.simpanan])).not.toContain("9,8,7");
    o[0]!.kirimBiner(new Uint8Array(220 * 1024));
    expect(o[0]!.kode).toBe(1009);
  });
  it("petunjuk paling banyak tiga, dan yang datang belakangan mendapat meja yang sama", () => {
    const b = bahan(60, "garis");
    const x = new Pemain(r.orang(0).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga);
    x.o.kirim({ t: "game", tipe: "minta", isi: {} });
    x.m.kursi = 0;
    kirimMulai(x.o, b);
    for (let i = 0; i < 5; i++) x.o.kirim({ t: "game", tipe: "petunjuk", isi: {} });
    expect(status(x.o).petunjuk).toBe(3);
    x.m.ambil([4]); x.m.geser(4, { k: 0, x: 20, y: 20 });
    expect(x.m.taruh([4], 0)).toMatchObject({ kunci: true });
    const y = new Pemain(r.orang(1).kirim({ t: "mesin", id: "puzzle" }), langsung, b.tetangga);
    y.o.kirim({ t: "game", tipe: "minta", isi: {} });
    expect(ringkas(y.m.meja!)).toEqual(ringkas(x.m.meja!));
    expect(y.m.meja!.kelompok.get(4)).toMatchObject({ kunci: true, x: 0, y: 0 });
    x.o.kirim({ t: "game", tipe: "punya", isi: { v: 100 } });
    expect(x.o.dapat("game").some((m) => m.tipe === "kirimKe")).toBe(true);
  });
});
