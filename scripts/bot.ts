/**
 * Pasangan palsu untuk mengetes sendirian.
 *   npm run bot                       bikin room baru di server lokal
 *   npm run bot -- KODE_ATAU_LINK     masuk ke room yang ada
 *   npm run bot -- KODE --jumlah 5    satu sampai lima teman sekaligus
 * Dia jalan-jalan, ikut masuk mesin, memasukkan koin, balapan sampai finish, bertarung di Adu Kata, ikut menyusun puzzle,
 * hompimpa, dan berfoto dengan kamera palsu berupa siluet.
 *   npm run bot -- KODE --puzzle      langsung duduk di puzzle. Bisa digabung dengan --jumlah
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { TINGKAT } from "../shared/adu-kata/balance";
import { type Pandangan, pisahPilihan } from "../shared/adu-kata/jaringan";
import { Kamus } from "../shared/adu-kata/kamus";
import { campur } from "../shared/adu-kata/papan";
import type { Kiriman } from "../shared/adu-kata/pertarungan";
import { kataBot, Pencari } from "../shared/adu-kata/solver";
import { VERSI_KATA } from "../shared/adu-kata/versi";
import { Balapan } from "../shared/balap/balapan";
import { Bareng, pesertaBareng } from "../shared/balap/bareng";
import { bacaBawaan, bacaOpsi, DATA_PETA } from "../shared/balap/lintasan";
import { acakDari, LAWAN, Supir } from "../shared/balap/supir";
import { ROOM_MAX } from "../shared/config";
import { lookAcak } from "../shared/look";
import { type Arah, type ClientMsg, type Pid, PROTOCOL_VERSION, type ServerMsg, type Sesi, WARNA_PEMAIN } from "../shared/protocol";
import { idRahasiaBaru, kodeBaru, POLA_KODE } from "../shared/room";
import { geser, MUNCUL, OBJEK } from "../shared/world";
import { BotFoto } from "./bot-foto";
import { BotPuzzle } from "./bot-puzzle";

const arg = process.argv.slice(2).find((a) => !a.startsWith("-")) ?? "";
const link = /^https?:/.test(arg) ? new URL(arg) : new URL(`http://localhost:5173/?room=${arg.toUpperCase() || kodeBaru()}`);
const room = link.searchParams.get("room") ?? "";
if (!POLA_KODE.test(room)) { console.error("Kode room tidak sah. Contoh: npm run bot -- KM5Y7T"); process.exit(1); }

const angkaSetelah = (n: string) => { const i = process.argv.indexOf(n); return i < 0 ? null : Number(process.argv[i + 1]); };
/** Teman ke berapa, kalau dijalankan bersama yang lain. */
const nomor = angkaSetelah("--nomor");
const jumlah = Math.min(ROOM_MAX - 1, Math.max(1, Math.floor(angkaSetelah("--jumlah") ?? 1)));
if (jumlah > 1 && nomor === null) {
  // Tiap teman satu proses sendiri, jadi mereka tidak berbagi apa pun, sama seperti laptop sungguhan.
  const lain = process.argv.slice(2).filter((a, i, l) => a.startsWith("--") && a !== "--jumlah" && l[i - 1] !== "--jumlah");
  const anak = Array.from({ length: jumlah }, (_, i) => spawn(process.execPath, [...process.execArgv, process.argv[1]!, link.href, ...lain, "--nomor", String(i)], { stdio: "inherit" }));
  const bubar = () => { for (const a of anak) a.kill(); process.exit(0); };
  process.on("SIGINT", bubar);
  process.on("SIGTERM", bubar);
  await Promise.all(anak.map((a) => new Promise((ok) => a.on("exit", ok))));
  process.exit(0);
}

const langsungPuzzle = process.argv.includes("--puzzle");
const NAMA = ["Bot Tahu", "Bot Tempe", "Bot Oncom", "Bot Cireng", "Bot Cilok"];
let puzzle: BotPuzzle | null = null;
let foto: BotFoto | null = null;

const LAJU = 200;
const id = idRahasiaBaru();
const profile = { name: nomor !== null ? NAMA[nomor % NAMA.length]! : langsungPuzzle ? NAMA[Math.floor(Math.random() * NAMA.length)]! : "Bot Tahu", look: lookAcak(Math.random() < 0.5 ? "cowok" : "cewek") };
const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ws: WebSocket;
let siap = false;
let pos: { x: number; y: number } = { ...MUNCUL[1] };
const pasangan = { x: 0, y: 0, ada: false };
let pid: Pid = 1;
/** Orang yang diikuti bot. */
let teman: Pid | null = null;
/** Kursi di mesin yang sedang dipakai. */
let aku = 1;
/** Nama semua orang di room. */
const namaOrang: (string | null)[] = [];
let offset = 0;
let sesi: Sesi | null = null;
/** Mesin tempat pasangan menunggu berdua. */
let diajak: string | null = null;
let diMesin = false;
/** Baru ditolak karena penuh, jadi jalan-jalan dulu. */
let penuhSampai = 0;
let balapan = 0;
let bareng: Bareng | null = null;
let mulaiAt = 0;
const jam = () => Date.now() + offset;

const kirim = (m: ClientMsg) => { if (siap || m.t === "hello") ws.send(JSON.stringify(m)); };
const posisi = (arah: Arah, jalan: boolean) => kirim({ t: "gerak", x: Math.round(pos.x), y: Math.round(pos.y), arah, jalan, at: Math.round(performance.now()) });

function sambung() {
  // WebSocket bawaan Node menerima headers, walau tipe standarnya tidak mencantumkan itu.
  const Ctor = WebSocket as unknown as new (u: string, o: { headers: Record<string, string> }) => WebSocket;
  ws = new Ctor(`${link.origin.replace(/^http/, "ws")}/ws?room=${room}`, { headers: { Origin: link.origin } });
  ws.binaryType = "arraybuffer";
  ws.onopen = () => kirim({ t: "hello", v: PROTOCOL_VERSION, id, profile });
  ws.onmessage = (e) => { if (typeof e.data === "string") terima(JSON.parse(e.data) as ServerMsg); else puzzle?.biner(e.data as ArrayBuffer); };
  ws.onerror = () => {};
  ws.onclose = () => { siap = false; console.log("Putus, coba lagi..."); setTimeout(sambung, 1500); };
}
function terima(m: ServerMsg) {
  if (m.t === "halo") {
    siap = true;
    pid = m.kamu;
    pos = { x: m.pemain[pid]!.x, y: m.pemain[pid]!.y };
    const i = m.pemain.findIndex((x, n) => x && n !== pid);
    teman = i < 0 ? null : (i as Pid);
    const p = teman === null ? null : m.pemain[teman];
    Object.assign(pasangan, p ? { x: p.x, y: p.y, ada: true } : { ada: false });
    offset = m.now - Date.now();
    diMesin = m.pemain[pid]!.mesin !== null;
    if (puzzle && diMesin) kirim({ t: "game", tipe: "minta", isi: {} });
    diajak = p && !p.solo ? p.mesin : null;
    m.pemain.forEach((x, n) => { namaOrang[n] = x?.profile.name ?? null; });
    const milik = m.sesi.find((s) => s.pemain.includes(pid));
    if (milik) { mulaiAt = milik.mulaiAt; aku = milik.pemain.indexOf(pid); }
    bareng?.sambung();
    if (diMesin && milik?.mesin === "kata") kirim({ t: "game", tipe: "minta", isi: {} });
    console.log(`Bot masuk room. Buka: ${link.origin}/?room=${room}`);
  } else if (m.t === "pemain") { namaOrang[m.slot] = m.p?.profile.name ?? null; teman ??= m.slot; if (m.slot !== teman) return; if (!m.p) teman = null; Object.assign(pasangan, m.p ? { x: m.p.x, y: m.p.y, ada: m.p.online } : { ada: false }); }
  else if (m.t === "game") { if (foto) foto.terima(m.tipe, m.isi, m.dari); else if (puzzle) puzzle.terima(m.tipe, m.isi); else if (sesi?.mesin === "kata") terimaKata(m.tipe, m.isi); else bareng?.terima(m.tipe, m.isi, m.dari); }
  else if (m.t === "gerak") { if (m.dari === teman) Object.assign(pasangan, { x: m.x, y: m.y }); }
  else if (m.t === "mesin" && m.slot === teman) {
    diajak = m.solo ? null : m.id;
    // Ditinggal pasangan: ikut keluar, kecuali sedang balapan. Kubah Laut selalu "playing" selama ada isinya.
    if (m.id === null && diMesin && (sesi?.status !== "playing" || sesi.mesin === "kubah")) keluarMesin();
  } else if (m.t === "sesi" && m.sesi.mesin === "puzzle") {
    // Puzzle tidak memakai koin. Begitu dapat kursi, langsung ikut.
    const k = m.sesi.pemain.indexOf(pid);
    if (k >= 0 && diMesin) { if (!puzzle) { puzzle = new BotPuzzle((tipe, isi) => kirim({ t: "game", tipe, isi }), (d) => ws.send(d)); puzzle.mulai(k); console.log("Bot ikut menyusun puzzle."); } puzzle.m.kursi = k; }
  } else if (m.t === "sesi" && m.sesi.mesin === "foto") {
    // Photobooth: kameranya palsu, berupa siluet buatan sendiri.
    const k = m.sesi.pemain.indexOf(pid);
    if (k >= 0 && diMesin && !foto) { foto = new BotFoto(profile.look, WARNA_PEMAIN[pid], (tipe, isi) => kirim({ t: "game", tipe, isi }), (d) => ws.send(d), jam); foto.mulai(k); console.log("Bot masuk photobooth."); }
  } else if (m.t === "sesi") { if (m.sesi.pemain.includes(pid)) { aku = m.sesi.pemain.indexOf(pid); void ikutSesi(m.sesi); } }
  else if (m.t === "mesinPenuh") { diMesin = false; penuhSampai = Date.now() + 20_000; }
  else if (m.t === "gandengan" && m.daftar.some((g) => g.ke === pid && !g.jadi)) setTimeout(() => kirim({ t: "gandeng", aksi: "mau" }), 900);
  else if (m.t === "tolak") { console.log(`Ditolak: ${m.alasan}`); process.exit(1); }
}

function keluarMesin() { diMesin = false; puzzle?.tutup(); puzzle = null; foto?.tutup(); foto = null; kirim({ t: "mesin", id: null }); }

/** Seed permainan yang sedang diikuti. Berubah kalau ada yang mundur saat hitung mundur. */
let benih = -1;
async function ikutSesi(s: Sesi) {
  const tadi = sesi?.status;
  sesi = s;
  mulaiAt = s.mulaiAt;
  if (!diMesin) return;
  if (s.status === "waiting" && !s.siap[aku]) {
    await tidur(1200);
    if (sesi === s && diMesin) { kirim({ t: "siap", v: true, bawaan: s.mesin === "kata" ? 3 : 4 }); console.log("Koin bot masuk."); }
  } else if (s.status === "countdown" && (tadi !== "countdown" || benih !== s.seed) && s.ikut[aku]) {
    benih = s.seed;
    if (s.mesin === "balap") void balap(s);
    if (s.mesin === "kata") { rondeKata = 0; console.log(`Bot bertarung kata, mode ${pisahPilihan(s.opsi).mode}!`); kirim({ t: "game", tipe: "muat", isi: { versi: VERSI_KATA } }); }
  } else if (s.status === "result") console.log(s.mesin === "kata" ? `Pertarungan selesai. Pemenang: ${JSON.stringify((s.hasil as { pemenang?: unknown } | null)?.pemenang)}` : "Balapan selesai.");
}

/** Kamusnya baru dibaca saat dibutuhkan. */
let kamus: { kamus: Kamus; cari: Pencari } | null = null;
let rondeKata = 0;
function bukaKamus() {
  if (!kamus) { const k = new Kamus(readFileSync("public/kata/v1/kata.txt", "utf8"), readFileSync("public/kata/v1/arti.txt", "utf8")); kamus = { kamus: k, cari: new Pencari(k) }; }
  return kamus;
}
/** Bermain dengan pesan yang sama persis dengan laptop pemain, dan sepintar bot tingkat Santai. */
function terimaKata(tipe: string, isi: unknown) {
  const main = (tipe: string, isi: unknown) => kirim({ t: "game", tipe, isi });
  if (tipe === "buka") {
    const x = isi as { ronde: number; kata: (Kiriman | null)[] };
    const k = x.kata[aku === 0 ? 1 : 0];
    main("sah", { ronde: x.ronde, v: !k || bukaKamus().kamus.ada(k.huruf.join("")) });
  } else if (tipe === "adu") {
    const { laporan } = isi as Pandangan;
    console.log(`Ronde ${laporan!.ronde}: ${laporan!.kata.map((n) => (n ? `${n.kata} ${n.total}` : "-")).join(" lawan ")}, darah ${laporan!.sesudah.join(" dan ")}`);
    setTimeout(() => main("lanjut", { ronde: laporan!.ronde }), 2_500);
  } else if (tipe === "ronde" || (tipe === "keadaan" && (isi as Pandangan).fase === "susun" && !(isi as Pandangan).siap[aku])) {
    const { k } = isi as Pandangan;
    if (rondeKata === k.ronde) return;
    rondeKata = k.ronde;
    const acak = acakDari(campur(k.seed, k.ronde, 90 + aku));
    const saya = k.pemain[aku]!;
    const kata = kataBot(bukaKamus().cari, saya.papan, TINGKAT[0], saya.dipakai, acak);
    // Kata bos dihitung laptop pemain mana pun yang lebih dulu.
    if (k.pemain[2]) main("bos", { ronde: k.ronde, kata: kataBot(bukaKamus().cari, k.pemain[2].papan, TINGKAT[1], k.pemain[2].dipakai, acakDari(campur(k.seed, k.ronde, 17))) });
    setTimeout(() => { if (rondeKata === k.ronde) main("kirim", { ronde: k.ronde, kata }); }, 3_000 + acak() * 7_000);
  }
}

/** Mengemudi dengan simulasi dan jaringan yang sama persis dengan pemain, termasuk item dan giliran jadi host. */
async function balap(s: Sesi) {
  const giliran = ++balapan;
  console.log("Bot balapan!");
  const waktu = () => (jam() - mulaiAt) / 1000;
  const r = new Balapan(DATA_PETA[bacaOpsi(s.opsi).peta]!, pesertaBareng(s.seed, s.opsi, aku, s.ikut.flatMap((v, k) => (v ? [{ kursi: k, nama: namaOrang[s.pemain[k] ?? -1] ?? "Teman", jurus: bacaBawaan(s.bawaan[k]!).jurus }] : []))), Math.max(0.1, -waktu()), s.seed);
  const saya = new Bareng(r, aku, (tipe, isi) => kirim({ t: "game", tipe, isi }), waktu);
  bareng = saya;
  saya.sudahMuat();
  const supir = new Supir(LAWAN[(1 + (nomor ?? 0)) % LAWAN.length]!, 1, acakDari(s.seed + aku));
  const p = saya.aku;
  let dicatat = false;
  while (giliran === balapan && diMesin && (sesi?.status === "countdown" || sesi?.status === "playing")) {
    for (let n = saya.kejar(); n > 0; n--)
      saya.langkah(r.waktu < 0.3 || p.total !== null ? { gas: 0, rem: false, belok: 0, drift: false } : { ...supir.putuskan(p.kart, r.jalur, 1 / 60, [], 0, false), item: p.sejakItem > 2, jurus: r.waktu > 25 });
    saya.kirimBerkala();
    if (p.total !== null && !dicatat) { dicatat = true; console.log(`Bot finish: ${(p.total / 1000).toFixed(2)} detik`); }
    await tidur(15);
  }
  if (bareng === saya) bareng = null;
}

async function jalanKe(x: number, y: number) {
  let arah: Arah = "bawah";
  posisi(arah, true);
  for (let i = 0; i < 90; i++) {
    const dx = x - pos.x;
    const dy = y - pos.y;
    const jarak = Math.hypot(dx, dy);
    if (jarak < 14) break;
    arah = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "kiri" : "kanan") : dy < 0 ? "atas" : "bawah";
    const langkah = LAJU * 0.09;
    const baru = geser(pos.x, pos.y, (dx / jarak) * langkah, (dy / jarak) * langkah);
    // Mentok di objek: geser ke samping supaya bisa memutar.
    if (Math.hypot(baru.x - pos.x, baru.y - pos.y) < 3) Object.assign(baru, geser(pos.x, pos.y, i % 40 < 20 ? langkah : -langkah, langkah * 0.4));
    pos = baru;
    posisi(arah, true);
    await tidur(90);
  }
  posisi(arah, false);
}

sambung();
setInterval(() => kirim({ t: "ping", c: Date.now() }), 4000);
for (;;) {
  await tidur(700 + Math.random() * 1500);
  if (!siap || diMesin) continue;
  if (langsungPuzzle) { diMesin = true; kirim({ t: "mesin", id: "puzzle" }); continue; }
  if (diajak && Date.now() > penuhSampai) {
    const o = OBJEK.find((x) => x.id === diajak);
    if (o) { await jalanKe(o.x + 60, o.y + o.berdiri.y); if (diajak === o.id) { diMesin = true; kirim({ t: "mesin", id: o.id }); console.log(`Bot masuk mesin ${o.id}.`); } }
    continue;
  }
  if (pasangan.ada && Math.random() < 0.55) await jalanKe(pasangan.x + (pos.x < pasangan.x ? -70 : 70), pasangan.y + 6);
  else { const o = OBJEK[Math.floor(Math.random() * OBJEK.length)]!; await jalanKe(o.x + o.berdiri.x, o.y + o.berdiri.y); }
}
