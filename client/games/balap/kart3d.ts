import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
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
function badanBuggy(warna: string) {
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

/** Bemo mini: roda tiga, terpal di kedua sisi, rumbai, dan stiker. Tengah atapnya terbuka, supaya pengemudi dan jalan tetap kelihatan. */
function badanBemo(warna: string) {
  const tua = gelapkan(warna, 0.62);
  const muda = cerahkan(warna, 0.78);
  const pipa = "#F4E6CF";
  const r = new Rakit()
    .kotak(2.3, 0.18, 1.24, HITAM, { di: [-0.16, 0.44, 0] }, 0.08)
    // Hidung tinggi membulat dengan lampu besar satu di tengah
    .kotak(0.86, 0.86, 1.08, warna, { di: [0.78, 0.86, 0], putar: [0, 0, -0.1] }, 0.3).kotak(0.5, 0.52, 0.84, warna, { di: [1.18, 0.7, 0], putar: [0, 0, -0.24] }, 0.22)
    .kubah(0.5, Math.PI / 2, tua, { di: [1.14, 0.5, 0], skala: [1.05, 0.8, 0.62] })
    .bola(0.24, HITAM, { di: [1.36, 0.98, 0] }, 1).bola(0.2, "#FFF6D0", { di: [1.45, 0.99, 0] }, 1).bola(0.1, "#F08A3C", { di: [1.22, 1.06, 0.4] }, 1).bola(0.1, "#F08A3C", { di: [1.22, 1.06, -0.4] }, 1)
    .kotak(0.05, 0.34, 0.98, "#BFE9EC", { di: [0.52, 1.42, 0], putar: [0, 0, 0.24] }, 0.02).kotak(0.08, 0.07, 1.1, pipa, { di: [0.47, 1.61, 0], putar: [0, 0, 0.24] }, 0.03)
    // Bak samping dengan garis krem
    .kotak(1.72, 0.52, 0.14, warna, { di: [-0.42, 0.78, 0.66] }, 0.06).kotak(1.72, 0.52, 0.14, warna, { di: [-0.42, 0.78, -0.66] }, 0.06).kotak(1.7, 0.1, 0.17, muda, { di: [-0.42, 0.86, 0.66] }, 0.03).kotak(1.7, 0.1, 0.17, muda, { di: [-0.42, 0.86, -0.66] }, 0.03)
    .kotak(0.14, 0.44, 1.34, warna, { di: [-1.28, 0.74, 0] }, 0.06).kotak(0.06, 0.2, 0.62, "#FFFDF6", { di: [-1.36, 0.74, 0] }, 0.02).kotak(0.05, 0.05, 0.42, C.tinta, { di: [-1.39, 0.74, 0] }, 0.01)
    .kotak(0.6, 0.16, 0.98, "#5A3C2A", { di: [-0.4, 0.62, 0] }, 0.07).kotak(0.18, 0.56, 0.9, "#6B4832", { di: [-0.78, 0.9, 0], putar: [0, 0, 0.16] }, 0.08)
    .kubah(0.56, Math.PI / 2, tua, { di: [-0.8, 0.54, 0.8], skala: [1.06, 0.74, 0.42] }).kubah(0.56, Math.PI / 2, tua, { di: [-0.8, 0.54, -0.8], skala: [1.06, 0.74, 0.42] })
    .tabung(0.075, 0.1, 0.5, "#B9C4C9", { di: [-1.36, 0.5, 0.4], putar: [0, 0, 1.4] }, 9).tabung(0.075, 0.1, 0.5, "#B9C4C9", { di: [-1.36, 0.5, -0.4], putar: [0, 0, 1.4] }, 9)
    .cincin(0.2, 0.045, HITAM, { di: [0.2, 1.14, 0], putar: [0, Math.PI / 2, 0] }).tabung(0.035, 0.035, 0.4, HITAM, { di: [0.34, 1.02, 0], putar: [0, 0, 1] }, 6)
    // Stiker: hati, bintang, dan garis balap
    .bola(0.09, C.permen, { di: [-0.02, 0.72, 0.74], skala: [1, 1, 0.25] }, 1).bola(0.09, C.permen, { di: [0.1, 0.72, 0.74], skala: [1, 1, 0.25] }, 1).kerucut(0.13, 0.17, C.permen, { di: [0.04, 0.62, 0.74], putar: [Math.PI, 0, 0], skala: [1, 1, 0.25] }, 4)
    .bola(0.15, C.kunyit, { di: [-0.85, 0.72, 0.735], skala: [1, 1, 0.2] }, 0).bola(0.15, C.mint, { di: [0, 0.68, -0.735], skala: [1, 1, 0.2] }, 0);
  for (const z of [-0.66, 0.66]) {
    for (const x of [0.42, -1.2]) r.tabung(0.045, 0.045, 1.72, pipa, { di: [x, 1.76, z] }, 6);
    // Terpal samping, sedikit miring keluar, dengan rumbai merah putih
    r.kotak(1.94, 0.09, 0.46, z > 0 ? C.krem : C.krem, { di: [-0.4, 2.64, z * 1.06], putar: [z * 0.32, 0, 0] }, 0.04).kotak(1.94, 0.1, 0.16, C.tomat, { di: [-0.4, 2.65, z * 1.02], putar: [z * 0.32, 0, 0] }, 0.03);
    for (let k = 0; k < 9; k++) r.kerucut(0.1, 0.2, k % 2 ? C.tomat : "#FFFDF6", { di: [0.45 - k * 0.212, 2.49, z * 1.36], putar: [Math.PI, 0, 0], skala: [1, 1, 0.35] }, 4);
  }
  r.tabung(0.045, 0.045, 1.34, pipa, { di: [-1.2, 2.6, 0], putar: [Math.PI / 2, 0, 0] }, 6).tabung(0.045, 0.045, 1.34, pipa, { di: [0.42, 2.6, 0], putar: [Math.PI / 2, 0, 0] }, 6);
  // Lampion kecil bergantung di belakang
  return r.bola(0.13, C.tomat, { di: [-1.24, 2.4, 0.38], skala: [1, 1.15, 1] }, 1).bola(0.13, C.kunyit, { di: [-1.24, 2.4, -0.38], skala: [1, 1.15, 1] }, 1).tabung(0.03, 0.03, 1.35, C.krem, { di: [-1.18, 1.55, 0.86] }, 5).redup(0.25, 0.85, 0.3).geometri();
}

/** Bak mandi beroda: busa melimpah, bebek karet di depan, keran emas dan pancuran di belakang. */
function badanBak(warna: string) {
  const emas = "#E9B44C";
  const r = new Rakit()
    // Mangkuk bak: luar berwarna, bibirnya putih tebal
    .kubah(1, Math.PI / 2, warna, { di: [0, 1.06, 0], putar: [Math.PI, 0, 0], skala: [1.56, 0.78, 0.86] })
    .cincin(1, 0.085, "#FFFDF6", { di: [0, 1.07, 0], putar: [Math.PI / 2, 0, 0], skala: [1.56, 0.86, 1.2] })
    .bola(1, cerahkan(warna, 0.7), { di: [0.06, 0.72, 0], skala: [1.46, 0.1, 0.84] }, 2)
    // Permukaan busa, dan gelembung besar di tepinya
    .bola(1, "#F4FBFF", { di: [0, 0.99, 0], skala: [1.46, 0.13, 0.78] }, 2);
  const busa: [number, number, number, number][] = [[0.95, 1.1, 0.34, 0.22], [0.7, 1.12, -0.4, 0.26], [1.12, 1.09, -0.14, 0.17], [0.42, 1.08, 0.56, 0.19], [-0.72, 1.14, 0.5, 0.27], [-0.98, 1.12, 0.12, 0.24], [-0.9, 1.13, -0.42, 0.29], [-1.24, 1.16, 0.3, 0.2], [-0.4, 1.08, -0.62, 0.2], [0.05, 1.07, -0.64, 0.16], [-1.52, 0.86, 0.34, 0.2], [-1.6, 0.64, 0.24, 0.15], [0.9, 0.98, 0.8, 0.16], [-0.3, 1.0, 0.86, 0.18], [-0.42, 0.8, 0.9, 0.13]];
  for (const [x, y, z, b] of busa) r.bola(b, x * 7 % 2 > 1 ? "#E3F4FB" : "#FFFFFF", { di: [x, y, z] }, 1);
  r.kotak(2.0, 0.14, 0.9, HITAM, { di: [0, 0.36, 0] }, 0.06);
  // Kaki cakar emas
  for (const x of [0.62, -0.62]) for (const z of [0.58, -0.58]) r.bola(0.14, emas, { di: [x, 0.42, z], skala: [1.3, 0.8, 1] }, 1);
  // Bebek karet di hidung
  r.bola(0.26, "#FFD84D", { di: [1.38, 1.3, 0], skala: [1.15, 0.86, 1] }, 1).bola(0.18, "#FFD84D", { di: [1.5, 1.6, 0] }, 1).kerucut(0.08, 0.16, "#F08A3C", { di: [1.7, 1.58, 0], putar: [0, 0, -Math.PI / 2], skala: [1, 1, 1.5] }, 6).kerucut(0.12, 0.24, "#FFD84D", { di: [1.12, 1.4, 0], putar: [0, 0, 0.9] }, 5);
  for (const z of [-1, 1]) r.bola(0.032, C.tinta, { di: [1.63, 1.66, z * 0.1] }, 1);
  // Lampu depan seperti sabun
  for (const z of [0.42, -0.42]) r.bola(0.15, HITAM, { di: [1.34, 0.82, z] }, 1).bola(0.125, "#FFF6D0", { di: [1.42, 0.83, z] }, 1);
  // Keran emas di belakang, pipanya sekaligus knalpot
  r.kotak(0.2, 0.32, 0.62, emas, { di: [-1.52, 1.18, 0] }, 0.07);
  for (const z of [0.24, -0.24]) r.tabung(0.09, 0.12, 0.42, emas, { di: [-1.5, 0.82, z], putar: [0, 0, 1.2] }, 9).tabung(0.13, 0.13, 0.07, z > 0 ? C.tomat : C.karpet, { di: [-1.52, 1.4, z * 0.9] }, 8).cincin(0.1, 0.03, emas, { di: [-1.52, 1.45, z * 0.9], putar: [Math.PI / 2, 0, 0] });
  // Pancuran di sisi, tidak menghalangi pandangan
  r.tabung(0.04, 0.04, 1.5, emas, { di: [-1.36, 1.9, -0.66] }, 6).tabung(0.04, 0.04, 0.5, emas, { di: [-1.14, 2.6, -0.62], putar: [0, 0, 1.45] }, 6).kerucut(0.17, 0.2, emas, { di: [-0.9, 2.55, -0.6] }, 9);
  return r.cincin(0.21, 0.045, C.tomat, { di: [0.2, 1.2, 0], putar: [0, Math.PI / 2, 0] }).tabung(0.035, 0.035, 0.42, emas, { di: [0.34, 1.08, 0], putar: [0, 0, 1] }, 6).tabung(0.03, 0.03, 1.35, C.krem, { di: [-1.18, 1.55, 0.66] }, 5).redup(0.25, 0.9, 0.26).geometri();
}

type V = readonly [number, number, number];
/** Bot juga tidak semuanya memakai Buggy. */
export const bentukLawan = (id: string): number => ({ joni: 1, cici: 1, bebi: 2 })[id] ?? 0;
/** Tiga bentuk kart. Performanya sama persis, yang beda cuma tampilan dan suara mesinnya. */
export const BENTUK: readonly { nama: string; badan: (warna: string) => THREE.BufferGeometry; /** x, z, jari-jari, lebar. */ roda: readonly (readonly [number, number, number, number])[]; api: readonly V[]; rem: readonly V[]; /** Geser bendera ke samping. */ bendera: number }[] = [
  { nama: "Buggy", badan: badanBuggy, roda: [[0.86, 0.74, 0.37, 0.3], [0.86, -0.74, 0.37, 0.3], [-0.8, 0.8, 0.45, 0.42], [-0.8, -0.8, 0.45, 0.42]], api: [[-1.58, 0.85, 0.24], [-1.58, 0.85, -0.24]], rem: [[-1.34, 0.62, 0.4], [-1.34, 0.62, -0.4]], bendera: 1.0 },
  { nama: "Bemo", badan: badanBemo, roda: [[1.14, 0, 0.38, 0.3], [-0.8, 0.8, 0.42, 0.34], [-0.8, -0.8, 0.42, 0.34]], api: [[-1.6, 0.54, 0.4], [-1.6, 0.54, -0.4]], rem: [[-1.38, 0.92, 0.5], [-1.38, 0.92, -0.5]], bendera: 1.24 },
  { nama: "Bak Mandi", badan: badanBak, roda: [[0.84, 0.72, 0.34, 0.26], [0.84, -0.72, 0.34, 0.26], [-0.82, 0.76, 0.4, 0.34], [-0.82, -0.76, 0.4, 0.34]], api: [[-1.7, 0.9, 0.24], [-1.7, 0.9, -0.24]], rem: [[-1.62, 1.18, 0.4], [-1.62, 1.18, -0.4]], bendera: 1.04 },
];
/** Badan, pengemudi, dan rodanya di tempat masing-masing. Dipakai Ghost, yang digambar sebagai satu bentuk. */
export function kartUtuh(bentuk: number, orang: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const b = BENTUK[bentuk] ?? BENTUK[0]!;
  const polos = (g: THREE.BufferGeometry) => { g.morphAttributes = {}; return g; };
  return [b.badan("#ffffff"), polos(orang), ...b.roda.map(([x, z, besar, lebar]) => { const g = bikinRoda(besar, lebar); g.translate(x, besar, z); return g; })];
}

/** Sikap lengan: memegang setir, dua tangan ke atas, satu tangan ke atas, dan dua tangan bertemu di depan. */
const LENGAN = {
  /** Berdiri santai, untuk podium. */
  turun: (z: number) => ({ siku: [-0.37, 1.0, z * 0.41] as V, putar: [z * 0.2, 0, 0.05] as V, tangan: [-0.33, 0.69, z * 0.48] as V }),
  setir: (z: number) => ({ siku: [-0.09, 1.13, z * 0.31] as V, putar: [z * 0.24, 0, 1.28] as V, tangan: [0.19, 1.12, z * 0.2] as V }),
  atas: (z: number) => ({ siku: [-0.3, 1.52, z * 0.52] as V, putar: [z * 0.5, 0, 0.1] as V, tangan: [-0.28, 1.86, z * 0.72] as V }),
  satu: (z: number) => (z > 0 ? LENGAN.atas(z) : LENGAN.setir(z)),
  depan: (z: number) => ({ siku: [-0.04, 1.2, z * 0.2] as V, putar: [z * 0.62, 0, 1.2] as V, tangan: [0.2, 1.32, z * 0.075] as V }),
};
function lengan(kulit: string, baju: string, sikap: keyof typeof LENGAN) {
  const r = new Rakit();
  for (const z of [-1, 1]) { const l = LENGAN[sikap](z); r.tabung(0.11, 0.12, 0.62, baju, { di: l.siku, putar: l.putar }, 9).bola(0.135, kulit, { di: l.tangan }, 1); }
  return r.redup(0.75, 1.25, 0.28).geometri();
}
/**
 * Badan digabung dengan lengannya. Tiga sikap lain disimpan sebagai morph, jadi lengannya bisa bergerak tanpa tambahan draw call.
 * Urutannya: 0 dua tangan ke atas, 1 satu tangan ke atas, 2 dua tangan di depan.
 */
function denganLengan(badan: THREE.BufferGeometry, kulit: string, baju: string): THREE.BufferGeometry {
  const sikap = ([berdiri ? "turun" : "setir", "atas", "satu", "depan"] as const).map((s) => lengan(kulit, baju, s));
  const g = mergeGeometries([badan, sikap[0]!]);
  const p = badan.attributes.position!.array as Float32Array;
  g.morphAttributes.position = sikap.slice(1).map((s) => { const isi = new Float32Array(g.attributes.position!.count * 3); isi.set(p); isi.set(s.attributes.position!.array as Float32Array, p.length); return new THREE.BufferAttribute(isi, 3); });
  for (const x of [badan, ...sikap]) x.dispose();
  return g;
}
/** Selama menyusun orang untuk podium, kakinya lurus ke bawah. */
let berdiri = false;
/** Orang yang sama, tapi berdiri dengan telapak kaki di y = 0. */
export function berdirikan(orang: () => THREE.BufferGeometry): THREE.BufferGeometry {
  berdiri = true;
  try { const g = orang(); g.translate(0.36, 0, 0); return g; } finally { berdiri = false; }
}
/** Badan dan kepala dasar, sama untuk semua pengemudi. Lengannya dipasang terakhir lewat `denganLengan`. */
function pengemudi(kulit: string, baju: string, celana: string) {
  const r = new Rakit()
    .bola(0.37, baju, { di: [-0.38, 1.1, 0], skala: [0.85, 1.12, 1.02] })
    .bola(0.53, kulit, { di: KEPALA, skala: [0.98, 0.94, 1.03] });
  for (const z of [-1, 1]) if (berdiri) r.tabung(0.15, 0.13, 0.74, celana, { di: [-0.37, 0.48, z * 0.18] }, 8).bola(0.16, "#3A2A26", { di: [-0.3, 0.1, z * 0.19], skala: [1.45, 0.62, 0.95] }, 1); else r.tabung(0.13, 0.13, 0.7, celana, { di: [0.06, 0.78, z * 0.2], putar: [0, 0, 1.45] }, 8);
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
  return denganLengan(r.redup(0.75, 1.25, 0.28).geometri(), kulit, baju);
}

/** Lima lawan hewan. */
export function hewan3D(s: Sifat): THREE.BufferGeometry {
  const [x, y] = KEPALA;
  let warna: [string, string] = ["", ""];
  const pasang = (kulit: string, baju: string) => { warna = [kulit, baju]; return pengemudi(kulit, baju, C.karpet); };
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
      return denganLengan(r.geometri(), ...warna);
  }
  mata(r, 0.42, false);
  return denganLengan(r.redup(0.75, 1.25, 0.28).geometri(), ...warna);
}

/** Ban besar bertapak, velg krem dengan jari-jari supaya putarannya kelihatan. */
function bikinRoda(besar: number, lebar: number) {
  // Yang jauh cukup ban dan velgnya. Tapaknya baru kelihatan dari dekat.
  const [pipa, keliling, sisi, jari, tapak] = ([[6, 16, 16, 5, 12], [5, 12, 11, 5, 8], [4, 9, 8, 3, 0]] as const)[Rakit.kasar]!;
  const r = new Rakit().tambah(new THREE.TorusGeometry(besar * 0.7, besar * 0.32, pipa, keliling), HITAM, { skala: [1, 1, lebar / (besar * 0.64)] }).tabung(besar * 0.5, besar * 0.5, lebar * 0.9, C.krem, { putar: [Math.PI / 2, 0, 0] }, sisi - 2);
  if (Rakit.kasar < 2) r.tabung(besar * 0.62, besar * 0.62, lebar * 0.72, "#33414A", { putar: [Math.PI / 2, 0, 0] }, sisi).tabung(besar * 0.17, besar * 0.17, lebar * 1.04, C.tomat, { putar: [Math.PI / 2, 0, 0] }, 8);
  for (let k = 0; k < jari; k++) { const a = (k / jari) * Math.PI * 2; r.kotak(besar * 0.2, besar * 0.13, lebar * 0.96, "#B99A64", { di: [Math.cos(a) * besar * 0.32, Math.sin(a) * besar * 0.32, 0], putar: [0, 0, a] }, 0.02); }
  for (let k = 0; k < tapak; k++) { const a = (k / tapak) * Math.PI * 2; r.kotak(besar * 0.12, besar * 0.2, lebar * 0.92, "#0F1A20", { di: [Math.cos(a) * besar * 0.95, Math.sin(a) * besar * 0.95, 0], putar: [0, 0, a] }, 0.02); }
  return r.geometri();
}

/** Bendera kecil dengan nomor yang tersusun dari tujuh batang, jadi tidak butuh tekstur sendiri. Terbaca dari depan dan belakang. */
function bikinBendera(nomor: number, warna: string, z: number) {
  const r = new Rakit().kotak(0.05, 0.54, 0.78, C.tinta, { di: [-1.18, 2.02, z] }, 0.02).kotak(0.06, 0.44, 0.68, warna, { di: [-1.18, 2.02, z] }, 0.02);
  // Urutan batang: atas, kanan atas, kanan bawah, bawah, kiri bawah, kiri atas, tengah.
  const nyala = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"][nomor % 10]!;
  const batang = [[0, 0.14, 1], [0.09, 0.07, 0], [0.09, -0.07, 0], [0, -0.14, 1], [-0.09, -0.07, 0], [-0.09, 0.07, 0], [0, 0, 1]] as const;
  for (const muka of [-1, 1]) batang.forEach(([kanan, y, datar], k) => { if (nyala[k] === "1") r.kotak(0.02, datar ? 0.055 : 0.17, datar ? 0.2 : 0.055, C.susu, { di: [-1.18 + muka * 0.035, 2.02 + y, z - muka * kanan] }, 0.01); });
  return r.geometri();
}

/** Gerakan pendek pengemudi, dipakai suara, emote, dan podium. */
export type AksiSupir = "sorak" | "lambai" | "tunjuk" | "kepal" | "tepuk" | "hati" | "joget" | "toleh" | "ngambek" | "ngakak" | "lemas";
/** Kuatnya tiga sikap lengan (dua ke atas, satu ke atas, bertemu di depan) untuk satu gerakan. `kepak` berayun -1 sampai 1. */
export function sikapLengan(apa: AksiSupir, kepak: number, t: number): [number, number, number] {
  switch (apa) {
    case "sorak": return [0.85 + kepak * 0.15, 0, 0];
    case "lambai": return [0, 0.8 + kepak * 0.2, 0];
    case "tunjuk": case "kepal": return [0, 0.92, 0];
    case "tepuk": return [0, 0, 0.6 + kepak * 0.4];
    case "hati": return [0, 0, 1];
    case "joget": return Math.sin(t * 6) > 0 ? [0, 1, 0] : [0.7, 0, 0];
    case "lemas": return [0, 0, 0.25];
    default: return [0, 0, 0];
  }
}
const LUMPUR = new THREE.Color("#8A6238");
export interface Gerak3D {
  /** Sedang diangkat burung camar, jadi tangannya tidak melambai. */ camarPegang?: boolean;
  x: number; y: number; z: number; arah: number; v: number; setir: number; drift: number; boost: boolean; t: number;
  /** Permukaan jalannya, supaya badan kotor setelah lumpur. */ medan?: string; udara: boolean; lereng: number; /** Tinggi tanah di bawahnya, untuk bayangan. */ tanah: number; pusing: number; gaya: boolean; /** Getaran permukaan jalan. */ kasar: number; rem: boolean;
}
/** Bagian kart di dalam satu geometry. Shader menggerakkan tiap bagian sendiri-sendiri. */
const BADAN = 0;
const SUPIR = 5;
const REM = 6;
const API = 7;
/** Menyatukan semua bagian, dengan nomor bagian di tiap titik dan sikap lengan sebagai morph. */
function satukan(isi: readonly (readonly [THREE.BufferGeometry, number])[]): THREE.BufferGeometry {
  const n = isi.reduce((a, [g]) => a + g.attributes.position!.count, 0);
  const [pos, nor, rona, no] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n)];
  const morph = [0, 1, 2].map(() => new Float32Array(n * 3));
  let o = 0;
  for (const [g, bagian] of isi) {
    const p = g.attributes.position!.array as Float32Array;
    pos.set(p, o * 3);
    nor.set(g.attributes.normal!.array as Float32Array, o * 3);
    rona.set(g.attributes.color!.array as Float32Array, o * 3);
    no.fill(bagian, o, o + p.length / 3);
    g.morphAttributes.position?.forEach((m, k) => { for (let q = 0; q < p.length; q++) morph[k]![o * 3 + q] = (m.array[q] as number) - p[q]!; });
    o += p.length / 3;
  }
  for (const g of new Set(isi.map(([x]) => x))) g.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(rona, 3));
  g.setAttribute("bagian", new THREE.BufferAttribute(no, 1));
  g.morphTargetsRelative = true;
  g.morphAttributes.position = morph.map((m) => new THREE.BufferAttribute(m, 3));
  // Badannya bisa berguling dan melompat, jadi batasnya sedikit dilonggarkan.
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.3, 0), 3);
  return g;
}
const GERAK_KART = `attribute float bagian;
uniform mat4 bodiM; uniform mat4 supirM; uniform vec4 poros[4]; uniform vec4 naikRoda; uniform float putarRoda; uniform float belokRoda; uniform float nyalaRem; uniform vec3 apiDi[2]; uniform float apiBesar;
vec3 pasangKart(vec3 p, float titik) {
  int b = int(bagian + 0.5);
  if (b >= 1 && b <= 4) {
    vec4 q = poros[b - 1];
    float s = sin(putarRoda), c = cos(putarRoda);
    p = vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z);
    if (q.w > 0.5) { s = sin(belokRoda); c = cos(belokRoda); p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
    return p + titik * vec3(q.x, q.y + naikRoda[b - 1], q.z);
  }
  if (b >= 7) p = p * vec3(apiBesar, step(0.01, apiBesar), step(0.01, apiBesar)) + titik * apiDi[b - 7];
  mat4 m = b == 5 ? supirM : bodiM;
  return (m * vec4(p, titik)).xyz;
}
`;
interface NilaiKart { bodiM: { value: THREE.Matrix4 }; supirM: { value: THREE.Matrix4 }; poros: { value: THREE.Vector4[] }; naikRoda: { value: THREE.Vector4 }; putarRoda: { value: number }; belokRoda: { value: number }; nyalaRem: { value: number }; apiDi: { value: THREE.Vector3[] }; apiBesar: { value: number } }
function bahanKart(u: NilaiKart) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = GERAK_KART + s.vertexShader
      .replace("#include <color_vertex>", "#include <color_vertex>\n if (int(bagian + 0.5) == 6 && nyalaRem > 0.5) vColor.rgb = vec3(3.2, 0.5, 0.24); if (bagian > 6.5) vColor.rgb = vec3(2.6, 1.35, 0.16);")
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n objectNormal = pasangKart(objectNormal, 0.0);")
      .replace("#include <morphtarget_vertex>", "#include <morphtarget_vertex>\n transformed = pasangKart(transformed, 1.0);");
  };
  return m;
}

/** Kart lengkap: badan, roda, pengemudi, bendera, lampu rem, dan api boost, semuanya satu draw call. */
export class Kart3D {
  readonly akar = new THREE.Group();
  /** Tidak ikut digambar. Hanya tempat menghitung letak badan dan pengemudinya. */
  private bodi = new THREE.Object3D();
  private supir = new THREE.Object3D();
  private mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private bahan: THREE.MeshLambertMaterial;
  private u: NilaiKart;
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
  private suspensi = [0, 0, 0, 0];
  private kotor = 0;
  private bersih = new THREE.Color("#ffffff");
  /** Kuatnya tiap sikap lengan sekarang: atas, satu, depan. */
  private sikap: [number, number, number] = [0, 0, 0];
  private aksi: { apa: AksiSupir; sisa: number } | null = null;
  private roda: number;
  /** Bayangan oval di bawah kart. Tidak perlu kalau bayangan aslinya menyala. */
  set oval(v: boolean) { this.pakaiOval = v; this.teduh.visible = !v; }
  private pakaiOval = true;
  private teduh: THREE.Mesh;

  /** Bentuk penuh dan bentuk ringan, ditukar menurut jarak ke kamera. */
  private geo: [THREE.BufferGeometry, THREE.BufferGeometry];
  /** `pengemudi` dipanggil dua kali: untuk bentuk penuh, dan untuk yang dilihat dari jauh. */
  constructor(warna: string, pengemudi: () => THREE.BufferGeometry, nomor: number, bentuk = 0) {
    const b = BENTUK[bentuk] ?? BENTUK[0]!;
    const nyala = () => { const g = new Rakit().kerucut(0.13, 0.75, C.kunyit, { putar: [0, 0, Math.PI / 2] }, 7).geometri(); g.translate(-0.37, 0, 0); return g; };
    const lampu = (di: V) => new Rakit().bola(0.1, "#8E2B1C", { di, skala: [0.6, 1, 1.3] }, 1).geometri();
    this.roda = b.roda.length;
    this.u = {
      bodiM: { value: new THREE.Matrix4() }, supirM: { value: new THREE.Matrix4() }, naikRoda: { value: new THREE.Vector4() }, putarRoda: { value: 0 }, belokRoda: { value: 0 }, nyalaRem: { value: 0 }, apiBesar: { value: 0 },
      poros: { value: [0, 1, 2, 3].map((i) => { const r = b.roda[i]; return r ? new THREE.Vector4(r[0], r[2], r[1], r[0] > 0 ? 1 : 0) : new THREE.Vector4(); }) }, apiDi: { value: b.api.map((x) => new THREE.Vector3(...x)) },
    };
    this.bahan = bahanKart(this.u);
    const rakit = () => satukan([[b.badan(warna), BADAN], [bikinBendera(nomor, warna, b.bendera), BADAN], ...b.rem.map((x) => [lampu(x), REM] as const), ...b.api.map((_, i) => [nyala(), API + i] as const), ...b.roda.map(([, , besar, lebar], i) => [bikinRoda(besar, lebar), i + 1] as const), [pengemudi(), SUPIR]]);
    const kasar = Rakit.kasar;
    const penuh = rakit();
    Rakit.kasar = 2;
    this.geo = [penuh, rakit()];
    Rakit.kasar = kasar;
    this.mesh = new THREE.Mesh(penuh, this.bahan);
    // Bayangannya dari bentuk sederhana: silhuetnya sama, segitiganya dua puluh kali lebih sedikit.
    const siluet = new Rakit().kotak(2.7, 0.62, 1.3, C.tinta, { di: [0, 0.72, 0] }, 0.05).bola(0.62, C.tinta, { di: [-0.34, 1.75, 0] }, 1).kotak(0.5, 0.8, 0.7, C.tinta, { di: [-0.4, 1.1, 0] }, 0.05);
    for (const [x, z, besar, lebar] of b.roda) siluet.tabung(besar, besar, lebar, C.tinta, { di: [x, besar, z], putar: [Math.PI / 2, 0, 0] }, 8);
    if (bentuk === 1) for (const z of [-0.72, 0.72]) siluet.kotak(2, 0.12, 0.5, C.tinta, { di: [-0.4, 2.62, z] }, 0.05).kotak(0.1, 1.6, 0.1, C.tinta, { di: [0.42, 1.8, z] }, 0.02).kotak(0.1, 1.6, 0.1, C.tinta, { di: [-1.2, 1.8, z] }, 0.02);
    const teduh = new THREE.Mesh(siluet.geometri(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    teduh.castShadow = true;
    this.teduh = teduh;
    const bayang = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: C.tinta, transparent: true, opacity: 0.28, depthWrite: false }));
    bayang.rotation.x = -Math.PI / 2;
    bayang.scale.set(1.7, 1.08, 1);
    bayang.position.y = 0.08;
    this.bayang = bayang;
    this.bodi.add(this.supir);
    teduh.visible = false;
    this.akar.add(this.mesh, bayang, teduh);
  }

  /** Diparkir di samping podium: tanpa pengemudi, tanpa api, dan rodanya diam. */
  parkir() {
    this.bodi.rotation.set(0, 0, 0);
    this.bodi.position.set(0, 0, 0);
    this.bodi.updateMatrixWorld(true);
    this.u.bodiM.value.copy(this.bodi.matrixWorld);
    this.u.supirM.value.makeScale(0, 0, 0);
    this.u.apiBesar.value = this.u.nyalaRem.value = this.u.belokRoda.value = 0;
    this.u.naikRoda.value.set(0, 0, 0, 0);
    this.bayang.position.y = 0.05;
    this.tembus(1);
    this.jarak(0);
  }
  senang() { this.lompat = 0.6; }
  /** Gerakan pengemudi yang pendek. Yang baru menggantikan yang lama. */
  gerakkan(apa: AksiSupir, lama = 1) { this.aksi = { apa, sisa: lama }; if (apa === "sorak") this.lompat = Math.max(this.lompat, 0.6); }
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
    this.bayang.visible = this.pakaiOval && g.tanah > -50;
    this.putar = (this.putar - (v * dt) / 0.42) % (Math.PI * 2);
    this.u.putarRoda.value = this.putar;
    this.u.belokRoda.value = -setir * 0.45;
    this.u.nyalaRem.value = g.rem ? 1 : 0;
    this.u.apiBesar.value = boost ? 0.8 + Math.sin(t * 55) * 0.3 : 0;
    for (let i = 0; i < this.roda; i++) {
      // Roda menggantung saat terbang, dan naik turun mengikuti jalan.
      const mau = g.udara ? -0.13 : Math.sin(t * 23 + i * 2.1) * g.kasar * 0.8 * Math.min(1, v / 10);
      this.suspensi[i]! += (mau - this.suspensi[i]!) * Math.min(1, dt * 18);
      this.u.naikRoda.value.setComponent(i, this.suspensi[i]!);
    }
    // Badan miring keluar tikungan, dan pantatnya ikut terbuang saat drift.
    this.miring += (setir * Math.min(1, v / 14) * 0.09 - this.miring) * Math.min(1, dt * 9);
    this.bodi.rotation.set(this.miring + (drift ? drift * 0.05 : 0), 0, (boost ? 0.07 : 0) + Math.sin(t * 38) * 0.004 * Math.min(1, 0.3 + v / 20));
    this.bodi.position.y = this.pegas + (g.udara ? 0.06 : Math.abs(Math.sin(t * 21)) * g.kasar * Math.min(1, v / 12));
    this.lompat = Math.max(0, this.lompat - dt);
    this.supir.position.y = Math.abs(Math.sin(this.lompat * 10.5)) * 0.32 * (this.lompat > 0 ? 1 : 0) + (g.udara ? 0.16 : 0);
    this.lirik *= Math.exp(-dt * 1.8);
    // Kotor sebentar setelah lumpur, dan bersih lagi kena air.
    this.kotor = g.medan === "lumpur" ? Math.min(1, this.kotor + dt * 1.4) : Math.max(0, this.kotor - dt * (g.medan === "air" ? 1.6 : 0.05));
    this.bahan.color.copy(this.bersih).lerp(LUMPUR, this.kotor * 0.62);
    this.lengan(dt, t, g);
    this.supir.rotation.y = -setir * 0.22 - this.lirik * 0.6 + this.toleh;
    this.bodi.updateMatrixWorld(true);
    this.u.bodiM.value.copy(this.bodi.matrixWorld);
    this.u.supirM.value.copy(this.supir.matrixWorld);
  }
  private toleh = 0;
  private lengan(dt: number, t: number, g: Gerak3D) {
    if (this.aksi && (this.aksi.sisa -= dt) <= 0) this.aksi = null;
    const apa = this.aksi?.apa ?? null;
    const kepak = Math.sin(t * 13);
    // Di udara dua tangan terangkat sendiri. Yang lain mengikuti aksi pendeknya.
    const mau: [number, number, number] = apa ? sikapLengan(apa, kepak, t) : [g.udara && g.camarPegang !== true ? 0.8 : 0, 0, 0];
    const cepat = Math.min(1, dt * 14);
    for (const i of [0, 1, 2] as const) this.sikap[i] += (mau[i] - this.sikap[i]) * cepat;
    const m = this.mesh.morphTargetInfluences;
    if (m) for (const i of [0, 1, 2] as const) m[i] = this.sikap[i];
    const toleh = apa === "toleh" ? Math.PI * 0.72 : apa === "ngambek" ? 1.1 : apa === "joget" ? Math.sin(t * 6) * 0.5 : apa === "ngakak" ? Math.sin(t * 30) * 0.05 : 0;
    this.toleh += (toleh - this.toleh) * Math.min(1, dt * 11);
    // Badan terdorong ke belakang saat boost, terpental saat kena, dan lemas saat kalah.
    const condong = (g.boost ? 0.16 : 0) + (g.pusing > 0 ? 0.3 : 0) + (apa === "lemas" ? -0.32 : 0) + (apa === "ngakak" ? Math.abs(kepak) * 0.1 : 0);
    this.condong += (condong - this.condong) * Math.min(1, dt * 9);
    this.supir.rotation.z = this.condong;
    this.supir.rotation.x = -g.setir * Math.min(1, g.v / 14) * 0.12 + (g.pusing > 0 ? Math.sin(t * 16) * 0.14 : 0);
  }
  private condong = 0;
  /** Batas untuk layar HP, dalam meter. Dirapatkan kalau semua kart-nya pemain, karena baju mereka lebih rumit daripada hewan. */
  static batasHp = 13;
  /** Lebih dari 30 meter, bentuk ringannya sudah tidak bisa dibedakan. */
  private batas = Rakit.kasar ? Kart3D.batasHp : 30;
  jarak(d: number) { const g = this.geo[d > this.batas ? 1 : 0]; if (this.mesh.geometry !== g) this.mesh.geometry = g; }
  /** Bentuk yang sedang tidak dipakai juga harus dilepas. */
  lepas() { for (const g of this.geo) g.dispose(); }
  /** Memudar saat terlalu dekat dengan kamera, atau saat kart pasangan berdekatan. */
  tembus(o: number) {
    if (Math.abs(o - this.buram) < 0.01) return;
    this.buram = o;
    const m = this.bahan;
    if (m.transparent !== o < 1) { m.transparent = o < 1; m.needsUpdate = true; }
    m.opacity = o;
    m.depthWrite = o > 0.5;
  }
}
