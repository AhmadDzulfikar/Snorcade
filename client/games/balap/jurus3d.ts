import * as THREE from "three";
import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import { EFEK_JURUS, GANDENG, INFO_JURUS, type Jurus, LAMA_JURUS } from "../../../shared/balap/jurus";
import { C } from "../../art/svg";
import type { Efek } from "./efek";
import type { AksiSupir, Kart3D } from "./kart3d";
import { Rakit } from "./rakit";

/** Teriakan di atas kepala dan gerakan pembalapnya saat jurus dipakai. */
export const TERIAK: Record<Jurus, { teks: string; aksi: AksiSupir }> = {
  telolet: { teks: "TELOLET!", aksi: "kepal" }, bajaj: { teks: "BAJAJ MODE!", aksi: "tunjuk" }, bekal: { teks: "BEKAL IBU!", aksi: "sorak" }, karpet: { teks: "TERBANG!", aksi: "lambai" },
  zoomies: { teks: "ZOOMIES!", aksi: "joget" }, bebek: { teks: "KWEK KWEK!", aksi: "lambai" }, seruduk: { teks: "SERUDUK!", aksi: "tunjuk" }, tidur: { teks: "Zzz...", aksi: "lemas" }, tempel: { teks: "NEMPEL!", aksi: "toleh" },
};
export const namaJurus = (j: Jurus) => INFO_JURUS[j].nama;
/** Yang mendorong, untuk notifikasi. */
export const NAMA_DORONG: Partial<Record<Jurus, string>> = { telolet: "Klakson Telolet", seruduk: "Seruduk" };

const permadani = () => {
  const r = new Rakit();
  const W = [C.tomat, C.kunyit, "#35607A", C.kunyit, C.tomat];
  for (let k = 0; k < 5; k++) r.kotak(0.66, 0.12, 2.3, W[k]!, { di: [-1.32 + k * 0.66, Math.sin(k * 1.4) * 0.07, 0], putar: [0, 0, Math.cos(k * 1.4) * 0.12] }, 0.03);
  for (const x of [-1.72, 1.72]) for (let k = 0; k < 6; k++) r.kotak(0.24, 0.05, 0.1, C.krem, { di: [x, 0, -0.95 + k * 0.38], putar: [0, 0, x * 0.14] }, 0.01);
  return r.kotak(1.1, 0.03, 1.2, C.krem, { di: [0, 0.09, 0] }, 0.01).kotak(0.7, 0.04, 0.8, C.permen, { di: [0, 0.1, 0] }, 0.01).geometri();
};
const anakBebek = () => new Rakit().bola(0.34, "#FFD84D", { di: [0, 0.34, 0], skala: [1.2, 0.85, 1] }, 1).bola(0.24, "#FFD84D", { di: [0.26, 0.74, 0] }, 1).kerucut(0.1, 0.2, "#F08A3C", { di: [0.54, 0.72, 0], putar: [0, 0, -Math.PI / 2] }, 5)
  .bola(0.045, C.tinta, { di: [0.42, 0.83, 0.13] }, 0).bola(0.045, C.tinta, { di: [0.42, 0.83, -0.13] }, 0).kerucut(0.14, 0.26, "#F6C93C", { di: [-0.42, 0.46, 0], putar: [0, 0, 0.9] }, 4).geometri();
const tanduk = () => { const r = new Rakit(); for (const z of [-1, 1]) for (let k = 0; k < 4; k++) r.tabung(0.17 - k * 0.035, 0.21 - k * 0.035, 0.42, k % 2 ? "#CDB892" : "#F4E6CF", { di: [1.6 + k * 0.3, 0.95 + k * k * 0.07, z * (0.42 - k * 0.03)], putar: [0, 0, -1.25 + k * 0.28] }, 7); return r.geometri(); };

/** Benda dan percikan tiap jurus, dan pita Boost Gandengan. Hanya gambar, tidak pernah mengubah balapan. */
export class Jurus3D {
  readonly akar = new THREE.Group();
  private bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  private karpet = new Map<string, THREE.Mesh>();
  private tinggi = new Map<string, number>();
  private bebek: { mesh: THREE.InstancedMesh; jejak: { x: number; y: number; z: number; arah: number }[] } | null = null;
  private tanduk: THREE.Mesh | null = null;
  private gelombang: { mesh: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>; umur: number }[] = [];
  private pita: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private m = new THREE.Matrix4();

  constructor(private r: Balapan, private efek: Efek) {
    const n = 15;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    const rona: number[] = [];
    const ind: number[] = [];
    const W = ["#FF8FB0", "#FFD86B", "#8FF0E0", "#B9C8FF"].map((x) => new THREE.Color(x));
    for (let i = 0; i < n; i++) { const c = W[i % 4]!; rona.push(c.r, c.g, c.b, 1, 1, 0.95); if (i < n - 1) ind.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
    g.setIndex(ind);
    this.pita = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }));
    this.pita.frustumCulled = false;
    this.pita.renderOrder = 4;
    this.pita.visible = false;
    this.akar.add(this.pita);
  }

  /** Karpetnya mengangkat kart. Hanya gambarnya yang naik. */
  angkat(id: string) { return this.tinggi.get(id) ?? 0; }

  mulai(p: Peserta, jurus: Jurus) {
    const k = p.kart;
    if (jurus === "telolet") for (let i = 0; i < 3; i++) this.cincin(k.x, k.y + 0.5, k.z, -i * 0.16);
    if (jurus === "bekal") this.efek.semprot(k.x, k.y + 2, k.z, C.kunyit, 22, { sebar: 3.4, besar: 0.24, naik: 4, jatuh: 7, lama: 0.9 });
    if (jurus === "seruduk") this.efek.semprot(k.x, k.y + 0.4, k.z, "#C39A6B", 14, { sebar: 3, besar: 0.32, naik: 1.4 });
  }
  /** Gandengannya jadi: cincin kecil dan hati di dua kart. */
  sambar(p: Peserta) { this.cincin(p.kart.x, p.kart.y + 0.6, p.kart.z, 0, C.permen); this.efek.semprot(p.kart.x, p.kart.y + 1.4, p.kart.z, C.permen, 16, { sebar: 3, besar: 0.24, naik: 3.4, jatuh: 5, lama: 0.9 }); }
  private cincin(x: number, y: number, z: number, umur: number, warna = "#FFE9A8") {
    let c = this.gelombang.find((g) => !g.mesh.visible);
    if (!c) {
      const g = new THREE.RingGeometry(0.82, 1, 40);
      g.rotateX(-Math.PI / 2);
      c = { mesh: new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })), umur: 0 };
      c.mesh.renderOrder = 4;
      this.gelombang.push(c);
      this.akar.add(c.mesh);
    }
    c.umur = umur;
    c.mesh.material.color.set(warna);
    c.mesh.position.set(x, y, z);
    c.mesh.scale.setScalar(0.01);
    c.mesh.visible = true;
  }

  perbarui(dt: number, t: number, kart: ReadonlyMap<string, Kart3D>) {
    for (const c of this.gelombang) {
      if (!c.mesh.visible) continue;
      c.umur += dt;
      const f = Math.max(0, c.umur) / 0.75;
      if (f >= 1) { c.mesh.visible = false; continue; }
      c.mesh.scale.setScalar(0.01 + Math.sqrt(f) * EFEK_JURUS.telolet.jauh);
      c.mesh.material.opacity = c.umur < 0 ? 0 : (1 - f) * 0.75;
    }
    for (const p of this.r.peserta) this.satu(p, dt, t, kart.get(p.id)!);
    this.gambarPita(t, kart);
  }

  private satu(p: Peserta, dt: number, t: number, g: Kart3D) {
    const nyala = p.jurusSisa > 0 ? p.jurus : null;
    const { x, y, z } = g.akar.position;
    const arah = p.kart.arah;
    const acak = Math.random();
    // Karpet Terbang
    const mau = nyala === "karpet" && p.jurusSisa > 0.25 ? 1.05 + Math.sin(t * 3.2) * 0.12 : 0;
    const kini = this.angkat(p.id);
    if (mau > 0 || kini > 0.01) {
      const h = kini + (mau - kini) * Math.min(1, dt * 7);
      this.tinggi.set(p.id, h < 0.01 ? 0 : h);
      let o = this.karpet.get(p.id);
      if (!o) { o = new THREE.Mesh(permadani(), this.bahan); o.castShadow = true; this.karpet.set(p.id, o); this.akar.add(o); }
      o.visible = h > 0.05;
      o.position.set(x, y - 0.08, z);
      o.rotation.set(Math.sin(t * 4) * 0.05, -arah, Math.sin(t * 5 + 1) * 0.04, "YXZ");
      o.scale.set(1.15, 1, 1.05).multiplyScalar(Math.min(1, h * 1.6));
      if (acak < dt * 20) this.efek.semprot(x - Math.cos(arah) * 1.6, y, z - Math.sin(arah) * 1.6, "#FFF1B8", 1, { besar: 0.14, naik: 0.4, lama: 0.7 });
    }
    // Lima anak bebek mengikuti jejak induknya.
    if (p.jurus === "bebek" && p.bebek > 0) {
      const b = this.bebek ??= { mesh: new THREE.InstancedMesh(anakBebek(), this.bahan, 5), jejak: [] };
      if (!b.mesh.parent) { b.mesh.frustumCulled = false; b.mesh.castShadow = true; this.akar.add(b.mesh); }
      const akhir = b.jejak[0];
      if (!akhir || Math.hypot(x - akhir.x, z - akhir.z) > 0.35) { b.jejak.unshift({ x, y, z, arah }); if (b.jejak.length > 40) b.jejak.pop(); }
      b.mesh.visible = true;
      for (let k = 0; k < 5; k++) {
        const q = b.jejak[Math.min(b.jejak.length - 1, 7 + k * 4)] ?? { x, y, z, arah };
        const s = p.bebek < 0.4 ? p.bebek / 0.4 : 1;
        b.mesh.setMatrixAt(k, this.m.compose(new THREE.Vector3(q.x, q.y + Math.abs(Math.sin(t * 13 + k * 1.3)) * 0.28, q.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(t * 13 + k) * 0.12, -q.arah, 0, "YXZ")), new THREE.Vector3(s, s, s)));
      }
      b.mesh.instanceMatrix.needsUpdate = true;
    } else if (p.jurus === "bebek" && this.bebek?.mesh.visible) {
      // Barisannya buyar setelah menangkis.
      if (p.jurusSudah) for (const q of this.bebek.jejak.filter((_, i) => i % 5 === 0)) this.efek.semprot(q.x, q.y + 0.5, q.z, "#FFD84D", 4, { sebar: 3, naik: 3, jatuh: 7, lama: 0.8 });
      this.bebek.mesh.visible = false;
      this.bebek.jejak.length = 0;
    }
    if (p.jurus === "seruduk") {
      if (nyala && !this.tanduk) { this.tanduk = new THREE.Mesh(tanduk(), this.bahan); this.akar.add(this.tanduk); }
      if (this.tanduk) {
        this.tanduk.visible = nyala !== null;
        this.tanduk.position.set(x, y, z);
        this.tanduk.rotation.y = -arah;
        const s = Math.min(1, (LAMA_JURUS.seruduk - p.jurusSisa) * 6, p.jurusSisa * 5);
        this.tanduk.scale.setScalar(Math.max(0.01, s));
      }
    }
    if (!nyala) return;
    const belakang = (jauh: number, samping: number) => [x - Math.cos(arah) * jauh - Math.sin(arah) * samping, z - Math.sin(arah) * jauh + Math.cos(arah) * samping] as const;
    const sisi = Math.random() < 0.5 ? -0.7 : 0.7;
    if (nyala === "zoomies" && acak < dt * 40) { const [a, c] = belakang(1.2, sisi); this.efek.semprot(a, y + 0.6, c, ["#F08A3C", C.kunyit, C.permen][Math.floor(Math.random() * 3)]!, 1, { besar: 0.24, sebar: 1.6, naik: 1.6, lama: 0.6 }); }
    if (nyala === "bajaj" && acak < dt * 34) { const [a, c] = belakang(1.1, sisi); this.efek.semprot(a, y + 0.25, c, Math.random() < 0.5 ? "#F08A3C" : "#3A4650", 1, { besar: 0.2, sebar: 1.2, naik: 1.2, lama: 0.5 }); }
    if (nyala === "tempel" && acak < dt * 34) { const [a, c] = belakang(0.6, sisi); this.efek.semprot(a, y + 0.15, c, "#A9D18E", 1, { besar: 0.18, sebar: 0.8, naik: 0.8, lama: 0.5 }); }
    if (nyala === "tidur" && p.jurusSisa > EFEK_JURUS.tidur.boost && acak < dt * 9) this.efek.semprot(x, y + 2.6, z, "#DDEBFF", 1, { besar: 0.26, sebar: 0.4, naik: 1.5, lama: 1 });
    if (nyala === "tidur" && p.jurusSisa <= EFEK_JURUS.tidur.boost && acak < dt * 26) { const [a, c] = belakang(1.4, sisi); this.efek.semprot(a, y + 0.5, c, "#B9C8FF", 1, { besar: 0.22, sebar: 1, naik: 1, lama: 0.6 }); }
  }

  /** Pita cahaya di antara dua pemain: makin terang selama berdampingan, lalu menyala saat melesat. */
  private gambarPita(t: number, kart: ReadonlyMap<string, Kart3D>) {
    const g = this.r.barang!.jurus.gandeng;
    const [a, b] = this.r.peserta.filter((p) => p.manusia);
    const kuat = !a || !b ? 0 : g.sisa > 0 ? Math.min(1, g.sisa * 2) : (g.isi / GANDENG.lama) * 0.85;
    this.pita.visible = kuat > 0.03;
    if (!this.pita.visible) return;
    const [p, q] = [kart.get(a!.id)!.akar.position, kart.get(b!.id)!.akar.position];
    const pos = this.pita.geometry.attributes.position as THREE.BufferAttribute;
    const n = pos.count / 2;
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1);
      const lengkung = Math.sin(f * Math.PI);
      const y = p.y + (q.y - p.y) * f + 0.85 + lengkung * (0.55 + Math.sin(t * 9 + f * 9) * 0.16);
      const lebar = (0.1 + lengkung * 0.2) * (0.4 + kuat * 0.8);
      pos.setXYZ(i * 2, p.x + (q.x - p.x) * f, y - lebar, p.z + (q.z - p.z) * f);
      pos.setXYZ(i * 2 + 1, p.x + (q.x - p.x) * f, y + lebar, p.z + (q.z - p.z) * f);
    }
    pos.needsUpdate = true;
    this.pita.material.opacity = kuat * (0.8 + Math.sin(t * 20) * 0.12);
    if (Math.random() < kuat * 0.35) { const f = Math.random(); this.efek.semprot(p.x + (q.x - p.x) * f, p.y + 1.3, p.z + (q.z - p.z) * f, Math.random() < 0.5 ? "#FF8FB0" : "#FFD86B", 1, { besar: 0.14, sebar: 0.7, naik: 1, lama: 0.5 }); }
  }
}
