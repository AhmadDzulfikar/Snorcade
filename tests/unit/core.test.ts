import { beforeEach, describe, expect, it } from "vitest";
import { BATAS, type Conn, RoomCore } from "../../server/core";
import { botBareng } from "../../shared/balap/bareng";
import { lookAcak } from "../../shared/look";
import { MAX_PESAN, PROTOCOL_VERSION, type ServerMsg, TUTUP } from "../../shared/protocol";

const ID = ["a", "b", "c", "d", "e", "f", "0"].map((x) => x.repeat(32)) as [string, string, string, string, string, string, string];
const look = lookAcak("cewek", () => 0.5);

let now = 0;
let core: RoomCore;
class Palsu implements Conn {
  masuk: ServerMsg[] = [];
  kode: number | null = null;
  constructor() { core.buka(this); }
  send(d: string) { this.masuk.push(JSON.parse(d)); }
  close(kode: number) { this.kode = kode; }
  kirim(m: unknown) { core.pesan(this, typeof m === "string" ? m : JSON.stringify(m)); return this; }
  hello(id: string, name = "Tes") { return this.kirim({ t: "hello", v: PROTOCOL_VERSION, id, profile: { name, look } }); }
  dapat<T extends ServerMsg["t"]>(t: T) { return this.masuk.filter((m): m is Extract<ServerMsg, { t: T }> => m.t === t); }
}
const gerak = { t: "gerak", x: 500, y: 600, arah: "kiri", jalan: true, at: 1 };

beforeEach(() => { now = 1_000_000; core = new RoomCore(() => now); });

describe("masuk room", () => {
  it("menerima enam orang dan menolak orang ketujuh", () => {
    const a = new Palsu().hello(ID[0], "Ayam");
    const b = new Palsu().hello(ID[1], "Bebek");
    for (const i of [2, 3, 4, 5] as const) new Palsu().hello(ID[i]);
    const c = new Palsu().hello(ID[6]);
    expect(a.dapat("halo")[0]?.kamu).toBe(0);
    expect(b.dapat("halo")[0]?.pemain[0]?.profile.name).toBe("Ayam");
    expect(a.dapat("pemain")[0]?.p?.profile.name).toBe("Bebek");
    expect(c.dapat("tolak")[0]?.alasan).toBe("penuh");
    expect(c.kode).toBe(TUTUP.penuh);
    expect(c.dapat("halo")).toHaveLength(0);
  });
  it("tidak pernah membocorkan ID rahasia", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    a.kirim(gerak);
    const semua = JSON.stringify([a.masuk, b.masuk]);
    for (const id of ID) expect(semua).not.toContain(id);
  });
  it("refresh kembali ke tempat dan posisi yang sama", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    a.kirim(gerak);
    core.tutup(a);
    expect(b.dapat("pemain").at(-1)?.p?.online).toBe(false);
    now += 60_000;
    b.kirim({ t: "ping", c: 1 });
    const lagi = new Palsu().hello(ID[0]);
    expect(lagi.dapat("halo")[0]).toMatchObject({ kamu: 0, pemain: [{ x: 500, y: 600, online: true }, {}, null, null, null, null] });
  });
  it("tab lama berhenti saat tab baru dibuka", () => {
    const lama = new Palsu().hello(ID[0]);
    const baru = new Palsu().hello(ID[0]);
    expect(lama.dapat("tolak")[0]?.alasan).toBe("tab-lain");
    expect(lama.kode).toBe(TUTUP.tabLain);
    core.tutup(lama); // event close yang datang belakangan tidak boleh mematikan tab baru
    const b = new Palsu().hello(ID[1]);
    expect(b.dapat("halo")[0]?.pemain[0]?.online).toBe(true);
    expect(baru.kode).toBeNull();
  });
  it("tempat kosong lagi setelah 2 menit", () => {
    const a = new Palsu().hello(ID[0]);
    for (const i of [1, 2, 3, 4, 5] as const) new Palsu().hello(ID[i]);
    core.tutup(a);
    now += BATAS.kosongkan - 1;
    expect(new Palsu().hello(ID[6]).kode).toBe(TUTUP.penuh);
    now += 1;
    expect(new Palsu().hello(ID[6]).dapat("halo")[0]?.kamu).toBe(0);
  });
  it("tombol keluar langsung mengosongkan tempat", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    a.kirim({ t: "keluar" });
    expect(b.dapat("pemain").at(-1)?.p).toBeNull();
    expect(new Palsu().hello(ID[2]).dapat("halo")).toHaveLength(1);
  });
  it("versi lama diminta refresh", () => {
    const a = new Palsu().kirim({ t: "hello", v: PROTOCOL_VERSION - 1, id: ID[0], profile: { name: "A", look } });
    expect(a.dapat("tolak")[0]?.alasan).toBe("versi");
  });
});

describe("cek kode sebelum masuk", () => {
  it("tahu room kosong, terisi, dan penuh, tanpa membuat pemain baru", () => {
    expect(core.cek(ID[2])).toBe("tidak ada");
    // Bertanya tidak membuat room: tetap kosong dan tidak ada yang dijadwalkan.
    expect(core.cek(ID[2])).toBe("tidak ada");
    expect(core.berikutnya()).toBeNull();
    new Palsu().hello(ID[0]);
    expect(core.cek(ID[2])).toBe("ada");
    for (const i of [1, 2, 3, 4, 5] as const) new Palsu().hello(ID[i]);
    expect(core.cek(ID[6])).toBe("penuh");
    // Pemilik tempatnya boleh balik lagi.
    expect(core.cek(ID[1])).toBe("ada");
  });
  it("menebak terus-terusan ditahan sebentar", () => {
    new Palsu().hello(ID[0]);
    for (let i = 0; i < BATAS.tanyaPerMenit; i++) expect(core.cek(ID[2])).toBe("ada");
    expect(core.cek(ID[2])).toBe("sering");
    now += 60_000;
    expect(core.cek(ID[2])).toBe("ada");
  });
  it("warna kart terlihat pasangan walau koinnya belum masuk", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    for (const p of [a, b]) p.kirim({ t: "mesin", id: "balap" });
    a.kirim({ t: "siap", v: false, bawaan: 5 });
    expect(b.dapat("sesi").at(-1)?.sesi).toMatchObject({ siap: Array(6).fill(false), bawaan: [5, 0, 0, 0, 0, 0], status: "waiting" });
  });
});

describe("keamanan pesan", () => {
  it("menolak pesan yang mengaku sebagai pemain lain", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    a.kirim({ ...gerak, dari: 1 });
    expect(a.dapat("error")[0]?.kode).toBe("pesan-tidak-sah");
    expect(b.dapat("gerak")).toHaveLength(0);
    a.kirim(gerak);
    expect(b.dapat("gerak")[0]?.dari).toBe(0);
  });
  it("menutup koneksi yang mengirim pesan terlalu besar", () => {
    const a = new Palsu().hello(ID[0]);
    a.kirim("x".repeat(MAX_PESAN + 1));
    expect(a.kode).toBe(TUTUP.terlaluBesar);
  });
  it("tidak melayani apa pun sebelum hello", () => {
    const a = new Palsu().kirim(gerak).kirim({ t: "ping", c: 1 });
    expect(a.masuk.every((m) => m.t === "error")).toBe(true);
  });
  it.each([
    ["bukan JSON", "{"],
    ["posisi di luar dunia", { ...gerak, x: 99999 }],
    ["nama kepanjangan", { t: "profil", profile: { name: "a".repeat(13), look } }],
    ["nama kosong", { t: "profil", profile: { name: "  ", look } }],
    ["cowok berkerudung", { t: "profil", profile: { name: "A", look: { ...lookAcak("cowok"), kepala: "kerudung" } } }],
    ["peci di cewek", { t: "profil", profile: { name: "A", look: { ...look, peci: true } } }],
    ["look versi lama", { t: "profil", profile: { name: "A", look: { penutup: "hijab", kulit: 1 } } }],
    ["look di luar batas", { t: "profil", profile: { name: "A", look: { ...look, baju: 99 } } }],
  ])("menolak %s", (_n, m) => {
    const a = new Palsu().hello(ID[0]).kirim(m);
    expect(a.dapat("error")).toHaveLength(1);
  });
  it("membatasi jumlah pesan, lalu memutus yang bandel", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    for (let i = 0; i < 300; i++) a.kirim(gerak);
    expect(b.dapat("gerak").length).toBeLessThan(BATAS.tumpukan);
    expect(a.kode).toBe(TUTUP.bandel);
  });
});

describe("batas waktu", () => {
  it("koneksi yang diam dianggap putus, dan room sepi tidak punya jadwal lagi", () => {
    const a = new Palsu().hello(ID[0]);
    const asing = new Palsu();
    expect(core.berikutnya()).toBe(now + BATAS.kenalan);
    now += BATAS.kenalan;
    core.detak();
    expect(asing.kode).toBe(TUTUP.basi);
    now += BATAS.basi;
    core.detak();
    expect(a.kode).toBe(TUTUP.basi);
    now += BATAS.kosongkan;
    core.detak();
    expect(core.berikutnya()).toBeNull();
  });
});

describe("berdua di lobby", () => {
  const berdua = () => [new Palsu().hello(ID[0]), new Palsu().hello(ID[1])] as const;
  const akhir = (p: Palsu) => p.dapat("gandengan").at(-1)?.daftar;
  it("gandeng hanya jadi kalau diajak dan disetujui, dan siapa pun bisa melepas", () => {
    const [a, b] = berdua();
    b.kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(a)).toBeUndefined();
    a.kirim({ t: "gandeng", aksi: "ajak", ke: 1 }).kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(b)).toEqual([{ dari: 0, ke: 1, jadi: false }]);
    b.kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(a)).toEqual([{ dari: 0, ke: 1, jadi: true }]);
    b.kirim({ t: "gandeng", aksi: "lepas" });
    expect(akhir(a)).toEqual([]);
  });
  it("tidak bisa mengajak dari jauh, dan ajakan habis sendiri", () => {
    const [a, b] = berdua();
    a.kirim({ ...gerak, x: 100, y: 700 }).kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    expect(akhir(b)).toBeUndefined();
    a.kirim({ ...gerak, x: 1100, y: 800 }).kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    expect(akhir(b)).toMatchObject([{ dari: 0, jadi: false }]);
    now += BATAS.ajakan;
    core.detak();
    expect(akhir(b)).toEqual([]);
  });
  it("gandengan lepas kalau salah satu putus", () => {
    const [a, b] = berdua();
    a.kirim({ t: "gandeng", aksi: "ajak", ke: 1 });
    b.kirim({ t: "gandeng", aksi: "ajak", ke: 0 });
    expect(akhir(a)).toMatchObject([{ dari: 0, jadi: true }]);
    core.tutup(a);
    expect(akhir(b)).toEqual([]);
  });
  it("satu kursi sofa cuma untuk satu orang", () => {
    const [a, b] = berdua();
    a.kirim({ t: "duduk", kursi: 0 });
    b.kirim({ t: "duduk", kursi: 0 });
    expect(b.dapat("duduk").at(-1)).toMatchObject({ slot: 1, kursi: null });
    b.kirim({ t: "duduk", kursi: 1 });
    expect(a.dapat("duduk").at(-1)).toMatchObject({ slot: 1, kursi: 1 });
  });
});

describe("alur mesin", () => {
  const akhir = (p: Palsu) => p.dapat("sesi").at(-1)?.sesi;
  const detak = (ms: number, ...p: Palsu[]) => { for (let i = 0; i < ms; i += 5000) { now += Math.min(5000, ms - i); p.forEach((x) => x.kirim({ t: "ping", c: 1 })); core.detak(); } };
  const mulai = () => {
    const a = new Palsu().hello(ID[0], "Ayam");
    const b = new Palsu().hello(ID[1], "Bebek");
    for (const p of [a, b]) p.kirim({ t: "mesin", id: "balap" });
    a.kirim({ t: "opsi", n: 3 }); // Tempurung Mini, tingkat Seru
    return [a, b] as const;
  };
  const LAP = [25_000, 25_000, 25_000];
  /** Dua koin masuk, dan dua-duanya selesai memuat. */
  const koin = (...p: Palsu[]) => { for (const x of p) x.kirim({ t: "siap", v: true, bawaan: 0 }); for (const x of p) x.kirim({ t: "game", tipe: "muat", isi: {} }); };

  it("satu koin tidak menyalakan mesin, dua koin menyalakan, dan koin bisa ditarik", () => {
    const [a, b] = mulai();
    a.kirim({ t: "siap", v: true, bawaan: 2 });
    expect(akhir(b)).toMatchObject({ status: "waiting", siap: [true, false, false, false, false, false] });
    a.kirim({ t: "siap", v: false, bawaan: 2 });
    b.kirim({ t: "siap", v: true, bawaan: 1 });
    expect(akhir(a)?.status).toBe("waiting");
    a.kirim({ t: "siap", v: true, bawaan: 2 });
    expect(akhir(a)).toMatchObject({ status: "countdown", bawaan: [2, 1, 0, 0, 0, 0] });
    expect(akhir(a)?.mulaiAt).toBe(akhir(b)?.mulaiAt);
    // Lampu start menunggu yang masih memuat, dan dua layar tetap sepakat soal waktunya.
    a.kirim({ t: "game", tipe: "muat", isi: {} });
    detak(5000, a, b);
    const diundur = akhir(a)!.mulaiAt;
    expect(diundur).toBeGreaterThan(now + 2500);
    expect(akhir(b)!.mulaiAt).toBe(diundur);
    b.kirim({ t: "game", tipe: "muat", isi: {} });
    detak(5000, a, b);
    expect(akhir(a)).toMatchObject({ status: "playing", mulaiAt: diundur });
  });
  it("yang masuk belakangan ikut pilihan peta yang sudah ada, tidak menimpanya", () => {
    const a = new Palsu().hello(ID[0]);
    const b = new Palsu().hello(ID[1]);
    a.kirim({ t: "mesin", id: "balap" });
    a.kirim({ t: "opsi", n: 4, awal: true }); // sendirian: pilihan tersimpannya dipakai
    expect(akhir(a)?.opsi).toBe(4);
    b.kirim({ t: "mesin", id: "balap" });
    a.kirim({ t: "opsi", n: 3 });
    b.kirim({ t: "opsi", n: 2, awal: true });
    expect(akhir(a)?.opsi).toBe(3);
    expect(akhir(b)?.opsi).toBe(3);
    // Setelah di dalam, dua-duanya tetap boleh mengganti.
    b.kirim({ t: "opsi", n: 1 });
    expect(akhir(a)?.opsi).toBe(1);
  });
  it("mesin yang belum jadi tidak bisa dibuka", () => {
    const a = new Palsu().hello(ID[0]).kirim({ t: "mesin", id: "gurita" });
    expect(a.dapat("sesi")).toHaveLength(0);
  });
  it("finish lebih dulu mendapat 1 poin, lap tercepat tercatat, lalu bisa main lagi", () => {
    const [a, b] = mulai();
    koin(a, b);
    detak(7000 + 75_100, a, b);
    b.kirim({ t: "game", tipe: "lap", isi: { id: "p1", lap: LAP } });
    detak(2000, a, b);
    a.kirim({ t: "game", tipe: "lap", isi: { id: "p0", lap: [24_000, 26_000, 27_000] } });
    expect(akhir(a)).toMatchObject({ status: "result", hasil: { urutan: [{ id: "p1", total: 75_000, perkiraan: false }, { id: "p0", total: 77_000 }, ...Array(4).fill({ perkiraan: true })] } });
    expect(a.dapat("skor").at(-1)?.skor).toEqual({ menang: [0, 1, 0, 0, 0, 0], main: 1, lapCepat: { nama: "Ayam", ms: 24_000 } });
    a.kirim({ t: "lagi" });
    expect(akhir(b)).toMatchObject({ status: "waiting", siap: Array(6).fill(false) });
  });
  it("menolak waktu yang tidak masuk akal dan pesan game yang rusak", () => {
    const [a, b] = mulai();
    koin(a, b);
    detak(7000 + 40_000, a, b);
    for (const lap of [[1000, 1000, 1000], LAP, [25_000, 1000]]) a.kirim({ t: "game", tipe: "lap", isi: { id: "p0", lap } });
    a.kirim({ t: "game", tipe: "lap", isi: { id: "p1", lap: [25_000] } }); // mengaku sebagai pasangan
    a.kirim({ t: "game", tipe: "pos", isi: { x: "jauh" } });
    a.kirim({ t: "game", tipe: "pos", isi: { w: 1, k: [1, 2, 3] } });
    expect(a.dapat("error")).toHaveLength(6);
    expect(akhir(a)?.status).toBe("playing");
    expect(b.dapat("game")).toHaveLength(0);
  });
  it("yang belum finish punya 30 detik, dan yang pergi tidak menggantung balapan", () => {
    const [a, b] = mulai();
    koin(a, b);
    detak(7000 + 75_100, a, b);
    a.kirim({ t: "game", tipe: "lap", isi: { id: "p0", lap: LAP } });
    detak(30_000, a, b);
    const u = (akhir(a)!.hasil as { urutan: { id: string; total: number | null }[] }).urutan;
    expect(akhir(a)!.status).toBe("result");
    expect(u[0]!.id).toBe("p0");
    expect(u.find((x) => x.id === "p1")!.total).toBeNull();
  });
  it("satu kotak bekal hanya untuk satu orang, dan cuma host yang boleh bicara soal bot", () => {
    const [a, b] = mulai();
    a.kirim({ t: "opsi", n: 2 }); // pulau, supaya ada kotaknya
    koin(a, b);
    const bot = botBareng(akhir(a)!.seed, 2, 2)[0]!.id;
    detak(7000 + 10_000, a, b);
    const game = (p: Palsu, tipe: string) => p.dapat("game").filter((m) => m.tipe === tipe);
    const ambil = (p: Palsu, siapa: string, w: number) => p.kirim({ t: "game", tipe: "item", isi: { j: "ambil", siapa, n: 3, w } });
    ambil(b, "p1", 9.9);
    ambil(a, "p0", 9.8);
    expect(game(a, "item")).toHaveLength(1);
    expect(game(a, "ambilTolak")[0]!.isi).toMatchObject({ n: 3, siapa: "p0" });
    expect(game(b, "item")).toHaveLength(0);
    // Empat detik kemudian kotaknya muncul lagi.
    detak(5000, a, b);
    ambil(a, bot, 14.5);
    expect(game(b, "item")).toHaveLength(1);
    // Pemain kedua bukan host, jadi kabarnya soal bot diabaikan tanpa dihukum.
    b.kirim({ t: "game", tipe: "item", isi: { j: "habis", siapa: bot, id: 4 } });
    expect(game(a, "item")).toHaveLength(1);
    expect(b.dapat("error")).toHaveLength(0);
    // Mengaku sebagai pasangan tetap ditolak.
    b.kirim({ t: "game", tipe: "item", isi: { j: "habis", siapa: "p0", id: 4 } });
    expect(b.dapat("error")).toHaveLength(1);
  });
  it("keluar di tengah balapan lalu masuk lagi: balapannya masih jalan", () => {
    const [a, b] = mulai();
    koin(a, b);
    detak(7000 + 20_000, a, b);
    a.kirim({ t: "mesin", id: null });
    expect(b.dapat("game").filter((m) => m.tipe === "host").at(-1)?.isi).toEqual({ slot: 1 });
    a.kirim({ t: "mesin", id: "balap" });
    expect(akhir(a)?.status).toBe("playing");
    a.kirim({ t: "game", tipe: "minta", isi: {} });
    expect(a.dapat("game").at(-1)).toMatchObject({ tipe: "keadaan", isi: { host: 1 } });
  });
  it("main sendiri tidak menunggu koin dan tidak mengubah skor", () => {
    const [a, b] = mulai();
    a.kirim({ t: "solo", v: true });
    b.kirim({ t: "siap", v: true, bawaan: 0 });
    a.kirim({ t: "siap", v: true, bawaan: 0 });
    expect(akhir(b)).toMatchObject({ status: "waiting", siap: [false, true, false, false, false, false] });
    expect(a.dapat("skor")).toHaveLength(0);
  });
});
