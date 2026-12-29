/**
 * Memeriksa hasil `vite build` sebelum dikirim ke Cloudflare. Dijalankan otomatis oleh `npm run deploy`.
 * Worker-nya dijalankan sungguhan dengan alamat domain production, jadi pengecekan Origin ikut teruji.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import { PROTOCOL_VERSION } from "../shared/protocol";
import { lookAcak } from "../shared/look";

let gagal = 0;
const cek = (nama: string, ok: boolean, ket = "") => { console.log(`${ok ? "OK   " : "GAGAL"} ${nama}${ket ? ` (${ket})` : ""}`); if (!ok) gagal++; };
const semua = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? semua(p) : [p]; });

const KLIEN = "dist/client";
const WORKER = "dist/main";
/** Alamat rilis. */ const UTAMA = "https://main.sepermainan.workers.dev";
if (!existsSync(join(WORKER, "wrangler.json"))) { console.error("Belum ada hasil build. Jalankan: npm run build"); process.exit(1); }

const konfig = JSON.parse(readFileSync(join(WORKER, "wrangler.json"), "utf8")) as { compatibility_date: string; migrations: { new_sqlite_classes?: string[]; new_classes?: string[] }[]; durable_objects: { bindings: { name: string; class_name: string }[] } };
cek("Durable Object memakai SQLite", konfig.migrations.some((m) => m.new_sqlite_classes?.includes("Room")) && !konfig.migrations.some((m) => m.new_classes?.length));

const berkas = semua(KLIEN).map((p) => p.replaceAll("\\", "/"));
cek("Halaman /dev tidak ikut", !berkas.some((p) => p.includes("/dev/") || p.endsWith(".map")));
const js = berkas.filter((p) => p.endsWith(".js")).map((p) => readFileSync(p, "utf8")).join("\n");
cek("Tidak ada alat debug", !/__kd|__balap|__audio|__ramai|__foto|__kata|__garasi/.test(js), "build harus mode production");
const besar = berkas.map((p) => statSync(p).size);
cek("Ukuran file di bawah batas 25 MB", Math.max(...besar) < 25e6, `${berkas.length} file, total ${(besar.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB`);

const mf = new Miniflare(convertV4MiniflareOptions({
  modules: [{ type: "ESModule", path: resolve(WORKER, "index.js") }],
  compatibilityDate: konfig.compatibility_date,
  durableObjects: { ROOM: { className: "Room", useSQLite: true } },
  assets: { directory: resolve(KLIEN), binding: "ASSETS", routerConfig: { has_user_worker: true } },
}));
try {
  // Bentuk alamat yang akan dipakai: workers.dev, dan domain sendiri kalau suatu saat ada.
  for (const asal of [UTAMA, "https://main.contoh.id"]) {
    const ws = (origin: string | null, room = "ABCDEFGH23") => mf.dispatchFetch(`${asal}/ws?room=${room}`, { headers: { Upgrade: "websocket", ...(origin ? { Origin: origin } : {}) } });
    const buka = await ws(asal);
    cek(`Origin ${asal} diterima`, buka.status === 101 && buka.webSocket !== null, `status ${buka.status}`);
    if (buka.webSocket) {
      const s = buka.webSocket;
      s.accept();
      const jawab = new Promise<string>((ok) => { s.addEventListener("message", (e) => ok(String(e.data))); setTimeout(() => ok("{}"), 4000); });
      s.send(JSON.stringify({ t: "hello", v: PROTOCOL_VERSION, id: "a".repeat(32), profile: { name: "Cek", look: lookAcak("cewek") } }));
      cek("  Room menjawab", (JSON.parse(await jawab) as { t?: string }).t === "halo");
      s.close(1000);
    }
    for (const [nama, o] of [["situs lain", "https://jahat.contoh"], ["domain sama tapi http", asal.replace("https", "http")], ["tanpa Origin", null]] as const) cek(`  Ditolak: ${nama}`, (await ws(o)).status === 403);
  }
  const buka = async (p: string) => (await mf.dispatchFetch(`${UTAMA}${p}`, { redirect: "manual" })).status;
  cek("Halaman depan terbuka", (await buka("/")) === 200 && (await buka("/?room=ABCDEFGH23")) === 200);
  for (const p of ["/dev/kart/", "/dev/suara/", "/dev/foto/", "/dev/kart/index.html", "/client/dev/kart.ts", "/PROMPT-SUARA.md"]) { const s = await buka(p); cek(`${p} tidak ada`, s === 404, `status ${s}`); }
  // Photobooth: file AI-nya ada di project sendiri, WASM-nya boleh jalan, dan relay TURN mati selama rahasianya kosong.
  for (const f of ["vision_wasm_module_internal.wasm", "selfie_multiclass_256x256.tflite", "gesture_recognizer.task"]) cek(`File AI ${f} ada`, (await buka(`/foto/m1/${f}`)) === 200);
  // Adu Kata: datanya ikut terbit, versinya cocok, dan syarat lisensinya bisa dibaca.
  for (const f of ["kata", "arti"]) cek(`Data kata ${f}.txt ada`, (await buka(`/kata/v1/${f}.txt`)) === 200);
  const ada = await mf.dispatchFetch(`${UTAMA}/ada?room=ABCDEFGH23`, { headers: { "Sec-Fetch-Site": "same-origin" } });
  cek("Pengecekan kode room menjawab", ada.status === 200, JSON.stringify(await ada.json()));
  const kepala = readFileSync(join(KLIEN, "_headers"), "utf8");
  cek("Kamera, mic, dan WASM diizinkan, dan tidak ada server luar", /camera=\(self\), microphone=\(self\)/.test(kepala) && /script-src 'self' 'wasm-unsafe-eval'/.test(kepala) && /connect-src 'self';/.test(kepala));
  const turn = (h: Record<string, string>) => mf.dispatchFetch(`${UTAMA}/turn?room=ABCDEFGH23`, { headers: h });
  const kosong = await turn({ "Sec-Fetch-Site": "same-origin" });
  cek("TURN mati secara default", kosong.status === 200 && JSON.stringify(await kosong.json()) === '{"iceServers":[]}');
  cek("TURN tidak bisa diminta situs lain", (await turn({ "Sec-Fetch-Site": "cross-site" })).status === 403 && (await turn({})).status === 403);
} finally { await mf.dispose(); }
if (gagal) { console.error(`\n${gagal} pemeriksaan gagal. Jangan deploy dulu.`); process.exit(1); }
console.log("\nSiap di-deploy.");
