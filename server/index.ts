import { DurableObject } from "cloudflare:workers";
import { type JawabanKode, POLA_KODE } from "../shared/room";
import { type Conn, RoomCore } from "./core";
import { kuotaHabis } from "../shared/kuota";
import { fileRahasia, kueRahasia } from "./rahasia";

export interface Env {
  ASSETS: Fetcher;
  ROOM: DurableObjectNamespace<Room>;
  /** Percobaan menebak kode, per alamat IP. Hitungan Cloudflare ini per lokasi dan tidak persis, jadi room juga menghitung sendiri. */
  BATAS_KODE: RateLimit;
  BATAS_SAMBUNG: RateLimit;
  /** Relay WebRTC untuk photobooth. Mati selama dua rahasia ini kosong. */
  TURN_KEY_ID?: string;
  TURN_KEY_API_TOKEN?: string;
}
/** Posisi keping puzzle dihapus setelah room kosong selama ini. */
const UMUR_PUZZLE = 24 * 3_600_000;
/** Kredensial TURN hanya berlaku satu jam. */
const UMUR_TURN = 3600;

/**
 * Satu room, satu Durable Object. Semua state di memori, kecuali posisi keping puzzle.
 * Sengaja memakai WebSocket biasa, bukan Hibernation: client mengirim ping tiap beberapa detik,
 * dan koneksi yang diam ditutup, jadi tidak pernah ada socket menganggur yang perlu ditidurkan.
 */
export class Room extends DurableObject<Env> {
  private core = new RoomCore(Date.now, (mesin, isi) => { if (mesin === "puzzle") this.simpan(isi); });
  private timer: ReturnType<typeof setTimeout> | null = null;
  private jatuhTempo = 0;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Satu-satunya yang pernah ditulis: posisi keping puzzle, supaya tidak hilang kalau server tertidur.
    void ctx.blockConcurrencyWhile(async () => { const p = await ctx.storage.get<Record<string, unknown>>("puzzle"); if (p) this.core.pulihkan("puzzle", p); });
  }
  private simpan(isi: unknown) {
    void this.ctx.storage.put("puzzle", isi);
    void this.ctx.storage.setAlarm(Date.now() + UMUR_PUZZLE);
  }
  /** Room sudah kosong seharian: posisi kepingnya dihapus. */
  override async alarm() {
    if (this.core.kosong) await this.ctx.storage.deleteAll(); else await this.ctx.storage.setAlarm(Date.now() + UMUR_PUZZLE);
  }

  override async fetch(request: Request): Promise<Response> {
    const jalur = new URL(request.url).pathname;
    if (jalur === "/turn") return this.turn(request.headers.get("X-Kd-Id") ?? "");
    if (jalur === "/ada") return jawab(this.core.cek(request.headers.get("X-Kd-Id") ?? ""));
    if (jalur === "/kubah/masuk") { const t = this.core.tukarTiket(request.headers.get("X-Kd-Tiket") ?? ""); return new Response(t, { status: t ? 200 : 403 }); }
    if (jalur === "/kubah/tanda") return new Response(null, { status: this.core.tandaSah(request.headers.get("X-Kd-Tanda") ?? "") ? 204 : 403 });
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();
    server.binaryType = "arraybuffer";
    const conn: Conn = server;
    this.core.buka(conn);
    server.addEventListener("message", (e) => { this.core.pesan(conn, e.data); this.jadwalkan(); });
    const tutup = () => { this.core.tutup(conn); this.jadwalkan(); };
    server.addEventListener("close", tutup);
    server.addEventListener("error", tutup);
    this.jadwalkan();
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Kredensial relay berumur pendek, hanya untuk pemain yang sedang ada di room ini. */
  private async turn(id: string): Promise<Response> {
    const { TURN_KEY_ID, TURN_KEY_API_TOKEN } = this.env;
    if (!TURN_KEY_ID || !TURN_KEY_API_TOKEN) return Response.json({ iceServers: [] }, { headers: { "Cache-Control": "no-store" } });
    if (!this.core.kenal(id)) return polos(403, "Bukan pemain room ini");
    try {
      const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${TURN_KEY_ID}/credentials/generate-ice-servers`, { method: "POST", headers: { Authorization: `Bearer ${TURN_KEY_API_TOKEN}`, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: UMUR_TURN }) });
      if (!r.ok) return Response.json({ iceServers: [] }, { headers: { "Cache-Control": "no-store" } });
      const { iceServers } = await r.json<{ iceServers: unknown }>();
      return Response.json({ iceServers }, { headers: { "Cache-Control": "no-store" } });
    } catch { return Response.json({ iceServers: [] }, { headers: { "Cache-Control": "no-store" } }); }
  }

  private siram: ReturnType<typeof setTimeout> | null = null;
  private jadwalkan() {
    // Paket posisi punya jamnya sendiri, karena harus tepat dalam hitungan milidetik.
    const s = this.siram === null ? this.core.siramLagi() : null;
    if (s !== null) this.siram = setTimeout(() => { this.siram = null; this.core.siram(); this.jadwalkan(); }, Math.max(4, s - Date.now()));
    const t = this.core.berikutnya();
    if (t === null || (this.timer !== null && this.jatuhTempo <= t)) return;
    if (this.timer !== null) clearTimeout(this.timer);
    this.jatuhTempo = t;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.core.detak();
      this.jadwalkan();
    }, Math.max(250, t - Date.now()));
  }
}

/** Jawabannya hanya satu kata: ada, penuh, tidak ada, atau sering. */
const jawab = (status: JawabanKode) => Response.json({ status }, { status: status === "sering" ? 429 : status === "kuota" ? 503 : 200, headers: { "Cache-Control": "no-store" } });
/** Jatah gratis habis bukan galat biasa: layarnya harus bisa bilang kapan boleh balik. */
const saatKuotaHabis = (e: unknown) => { if (kuotaHabis(e)) return jawab("kuota"); throw e; };
/** Di mode tes semua browser memakai IP yang sama, jadi dihitung per pemain. */
const asal = (r: Request) => (import.meta.env.MODE === "uji" ? r.headers.get("X-Kd-Id") ?? new URL(r.url).searchParams.get("room") : r.headers.get("CF-Connecting-IP")) ?? "lokal";
const polos = (status: number, teks: string) => new Response(teks, { status, headers: { "Cache-Control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const room = (k: string) => env.ROOM.getByName(k, { locationHint: "apac-se" });
    if (url.pathname.startsWith("/rahasia/")) return fileRahasia(request, env, url, room, POLA_KODE);
    // Tiket dari dalam Kubah Laut ditukar dengan cookie. Tiketnya sekali pakai dan hanya dikirim lewat WebSocket.
    if (url.pathname === "/api/kubah/masuk") {
      const kode = url.searchParams.get("room") ?? "";
      const tiket = request.headers.get("X-Kd-Tiket") ?? "";
      if (request.method !== "POST" || request.headers.get("Origin") !== url.origin || !POLA_KODE.test(kode) || !/^[0-9a-f]{48}$/.test(tiket)) return polos(403, "Tidak boleh");
      const r = await room(kode).fetch(new Request(`${url.origin}/kubah/masuk`, { headers: { "X-Kd-Tiket": tiket } }));
      if (!r.ok) return polos(403, "Tidak boleh");
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", "Set-Cookie": kueRahasia(url, kode, await r.text()) } });
    }
    if (url.pathname === "/turn" || url.pathname === "/ada") {
      const kode = url.searchParams.get("room") ?? "";
      // Permintaan dari halaman sendiri: browser mengisi Sec-Fetch-Site, dan situs lain tidak bisa memalsukannya.
      if (request.method !== "GET" || request.headers.get("Sec-Fetch-Site") !== "same-origin" || !POLA_KODE.test(kode)) return polos(403, "Tidak boleh");
      if (url.pathname === "/ada" && !(await env.BATAS_KODE.limit({ key: asal(request) })).success) return jawab("sering");
      return room(kode).fetch(request).catch(saatKuotaHabis);
    }
    if (url.pathname !== "/ws") return env.ASSETS.fetch(request);
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return polos(426, "Harus WebSocket");
    if (request.headers.get("Origin") !== url.origin) return polos(403, "Origin tidak cocok");
    const kode = url.searchParams.get("room") ?? "";
    if (!POLA_KODE.test(kode)) return polos(400, "Kode room tidak sah");
    // Menyambung langsung juga membocorkan ada tidaknya room, jadi ikut dibatasi. Lebih longgar, karena koneksi yang putus mencoba berkali-kali.
    if (!(await env.BATAS_SAMBUNG.limit({ key: asal(request) })).success) return polos(429, "Terlalu sering");
    return room(kode).fetch(request).catch(saatKuotaHabis);
  },
} satisfies ExportedHandler<Env>;
