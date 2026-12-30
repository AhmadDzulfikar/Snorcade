import { describe, expect, it } from "vitest";
import { Balapan, type BahanPeserta } from "../../shared/balap/balapan";
import { dariTeks, JEDA_TITIK, keTeks, MAKS_REKAMAN, pecahRekaman, Pemutar, Penyatu, Perekam, PerekamLap, periksaRekaman, type Rekaman, type RupaBayangan, selisihTeks, tercepat } from "../../shared/balap/bayangan";
import { MINI, PULAU, VERSI_TREK } from "../../shared/balap/lintasan";
import { acakDari, LAWAN, Supir, type Tingkat } from "../../shared/balap/supir";
import { lookAcak } from "../../shared/look";

const RUPA: RupaBayangan = { bot: "oyen", look: null, warna: 0, bentuk: 0 };
const bots = (tingkat: Tingkat, seed: number): BahanPeserta[] => LAWAN.map((s, i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat, rnd: acakDari(seed * 97 + i) }));
function balapan(data = MINI, seed = 1, rekam = true) {
  const r = new Balapan(data, bots(1, seed), 0.5, seed);
  const p = rekam ? new Perekam(r) : null;
  const jejak: [number, number, number, number][] = [];
  while (r.peserta.some((x) => x.total === null) && r.waktu < 260) { r.langkah(new Map()); p?.langkah(); const k = r.peserta[0]!; if (r.waktu >= 0 && k.total === null) jejak.push([r.waktu * 1000, k.kart.x, k.kart.y, k.kart.z]); }
  return { r, p: p!, jejak };
}
const { r, p, jejak } = balapan();
const juara = tercepat(r.peserta)!;
const rek = p.ambil(juara.id, { peta: 1, rupa: { ...RUPA, bot: juara.id }, tgl: 5 })!;

describe("rekaman", () => {
  it("teks bolak-balik persis, untuk panjang berapa pun", () => {
    const acak = acakDari(3);
    for (const n of [1, 2, 3, 10, 29, 300]) { const b = Uint8Array.from({ length: n }, () => Math.floor(acak() * 256)); expect([...dariTeks(keTeks(b))!]).toEqual([...b]); }
    expect(dariTeks("abc")).toBeNull();
    expect(dariTeks("ab!=")).toBeNull();
  });
  it("yang tercepat dari balapan itu, bot ikut dihitung, dan waktu perkiraan tidak pernah dipakai", () => {
    expect(juara.total).toBe(Math.min(...r.peserta.map((x) => x.total!)));
    expect(tercepat([{ id: "a", total: 90, perkiraan: true }, { id: "b", total: 100, perkiraan: false }, { id: "c", total: null, perkiraan: false }])!.id).toBe("b");
    expect(tercepat([{ id: "a", total: 90, perkiraan: true }, { id: "c", total: null, perkiraan: false }])).toBeNull();
  });
  it("gerakannya mengikuti aslinya, dan finish-nya tepat di 30 fps maupun 120 fps", () => {
    const x = r.peserta[0]!;
    const main = new Pemutar(p.ambil(x.id, { peta: 1, rupa: { ...RUPA, bot: x.id }, tgl: 5 })!);
    let jauh = 0;
    for (const [ms, a, b, c] of jejak) { const s = main.pada(ms); jauh = Math.max(jauh, Math.hypot(s.x - a, s.y - b, s.z - c)); }
    expect(jauh).toBeLessThan(0.6);
    for (const fps of [30, 120]) {
      let ms = 0;
      while (!main.pada(ms).selesai) ms += 1000 / fps;
      expect(ms - x.total!).toBeLessThan(100);
      expect(ms - x.total!).toBeGreaterThanOrEqual(0);
    }
    // Di saat finish, posisinya memang di garis start.
    const g = r.jalur.titik(0, 0);
    const akhir = main.pada(x.total!);
    expect(Math.abs(r.jalur.proyeksi(akhir.x, akhir.z).maju % r.jalur.panjang)).toBeLessThan(4);
    expect(Math.hypot(akhir.x - g.x, akhir.z - g.z)).toBeLessThan(12);
  });
  it("ukurannya sekitar 10 byte per titik, dan balapan 2:50 di pulau tetap muat", () => {
    const n = dariTeks(rek.data)!.length / 10;
    expect(Math.abs(n * JEDA_TITIK - rek.ms)).toBeLessThan(200);
    const pulau = balapan(PULAU, 2);
    const j = tercepat(pulau.r.peserta)!;
    const x = pulau.p.ambil(j.id, { peta: 0, rupa: { ...RUPA, bot: j.id }, tgl: 1 })!;
    const besar = dariTeks(x.data)!.length;
    console.log(`Rekaman pulau ${(x.ms / 1000).toFixed(1)} detik: ${(besar / 1024).toFixed(1)} KB, ${pecahRekaman(x).length} pesan`);
    expect(besar).toBeLessThan(32 * 1024);
    expect(JSON.stringify(x).length).toBeLessThan(MAKS_REKAMAN);
    expect(periksaRekaman(x)).toEqual(x);
  }, 60_000);
  it("merekam tidak mengubah apa pun: balapan yang sama berakhir persis sama", () => {
    const tanpa = balapan(MINI, 1, false);
    expect(tanpa.r.peserta.map((x) => [x.id, x.total, x.lap, x.kart.x, x.kart.z, x.posisi])).toEqual(r.peserta.map((x) => [x.id, x.total, x.lap, x.kart.x, x.kart.z, x.posisi]));
  });
  it("yang sempat datang dari jaringan, atau baru masuk di tengah, tidak pernah direkam", () => {
    const b = new Balapan(MINI, bots(1, 1), 0.5, 1);
    const q = new Perekam(b);
    while (b.peserta.some((x) => x.total === null) && b.waktu < 200) { if (b.waktu > 10 && b.waktu < 10.05) b.peserta[1]!.lokal = false; else b.peserta[1]!.lokal = true; b.langkah(new Map()); q.langkah(); }
    expect(q.ambil(b.peserta[1]!.id, { peta: 1, rupa: RUPA, tgl: 1 })).toBeNull();
    expect(q.ambil(b.peserta[0]!.id, { peta: 1, rupa: RUPA, tgl: 1 })).not.toBeNull();
    const c = new Balapan(MINI, bots(1, 1), 0.5, 1);
    c.waktu = 20;
    const telat = new Perekam(c);
    for (let i = 0; i < 600; i++) { c.langkah(new Map()); telat.langkah(); }
    c.peserta[0]!.total = 40_000;
    expect(telat.ambil(c.peserta[0]!.id, { peta: 1, rupa: RUPA, tgl: 1 })).toBeNull();
  });
});

describe("pemeriksaan", () => {
  const orang: Rekaman = { ...rek, id: "p0", nama: "Delf", rupa: { bot: null, look: lookAcak("cewek", () => 0.4), warna: 2, bentuk: 1 } };
  it("yang utuh diterima, lewat potongan juga", () => {
    for (const x of [rek, orang]) {
      expect(periksaRekaman(JSON.parse(JSON.stringify(x)))).toEqual(x);
      const satu = new Penyatu();
      const potong = pecahRekaman(x);
      expect(potong.every((y) => JSON.stringify(y).length < 16_000)).toBe(true);
      expect(potong.map((y) => satu.terima(y)).at(-1)).toEqual(x);
    }
  });
  it("yang rusak, terlalu besar, atau dari versi trek lama ditolak tanpa error", () => {
    const b = dariTeks(rek.data)!;
    const loncat = Uint8Array.from(b);
    loncat[400] = 127; loncat[410] = 129;
    const buruk: unknown[] = [null, 5, "x", {}, { ...rek, v: VERSI_TREK - 1 }, { ...rek, peta: 2 }, { ...rek, peta: 0 }, { ...rek, ms: rek.ms + 5_000 }, { ...rek, ms: Number.NaN }, { ...rek, nama: "" }, { ...rek, nama: "x".repeat(99) }, { ...rek, id: "<b>" }, { ...rek, lap: [1, 2, 3] },
      { ...rek, data: rek.data.slice(0, 400) }, { ...rek, data: `${rek.data.slice(0, 40)}%%%%${rek.data.slice(44)}` }, { ...rek, data: "A".repeat(MAKS_REKAMAN + 4) }, { ...rek, rupa: { ...RUPA, bot: "hantu" } }, { ...rek, rupa: { ...RUPA, bot: null, look: { jenis: "naga" } } }, { ...rek, rupa: null }, { ...rek, tgl: "kemarin" }];
    for (const x of buruk) expect(periksaRekaman(x), JSON.stringify(x)?.slice(0, 80)).toBeNull();
    expect(periksaRekaman({ ...rek, data: keTeks(loncat) })).toBeNull();
    const satu = new Penyatu();
    for (const x of [null, { ke: 1, dari: 2, isi: "a" }, { ke: 0, dari: 99, isi: "a" }, { ke: 0, dari: 1, isi: "{rusak" }, { ke: 0, dari: 1, isi: "x".repeat(20_000) }]) expect(satu.terima(x)).toBeNull();
  });
  it("nama tetap teks biasa, sepanjang apa pun isinya", () => expect(periksaRekaman({ ...orang, nama: "<img src=x>" })!.nama).toBe("<img src=x>"));
  it("selisihnya terbaca: minus berarti kita lebih cepat", () => { expect(selisihTeks(-1_240)).toBe("-1.2 dtk"); expect(selisihTeks(3_400)).toBe("+3.4 dtk"); });
});

describe("Kejar Waktu", () => {
  it("merekam tiap lap sendiri-sendiri, dan tidak pernah tertukar dengan rekaman balapan", () => {
    const b = new Balapan({ ...MINI, lap: 999 }, [{ id: "aku", nama: "Delf", manusia: true, lokal: true }], 0.1, 1);
    const aku = b.peserta[0]!;
    const q = new PerekamLap(b, aku);
    const s = new Supir(undefined, 1, acakDari(4));
    const jadi: Rekaman[] = [];
    while (jadi.length < 3 && b.waktu < 200) { b.langkah(new Map([["aku", s.putuskan(aku.kart, b.jalur, 1 / 60, [], 0, false)]])); const x = q.langkah({ peta: 1, rupa: { bot: null, look: lookAcak("cowok", () => 0.2), warna: 1, bentuk: 0 }, tgl: 9 }); if (x) jadi.push(x); }
    expect(jadi.map((x) => x.ms)).toEqual(aku.lap.slice(0, 3));
    for (const x of jadi) {
      expect(periksaRekaman(x, { lapSaja: true })).toEqual(x);
      // Satu lap bukan balapan penuh, jadi tidak mungkin terbaca sebagai Ghost.
      expect(periksaRekaman(x)).toBeNull();
      const m = new Pemutar(x);
      const akhir = b.jalur.proyeksi(m.pada(x.ms).x, m.pada(x.ms).z).maju;
      expect(Math.min(akhir, b.jalur.panjang - akhir)).toBeLessThan(4);
    }
    expect(periksaRekaman(rek, { lapSaja: true })).toBeNull();
  });
});
