import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type V3 = readonly [number, number, number];
export interface Taruh { di?: V3; putar?: V3; skala?: V3 | number }

/**
 * Merakit banyak bentuk kecil menjadi satu geometry berwarna, supaya satu benda cukup satu draw call.
 * Arah depan selalu +X, atas +Y.
 */
export class Rakit {
  private bagian: THREE.BufferGeometry[] = [];

  tambah(g: THREE.BufferGeometry, warna: string, { di = [0, 0, 0], putar = [0, 0, 0], skala = 1 }: Taruh = {}): this {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    for (const n of Object.keys(geo.attributes)) if (n !== "position" && n !== "normal") geo.deleteAttribute(n);
    const s = typeof skala === "number" ? [skala, skala, skala] as const : skala;
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...di), new THREE.Quaternion().setFromEuler(new THREE.Euler(...putar)), new THREE.Vector3(...s)));
    const c = new THREE.Color(warna);
    const n = geo.attributes.position!.count;
    const isi = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) isi.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(isi, 3));
    this.bagian.push(geo);
    return this;
  }
  /** Sudut membulat hanya untuk balok yang cukup besar. Yang tipis dan kecil cukup balok biasa. */
  kotak(x: number, y: number, z: number, warna: string, t: Taruh = {}, r = 0.08) { return this.tambah(r <= [0.05, 0.12, 9][Rakit.kasar]! ? new THREE.BoxGeometry(x, y, z) : new RoundedBoxGeometry(x, y, z, 1, Math.min(r, x / 2.1, y / 2.1, z / 2.1)), warna, t); }
  bola(r: number, warna: string, t: Taruh = {}, detail = 2) { return this.tambah(new THREE.IcosahedronGeometry(r, Math.max(0, detail - Rakit.kasar)), warna, t); }
  /** 0 penuh, 1 untuk HP, 2 untuk benda yang jauh: bola lebih bersudut, dan sudut balok tidak dibulatkan. */
  static kasar = 0;
  tabung(ra: number, rb: number, t: number, warna: string, taruh: Taruh = {}, sisi = 14) { return this.tambah(new THREE.CylinderGeometry(ra, rb, t, Rakit.kasar === 2 ? Math.min(6, sisi) : sisi), warna, taruh); }
  kerucut(r: number, t: number, warna: string, taruh: Taruh = {}, sisi = 10) { return this.tambah(new THREE.ConeGeometry(r, t, sisi), warna, taruh); }
  /** Potongan bola, misalnya rambut atau helm. `buka` adalah sudut dari puncak. */
  kubah(r: number, buka: number, warna: string, t: Taruh = {}) { return this.tambah(new THREE.SphereGeometry(r, [14, 10, 7][Rakit.kasar], [7, 5, 3][Rakit.kasar], 0, Math.PI * 2, 0, buka), warna, t); }
  cincin(r: number, tebal: number, warna: string, t: Taruh = {}, busur = Math.PI * 2) { return this.tambah(new THREE.TorusGeometry(r, tebal, [5, 4, 3][Rakit.kasar], [14, 10, 7][Rakit.kasar], busur), warna, t); }

  /** Gelapkan bagian bawah dan dalam, sebagai bayangan permanen yang murah. */
  redup(bawah: number, atas: number, kuat = 0.4): this { this.ao = [bawah, atas, kuat]; return this; }
  private ao: [number, number, number] | null = null;

  geometri(): THREE.BufferGeometry {
    const g = mergeGeometries(this.bagian);
    if (this.ao) {
      const [b, a, k] = this.ao;
      const p = g.attributes.position!;
      const c = g.attributes.color!;
      for (let i = 0; i < p.count; i++) {
        const f = 1 - k * (1 - Math.min(1, Math.max(0, (p.getY(i) - b) / (a - b))));
        c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
      }
    }
    for (const b of this.bagian) b.dispose();
    this.bagian = [];
    return g;
  }
}

/** Bersihkan semua yang dipakai GPU di bawah sebuah objek. */
export function buang(akar: THREE.Object3D) {
  const sudah = new Set<unknown>();
  akar.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !sudah.has(m.geometry)) { sudah.add(m.geometry); m.geometry.dispose(); }
    for (const x of [m.material ?? []].flat()) {
      if (sudah.has(x)) continue;
      sudah.add(x);
      (x as THREE.MeshBasicMaterial).map?.dispose();
      x.dispose();
    }
    if (o instanceof THREE.InstancedMesh) o.dispose();
  });
}
