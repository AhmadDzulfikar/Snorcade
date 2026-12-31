import { type Browser, chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { gabungBawaan } from "../shared/balap/lintasan";
import { lookAcak } from "../shared/look";
import { berdiriDi, kodeAcak, Tamu } from "../tests/e2e/bantu";

/**
 * Screenshot bermain ramai-ramai, di dua ukuran laptop. Butuh server mode uji di 4173.
 * npx tsx scripts/potret-rame.ts <bagian> [folder] [lebar]. Bagian: lobby, garasi, balap, undian, foto, kubah, atau semua.
 * Kubah Laut memuat foto pribadi, jadi hasilnya selalu ke privat/, yang tidak pernah masuk git.
 */
const [bagian = "lobby", folder = "docs/visual/rame-rame", lebar] = process.argv.slice(2);
const UKURAN = ([[1366, 625], [1911, 907]] as const).filter(([w]) => !lebar || w === Number(lebar));
const NAMA = ["Dia", "Kai", "Zhafif", "Kirana", "Oyen"];

async function buka(b: Browser, room: string, w: number, h: number, nama = "Delf"): Promise<Page> {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  p.on("pageerror", (e) => console.log("GALAT", e.message));
  await namaKamera(p);
  await p.addInitScript((v) => { try { localStorage.setItem("kd.profil", v!); for (const id of ["balap", "kata"]) localStorage.setItem(`kd.cara.${id}`, "1"); } catch { /* about:blank */ } }, JSON.stringify({ name: nama, look: lookAcak("cowok", () => 0.3) }));
  await p.goto(`http://localhost:4173/?room=${room}`);
  await p.waitForFunction(() => window.__kd?.lobby?.aku);
  return p;
}
/** Kamera palsu Playwright memakai alamat filenya sebagai nama, dan itu ikut terpotret. */
const namaKamera = (p: Page) => p.addInitScript(() => { const m = navigator.mediaDevices; if (!m) return; const asli = m.enumerateDevices.bind(m); m.enumerateDevices = async () => (await asli()).map((d) => ({ deviceId: d.deviceId, groupId: d.groupId, kind: d.kind, label: d.kind === "videoinput" ? "Kamera laptop" : d.label }) as MediaDeviceInfo); });
const jepret = async (p: Page, nama: string, tujuan = folder) => { const [w, h] = [p.viewportSize()!.width, p.viewportSize()!.height]; mkdirSync(`${tujuan}/${w}x${h}`, { recursive: true }); await p.screenshot({ path: `${tujuan}/${w}x${h}/${nama}.jpg`, quality: 82, type: "jpeg" }); };

/** Dari halaman booth sampai kameranya siap. */
async function nyalakan(p: Page, sudah = false) {
  if (!sudah) { await p.getByRole("button", { name: "Siapin kamera" }).click(); await p.getByRole("button", { name: "Nyalain kamera" }).click(); }
  await p.locator(".daftarCek .ok").nth(1).waitFor({ timeout: 90_000 });
  await p.getByRole("button", { name: "Sip, lanjut" }).click();
}
const BAGIAN: Record<string, (b: Browser, w: number, h: number) => Promise<void>> = {
  async lobby(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    for (const n of NAMA) t.push(await Tamu.baru(room, n));
    // Dua kelompok yang berdekatan, supaya kelihatan label siapa yang mengalah.
    ([[1190, 790], [1120, 640], [780, 640], [830, 650], [1240, 690]] as const).forEach(([x, y], i) => t[i]!.kirim({ t: "gerak", x, y, arah: "bawah", jalan: false, at: 1 }));
    await p.waitForTimeout(2_200);
    await jepret(p, "01-lobby-enam-orang");
    for (const x of t) x.pergi();
  },
  async garasi(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    await berdiriDi(p, "balap");
    await p.getByRole("button", { name: /^Main/ }).click();
    for (const [i, n] of NAMA.entries()) {
      const x = await Tamu.baru(room, n);
      t.push(x);
      x.kirim({ t: "mesin", id: "balap" });
      x.kirim({ t: "siap", v: i > 1, bawaan: gabungBawaan({ warna: (i * 3 + 1) % 8, bentuk: i % 3, jurus: i % 4 }) });
      if (i === 1) { x.kirim({ t: "usul", n: 1 }); await p.waitForTimeout(2_600); await jepret(p, "02-garasi-tiga-orang"); }
    }
    await p.waitForTimeout(2_600);
    await jepret(p, "03-garasi-enam-orang");
    for (const x of t) x.pergi();
  },
  /** Enam browser sungguhan. Yang dipotret hanya yang pertama, sisanya kecil supaya ringan. */
  async balap(b, w, h) {
    const room = kodeAcak();
    const p: Page[] = [];
    for (let i = 0; i < 6; i++) {
      const x = i ? await buka(b, room, 300, 200, NAMA[i - 1]) : await buka(b, room, w, h);
      await berdiriDi(x, "balap");
      await x.getByRole("button", { name: /^Main/ }).click();
      p.push(x);
    }
    await p[0]!.waitForTimeout(1_500);
    for (const x of p) await x.evaluate(() => (document.querySelector(".tombolKoin") as HTMLButtonElement).click());
    for (const [i, x] of p.entries()) { await x.waitForFunction(() => !!window.__balap?.bareng, null, { timeout: 60_000 }); if (i) await x.evaluate(() => { window.__balap!.otomatis = true; }); }
    // Yang dipotret berangkat belakangan, supaya kelima temannya terlihat di depan.
    await p[0]!.waitForFunction(() => window.__balap!.r.waktu > 0.9, null, { timeout: 90_000 });
    await p[0]!.evaluate(() => { window.__balap!.otomatis = true; });
    for (const [t, n] of [[1, "04-balapan-enam-start"], [9, "05-balapan-enam-orang"]] as const) { await p[0]!.waitForFunction((t) => window.__balap!.r.waktu > t, t, { timeout: 90_000 }); await jepret(p[0]!, n); }
    for (const x of p) await x.context().close();
  },
  /** Tiap tahap hompimpa, dengan tangan yang diatur supaya semua kejadiannya terlihat. */
  async undian(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    for (const n of NAMA.slice(0, 3)) t.push(await Tamu.baru(room, n));
    await berdiriDi(p, "foto");
    await p.getByRole("button", { name: /^Foto/ }).click();
    await p.getByRole("button", { name: /^Banyak laptop/ }).click();
    const main = (x: Tamu, tipe: string, isi: unknown = {}) => x.kirim({ t: "game", tipe, isi });
    for (const x of t) x.kirim({ t: "mesin", id: "foto" });
    await p.waitForTimeout(900);
    await jepret(p, "06-booth-empat-orang");
    for (const x of t) main(x, "siap", { v: true });
    const saya = (tipe: string, isi: unknown = {}) => p.evaluate(([tipe, isi]) => window.__kd.net.kirim({ t: "game", tipe: tipe as string, isi }), [tipe, isi] as const);
    await nyalakan(p);
    const mulai = async () => { await saya("pilih", { frame: "tiket", latar: "mulut", warna: "#8fd3b6" }); (["strip", "roll", "lidah"] as const).forEach((f, i) => main(t[i]!, "pilih", { frame: f, latar: ["teras", "kebun", "festival"][i], warna: "#8fd3b6" })); await p.waitForTimeout(900); };
    await mulai();
    await jepret(p, "07-hompimpa-goyang");
    const tangan = async (l: number[]) => { await saya("tangan", { t: l[0] }); for (const [i, x] of t.entries()) if (l[i + 1] !== undefined) main(x, "tangan", { t: l[i + 1] }); await p.waitForTimeout(1_100); };
    await tangan([0, 0, 1, 1]);
    await jepret(p, "08-hompimpa-sama-banyak");
    await p.waitForTimeout(3_000);
    await tangan([1, 1, 0, 1]);
    await jepret(p, "09-hompimpa-beda-sendiri");
    await p.waitForTimeout(4_400);
    await jepret(p, "10-hompimpa-buat-latar");
    await tangan([0, 1, 0, 0]);
    await p.waitForTimeout(4_400);
    for (const x of t) x.pergi();
    await p.context().close();
  },
  /** Dua orang makan dan dua pasang berdansa, dilihat dari layar salah satu penarinya. */
  async kubah(b, w, h) {
    const room = kodeAcak();
    const p = await buka(b, room, w, h);
    const t: Tamu[] = [];
    for (const n of NAMA) t.push(await Tamu.baru(room, n));
    await berdiriDi(p, "kubah");
    await p.getByRole("button", { name: /^Masuk/ }).waitFor();
    await p.keyboard.press("e");
    await p.waitForFunction(() => Boolean(window.__kubah?.panggung.r?.aku), null, { timeout: 30_000 });
    for (const x of t) x.kirim({ t: "mesin", id: "kubah" });
    const aksi = (x: Tamu, isi: object) => x.kirim({ t: "game", tipe: "aksi", isi });
    await p.waitForTimeout(3_000);
    t.slice(1, 3).forEach((x, i) => { aksi(x, { j: "duduk", di: `meja${i}` }); aksi(x, { j: "pesan", makan: 2 + i, minum: i }); });
    aksi(t[3]!, { j: "ajakDansa", santai: true, ke: 5 }); aksi(t[4]!, { j: "jawabDansa", v: true });
    aksi(t[0]!, { j: "ajakDansa", santai: false, ke: 0 });
    await p.getByRole("button", { name: "Ayo!" }).click();
    await p.waitForTimeout(6_500);
    await jepret(p, "13-kubah-ramai", "privat/rame-rame");
    for (const x of t) x.pergi();
    await p.context().close();
  },
  /** Susunan foto tiga dan empat orang, memakai video wajah tes yang bebas dipakai. */
  async foto(b, w, h) {
    for (const [n, nama] of [[3, "11-foto-tiga-orang"], [4, "12-foto-empat-orang"]] as const) {
      const room = kodeAcak();
      const p: Page[] = [];
      for (let i = 0; i < n; i++) {
        const x = await (await b.newContext({ viewport: i ? { width: 760, height: 480 } : { width: w, height: h }, screen: { width: 1920, height: 1080 } })).newPage();
        await namaKamera(x);
        await x.addInitScript((v) => { if (!localStorage.getItem("kd.profil")) localStorage.setItem("kd.profil", v); }, JSON.stringify({ name: i ? NAMA[i - 1] : "Delf", look: lookAcak(i % 2 ? "cewek" : "cowok", () => 0.3) }));
        await x.goto(`http://localhost:4173/?room=${room}&ke=foto`);
        await x.getByRole("button", { name: "Siapin kamera" }).waitFor({ timeout: 60_000 }).catch(async (e: unknown) => { await x.screenshot({ path: "test-results/potret-gagal.png" }); throw e; });
        p.push(x);
      }
      await p[0]!.locator(".labelKursi.ada").nth(n - 1).waitFor({ timeout: 20_000 });
      for (const x of p) { await x.getByRole("button", { name: "Siapin kamera" }).click(); await x.getByRole("button", { name: "Nyalain kamera" }).click(); }
      for (const x of p) await nyalakan(x, true);
      await Promise.all(p.map(async (x) => { await x.getByRole("button", { name: "Frame Polos Klasik" }).click(); await x.getByRole("button", { name: "Pilih ini" }).click(); }));
      await p[0]!.getByRole("button", { name: "Jepret" }).waitFor({ timeout: 30_000 });
      await p[0]!.waitForFunction((m) => window.__foto.booth.dua!.temanSiap >= m, n - 1, { timeout: 90_000 });
      await p[0]!.waitForTimeout(3_000);
      await jepret(p[0]!, nama);
      for (const x of p) await x.context().close();
    }
  },
};

const b = await chromium.launch({ channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${process.cwd().replaceAll("\\", "/")}/tests/bahan/kamera-satu.mjpeg`] });
for (const [w, h] of UKURAN) for (const x of bagian === "semua" ? Object.keys(BAGIAN) : [bagian]) await BAGIAN[x]!(b, w, h);
await b.close();
console.log("selesai");
