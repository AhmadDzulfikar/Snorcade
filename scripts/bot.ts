/**
 * Pemain palsu untuk mengetes sendirian.
 *   npm run bot                       bikin room baru di server lokal
 *   npm run bot -- KODE_ATAU_LINK     masuk ke room yang ada
 */
import { lookAcak } from "../shared/look";
import { type Arah, type ClientMsg, PROTOCOL_VERSION, type ServerMsg, type SlotId } from "../shared/protocol";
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
    console.log(`Bot masuk room. Buka: ${link.origin}/?room=${room}`);
  } else if (m.t === "pemain") Object.assign(pasangan, m.p ? { x: m.p.x, y: m.p.y, ada: m.p.online } : { ada: false });
  else if (m.t === "gerak") Object.assign(pasangan, { x: m.x, y: m.y });
  else if (m.t === "tolak") { console.log(`Ditolak: ${m.alasan}`); process.exit(1); }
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
  if (!siap) continue;
  if (pasangan.ada && Math.random() < 0.55) await jalanKe(pasangan.x + (pos.x < pasangan.x ? -70 : 70), pasangan.y + 6);
  else { const o = OBJEK[Math.floor(Math.random() * OBJEK.length)]!; await jalanKe(o.x + o.berdiri.x, o.y + o.berdiri.y); }
}
