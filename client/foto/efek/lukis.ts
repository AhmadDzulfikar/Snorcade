import { C } from "../../art/svg";
import { keAdegan, type Orang } from "../adegan";
import { JALUR_HATI } from "../seni/alat";
import { AKSESORI } from "./aksesori";
import { type Aktif, arahAdegan, type Cium, type Gaya, hatiBertemu, kunciOrang, LAMA_JEJAK, LAMA_TERBANG, type PaketEfek, PUDAR, type SetengahHati, type Tembak, type Tokoh, tokohDari } from "./keadaan";

/** Paket efek satu laptop, beserta tempat orangnya di adegan. */
export interface MilikEfek { slot: number; paket: PaketEfek; orang: Orang; sumber: number }
export interface HasilEfek { belakang: boolean; depan: boolean; /** Orang yang garis luarnya menyala, dan seberapa kuat. */ nyala: Map<number, { kuat: number; warna: [number, number, number] }> }
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const acak = (n: number) => { let a = (n * 2654435761) >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >>> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; };
const T = 0.0085;
const jepit = (v: number) => Math.max(0, Math.min(1, v));
const HATI = new Path2D(JALUR_HATI);
const WARNA = [C.tomat, C.kunyit, C.mint, C.permen, "#5B8FD6"] as const;

function garis(c: Ctx, p: readonly (readonly [number, number])[], w: number, warna: string) {
  c.beginPath();
  p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.lineWidth = w;
  c.strokeStyle = warna;
  c.stroke();
}
function hati(c: Ctx, x: number, y: number, s: number, warna: string, putar = 0, alfa = 1, kilau = true) {
  if (s <= 0 || alfa <= 0) return;
  c.save();
  c.globalAlpha *= alfa;
  c.translate(x, y);
  c.rotate(putar);
  c.scale(s / 20, s / 20);
  c.lineWidth = Math.max(2, (T / s) * 20);
  c.strokeStyle = C.tinta;
  c.stroke(HATI);
  c.fillStyle = warna;
  c.fill(HATI);
  if (kilau) { c.lineWidth = 2.6; c.strokeStyle = "rgba(255,255,255,.75)"; c.beginPath(); c.arc(-9, -8, 5.5, Math.PI, Math.PI * 1.5); c.stroke(); }
  c.restore();
}
function bintang(c: Ctx, x: number, y: number, R: number, warna: string, putar: number, alfa = 1, n = 5, dalam = 0.48) {
  if (R <= 0 || alfa <= 0) return;
  c.save();
  c.globalAlpha *= alfa;
  c.translate(x, y);
  c.rotate(putar);
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2; const r = i % 2 ? R * dalam : R; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath();
  c.lineWidth = T;
  c.strokeStyle = C.tinta;
  c.stroke();
  c.fillStyle = warna;
  c.fill();
  c.restore();
}
/** Tulisan komik: miring, tebal, dan memantul saat muncul. */
function kata(c: Ctx, t: string, x: number, y: number, s: number, putar: number, warna: string, umur: number, alfa = 1) {
  const p = jepit(umur / 130);
  const k = p < 1 ? 0.4 + p * 0.85 : 1 + Math.max(0, 0.25 - (umur - 130) / 500);
  c.save();
  c.globalAlpha *= alfa;
  c.translate(x, y);
  c.rotate(putar);
  c.scale((s * k) / 100, (s * k) / 100);
  c.font = '400 100px "Lilita One", sans-serif';
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 26;
  c.strokeStyle = C.tinta;
  c.strokeText(t, 0, 0);
  c.fillStyle = warna;
  c.fillText(t, 0, 0);
  c.restore();
}

// ---- Petir ----
type P2 = [number, number];
/** Garis patah-patah: titik tengahnya digeser berulang kali, makin lama makin kecil. */
function patah(r: () => number, a: P2, b: P2, kasar: number, tingkat: number): P2[] {
  let p: P2[] = [a, b];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  const [nx, ny] = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  let g = L * kasar;
  for (let k = 0; k < tingkat; k++) {
    const q: P2[] = [p[0]!];
    for (let i = 1; i < p.length; i++) { const [m, n] = [p[i - 1]!, p[i]!]; const o = (r() * 2 - 1) * g; q.push([(m[0] + n[0]) / 2 + nx * o, (m[1] + n[1]) / 2 + ny * o], n); }
    p = q;
    g *= 0.56;
  }
  return p;
}
function petir(c: Ctx, x: number, y: number, dx: number, dy: number, e: Aktif, s: number, t: number, alfa: number) {
  const L = (e.p ?? 0.6) * Math.min(1, (t - e.t0) / 90 + 0.25);
  const kena = e.kena !== null && e.kena !== undefined;
  // Bentuknya berganti belasan kali per detik, jadi tidak pernah seperti gambar diam.
  const f = Math.floor(t / 62);
  const r = acak(e.id * 977 + f);
  const w = Math.max(0.012, Math.min(0.03, s * 0.16)) * (0.85 + r() * 0.3);
  const ujung: P2 = [x + dx * L + (kena ? 0 : -dy * (r() - 0.5) * L * 0.18), y + dy * L + (kena ? 0 : dx * (r() - 0.5) * L * 0.18)];
  const utama = patah(r, [x, y], ujung, 0.13, 5);
  const cabang: { p: P2[]; w: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const n = Math.floor((0.2 + r() * 0.62) * utama.length);
    const m = utama[n]!;
    const sudut = Math.atan2(dy, dx) + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.6);
    const l = L * (0.18 + r() * 0.24);
    cabang.push({ p: patah(r, m, [m[0] + Math.cos(sudut) * l, m[1] + Math.sin(sudut) * l], 0.16, 4), w: 0.5 });
  }
  c.save();
  c.globalAlpha *= alfa;
  c.lineCap = "round";
  c.lineJoin = "round";
  // Pendar lembut, lalu outline, warna, dan inti putih.
  for (const [k, warna] of [[4.6, "rgba(255,226,120,.22)"], [2.9, "rgba(255,226,120,.3)"]] as const) garis(c, utama, w * k, warna);
  for (const q of cabang) garis(c, q.p, w * q.w + T * 1.6, C.tinta);
  garis(c, utama, w + T * 1.9, C.tinta);
  for (const q of cabang) garis(c, q.p, w * q.w, C.kunyit);
  garis(c, utama, w, C.kunyit);
  garis(c, utama, w * 0.42, "#FFFDF0");
  for (const q of cabang) garis(c, q.p, w * q.w * 0.35, "#FFFDF0");
  // Percikan di ujung jari dan di titik kena.
  bintang(c, x, y, w * (1.7 + r() * 0.7), "#FFFDF0", r() * 6, 1, 6, 0.5);
  if (kena) {
    bintang(c, ujung[0], ujung[1], w * (3 + r() * 1.4), C.kunyit, r() * 6, 1, 8, 0.52);
    bintang(c, ujung[0], ujung[1], w * 1.6, "#FFFDF0", r() * 6, 1, 6, 0.5);
    for (let i = 0; i < 7; i++) { const a = r() * 6.28; const j = w * (3.4 + r() * 4); garis(c, [[ujung[0] + Math.cos(a) * j, ujung[1] + Math.sin(a) * j], [ujung[0] + Math.cos(a) * j * 1.35, ujung[1] + Math.sin(a) * j * 1.35]], w * 0.4, C.kunyit); }
  }
  // Tulisannya cuma muncul di awal, lalu berulang tiap beberapa detik.
  const siklus = (t - e.t0) % 1500;
  if (siklus < 760) { const q = Math.sign(dx) || 1; const h = Math.max(0.085, Math.min(0.16, s * 1.05)); kata(c, "ZAP!", x + dx * L * 0.42 - dy * h * 1.15 * q, y + dy * L * 0.42 + dx * h * 1.15 * q * (dx > 0 ? -1 : 1) - h * 0.25, h, (acak(e.id + Math.floor((t - e.t0) / 1500))() - 0.5) * 0.4, "#FFE27A", siklus, jepit((760 - siklus) / 160)); }
  c.restore();
}
/** Orang yang tersetrum: percikan kecil di sekelilingnya. */
function setrum(c: Ctx, q: Tokoh, t: number, alfa: number) {
  const r = acak(q.kunci * 131 + Math.floor(t / 80));
  c.save();
  c.globalAlpha *= alfa;
  c.lineCap = "round";
  c.lineJoin = "round";
  for (let i = 0; i < 8; i++) {
    const a = r() * 6.28;
    const [ex, ey] = i < 5 ? [Math.cos(a) * q.r * 1.25, Math.sin(a) * q.r * 1.5 - q.r * 0.1] : [Math.sign(Math.cos(a)) * q.r * (1.7 + r() * 0.4), q.r * (1.6 + r() * 1.6)];
    const p = patah(r, [q.x + ex, q.y + ey], [q.x + ex + Math.cos(a) * q.r * 0.5, q.y + ey + Math.sin(a) * q.r * 0.5], 0.3, 2);
    garis(c, p, T * 2.7, C.tinta);
    garis(c, p, T * 1.3, C.kunyit);
  }
  c.restore();
}

// ---- Pistol ----
/** Pistol mainan, menghadap ke kanan. Titik (0, 0) di telapak tangan, panjang kira-kira 100. */
const BENTUK_PISTOL = [
  ["M-20 -8H26V20Q26 26 20 26H8L4 58Q3 64 -4 64H-18Q-25 64 -24 57L-18 22z", C.permen],
  ["M-24 -30H52Q60 -30 60 -22V0Q60 8 52 8H-24Q-34 8 -34 -2V-20Q-34 -30 -24 -30z", C.mint],
  ["M60 -25H84V3H60z", "#F08A3C"], ["M84 -30H94V8H84z", C.kunyit], ["M-28 -40H-12V-30H-28z", C.tomat],
] as const;
function pistol(c: Ctx, x: number, y: number, dx: number, dy: number, s: number, t: number, e: Aktif, alfa: number) {
  const k = (s * 1.85) / 100;
  // Tiap tembakan pistolnya tersentak ke belakang.
  const u = (t - e.t0 - 60) % 300;
  const sentak = t - e.t0 > 60 ? Math.max(0, 1 - u / 130) : 0;
  const muncul = Math.min(1, (t - e.t0) / 120);
  c.save();
  c.globalAlpha *= alfa;
  c.translate(x - dx * s * (0.95 + sentak * 0.16), y - dy * s * (0.95 + sentak * 0.16));
  c.rotate(Math.atan2(dy, dx) * 1);
  if (dx < 0) c.scale(1, -1);
  c.rotate(-sentak * 0.16);
  c.scale(k * (0.6 + 0.4 * muncul), k * (0.6 + 0.4 * muncul));
  c.lineJoin = "round";
  c.lineWidth = Math.max(6, T / k * 1.1);
  c.strokeStyle = C.tinta;
  for (const [d, f] of BENTUK_PISTOL) { const p = new Path2D(d); c.stroke(p); c.fillStyle = f; c.fill(p); }
  c.lineWidth = 5;
  c.beginPath(); c.arc(8, 16, 11, 0, Math.PI); c.stroke();
  c.restore();
  c.save();
  c.globalAlpha *= alfa;
  bintang(c, x - dx * s * 0.72 + dy * s * 0.2 * (dx < 0 ? -1 : 1), y - dy * s * 0.72 - dx * s * 0.2 * (dx < 0 ? -1 : 1), s * 0.17, C.kunyit, t * 0.0012);
  if (sentak > 0.2) bintang(c, x + dx * s * 0.95, y + dy * s * 0.95, s * 0.42 * sentak, "#FFFDF0", t * 0.01, 1, 7, 0.5);
  c.restore();
}
function peluru(c: Ctx, e: Tembak, t: number) {
  const u = (t - e.t) / 1000;
  if (u < 0 || u > 1.4) return;
  const V = 1.75;
  let j = V * u;
  let [x, y] = [e.x + e.dx * j, e.y + e.dy * j];
  let alfa = jepit((1.25 - u) / 0.25);
  const R = Math.max(0.026, Math.min(0.06, e.s * 0.36));
  const r = acak(e.id);
  const warna = WARNA[Math.floor(r() * 4)]!;
  if (e.kena && j > e.kena[0]) {
    // Memantul: arah dicerminkan terhadap badan, lalu jatuh melengkung.
    const [d, nx, ny] = e.kena;
    const s = (j - d) / V;
    const dot = e.dx * nx + e.dy * ny;
    const [rx, ry] = [e.dx - 2 * dot * nx, e.dy - 2 * dot * ny];
    const [hx, hy] = [e.x + e.dx * d, e.y + e.dy * d];
    x = hx + (rx * 0.75 + nx * 0.35) * s;
    y = hy + (ry * 0.75 + ny * 0.35 - 0.35) * s + 1.5 * s * s;
    j = d;
    alfa = jepit((0.75 - s) / 0.25);
    if (s < 0.16) { bintang(c, hx, hy, R * (1.2 + s * 9), "#FFFDF0", r() * 6, 1 - s / 0.16, 8, 0.5); }
  } else if (u < 0.4) for (let i = 1; i < 4; i++) { const q = Math.max(0, j - i * R * 1.5); if (q > 0) { c.beginPath(); c.arc(e.x + e.dx * q, e.y + e.dy * q, R * (0.34 - i * 0.07), 0, 7); c.fillStyle = `rgba(255,253,246,${0.75 - i * 0.18})`; c.fill(); } }
  bintang(c, x, y, R, warna, u * 9 * (r() < 0.5 ? -1 : 1), alfa);
  if (u < 0.5) { const h = Math.max(0.055, Math.min(0.11, e.s * 0.7)); kata(c, "PEW!", e.x + e.dy * h * (e.dx < 0 ? -1.5 : 1.5) + e.dx * h * (0.6 + u), e.y - Math.abs(e.dx) * h * 1.5 - u * 0.12, h, (r() - 0.5) * 0.5, "#FFFDF6", t - e.t, jepit((0.5 - u) / 0.18)); }
}

// ---- Love ----
/** Hati naik di sekitar kepala. Separuhnya lewat di belakang orang. */
function love(b: Ctx, d: Ctx, e: Aktif, q: Tokoh, t: number, dekat: Tokoh | null, tokoh: readonly Tokoh[]) {
  const akhir = e.t1 ?? Infinity;
  const jumlah = dekat ? 2 : 1;
  for (let k = 0; k < jumlah; k++) {
    const jeda = dekat ? 150 : 210;
    const mulai = Math.max(0, Math.floor((t - e.t0 - 2400) / jeda));
    for (let i = mulai; e.t0 + i * jeda <= Math.min(t, akhir); i++) {
      const u = (t - e.t0 - i * jeda) / 2400;
      if (u < 0 || u >= 1) continue;
      const r = acak(e.id * 31 + i * 7 + k * 5003);
      const depan = r() < 0.45;
      // Dua orang yang berdekatan: tambahan hati keluar dari tengah-tengah mereka.
      const tengah = k === 1 && dekat !== null;
      const [cx, cy, R] = tengah ? [(q.x + dekat!.x) / 2, (q.y + dekat!.y) / 2 - q.r * 0.2, (q.r + dekat!.r) / 2] : [q.x, q.y, q.r];
      const sisi = r() * 2 - 1;
      const x0 = tengah ? sisi * R * 0.5 : Math.sign(sisi || 1) * R * (0.75 + Math.abs(sisi) * 0.95);
      const besar = R * (0.13 + r() * r() * 0.34) * (tengah ? 1.25 : 1);
      // Hati yang di tengah mulai dari atas kepala, supaya tidak menutupi muka yang berdempetan.
      const y = cy + R * (tengah ? -0.85 : 0.95) - u * R * (tengah ? 1.5 : 2.5 + r() * 0.9);
      const x = cx + x0 * (1 - u * 0.25) + Math.sin(u * 6 + r() * 6) * R * 0.16;
      const s = besar * Math.min(1, u * 7) * (1 + Math.sin(u * 14) * 0.05);
      // Hati yang jalurnya melewati muka siapa pun terbang di belakang, supaya mukanya tidak pernah tertutup.
      const lewatMuka = tokoh.some((z) => { for (let v = 0; v <= 1; v += 0.125) { const hx = cx + x0 * (1 - v * 0.25), hy = cy + R * (tengah ? -0.85 : 0.95) - v * R * (tengah ? 1.5 : 2.95); if (Math.hypot((hx - z.x) / (z.r * 0.86 + besar), (hy - z.y) / (z.r * 1.05 + besar)) < 1) return true; } return false; });
      hati(depan && !lewatMuka ? d : b, x, y, s, r() < 0.62 ? C.tomat : C.permen, Math.sin(u * 5 + i) * 0.28, jepit((1 - u) / 0.28));
    }
  }
}

// ---- Cium ----
/** Bibir penuh dan cekungannya, titik tengah (0, 0), lebar kira-kira 44. */
const BIBIR = new Path2D("M-22 0Q-13 -13 -6 -12Q-2 -12 0 -8Q2 -12 6 -12Q13 -13 22 0Q12 15 0 15T-22 0z");
const CELAH = new Path2D("M-19 0Q-8 -3 0 1Q8 -3 19 0Q8 5 0 4T-19 0z");
function bibir(c: Ctx, x: number, y: number, s: number, putar: number, alfa: number, jejak: boolean) {
  c.save();
  c.globalAlpha *= alfa;
  c.translate(x, y);
  c.rotate(putar);
  c.scale(s / 22, s / 22);
  if (!jejak) { c.lineJoin = "round"; c.lineWidth = Math.max(4, (T / s) * 40); c.strokeStyle = C.tinta; c.stroke(BIBIR); }
  c.fillStyle = "#D8324B";
  c.fill(BIBIR);
  if (jejak) {
    // Jejak lipstik: ada garis-garis kulit bibir yang tidak ikut menempel.
    c.globalCompositeOperation = "destination-out";
    c.fill(CELAH);
    c.lineWidth = 1.3;
    c.lineCap = "round";
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 5.2, -9 + Math.abs(i) * 1.6); c.lineTo(i * 5.6, -3); c.moveTo(i * 5, 6); c.lineTo(i * 4.4, 12 - Math.abs(i) * 1.8); c.stroke(); }
  } else { c.fillStyle = "#8E1F35"; c.fill(CELAH); c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 2.4; c.lineCap = "round"; c.beginPath(); c.moveTo(-9, 9); c.quadraticCurveTo(-3, 11, 3, 10); c.stroke(); }
  c.restore();
}
function cium(c: Ctx, jejakCtx: Ctx, e: Cium, tokoh: Tokoh[], t: number) {
  const u = (t - e.t) / LAMA_TERBANG;
  const q = e.ke === null ? undefined : tokoh.find((x) => x.kunci === e.ke);
  const pipi = (k: Tokoh): P2 => { const a = Math.cos(k.miring), b = Math.sin(k.miring); const [ox, oy] = [e.sisi * k.r * 0.46, k.r * 0.26]; return [k.x + ox * a - oy * b, k.y + ox * b + oy * a]; };
  const ke: P2 = q ? pipi(q) : [e.x + e.dx, e.y + e.dy];
  if (u >= 0 && u < 1) {
    const p = u * u * (3 - 2 * u);
    const di = (v: number): P2 => [e.x + (ke[0] - e.x) * v, e.y + (ke[1] - e.y) * v - Math.sin(v * Math.PI) * Math.max(0.06, Math.hypot(ke[0] - e.x, ke[1] - e.y) * 0.24)];
    const r = acak(e.id);
    for (let i = 5; i >= 1; i--) { const v = p - i * 0.085; if (v > 0) { const [x, y] = di(v); hati(c, x + (r() - 0.5) * e.s * 0.35, y + (r() - 0.5) * e.s * 0.35, e.s * (0.26 - i * 0.03), i % 2 ? C.permen : C.tomat, r() - 0.5, 1 - i * 0.14); } }
    const [x, y] = di(p);
    bibir(c, x, y, e.s * (0.3 + 0.1 * Math.sin(u * 9)) * Math.min(1, u * 6 + 0.3), (ke[0] > e.x ? -1 : 1) * 0.2 * Math.sin(u * 8), q ? 1 : jepit((1 - u) / 0.3), false);
  }
  const s = t - e.t - LAMA_TERBANG;
  if (q && s >= 0 && s < LAMA_JEJAK) {
    const [x, y] = ke;
    bibir(jejakCtx, x, y, q.r * 0.27, q.miring + e.sisi * -0.24, 0.9 * jepit((LAMA_JEJAK - s) / 500), true);
    if (s < 520) { const v = s / 520; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28 + e.id; hati(c, x + Math.cos(a) * q.r * (0.3 + v * 0.75), y + Math.sin(a) * q.r * (0.3 + v * 0.75), q.r * 0.16 * (1 - v * 0.5), i % 2 ? C.tomat : C.permen, a, 1 - v); } if (s < 420) kata(c, "MWAH!", x + e.sisi * q.r * 0.75, y - q.r * 0.62, Math.max(0.055, q.r * 0.36), e.sisi * -0.16, C.permen, s, jepit((420 - s) / 140)); }
  }
}

// ---- Efek tambahan ----
function konfeti(c: Ctx, e: Aktif, x: number, y: number, s: number, t: number) {
  const JEDA = 900;
  for (let n = Math.max(0, Math.floor((t - e.t0 - 1900) / JEDA)); e.t0 + n * JEDA <= Math.min(t, e.t1 ?? Infinity); n++) {
    const u = (t - e.t0 - n * JEDA) / 1000;
    if (u < 0 || u > 1.9) continue;
    const r = acak(e.id * 17 + n);
    if (u < 0.14) bintang(c, x, y, s * (0.4 + u * 5), "#FFFDF0", r() * 6, 1 - u / 0.14, 8, 0.5);
    for (let i = 0; i < 34; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.5;
      const v = 0.45 + r() * 0.75;
      const px = x + Math.cos(a) * v * (1 - Math.exp(-u * 2.6)) * 0.62, py = y + Math.sin(a) * v * (1 - Math.exp(-u * 2.6)) * 0.62 + 0.3 * u * u;
      const [w, h] = [0.022 + r() * 0.012, 0.013 + r() * 0.008];
      const putar = r() * 6 + u * (4 + r() * 8), balik = Math.cos(u * (7 + r() * 7) + i);
      c.save();
      c.globalAlpha *= jepit((1.9 - u) / 0.4);
      c.translate(px, py); c.rotate(putar); c.scale(1, Math.max(0.18, Math.abs(balik)));
      c.lineWidth = T * 0.8; c.strokeStyle = C.tinta; c.fillStyle = WARNA[i % 5]!;
      c.beginPath();
      if (i % 4 === 0) c.arc(0, 0, h * 0.75, 0, 7); else c.rect(-w / 2, -h / 2, w, h);
      c.stroke(); c.fill();
      c.restore();
    }
  }
}
function gelembung(b: Ctx, d: Ctx, e: Aktif, x: number, y: number, s: number, t: number) {
  const JEDA = 170;
  for (let i = Math.max(0, Math.floor((t - e.t0 - 2600) / JEDA)); e.t0 + i * JEDA <= Math.min(t, e.t1 ?? Infinity); i++) {
    const u = (t - e.t0 - i * JEDA) / 2600;
    if (u < 0 || u >= 1) continue;
    const r = acak(e.id * 13 + i);
    const c = r() < 0.7 ? d : b;
    const R = Math.max(0.012, s * (0.12 + r() * r() * 0.36)) * Math.min(1, u * 8);
    const px = x + (r() - 0.5) * s * 1.1 + Math.sin(u * 7 + r() * 6) * 0.045 * u * 3 + (r() - 0.5) * u * 0.42, py = y - u * (0.55 + r() * 0.4);
    const pecah = u > 0.93;
    c.save();
    c.globalAlpha *= pecah ? 1 - (u - 0.93) / 0.07 : 1;
    if (pecah) for (let k = 0; k < 6; k++) { const a = k * 1.05; garis(c, [[px + Math.cos(a) * R, py + Math.sin(a) * R], [px + Math.cos(a) * R * 1.4, py + Math.sin(a) * R * 1.4]], T * 0.8, C.tinta); } else {
      c.beginPath(); c.arc(px, py, R, 0, 7); c.fillStyle = "rgba(207,238,244,.42)"; c.fill(); c.lineWidth = T * 0.85; c.strokeStyle = C.tinta; c.stroke();
      c.beginPath(); c.arc(px, py, R * 0.72, Math.PI * 1.05, Math.PI * 1.5); c.lineWidth = R * 0.2; c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.95)"; c.stroke();
      c.beginPath(); c.arc(px + R * 0.45, py + R * 0.45, R * 0.12, 0, 7); c.fillStyle = "rgba(247,166,184,.9)"; c.fill();
    }
    c.restore();
  }
}
function putarBintang(b: Ctx, d: Ctx, e: Aktif, x: number, y: number, s: number, t: number, alfa: number) {
  const m = Math.min(1, (t - e.t0) / 260);
  for (let i = 0; i < 7; i++) {
    const a = t * 0.0036 + (i / 7) * 6.28;
    const c = Math.sin(a) < 0 ? b : d;
    bintang(c, x + Math.cos(a) * s * 1.7 * m, y - s * 0.25 + Math.sin(a) * s * 0.55 * m + Math.sin(t * 0.006 + i) * s * 0.1, s * (i % 2 ? 0.2 : 0.3) * (0.8 + 0.25 * Math.sin(a)) * m, i % 3 === 2 ? C.permen : C.kunyit, a * 1.4, alfa);
  }
  const k = (t % 900) / 900;
  bintang(d, x, y - s * 0.55, s * 0.34 * m * (1 + Math.sin(k * 6.28) * 0.12), C.kunyit, Math.sin(t * 0.004) * 0.3, alfa);
}
function saranghae(c: Ctx, e: Aktif, x: number, y: number, s: number, t: number, alfa: number) {
  const u = (t - e.t0) / 1000;
  const m = Math.min(1, u * 5);
  const denyut = 1 + 0.12 * Math.max(0, Math.sin(u * 7.5)) ** 3;
  hati(c, x, y - s * (0.62 + 0.08 * Math.sin(u * 3)), s * 0.62 * m * denyut, C.tomat, Math.sin(u * 2) * 0.08, alfa);
  for (let i = 0; i < 3; i++) { const v = (u * 0.7 + i / 3) % 1; hati(c, x + Math.sin(i * 2.4 + v * 5) * s * 0.5, y - s * (1.1 + v * 1.5), s * 0.17 * Math.sin(v * Math.PI), C.permen, 0, alfa); }
}
/** Efek yang memenuhi layar. */
const BESAR: ReadonlySet<string> = new Set(["petir", "konfeti", "gelembung", "bintang"]);
export const EFEK_BESAR_MAKS = 3;
/** Gambar semua efek dan aksesori. Hasilnya hanya bergantung pada paket dan jam, jadi dua laptop dan cetakannya sama. */
export function lukisEfek(k: { belakang: Ctx; depan: Ctx; kecilB: Ctx; kecilD: Ctx }, milik: MilikEfek[], t: number, aspek: number, gambar: (id: string) => CanvasImageSource | null): HasilEfek & { pixelB: boolean; pixelD: boolean } {
  const nyala: HasilEfek["nyala"] = new Map();
  const tokoh = milik.flatMap((m) => m.paket.kepala.flatMap((q, o) => (q ? [tokohDari(q, kunciOrang(m.slot, o), m.orang, m.sumber, aspek)] : [])));
  let [adaB, adaD, pB, pD] = [false, false, false, false];
  // Lapisan belakang hanya dipakai beberapa efek. Yang tidak dipakai tidak perlu dikirim ke GPU.
  const ctx = (g: Gaya, belakang = false): [Ctx, Ctx] => { adaD = true; if (belakang) adaB = true; if (g === "p") { pD = true; if (belakang) pB = true; return [k.kecilB, k.kecilD]; } return [k.belakang, k.depan]; };
  const setengah: SetengahHati[] = [];
  // Ramai-ramai: paling banyak tiga efek besar sekaligus, yang lebih dulu muncul. Hasilnya sama di semua laptop.
  if (milik.length > 2) {
    const besar = milik.flatMap((m) => m.paket.aktif.filter((e) => e.t1 === null && BESAR.has(e.j))).sort((a, b) => a.t0 - b.t0 || a.id - b.id);
    const lewat = new Set(besar.slice(EFEK_BESAR_MAKS).map((e) => e.id));
    if (lewat.size) milik = milik.map((m) => ({ ...m, paket: { ...m.paket, aktif: m.paket.aktif.filter((e) => !lewat.has(e.id)) } }));
  }
  // Aksesori dulu, supaya efek lewat di depannya.
  for (const m of milik) m.paket.aks.forEach((id, o) => {
    const q = tokoh.find((x) => x.kunci === kunciOrang(m.slot, o));
    const A = id && AKSESORI[id];
    const g = id && gambar(id);
    if (!q || !A || !g) return;
    const [, d] = ctx(m.paket.ag);
    d.save();
    d.translate(q.x, q.y);
    d.rotate(q.miring);
    const w = q.r * A.lebar;
    d.drawImage(g, -w / 2 + A.x * q.r, A.y * q.r - (w * A.h) / A.w * A.alas, w, (w * A.h) / A.w);
    d.restore();
  });
  // Jejak bibir menempel di pipi, di bawah efek lain.
  for (const m of milik) for (const e of m.paket.cium) { const [, d] = ctx(e.g); if (t - e.t > LAMA_TERBANG) cium(d, d, e, tokoh, t); }
  for (const m of milik) for (const e of m.paket.aktif) {
    const [b, d] = ctx(e.g, e.j === "love" || e.j === "gelembung" || e.j === "bintang");
    const alfa = e.t1 === null ? 1 : jepit(1 - (t - e.t1) / PUDAR);
    const [X, y] = keAdegan(m.orang, m.sumber, aspek, e.a[0], e.a[1]);
    const x = X - aspek / 2;
    const s = e.a[4] * m.orang.letak.z;
    const [dx, dy] = arahAdegan(m.orang, e.a[2], e.a[3]);
    const aku = kunciOrang(m.slot, e.o);
    if (e.j === "love") { const q = tokoh.find((z) => z.kunci === aku); if (q) { const l = tokoh.find((z) => z.kunci !== aku && Math.hypot(z.x - q.x, z.y - q.y) < (z.r + q.r) * 2.1 && milik.some((n) => n.paket.aktif.some((w) => w.j === "love" && w.t1 === null && kunciOrang(n.slot, w.o) === z.kunci))) ?? null; love(b, d, e, q, t, l && aku < l.kunci ? l : null, tokoh); } continue; }
    if (e.j === "konfeti") { konfeti(d, e, x, y, s, t); continue; }
    if (e.j === "gelembung") { gelembung(b, d, e, x, y, s, t); continue; }
    if (alfa <= 0) continue;
    if (e.j === "petir") {
      petir(d, x, y, dx, dy, e, s, t, alfa);
      if (e.kena !== null && e.kena !== undefined) { const q = tokoh.find((z) => z.kunci === e.kena); if (q) { setrum(d, q, t, alfa); nyala.set(e.kena, { kuat: alfa * (Math.floor(t / 70) % 2 ? 1 : 0.68), warna: [1, 0.88, 0.35] }); } }
    } else if (e.j === "pistol") pistol(d, x, y, dx, dy, s, t, e, alfa);
    else if (e.j === "bintang") putarBintang(b, d, e, x, y, s, t, alfa);
    else if (e.j === "saranghae") saranghae(d, e, x, y, s, t, alfa);
    else if (e.j === "berdua") { const [JX, jy] = keAdegan(m.orang, m.sumber, aspek, e.a[2], e.a[3]); setengah.push({ x, y, jx: JX - aspek / 2, jy, s, kunci: aku, e }); }
  }
  for (const m of milik) for (const e of m.paket.tembak) { const [, d] = ctx(e.g); peluru(d, e, t); if (e.kena) { const s = (t - e.t) / 1000 - e.kena[0] / 1.75; const q = m.paket.aktif.find((w) => w.j === "pistol" && w.o === e.o)?.kena; if (s >= 0 && s < 0.22 && q !== null && q !== undefined && !nyala.has(q)) nyala.set(q, { kuat: 0.8 * (1 - s / 0.22), warna: [1, 0.98, 0.9] }); } }
  for (const m of milik) for (const e of m.paket.cium) if (t - e.t <= LAMA_TERBANG) { const [, d] = ctx(e.g); cium(d, d, e, tokoh, t); }
  for (let i = 0; i < setengah.length; i++) {
    const a = setengah[i]!;
    const b = setengah.slice(i + 1).find((z) => z.kunci !== a.kunci && hatiBertemu(a, z));
    const [, d] = ctx(a.e.g);
    if (b) {
      const h = hatiBertemu(a, b)!;
      const u = (t - Math.max(a.e.t0, b.e.t0)) / 1000;
      const n = Math.min(1, u * 3);
      const besar = h.s * 2.3 * n * (1 + 0.07 * Math.max(0, Math.sin(u * 7)) ** 3);
      for (let q = 0; q < 12; q++) { const w = (q / 12) * 6.28 + t * 0.0008; garis(d, [[h.x + Math.cos(w) * besar * 1.35, h.y + Math.sin(w) * besar * 1.35], [h.x + Math.cos(w) * besar * 1.6, h.y + Math.sin(w) * besar * 1.6]], T * 1.6, C.kunyit); }
      hati(d, h.x, h.y, besar, C.tomat, Math.sin(u * 2) * 0.05);
      for (let q = 0; q < 5; q++) { const v = (u * 0.5 + q / 5) % 1; hati(d, h.x + Math.sin(q * 2.2 + v * 4) * besar * 1.1, h.y - besar * (0.5 + v * 1.9), besar * 0.2 * Math.sin(v * Math.PI), q % 2 ? C.permen : C.tomat); }
      setengah.splice(setengah.indexOf(b), 1);
    } else {
      // Belum ketemu pasangannya: setengah hati yang menunggu.
      const [cx, cy] = [(a.x + a.jx) / 2, (a.y + a.jy) / 2];
      hati(d, cx, cy, a.s * 0.5 * (1 + Math.sin(t * 0.006) * 0.06), C.permen, 0, 0.55);
    }
  }
  return { belakang: adaB, depan: adaD, nyala, pixelB: pB, pixelD: pD };
}
