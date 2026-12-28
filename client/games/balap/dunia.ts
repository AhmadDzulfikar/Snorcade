import * as THREE from "three";
import type { Jalur } from "../../../shared/balap/jalur";
import { acakDari } from "../../../shared/balap/supir";
import { C } from "../../art/svg";
import { Rakit } from "./rakit";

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

export interface Dunia { akar: THREE.Group; perbarui: (t: number) => void; lampu: (nyala: number) => void }

export function bikinDunia(j: Jalur, scene: THREE.Scene): Dunia {
  const akar = new THREE.Group();
  const { setengah, tembok } = j.data;
  const bahan = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const rapat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const tambah = (g: THREE.BufferGeometry, m: THREE.Material = bahan) => { const o = new THREE.Mesh(g, m); o.matrixAutoUpdate = false; akar.add(o); return o; };

  scene.background = new THREE.Color("#FBD9A6");
  scene.fog = new THREE.Fog("#FBD9A6", 90, 230);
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
    const mulai = Math.round((b.di * j.panjang) / j.jarak);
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

  // Pembatas: tumpukan dua ban, warna berselang.
  const ban = new Rakit().tambah(new THREE.TorusGeometry(0.55, 0.3, 4, 9), "#FFFFFF", { di: [0, 0.32, 0], putar: [Math.PI / 2, 0, 0] }).tambah(new THREE.TorusGeometry(0.53, 0.29, 4, 9), "#E6E6E6", { di: [0, 0.88, 0], putar: [Math.PI / 2, 0, 0.35] }).geometri();
  const jumlah = Math.floor(j.panjang / 1.75);
  const tumpuk = new THREE.InstancedMesh(ban, rapat, jumlah * 2);
  const m = new THREE.Matrix4();
  const warnaBan = [C.tomat, C.krem, C.kunyit, "#5FB597", C.permen].map((w) => new THREE.Color(w));
  for (let i = 0; i < jumlah; i++) for (const sisi of [0, 1]) {
    const p = j.titik((i * j.panjang) / jumlah, (sisi ? 1 : -1) * (tembok + 0.55));
    tumpuk.setMatrixAt(i * 2 + sisi, m.makeTranslation(p.x, 0, p.z));
    tumpuk.setColorAt(i * 2 + sisi, warnaBan[Math.floor(i / 3) % warnaBan.length]!);
  }
  akar.add(tumpuk);

  // Hiasan di luar lintasan: pohon bulat, permen kayu, dan jamur mainan.
  const rnd = acakDari(11);
  const jenis = [
    new Rakit().tabung(0.28, 0.4, 2.2, "#A9744A", { di: [0, 1.1, 0] }, 8).bola(1.7, "#5FA98A", { di: [0, 3.3, 0], skala: [1, 0.92, 1] }, 1).bola(1.1, "#74BE9E", { di: [0.7, 4.3, 0.3] }, 1).geometri(),
    new Rakit().tabung(0.16, 0.16, 3, C.krem, { di: [0, 1.5, 0] }, 7).tabung(1.2, 1.2, 0.45, C.permen, { di: [0, 3.6, 0], putar: [Math.PI / 2, 0, 0.4] }, 16).tabung(0.7, 0.7, 0.5, C.susu, { di: [0, 3.6, 0], putar: [Math.PI / 2, 0, 0.4] }, 14).geometri(),
    new Rakit().tabung(0.45, 0.6, 1.1, C.krem, { di: [0, 0.55, 0] }, 9).kubah(1.35, Math.PI / 2, C.tomat, { di: [0, 1, 0], skala: [1, 0.85, 1] }).bola(0.26, C.susu, { di: [0.7, 1.8, 0.5] }, 1).bola(0.22, C.susu, { di: [-0.6, 1.9, 0.4] }, 1).bola(0.24, C.susu, { di: [0, 1.85, -0.8] }, 1).geometri(),
  ];
  const tempat: THREE.Vector3[][] = [[], [], []];
  for (let coba = 0; coba < 900 && tempat.flat().length < 110; coba++) {
    const x = tengah.x + (rnd() - 0.5) * 260;
    const z = tengah.z + (rnd() - 0.5) * 190;
    if (Math.abs(j.proyeksi(x, z).d) < tembok + 3.6 || jauhDari(j, x, z) < tembok + 3.6) continue;
    tempat[rnd() < 0.62 ? 0 : rnd() < 0.55 ? 1 : 2]!.push(new THREE.Vector3(x, 0.8 + rnd() * 0.7, z));
  }
  jenis.forEach((g, k) => {
    const isi = new THREE.InstancedMesh(g, rapat, tempat[k]!.length);
    tempat[k]!.forEach((v, i) => isi.setMatrixAt(i, m.compose(new THREE.Vector3(v.x, 0, v.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.x), new THREE.Vector3(v.y, v.y, v.y))));
    akar.add(isi);
  });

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
  return { akar, perbarui: gerbang.perbarui, lampu: gerbang.lampu };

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

/** Gerbang start dengan tiga lampu, dan kura-kura petugas yang memegang bendera. */
function bikinGerbang(j: Jalur) {
  const akar = new THREE.Group();
  const p = j.titik(9, 0);
  akar.position.set(p.x, 0, p.z);
  akar.rotation.y = -p.arah;
  const t = j.data.tembok + 0.4;
  const rapat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const r = new Rakit();
  for (const z of [-t, t]) r.tabung(0.45, 0.55, 7.4, C.krem, { di: [0, 3.7, z] }, 12).bola(0.75, C.tomat, { di: [0, 7.7, z] }, 1);
  r.kotak(0.8, 1.9, t * 2 + 0.6, C.tomat, { di: [0, 6.4, 0] }, 0.3).kotak(1, 1.5, 6.4, C.tinta, { di: [-0.05, 6.4, 0] }, 0.3);
  for (let k = 0; k < 8; k++) for (let b = 0; b < 2; b++) for (const s of [-1, 1]) r.kotak(0.9, 0.5, 0.5, (k + b) % 2 ? C.tinta : C.susu, { di: [0, 6.15 + b * 0.5, s * (3.6 + k * 0.5)] }, 0.02);
  akar.add(new THREE.Mesh(r.geometri(), rapat));
  const lampu = [-1.9, 0, 1.9].map((z) => {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 2), new THREE.MeshBasicMaterial({ color: "#3A4A52" }));
    o.position.set(-0.55, 6.4, z);
    akar.add(o);
    return o;
  });

  // Kura-kura berdiri di pinggir, menghadap para pembalap.
  const kulit = "#B9CF6E";
  const kura = new THREE.Group();
  kura.position.set(-1, 0, j.data.setengah + 1.9);
  kura.rotation.y = Math.PI * 0.86;
  kura.add(new THREE.Mesh(new Rakit().bola(1.05, "#D98F2B", { di: [-0.35, 1.45, 0], skala: [0.8, 1.05, 1] }).bola(0.86, C.kunyit, { di: [0.12, 1.35, 0], skala: [0.7, 1, 0.92] })
    .bola(0.66, kulit, { di: [0.25, 2.75, 0] }).kubah(0.72, 1.5, C.tomat, { di: [0.22, 2.85, 0], putar: [0, 0, 0.25] }).kotak(0.5, 0.06, 0.22, C.susu, { di: [0.25, 3.55, 0] }, 0.02)
    .bola(0.15, C.susu, { di: [0.78, 2.85, 0.24] }).bola(0.15, C.susu, { di: [0.78, 2.85, -0.24] }).bola(0.085, C.tinta, { di: [0.9, 2.86, 0.24] }).bola(0.085, C.tinta, { di: [0.9, 2.86, -0.24] })
    .bola(0.36, kulit, { di: [0.1, 0.28, 0.45], skala: [1.2, 0.8, 1] }).bola(0.36, kulit, { di: [0.1, 0.28, -0.45], skala: [1.2, 0.8, 1] }).bola(0.28, kulit, { di: [0.2, 1.6, -1], skala: [1, 1.5, 0.9] }).geometri(), rapat));
  const lengan = new THREE.Group();
  lengan.position.set(0.15, 1.95, 0.85);
  const bendera = new Rakit().tabung(0.17, 0.17, 1.1, kulit, { di: [0, 0.45, 0] }, 8).tabung(0.05, 0.05, 2.2, C.krem, { di: [0, 1.7, 0] }, 6);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) bendera.kotak(0.05, 0.3, 0.3, (a + b) % 2 ? C.tinta : C.susu, { di: [0, 1.95 + b * 0.3, 0.2 + a * 0.3] }, 0.01);
  lengan.add(new THREE.Mesh(bendera.geometri(), rapat));
  kura.add(lengan);
  akar.add(kura);

  return {
    akar,
    lampu(n: number) {
      lampu.forEach((o, i) => o.material.color.set(n > 3 ? "#7BE0A6" : i < n ? "#FF5A3D" : "#3A4A52"));
    },
    perbarui(t: number) {
      lengan.rotation.x = Math.sin(t * 5) * 0.5 - 0.2;
      kura.position.y = Math.abs(Math.sin(t * 2.5)) * 0.12;
    },
  };
}
