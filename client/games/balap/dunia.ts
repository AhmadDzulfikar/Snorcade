import * as THREE from "three";
import type { Jalur } from "../../../shared/balap/jalur";
import { acakDari } from "../../../shared/balap/supir";
import { C } from "../../art/svg";
import { langit, Tanam } from "./alam";
import { bikinGerbang } from "./gerbang";
import type { KartLihat } from "./pantai";
import { Rakit } from "./rakit";

/** Keadaan pulau: `air` 0 surut sampai 1 pasang, `sirip` 0 turun sampai 1 terangkat, `goyang` kuatnya guncangan. */
export interface BabakPulau { air: number; sirip: number; goyang: number; bangun: boolean }

const RUMPUT = "#8FD3B6";
const RUMPUT_TUA = "#79C4A4";

/** Pita di sepanjang lintasan, dari geser `a` ke `b`. Warna per ruas ditentukan fungsi. */
function pita(j: Jalur, a: number, b: number, y: number, warna: (i: number) => string, dari = 0, sampai = j.n) {
  const pos: number[] = [];
  const rona: number[] = [];
  const c = new THREE.Color();
  for (let i = dari; i < sampai; i++) {
    const s0 = i * j.jarak;
    const [p, q, r, t] = [j.titik(s0, a), j.titik(s0, b), j.titik(s0 + j.jarak, a), j.titik(s0 + j.jarak, b)];
    // Urutan titik dibuat menghadap ke atas, supaya kena cahaya matahari.
    pos.push(p.x, y, p.z, q.x, y, q.z, r.x, y, r.z, q.x, y, q.z, t.x, y, t.z, r.x, y, r.z);
    c.set(warna(i));
    for (let k = 0; k < 6; k++) rona.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
  // Semua mendatar, jadi normalnya lurus ke atas.
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

export interface Dunia { akar: THREE.Group; perbarui: (t: number, kamera: THREE.Vector3, kart?: readonly KartLihat[]) => void; /** Lap pembalap terdepan mengubah pulaunya. */ babak?: (b: BabakPulau) => void; lampu: (nyala: number) => void; /** Matahari, bayangannya mengikuti pemain. */ surya: THREE.DirectionalLight }

export function bikinDunia(j: Jalur, scene: THREE.Scene, hemat: boolean): Dunia {
  const akar = new THREE.Group();
  const { setengah, tembok } = j.data;
  const bahan = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const rapat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const tambah = (g: THREE.BufferGeometry, m: THREE.Material = bahan) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; akar.add(o); return o; };

    scene.fog = new THREE.Fog("#FBD3A0", 80, 240);
  scene.add(new THREE.HemisphereLight("#FFF4DC", "#8FB59A", 2.1));
  const matahari = new THREE.DirectionalLight("#FFD9A0", 2.2);
  matahari.position.set(-60, 70, 40);
  scene.add(matahari);

  // Tanah, lalu lintasan ditumpuk tipis di atasnya.
  const tengah = { x: 6, z: 30 };
  tambah(new Rakit().tabung(170, 170, 0.4, RUMPUT, { di: [tengah.x, -0.22, tengah.z] }, 48).geometri(), rapat);
  tambah(pita(j, -tembok - 0.6, tembok + 0.6, 0.01, (i) => (Math.floor(i / 9) % 2 ? RUMPUT_TUA : "#86CCAE")));
  tambah(pita(j, -setengah, setengah, 0.03, (i) => (Math.floor(i / 12) % 2 ? "#3A6377" : "#355D70")));
  for (const d of [-setengah, setengah - 0.7]) tambah(pita(j, d, d + 0.7, 0.05, (i) => (Math.floor(i / 3) % 2 ? C.tomat : C.krem)));
  // Garis putus di tengah.
  for (let i = 0; i < j.n; i += 9) tambahKe(pita(j, -0.12, 0.12, 0.045, () => "#7F98A0", i, i + 3));
  // Garis start kotak-kotak.
  for (let k = 0; k < 12; k++) for (let b = 0; b < 2; b++) {
    const d = -setengah + 0.7 + (k * (setengah * 2 - 1.4)) / 12;
    tambahKe(pita(j, d, d + (setengah * 2 - 1.4) / 12, 0.06, () => ((k + b) % 2 ? C.tinta : C.susu), b, b + 1));
  }
  // Tanda boost: panah kunyit.
  for (const b of j.data.boost) {
    const mulai = Math.round(b.di / j.jarak);
    tambahKe(pita(j, b.geser - 1.9, b.geser + 1.9, 0.055, () => "#D98F2B", mulai, mulai + b.panjang));
    for (let k = 0; k < 3; k++) for (const sisi of [-1, 1]) {
      const g = new THREE.BufferGeometry();
      const s = (mulai + 0.8 + k * 2.1) * j.jarak;
      const [a, bb, c, d] = [j.titik(s + 1.5, b.geser), j.titik(s + 0.2, b.geser + sisi * 1.5), j.titik(s + 1.1, b.geser + sisi * 1.5), j.titik(s + 2.4, b.geser)];
      const y = 0.07;
      const v = [a, bb, c, a, c, d].flatMap((q) => [q.x, y, q.z]);
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      const w = new THREE.Color("#FFE08A");
      g.setAttribute("color", new THREE.Float32BufferAttribute(v.map((_, i) => [w.r, w.g, w.b][i % 3]!), 3));
      tambahKe(g);
    }
  }
  tambah(gabung(potongan));

  // Pembatas: tumpukan dua ban, warna pitanya berselang.
  const tanam = new Tanam(rapat, hemat);
  const jumlah = Math.floor(j.panjang / 1.85);
  const warnaBan = [C.tomat, C.krem, C.kunyit, "#5FB597", C.permen];
  for (let i = 0; i < jumlah; i++) for (const sisi of [-1, 1]) {
    const p = j.titik((i * j.panjang) / jumlah, sisi * (tembok + 0.75));
    tanam.taruh("ban", p.x, 0, p.z, i * 1.7, 1, warnaBan[Math.floor(i / 3) % warnaBan.length]);
  }

  // Pinggir lintasan berlapis: rumput dan bunga di dekat jalan, semak di balik ban, pohon di belakang.
  const rnd = acakDari(11);
  const banyak = hemat ? 0.5 : 1;
  for (let i = 0; i < 620 * banyak; i++) {
    const sisi = rnd() < 0.5 ? -1 : 1;
    const p = j.titik(rnd() * j.panjang, sisi * (setengah + 0.7 + rnd() * (tembok - setengah - 1.2)));
    tanam.taruh(rnd() < 0.8 ? "rumputA" : rnd() < 0.5 ? "bungaA" : "bungaB", p.x, 0, p.z, rnd() * 6, 0.7 + rnd() * 0.5);
  }
  const bebas = (x: number, z: number, jarak: number) => jauhDari(j, x, z) > tembok + jarak;
  for (let i = 0; i < 900; i++) {
    const p = j.titik(rnd() * j.panjang, (rnd() < 0.5 ? -1 : 1) * (tembok + 2.2 + rnd() * 9));
    if (!bebas(p.x, p.z, 1.9)) continue;
    const q = rnd();
    tanam.taruh(q < 0.45 ? "rumputA" : q < 0.62 ? "bungaA" : q < 0.72 ? "bungaB" : q < 0.86 ? "semakA" : q < 0.95 ? "semakB" : "batuA", p.x, 0, p.z, rnd() * 6, 0.7 + rnd() * 0.6);
  }
  for (let i = 0, ada = 0; i < 1500 && ada < 190 * banyak; i++) {
    const x = tengah.x + (rnd() - 0.5) * 270;
    const z = tengah.z + (rnd() - 0.5) * 200;
    if (!bebas(x, z, 4.6)) continue;
    ada++;
    tanam.taruh(rnd() < 0.6 ? "rimbunA" : "rimbunB", x, 0, z, rnd() * 6, 0.75 + rnd() * 0.6);
  }
  // Penonton di sekitar garis start dan tikungan.
  for (const [s0, s1] of [[0, 46], [118, 150], [250, 282]] as const) for (let s = s0; s < s1; s += 2.1) for (const sisi of [-1, 1]) {
    if (rnd() < 0.3) continue;
    const p = j.titik(s, sisi * (tembok + 2.6 + rnd() * 1.6));
    if (!bebas(p.x, p.z, 2)) continue;
    const q = rnd();
    tanam.taruh(q < 0.4 ? "katak" : q < 0.7 ? "kudanil" : "hantu", p.x, 0, p.z, -p.arah + (sisi > 0 ? Math.PI : 0), 0.9 + rnd() * 0.25);
  }
  for (let i = 0; i < 9; i++) tanam.taruh("awan", tengah.x + Math.cos(i * 0.7) * (120 + (i % 3) * 25), 44 + (i % 4) * 7, tengah.z + Math.sin(i * 0.7) * (110 + (i % 2) * 30), i, 1.6 + (i % 3) * 0.5);
  akar.add(tanam.bangun());
  const surya = new THREE.Vector3(-60, 34, 40);
  const kubah = langit("#7CC3D6", "#FFDFAE", "#FBC98F", surya);
  scene.add(kubah);

  // Kita ada di dalam tempurung: dindingnya melingkar di kejauhan.
  const batok = new Rakit();
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    batok.kotak(4, 26, 37, k % 2 ? "#D98F2B" : "#C97F22", { di: [tengah.x + Math.cos(a) * 160, 9, tengah.z + Math.sin(a) * 160], putar: [0, -a, 0] }, 1.5);
    batok.kotak(5, 5, 37, C.kunyit, { di: [tengah.x + Math.cos(a) * 158, 1, tengah.z + Math.sin(a) * 158], putar: [0, -a, 0] }, 1.2);
  }
  tambah(batok.geometri(), rapat);

  const gerbang = bikinGerbang(j);
  akar.add(gerbang.akar);
  scene.add(akar);
  return { akar, surya: matahari, lampu: gerbang.lampu, perbarui(t, kamera) { gerbang.perbarui(t); tanam.perbarui(t, kamera); kubah.position.copy(kamera); } };

  function tambahKe(g: THREE.BufferGeometry) { potongan.push(g); }
}
const potongan: THREE.BufferGeometry[] = [];
function gabung(daftar: THREE.BufferGeometry[]) {
  // Semua tanda di aspal jadi satu geometry.
  const pos: number[] = [];
  const rona: number[] = [];
  for (const g of daftar) { pos.push(...g.attributes.position!.array); rona.push(...g.attributes.color!.array); g.dispose(); }
  daftar.length = 0;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
function jauhDari(j: Jalur, x: number, z: number) {
  let min = Infinity;
  for (let i = 0; i < j.n; i += 3) min = Math.min(min, Math.hypot(x - j.x[i]!, z - j.z[i]!));
  return min;
}

