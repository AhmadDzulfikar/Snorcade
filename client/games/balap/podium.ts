import * as THREE from "three";
import type { Jalur } from "../../../shared/balap/jalur";
import { C } from "../../art/svg";
import type { Efek } from "./efek";
import { type AksiSupir, type Kart3D, sikapLengan } from "./kart3d";
import { Rakit } from "./rakit";

export interface TamuPodium { id: string; posisi: number; manusia: boolean; orang: () => THREE.BufferGeometry; kart: Kart3D }
/** Letak tiap posisi: samping, tinggi tempurungnya, dan maju ke arah kamera. */
const PIJAKAN = [{ x: 0, y: 1.75, z: 0, r: 1.62 }, { x: -2.85, y: 1.2, z: 0.35, r: 1.5 }, { x: 2.85, y: 0.82, z: 0.35, r: 1.42 }] as const;
/** Saat naik ke podium: juara 3 dulu, lalu 2, lalu 1. */
const NAIK = [1.9, 1.05, 0.25] as const;
/** Pembukanya selesai, tabel boleh muncul. Bisa dilewati setelah satu detik. */
export const LAMA_MASUK = 3.5;
export const BOLEH_LEWAT = 1;
const TOS = { pertama: 4.4, tiap: 7.5, lama: 1.9 } as const;

/** Satu undakan: tempurung kura-kura yang puncaknya datar, dengan nomor di depannya. */
function tempurung(posisi: number, tinggi: number, jari: number) {
  const warna = [["#E2A03A", "#C9831F", "#F6C65A"], ["#9DB6BE", "#7F9AA4", "#C9DBE0"], ["#C98A4B", "#A96F38", "#E0AA6E"]][posisi]!;
  const r = new Rakit().tambah(new THREE.LatheGeometry([[0.01, tinggi], [jari * 0.66, tinggi], [jari * 0.8, tinggi * 0.93], [jari * 0.97, tinggi * 0.6], [jari * 1.06, tinggi * 0.26], [jari * 1.08, tinggi * 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 24), warna[0]!);
  // Sisik segi enam di sekelilingnya, dan bibir kuning di bawah.
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2 + 0.35; r.tabung(0.36, 0.36, 0.08, k % 2 ? warna[1]! : warna[2]!, { di: [Math.sin(a) * jari * 0.985, tinggi * 0.58, Math.cos(a) * jari * 0.985], putar: [Math.PI / 2 - 0.35, a, 0], skala: [1, 1, tinggi * 0.62] }, 6); }
  r.tabung(jari * 1.13, jari * 1.16, tinggi * 0.17, C.kunyit, { di: [0, tinggi * 0.09, 0] }, 28).tabung(jari * 0.6, jari * 0.63, 0.06, warna[2]!, { di: [0, tinggi + 0.01, 0] }, 24);
  // Nomor dari batang, seperti bendera kart, jadi tidak butuh tekstur.
  const nyala = ["0110000", "1101101", "1111001"][posisi]!;
  const [y, z] = [tinggi * 0.52, jari * 1.1];
  r.tabung(0.42, 0.42, 0.1, C.krem, { di: [0, y, z], putar: [Math.PI / 2, 0, 0] }, 20);
  const batang = [[0, 0.21, 1], [0.11, 0.1, 0], [0.11, -0.1, 0], [0, -0.21, 1], [-0.11, -0.1, 0], [-0.11, 0.1, 0], [0, 0, 1]] as const;
  batang.forEach(([x, q, datar], k) => { if (nyala[k] === "1") r.kotak(datar ? 0.26 : 0.075, datar ? 0.075 : 0.24, 0.06, C.tinta, { di: [x - (posisi === 0 ? 0.11 : 0), y + q, z + 0.05] }, 0.02); });
  // Kepala kecil yang ikut senang, mengintip di sisi luar.
  const s = posisi === 1 ? -1 : 1;
  r.bola(0.3, "#A9C96A", { di: [s * jari * 1.14, 0.42, 0.5], skala: [1.1, 0.95, 1] }, 1);
  for (const q of [-0.12, 0.12]) r.bola(0.045, C.tinta, { di: [s * jari * 1.14 + q, 0.5, 0.78] }, 1);
  return r.redup(0, tinggi * 0.7, 0.28).geometri();
}
/** Hiasan di sekitarnya: dua tiang bunga, untaian kembang, dan karpet. */
function hiasan() {
  const r = new Rakit().kotak(11.5, 0.05, 6.4, "#C93A24", { di: [0, 0.03, 0.5] }, 0.02).kotak(11.1, 0.06, 6, "#D9583F", { di: [0, 0.035, 0.5] }, 0.02);
  const W = [C.permen, C.susu, C.kunyit, "#F08A3C"];
  for (const s of [-1, 1]) { r.tabung(0.09, 0.12, 5.6, "#CDAE52", { di: [s * 5.1, 2.8, -1.7] }, 6); for (let k = 0; k < 7; k++) { const a = k * 0.9; r.bola(0.26, W[k % 4]!, { di: [s * 5.1 + Math.cos(a) * 0.26, 5.5 + Math.sin(a * 1.7) * 0.22, -1.7 + Math.sin(a) * 0.26] }, 1); } }
  for (let k = 0; k <= 22; k++) { const f = k / 22; r.bola(0.15 + (k % 3) * 0.035, W[k % 4]!, { di: [-5.1 + f * 10.2, 5.4 - Math.sin(f * Math.PI) * 0.95, -1.7] }, 0); }
  return r.geometri();
}

interface Orang { t: TamuPodium; akar: THREE.Object3D; mesh: THREE.Mesh; rumah: THREE.Vector3; masuk: number; sikap: [number, number, number]; aksi: { apa: AksiSupir; sisa: number } | null; kaget: number }

/**
 * Panggung penutup di Pantai: tiga teratas berdiri di tempurung, sisanya bertepuk tangan di bawah.
 * Hanya gambar. Simulasinya sudah selesai, dan tabelnya tampil di samping.
 */
export class Podium {
  readonly akar = new THREE.Group();
  /** Detik sejak panggungnya muncul. */
  umur = 0;
  /** Dipanggil saat ada yang mendarat di podium, tos, dan kembang api, supaya suaranya pas. */
  onMomen: (m: "naik" | "tos" | "kembangApi", posisi: number) => void = () => {};
  private orang: Orang[];
  private pusat: THREE.Vector3;
  private kelopak: THREE.InstancedMesh;
  private butir: { x: number; y: number; z: number; f: number; v: number; s: number }[] = [];
  private bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  /** Mataharinya ada di belakang mereka, jadi orangnya dibuat lebih terang supaya mukanya jelas. */
  private bahanOrang = new THREE.MeshLambertMaterial({ vertexColors: true, color: new THREE.Color(1.75, 1.68, 1.6) });
  private apiBerikut = 2.3;
  private tosKe: number = TOS.pertama;
  private tosSudah = false;
  private o3 = new THREE.Object3D();
  private v = new THREE.Vector3();
  private q = new THREE.Vector3();

  constructor(j: Jalur, private efek: Efek, tamu: readonly TamuPodium[], private o: { hemat: boolean; tenang: boolean }) {
    // Di jalan lurus Pantai, menghadap ke pulau, jadi lautnya ada di belakang.
    const p = j.titik(j.data.id === "pulau" ? 38 : 20, -1.4);
    this.akar.position.set(p.x, p.y + 0.06, p.z);
    this.akar.rotation.y = -p.arah;
    this.pusat = this.akar.position.clone();
    const urut = [...tamu].sort((a, b) => a.posisi - b.posisi);
    const tambah = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, this.bahan); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; this.akar.add(m); return m; };
    tambah(hiasan());
    urut.slice(0, 3).forEach((_t, i) => { const q = PIJAKAN[i]!; tambah(tempurung(i, q.y, q.r), q.x, 0, q.z); });
    this.orang = urut.map((t, i) => {
      const akar = new THREE.Object3D();
      const g = t.orang();
      const mesh = new THREE.Mesh(g, this.bahanOrang);
      mesh.castShadow = true;
      // Bentuk aslinya menghadap ke +X. Di sini menghadap kamera, yaitu +Z.
      mesh.rotation.y = -Math.PI / 2;
      akar.add(mesh);
      const q = PIJAKAN[i];
      const rumah = q ? new THREE.Vector3(q.x, q.y + 0.02, q.z) : new THREE.Vector3([-5.4, 5.3, 6.6][i - 3] ?? 6.6, 0.05, [2.3, 2.5, 1.2][i - 3] ?? 1.2);
      akar.position.copy(rumah);
      if (!q) akar.rotation.y = rumah.x > 0 ? -0.75 : 0.75;
      this.akar.add(akar);
      return { t, akar, mesh, rumah, masuk: o.tenang ? 0 : (NAIK[i] ?? 0), sikap: [0, 0, 0], aksi: null, kaget: 0 };
    });
    // Kart tiga teratas diparkir miring di belakang dan di samping.
    for (const t of tamu) t.kart.akar.visible = false;
    for (const [i, t] of urut.slice(0, 3).entries()) {
      const [x, z, arah] = [[-5.9, -0.4, -0.95], [-8.6, 0.9, -0.8], [6.2, -0.2, 4.05]][i]! as [number, number, number];
      const k = t.kart;
      k.akar.visible = true;
      k.parkir();
      k.akar.position.set(x, 0, z);
      k.akar.rotation.set(0, arah, 0);
      this.akar.add(k.akar);
    }
    const n = o.hemat ? 46 : 110;
    const g = new THREE.CircleGeometry(0.13, 5);
    g.scale(1, 0.62, 1);
    this.kelopak = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
    this.kelopak.frustumCulled = false;
    const W = [C.permen, "#FFD9E2", C.kunyit, C.susu, "#8FD3B6"].map((x) => new THREE.Color(x));
    for (let i = 0; i < n; i++) { this.kelopak.setColorAt(i, W[i % 5]!); this.butir.push({ x: (Math.random() - 0.5) * 15, y: 3 + Math.random() * 7, z: (Math.random() - 0.5) * 8, f: Math.random() * 9, v: 0.9 + Math.random() * 0.8, s: 0.7 + Math.random() * 0.7 }); }
    this.akar.add(this.kelopak);
  }

  get siap() { return this.umur >= LAMA_MASUK || this.o.tenang; }
  /** Langsung ke posisi akhir. */
  lewati() { this.umur = Math.max(this.umur, LAMA_MASUK); }
  gerakkan(id: string, apa: AksiSupir, lama: number) { const x = this.orang.find((y) => y.t.id === id); if (x) x.aksi = { apa, sisa: lama }; }
  /** Letak kepala di dunia, untuk balon emote. */
  kepala(id: string): THREE.Vector3 | null {
    const x = this.orang.find((y) => y.t.id === id);
    if (!x) return null;
    return x.akar.getWorldPosition(this.v).add(this.q.set(0, 2.55, 0)).clone();
  }
  /** Dua pemain sama-sama di podium. */
  private get pasangan(): [Orang, Orang] | null { const [a, b] = this.orang.slice(0, 3).filter((x) => x.t.manusia); return a && b ? [a, b] : null; }

  perbarui(dt: number, t: number) {
    const tadi = this.umur;
    this.umur += dt;
    const { umur } = this;
    this.orang.forEach((x, i) => {
      const f = (umur - x.masuk) / 0.42;
      const punyaTempat = i < 3;
      x.akar.visible = f > 0;
      if (f <= 0) return;
      // Melompat naik, mendarat sambil sedikit memantul.
      const turun = this.o.tenang ? 0 : f < 1 ? (1 - f) ** 2 * 4.6 : 0;
      if (punyaTempat && tadi < x.masuk + 0.42 && umur >= x.masuk + 0.42 && umur < LAMA_MASUK) {
        x.kaget = 1;
        this.onMomen("naik", i + 1);
        this.semprot(x.rumah, [C.kunyit, "#DDE6EA", "#E0AA6E"][i]!, 12, 2.4);
      }
      x.kaget *= Math.exp(-dt * 7);
      const kepak = Math.sin(t * 13 + i);
      if (x.aksi && (x.aksi.sisa -= dt) <= 0) x.aksi = null;
      const apa: AksiSupir | null = x.aksi?.apa ?? (i === 0 ? "joget" : i === 1 ? "tepuk" : i === 2 ? "lambai" : umur < 2.6 ? "lemas" : "tepuk");
      let mau = sikapLengan(apa, kepak, t);
      let [y, miring, putar, angguk] = [0, 0, 0, 0];
      if (apa === "joget") { y = Math.abs(Math.sin(t * 6.2)) * 0.2; miring = Math.sin(t * 6.2) * 0.17; putar = Math.sin(t * 3.1) * 0.55; }
      else if (apa === "sorak") y = Math.abs(Math.sin(t * 9)) * 0.26;
      else if (apa === "ngakak") { miring = Math.sin(t * 28) * 0.035; angguk = 0.14; }
      else if (apa === "ngambek") putar = 1;
      else if (apa === "lemas") angguk = 0.2;
      else if (apa === "toleh") putar = 2.2;
      else { y = Math.abs(Math.sin(t * 4 + i)) * 0.05; miring = Math.sin(t * 2.2 + i) * 0.05; }
      const tos = this.tos(x);
      if (tos) { mau = [0, tos.angkat, 0]; y = tos.y; miring = 0; putar = tos.putar; angguk = 0; }
      const cepat = Math.min(1, dt * 14);
      for (const k of [0, 1, 2] as const) x.sikap[k] += (mau[k] - x.sikap[k]) * cepat;
      const m = x.mesh.morphTargetInfluences;
      if (m) for (const k of [0, 1, 2] as const) m[k] = x.sikap[k];
      x.akar.position.set(tos ? tos.x : x.rumah.x, (tos ? 0 : x.rumah.y) + y + turun, tos ? tos.z : x.rumah.z);
      const s = 1 - x.kaget * 0.16;
      x.akar.scale.set(1 + x.kaget * 0.1, s, 1 + x.kaget * 0.1);
      x.akar.rotation.set(angguk, (punyaTempat ? 0 : x.rumah.x > 0 ? -0.75 : 0.75) + putar, miring);
    });
    // Kelopak jatuh berayun. Yang sampai di bawah kembali ke atas.
    this.butir.forEach((b, i) => {
      b.y -= b.v * dt;
      if (b.y < 0.06) { b.y = 8 + Math.random() * 3; b.x = (Math.random() - 0.5) * 15; b.z = (Math.random() - 0.5) * 8; }
      this.o3.position.set(b.x + Math.sin(t * 1.4 + b.f) * 0.5, b.y, b.z);
      this.o3.rotation.set(t * 1.7 + b.f, t * 1.1 + b.f * 2, b.f);
      this.o3.scale.setScalar(b.s);
      this.o3.updateMatrix();
      this.kelopak.setMatrixAt(i, this.o3.matrix);
    });
    this.kelopak.instanceMatrix.needsUpdate = true;
    if (!this.o.tenang && umur > this.apiBerikut) { this.apiBerikut = umur + 1.1 + Math.random() * 1.6; this.kembangApi(); }
  }

  private semprot(di: THREE.Vector3, warna: string, n: number, sebar: number) { const p = this.v.copy(di).applyMatrix4(this.akar.matrixWorld); this.efek.semprot(p.x, p.y + 0.2, p.z, warna, n, { sebar, besar: 0.22, naik: 2.6, jatuh: 7, lama: 0.7 }); }
  private kembangApi() {
    const p = this.v.set((Math.random() - 0.5) * 17, 9 + Math.random() * 4, -9 - Math.random() * 4).applyMatrix4(this.akar.matrixWorld);
    const W = [C.permen, C.kunyit, "#8FF0E0", "#FFFDF6", "#F08A3C"];
    const w = W[Math.floor(Math.random() * 5)]!;
    this.efek.semprot(p.x, p.y, p.z, w, 26, { sebar: 6.4, besar: 0.34, naik: 1, jatuh: 3.4, lama: 1.2 });
    this.efek.semprot(p.x, p.y, p.z, "#FFF6D0", 8, { sebar: 3, besar: 0.26, naik: 1, jatuh: 2, lama: 0.8 });
    this.onMomen("kembangApi", 0);
  }

  /** Dua pemain melompat turun ke depan podium, tos, lalu kembali. */
  private tos(x: Orang): { x: number; y: number; z: number; putar: number; angkat: number } | null {
    const dua = this.pasangan;
    if (!dua || !dua.includes(x) || this.umur < this.tosKe) return null;
    const f = (this.umur - this.tosKe) / TOS.lama;
    if (f >= 1) { if (x === dua[1]) { this.tosKe = this.umur + TOS.tiap; this.tosSudah = false; } return null; }
    const [kiri] = dua[0].rumah.x <= dua[1].rumah.x ? dua : [dua[1]];
    const sisi = x === kiri ? -1 : 1;
    const halus = (v: number) => v * v * (3 - 2 * v);
    // Turun, tos di tengah, lalu naik lagi.
    const g = f < 0.3 ? halus(f / 0.3) : f > 0.72 ? halus((1 - f) / 0.28) : 1;
    const lompat = f < 0.3 || f > 0.72 ? Math.sin(g * Math.PI) * 1.1 : f > 0.38 && f < 0.6 ? Math.sin(((f - 0.38) / 0.22) * Math.PI) * 0.55 : 0;
    if (f > 0.48 && !this.tosSudah) { this.tosSudah = true; this.semprot(this.q.set(0, 2.5, 3.1), C.kunyit, 18, 3.4); this.semprot(this.q.set(0, 2.5, 3.1), C.permen, 12, 2.6); this.onMomen("tos", 0); }
    return { x: x.rumah.x + (sisi * 0.62 - x.rumah.x) * g, y: x.rumah.y * (1 - g) + lompat, z: x.rumah.z + (3.1 - x.rumah.z) * g, putar: -sisi * 1.15 * g, angkat: f > 0.3 && f < 0.66 ? 1 : 0.3 };
  }

  /** `geser`: 0 podium di tengah, 1 podium di kiri dan tabel di kanan. */
  aturKamera(kamera: THREE.PerspectiveCamera, lebar: number, tinggi: number, geser: number, t: number) {
    const rasio = lebar / Math.max(1, tinggi);
    const fov = 38;
    // Tiga tempurung selebar 9 meter harus muat di bagian layar yang kosong.
    const bagian = rasio > 1 ? 1 - geser * 0.6 : 1;
    const muat = Math.max(9.4, 9 / (2 * Math.tan((fov / 2) * (Math.PI / 180)) * rasio * bagian), 6.4 / (2 * Math.tan((fov / 2) * (Math.PI / 180))));
    const f = this.o.tenang ? 1 : Math.min(1, Math.max(0, (this.umur - 2.45) / 0.95));
    const h = f * f * (3 - 2 * f);
    // Pembuka: menyorot juara 3, 2, lalu 1 dari dekat, baru mundur.
    const i = this.umur < 0.95 ? 2 : this.umur < 1.8 ? 1 : 0;
    const p = PIJAKAN[i]!;
    const mata = this.q.set(p.x * 0.55, p.y + 1.7, 5.4).lerp(this.v.set(Math.sin(t * 0.22) * 0.9, 3.15, muat), h);
    const lihat = new THREE.Vector3(p.x, p.y + 1.35, 0).lerp(new THREE.Vector3(0, 2.15, 0), h);
    if (kamera.fov !== fov) kamera.fov = fov;
    kamera.position.copy(mata.applyMatrix4(this.akar.matrixWorld));
    kamera.lookAt(lihat.applyMatrix4(this.akar.matrixWorld));
    if (rasio > 1 && geser > 0) kamera.setViewOffset(lebar, tinggi, lebar * 0.3 * geser, 0, lebar, tinggi); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix();
  }
  get titikPusat() { return this.pusat; }
}
