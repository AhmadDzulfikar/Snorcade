import { DurableObject } from "cloudflare:workers";
import { POLA_KODE } from "../shared/room";
import { type Conn, RoomCore } from "./core";

export interface Env {
  ASSETS: Fetcher;
  ROOM: DurableObjectNamespace<Room>;
}

/**
 * Satu room, satu Durable Object, semua state di memori.
 * Sengaja memakai WebSocket biasa, bukan Hibernation: client mengirim ping tiap beberapa detik,
 * dan koneksi yang diam ditutup, jadi tidak pernah ada socket menganggur yang perlu ditidurkan.
 */
export class Room extends DurableObject<Env> {
  private core = new RoomCore();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private jatuhTempo = 0;

  override async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    server.accept();
    const conn: Conn = server;
    this.core.buka(conn);
    server.addEventListener("message", (e) => { this.core.pesan(conn, e.data); this.jadwalkan(); });
    const tutup = () => { this.core.tutup(conn); this.jadwalkan(); };
    server.addEventListener("close", tutup);
    server.addEventListener("error", tutup);
    this.jadwalkan();
    return new Response(null, { status: 101, webSocket: client });
  }

  private jadwalkan() {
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

const polos = (status: number, teks: string) => new Response(teks, { status, headers: { "Cache-Control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/ws") return env.ASSETS.fetch(request);
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return polos(426, "Harus WebSocket");
    if (request.headers.get("Origin") !== url.origin) return polos(403, "Origin tidak cocok");
    const kode = url.searchParams.get("room") ?? "";
    if (!POLA_KODE.test(kode)) return polos(400, "Kode room tidak sah");
    return env.ROOM.getByName(kode, { locationHint: "apac-se" }).fetch(request);
  },
} satisfies ExportedHandler<Env>;
