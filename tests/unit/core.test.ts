import { beforeEach, describe, expect, it } from "vitest";
import { BATAS, type Conn, RoomCore } from "../../server/core";
import { lookAcak } from "../../shared/look";
import { MAX_PESAN, PROTOCOL_VERSION, type ServerMsg, TUTUP } from "../../shared/protocol";

const ID = ["a", "b", "c"].map((x) => x.repeat(32)) as [string, string, string];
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
  it("menerima dua orang dan menolak orang ketiga", () => {
    const a = new Palsu().hello(ID[0], "Ayam");
    const b = new Palsu().hello(ID[1], "Bebek");
    const c = new Palsu().hello(ID[2]);
    expect(a.dapat("halo")[0]?.kamu).toBe(0);
    expect(b.dapat("halo")[0]?.pemain[0]?.profile.name).toBe("Ayam");
    expect(a.dapat("pemain").at(-1)?.p?.profile.name).toBe("Bebek");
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
    expect(lagi.dapat("halo")[0]).toMatchObject({ kamu: 0, pemain: [{ x: 500, y: 600, online: true }, {}] });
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
    new Palsu().hello(ID[1]);
    core.tutup(a);
    now += BATAS.kosongkan - 1;
    expect(new Palsu().hello(ID[2]).kode).toBe(TUTUP.penuh);
    now += 1;
    expect(new Palsu().hello(ID[2]).dapat("halo")[0]?.kamu).toBe(0);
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
  const akhir = (p: Palsu) => p.dapat("gandengan").at(-1);
  it("gandeng hanya jadi kalau diajak dan disetujui, dan siapa pun bisa melepas", () => {
    const [a, b] = berdua();
    b.kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(a)).toBeUndefined();
    a.kirim({ t: "gandeng", aksi: "ajak" }).kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(b)).toMatchObject({ ajakan: 0, penuntun: null });
    b.kirim({ t: "gandeng", aksi: "mau" });
    expect(akhir(a)).toMatchObject({ ajakan: null, penuntun: 0 });
    b.kirim({ t: "gandeng", aksi: "lepas" });
    expect(akhir(a)).toMatchObject({ ajakan: null, penuntun: null });
  });
  it("tidak bisa mengajak dari jauh, dan ajakan habis sendiri", () => {
    const [a, b] = berdua();
    a.kirim({ ...gerak, x: 100, y: 1000 }).kirim({ t: "gandeng", aksi: "ajak" });
    expect(akhir(b)).toBeUndefined();
    a.kirim({ ...gerak, x: 900, y: 1040 }).kirim({ t: "gandeng", aksi: "ajak" });
    expect(akhir(b)).toMatchObject({ ajakan: 0 });
    now += BATAS.ajakan;
    core.detak();
    expect(akhir(b)).toMatchObject({ ajakan: null, penuntun: null });
  });
  it("gandengan lepas kalau salah satu putus", () => {
    const [a, b] = berdua();
    a.kirim({ t: "gandeng", aksi: "ajak" });
    b.kirim({ t: "gandeng", aksi: "ajak" });
    expect(akhir(a)?.penuntun).toBe(0);
    core.tutup(a);
    expect(akhir(b)?.penuntun).toBeNull();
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
