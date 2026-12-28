/**
 * Pasangan palsu untuk mengetes sendirian.
 *   npm run bot                       bikin room baru di server lokal
 *   npm run bot -- KODE_ATAU_LINK     masuk ke room yang ada
 * Dia jalan-jalan, ikut masuk mesin, memasukkan koin, dan balapan sampai finish.
 */
import { Balapan } from "../shared/balap/balapan";
import { bacaOpsi, PETA_BERDUA } from "../shared/balap/lintasan";
import { acakDari, LAWAN, Supir } from "../shared/balap/supir";
import { lookAcak } from "../shared/look";
import { type Arah, type ClientMsg, PROTOCOL_VERSION, type ServerMsg, type Sesi, type SlotId } from "../shared/protocol";
import { idRahasiaBaru, kodeBaru, POLA_KODE } from "../shared/room";
import { geser, MUNCUL, OBJEK } from "../shared/world";

const arg = process.argv.slice(2).find((a) => !a.startsWith("-")) ?? "";
const link = /^https?:/.test(arg) ? new URL(arg) : new URL(`http://localhost:5173/?room=${arg.toUpperCase() || kodeBaru()}`);
const room = link.searchParams.get("room") ?? "";
if (!POLA_KODE.test(room)) { console.error("Kode room tidak sah. Contoh: npm run bot -- ABCDEFGH23"); process.exit(1); }

const LAJU = 200;
const id = idRahasiaBaru();
const profile = { name: "Bot Tahu", look: lookAcak(Math.random() < 0.5 ? "cowok" : "cewek") };
const tidur = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ws: WebSocket;
let siap = false;
let pos: { x: number; y: number } = { ...MUNCUL[1] };
const pasangan = { x: 0, y: 0, ada: false };
let aku: SlotId = 1;
let offset = 0;
let sesi: Sesi | null = null;
/** Mesin tempat pasangan menunggu berdua. */
let diajak: string | null = null;
let diMesin = false;
let balapan = 0;
const jam = () => Date.now() + offset;

const kirim = (m: ClientMsg) => { if (siap || m.t === "hello") ws.send(JSON.stringify(m)); };
const posisi = (arah: Arah, jalan: boolean) => kirim({ t: "gerak", x: Math.round(pos.x), y: Math.round(pos.y), arah, jalan, at: Math.round(performance.now()) });

function sambung() {
  // WebSocket bawaan Node menerima headers, walau tipe standarnya tidak mencantumkan itu.
  const Ctor = WebSocket as unknown as new (u: string, o: { headers: Record<string, string> }) => WebSocket;
  ws = new Ctor(`${link.origin.replace(/^http/, "ws")}/ws?room=${room}`, { headers: { Origin: link.origin } });
  ws.onopen = () => kirim({ t: "hello", v: PROTOCOL_VERSION, id, profile });
  ws.onmessage = (e) => terima(JSON.parse(String(e.data)) as ServerMsg);
  ws.onerror = () => {};
  ws.onclose = () => { siap = false; console.log("Putus, coba lagi..."); setTimeout(sambung, 1500); };
}
function terima(m: ServerMsg) {
  if (m.t === "halo") {
    siap = true;
    aku = m.kamu;
    pos = { x: m.pemain[aku]!.x, y: m.pemain[aku]!.y };
    const p = m.pemain[aku === 0 ? 1 : 0];
    Object.assign(pasangan, p ? { x: p.x, y: p.y, ada: true } : { ada: false });
    offset = m.now - Date.now();
    diMesin = m.pemain[aku]!.mesin !== null;
    diajak = p && !p.solo ? p.mesin : null;
    console.log(`Bot masuk room. Buka: ${link.origin}/?room=${room}`);
  } else if (m.t === "pemain") Object.assign(pasangan, m.p ? { x: m.p.x, y: m.p.y, ada: m.p.online } : { ada: false });
  else if (m.t === "gerak") Object.assign(pasangan, { x: m.x, y: m.y });
  else if (m.t === "mesin" && m.slot !== aku) {
    diajak = m.solo ? null : m.id;
    // Ditinggal pasangan: ikut keluar, kecuali sedang balapan.
    if (m.id === null && diMesin && sesi?.status !== "playing") keluarMesin();
  } else if (m.t === "sesi") void ikutSesi(m.sesi);
  else if (m.t === "gandengan" && m.ajakan !== null && m.ajakan !== aku) setTimeout(() => kirim({ t: "gandeng", aksi: "mau" }), 900);
  else if (m.t === "tolak") { console.log(`Ditolak: ${m.alasan}`); process.exit(1); }
}

function keluarMesin() { diMesin = false; kirim({ t: "mesin", id: null }); }

async function ikutSesi(s: Sesi) {
  const tadi = sesi?.status;
  sesi = s;
  if (!diMesin) return;
  if (s.status === "waiting" && !s.siap[aku]) {
    await tidur(1200);
    if (sesi === s && diMesin) { kirim({ t: "siap", v: true, bawaan: 4 }); console.log("Koin bot masuk."); }
  } else if (s.status === "countdown" && tadi !== "countdown") void balap(s);
  else if (s.status === "result") console.log("Balapan selesai.");
}

/** Mengemudi dengan simulasi yang sama dengan pemain, lalu mengirim posisinya 15 kali per detik. */
async function balap(s: Sesi) {
  const giliran = ++balapan;
  console.log("Bot balapan!");
  const saya = { id: "aku", nama: profile.name, manusia: true, lokal: true };
  const dia = { id: "dia", nama: "", manusia: true, lokal: false };
  const r = new Balapan(PETA_BERDUA[bacaOpsi(s.opsi).peta]!, aku === 0 ? [saya, dia] : [dia, saya], (s.mulaiAt - jam()) / 1000);
  const p = r.peserta.find((x) => x.id === "aku")!;
  const supir = new Supir(LAWAN[1]!, 1, acakDari(s.seed));
  let kirimTerakhir = 0;
  while (giliran === balapan && diMesin && p.total === null && (sesi?.status === "countdown" || sesi?.status === "playing")) {
    while (r.waktu < (jam() - s.mulaiAt) / 1000 && p.total === null)
      r.langkah(new Map([["aku", r.waktu < 0.3 ? { gas: 0, rem: false, belok: 0, drift: false } : supir.putuskan(p.kart, r.jalur, 1 / 60, [], 0, false)]]));
    if (Date.now() - kirimTerakhir >= 66) {
      kirimTerakhir = Date.now();
      const k = p.kart;
      const b = (n: number) => Math.round(n * 1000) / 1000;
      kirim({ t: "game", tipe: "pos", isi: { at: Math.round(jam()), x: b(k.x), z: b(k.z), a: b(Math.atan2(Math.sin(k.arah), Math.cos(k.arah))), vx: b(k.vx), vz: b(k.vz), d: k.drift, b: k.boost > 0, c: p.cek } });
    }
    await tidur(15);
  }
  if (p.total !== null) { kirim({ t: "game", tipe: "finish", isi: { lap: p.lap } }); console.log(`Bot finish: ${(p.total / 1000).toFixed(2)} detik`); }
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
  if (diajak) {
    const o = OBJEK.find((x) => x.id === diajak);
    if (o) { await jalanKe(o.x + 60, o.y + o.berdiri.y); if (diajak === o.id) { diMesin = true; kirim({ t: "mesin", id: o.id }); console.log(`Bot masuk mesin ${o.id}.`); } }
    continue;
  }
  if (pasangan.ada && Math.random() < 0.55) await jalanKe(pasangan.x + (pos.x < pasangan.x ? -70 : 70), pasangan.y + 6);
  else { const o = OBJEK[Math.floor(Math.random() * OBJEK.length)]!; await jalanKe(o.x + o.berdiri.x, o.y + o.berdiri.y); }
}
