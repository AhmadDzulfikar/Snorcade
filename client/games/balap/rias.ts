import * as THREE from "three";
import { PULAU } from "../../../shared/balap/lintasan";
import { acakDari } from "../../../shared/balap/supir";
import { C } from "../../art/svg";
import { type NamaBenda, pelepah } from "./alam";
import { Gabung } from "./gabung";
import { type KartLihat, type Riasan, umbul, warung } from "./pantai";
import { type Alat, dijalanLain } from "./pulau";
import { Rakit } from "./rakit";

const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";
const HIJAU = "#5FB597";
const BATU = ["#A8957F", "#B9A58C", "#8FA0A3"] as const;

interface Letak { putar?: number; skala?: number; naik?: number; /** Berdiri di jalan, di tanah, atau di ketinggian tetap. */ alas?: "tanah" | "jalan" | number; ke?: "tegak" | "datar" | "terang"; jauh?: number; /** Boleh berada di badan jalan. */ jalan?: boolean }
/** Bentuk pengganti untuk benda yang dilihat dari jauh. */
const jauhan = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const denganJauh = (penuh: THREE.BufferGeometry, jauh: THREE.BufferGeometry) => { jauhan.set(penuh, jauh); return penuh; };
/** Alat menaruh benda menurut jarak di jalan (`s`) dan geser ke samping (`d`, positif ke dalam pulau). Depannya benda adalah +Z. */
function penata(a: Alat, benih: number) {
  const { j, t, tanam, tegak, datar, terang } = a;
  const L = j.panjang;
  const rnd = acakDari(benih);
  const jadi = new Map<THREE.BufferGeometry, number>();
  const titik = (s: number, d: number) => j.titik((s + L) % L, d);
  const tembok = (s: number) => j.tembok[j.indeks((s + L) % L)]!;
  const bebas = (x: number, z: number, longgar = 0.6) => { const q = j.cari(x, z, null); return Math.abs(q.d) > j.tembok[q.i]! + longgar && !dijalanLain(j, j, x, z, longgar); };
  /** Menghadap ke jalan, dari sisi mana pun. */
  const hadap = (s: number, d: number, putar = 0) => -titik(s, d).arah + (d > 0 ? Math.PI : 0) + putar;
  const matriks = (x: number, y: number, z: number, putar: number, skala: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), putar), new THREE.Vector3(skala, skala, skala));
  function pasang(g: THREE.BufferGeometry, s: number, d: number, o: Letak = {}): { x: number; y: number; z: number } | null {
    const p = titik(s, d);
    if (!o.jalan && !bebas(p.x, p.z)) return null;
    const y = (typeof o.alas === "number" ? o.alas : o.alas === "jalan" ? titik(s, 0).y : t.tinggi(p.x, p.z)) + (o.naik ?? 0);
    const k = o.ke === "datar" ? datar : o.ke === "terang" ? terang : tegak;
    const id = jadi.get(g) ?? jadi.set(g, k.daftar(g, { jauh: o.jauh ?? 230, sederhana: jauhan.get(g), lod: a.hemat ? 22 : 60 })).get(g)!;
    k.taruh(id, matriks(p.x, y, p.z, hadap(s, d, o.putar), o.skala ?? 1));
    return { x: p.x, y, z: p.z };
  }
  const tabur = (jenis: NamaBenda, s: number, d: number, skala = 1, putar = rnd() * 6, dy = -0.08) => { const p = titik(s, d); const y = t.tinggi(p.x, p.z); if (y > 0.3 && bebas(p.x, p.z, 0.3)) tanam.taruh(jenis, p.x, y + dy, p.z, putar, skala); };
  /** Penonton di balik pagar, menghadap jalan. */
  const tonton = (s: number, d: number) => tabur((["katak", "kudanil", "hantu"] as const)[Math.floor(rnd() * 3)]!, s, d, 1 + rnd() * 0.2, hadap(s, d), 0);
  return { rnd, titik, tembok, bebas, hadap, matriks, pasang, tabur, tonton, L };
}

/** Benda yang mengambang, naik turun mengikuti ombak. */
class Ambang {
  private k: Gabung;
  private isi: { i: number; x: number; y: number; z: number; putar: number; skala: number; f: number }[] = [];
  private o = new THREE.Object3D();
  constructor(private a: Alat) { this.k = new Gabung(a.bahan, { bayangan: true }); }
  taruh(g: THREE.BufferGeometry, x: number, z: number, putar: number, skala = 1, y = 0.1) { this.isi.push({ i: this.k.satu(g, new THREE.Matrix4(), { jauh: 260 }), x, y, z, putar, skala, f: x * 0.7 + z }); }
  bangun(a: Alat) { a.gerak.add(this.k.bangun()); return this; }
  perbarui(t: number, kamera: THREE.Vector3) {
    for (const b of this.isi) {
      if (Math.abs(b.x - kamera.x) + Math.abs(b.z - kamera.z) > 320) continue;
      this.o.position.set(b.x, b.y + this.a.air.naik + Math.sin(t * 1.05 + b.f) * 0.17, b.z);
      this.o.rotation.set(Math.sin(t * 0.85 + b.f) * 0.07, b.putar + Math.sin(t * 0.23 + b.f) * 0.09, Math.sin(t * 1.2 + b.f) * 0.055);
      this.o.scale.setScalar(b.skala);
      this.o.updateMatrix();
      this.k.atur(b.i, this.o.matrix);
    }
  }
}

// ---- 2. Dermaga ----

/** Jukung warna-warni dengan mata di haluan. `layar` memberi layar belang. */
function jukung(a: string, b: string, layar: string | null) {
  const r = new Rakit().kotak(4.2, 0.62, 1.15, a, { di: [0, 0.42, 0] }, 0.2).kotak(4.3, 0.16, 1.26, b, { di: [0, 0.74, 0] }, 0.04).kotak(3.2, 0.12, 0.8, KAYU_TUA, { di: [0, 0.8, 0] }, 0.04);
  for (const s of [-1, 1]) r.kerucut(0.44, 1.3, a, { di: [s * 2.5, 0.72, 0], putar: [0, 0, -s * 1.05], skala: [1, 1, 0.8] }, 6).bola(0.17, C.susu, { di: [2.1, 0.62, s * 0.5] }, 1).bola(0.08, C.tinta, { di: [2.2, 0.64, s * 0.58] }, 0).kotak(3.6, 0.13, 0.13, b, { di: [0, 0.24, s * 1.9] }, 0.04);
  for (const x of [-1, 1]) r.kotak(0.1, 0.09, 3.9, KAYU, { di: [x, 0.66, 0] }, 0.03);
  if (layar) {
    r.tabung(0.07, 0.09, 4.6, KAYU, { di: [0.2, 2.9, 0] }, 6);
    for (let k = 0; k < 5; k++) { const l = 2.5 * (1 - k / 5.6); r.kotak(l, 0.62, 0.05, k % 2 ? C.susu : layar, { di: [0.2 - l / 2 + 0.1, 1.75 + k * 0.63, 0] }, 0.02); }
    r.kerucut(0.16, 0.5, layar, { di: [0.2, 5.3, 0] }, 4);
  } else for (const [x, w] of [[-1.1, C.kunyit], [-0.5, C.tomat], [0.8, HIJAU]] as const) r.kotak(0.5, 0.42, 0.55, w, { di: [x, 1.02, 0] }, 0.05);
  return r.redup(0, 0.7, 0.3).geometri();
}
function mercusuar() {
  const r = new Rakit();
  for (const [x, z, b] of [[0, 0, 7.5], [5.2, 2, 4], [-4.6, 2.6, 4.4], [1, -5, 4.2], [-2, 5.2, 3.6]] as const) r.tambah(new THREE.DodecahedronGeometry(b, 0), BATU[Math.round(b) % 3]!, { di: [x, -b * 0.42, z], putar: [x, z, 0] });
  for (let k = 0; k < 6; k++) r.tabung(2.5 - k * 0.2, 2.7 - k * 0.2, 2.6, k % 2 ? C.susu : C.tomat, { di: [0, 3.6 + k * 2.55, 0] }, 12);
  r.tabung(2.1, 2.1, 0.3, C.tinta, { di: [0, 18, 0] }, 12).tabung(1.1, 1.2, 1.9, "#FFF1B8", { di: [0, 19.1, 0] }, 10).kerucut(1.8, 1.7, C.tomat, { di: [0, 20.9, 0] }, 12).bola(0.28, C.kunyit, { di: [0, 21.9, 0] }, 1);
  for (let k = 0; k < 8; k++) r.tabung(0.05, 0.05, 1, C.krem, { di: [Math.cos(k * 0.785) * 2, 18.6, Math.sin(k * 0.785) * 2] }, 4);
  return r.kotak(1.1, 1.9, 0.3, KAYU_TUA, { di: [0, 3.4, 2.6] }, 0.05).kotak(0.6, 0.8, 0.2, "#BFE9EC", { di: [0, 8.6, 2.2] }, 0.05).kotak(0.6, 0.8, 0.2, "#BFE9EC", { di: [0, 13.6, 1.8] }, 0.05).redup(-3, 4, 0.35).geometri();
}
/** Rumah kayu di atas tiang, di samping dermaga. */
function rumahApung(dinding: string, atap: string) {
  const r = new Rakit();
  for (const x of [-2.6, 2.6]) for (const z of [-2, 2]) r.tabung(0.18, 0.2, 5.5, KAYU_TUA, { di: [x, 0.2, z] }, 6);
  r.kotak(6.6, 0.24, 5.4, KAYU, { di: [0, 2.9, 0] }, 0.05).kotak(5, 2.5, 3.6, dinding, { di: [0, 4.25, -0.5] }, 0.05).kotak(1.1, 1.8, 0.12, KAYU_TUA, { di: [-1.2, 3.95, 1.33] }, 0.04).kotak(1.3, 1, 0.1, "#FFF1B8", { di: [1.1, 4.4, 1.33] }, 0.04).kotak(1.5, 0.12, 0.2, C.susu, { di: [1.1, 3.84, 1.36] }, 0.03);
  for (const s of [-1, 1]) r.kotak(5.9, 0.2, 2.9, atap, { di: [0, 6.2, -0.5 + s * 1.15], putar: [s * 0.62, 0, 0] }, 0.05);
  r.kotak(5.9, 0.24, 0.3, C.susu, { di: [0, 6.98, -0.5] }, 0.05);
  for (let k = 0; k < 6; k++) r.kotak(0.1, 0.9, 0.1, C.susu, { di: [-3 + k * 1.2, 3.4, 2.5] }, 0.02);
  return r.kotak(6.2, 0.1, 0.12, C.susu, { di: [0, 3.85, 2.5] }, 0.02).kotak(2.4, 0.7, 0.12, C.kunyit, { di: [0, 5.75, 1.75] }, 0.05).redup(1.5, 4, 0.3).geometri();
}
const tiangLampu = () => new Rakit().tabung(0.08, 0.11, 3.5, KAYU_TUA, { di: [0, 1.75, 0] }, 6).kotak(0.1, 0.1, 0.95, KAYU_TUA, { di: [0, 3.35, 0.4] }, 0.02).geometri();
const lampion = (w: string) => new Rakit().bola(0.3, w, { skala: [1, 1.15, 1] }, 1).tabung(0.14, 0.14, 0.1, C.kunyit, { di: [0, 0.34, 0] }, 6).tabung(0.12, 0.12, 0.1, C.kunyit, { di: [0, -0.34, 0] }, 6).geometri();
function tumpukanDermaga(n: number) {
  const r = new Rakit();
  if (n === 0) return r.tabung(0.42, 0.42, 1.05, "#A9744A", { di: [0, 0.52, 0] }, 9).cincin(0.43, 0.04, "#5E7C86", { di: [0, 0.25, 0], putar: [Math.PI / 2, 0, 0] }).tabung(0.42, 0.42, 1.05, "#9A683D", { di: [0.9, 0.52, 0.2] }, 9).tabung(0.4, 0.4, 1, "#B07B4C", { di: [0.45, 1.5, 0.1] }, 9).redup(0, 1, 0.3).geometri();
  if (n === 1) return r.kotak(1, 0.9, 1, "#D79C5E", { di: [0, 0.45, 0] }, 0.05).kotak(0.9, 0.8, 0.9, KAYU, { di: [1.05, 0.4, 0.1] }, 0.05).kotak(0.85, 0.75, 0.85, "#E4B376", { di: [0.4, 1.28, 0] }, 0.05).bola(0.2, C.tomat, { di: [1.1, 0.95, 0.1] }, 1).bola(0.2, C.kunyit, { di: [0.85, 0.95, -0.1] }, 1).bola(0.2, C.tomat, { di: [1.25, 0.95, -0.2] }, 1).redup(0, 0.9, 0.3).geometri();
  for (let k = 0; k < 4; k++) r.tambah(new THREE.TorusGeometry(0.46 - k * 0.03, 0.1, 5, 12), k % 2 ? "#E9DDBF" : "#D9C79C", { di: [0, 0.1 + k * 0.15, 0], putar: [Math.PI / 2, 0, 0] });
  return r.kotak(0.12, 1.7, 0.12, KAYU_TUA, { di: [-0.9, 0.85, 0] }, 0.03).kotak(0.12, 1.7, 0.12, KAYU_TUA, { di: [1, 0.85, 0] }, 0.03).kotak(2, 0.05, 0.05, C.krem, { di: [0.05, 1.6, 0] }, 0.01).kotak(0.12, 0.46, 0.22, "#7FB6E8", { di: [-0.4, 1.35, 0] }, 0.03).kotak(0.12, 0.46, 0.22, "#E9A862", { di: [0.05, 1.35, 0] }, 0.03).kotak(0.12, 0.46, 0.22, "#7FB6E8", { di: [0.5, 1.35, 0] }, 0.03).geometri();
}
const pelampung = (w: string) => new Rakit().bola(0.62, w, { skala: [1, 0.8, 1] }, 1).tabung(0.12, 0.16, 1, C.susu, { di: [0, 0.75, 0] }, 6).bola(0.16, C.kunyit, { di: [0, 1.32, 0] }, 1).geometri();

export function riasDermaga(a: Alat): Riasan {
  const P = penata(a, 201);
  const { t, hemat, bahan } = a;
  const lampu = tiangLampu();
  const [merah, kuning] = [lampion(C.tomat), lampion(C.kunyit)];
  for (let s = 158, k = 0; s < 326; s += 11, k++) for (const sisi of [-1, 1]) {
    if (s > 236 && s < 254) continue;
    const d = sisi * (P.tembok(s) + 0.55);
    const p = P.pasang(lampu, s, d, { alas: "jalan", jalan: true });
    if (!p) continue;
    const arah = P.hadap(s, d);
    a.terang.taruh(a.terang.daftar(k % 2 ? merah : kuning, { jauh: 200 }), P.matriks(p.x + Math.sin(arah) * 0.8, p.y + 2.95, p.z + Math.cos(arah) * 0.8, 0, 1));
  }
  // Barang dagangan di pinggir, bergantian.
  const barang = [0, 1, 2].map(tumpukanDermaga);
  for (let s = 163, k = 0; s < 322; s += 8.5, k++) if (s < 232 || s > 256) P.pasang(barang[k % 3]!, s, (k % 2 ? 1 : -1) * (P.tembok(s) - 0.95), { alas: "jalan", jalan: true, skala: 0.8, jauh: 110, putar: P.rnd() - 0.5 });
  P.pasang(rumahApung("#F2B8A0", C.tomat), 204, -14.5, { alas: 0, jalan: true });
  P.pasang(rumahApung("#BFE0D2", "#35607A"), 279, -15, { alas: 0, jalan: true });
  P.pasang(rumahApung("#F6DBA2", HIJAU), 311, -16, { alas: 0, jalan: true, putar: 0.2 });
  a.tegak.satu(mercusuar(), P.matriks(206, 0.4, 84, -2.2, 1.15));
  const air = new Ambang(a);
  const model = [jukung(C.tomat, C.krem, C.kunyit), jukung("#35607A", C.kunyit, null), jukung(HIJAU, C.susu, C.tomat), jukung(C.kunyit, C.tomat, null), jukung(C.permen, C.susu, "#35607A"), jukung("#8C6BA8", C.krem, null)];
  for (let k = 0, s = 158; s < 330; s += hemat ? 15 : 9.5, k++) {
    const luar = P.titik(s, -(12.5 + (k % 3) * 6.5));
    if (t.tinggi(luar.x, luar.z) < -0.8) air.taruh(model[k % 6]!, luar.x, luar.z, -luar.arah + (k % 2 ? 0.35 : 2.6), 1.15 + (k % 3) * 0.15);
  }
  for (const [x, z, k] of [[118, 62, 1], [112, 92, 0], [122, 116, 4]] as const) if (t.tinggi(x, z) < 0.2) air.taruh(model[k]!, x, z, k, 1.05, 0.2);
  const apung = [pelampung(C.tomat), pelampung(C.kunyit)];
  for (let s = 170, k = 0; s < 325; s += 13, k++) { const p = P.titik(s, -(10.6 + (k % 2) * 2)); air.taruh(apung[k % 2]!, p.x, p.z, 0, 1, 0); }
  air.bangun(a);

  // Papan yang longgar: melompat saat dilewati, lalu jatuh lagi.
  const papan = new Gabung(bahan);
  const bentuk = papan.daftar(new Rakit().kotak(0.46, 0.09, 11.2, "#D79C5E", {}, 0.02).kotak(0.1, 0.1, 0.1, "#5E7C86", { di: [0, 0.03, 4.8] }, 0.01).kotak(0.1, 0.1, 0.1, "#5E7C86", { di: [0, 0.03, -4.8] }, 0.01).geometri(), { jauh: 120 });
  const longgar: { i: number; x: number; y: number; z: number; arah: number; h: number; v: number; miring: number; sisi: number }[] = [];
  for (const [dari, n] of [[166, 9], [190, 9], [262, 10], [287, 9], [308, 8]] as const) for (let k = 0; k < n; k++) {
    const p = P.titik(dari + k * 0.62, 0);
    longgar.push({ i: papan.taruh(bentuk, P.matriks(p.x, p.y + 0.09, p.z, -p.arah, 1)), x: p.x, y: p.y + 0.09, z: p.z, arah: p.arah, h: 0, v: 0, miring: 0, sisi: k % 2 ? 1 : -1 });
  }
  a.gerak.add(papan.bangun());
  const o = new THREE.Object3D();
  let lalu = 0;
  return {
    perbarui(w, kamera, kart: readonly KartLihat[]) {
      air.perbarui(w, kamera);
      papan.perbarui(kamera);
      const dt = Math.min(0.05, Math.max(0, w - lalu));
      lalu = w;
      if (Math.hypot(kamera.x - 158, kamera.z - 90) > 150) return;
      for (const b of longgar) {
        const [c, s] = [Math.cos(b.arah), Math.sin(b.arah)];
        const kena = b.h < 0.02 && kart.some((k) => !k.udara && Math.abs((k.x - b.x) * c + (k.z - b.z) * s) < 0.75 && Math.abs((k.z - b.z) * c - (k.x - b.x) * s) < 6.5 && Math.abs(k.y - b.y) < 1.5);
        if (kena) { b.v = 2.5 + Math.abs(Math.sin(b.x * 9)) * 1.6; b.miring = b.sisi * 0.09; }
        if (b.h <= 0 && b.v <= 0 && !kena) continue;
        b.v -= 15 * dt;
        b.h = Math.max(0, b.h + b.v * dt);
        if (b.h === 0) { b.v = b.v < -2 ? -b.v * 0.3 : 0; b.miring *= 0.4; }
        o.position.set(b.x, b.y + b.h, b.z);
        o.rotation.set(b.miring * Math.min(1, b.h * 3), -b.arah, 0, "YXZ");
        o.updateMatrix();
        papan.atur(b.i, o.matrix);
      }
    },
  };
}

// ---- 3. Hutan ----

/** Beringin raksasa dengan akar gantung. Tajuknya menaungi dua cabang jalan sekaligus. */
function beringin() {
  const r = new Rakit();
  const rnd = acakDari(5);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; r.tabung(0.9, 1.7, 10.5, k % 2 ? "#8A5A33" : "#9A683D", { di: [Math.cos(a) * 1.9, 4.6, Math.sin(a) * 1.9], putar: [Math.sin(a) * 0.13, 0, -Math.cos(a) * 0.13] }, 7).tabung(0.35, 0.85, 4.4, "#7A4E2B", { di: [Math.cos(a + 0.3) * 4, 0.5, Math.sin(a + 0.3) * 4], putar: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15] }, 6); }
  const W = ["#3E9A63", "#4FA574", "#2F8557", "#57AE72"];
  for (const [x, y, z, b] of [[0, 15.5, 0, 8.6], [8.5, 13.5, 3, 6.4], [-8.6, 13.6, -2, 6.6], [2, 13, -8.8, 6.2], [-3, 13, 8.8, 6.2], [7, 16.5, -5, 5.2], [-6.5, 17, 5, 5], [0, 20, 1, 5.4], [12.5, 11.6, -2.5, 4], [-12.6, 11.8, 3, 4]] as const) r.bola(b, W[Math.round(x + z + 40) % 4]!, { di: [x, y, z], skala: [1.12, 0.74, 1.12] }, 2);
  for (let k = 0; k < 34; k++) { const a = rnd() * Math.PI * 2; const q = 4.5 + rnd() * 9; const l = 2.5 + rnd() * 5; r.tabung(0.05, 0.09, l, "#7A5A3A", { di: [Math.cos(a) * q, 11.6 - l / 2, Math.sin(a) * q] }, 4); }
  // Muka ramah di batangnya, samar-samar.
  for (const s of [-1, 1]) r.bola(0.34, C.tinta, { di: [s * 1.1, 4.6, 3.55], skala: [1, 1.2, 0.4] }, 1).bola(0.4, "#C97A5A", { di: [s * 1.9, 3.7, 3.35], skala: [1, 0.6, 0.4] }, 1);
  return r.cincin(0.85, 0.13, C.tinta, { di: [0, 3.9, 3.6], putar: [Math.PI, 0, 0] }, Math.PI).redup(4, 17, 0.36).geometri();
}
function pohonTinggi(w: readonly [string, string, string]) {
  const r = new Rakit().tabung(0.42, 0.72, 8.4, "#8A5A33", { di: [0, 4, 0] }, 7);
  for (const [x, y, z, b, k] of [[0, 9.6, 0, 3.1, 0], [1.9, 8.3, 0.7, 2.1, 1], [-1.8, 8.5, -0.8, 2.2, 2], [0.2, 11.7, 0.2, 2, 1]] as const) r.bola(b, w[k]!, { di: [x, y, z], skala: [1.1, 0.8, 1.1] }, 1);
  return r.redup(2, 10.5, 0.42).geometri();
}
function pakis() {
  const r = new Rakit();
  for (let k = 0; k < 7; k++) r.tambah(pelepah(1.25, 0.2, 0.95, 3), k % 2 ? "#4FA26E" : "#6FBF7E", { di: [0, 0.05, 0], putar: [0, k * 0.9, 0] });
  return r.redup(0, 0.6, 0.35).geometri();
}
function jamur(w: string, b = 1) {
  const r = new Rakit().tabung(0.2 * b, 0.3 * b, 1.1 * b, C.krem, { di: [0, 0.5 * b, 0] }, 7).tambah(new THREE.SphereGeometry(0.78 * b, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), w, { di: [0, 0.92 * b, 0], skala: [1, 0.72, 1] });
  for (let k = 0; k < 5; k++) r.bola(0.12 * b, C.susu, { di: [Math.cos(k * 1.257) * 0.5 * b, 1.3 * b, Math.sin(k * 1.257) * 0.5 * b], skala: [1, 0.5, 1] }, 0);
  return r.geometri();
}
/** Dahan melengkung di atas jalan, dengan sulur yang menjuntai. */
function gapuraDahan(setengah: number) {
  const r = new Rakit();
  const n = 11;
  for (let k = 0; k < n; k++) {
    const [a, b] = [(k / n) * Math.PI, ((k + 1) / n) * Math.PI];
    const p = (x: number) => new THREE.Vector3(0, Math.sin(x) * 8.2, -Math.cos(x) * setengah);
    const [u, v] = [p(a), p(b)];
    const m = u.clone().add(v).multiplyScalar(0.5);
    r.tabung(0.34 + Math.abs(k - 5) * 0.05, 0.36 + Math.abs(k - 5) * 0.05, u.distanceTo(v) + 0.3, k % 2 ? "#8A5A33" : "#9A683D", { di: [m.x, m.y, m.z], putar: [Math.atan2(v.z - u.z, v.y - u.y), 0, 0] }, 6);
    if (k > 1 && k < n - 1) r.bola(1.35, k % 2 ? "#4FA574" : "#63B884", { di: [(k % 3) - 1, m.y + 0.7, m.z], skala: [1.2, 0.7, 1.1] }, 1);
    if (k > 1 && k < n - 2) for (const x of [-0.5, 0.4]) { const l = 1 + ((k * 7 + (x > 0 ? 3 : 0)) % 5) * 0.32; r.tabung(0.035, 0.035, l, "#4FA26E", { di: [x, m.y - l / 2, m.z + x] }, 3).bola(0.14, k % 2 ? C.permen : C.kunyit, { di: [x, m.y - l, m.z + x] }, 0); }
  }
  return r.redup(0, 6, 0.3).geometri();
}
function rumahPohon() {
  const r = new Rakit().tabung(0.8, 1.2, 7, "#8A5A33", { di: [0, 3.4, 0] }, 8).kotak(5, 0.22, 4.4, KAYU, { di: [0, 4.6, 0] }, 0.05).kotak(3.2, 2.2, 2.6, "#D79C5E", { di: [0, 5.8, -0.4] }, 0.05).kotak(0.9, 1.5, 0.1, KAYU_TUA, { di: [-0.7, 5.45, 0.93] }, 0.03).kotak(0.8, 0.7, 0.1, "#FFF1B8", { di: [0.8, 5.9, 0.93] }, 0.03);
  for (const s of [-1, 1]) r.kotak(3.9, 0.18, 2.3, s > 0 ? "#5FAF6E" : "#4FA574", { di: [0, 7.4, -0.4 + s * 0.9], putar: [s * 0.65, 0, 0] }, 0.05);
  for (const [x, y, z, b] of [[2.6, 8.4, -1.5, 2.2], [-2.8, 8.2, -1.2, 2.3], [0, 9.6, -2, 2.4]] as const) r.bola(b, "#4FA574", { di: [x, y, z], skala: [1.1, 0.8, 1] }, 1);
  for (let k = 0; k < 9; k++) r.kotak(0.75, 0.07, 0.12, KAYU, { di: [-1.6, 0.4 + k * 0.5, 2.1] }, 0.02);
  for (const x of [-2, -1.2]) r.tabung(0.05, 0.05, 4.6, KAYU_TUA, { di: [x, 2.3, 2.1] }, 4);
  return r.redup(0.5, 6, 0.32).geometri();
}

export function riasHutan(a: Alat): Riasan {
  const P = penata(a, 303);
  const { hemat, terang, tegak } = a;
  // Pusat percabangan: di antara jalan utama dan jalur akar.
  const pusat = { x: 78, z: 163 };
  const y = a.t.tinggi(pusat.x, pusat.z);
  tegak.satu(beringin(), P.matriks(pusat.x, y - 0.4, pusat.z, 1.9, 1.08));
  const W = [C.tomat, C.kunyit, C.permen, "#FFB36B"].map((w) => terang.daftar(lampion(w), { jauh: 210 }));
  for (let k = 0; k < 26; k++) { const s = k * 2.4; const q = 5 + (k % 5) * 2.2; terang.taruh(W[k % 4]!, P.matriks(pusat.x + Math.cos(s) * q, y + 6.4 + ((k * 5) % 7) * 0.62, pusat.z + Math.sin(s) * q, 0, 1.35)); }
  const tinggi = [pohonTinggi(["#3E9A63", "#4FA574", "#2F8557"]), pohonTinggi(["#5FAF6E", "#74B565", "#4FA574"]), pohonTinggi(["#69A95B", "#7DBB6B", "#5E9B52"])];
  const [daun, merah, ungu, besar] = [pakis(), jamur(C.tomat), jamur("#8C6BA8", 0.8), jamur("#F2708A", 1.9)];
  for (let s = 322; s < 540; s += hemat ? 5 : 2.7) for (const sisi of [-1, 1]) {
    const w = P.tembok(s);
    const q = P.rnd();
    P.pasang(q < 0.62 ? daun : q < 0.75 ? merah : q < 0.86 ? ungu : daun, s + P.rnd() * 2, sisi * (w + 0.9 + P.rnd() * 1.8), { ke: "datar", jauh: 62, skala: 0.8 + P.rnd() * 0.6, putar: P.rnd() * 6 });
    P.tabur(P.rnd() < 0.5 ? "rumputA" : P.rnd() < 0.5 ? "bungaA" : "bungaB", s + P.rnd() * 2, sisi * (w + 0.6 + P.rnd() * 2.6), 1.1 + P.rnd() * 0.7);
    if (P.rnd() < 0.42) P.pasang(tinggi[Math.floor(P.rnd() * 3)]!, s, sisi * (w + 3.4 + P.rnd() * 9), { skala: 0.8 + P.rnd() * 0.45, putar: P.rnd() * 6, naik: -0.3, jauh: hemat ? 90 : 170 });
    if (P.rnd() < 0.3) P.tabur(P.rnd() < 0.5 ? "semakA" : "semakB", s, sisi * (w + 2 + P.rnd() * 5), 1 + P.rnd() * 0.6);
    if (P.rnd() < 0.13) P.tabur(P.rnd() < 0.5 ? "rimbunA" : "rimbunB", s, sisi * (w + 5 + P.rnd() * 8), 0.9 + P.rnd() * 0.5);
  }
  const gapura = gapuraDahan(9.7);
  for (const s of [392, 452, 512]) P.pasang(gapura, s, 0, { alas: "jalan", jalan: true });
  for (const [s, d] of [[366, -11], [384, 11.5], [418, -12], [437, 12.5], [470, -12], [497, 11.5], [526, -11.5]] as const) P.pasang(besar, s, d, { putar: s });
  P.pasang(rumahPohon(), 424, 16.5, { skala: 1.1 });
  P.pasang(rumahPohon(), 506, -16, { skala: 1, putar: 0.3 });
  for (let s = 330; s < 530; s += 9) if (P.rnd() < 0.6) P.tonton(s, (P.rnd() < 0.5 ? -1 : 1) * (P.tembok(s) + 1.4));
  // Berkas cahaya di sela daun: terang di atas, hilang sebelum sampai tanah dan di pinggirnya. Satu mesh, tembus pandang.
  if (!hemat) {
    const [pos, rona]: [number[], number[]] = [[], []];
    for (const [s, d] of [[378, 2], [408, -3], [441, 2.5], [466, -2], [492, 3]] as const) for (let b = 0; b < 4; b++) {
      const p = P.titik(s + b * 2.1, d + b * 0.8);
      const q = P.titik(s, 0);
      const [nx, nz] = [Math.cos(q.arah + b * 0.5), Math.sin(q.arah + b * 0.5)];
      const atas = (l: number) => [p.x - 3.4 + nx * l * 0.5, p.y + 8.2, p.z - 3.6 + nz * l * 0.5];
      const bawah = (l: number) => [p.x + nx * l, p.y + 0.2, p.z + nz * l];
      // Tiga pita: pinggirnya gelap, jadi tidak pernah ada garis tegas.
      for (const [l0, l1, t0, t1] of [[-1.5, 0, 0, 1], [0, 1.5, 1, 0]] as const) { pos.push(...atas(l0), ...atas(l1), ...bawah(l0), ...atas(l1), ...bawah(l1), ...bawah(l0)); for (const t of [t0, t1, 0, t1, 0, 0]) rona.push(t * 0.3, t * 0.27, t * 0.17); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    o.renderOrder = 4;
    a.gerak.add(o);
  }
  return { perbarui() {} };
}

// ---- 4. Goa ----

/** Gugus kristal: satu besar di tengah, beberapa kecil mengelilinginya. */
function gugus(w: string, muda: string, benih: number) {
  const r = new Rakit();
  const rnd = acakDari(benih);
  r.kerucut(0.46, 3.1, w, { di: [0, 1.4, 0], putar: [0.08, 0, 0.1] }, 5);
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + rnd(); const l = 0.9 + rnd() * 1.3; r.kerucut(0.26 + rnd() * 0.1, l, k % 2 ? muda : w, { di: [Math.cos(a) * 0.62, l * 0.36, Math.sin(a) * 0.62], putar: [Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6] }, 5); }
  return r.geometri();
}
/** Air terjun: garis-garis yang mengalir turun, lebih buram di pinggir dan di bawah. */
export function bahanAirTerjun() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { waktu: { value: 0 } }]),
    vertexShader: "varying vec2 v;\n#include <fog_pars_vertex>\nvoid main(){ v = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}",
    fragmentShader: `uniform float waktu; varying vec2 v;
      #include <fog_pars_fragment>
      float acak(float x){ return fract(sin(x * 91.7) * 4375.5); }
      void main(){
        float n = 26.0; float k = floor(v.x * n); float f = fract(v.x * n);
        float laju = 1.1 + acak(k) * 0.7;
        float garis = smoothstep(0.25, 0.75, sin((v.y * (5.0 + acak(k + 3.0) * 3.0) + waktu * laju * 4.0 + acak(k) * 9.0)) * 0.5 + 0.5) * smoothstep(0.5, 0.2, abs(f - 0.5));
        float busa = smoothstep(0.24, 0.0, v.y + sin(v.x * 40.0 + waktu * 5.0) * 0.03);
        float tepi = smoothstep(0.36, 0.5, abs(v.x - 0.5));
        vec3 c = mix(vec3(0.36, 0.80, 0.86), vec3(0.95, 1.0, 1.0), max(garis * 0.75, busa));
        gl_FragColor = vec4(c, clamp(0.34 + garis * 0.34 + busa * 0.5 + tepi * 0.35, 0.0, 0.93));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
export function riasGoa(a: Alat): Riasan {
  const P = penata(a, 404);
  const { j, hemat } = a;
  const nyala = new Gabung(new THREE.MeshBasicMaterial({ vertexColors: true }), { terima: false });
  const model = [gugus("#7FE8D8", "#C9FFF4", 1), gugus("#F29AD6", "#FFD3F0", 2), gugus("#9DB2FF", "#DCE4FF", 3)].map((g) => nyala.daftar(g, { jauh: 150 }));
  const kristal: { i: number; x: number; z: number; panas: number }[] = [];
  const m = new THREE.Matrix4();
  for (let s = 548, k = 0; s < 640; s += hemat ? 6.2 : 4.1, k++) for (const sisi of [-1, 1]) {
    const d = sisi * (P.tembok(s) + 0.1 + P.rnd() * 0.7);
    const p = P.titik(s + P.rnd() * 2, d);
    const alas = P.titik(s, 0).y;
    kristal.push({ i: nyala.taruh(model[(k + (sisi > 0 ? 1 : 0)) % 3]!, m.compose(new THREE.Vector3(p.x, alas - 0.1, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, P.rnd() * 6, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.72 + P.rnd() * 0.55))), x: p.x, z: p.z, panas: 0 });
    // Kristal kecil menggantung dari langit-langit.
    if (P.rnd() < 0.7) { const q = P.titik(s, sisi * (1.5 + P.rnd() * 4)); kristal.push({ i: nyala.taruh(model[(k + 2) % 3]!, m.compose(new THREE.Vector3(q.x, alas + 7.4 - Math.abs(P.rnd()), q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, P.rnd() * 6, 0)), new THREE.Vector3(0.55, 0.55, 0.55))), x: q.x, z: q.z, panas: 0 }); }
  }
  a.gerak.add(nyala.bangun());
  // Jamur bercahaya dan batu di kaki dinding.
  const cahaya = [jamur("#7FE8D8", 0.62), jamur("#F29AD6", 0.55)];
  for (let s = 546; s < 642; s += 5) for (const sisi of [-1, 1]) if (P.rnd() < 0.7) P.pasang(cahaya[Math.floor(P.rnd() * 2)]!, s, sisi * (P.tembok(s) - 0.5 - P.rnd() * 0.5), { alas: "jalan", jalan: true, ke: "terang", jauh: 70, putar: P.rnd() * 6 });
  // Tirai air di mulut keluar, dan dua di jurang Tebing.
  const air = bahanAirTerjun();
  const tirai = (x: number, z: number, atas: number, bawah: number, lebar: number, arah: number) => {
    const g = new THREE.PlaneGeometry(lebar, atas - bawah, 1, 1);
    const o = new THREE.Mesh(g, air);
    o.position.set(x, (atas + bawah) / 2, z);
    o.rotation.y = arah;
    o.renderOrder = 5;
    a.gerak.add(o);
  };
  const keluar = P.titik(642.5, 0);
  tirai(keluar.x, keluar.z, keluar.y + 8.6, keluar.y - 0.3, 17.4, -keluar.arah + Math.PI / 2);
  const bibir = new Rakit();
  for (let k = -4; k <= 4; k++) { const p = P.titik(642, k * 2.05); bibir.bola(1.15, k % 2 ? "#F4FBFF" : "#DDF4F2", { di: [p.x, p.y + 8.5 - Math.abs(k) * 0.42, p.z], skala: [1, 0.6, 1] }, 1); }
  for (const sisi of [-1, 1]) for (let k = 0; k < 5; k++) { const p = P.titik(641 + k * 0.7, sisi * (7.4 + (k % 2) * 0.9)); bibir.bola(0.75 + (k % 3) * 0.2, "#F4FBFF", { di: [p.x, p.y + 0.2, p.z], skala: [1, 0.7, 1] }, 1); }
  a.datar.satu(bibir.geometri());
  const [t0, t1] = [P.titik(691.5, 13), P.titik(712, -12.5)];
  tirai(t0.x, t0.z, 8.2, -1, 9, -t0.arah + Math.PI / 2);
  tirai(t1.x, t1.z, 5, -1, 8, -t1.arah + Math.PI / 2);
  const w = new THREE.Color();
  const pusat = j.titik(595, 0);
  return {
    perbarui(t, kamera, kart) {
      air.uniforms.waktu!.value = t;
      const jauh = Math.hypot(kamera.x - pusat.x, kamera.z - pusat.z);
      nyala.perbarui(kamera);
      if (jauh > 130) return;
      for (const k of kristal) {
        // Kart yang lewat membangunkan kristalnya, lalu cahayanya pelan-pelan padam.
        let dekat = 1e9;
        for (const x of kart) dekat = Math.min(dekat, Math.hypot(x.x - k.x, x.z - k.z));
        const mau = dekat < 12 ? 1 : 0;
        const tadi = k.panas;
        k.panas += (mau - k.panas) * (mau ? 0.22 : 0.025);
        if (Math.abs(k.panas - tadi) < 0.002) continue;
        const f = 0.62 + k.panas * 1.15 + Math.sin(t * 7 + k.x) * 0.05 * k.panas;
        nyala.warnai(k.i, w.setRGB(f, f, f));
      }
    },
  };
}

// ---- 5. Tebing ----

function pilar(tinggi: number, benih: number) {
  const r = new Rakit();
  const rnd = acakDari(benih);
  for (let k = 0, y = -4; y < tinggi; k++) { const b = 3.2 - (y / tinggi) * 1.2 + rnd() * 0.5; r.tambah(new THREE.DodecahedronGeometry(b, 0), BATU[k % 3]!, { di: [(rnd() - 0.5) * 0.9, y, (rnd() - 0.5) * 0.9], putar: [rnd() * 3, rnd() * 3, 0], skala: [1, 0.8, 1] }); y += b * 1.05; }
  return r.bola(2.7, "#6FB56B", { di: [0, tinggi + 0.4, 0], skala: [1.15, 0.45, 1.1] }, 1).bola(1.2, "#8FCB79", { di: [1.4, tinggi + 0.9, 0.6], skala: [1, 0.7, 1] }, 1).redup(-2, tinggi, 0.25).geometri();
}
const tiangBaling = () => new Rakit().tabung(0.12, 0.17, 5.4, C.susu, { di: [0, 2.7, 0] }, 6).bola(0.2, C.kunyit, { di: [0, 5.4, 0.18] }, 1).geometri();
function baling(w: string, b: string) { const r = new Rakit(); for (let k = 0; k < 6; k++) r.kotak(0.62, 1.7, 0.06, k % 2 ? w : b, { di: [Math.sin(k * 1.047) * 0.95, Math.cos(k * 1.047) * 0.95, 0], putar: [0.22, 0, -k * 1.047] }, 0.02); return r.geometri(); }
/** Teropong dan papan lihat, tempat menikmati kepala kura-kura. */
function gardu() {
  const r = new Rakit().kotak(5.6, 0.24, 4, KAYU, { di: [0, 0.5, 0] }, 0.05).kotak(5.6, 0.12, 0.14, C.krem, { di: [0, 1.6, 1.95] }, 0.03).kotak(5.6, 0.12, 0.14, C.krem, { di: [0, 1.1, 1.95] }, 0.03);
  for (const x of [-2.7, 0, 2.7]) r.kotak(0.16, 1.3, 0.16, KAYU_TUA, { di: [x, 1.05, 1.95] }, 0.03);
  for (const x of [-2.5, 2.5]) r.tabung(0.1, 0.12, 3.6, KAYU_TUA, { di: [x, 2.3, -1.6] }, 6).tabung(0.1, 0.12, 3.1, KAYU_TUA, { di: [x, 2, 1.7] }, 6);
  for (let k = 0; k < 7; k++) r.kotak(0.86, 0.1, 4.6, k % 2 ? C.susu : "#35607A", { di: [-2.55 + k * 0.85, 3.86, 0], putar: [0.13, 0, 0] }, 0.02);
  return r.tabung(0.07, 0.07, 1.2, "#5E7C86", { di: [1.2, 1.2, 1.2] }, 5).tabung(0.13, 0.19, 0.8, C.kunyit, { di: [1.2, 1.9, 1.4], putar: [1.35, 0, 0] }, 8).redup(0, 1.4, 0.3).geometri();
}
export function riasTebing(a: Alat): Riasan {
  const P = penata(a, 505);
  const { hemat, bahan } = a;
  const batu = [pilar(9, 1), pilar(13, 2), pilar(6.5, 3)];
  for (const [s, d, k, y] of [[664, -26, 1, -2], [700, -19, 0, -4], [702, 20, 2, -4], [716, -30, 1, -5], [690, -36, 0, -5], [733, -24, 2, -3], [652, 22, 2, 5], [742, -34, 0, -4], [676, 24, 0, 3]] as const) P.pasang(batu[k]!, s, d, { alas: y, jalan: true, putar: s, skala: 1.1 });
  for (let s = 648; s < 752; s += hemat ? 5 : 2.6) for (const sisi of [-1, 1]) {
    if (s > 686 && s < 712) continue;
    const w = P.tembok(s);
    P.tabur(P.rnd() < 0.7 ? "rumputA" : P.rnd() < 0.5 ? "bungaB" : "bungaA", s, sisi * (w + 1.2 + P.rnd() * 4), 1.1 + P.rnd() * 0.8);
    if (P.rnd() < 0.3) P.tabur(P.rnd() < 0.5 ? "batuA" : "batuB", s, sisi * (w + 1.8 + P.rnd() * 5), 0.7 + P.rnd() * 0.8);
    if (P.rnd() < 0.2) P.tabur(P.rnd() < 0.5 ? "semakA" : "semakB", s, sisi * (w + 3 + P.rnd() * 6), 1 + P.rnd() * 0.5);
  }
  const g = gardu();
  for (const [s, d] of [[668, 13.6], [724, 13.8], [738, -13.4]] as const) {
    P.pasang(g, s, d, { naik: 0.1 });
    for (let k = 0; k < 4; k++) { const p = P.titik(s - 1.8 + k * 1.2, d + (d > 0 ? 0.5 : -0.5)); a.tanam.taruh((["hantu", "katak", "kudanil"] as const)[k % 3]!, p.x, a.t.tinggi(p.x, p.z) + 0.75, p.z, P.hadap(s, d), 1); }
  }
  // Umbul-umbul di atas jalan sebelum loncatan.
  const kain = new Rakit();
  for (const s of [652, 666]) { const [p, q] = [-1, 1].map((k) => { const x = P.titik(s, k * (P.tembok(s) + 0.6)); return new THREE.Vector3(x.x, x.y + 6.2, x.z); }) as [THREE.Vector3, THREE.Vector3]; for (const v of [p, q]) kain.tabung(0.1, 0.14, 6.6, KAYU, { di: [v.x, v.y - 3.1, v.z] }, 6); umbul(kain, p, q, 18); }
  a.tegak.satu(kain.geometri());
  // Baling-baling di tepi tebing, berputar terus.
  const putar = new Gabung(bahan, { bayangan: true });
  const model = [baling(C.tomat, C.susu), baling(C.kunyit, HIJAU), baling("#35607A", C.permen)].map((x) => putar.daftar(x, { jauh: 220 }));
  const tiang = tiangBaling();
  const isi: { i: number; x: number; y: number; z: number; arah: number; f: number }[] = [];
  for (const [s, d] of [[657, -13], [661, 14.6], [679, -13.5], [683, 14], [718, -13], [729, -13.6], [747, 13.5]] as const) {
    const p = P.pasang(tiang, s, d, {});
    if (p) isi.push({ i: putar.taruh(model[isi.length % 3]!, new THREE.Matrix4()), x: p.x, y: p.y + 5.4, z: p.z, arah: P.hadap(s, d, d > 0 ? 0.7 : -0.7), f: s });
  }
  a.gerak.add(putar.bangun());
  // Kawanan burung melintas di depan kepala kura-kura.
  const burung = new THREE.InstancedMesh(new Rakit().kotak(0.7, 0.14, 0.2, C.susu, {}, 0.03).kotak(0.34, 0.05, 1.1, C.susu, { di: [0, 0.16, 0.6], putar: [-0.4, 0, 0] }, 0.02).kotak(0.34, 0.05, 1.1, C.susu, { di: [0, 0.16, -0.6], putar: [0.4, 0, 0] }, 0.02).geometri(), bahan, 14);
  burung.frustumCulled = false;
  a.gerak.add(burung);
  const o = new THREE.Object3D();
  return {
    perbarui(t, kamera) {
      if (Math.hypot(kamera.x + 190, kamera.z - 172) > 230) { burung.visible = false; return; }
      burung.visible = true;
      putar.perbarui(kamera);
      for (const b of isi) { o.position.set(b.x + Math.sin(b.arah) * 0.3, b.y, b.z + Math.cos(b.arah) * 0.3); o.rotation.set(0, b.arah, t * 2.2 + b.f, "YXZ"); o.scale.setScalar(1); o.updateMatrix(); putar.atur(b.i, o.matrix); }
      for (let i = 0; i < 14; i++) { const f = t * 0.11 + i * 0.045 + (i % 3) * 0.02; const x = Math.cos(f) * 46; o.position.set(-262 + x, 23 + (i % 4) * 1.6 + Math.sin(t * 2 + i) * 0.5, 172 + Math.sin(f) * 58); o.rotation.set(Math.sin(t * 9 + i) * 0.2, -f - Math.PI / 2, 0); o.scale.setScalar(1.3); o.updateMatrix(); burung.setMatrixAt(i, o.matrix); }
      burung.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- 6. Kampung ----

/** Rumah panggung dengan tangga, teras, dan jendela terang. */
function rumahPanggung(dinding: string, atap: string, daun: string) {
  const r = new Rakit();
  for (const x of [-2.4, 0, 2.4]) for (const z of [-1.8, 1.8]) r.kotak(0.3, 1.7, 0.3, KAYU_TUA, { di: [x, 0.7, z] }, 0.04);
  r.kotak(6, 0.22, 5, KAYU, { di: [0, 1.6, 0.2] }, 0.05).kotak(5.2, 2.5, 3.5, dinding, { di: [0, 2.9, -0.5] }, 0.05).kotak(5.3, 0.2, 3.6, C.susu, { di: [0, 1.85, -0.5] }, 0.04);
  for (const s of [-1, 1]) r.kotak(6.5, 0.2, 3.2, atap, { di: [0, 5, -0.5 + s * 1.2], putar: [s * 0.66, 0, 0] }, 0.05).kotak(0.12, 1.5, 2.2, dinding, { di: [s * 2.55, 4.7, -0.5], putar: [Math.PI / 4, 0, 0], skala: [1, 0.72, 0.5] }, 0.02);
  r.kotak(6.5, 0.26, 0.4, C.susu, { di: [0, 5.92, -0.5] }, 0.05).kotak(1, 1.8, 0.1, daun, { di: [0, 2.6, 1.3] }, 0.04).bola(0.07, C.kunyit, { di: [0.34, 2.55, 1.38] }, 0);
  for (const s of [-1, 1]) r.kotak(1.05, 0.95, 0.08, "#FFF1B8", { di: [s * 1.7, 3, 1.28] }, 0.03).kotak(0.3, 1.05, 0.1, daun, { di: [s * 1.7 - 0.72, 3, 1.34] }, 0.03).kotak(0.3, 1.05, 0.1, daun, { di: [s * 1.7 + 0.72, 3, 1.34] }, 0.03).kotak(1.9, 0.09, 0.1, C.susu, { di: [s * 1.95, 2.45, 2.55] }, 0.02).kotak(0.1, 0.8, 0.1, C.susu, { di: [s * 1, 2.05, 2.55] }, 0.02).kotak(0.1, 0.8, 0.1, C.susu, { di: [s * 2.8, 2.05, 2.55] }, 0.02).bola(0.3, "#6FB56B", { di: [s * 2.5, 2.0, 2.2] }, 1).bola(0.13, C.tomat, { di: [s * 2.5, 2.25, 2.35] }, 0);
  for (let k = 0; k < 4; k++) r.kotak(1.3, 0.12, 0.4, KAYU, { di: [0, 1.35 - k * 0.36, 2.9 + k * 0.32] }, 0.03);
  // Dari jauh: panggung, dinding, atap, pintu, dan dua jendela yang menyala.
  const q = new Rakit().kotak(6, 0.22, 5, KAYU, { di: [0, 1.6, 0.2] }, 0).kotak(5.2, 2.5, 3.5, dinding, { di: [0, 2.9, -0.5] }, 0).kotak(1, 1.8, 0.1, daun, { di: [0, 2.6, 1.3] }, 0);
  for (const s of [-1, 1]) q.kotak(6.5, 0.2, 3.2, atap, { di: [0, 5, -0.5 + s * 1.2], putar: [s * 0.66, 0, 0] }, 0).kotak(1.05, 0.95, 0.08, "#FFF1B8", { di: [s * 1.7, 3, 1.28] }, 0).kotak(0.24, 1.5, 4.4, KAYU_TUA, { di: [s * 2.4, 0.7, 0.2] }, 0);
  return denganJauh(r.redup(0, 3.4, 0.32).geometri(), q.redup(0, 3.4, 0.32).geometri());
}
/** Tali jemuran dengan baju, sarung, dan handuk. */
function jemuran(n: number) {
  const r = new Rakit();
  const W = [C.tomat, C.susu, "#7FB6E8", C.kunyit, C.permen, HIJAU, "#8C6BA8"];
  for (const x of [-2.9, 2.9]) r.tabung(0.07, 0.09, 2.7, KAYU_TUA, { di: [x, 1.3, 0] }, 5).kotak(0.08, 0.08, 0.8, KAYU_TUA, { di: [x, 2.5, 0] }, 0.02);
  r.kotak(5.8, 0.03, 0.03, C.krem, { di: [0, 2.5, 0] }, 0.01);
  for (let k = 0; k < 5; k++) {
    const [x, w] = [-2.2 + k * 1.1, W[(k * 3 + n) % 7]!];
    if ((k + n) % 3 === 0) r.kotak(0.9, 1.3, 0.05, w, { di: [x, 1.82, 0], putar: [0.08, 0, 0] }, 0.02).kotak(0.9, 0.14, 0.06, C.susu, { di: [x, 1.4, 0.03], putar: [0.08, 0, 0] }, 0.02);
    else r.kotak(0.62, 0.78, 0.07, w, { di: [x, 2.04, 0], putar: [0.1, 0, 0] }, 0.03).kotak(1, 0.26, 0.06, w, { di: [x, 2.3, 0] }, 0.03);
  }
  return r.geometri();
}
/** Umbul-umbul 17-an: bambu melengkung dengan kain panjang bergelombang. */
function umbulTinggi(w: string, b: string) {
  const r = new Rakit();
  for (let k = 0; k < 7; k++) { const f = k / 7; r.tabung(0.05, 0.065, 1.05, "#CDAE52", { di: [f * f * 1.5, 0.5 + k, 0], putar: [0, 0, -f * 0.45] }, 5); }
  for (let k = 0; k < 8; k++) { const f = 0.3 + k * 0.08; r.kotak(0.62 - k * 0.03, 0.64, 0.05, k % 2 ? w : b, { di: [f * f * 1.5 + 0.38, 0.5 + f * 7, Math.sin(k * 1.1) * 0.12], putar: [0, Math.sin(k) * 0.25, -f * 0.4] }, 0.02); }
  const q = new Rakit();
  for (let k = 0; k < 3; k++) { const f = (k * 2.33 + 0.6) / 7; q.kotak(0.1, 2.45, 0.1, "#CDAE52", { di: [f * f * 1.5, f * 7 + 0.55, 0], putar: [0, 0, -f * 0.45] }, 0); }
  for (let k = 0; k < 4; k++) { const f = 0.34 + k * 0.16; q.kotak(0.58 - k * 0.06, 1.14, 0.05, k % 2 ? w : b, { di: [f * f * 1.5 + 0.38, 0.5 + f * 7, 0], putar: [0, 0, -f * 0.4] }, 0); }
  return denganJauh(r.geometri(), q.geometri());
}
function gapura() {
  const r = new Rakit();
  for (const z of [-1, 1]) { r.kotak(1.5, 1, 1.7, "#A8957F", { di: [0, 0.4, z * 9.2] }, 0.05); for (let k = 0; k < 5; k++) r.kotak(1.1, 1.15, 1.25, k % 2 ? C.susu : C.tomat, { di: [0, 1.4 + k * 1.15, z * 9.2] }, 0.05); r.kerucut(1, 1.3, C.kunyit, { di: [0, 7.9, z * 9.2] }, 4); }
  r.kotak(0.7, 1.35, 18, C.tomat, { di: [0, 6.7, 0] }, 0.05).kotak(0.76, 0.32, 18, C.susu, { di: [0, 6.1, 0] }, 0.04);
  for (let k = 0; k < 9; k++) r.bola(0.34, k % 2 ? C.kunyit : C.susu, { di: [0.36, 6.8, -7.2 + k * 1.8], skala: [0.4, 1, 1] }, 1).bola(0.34, k % 2 ? C.kunyit : C.susu, { di: [-0.36, 6.8, -7.2 + k * 1.8], skala: [0.4, 1, 1] }, 1);
  return r.redup(0, 1.6, 0.3).geometri();
}
function gerobak() {
  const r = new Rakit().kotak(2.3, 0.9, 1.1, "#35607A", { di: [0, 1.05, 0] }, 0.05).kotak(2.4, 0.12, 1.2, C.krem, { di: [0, 1.54, 0] }, 0.03).kotak(1.1, 0.9, 0.9, "#BFE9EC", { di: [-0.55, 2.02, 0] }, 0.04).tabung(0.36, 0.3, 0.5, "#C9D3D8", { di: [0.65, 1.8, 0] }, 9).bola(0.14, C.krem, { di: [0.55, 2.07, 0.1] }, 0).bola(0.14, C.krem, { di: [0.78, 2.07, -0.08] }, 0);
  for (const x of [-1, 1]) r.tabung(0.05, 0.05, 1.7, KAYU_TUA, { di: [x, 2.4, -0.45] }, 5).tambah(new THREE.TorusGeometry(0.42, 0.08, 4, 11), C.tinta, { di: [x * 0.75, 0.42, 0.6] });
  for (let k = 0; k < 6; k++) r.kotak(0.46, 0.08, 1.9, k % 2 ? C.susu : C.tomat, { di: [-1.15 + k * 0.46, 3.3, 0], putar: [0.16, 0, 0] }, 0.02);
  return r.kotak(1.3, 0.08, 0.08, KAYU_TUA, { di: [1.7, 1.35, 0.4] }, 0.02).kotak(1.3, 0.08, 0.08, KAYU_TUA, { di: [1.7, 1.35, -0.4] }, 0.02).geometri();
}
function pisang() {
  const r = new Rakit().tabung(0.2, 0.32, 2.8, "#8FB56B", { di: [0, 1.4, 0] }, 7);
  for (let k = 0; k < 7; k++) r.tambah(pelepah(2.5, 0.5, 1.15, 4), k % 2 ? "#6FBF6A" : "#8FD07A", { di: [0, 2.7, 0], putar: [0, k * 0.9, 0] });
  for (let k = 0; k < 5; k++) r.bola(0.16, C.kunyit, { di: [0.42, 2.25 - k * 0.14, Math.sin(k * 2) * 0.14], skala: [1, 0.7, 1.4] }, 0);
  return r.redup(0, 2, 0.3).geometri();
}
function kandang() {
  const r = new Rakit().kotak(2.3, 1.1, 1.6, "#D79C5E", { di: [0, 0.95, 0] }, 0.05).kotak(0.6, 0.6, 0.08, C.tinta, { di: [0, 0.75, 0.82] }, 0.05);
  for (const s of [-1, 1]) r.kotak(2.7, 0.12, 1.2, C.tomat, { di: [0, 1.75, s * 0.45], putar: [s * 0.6, 0, 0] }, 0.04);
  for (const x of [-0.9, 0.9]) for (const z of [-0.6, 0.6]) r.kotak(0.12, 0.5, 0.12, KAYU_TUA, { di: [x, 0.2, z] }, 0.02);
  for (const [x, z] of [[-1.7, 0.9], [1.6, 1.2]] as const) r.bola(0.27, C.susu, { di: [x, 0.35, z], skala: [1.2, 0.95, 0.9] }, 1).bola(0.16, C.susu, { di: [x + 0.26, 0.66, z] }, 1).kerucut(0.05, 0.13, C.kunyit, { di: [x + 0.44, 0.65, z], putar: [0, 0, -1.57] }, 4).bola(0.07, C.tomat, { di: [x + 0.24, 0.84, z] }, 0);
  return r.kotak(0.5, 0.06, 1.1, KAYU, { di: [0, 0.35, 1.2], putar: [0.5, 0, 0] }, 0.02).geometri();
}
export function riasKampung(a: Alat): Riasan {
  const P = penata(a, 606);
  const { hemat } = a;
  const rumah = [rumahPanggung("#F2B8A0", "#B5523B", HIJAU), rumahPanggung("#BFE0D2", "#8A5A33", C.tomat), rumahPanggung("#F6DBA2", "#35607A", "#35607A"), rumahPanggung("#D8C8E8", "#A9744A", C.kunyit)];
  for (let s = 768, k = 0; s < 968; s += 12.5, k++) for (const sisi of [-1, 1]) {
    const d = sisi * (P.tembok(s) + 6.6 + P.rnd() * 1.6);
    const p = P.titik(s, d);
    if (a.t.tinggi(p.x, p.z) > 1.2 && P.bebas(p.x, p.z, 4.6)) P.pasang(rumah[(k + (sisi > 0 ? 2 : 0)) % 4]!, s, d, { skala: 1 + P.rnd() * 0.14, putar: (P.rnd() - 0.5) * 0.3 });
  }
  const tali = [0, 1, 2, 3].map(jemuran);
  for (let s = 774, k = 0; s < 965; s += hemat ? 15 : 11, k++) P.pasang(tali[k % 4]!, s, (k % 2 ? 1 : -1) * (P.tembok(s) + 2), { jauh: 130, putar: (P.rnd() - 0.5) * 0.3 });
  const kain = [umbulTinggi(C.tomat, C.susu), umbulTinggi(C.kunyit, HIJAU), umbulTinggi("#35607A", C.permen)];
  for (let s = 760, k = 0; s < 972; s += hemat ? 12 : 7.4, k++) for (const sisi of [-1, 1]) P.pasang(kain[(k + (sisi > 0 ? 1 : 0)) % 3]!, s + (sisi > 0 ? 3 : 0), sisi * (P.tembok(s) + 0.9), { jauh: 170, putar: sisi > 0 ? Math.PI : 0 });
  P.pasang(gapura(), 772, 0, { alas: "jalan", jalan: true });
  P.pasang(gapura(), 958, 0, { alas: "jalan", jalan: true });
  P.pasang(warung(), 832, -13.4, { skala: 1.05 });
  P.pasang(warung(), 908, 13.6, { skala: 1.05 });
  const [roda, daun, ayam] = [gerobak(), pisang(), kandang()];
  for (const [s, d] of [[789, -11.4], [846, 11.6], [892, -11.4], [941, 11.6]] as const) P.pasang(roda, s, d, { jauh: 120 });
  for (const [s, d] of [[826, 11.4], [836, 11.8], [880, 11.4], [930, -11.5]] as const) P.pasang(ayam, s, d, { jauh: 110 });
  for (let s = 762; s < 970; s += hemat ? 9 : 5.5) for (const sisi of [-1, 1]) {
    const w = P.tembok(s);
    if (P.rnd() < 0.38) P.pasang(daun, s, sisi * (w + 3 + P.rnd() * 9), { skala: 0.9 + P.rnd() * 0.4, putar: P.rnd() * 6, jauh: 150 });
    if (!hemat || P.rnd() < 0.7) P.tabur(P.rnd() < 0.5 ? "rumputA" : P.rnd() < 0.5 ? "bungaA" : "bungaB", s, sisi * (w + 0.8 + P.rnd() * 2), 1.1 + P.rnd() * 0.6);
    if (P.rnd() < 0.55) P.tonton(s + P.rnd() * 2, sisi * (w + 1.3));
  }
  // Bendera kecil melintang di atas jalan.
  const r = new Rakit();
  for (const s of [798, 818, 852, 884, 918, 938]) { const [p, q] = [-1, 1].map((k) => { const x = P.titik(s, k * (P.tembok(s) + 0.6)); return new THREE.Vector3(x.x, x.y + 5.6, x.z); }) as [THREE.Vector3, THREE.Vector3]; for (const v of [p, q]) r.tabung(0.07, 0.1, 6, "#CDAE52", { di: [v.x, v.y - 2.9, v.z] }, 5); umbul(r, p, q, 16); }
  a.tegak.satu(r.geometri());
  return { perbarui() {} };
}

// ---- 7. Sirip ----

/** Letak ramp raksasa di lintasan: dari pangkal sampai bibirnya. Angkanya sama dengan yang dipakai simulasi. */
export const SIRIP = PULAU.babak!.sirip;
/** Sirip kura-kura: melintang di bawah jalan. Morph 0 adalah posisi terangkat. */
function sirip(P: ReturnType<typeof penata>, hemat: boolean) {
  const [nx, nz] = hemat ? [14, 18] : [22, 26];
  const pos: number[] = [];
  const atas: number[] = [];
  const rona: number[] = [];
  const W = ["#7FA352", "#8DB053", "#A9C96A", "#6E9146"].map((x) => new THREE.Color(x));
  const pasir = new THREE.Color("#E6CE9C");
  const lebar = 21;
  /** f sepanjang jalan 0 sampai 1, g melintang -1 sampai 1. */
  const titik = (f: number, g: number, naik: boolean) => {
    const s = SIRIP.dari - 3 + f * (SIRIP.bibir - SIRIP.dari + 5.5);
    // Ujung siripnya membulat ke arah laut, pangkalnya lebih lebar ke arah pulau.
    const bulat = 1 - Math.max(0, Math.abs(g) - 0.55) ** 2 * 1.5;
    const p = P.titik(s, g * lebar + (f - 0.5) * 5);
    const tepi = Math.min(1, (1 - Math.abs(g)) * 6);
    const lereng = Math.min(1, Math.max(0, (f * (SIRIP.bibir - SIRIP.dari + 5.5) - 3) / (SIRIP.bibir - SIRIP.dari)));
    // Turun: rebah persis di bawah jalan, hanya punggungnya di kiri kanan yang menyembul.
    const luar = Math.max(0, Math.abs(g) * lebar - 9.4);
    const turun = -0.12 + Math.min(1.5, luar * 0.42) * Math.sin(Math.min(1, f * 1.15) * Math.PI) * tepi * bulat - (1 - tepi) * 1.6;
    const angkat = SIRIP.tinggi * lereng ** 1.6 + 0.1 + Math.min(0.8, luar * 0.12) * tepi - (1 - tepi) * 1.4 - (f > 0.985 ? 1.3 : 0);
    return new THREE.Vector3(p.x, P.titik(s, 0).y + (naik ? angkat : turun), p.z);
  };
  const w = new THREE.Color();
  for (let i = 0; i < nz; i++) for (let k = 0; k < nx; k++) {
    const [f0, f1, g0, g1] = [i / nz, (i + 1) / nz, (k / nx) * 2 - 1, ((k + 1) / nx) * 2 - 1];
    const q = [[f0, g0], [f0, g1], [f1, g0], [f0, g1], [f1, g1], [f1, g0]] as const;
    // Sisik besar bergantian warna, dengan garis tepi yang lebih gelap.
    w.copy(W[(Math.floor(i / 3) * 5 + Math.floor((k + (Math.floor(i / 3) % 2) * 2) / 4)) % 3]!);
    if (i % 3 === 0 || (k + (Math.floor(i / 3) % 2) * 2) % 4 === 0) w.lerp(W[3]!, 0.55);
    if (Math.abs(g0 + g1) / 2 > 0.93) w.lerp(pasir, 0.5);
    // Panah kuning di tengah menunjuk ke bibir ramp, terbaca dari jauh.
    const kolom = Math.min(k, nx - 1 - k) - (nx / 2 - 4);
    if (kolom >= 0 && i > 2 && (i - kolom + 12) % 6 < 2) w.set(kolom > 0 ? C.kunyit : "#EFA32B");
    for (const [f, g] of q) { pos.push(...titik(f, g, false).toArray()); atas.push(...titik(f, g, true).toArray()); rona.push(w.r, w.g, w.b); }
  }
  // Muka depan ramp, supaya tidak bolong dilihat dari pantai.
  for (let k = 0; k < nx; k++) { const [g0, g1] = [(k / nx) * 2 - 1, ((k + 1) / nx) * 2 - 1]; const bawah = (g: number) => titik(1, g, false).setY(titik(1, g, false).y - 0.6); for (const [g, dasar] of [[g0, false], [g1, false], [g0, true], [g1, false], [g1, true], [g0, true]] as const) { const p = dasar ? bawah(g) : titik(1, g, false); const q = dasar ? bawah(g) : titik(1, g, true); pos.push(p.x, p.y, p.z); atas.push(q.x, q.y, q.z); rona.push(0.36, 0.44, 0.2); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
  g.computeVertexNormals();
  const h = new THREE.BufferGeometry();
  h.setAttribute("position", new THREE.Float32BufferAttribute(atas, 3));
  h.computeVertexNormals();
  g.morphAttributes.position = [h.attributes.position as THREE.BufferAttribute];
  g.morphAttributes.normal = [h.attributes.normal as THREE.BufferAttribute];
  return g;
}
const teritip = () => { const r = new Rakit(); for (const [x, z, b] of [[0, 0, 0.42], [0.55, 0.2, 0.3], [-0.45, 0.35, 0.32], [0.1, -0.5, 0.26]] as const) r.tabung(b * 0.55, b, b * 1.2, "#EFE3CC", { di: [x, b * 0.5, z] }, 7).tabung(b * 0.36, b * 0.36, 0.08, "#8F7D69", { di: [x, b * 1.1, z] }, 6); return r.geometri(); };
const lumut = () => { const r = new Rakit(); for (const [x, z, b, w] of [[0, 0, 0.8, "#4FA574"], [0.8, 0.3, 0.55, "#63B884"], [-0.7, 0.4, 0.5, "#3E9A63"], [0.2, -0.7, 0.45, "#63B884"]] as const) r.bola(b, w, { di: [x, 0.1, z], skala: [1.2, 0.42, 1.1] }, 1); return r.geometri(); };
/** Kerang kipas raksasa yang berdiri. */
function kipas(w: string, b: string) { const r = new Rakit(); for (let k = -4; k <= 4; k++) { const a = k * 0.25; r.kotak(0.62, 3.1 - Math.abs(k) * 0.2, 0.34, k % 2 ? w : b, { di: [Math.sin(a) * 1.7, 0.4 + Math.cos(a) * 1.6, 0], putar: [-0.12, 0, -a] }, 0.05); } return r.kotak(1.6, 0.7, 0.6, w, { di: [0, 0.25, 0] }, 0.05).redup(0, 2.4, 0.3).geometri(); }
export interface RiasanSirip extends Riasan { /** 0 turun, 1 terangkat penuh. */ angkat: (v: number) => void }
export function riasSirip(a: Alat): RiasanSirip {
  const P = penata(a, 707);
  const { hemat, bahan } = a;
  const bentukSirip = sirip(P, hemat);
  // Batasnya mencakup dua posisinya, jadi tidak digambar kalau di luar pandangan.
  const tengah = P.titik((SIRIP.dari + SIRIP.bibir) / 2, 0);
  bentukSirip.boundingSphere = new THREE.Sphere(new THREE.Vector3(tengah.x, tengah.y + 2, tengah.z), 34);
  const o = new THREE.Mesh(bentukSirip, bahan);
  o.castShadow = o.receiveShadow = true;
  a.gerak.add(o);
  const [ter, lum] = [teritip(), lumut()];
  const y = (s: number) => P.titik(s, 0).y;
  // Teritip dan lumut di punggung sirip yang menyembul, di kedua sisi jalan.
  for (let k = 0; k < 26; k++) { const s = SIRIP.dari + 3 + P.rnd() * 21; const d = (k % 2 ? 1 : -1) * (11.5 + P.rnd() * 6); P.pasang(k % 3 ? lum : ter, s, d, { alas: y(s), naik: 0.62, jalan: true, ke: "datar", jauh: 130, putar: P.rnd() * 6, skala: 0.8 + P.rnd() * 0.5 }); }
  const kerang = [kipas(C.permen, "#F9BAC8"), kipas(C.kunyit, C.krem), kipas("#7FE3E0", C.susu)];
  for (const [s, d, k] of [[984, -11.5, 0], [1003, -12, 1], [1022, -12, 2], [1040, 12.5, 0], [1055, -12, 1], [1112, 13, 2], [1128, -12.6, 0], [996, 12, 2]] as const) P.pasang(kerang[k]!, s, d, { skala: 1.1 });
  for (let s = 974; s < 1092; s += hemat ? 5 : 2.8) for (const sisi of [-1, 1]) {
    const w = P.tembok(s);
    const q = P.rnd();
    P.tabur(q < 0.3 ? "kerangA" : q < 0.55 ? "kerangB" : q < 0.66 ? "bintangLaut" : "rumputPasir", s, sisi * (w - 1 + P.rnd() * 3.2), 1 + P.rnd() * 0.6);
    if (P.rnd() < 0.3) P.tabur((["kelapaA", "kelapaB", "kelapaC"] as const)[Math.floor(P.rnd() * 3)]!, s, sisi > 0 ? w + 7 + P.rnd() * 14 : -(w + 3.4 + P.rnd() * 3), 0.95 + P.rnd() * 0.4, P.rnd() * 6, -0.15);
    if (P.rnd() < 0.28) P.tabur((["payungA", "payungB", "payungC"] as const)[Math.floor(P.rnd() * 3)]!, s, sisi * (w + 3.6 + P.rnd() * 3), 1);
    if (P.rnd() < 0.4) P.tabur(P.rnd() < 0.5 ? "batuA" : "batuB", s, sisi * (w + 1.6 + P.rnd() * 4), 0.6 + P.rnd() * 0.6);
    if (P.rnd() < 0.5) P.tonton(s + P.rnd() * 2, sisi * (w + 1.4));
    if (P.rnd() < 0.3) P.tabur(P.rnd() < 0.5 ? "semakA" : "semakB", s, sisi * (w + 6 + P.rnd() * 9), 1);
  }
  let naik = 0;
  return {
    // Persis angka simulasi, supaya rodanya selalu menempel di siripnya.
    angkat(v) { naik = v; },
    perbarui(t) {
      // Bernapas pelan, juga saat masih rebah.
      o.morphTargetInfluences![0] = Math.max(0, naik + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.02 * (1 - naik));
    },
  };
}
