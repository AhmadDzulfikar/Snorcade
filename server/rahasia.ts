import rahasia from "virtual:rahasia";
import type { Env } from "./index";

/** Cookie tanda masuk: kode room, lalu tandanya. Room yang memeriksanya. */
const COOKIE = "kubah";
const UMUR = 12 * 3600;
const KEPALA = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
/** Sengaja sama persis untuk semua kegagalan, jadi orang luar tidak tahu ada apa di sana. */
const tidakAda = () => new Response("Tidak ada", { status: 404, headers: KEPALA });
const lokal = (h: string) => h === "localhost" || h === "127.0.0.1";

export const kueRahasia = (url: URL, room: string, tanda: string) => `${COOKIE}=${room}.${tanda}; Path=/rahasia; Max-Age=${UMUR}; HttpOnly; SameSite=Strict${lokal(url.hostname) ? "" : "; Secure"}`;

/** `/rahasia/foto` dan `/rahasia/info`. Alamat file aslinya tidak pernah keluar dari sini. */
export async function fileRahasia(request: Request, env: Env, url: URL, room: (kode: string) => { fetch(r: Request): Promise<Response> }, pola: RegExp): Promise<Response> {
  const apa = url.pathname === "/rahasia/foto" ? "foto" : url.pathname === "/rahasia/info" ? "info" : null;
  if (!apa || request.method !== "GET") return tidakAda();
  const kue = /(?:^|;\s*)kubah=([A-Z0-9]{6})\.([0-9a-f]{48})(?:;|$)/.exec(request.headers.get("Cookie") ?? "");
  if (!kue || !pola.test(kue[1]!)) return tidakAda();
  const r = await room(kue[1]!).fetch(new Request(`${url.origin}/kubah/tanda`, { headers: { "X-Kd-Tanda": kue[2]! } }));
  if (r.status !== 204) return tidakAda();
  const jenis = apa === "foto" ? "image/webp" : "application/json; charset=utf-8";
  if (rahasia.dev) {
    if (apa === "info") return new Response(rahasia.dev.info, { headers: { ...KEPALA, "Content-Type": jenis } });
    return rahasia.dev.foto ? new Response(Uint8Array.from(atob(rahasia.dev.foto), (c) => c.charCodeAt(0)), { headers: { ...KEPALA, "Content-Type": jenis } }) : tidakAda();
  }
  const f = await env.ASSETS.fetch(new Request(`${url.origin}/${rahasia.alamat[apa]}`));
  return f.ok ? new Response(f.body, { headers: { ...KEPALA, "Content-Type": jenis } }) : tidakAda();
}
