import { beforeEach, describe, expect, it } from "vitest";
import { type StatusFoto, WAKTU_FOTO } from "../../shared/foto";
import { bukaUndian, lolosHompimpa, SERI_MAKS, tinggalkanUndian, undianBaru } from "../../shared/undian";
import { type Orang, RuangPalsu } from "./ruangPalsu";

describe("hompimpa", () => {
  it("kelompok yang paling sedikit lolos, dan sama banyak atau sama semua diulang", () => {
    expect(lolosHompimpa([[0, 1], [1, 0], [2, 1]])).toEqual([1]);
    expect(lolosHompimpa([[0, 1], [1, 1], [2, 1], [3, 0]])).toEqual([3]);
    expect(lolosHompimpa([[0, 1], [1, 1], [2, 0], [3, 0]])).toBeNull();
    expect(lolosHompimpa([[0, 1], [1, 1], [2, 1]])).toBeNull();
    expect(lolosHompimpa([[0, 0], [1, 0], [2, 1], [3, 1], [4, 0]])).toEqual([2, 3]);
  });
  it("10.000 simulasi untuk tiga dan empat orang: selalu ada satu pemenang, peluangnya merata, dan tidak ada yang macet", () => {
    let benih = 12345;
    const acak = () => { benih = (benih * 1103515245 + 12345) % 2147483648; return benih / 2147483648; };
    for (const n of [3, 4]) {
      const menang = Array.from({ length: n }, () => 0);
      let [putaran, dipilihkan] = [0, 0];
      for (let i = 0; i < 10_000; i++) {
        let u = undianBaru(Array.from({ length: n }, (_, k) => k));
        for (let r = 1; ; r++) {
          expect(r).toBeLessThanOrEqual(SERI_MAKS * 2);
          const h = bukaUndian(u, new Map(u.pemain.map((k) => [k, Math.floor(acak() * (u.cara === "suit" ? 3 : 2))])), acak);
          if (h.lanjut) { u = h.lanjut; continue; }
          menang[h.bukaan.menang!]!++;
          putaran += r;
          if (h.bukaan.acak) dipilihkan++;
          break;
        }
      }
      expect(menang.reduce((a, b) => a + b, 0)).toBe(10_000);
      for (const m of menang) expect(Math.abs(m / 10_000 - 1 / n)).toBeLessThan(0.02);
      expect(putaran / 10_000).toBeLessThan(2.1);
      expect(dipilihkan / 10_000).toBeLessThan(0.05);
    }
  });
  it("yang diam dipilihkan, dan yang mundur tidak membuat yang lain menunggu", () => {
    const h = bukaUndian(undianBaru([0, 2, 3]), new Map([[0, 1]]), () => 0);
    expect(h.bukaan.tangan).toEqual([[0, 1], [2, 0], [3, 0]]);
    expect(h.bukaan.menang).toBe(0);
    expect(tinggalkanUndian(undianBaru([0, 2, 3]), 2)).toMatchObject({ pemain: [0, 3], cara: "suit" });
    expect(tinggalkanUndian(undianBaru([0, 2]), 2)).toBeNull();
  });
});

describe("photobooth tiga sampai empat laptop di server", () => {
  let r: RuangPalsu;
  let o: Orang[];
  const game = (x: Orang, tipe: string, isi: unknown = {}) => x.kirim({ t: "game", tipe, isi });
  const status = (x: Orang) => x.dapat("game").filter((m) => m.tipe === "status").at(-1)!.isi as StatusFoto;
  const P = (frame: string, latar = "mulut", warna = "#8fd3b6") => ({ frame, latar, warna });
  const jalan = (ms: number) => r.jalan(ms, 250);
  const siapkan = (n: number) => { r = new RuangPalsu(); o = Array.from({ length: n }, (_, i) => r.orang(i)); for (const x of o) x.kirim({ t: "mesin", id: "foto" }); };
  const semuaSiap = () => { for (const x of o) game(x, "siap", { v: true }); };
  beforeEach(() => siapkan(4));

  it("orang kelima ditolak, dan tiga orang siap tidak menunggu yang keempat selamanya", () => {
    const lima = r.orang(4).kirim({ t: "mesin", id: "foto" });
    expect(lima.akhir("mesinPenuh")).toMatchObject({ id: "foto", nama: ["Ayam", "Bebek", "Cicak", "Domba"] });
    for (const x of o.slice(0, 3)) game(x, "siap", { v: true });
    expect(status(o[3]!)).toMatchObject({ langkah: "kamera", tenggat: r.now + WAKTU_FOTO.kamera });
    jalan(WAKTU_FOTO.kamera + 500);
    expect(status(o[3]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2], ramai: true });
    // Yang tertinggal tidak bisa ikut campur, dan ikut di sesi berikutnya.
    game(o[3]!, "pilih", P("tiket"));
    game(o[3]!, "jepret", { ke: 0, detik: 3, jumlah: 1 });
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", siap: [false, false, false, false] });
    jalan(WAKTU_FOTO.pilih + 500);
    expect(status(o[0]!)).toMatchObject({ langkah: "studio", pilihan: { frame: "lidah" } });
    game(o[1]!, "baru");
    expect(status(o[3]!)).toMatchObject({ langkah: "kamera", siap: [true, true, true, false] });
    game(o[3]!, "siap", { v: true });
    expect(status(o[3]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2, 3] });
  });
  it("laptop yang masih mengunduh ditunggu sampai 3 menit, tapi orang yang diam tetap ditinggal setelah 90 detik", () => {
    for (const x of o.slice(0, 3)) game(x, "siap", { v: true });
    // Tiap 5 detik dia mengabarkan masih memuat, lalu kameranya siap di detik ke-140.
    for (let t = 0; t < 140; t += 5) { game(o[3]!, "memuat"); jalan(5_000); expect(status(o[0]!).langkah).toBe("kamera"); }
    game(o[3]!, "siap", { v: true });
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2, 3] });
    // Tidak pernah selesai: yang lain tidak menunggu lebih dari 3 menit.
    siapkan(4);
    for (const x of o.slice(0, 3)) game(x, "siap", { v: true });
    let t = 0;
    for (; t < 300 && status(o[0]!).langkah === "kamera"; t += 5) { game(o[3]!, "memuat"); jalan(5_000); }
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2] });
    expect(Math.abs(t * 1000 - WAKTU_FOTO.kameraMaks)).toBeLessThanOrEqual(5_000);
    // Berhenti mengabarkan, misalnya halamannya ditinggal: dianggap diam.
    siapkan(4);
    for (const x of o.slice(0, 3)) game(x, "siap", { v: true });
    game(o[3]!, "memuat");
    jalan(WAKTU_FOTO.kamera + 500);
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2] });
  });
  it("yang sambungannya putus sebentar saat menyiapkan kamera tetap ditunggu", () => {
    const id = 3;
    for (const x of o.slice(0, 2)) game(x, "siap", { v: true });
    // Halamannya beku karena AI-nya memanas, jadi server mengira dia putus.
    o[3]!.putus();
    game(o[2]!, "siap", { v: true });
    expect(status(o[0]!)).toMatchObject({ langkah: "kamera", siap: [true, true, true, false] });
    jalan(6_000);
    o[3] = r.orang(id);
    game(o[3]!, "siap", { v: true });
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2, 3] });
    // Kalau dia tidak pernah balik, yang lain tetap tidak menunggu lebih dari 90 detik.
    siapkan(4);
    o[3]!.putus();
    for (const x of o.slice(0, 3)) game(x, "siap", { v: true });
    jalan(WAKTU_FOTO.kamera + 500);
    expect(status(o[0]!)).toMatchObject({ langkah: "pilih", peserta: [0, 1, 2] });
  });
  it("hompimpa: pilihannya tidak pernah terlihat di pesan jaringan sebelum dibuka", () => {
    semuaSiap();
    (["tiket", "strip", "roll", "lidah"] as const).forEach((f, i) => game(o[i]!, "pilih", P(f, ["mulut", "teras", "kebun", "festival"][i])));
    expect(status(o[0]!)).toMatchObject({ langkah: "undian", undian: { untuk: "frame", cara: "hompimpa", pemain: [0, 1, 2, 3], sudah: [], lalu: null } });
    // Dua dunia yang sama persis, kecuali tangan yang dipilih orang pertama. Yang diterima orang lain harus sama.
    const terlihat = (t: number) => {
      siapkan(4); semuaSiap();
      (["tiket", "strip", "roll", "lidah"] as const).forEach((f, i) => game(o[i]!, "pilih", P(f)));
      for (const x of o) x.bersih();
      game(o[0]!, "tangan", { t }); game(o[1]!, "tangan", { t: 0 }); game(o[2]!, "tangan", { t: 0 });
      return o.slice(1).map((x) => JSON.stringify(x.masuk).replace(/"sesi":\d+/g, ""));
    };
    expect(terlihat(0)).toEqual(terlihat(1));
    game(o[3]!, "tangan", { t: 0 });
    expect(status(o[2]!).undian!.lalu).toMatchObject({ lolos: [0], menang: 0, tangan: [[0, 1], [1, 0], [2, 0], [3, 0]] });
  });
  it("pemenang hompimpa mendapat frame, sisanya mengundi latar, dan yang diam dipilihkan setelah 5 detik", () => {
    semuaSiap();
    (["tiket", "strip", "roll", "lidah"] as const).forEach((f, i) => game(o[i]!, "pilih", P(f, ["mulut", "teras", "kebun", "festival"][i])));
    [1, 0, 0, 0].forEach((t, i) => game(o[i]!, "tangan", { t }));
    jalan(WAKTU_FOTO.menang + 500);
    expect(status(o[1]!).undian).toMatchObject({ untuk: "latar", cara: "hompimpa", pemain: [1, 2, 3] });
    [0, 1, 0].forEach((t, i) => game(o[i + 1]!, "tangan", { t }));
    jalan(WAKTU_FOTO.menang + 500);
    expect(status(o[3]!)).toMatchObject({ langkah: "studio", pilihan: { frame: "tiket", latar: "kebun" }, milik: { frame: 0, latar: 2 } });
    // Tidak ada yang memilih sama sekali: tetap selesai sendiri.
    game(o[0]!, "baru");
    (["tiket", "strip", "roll", "lidah"] as const).forEach((f, i) => game(o[i]!, "pilih", P(f, ["mulut", "teras", "kebun", "festival"][i])));
    expect(status(o[0]!).langkah).toBe("undian");
    jalan(120_000);
    expect(status(o[0]!).langkah).toBe("studio");
  });
  it("tiga orang: pemenangnya langsung dari hompimpa, dan dua sisanya suit untuk latar", () => {
    siapkan(3); semuaSiap();
    (["tiket", "strip", "roll"] as const).forEach((f, i) => game(o[i]!, "pilih", P(f, ["mulut", "teras", "kebun"][i])));
    [0, 0, 1].forEach((t, i) => game(o[i]!, "tangan", { t }));
    jalan(WAKTU_FOTO.menang + 500);
    expect(status(o[0]!).undian).toMatchObject({ untuk: "latar", cara: "suit", pemain: [0, 1] });
    // Batu lawan gunting.
    game(o[0]!, "tangan", { t: 0 }); game(o[1]!, "tangan", { t: 1 });
    jalan(WAKTU_FOTO.menang + 500);
    expect(status(o[0]!)).toMatchObject({ langkah: "studio", pilihan: { frame: "roll", latar: "mulut" } });
  });
  it("satu orang bilang terserah: tinggal berdua, langsung suit, dan yang kalah mendapat latarnya", () => {
    siapkan(3); semuaSiap();
    game(o[2]!, "terserah");
    game(o[0]!, "pilih", P("tiket", "mulut")); game(o[1]!, "pilih", P("strip", "teras"));
    expect(status(o[0]!).undian).toMatchObject({ cara: "suit", pemain: [0, 1] });
    game(o[0]!, "tangan", { t: 0 }); game(o[1]!, "tangan", { t: 2 });
    jalan(WAKTU_FOTO.menang + 500);
    expect(status(o[2]!)).toMatchObject({ langkah: "studio", pilihan: { frame: "strip", latar: "mulut" }, milik: { frame: 1, latar: 0 } });
  });
  it("semua memilih frame yang sama: langsung lanjut dengan latar terbanyak", () => {
    semuaSiap();
    ["mulut", "teras", "teras", "kebun"].forEach((l, i) => game(o[i]!, "pilih", P("tiket", l)));
    expect(status(o[0]!)).toMatchObject({ langkah: "studio", pilihan: { frame: "tiket", latar: "teras" } });
  });
  it("keluar di tengah sesi: foto lama tetap memuat dia, foto berikutnya tidak, dan kursinya tidak bisa diduduki orang lain", () => {
    semuaSiap();
    for (const x of o) game(x, "pilih", P("tiket"));
    game(o[2]!, "jepret", { ke: 0, detik: 3, jumlah: 2 });
    jalan(4_000);
    expect(status(o[0]!)).toMatchObject({ foto: [1, 0], isi: [[0, 1, 2, 3], []] });
    o[3]!.kirim({ t: "mesin", id: null });
    expect(status(o[0]!).peserta).toEqual([0, 1, 2]);
    const lima = r.orang(4).kirim({ t: "mesin", id: "foto" });
    expect(lima.akhir("mesinPenuh")?.id).toBe("foto");
    game(o[0]!, "jepret", { ke: 1, detik: 3, jumlah: 2 });
    jalan(4_000);
    expect(status(o[0]!).isi).toEqual([[0, 1, 2, 3], [0, 1, 2]]);
    game(o[0]!, "selesai");
    for (const x of o.slice(0, 2)) game(x, "siapCetak");
    expect(status(o[0]!).cetakAt).toBeNull();
    // Laptop ketiga macet: cetakannya tetap keluar setelah batas waktunya.
    jalan(WAKTU_FOTO.cetak + 500);
    expect(status(o[0]!).cetakAt).not.toBeNull();
    // Gantian: kursinya langsung untuk yang menunggu, tapi dia tidak menerima foto siapa pun.
    game(o[0]!, "gantian");
    expect(lima.akhir("giliran")?.id).toBe("foto");
    lima.kirim({ t: "mesin", id: "foto" });
    expect(lima.akhir("sesi")!.sesi.pemain[0]).toBe(4);
    expect(status(lima).peserta).not.toContain(0);
    expect(status(lima).nama[0]).toBe("Ayam");
  });
  it("pesan ke satu laptop hanya sampai ke laptop itu, dan gambar cadangan diteruskan tanpa dibuka", () => {
    for (const x of o) x.bersih();
    game(o[0]!, "sdp", { tuju: 2, d: { type: "offer" } });
    expect(o.map((x) => x.dapat("game").length)).toEqual([0, 0, 1, 0]);
    o[1]!.kirimBiner(Uint8Array.from([0b1001, 1, 0, 0, 0, 0, 0, 0, 9, 8, 7]));
    expect(o.map((x) => x.biner.length)).toEqual([1, 0, 0, 1]);
    expect([...o[0]!.biner[0]!]).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 9, 8, 7]);
  });
});
