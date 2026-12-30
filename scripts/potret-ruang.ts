/**
 * Potret halaman depan, lobby, dan ruang rahasia untuk diperiksa mata. Butuh server mode uji di port 4173.
 *   npx tsx scripts/potret-ruang.ts FOLDER [bagian] [ukuran]
 * Gambar yang memuat foto pribadi wajib disimpan ke `privat/`.
 */
import { chromium } from "@playwright/test";
import { lookAcak } from "../shared/look";
import { kodeBaru, tampilKode } from "../shared/room";
import { berdiriDi, Tamu } from "../tests/e2e/bantu";

const [folder = "test-results/potret", bagian = "semua", ukuran = "1366x625"] = process.argv.slice(2);
const [width, height] = ukuran.split("x").map(Number) as [number, number];
const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist"] });
const c = await b.newContext({ baseURL: "http://localhost:4173", viewport: { width, height } });
const p = await c.newPage();
p.on("pageerror", (e) => console.log("ERROR", e.message));
const foto = (n: string) => p.screenshot({ path: `${folder}/${width}-${n}.jpg`, type: "jpeg", quality: 82 });
const mau = (n: string) => bagian === "semua" || bagian === n;
await p.addInitScript((v) => localStorage.setItem("kd.profil", v), JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
if (mau("depan")) {
  await p.goto("/");
  await p.waitForTimeout(1200);
  await foto("depan");
  await p.getByRole("button", { name: "Masuk pakai kode" }).click();
  await p.getByLabel("Kode room").pressSequentially("KM5Y", { delay: 30 });
  await p.waitForTimeout(600);
  await foto("kode");
  await p.getByLabel("Kode room").pressSequentially("7T", { delay: 30 });
  await p.waitForTimeout(1200);
  await foto("kode-salah");
}
if (mau("lobby")) {
  const room = kodeBaru();
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  await p.waitForTimeout(900);
  await foto("lobby-sendiri");
  const t = [await Tamu.baru(room, "Kirana"), await Tamu.baru(room, "Oyen"), await Tamu.baru(room, "Mbak Sari"), await Tamu.baru(room, "Bagas")];
  await p.waitForTimeout(1500);
  await foto("lobby-berlima");
  for (const x of [t[0]!, t[1]!]) x.kirim({ t: "mesin", id: "balap" });
  await berdiriDi(p, "balap");
  await p.waitForTimeout(700);
  await foto("lobby-penuh");
  for (const x of t) x.pergi();
  console.log(tampilKode(room));
}
if (mau("barang")) {
  const room = kodeBaru();
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  const t = await Promise.all(["Kirana", "Oyen", "Mbak Sari", "Bagas"].map((n) => Tamu.baru(room, n)));
  const bunga = ["mawar", "tulip", "matahari", "lavender"] as const;
  t.forEach((x, i) => { x.kirim({ t: "barang", aksi: "ambil", jenis: bunga[i]! }); x.kirim({ t: "gerak", x: 1200 - i * 90, y: 690, arah: (["bawah", "atas", "kiri", "kanan"] as const)[i]!, jalan: false, at: 9_000_000 }); });
  await berdiriDi(p, "gerobak");
  await p.keyboard.press("e");
  await p.waitForTimeout(500);
  await foto("gerobak-panel");
  await p.keyboard.press("7");
  await p.waitForTimeout(700);
  await foto("barang-dekat-gerobak");
  await p.evaluate(() => window.__kd.lobby.aku.pindah(1284, 690, "kiri", false));
  t[3]!.kirim({ t: "barang", aksi: "ambil", jenis: "melati" });
  t[2]!.kirim({ t: "barang", aksi: "ambil", jenis: "daisy" });
  await p.waitForTimeout(900);
  await p.keyboard.press("f");
  await p.waitForTimeout(500);
  await foto("barang-kasih");
  t.find((x) => x.nama === "Kirana")!.kirim({ t: "barang", aksi: "terima" });
  await p.waitForTimeout(1100);
  await foto("barang-terima");
  for (const x of t) x.pergi();
}
// Semua gambar di bawah ini memuat foto pribadi.
if (mau("kubah")) {
  if (!folder.replaceAll("\\", "/").includes("privat/")) { console.error("Potret Kubah Laut memuat foto pribadi. Simpan ke folder privat/."); process.exit(1); }
  const room = kodeBaru();
  await p.goto(`/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  const t = await Tamu.baru(room, "Kirana");
  const aksi = (x: Tamu | null, isi: object) => (x ? x.kirim({ t: "game", tipe: "aksi", isi }) : p.evaluate((isi) => window.__kd.net.kirim({ t: "game", tipe: "aksi", isi }), isi));
  await berdiriDi(p, "gerobak");
  await p.keyboard.press("e");
  await p.keyboard.press("2");
  await berdiriDi(p, "kubah");
  await p.waitForTimeout(500);
  await foto("kubah-0-pintu");
  await p.keyboard.press("e");
  await p.waitForTimeout(700);
  await foto("kubah-1-buka");
  await p.waitForFunction(() => window.__kubah?.panggung.r?.aku, null, { timeout: 20_000 });
  await p.waitForTimeout(900);
  await foto("kubah-2-turun");
  t.kirim({ t: "mesin", id: "kubah" });
  await p.waitForTimeout(3600);
  await foto("kubah-3-ruang");
  await aksi(null, { j: "lagu", n: 1 });
  await aksi(null, { j: "duduk", di: "meja0" });
  await aksi(t, { j: "duduk", di: "meja1" });
  await p.waitForTimeout(700);
  await aksi(t, { j: "pesan", makan: 3, minum: 0 });
  await p.waitForTimeout(500);
  await foto("kubah-4-menu");
  await aksi(null, { j: "pesan", makan: 1, minum: 1 });
  await aksi(null, { j: "bunga" });
  await p.waitForTimeout(2900);
  await foto("kubah-5-tudung");
  await p.waitForTimeout(1500);
  await aksi(null, { j: "suap" }); await aksi(null, { j: "suap" });
  await aksi(t, { j: "suap" }); await aksi(t, { j: "suapin" });
  await aksi(null, { j: "kartu", tumpukan: 1 });
  await p.waitForTimeout(1100);
  await foto("kubah-6-makan");
  await aksi(null, { j: "tutupKartu" });
  await aksi(null, { j: "mangap" });
  await aksi(null, { j: "ajakDansa", santai: false });
  await aksi(null, { j: "duduk", di: null }); await aksi(t, { j: "duduk", di: null });
  await aksi(null, { j: "ajakDansa", santai: false }); await aksi(t, { j: "jawabDansa", v: true });
  await p.waitForTimeout(6300);
  await foto("kubah-7-dansa");
  await aksi(null, { j: "berhentiDansa" });
  await aksi(t, { j: "harapan", teks: "Semoga tahun depan kita sudah satu kota" });
  await p.waitForTimeout(2200);
  await foto("kubah-8-harapan");
  await aksi(null, { j: "harapan", teks: "Semoga" });
  await aksi(null, { j: "duduk", di: "bangku0" }); await aksi(t, { j: "duduk", di: "bangku1" });
  await p.waitForTimeout(5200);
  await foto("kubah-9-bangku");
  await aksi(null, { j: "duduk", di: null });
  await aksi(null, { j: "pandang", n: 1 });
  await p.waitForTimeout(1800);
  await foto("kubah-10-puncak");
  t.pergi();
}
await b.close();
