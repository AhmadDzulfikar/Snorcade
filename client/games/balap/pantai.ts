import * as THREE from "three";
import { acakDari } from "../../../shared/balap/supir";
import { C } from "../../art/svg";
import type { NamaBenda } from "./alam";
import { Gabung } from "./gabung";
import { type Alat, dijalanLain } from "./pulau";
import { Rakit } from "./rakit";

const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";

/** Tribun kayu bertingkat dengan atap kain belang. Menghadap ke +Z. */
function tribun(panjang: number) {
  const r = new Rakit();
  for (let k = 0; k < 3; k++) r.kotak(panjang, 0.24, 1.25, k % 2 ? KAYU : "#D79C5E", { di: [0, 0.75 + k * 0.85, -k * 1.3] }, 0.06).kotak(panjang, 0.62 + k * 0.85, 0.14, "#A9744A", { di: [0, (0.62 + k * 0.85) / 2, 0.55 - k * 1.3] }, 0.03);
  for (const x of [-panjang / 2 + 0.2, 0, panjang / 2 - 0.2]) r.tabung(0.1, 0.12, 6.4, KAYU_TUA, { di: [x, 3.2, -3.3] }, 7).tabung(0.1, 0.12, 5.2, KAYU_TUA, { di: [x, 2.6, 0.75] }, 7);
  const n = Math.round(panjang / 0.9);
  for (let k = 0; k < n; k++) { const x = -panjang / 2 + ((k + 0.5) * panjang) / n; r.kotak(panjang / n + 0.01, 0.1, 5.1, k % 2 ? C.tomat : C.krem, { di: [x, 5.75, -1.3], putar: [0.23, 0, 0] }, 0.02).kotak(panjang / n - 0.06, 0.52, 0.07, k % 2 ? C.tomat : C.krem, { di: [x, 4.92, 1.22] }, 0.03); }
  return r.redup(0, 1.2, 0.35).geometri();
}
/** Warung es kelapa: meja, atap daun, papan nama, dan tumpukan kelapa hijau. */
export function warung() {
  const r = new Rakit().kotak(4.6, 1.15, 1.5, "#5FB597", { di: [0, 0.6, 0.6] }, 0.12).kotak(4.9, 0.16, 1.9, "#E4B376", { di: [0, 1.24, 0.6] }, 0.06).kotak(4.4, 2.6, 0.16, "#D79C5E", { di: [0, 1.4, -1.5] }, 0.05);
  for (const x of [-2.2, 2.2]) for (const z of [-1.45, 1.3]) r.tabung(0.1, 0.12, 3.2, KAYU_TUA, { di: [x, 1.6, z] }, 7);
  // Atap daun kelapa berlapis
  for (let k = 0; k < 4; k++) for (let m = 0; m < 11; m++) for (const s of [-1, 1]) r.kotak(0.56, 0.1, 1.15, ["#C9A24E", "#B98F3E", "#D8B563"][(k + m) % 3]!, { di: [-2.75 + m * 0.55, 4.25 - k * 0.42, s * (0.35 + k * 0.62)], putar: [s * 0.62, 0, 0] }, 0.03);
  r.kotak(3, 0.8, 0.14, C.kunyit, { di: [0, 3.05, 1.72], putar: [0.1, 0, 0] }, 0.1);
  // Gambar kelapa dan sedotan di papan nama
  r.bola(0.27, "#6FB56B", { di: [0, 3.04, 1.84], skala: [1, 1, 0.4] }, 1).kotak(0.05, 0.42, 0.05, C.tomat, { di: [0.14, 3.33, 1.86], putar: [0, 0, -0.35] }, 0.01).bola(0.13, C.susu, { di: [0, 3.19, 1.9], skala: [1.4, 0.5, 0.5] }, 1);
  for (let k = 0; k < 9; k++) r.bola(0.27, k % 3 ? "#6FB56B" : "#8FCB79", { di: [-1.65 + (k % 5) * 0.52 + (k > 4 ? 0.26 : 0), 1.52 + (k > 4 ? 0.4 : 0), 0.7] }, 1);
  for (const x of [1.2, 1.65, 2.05]) r.tabung(0.13, 0.1, 0.36, "#E9A862", { di: [x, 1.5, 0.9] }, 9).kotak(0.03, 0.36, 0.03, C.tomat, { di: [x + 0.04, 1.76, 0.9], putar: [0, 0, -0.25] }, 0.01);
  for (const [x, w] of [[-1.6, C.tomat], [0, "#35607A"], [1.6, C.permen]] as const) r.tabung(0.3, 0.34, 0.12, w, { di: [x, 0.72, 2.4] }, 12).tabung(0.07, 0.07, 0.7, KAYU_TUA, { di: [x, 0.36, 2.4] }, 6);
  return r.redup(0, 0.9, 0.35).geometri();
}
/** Menara penjaga pantai. */
function menara() {
  const r = new Rakit();
  for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) r.tabung(0.12, 0.15, 3.9, C.krem, { di: [x * 1.12, 1.9, z * 1.12], putar: [z * 0.05, 0, -x * 0.05] }, 7);
  r.kotak(3, 0.2, 3, "#D79C5E", { di: [0, 3.7, 0] }, 0.06).kotak(2.3, 1.6, 2.1, C.tomat, { di: [0, 4.6, -0.2] }, 0.14).kotak(1.4, 0.8, 0.1, "#BFE9EC", { di: [0, 4.75, 0.87] }, 0.05).kotak(2.9, 0.16, 2.9, C.krem, { di: [0, 5.5, -0.1], putar: [0.1, 0, 0] }, 0.05);
  for (const x of [-1.4, 0, 1.4]) r.tabung(0.05, 0.05, 0.8, C.krem, { di: [x, 4.15, 1.42] }, 5);
  r.tabung(0.05, 0.05, 2.9, C.krem, { di: [0, 4.52, 1.42], putar: [0, 0, Math.PI / 2] }, 5).cincin(0.44, 0.13, C.susu, { di: [1.62, 3.2, 1.35] }).cincin(0.44, 0.135, C.tomat, { di: [1.62, 3.2, 1.35] }, 0.8).cincin(0.44, 0.135, C.tomat, { di: [1.62, 3.2, 1.35], putar: [0, 0, Math.PI] }, 0.8);
  for (let k = 0; k < 6; k++) r.kotak(0.9, 0.08, 0.14, KAYU, { di: [0, 0.4 + k * 0.6, 1.95 - k * 0.1] }, 0.02);
  for (const x of [-0.45, 0.45]) r.tabung(0.05, 0.05, 3.9, KAYU_TUA, { di: [x, 1.85, 1.7], putar: [-0.16, 0, 0] }, 5);
  return r.tabung(0.05, 0.05, 1.6, C.krem, { di: [0.9, 6.3, -0.8] }, 5).kotak(0.9, 0.5, 0.05, C.kunyit, { di: [1.36, 6.8, -0.8] }, 0.03).redup(0, 1.4, 0.3).geometri();
}
/** Istana pasir raksasa, penanda bagian Pantai. */
function istanaRaksasa() {
  const [a, b, c] = ["#F2CF8C", "#E7BD74", "#F8DFA8"];
  const r = new Rakit().kotak(9.5, 2.4, 7, a, { di: [0, 1.1, 0] }, 0.7).kotak(6.4, 2.6, 4.6, c, { di: [0, 3.1, -0.3] }, 0.55);
  const menaraKecil = (x: number, z: number, y: number, t: number, s: number, w: string) => {
    r.tabung(s * 0.86, s, t, b, { di: [x, y + t / 2, z] }, 14).tabung(s * 1.08, s * 0.9, 0.5, a, { di: [x, y + t, z] }, 14);
    for (let k = 0; k < 7; k++) r.kotak(s * 0.4, 0.42, s * 0.34, c, { di: [x + Math.cos(k * 0.898) * s * 0.92, y + t + 0.4, z + Math.sin(k * 0.898) * s * 0.92], putar: [0, -k * 0.898, 0] }, 0.07);
    r.kerucut(s * 1.05, s * 1.7, w, { di: [x, y + t + 0.25 + s * 0.85, z] }, 14).tabung(0.05, 0.05, 1.1, C.krem, { di: [x, y + t + s * 1.7 + 0.6, z] }, 5).kotak(0.72, 0.4, 0.05, w, { di: [x + 0.38, y + t + s * 1.7 + 0.95, z] }, 0.02);
  };
  for (const [x, z, w] of [[-4.5, -3.1, C.tomat], [4.5, -3.1, "#5FB597"], [-4.5, 3.1, "#5FB597"], [4.5, 3.1, C.tomat]] as const) menaraKecil(x, z, 0, 3.7, 1.35, w);
  menaraKecil(0, -0.6, 3.6, 4.3, 1.75, C.kunyit);
  // Gerbang, jendela kerang, dan parit
  r.bola(1.15, "#9C6B3A", { di: [0, 1, 3.42], skala: [1, 1.35, 0.3] }, 2).cincin(1.15, 0.2, c, { di: [0, 1.25, 3.55] }, Math.PI);
  for (const x of [-2.5, 2.5]) r.bola(0.42, C.permen, { di: [x, 1.7, 3.5], skala: [1.15, 0.95, 0.4] }, 1).bola(0.32, "#9C6B3A", { di: [x * 0.62, 3.7, 2.05], skala: [1, 1.4, 0.3] }, 1);
  return r.redup(-0.3, 2.4, 0.34).geometri();
}
/** Umbul-umbul segitiga di antara dua tiang, melengkung karena beratnya. */
export function umbul(r: Rakit, a: THREE.Vector3, b: THREE.Vector3, n: number) {
  const W = [C.tomat, C.kunyit, "#5FB597", C.permen, C.susu];
  const arah = Math.atan2(b.x - a.x, b.z - a.z);
  for (let k = 0; k < n; k++) {
    const f = (k + 0.5) / n;
    const turun = Math.sin(f * Math.PI) * 1.15;
    const p = a.clone().lerp(b, f);
    r.tambah(new THREE.ConeGeometry(0.34, 0.72, 3), W[k % 5]!, { di: [p.x, p.y - turun - 0.34, p.z], putar: [Math.PI, arah + Math.PI / 2, 0], skala: [1, 1, 0.12] });
    const q = a.clone().lerp(b, (k + 1) / n);
    const p0 = a.clone().lerp(b, k / n);
    p0.y -= Math.sin((k / n) * Math.PI) * 1.15;
    q.y -= Math.sin(((k + 1) / n) * Math.PI) * 1.15;
    const g = new THREE.CylinderGeometry(0.03, 0.03, p0.distanceTo(q), 4);
    const m = new THREE.Matrix4().lookAt(p0, q, new THREE.Vector3(0, 1, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(p0.clone().add(q).multiplyScalar(0.5));
    g.applyMatrix4(m);
    r.tambah(g, C.krem);
  }
}

/** Kart yang sedang ada di arena, supaya pulaunya bisa bereaksi. */
export interface KartLihat { x: number; y: number; z: number; udara: boolean }
export interface Riasan { perbarui: (t: number, kamera: THREE.Vector3, kart: readonly KartLihat[]) => void }

/** Bagian Pantai versi final: 1.090 m sampai 155 m, melewati garis start. */
export function riasPantai({ j, t, tanam, tegak, datar, gerak, bahan, hemat }: Alat): Riasan {
  const rnd = acakDari(77);
  const L = j.panjang;
  const pasang = (g: THREE.BufferGeometry, s: number, d: number, putar: number, skala = 1, turun = 0) => {
    const p = j.titik((s + L) % L, d);
    const o = new THREE.Object3D();
    o.position.set(p.x, t.tinggi(p.x, p.z) - turun, p.z);
    o.rotation.y = -p.arah + putar;
    o.scale.setScalar(skala);
    o.updateMatrix();
    tegak.satu(g, o.matrix);
    return o;
  };
  const tabur = (jenis: NamaBenda, s: number, d: number, skala = 1, putar = rnd() * 6, dy = 0) => {
    const p = j.titik((s + L) % L, d);
    if (dijalanLain(j, j, p.x, p.z, 0.4)) return;
    const q = j.cari(p.x, p.z, null);
    const diJalan = Math.abs(q.d) < j.tembok[q.i]! + 0.6;
    const y = diJalan ? p.y + 0.02 : t.tinggi(p.x, p.z);
    if (y < 0.25 && jenis !== "perahu") return;
    tanam.taruh(jenis, p.x, y + dy, p.z, putar, skala);
  };

  // Lapis 1, dekat jalan: kerang, bintang laut, dan rumput pasir di bahu.
  for (let s = -110; s < 150; s += hemat ? 3.4 : 1.7) for (const sisi of [-1, 1]) {
    const w = j.setengah[j.indeks((s + L) % L)]!;
    const bahu = j.tembok[j.indeks((s + L) % L)]! - w;
    const q = rnd();
    tabur(q < 0.32 ? "kerangA" : q < 0.58 ? "kerangB" : q < 0.7 ? "bintangLaut" : "rumputPasir", s + rnd() * 1.4, sisi * (w + 0.7 + rnd() * (bahu - 1.1)), 0.85 + rnd() * 0.6);
    if (rnd() < 0.75) tabur("rumputPasir", s + rnd() * 1.6, sisi * (w + bahu + 0.55 + rnd() * 1.6), 1 + rnd() * 0.8);
    if (rnd() < 0.2) tabur(rnd() < 0.5 ? "batuA" : "batuB", s, sisi * (w + bahu + 1.2 + rnd() * 2.4), 0.45 + rnd() * 0.5);
  }

  // Lapis 2: orang berjemur, istana pasir kecil, papan selancar, bola, dan peti.
  const payung = ["payungA", "payungB", "payungC"] as const;
  for (let s = -106, k = 0; s < 150; s += 8.5, k++) {
    const dekatStart = s > -8 && s < 46;
    if (!dekatStart) tabur(payung[k % 3]!, s + rnd() * 3, 15.5 + rnd() * 6, 1.05, -1.2 + rnd() * 2.4);
    if (k % 2 === 0) tabur(payung[(k + 1) % 3]!, s + 3 + rnd() * 2, -14.6 - rnd() * 2.6, 0.95, rnd() * 6);
    if (k % 3 === 1) tabur("istanaPasir", s + 4, (k % 2 ? 1 : -1) * (14.4 + rnd() * 1.2), 0.85 + rnd() * 0.3);
    if (k % 3 === 0) { tabur(k % 2 ? "papanA" : "papanB", s + 6, 14 + rnd(), 1.1, rnd() * 0.8 - 0.4, -0.35); tabur(k % 2 ? "papanB" : "papanA", s + 6.9, 14.4 + rnd(), 1, rnd() * 0.8 - 0.4, -0.35); }
    if (k % 4 === 2) tabur("bolaPantai", s + 1.5, (k % 8 === 2 ? 1 : -1) * 14, 1.1);
    // Penonton santai di sepanjang pagar.
    if (!dekatStart) for (let m = 0; m < 3; m++) if (rnd() < 0.62) { const sisi = rnd() < 0.62 ? 1 : -1; const st = s + m * 1.5 + rnd(); tabur((["katak", "kudanil", "hantu"] as const)[Math.floor(rnd() * 3)]!, st, sisi * (13 + rnd() * 0.8), 1.05 + rnd() * 0.2, -j.titik((st + L) % L, 0).arah + (sisi > 0 ? Math.PI : 0)); }
  }

  // Lapis 3: kelompok kelapa dan semak yang menutup pandangan ke bukit.
  for (let s = -112; s < 152; s += hemat ? 11 : 6.5) {
    const n = 1 + Math.floor(rnd() * 2.4);
    for (let m = 0; m < n; m++) tabur((["kelapaA", "kelapaB", "kelapaC"] as const)[Math.floor(rnd() * 3)]!, s + rnd() * 5, 23.5 + rnd() * 11, 0.95 + rnd() * 0.45, rnd() * 6, -0.15);
    tabur(rnd() < 0.5 ? "semakA" : "semakB", s + rnd() * 5, 21.5 + rnd() * 10, 0.9 + rnd() * 0.7);
    if (rnd() < 0.4) tabur((["kelapaA", "kelapaB"] as const)[Math.floor(rnd() * 2)]!, s + rnd() * 4, -15.5 - rnd() * 2.5, 0.85 + rnd() * 0.3, rnd() * 6, -0.15);
  }

  // Penanda bagian: tribun di garis start, warung, menara, istana raksasa, dan perahu.
  const kiri = Math.PI;
  for (const [s, p] of [[13, 13], [30, 13]] as const) {
    const o = pasang(tribun(p), s, 15.3, kiri, 1, 0.1);
    for (let baris = 0; baris < 3; baris++) for (let x = -p / 2 + 0.9; x < p / 2 - 0.4; x += 1.25) {
      if (rnd() < 0.14) continue;
      const v = new THREE.Vector3(x + rnd() * 0.3, 0.87 + baris * 0.85, -baris * 1.3).applyEuler(o.rotation).add(o.position);
      tanam.taruh((["katak", "kudanil", "hantu"] as const)[Math.floor(rnd() * 3)]!, v.x, v.y, v.z, o.rotation.y, 0.92 + rnd() * 0.16);
    }
  }
  pasang(warung(), 58, 17.6, kiri, 1.12);
  pasang(menara(), 78, -15.2, 0.2, 1.05);
  pasang(menara(), -62, 18.5, kiri - 0.3, 1.05);
  pasang(istanaRaksasa(), 98, 25, kiri + 0.35, 1.1, 0.2);
  pasang(warung(), -92, 18, kiri + 0.1, 1.08);

  // Tikungan menuju dermaga: perahu yang ditarik ke pasir, jaring voli, api unggun, dan papan arah.
  /** Geser ke arah jalan sampai berdiri di pasir kering. */
  const kering = (x: number, z: number) => { while (z > 13.5 && t.tinggi(x, z) < 0.7) { z -= 0.7; x -= 0.45; } return [x, z] as const; };
  const darat = (g: THREE.BufferGeometry, x0: number, z0: number, putar: number, skala = 1, naik = 0) => {
    const [x, z] = kering(x0, z0);
    const o = new THREE.Object3D();
    o.position.set(x, t.tinggi(x, z) + naik, z);
    o.rotation.y = putar;
    o.scale.setScalar(skala);
    o.updateMatrix();
    tegak.satu(g, o.matrix);
  };
  darat(tanam.bentuk("perahu"), 97, 21.5, 0.5, 1.25, 0.05);
  darat(tanam.bentuk("perahu"), 84, 24.5, -0.25, 1.15, 0.05);
  const jaring = new Rakit();
  for (const x of [-3.4, 3.4]) jaring.tabung(0.09, 0.11, 2.9, C.krem, { di: [x, 1.4, 0] }, 7).bola(0.16, C.tomat, { di: [x, 2.9, 0] }, 1);
  for (let k = 0; k < 13; k++) jaring.kotak(0.035, 1, 0.035, C.susu, { di: [-3.3 + k * 0.55, 2.2, 0] }, 0.01);
  for (let k = 0; k < 4; k++) jaring.kotak(6.8, k === 3 ? 0.12 : 0.035, 0.04, k === 3 ? C.tomat : C.susu, { di: [0, 1.74 + k * 0.32, 0] }, 0.01);
  darat(jaring.geometri(), 70, 25, 0.12, 1.1);
  const papan = new Rakit().tabung(0.13, 0.16, 3.4, KAYU_TUA, { di: [0, 1.6, 0] }, 7);
  for (const [y, w, a] of [[2.9, C.kunyit, 0.18], [2.2, "#5FB597", -0.22], [1.55, C.permen, 0.1]] as const) papan.kotak(1.7, 0.46, 0.12, w, { di: [0.25, y, 0.12], putar: [0, a, a * 0.3] }, 0.05).kerucut(0.32, 0.4, w, { di: [1.28, y + a * 0.25, 0.12 - a], putar: [0, 0, -Math.PI / 2], skala: [1, 1, 0.22] }, 4);
  darat(papan.bola(0.2, C.krem, { di: [0, 3.35, 0] }, 1).geometri(), 104.5, 12.6, 2.6, 1.15);
  const api = new Rakit();
  for (let k = 0; k < 8; k++) { const a = k * 0.785; api.bola(0.27, "#8FA0A3", { di: [Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.9] }, 1); }
  for (let k = 0; k < 4; k++) api.tabung(0.09, 0.11, 1.4, KAYU_TUA, { di: [Math.cos(k * 0.785) * 0.1, 0.4, Math.sin(k * 0.785) * 0.1], putar: [0.95, k * 1.57, 0] }, 6);
  for (const [s, w] of [[0.42, "#F08A3C"], [0.27, C.kunyit]] as const) api.kerucut(s, s * 2.6, w, { di: [0, 0.35 + s * 1.3, 0] }, 7);
  for (const [x, z, a] of [[1.9, 0.4, 0.3], [-0.6, 1.9, 1.5], [-1.5, -1.3, 2.6]] as const) api.tabung(0.24, 0.26, 1.5, "#A9744A", { di: [x, 0.24, z], putar: [Math.PI / 2, 0, a] }, 8);
  darat(api.geometri(), 108.5, 20.5, 0, 1);
  for (const [n, x0, z0, s] of [["kelapaB", 112.5, 23, 1.05], ["kelapaA", 100, 27, 1.1], ["kelapaC", 90, 29.5, 1], ["semakB", 111, 25, 0.9], ["semakA", 101, 25.5, 0.85], ["papanB", 102, 18.2, 1.1], ["papanA", 100.9, 18.4, 1], ["payungC", 92.5, 17.5, 1], ["batuB", 114, 20, 0.9], ["istanaPasir", 88, 16.4, 0.95], ["kudanil", 110.4, 19.2, 1.05], ["katak", 107, 22.6, 1.05], ["hantu", 106.6, 19, 1]] as const) {
    const [x, z] = n === "katak" ? [x0, z0] : kering(x0, z0);
    if (dijalanLain(j, j, x, z, 0.2)) continue;
    tanam.taruh(n, x, t.tinggi(x, z) - (n.startsWith("papan") ? 0.35 : 0.05), z, n === "kudanil" ? -1.2 : n === "katak" ? 2.6 : rnd() * 6, s);
  }

  // Umbul-umbul melintang di atas jalan sepanjang garis start.
  const kain = new Rakit();
  for (const s of [-46, -28, 26, 44, 62]) {
    const [a, b] = [-1, 1].map((sisi) => { const p = j.titik((s + L) % L, sisi * (j.tembok[j.indeks((s + L) % L)]! + 0.7)); return new THREE.Vector3(p.x, p.y + 6.6, p.z); }) as [THREE.Vector3, THREE.Vector3];
    for (const v of [a, b]) kain.tabung(0.11, 0.15, 7.2, KAYU, { di: [v.x, v.y - 3.3, v.z] }, 7).bola(0.24, C.kunyit, { di: [v.x, v.y + 0.35, v.z] }, 1);
    umbul(kain, a, b, 22);
  }
  tegak.satu(kain.geometri());

  // Perahu cadik terombang-ambing, dan pulau kecil di kejauhan.
  const kapal: { i: number; o: THREE.Object3D; y: number; f: number }[] = [];
  const g = new Rakit();
  for (const [x, z, s] of [[60, -210, 1.5], [-120, -250, 2.1], [215, -150, 1.2], [-230, -190, 1.1]] as const) {
    g.bola(16 * s, "#EFD49C", { di: [x, -5.4 * s, z], skala: [1.5, 0.46, 1] }, 2).bola(11 * s, "#6FB56B", { di: [x, -1.2 * s, z], skala: [1.3, 0.62, 0.95] }, 2).bola(6 * s, "#5FAF6E", { di: [x + 6 * s, 2.4 * s, z], skala: [1.1, 0.8, 1] }, 1);
    for (let k = 0; k < 4; k++) { const [px, pz] = [x + (k - 1.5) * 5 * s, z + Math.sin(k * 2) * 3 * s]; g.tabung(0.35 * s, 0.5 * s, 7 * s, "#9A683D", { di: [px, 6.5 * s, pz], putar: [0, 0, (k - 1.5) * 0.1] }, 5); for (let m = 0; m < 5; m++) g.tambah(new THREE.IcosahedronGeometry(2.3 * s, 0), "#3E9A63", { di: [px + Math.cos(m * 1.257) * 2 * s, 9.9 * s, pz + Math.sin(m * 1.257) * 2 * s], putar: [0, -m * 1.257, -0.45], skala: [1.1, 0.14, 0.42] }); }
  }
  datar.satu(g.geometri());
  const armada = new Gabung(bahan);
  const perahu = armada.daftar(tanam.bentuk("perahu"));
  for (const [x, z, a] of [[18, -46, 0.4], [70, -62, 2.4], [-52, -54, 1.2], [118, -38, 0.1], [-104, -66, 2.9]] as const) {
    const o = new THREE.Object3D();
    o.position.set(x, 0.1, z);
    o.rotation.y = a;
    o.scale.setScalar(1.55);
    o.updateMatrix();
    kapal.push({ i: armada.taruh(perahu, o.matrix), o, y: a, f: x });
  }
  gerak.add(armada.bangun());
  // Camar berputar pelan di atas pantai.
  const camar = new THREE.InstancedMesh(new Rakit().bola(0.3, C.susu, { skala: [1.8, 0.7, 0.8] }, 1).kerucut(0.09, 0.26, C.kunyit, { di: [0.6, 0, 0], putar: [0, 0, -Math.PI / 2] }, 5).kotak(0.42, 0.06, 1.3, C.susu, { di: [0, 0.14, 0.75], putar: [-0.35, 0.18, 0] }, 0.02).kotak(0.42, 0.06, 1.3, C.susu, { di: [0, 0.14, -0.75], putar: [0.35, -0.18, 0] }, 0.02).kotak(0.3, 0.06, 0.4, "#8FA0A3", { di: [-0.05, 0.36, 1.4], putar: [-0.35, 0.3, 0] }, 0.02).kotak(0.3, 0.06, 0.4, "#8FA0A3", { di: [-0.05, 0.36, -1.4], putar: [0.35, -0.3, 0] }, 0.02).geometri(), bahan, 9);
  camar.frustumCulled = false;
  gerak.add(camar);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  return {
    perbarui(w) {
      for (const k of kapal) { k.o.position.y = 0.1 + Math.sin(w * 0.9 + k.f) * 0.16; k.o.rotation.set(Math.sin(w * 0.8 + k.f) * 0.05, k.y, Math.sin(w * 1.1 + k.f) * 0.04); k.o.updateMatrix(); armada.atur(k.i, k.o.matrix); }
      for (let i = 0; i < 9; i++) {
        const a = w * (0.16 + (i % 3) * 0.03) + i * 0.75;
        const jari = 26 + (i % 4) * 7;
        const pusat = i < 5 ? [30, -8] : [120, 34];
        camar.setMatrixAt(i, m.compose(new THREE.Vector3(pusat[0]! + Math.cos(a) * jari * 1.6, 15 + (i % 3) * 3 + Math.sin(w * 1.3 + i) * 0.8, pusat[1]! + Math.sin(a) * jari), q.setFromEuler(e.set(0.3, -a - Math.PI / 2, Math.sin(w * 7 + i) * 0.14)), new THREE.Vector3(1.1, 1.1, 1.1)));
      }
      camar.instanceMatrix.needsUpdate = true;
    },
  };
}
