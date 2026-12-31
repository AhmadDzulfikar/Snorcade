import type { Page } from "@playwright/test";
import { type Look, lookAcak } from "../../shared/look";
import { type ClientMsg, type Pid, PROTOCOL_VERSION, type ServerMsg } from "../../shared/protocol";
import { idRahasiaBaru, kodeBaru } from "../../shared/room";
import { OBJEK } from "../../shared/world";

export const kodeAcak = () => kodeBaru();

/** Orang yang masuk room tanpa browser, untuk mengisi room sampai lima orang dengan ringan. */
export class Tamu {
  kamu: Pid | null = null;
  tolak: string | null = null;
  readonly masuk: ServerMsg[] = [];
  private ws: WebSocket;
  private ping: ReturnType<typeof setInterval>;
  private constructor(room: string, readonly nama: string, readonly id = idRahasiaBaru(), look?: Look) {
    const Ctor = WebSocket as unknown as new (u: string, o: { headers: Record<string, string> }) => WebSocket;
    this.ws = new Ctor(`ws://localhost:4173/ws?room=${room}`, { headers: { Origin: "http://localhost:4173", "X-Kd-Id": this.id } });
    this.ws.onopen = () => this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: this.id, profile: { name: nama, look: look ?? lookAcak("cewek", () => (nama.length * 0.13) % 1) } });
    this.ws.onmessage = (e) => { if (typeof e.data !== "string") return; const m = JSON.parse(String(e.data)) as ServerMsg; this.masuk.push(m); if (m.t === "halo") this.kamu = m.kamu; if (m.t === "tolak") this.tolak = m.alasan; };
    this.ping = setInterval(() => this.kirim({ t: "ping", c: Date.now() }), 3000);
  }
  static async baru(room: string, nama: string, id?: string, look?: Look) {
    const t = new Tamu(room, nama, id, look);
    for (let i = 0; i < 200 && t.kamu === null && t.tolak === null; i++) await new Promise((ok) => setTimeout(ok, 25));
    return t;
  }
  kirim(m: ClientMsg) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  dapat<T extends ServerMsg["t"]>(t: T) { return this.masuk.filter((m): m is Extract<ServerMsg, { t: T }> => m.t === t); }
  pergi() { clearInterval(this.ping); this.kirim({ t: "keluar" }); this.ws.close(); }
}
/** Berdiri tepat di depan sebuah benda di lobby. */
export async function berdiriDi(page: Page, id: string) {
  const o = OBJEK.find((x) => x.id === id)!;
  await page.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [o.x + o.berdiri.x, o.y + o.berdiri.y]);
}
/** Petunjuk cara main muncul penuh pertama kali. Tes yang tidak memeriksanya melewatinya. */
export const lewatiCara = (page: Page) => page.addInitScript(() => { try { for (const id of ["balap", "kata"]) localStorage.setItem(`kd.cara.${id}`, "1"); } catch { /* about:blank tidak punya localStorage */ } });
