import * as THREE from "three";
import type { Sifat } from "../../../shared/balap/supir";
import type { Look } from "../../../shared/look";
import { WARNA } from "../../art/karakter";
import { C } from "../../art/svg";
import { Rakit } from "./rakit";

const KEPALA = [-0.34, 1.82, 0] as const;
const HITAM = "#1C2A33";

const gelapkan = (w: string, k: number) => `#${new THREE.Color(w).multiplyScalar(k).getHexString()}`;
const cerahkan = (w: string, k: number) => `#${new THREE.Color(w).lerp(new THREE.Color("#FFFDF6"), k).getHexString()}`;

/** Buggy pantai: hidung gemuk, roll bar, lampu bulat, papan selancar. Hidung di +X. */
function badan(warna: string) {
  const tua = gelapkan(warna, 0.66);
  const muda = cerahkan(warna, 0.72);
  const pipa = "#F4E6CF";
  const r = new Rakit()
    // Rangka dan lantai
    .kotak(2.15, 0.2, 1.0, HITAM, { di: [-0.02, 0.4, 0] }, 0.09)
    // Hidung dua tingkat dengan garis balap
    .kotak(1.05, 0.46, 1.02, warna, { di: [0.78, 0.68, 0], putar: [0, 0, -0.16] }, 0.21)
    .kotak(0.62, 0.34, 0.86, warna, { di: [1.2, 0.56, 0], putar: [0, 0, -0.3] }, 0.16)
    .kotak(1.0, 0.05, 0.26, muda, { di: [0.77, 0.905, 0], putar: [0, 0, -0.16] }, 0.02)
    .kotak(0.5, 0.05, 0.26, muda, { di: [1.25, 0.735, 0], putar: [0, 0, -0.32] }, 0.02)
    // Dasbor dan kaca kecil
    .kotak(0.22, 0.2, 0.9, tua, { di: [0.32, 0.93, 0] }, 0.08)
    .kotak(0.05, 0.3, 0.8, "#BFE9EC", { di: [0.42, 1.1, 0], putar: [0, 0, 0.42] }, 0.02)
    // Sepatbor gemuk di atas tiap roda
    .kubah(0.52, Math.PI / 2, warna, { di: [0.86, 0.56, 0.74], skala: [1.08, 0.78, 0.5] }).kubah(0.52, Math.PI / 2, warna, { di: [0.86, 0.56, -0.74], skala: [1.08, 0.78, 0.5] })
    .kubah(0.6, Math.PI / 2, warna, { di: [-0.8, 0.6, 0.8], skala: [1.08, 0.78, 0.5] }).kubah(0.6, Math.PI / 2, warna, { di: [-0.8, 0.6, -0.8], skala: [1.08, 0.78, 0.5] })
    // Samping, jok, dan mesin
    .kotak(0.95, 0.3, 0.24, tua, { di: [0.0, 0.58, 0.56] }, 0.11).kotak(0.95, 0.3, 0.24, tua, { di: [0.0, 0.58, -0.56] }, 0.11)
    .kotak(0.62, 0.16, 0.74, "#5A3C2A", { di: [-0.36, 0.6, 0] }, 0.07).kotak(0.2, 0.72, 0.74, "#6B4832", { di: [-0.72, 0.94, 0], putar: [0, 0, 0.2] }, 0.09)
    .kotak(0.5, 0.36, 0.72, "#76858D", { di: [-1.06, 0.68, 0] }, 0.1)
    // Lampu depan bulat seperti mata
    .bola(0.19, HITAM, { di: [1.36, 0.8, 0.31] }, 1).bola(0.19, HITAM, { di: [1.36, 0.8, -0.31] }, 1).bola(0.155, "#FFF6D0", { di: [1.44, 0.81, 0.31] }, 1).bola(0.155, "#FFF6D0", { di: [1.44, 0.81, -0.31] }, 1)
    // Bemper pipa depan dan belakang
    .tabung(0.075, 0.075, 1.36, pipa, { di: [1.56, 0.46, 0], putar: [Math.PI / 2, 0, 0] }, 7).bola(0.1, pipa, { di: [1.56, 0.46, 0.68] }, 1).bola(0.1, pipa, { di: [1.56, 0.46, -0.68] }, 1)
    .tabung(0.07, 0.07, 1.3, pipa, { di: [-1.42, 0.5, 0], putar: [Math.PI / 2, 0, 0] }, 7);
  // Roll bar
  for (const z of [-0.52, 0.52]) r.tabung(0.065, 0.065, 1.25, pipa, { di: [-0.86, 1.2, z], putar: [0, 0, -0.1] }, 7).tabung(0.055, 0.055, 0.86, pipa, { di: [-1.18, 1.12, z], putar: [0, 0, -0.75] }, 7);
  r.tabung(0.065, 0.065, 1.1, pipa, { di: [-0.8, 1.83, 0], putar: [Math.PI / 2, 0, 0] }, 7).bola(0.085, pipa, { di: [-0.8, 1.83, 0.54] }, 1).bola(0.085, pipa, { di: [-0.8, 1.83, -0.54] }, 1);
  // Papan selancar miring di samping roll bar
  r.bola(1, "#FFFDF6", { di: [-0.98, 1.3, -0.74], putar: [0.12, 0, 0.42], skala: [0.11, 1.08, 0.3] }, 2).bola(1, warna, { di: [-1.0, 1.3, -0.755], putar: [0.12, 0, 0.42], skala: [0.11, 0.98, 0.08] }, 1);
  // Knalpot
  for (const z of [0.24, -0.24]) r.tabung(0.1, 0.13, 0.42, "#B9C4C9", { di: [-1.36, 0.78, z], putar: [0, 0, 1.25] }, 10).tabung(0.075, 0.075, 0.04, HITAM, { di: [-1.56, 0.845, z], putar: [0, 0, 1.25] }, 10);
  // Setir
  return r.cincin(0.21, 0.045, HITAM, { di: [0.2, 1.1, 0], putar: [0, Math.PI / 2, 0.0] }).tabung(0.035, 0.035, 0.4, HITAM, { di: [0.32, 1.0, 0], putar: [0, 0, 1.0] }, 6)
    .tabung(0.03, 0.03, 1.35, C.krem, { di: [-1.18, 1.55, 0.62] }, 5).redup(0.25, 0.8, 0.3).geometri();
}

/** Badan dan kepala dasar, sama untuk semua pengemudi. */
function pengemudi(kulit: string, baju: string, celana: string) {
  const r = new Rakit()
    .bola(0.37, baju, { di: [-0.38, 1.1, 0], skala: [0.85, 1.12, 1.02] })
    .bola(0.53, kulit, { di: KEPALA, skala: [0.98, 0.94, 1.03] });
  for (const z of [-1, 1]) {
    r.tabung(0.11, 0.12, 0.62, baju, { di: [-0.09, 1.13, z * 0.31], putar: [z * 0.24, 0, 1.28] }, 9).bola(0.135, kulit, { di: [0.19, 1.12, z * 0.2] }, 1);
    r.tabung(0.13, 0.13, 0.7, celana, { di: [0.06, 0.78, z * 0.2], putar: [0, 0, 1.45] }, 8);
  }
  return r;
}
/** Titik di permukaan kepala. `a` sudut dari depan, `b` ke atas. */
const kulitKepala = (a: number, b: number, r = 0.52) => [KEPALA[0] + Math.cos(a) * Math.cos(b) * r, KEPALA[1] + Math.sin(b) * r * 0.94, KEPALA[2] + Math.sin(a) * Math.cos(b) * r] as const;
/** Muka yang sama dengan versi 2D: mata besar berkilau, pipi merah, dan senyum. */
function mata(r: Rakit, jarak = 0.4, pipi = true) {
  for (const s of [-1, 1]) {
    r.bola(0.098, C.tinta, { di: kulitKepala(s * jarak, 0.0, 0.505), skala: [0.55, 1.25, 1] }, 1).bola(0.034, C.susu, { di: kulitKepala(s * jarak - 0.045, 0.09, 0.555) }, 1);
    if (pipi) r.bola(0.1, "#F58FA0", { di: kulitKepala(s * (jarak + 0.34), -0.26, 0.485), skala: [0.45, 0.66, 1.1] }, 1);
  }
  if (pipi) r.cincin(0.1, 0.024, "#7A2B2B", { di: kulitKepala(0, -0.24, 0.525), putar: [Math.PI, Math.PI / 2, 0] }, Math.PI);
}

/** Pengemudi dari data wardrobe. Rambut dan kerudung dibuat jelas dari belakang. */
export function pemain3D(l: Look): THREE.BufferGeometry {
  const kulit = WARNA.kulit[l.kulit]!;
  const baju = WARNA.baju[l.warnaBaju]!;
  const w = WARNA.rambut[l.warnaRambut]!;
  const r = pengemudi(kulit, baju, WARNA.bawahan[l.warnaBawahan]!);
  mata(r);
  const [x, y] = KEPALA;
  // Kubah rambut dimiringkan ke belakang, jadi muka tetap terbuka.
  const kubah = (buka: number, miring: number, k = 0.57) => r.kubah(k, buka, w, { di: [x - 0.03, y + 0.02, 0], putar: [0, 0, miring] });
  const ikal = (titik: readonly (readonly [number, number])[], besar: number) => titik.forEach(([a, b]) => r.bola(besar, w, { di: kulitKepala(a, b, 0.55) }, 1));

  if (l.jenis === "cewek" && l.kepala === "kerudung") {
    const k = WARNA.kerudung[l.warnaKerudung]!;
    r.kubah(0.62, 2.05, k, { di: [x - 0.05, y + 0.01, 0], putar: [0, 0, 0.82] });
    r.bola(0.4, k, { di: [-0.36, 1.27, 0], skala: [1.12, l.kerudung === 3 ? 0.35 : 0.62, 1.15] });
    if (l.kerudung === 0) r.kerucut(0.5, 0.7, k, { di: [-0.68, 1.12, 0], putar: [0, 0, Math.PI - 0.25], skala: [0.45, 1, 1] }, 12);
    if (l.kerudung === 1) r.kotak(0.12, 0.78, 0.26, k, { di: [-0.72, 1.0, 0.2], putar: [0.12, 0, 0.12] }, 0.05).kotak(0.12, 0.6, 0.24, k, { di: [-0.74, 1.04, -0.12], putar: [-0.1, 0, 0.12] }, 0.05);
    if (l.kerudung === 2) r.bola(0.5, k, { di: [-0.42, 1.08, 0], skala: [0.95, 0.7, 1.05] });
    if (l.kerudung === 3) r.bola(0.25, k, { di: [x - 0.32, y + 0.52, 0], skala: [1, 0.8, 1.2] });
  } else if (l.jenis === "cowok") {
    switch (l.rambut) {
      case 0: kubah(1.42, 0.5, 0.545); break;
      case 1: kubah(1.62, 0.52); for (const s of [-1, 1]) r.bola(0.26, w, { di: kulitKepala(s * 0.95, 0.28, 0.5), skala: [0.8, 1.35, 0.8] }, 1); break;
      case 2: kubah(1.6, 0.6, 0.55); ikal([[0.5, 0.8], [-0.5, 0.8], [1.3, 0.6], [-1.3, 0.6], [2, 0.75], [-2, 0.75], [3.1, 0.9], [2.4, 0.2], [-2.4, 0.2], [3.1, 0.25], [1.6, 0.1], [-1.6, 0.1], [0, 1.4], [2.8, -0.25], [-2.8, -0.25]], 0.21); break;
      case 3: kubah(1.8, 0.72, 0.58); r.kotak(0.3, 0.9, 0.95, w, { di: [x - 0.42, y - 0.4, 0], putar: [0, 0, -0.12] }, 0.14); break;
      case 4: r.kubah(0.535, 1.75, `#${new THREE.Color(w).lerp(new THREE.Color(kulit), 0.5).getHexString()}`, { di: [x - 0.02, y, 0], putar: [0, 0, 0.62] }); r.bola(0.4, w, { di: [x + 0.04, y + 0.42, 0], skala: [1.25, 0.62, 0.95] }).bola(0.33, w, { di: [x - 0.27, y + 0.36, 0], skala: [1, 0.7, 1.05] }, 1).bola(0.22, w, { di: [x + 0.36, y + 0.52, 0.05] }, 1); break;
      case 5: r.kubah(0.6, 1.72, w, { di: [x - 0.02, y + 0.03, 0], putar: [0, 0, 0.2] }); break;
      case 6: kubah(1.6, 0.6, 0.55); [[0, 1.45], [0.6, 0.85], [-0.6, 0.85], [1.4, 0.7], [-1.4, 0.7], [2.2, 0.75], [-2.2, 0.75], [3.14, 0.9], [2.6, 0.2], [-2.6, 0.2], [3.14, 0.1]].forEach(([a, b]) => {
        const p = kulitKepala(a!, b!, 0.66);
        const arah = new THREE.Vector3(p[0] - x, p[1] - y, p[2]).normalize();
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah));
        r.kerucut(0.17, 0.42, w, { di: p, putar: [e.x, e.y, e.z] }, 7);
      }); break;
      default: kubah(1.62, 0.55, 0.555); ikal([[0.4, 0.75], [-0.4, 0.75], [2.7, -0.2], [-2.7, -0.2], [3.14, -0.28], [2, 0.1], [-2, 0.1]], 0.17);
    }
  } else {
    kubah(1.66, 0.6);
    switch (l.rambut) {
      case 0: r.kotak(0.5, 0.62, 1.14, w, { di: [x - 0.24, y - 0.12, 0] }, 0.2); break;
      case 1: r.kotak(0.32, 1.25, 1.02, w, { di: [x - 0.42, y - 0.5, 0], putar: [0, 0, -0.1] }, 0.14); break;
      case 2: ikal([[0.6, 0.7], [-0.6, 0.7], [1.5, 0.4], [-1.5, 0.4], [1.8, -0.2], [-1.8, -0.2], [2.5, 0.2], [-2.5, 0.2], [3.14, 0.5], [3.14, -0.2], [2.5, -0.45], [-2.5, -0.45], [0, 1.4]], 0.25); break;
      case 3: r.bola(0.24, w, { di: [x - 0.62, y + 0.24, 0] }, 1).bola(0.2, w, { di: [x - 0.82, y - 0.02, 0], skala: [0.8, 1.5, 0.9] }, 1).bola(0.13, w, { di: [x - 0.86, y - 0.36, 0], skala: [0.8, 1.6, 0.8] }, 1).cincin(0.14, 0.05, C.tomat, { di: [x - 0.52, y + 0.28, 0], putar: [0, Math.PI / 2, 0] }); break;
      case 4: for (const s of [-1, 1]) r.bola(0.25, w, { di: [x - 0.08, y + 0.46, s * 0.4] }, 1); break;
      case 5: for (const s of [-1, 1]) for (let k = 0; k < 4; k++) r.bola(0.15 - k * 0.015, w, { di: [x - 0.3, y - 0.2 - k * 0.22, s * 0.46] }, 1); for (const s of [-1, 1]) r.bola(0.08, C.tomat, { di: [x - 0.3, y - 1.02, s * 0.46] }, 1); break;
      case 6: [[-0.2, 0.38], [-0.45, 0.42], [-0.7, 0.34], [-0.95, 0.28]].forEach(([dy, b], k) => { for (const s of [-1, 0, 1]) r.bola(b! * 0.75, w, { di: [x - 0.42 - (k % 2) * 0.05, y + dy!, s * (0.36 - k * 0.03)] }, 1); }); break;
      default: r.bola(0.28, w, { di: [x - 0.12, y + 0.66, 0] }).cincin(0.17, 0.05, C.permen, { di: [x - 0.1, y + 0.47, 0], putar: [Math.PI / 2, 0, 0] });
    }
  }
  if (l.topi) r.kubah(0.6, 1.45, C.tomat, { di: [x, y + 0.08, 0], putar: [0, 0, 0.1] }).tabung(0.36, 0.4, 0.07, "#A92D1A", { di: [x + 0.5, y + 0.2, 0], putar: [0, 0, -0.12] }, 14).bola(0.08, C.kunyit, { di: [x - 0.06, y + 0.68, 0] }, 1);
  if (l.peci) r.tabung(0.47, 0.54, 0.44, "#222B38", { di: [x - 0.04, y + 0.46, 0], putar: [0, 0, 0.1] }, 18);
  if (l.headphone) { r.cincin(0.6, 0.06, C.tomat, { di: [x - 0.02, y + 0.02, 0], putar: [0, Math.PI / 2, 0] }, Math.PI); for (const s of [-1, 1]) r.tabung(0.18, 0.18, 0.16, C.kunyit, { di: [x - 0.02, y, s * 0.58], putar: [Math.PI / 2, 0, 0] }, 12); }
  if (l.bando) { r.cincin(0.58, 0.05, C.permen, { di: [x, y + 0.02, 0], putar: [0, Math.PI / 2, 0] }, Math.PI); for (const s of [-1, 1]) r.kerucut(0.19, 0.36, C.permen, { di: [x, y + 0.64, s * 0.32], putar: [s * 0.35, 0, 0], skala: [0.6, 1, 1] }, 6); }
  if (l.pita) for (const s of [-1, 1]) r.kerucut(0.17, 0.3, C.tomat, { di: [x - 0.34, y + 0.5, s * 0.17], putar: [s * -Math.PI / 2, 0, 0], skala: [0.6, 1, 1] }, 6);
  if (l.kacamata) for (const s of [-1, 1]) r.cincin(0.13, 0.025, HITAM, { di: kulitKepala(s * 0.36, -0.02, 0.56), putar: [0, Math.PI / 2 - s * 0.36, 0] });
  if (l.jenis === "cowok") { for (const s of [-1, 1]) r.kotak(0.05, 0.05, 0.2, w, { di: kulitKepala(s * 0.4, 0.3, 0.535), putar: [s * -0.12, -s * 0.4, 0] }, 0.02); if (l.aksen) r.kotak(0.05, 0.045, 0.22, "#3A2A26", { di: kulitKepala(0, -0.15, 0.545) }, 0.02); }
  if (l.tas) r.kotak(0.24, 0.42, 0.44, "#D98F2B", { di: [-0.66, 1.1, 0.0] }, 0.1);
  return r.redup(0.75, 1.25, 0.28).geometri();
}

/** Lima lawan hewan. */
export function hewan3D(s: Sifat): THREE.BufferGeometry {
  const [x, y] = KEPALA;
  const pasang = (kulit: string, baju: string) => pengemudi(kulit, baju, C.karpet);
  let r: Rakit;
  switch (s.hewan) {
    case "kucing": {
      r = pasang("#F08A3C", C.karpet);
      for (const z of [-1, 1]) r.kerucut(0.2, 0.36, "#F08A3C", { di: [x - 0.04, y + 0.56, z * 0.3], putar: [z * 0.3, 0, 0] }, 5).kerucut(0.1, 0.2, C.permen, { di: [x + 0.05, y + 0.54, z * 0.3], putar: [z * 0.3, 0, 0] }, 5);
      r.bola(0.2, C.krem, { di: [x + 0.42, y - 0.16, 0], skala: [0.8, 0.8, 1.3] }, 1).bola(0.06, "#D9485F", { di: [x + 0.6, y - 0.08, 0] }, 1);
      for (const a of [2.5, 3.14, -2.5]) r.bola(0.16, "#C96A22", { di: kulitKepala(a, 0.55, 0.47), skala: [1, 0.4, 1] }, 1);
      for (let k = 0; k < 5; k++) r.bola(0.11, k % 2 ? "#C96A22" : "#F08A3C", { di: [-0.95 - Math.sin(k * 0.6) * 0.16, 0.8 + k * 0.2, 0.18] }, 1);
      break;
    }
    case "bebek":
      r = pasang("#FBD25A", C.tomat);
      r.bola(0.26, "#F08A3C", { di: [x + 0.55, y - 0.12, 0], skala: [1.15, 0.35, 1.15] }, 1).bola(0.22, "#D9772B", { di: [x + 0.5, y - 0.2, 0], skala: [1.05, 0.3, 1] }, 1);
      for (const a of [-0.3, 0, 0.3]) r.kerucut(0.08, 0.32, "#FBD25A", { di: [x - 0.1, y + 0.58, a * 0.3], putar: [a, 0, 0.5] }, 5);
      r.kerucut(0.22, 0.5, "#FBD25A", { di: [-0.95, 0.95, 0], putar: [0, 0, 1.0] }, 7);
      break;
    case "kambing":
      r = pasang("#F4EFE3", C.mint);
      for (const z of [-1, 1]) r.cincin(0.24, 0.075, "#8A7358", { di: [x - 0.18, y + 0.46, z * 0.24], putar: [0, z * 0.35, 0.2] }, 3.4).bola(0.17, "#F4EFE3", { di: [x - 0.04, y + 0.06, z * 0.58], skala: [0.6, 0.6, 1.3] }, 1);
      r.bola(0.25, "#E2D8C3", { di: [x + 0.4, y - 0.16, 0], skala: [1.1, 0.9, 1] }, 1).kerucut(0.1, 0.36, "#CFC3AA", { di: [x + 0.42, y - 0.5, 0], putar: [Math.PI, 0, 0] }, 6);
      break;
    case "tapir":
      r = pasang("#3B4A54", C.kunyit);
      r.bola(0.44, "#E9E4DA", { di: [-0.5, 1.0, 0], skala: [0.7, 0.95, 1] });
      r.bola(0.2, "#3B4A54", { di: [x + 0.48, y - 0.12, 0], skala: [1.4, 0.9, 0.9] }, 1).bola(0.14, "#4F6470", { di: [x + 0.72, y - 0.24, 0], skala: [0.9, 1.3, 0.9] }, 1);
      for (const z of [-1, 1]) r.bola(0.16, "#3B4A54", { di: [x - 0.12, y + 0.46, z * 0.34], skala: [0.6, 1.1, 0.9] }, 1).bola(0.09, "#E9E4DA", { di: [x - 0.13, y + 0.56, z * 0.35] }, 1);
      break;
    default:
      r = pasang("#A9D18E", C.permen);
      r.bola(0.32, "#A9D18E", { di: [x + 0.36, y - 0.1, 0], skala: [1.2, 0.62, 1.05] }, 1);
      for (const z of [-1, 1]) r.bola(0.2, "#A9D18E", { di: [x + 0.12, y + 0.4, z * 0.32] }, 1).bola(0.13, C.susu, { di: [x + 0.24, y + 0.44, z * 0.36] }, 1).bola(0.07, C.tinta, { di: [x + 0.34, y + 0.46, z * 0.38] }, 1);
      for (let k = 0; k < 6; k++) r.bola(0.15 - k * 0.018, k % 2 ? "#86B56C" : "#A9D18E", { di: [-0.95 - k * 0.13, 0.62 + Math.sin(k * 0.9) * 0.12, Math.sin(k * 0.8) * 0.2] }, 1);
      return r.geometri();
  }
  mata(r, 0.42, false);
  return r.redup(0.75, 1.25, 0.28).geometri();
}

/** Ban besar bertapak, velg krem dengan jari-jari supaya putarannya kelihatan. */
function bikinRoda(besar: number, lebar: number) {
  const r = new Rakit().tambah(new THREE.TorusGeometry(besar * 0.7, besar * 0.32, 6, 16), HITAM, { skala: [1, 1, lebar / (besar * 0.64)] }).tabung(besar * 0.62, besar * 0.62, lebar * 0.72, "#33414A", { putar: [Math.PI / 2, 0, 0] }, 16)
    .tabung(besar * 0.5, besar * 0.5, lebar * 0.9, C.krem, { putar: [Math.PI / 2, 0, 0] }, 12).tabung(besar * 0.17, besar * 0.17, lebar * 1.04, C.tomat, { putar: [Math.PI / 2, 0, 0] }, 8);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; r.kotak(besar * 0.2, besar * 0.13, lebar * 0.96, "#B99A64", { di: [Math.cos(a) * besar * 0.32, Math.sin(a) * besar * 0.32, 0], putar: [0, 0, a] }, 0.02); }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; r.kotak(besar * 0.12, besar * 0.2, lebar * 0.92, "#0F1A20", { di: [Math.cos(a) * besar * 0.95, Math.sin(a) * besar * 0.95, 0], putar: [0, 0, a] }, 0.02); }
  return r.geometri();
}

/** Bendera kecil dengan nomor. */
function bikinBendera(nomor: number, warna: string) {
  const c = document.createElement("canvas");
  c.width = 96;
  c.height = 64;
  const x = c.getContext("2d")!;
  x.fillStyle = warna;
  x.fillRect(0, 0, 96, 64);
  x.lineWidth = 8;
  x.strokeStyle = C.tinta;
  x.strokeRect(4, 4, 88, 56);
  x.font = '46px "Lilita One"';
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineWidth = 10;
  x.lineJoin = "round";
  x.strokeText(String(nomor), 48, 35);
  x.fillStyle = C.susu;
  x.fillText(String(nomor), 48, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }));
  // Menghadap ke belakang, karena dari situlah lawan melihatnya.
  m.position.set(-1.18, 2.02, 1.0);
  m.rotation.y = -Math.PI / 2;
  return m;
}

export interface Gerak3D {
  x: number; y: number; z: number; arah: number; v: number; setir: number; drift: number; boost: boolean; t: number;
  udara: boolean; lereng: number; /** Tinggi tanah di bawahnya, untuk bayangan. */ tanah: number; pusing: number; gaya: boolean; /** Getaran permukaan jalan. */ kasar: number; rem: boolean;
}
/** Kart lengkap: badan, roda, pengemudi, bendera, bayangan, dan api boost. */
export class Kart3D {
  readonly akar = new THREE.Group();
  private bodi = new THREE.Group();
  private roda: THREE.Mesh[] = [];
  private supir: THREE.Mesh;
  private api: THREE.Mesh[] = [];
  private bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  private putar = 0;
  private miring = 0;
  private lompat = 0;
  private lirik = 0;
  private angguk = 0;
  private guling = 0;
  private pegas = 0;
  private lajuPegas = 0;
  private buram = 1;
  private bayang: THREE.Mesh;
  private lampuRem: THREE.MeshBasicMaterial;
  private suspensi = [0, 0, 0, 0];

  constructor(warna: string, pengemudi: THREE.BufferGeometry, nomor: number) {
    this.supir = new THREE.Mesh(pengemudi, this.bahan);
    this.bodi.add(new THREE.Mesh(badan(warna), this.bahan), this.supir, bikinBendera(nomor, warna));
    const [depan, belakang] = [bikinRoda(0.37, 0.3), bikinRoda(0.45, 0.42)];
    for (const [x, z] of [[0.86, 0.74], [0.86, -0.74], [-0.8, 0.8], [-0.8, -0.8]] as const) {
      const o = new THREE.Mesh(x > 0 ? depan : belakang, this.bahan);
      o.position.set(x, x > 0 ? 0.37 : 0.45, z);
      o.rotation.order = "YXZ";
      this.roda.push(o);
      this.akar.add(o);
    }
    const nyala = new THREE.ConeGeometry(0.13, 0.75, 7);
    nyala.rotateZ(Math.PI / 2);
    nyala.translate(-0.37, 0, 0);
    const bahanApi = new THREE.MeshBasicMaterial({ color: C.kunyit });
    for (const z of [0.2, -0.2]) {
      const o = new THREE.Mesh(nyala, bahanApi);
      o.position.set(-1.58, 0.85, z * 1.2);
      o.rotation.z = -0.32;
      o.visible = false;
      this.api.push(o);
      this.bodi.add(o);
    }
    const bayang = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: C.tinta, transparent: true, opacity: 0.28, depthWrite: false }));
    bayang.rotation.x = -Math.PI / 2;
    bayang.scale.set(1.7, 1.08, 1);
    bayang.position.y = 0.08;
    // Lampu rem menyala terang saat mengerem.
    this.lampuRem = new THREE.MeshBasicMaterial({ color: "#8E2B1C" });
    for (const z of [0.4, -0.4]) { const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), this.lampuRem); o.position.set(-1.34, 0.62, z); o.scale.set(0.6, 1, 1.3); this.bodi.add(o); }
    this.bodi.traverse((o) => { o.castShadow = true; });
    for (const o of this.roda) o.castShadow = false;
    this.bayang = bayang;
    this.akar.add(this.bodi, bayang);
  }

  senang() { this.lompat = 0.6; }
  melirik(sisi: number) { this.lirik = 0.9 * sisi; }

  /** Hentakan suspensi, misalnya saat mendarat. */
  hentak(kuat: number) { this.lajuPegas -= kuat * 5.5; }

  perbarui(dt: number, g: Gerak3D) {
    const { x, y, z, arah, v, setir, drift, boost, t } = g;
    this.akar.position.set(x, y, z);
    // Hidung mengikuti lereng di tanah, dan mengikuti arah terbang di udara.
    this.angguk += (Math.atan(g.lereng) - this.angguk) * Math.min(1, dt * (g.udara ? 4 : 12));
    // Berputar lucu saat kena serangan, dan berguling saat bergaya di udara.
    const pusing = g.pusing > 0 ? (1 - g.pusing) * Math.PI * 4 : 0;
    this.guling = g.gaya ? this.guling + dt * 8.5 : this.guling > 0 ? 0 : 0;
    this.akar.rotation.set(0, -arah - pusing, 0);
    this.akar.rotateZ(this.angguk);
    if (g.gaya) this.akar.rotateX(Math.sin(Math.min(Math.PI, this.guling)) * 0.5);
    this.lajuPegas += (-this.pegas * 210 - this.lajuPegas * 11) * dt;
    this.pegas = Math.max(-0.2, Math.min(0.24, this.pegas + this.lajuPegas * dt));
    this.bayang.position.y = g.tanah - y + 0.09;
    this.bayang.visible = g.tanah > -50;
    this.putar -= (v * dt) / 0.42;
    this.lampuRem.color.set(g.rem ? "#FF5A3D" : "#8E2B1C");
    this.roda.forEach((o, i) => {
      o.rotation.set(0, i < 2 ? -setir * 0.45 : 0, this.putar);
      // Roda menggantung saat terbang, dan naik turun mengikuti jalan.
      const mau = g.udara ? -0.13 : Math.sin(t * 23 + i * 2.1) * g.kasar * 0.8 * Math.min(1, v / 10);
      this.suspensi[i]! += (mau - this.suspensi[i]!) * Math.min(1, dt * 18);
      o.position.y = (i < 2 ? 0.37 : 0.45) + this.suspensi[i]!;
    });
    // Badan miring keluar tikungan, dan pantatnya ikut terbuang saat drift.
    this.miring += (setir * Math.min(1, v / 14) * 0.09 - this.miring) * Math.min(1, dt * 9);
    this.bodi.rotation.set(this.miring + (drift ? drift * 0.05 : 0), 0, (boost ? 0.07 : 0) + Math.sin(t * 38) * 0.004 * Math.min(1, 0.3 + v / 20));
    this.bodi.position.y = this.pegas + (g.udara ? 0.06 : Math.abs(Math.sin(t * 21)) * g.kasar * Math.min(1, v / 12));
    this.lompat = Math.max(0, this.lompat - dt);
    this.supir.position.y = Math.abs(Math.sin(this.lompat * 10.5)) * 0.32 * (this.lompat > 0 ? 1 : 0) + (g.udara ? 0.16 : 0);
    this.lirik *= Math.exp(-dt * 1.8);
    this.supir.rotation.y = -setir * 0.22 - this.lirik * 0.6;
    for (const a of this.api) { a.visible = boost; if (boost) a.scale.set(0.8 + Math.sin(t * 55) * 0.3, 1, 1); }
  }
  /** Memudar saat terlalu dekat dengan kamera, atau saat kart pasangan berdekatan. */
  tembus(o: number) {
    if (Math.abs(o - this.buram) < 0.01) return;
    this.buram = o;
    this.akar.traverse((x) => {
      const m = (x as THREE.Mesh).material as THREE.MeshLambertMaterial | undefined;
      if (!m || x === this.bayang) return;
      if (m.transparent !== o < 1) { m.transparent = o < 1; m.needsUpdate = true; }
      m.opacity = o;
      m.depthWrite = o > 0.5;
    });
  }
}
