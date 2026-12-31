import { expect, it } from "vitest";
import { botBareng } from "../../shared/balap/bareng";
import { TUNGGU_SIAP } from "../../shared/protocol";
import { type Klien, ramai, selisihLayar } from "./duniaPalsu";

const tabel = (k: Klien) => k.hasil!.urutan.map((x) => ({ id: x.id, total: x.total, perkiraan: x.perkiraan }));
const p95 = (m: number[]) => m[Math.floor(m.length * 0.95)] ?? 0;

it("enam pemain tanpa bot, delay 150 ms dan jitter 50 ms: semua finish, dan tabelnya sama di enam layar", () => {
  const { d, klien } = ramai(41, [{}, { tingkat: 2 }, { tingkat: 1 }, { tingkat: 2 }, { tingkat: 0 }, { tingkat: 1 }], { delay: 150, jitter: 50 });
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 20), 60);
  expect(klien[0]!.r!.peserta).toHaveLength(6);
  expect(klien[0]!.r!.peserta.every((p) => p.manusia)).toBe(true);
  // Satu paket berisi semua orang, 15 kali per detik, bukan 75 pesan per detik.
  const tadi = klien.map((k) => k.posMasuk);
  d.maju(10_000);
  klien.forEach((k, i) => { expect((k.posMasuk - tadi[i]!) / 10).toBeGreaterThan(12); expect((k.posMasuk - tadi[i]!) / 10).toBeLessThan(16.5); });
  d.sampai(() => klien.every((k) => k.hasil !== null), 420);
  expect(klien[0]!.hasil!.urutan.filter((x) => x.total !== null).length).toBeGreaterThanOrEqual(5);
  for (const k of klien) { expect(tabel(k)).toEqual(tabel(klien[0]!)); expect(k.galat).toEqual([]); }
  // Yang dilihat orang lain sama dengan yang dihitung pemiliknya, di waktu yang sama.
  for (const [a, b] of [[0, 3], [5, 1], [2, 4]] as const) expect(p95(selisihLayar({ ...klien[a]!, tampil: klien[a]!.tampil.filter((t) => t.id === `p${b}`) } as Klien, klien[b]!, 3, 60))).toBeLessThan(1.2);
}, 150_000);

it("tiga pemain dan tiga bot: host keluar di tengah balapan, penggantinya juga keluar, dan balapannya tetap selesai", () => {
  const { d, klien } = ramai(52, [{}, {}, {}]);
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 25), 60);
  const { r, bareng } = klien[0]!;
  expect(r!.peserta.filter((p) => !p.manusia)).toHaveLength(3);
  // Tepat satu laptop yang menghitung bot.
  expect(klien.map((k) => k.bareng!.bot.filter((p) => p.lokal).length).sort()).toEqual([0, 0, 3]);
  const satu = klien.find((k) => k.slot === bareng!.host)!;
  satu.kirim({ t: "mesin", id: null });
  satu.putus();
  const sisa = klien.filter((k) => k !== satu);
  d.maju(3_000);
  expect(sisa[0]!.bareng!.host).toBe(sisa[1]!.bareng!.host);
  expect(sisa[0]!.bareng!.host).not.toBe(satu.slot);
  const dua = sisa.find((k) => k.slot === k.bareng!.host)!;
  // Yang ini tidak pamit: layarnya membeku begitu saja.
  dua.beku = true;
  const akhir = sisa.find((k) => k !== dua)!;
  d.maju(5_000);
  expect(akhir.bareng!.host).toBe(akhir.slot);
  expect(akhir.bareng!.bot.every((p) => p.lokal)).toBe(true);
  d.sampai(() => akhir.hasil !== null, 420);
  expect(akhir.hasil!.urutan.find((x) => x.id === `p${akhir.slot}`)!.total).not.toBeNull();
  expect(akhir.hasil!.urutan.filter((x) => x.id.startsWith("p") && x.total === null)).toHaveLength(2);
}, 150_000);

it("dua orang terputus bersamaan lalu kembali: keduanya melanjutkan kart-nya sendiri", () => {
  const { d, klien } = ramai(63, [{}, {}, {}, {}]);
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 30), 60);
  const [a, b, c, e] = klien as [Klien, Klien, Klien, Klien];
  const jauh = [b, c].map((k) => k.r!.tempuh(k.bareng!.aku));
  b.refresh(); c.refresh();
  d.maju(6_000);
  // Selama ditinggal, kart-nya dijalankan autopilot di layar yang lain.
  for (const k of [b, c]) expect(a.r!.tempuh(a.bareng!.orang.find((p) => p.id === `p${k.slot}`)!)).toBeGreaterThan(jauh[[b, c].indexOf(k)]! + 40);
  expect(a.kabar.filter((x) => x === "hilang")).toHaveLength(2);
  b.sambung(); c.sambung();
  d.sampai(() => [b, c].every((k) => (k.r?.waktu ?? -1) > 40 && !k.bareng!.menyusul), 40);
  [b, c].forEach((k, i) => expect(k.r!.tempuh(k.bareng!.aku)).toBeGreaterThan(jauh[i]!));
  d.sampai(() => klien.every((k) => k.hasil !== null), 420);
  for (const k of [a, b, c, e]) { expect(tabel(k)).toEqual(tabel(a)); expect(k.hasil!.urutan.find((x) => x.id === `p${k.slot}`)!.total).not.toBeNull(); }
}, 150_000);

it("yang tidak menekan siap ditinggal setelah 20 detik: kursinya diisi bot, dan dia melihat balapannya sudah sampai lap berapa", () => {
  const { d, klien } = ramai(74, [{}, {}, {}, {}], { siap: [0, 1, 3], opsi: 3 });
  const s = () => klien[0]!.sesi!;
  expect(s().status).toBe("waiting");
  expect(s().tenggat).not.toBeNull();
  d.maju(TUNGGU_SIAP + 1_000);
  expect(s()).toMatchObject({ status: "countdown", tenggat: null, ikut: [true, true, false, true, false, false] });
  d.sampai(() => [0, 1, 3].every((i) => (klien[i]!.r?.waktu ?? -1) > 5), 40);
  expect(klien[2]!.r).toBeNull();
  expect(klien[0]!.r!.peserta.map((p) => p.id).filter((x) => x.startsWith("p"))).toEqual(["p0", "p1", "p3"]);
  expect(klien[0]!.r!.peserta).toHaveLength(6);
  d.sampai(() => (klien[2]!.tonton?.lap ?? 0) === 2, 90);
  expect(klien[2]!.tonton).toEqual({ lap: 2, dari: 3 });
  // Dia masih bisa memilih kart, dan ikut lagi begitu balapannya selesai.
  klien[2]!.kirim({ t: "siap", v: true, bawaan: 5 });
  d.maju(400);
  expect(s().bawaan[2]).toBe(5);
  expect(s().siap[2]).toBe(false);
  d.sampai(() => klien[0]!.hasil !== null, 420);
  klien[1]!.kirim({ t: "lagi" });
  d.maju(500);
  expect(s()).toMatchObject({ status: "waiting", ikut: [false, false, false, false, false, false] });
}, 150_000);

it("sakelar bot dimatikan: hanya pemain yang balapan, dan berdua tidak pernah terpengaruh", () => {
  expect(botBareng(9, 2 + 8, 4)).toHaveLength(0);
  expect(botBareng(9, 2, 4)).toHaveLength(2);
  expect(botBareng(9, 2, 6)).toHaveLength(0);
  const { d, klien } = ramai(85, [{}, {}, {}], { opsi: 3 + 8 });
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 2), 60);
  expect(klien[0]!.r!.peserta).toHaveLength(3);
  const dua = ramai(86, [{}, {}], { opsi: 3 + 8 });
  dua.d.sampai(() => dua.klien.every((k) => (k.r?.waktu ?? -1) > 1), 60);
  expect(dua.klien[0]!.r!.peserta).toHaveLength(6);
}, 60_000);

it("kotak yang sama diambil empat orang bersamaan: hanya satu yang mendapatkannya", () => {
  const { d, klien } = ramai(96, [{}, {}, {}, {}]);
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 4), 60);
  for (const k of klien) k.pesan.length = 0;
  for (const k of klien) k.kirim({ t: "game", tipe: "item", isi: { j: "ambil", siapa: `p${k.slot}`, n: 9, w: k.r!.waktu } });
  d.maju(1_000);
  const tolak = klien.filter((k) => k.pesan.some((m) => m.tipe === "ambilTolak" && (m.isi as { n: number }).n === 9));
  expect(tolak).toHaveLength(3);
}, 60_000);

it("kart yang diam hampir tidak mengirim apa pun, dan tidak dikira hilang", () => {
  const { d, klien } = ramai(107, [{}, {}, {}], { opsi: 3 + 8 });
  const diam = klien[1]!;
  diam.kemudi = () => ({ gas: 0, rem: false, belok: 0, drift: false });
  d.sampai(() => klien.every((k) => (k.r?.waktu ?? -1) > 6), 60);
  const tadi = diam.posKeluar;
  d.maju(10_000);
  expect(diam.posKeluar - tadi).toBeLessThan(20);
  for (const k of [klien[0]!, klien[2]!]) { expect(k.kabar).not.toContain("hilang"); expect(k.bareng!.orang.find((p) => p.id === "p1")!.tebak).toBe(false); }
  expect(selisihLayar({ ...klien[0]!, tampil: klien[0]!.tampil.filter((t) => t.id === "p1") } as Klien, diam, 7).at(-1)!).toBeLessThan(0.3);
}, 60_000);
