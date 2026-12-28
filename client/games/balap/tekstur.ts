import * as THREE from "three";
import { acakDari } from "../../../shared/balap/supir";
import type { Medan } from "../../../shared/balap/lintasan";

/** Tekstur jalan digambar sendiri di canvas. Sumbu X melintang jalan (0 sampai 1), sumbu Y searah jalan dan berulang. */
const N = 512;
type Lukis = (c: CanvasRenderingContext2D, r: () => number) => void;
const isi = (c: CanvasRenderingContext2D, w: string) => { c.fillStyle = w; c.fillRect(0, 0, N, N); };
/** Bercak yang bersambung di atas dan bawah. */
function bercak(c: CanvasRenderingContext2D, r: () => number, n: number, warna: string[], min: number, maks: number, alpha: number, pipih = 1) {
  c.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const [x, y, s] = [r() * N, r() * N, min + r() * (maks - min)];
    c.fillStyle = warna[Math.floor(r() * warna.length)]!;
    for (const o of [-N, 0, N]) { c.beginPath(); c.ellipse(x, y + o, s, s * pipih, r() * 0.4, 0, 7); c.fill(); }
  }
  c.globalAlpha = 1;
}
/** Dua pasang bekas ban yang sedikit berkelok. */
function bekasBan(c: CanvasRenderingContext2D, warna: string, alpha: number, pusat: number[], pola: boolean) {
  for (const p of pusat) for (const s of [-0.052, 0.052]) {
    const x = (y: number) => (p + s) * N + Math.sin((y / N) * Math.PI * 2 + p * 9) * 9;
    c.strokeStyle = warna;
    c.globalAlpha = alpha;
    c.lineWidth = 17;
    c.beginPath();
    for (let y = -20; y <= N + 20; y += 16) c.lineTo(x(y), y);
    c.stroke();
    if (!pola) continue;
    c.globalAlpha = alpha * 1.1;
    c.lineWidth = 4;
    for (let y = 0; y < N; y += 16) { c.beginPath(); c.moveTo(x(y) - 8, y); c.lineTo(x(y), y + 7); c.lineTo(x(y) + 8, y); c.stroke(); }
  }
  c.globalAlpha = 1;
}
const LUKIS: Partial<Record<Medan, Lukis>> = {
  pasir(c, r) {
    isi(c, "#E8C894");
    // Tengah jalan lebih padat dan gelap, pinggirnya pasir muda.
    const g = c.createLinearGradient(0, 0, N, 0);
    g.addColorStop(0, "#F7E0B2"); g.addColorStop(0.1, "#EBCD98"); g.addColorStop(0.5, "#D6B07A"); g.addColorStop(0.9, "#EBCD98"); g.addColorStop(1, "#F7E0B2");
    c.fillStyle = g; c.fillRect(0, 0, N, N);
    bercak(c, r, 90, ["#F5DDAE", "#CBA26C", "#E2C08A"], 10, 34, 0.26, 0.55);
    // Riak pasir halus melintang.
    c.strokeStyle = "#C59B66"; c.lineWidth = 3; c.globalAlpha = 0.2;
    for (let y = 8; y < N; y += 32) { c.beginPath(); for (let x = 0; x <= N; x += 16) c.lineTo(x, y + Math.sin(x * 0.035 + y) * 7); c.stroke(); }
    c.globalAlpha = 1;
    bekasBan(c, "#A87A4B", 0.36, [0.3, 0.69, 0.5], true);
    bercak(c, r, 260, ["#FFF1CF", "#B98A55"], 1.2, 3, 0.6);
  },
  kayu(c, r) {
    for (let i = 0; i < 16; i++) {
      const y = i * 32;
      c.fillStyle = ["#C68A50", "#B97C45", "#CF9660", "#BE8249"][i % 4]!;
      c.fillRect(0, y, N, 32);
      c.globalAlpha = 0.28; c.strokeStyle = "#8A5A33"; c.lineWidth = 2;
      for (let k = 0; k < 3; k++) { c.beginPath(); const o = y + 6 + k * 9; for (let x = 0; x <= N; x += 32) c.lineTo(x, o + Math.sin(x * 0.02 + i * 2 + k) * 2.4); c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = "#6E4526"; c.fillRect(0, y, N, 4);
      c.fillStyle = "#E0AE78"; c.fillRect(0, y + 4, N, 2.5);
      c.fillStyle = "#5C3A20"; for (const x of [22, 40, N - 40, N - 22]) { c.beginPath(); c.arc(x, y + 17, 3.2, 0, 7); c.fill(); }
      if (r() < 0.3) { c.fillStyle = "#6E4526"; c.fillRect(80 + r() * 350, y, 4, 32); }
    }
  },
  tanah(c, r) {
    const g = c.createLinearGradient(0, 0, N, 0);
    g.addColorStop(0, "#8E7347"); g.addColorStop(0.12, "#A47A4C"); g.addColorStop(0.5, "#95683F"); g.addColorStop(0.88, "#A47A4C"); g.addColorStop(1, "#8E7347");
    c.fillStyle = g; c.fillRect(0, 0, N, N);
    bercak(c, r, 80, ["#B58A5A", "#80572F"], 12, 38, 0.22, 0.6);
    bekasBan(c, "#6F4A2A", 0.4, [0.31, 0.68], true);
    bercak(c, r, 90, ["#C9A677", "#6F4A2A"], 2, 6, 0.55);
  },
  batu(c, r) {
    isi(c, "#7F8B93");
    c.lineWidth = 7; c.strokeStyle = "#5F6B74";
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const s = N / 6;
      c.fillStyle = ["#8B979E", "#808C94", "#95A0A5", "#788590"][Math.floor(r() * 4)]!;
      c.beginPath(); c.roundRect(x * s + (y % 2 ? s / 2 : 0) + 3, y * s + 3, s - 6, s - 6, 18); c.fill(); c.stroke();
      if (y % 2 && x === 5) { c.beginPath(); c.roundRect(-s / 2 + 3, y * s + 3, s - 6, s - 6, 18); c.fill(); c.stroke(); }
    }
    bercak(c, r, 60, ["#A7B1B4", "#5F6B74"], 2, 7, 0.35);
  },
  lumpur(c, r) { isi(c, "#6B4A2E"); bercak(c, r, 60, ["#5A3C24", "#7D5A3A"], 14, 46, 0.5, 0.6); bercak(c, r, 26, ["#9C7C5A"], 8, 24, 0.35, 0.4); bekasBan(c, "#4A2F1B", 0.5, [0.5], false); },
};
export function teksturJalan(m: Medan): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  (LUKIS[m] ?? LUKIS.tanah!)(x, acakDari(m.length * 77 + 5));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
