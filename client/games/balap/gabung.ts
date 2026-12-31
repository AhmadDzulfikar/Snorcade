import * as THREE from "three";

/** `jauh`: lebih jauh dari ini tidak digambar. `sederhana`: bentuk pengganti mulai jarak `lod`. */
export interface AturanBenda { jauh?: number; sederhana?: THREE.BufferGeometry; lod?: number; /** Bentuk paling ringan, mulai jarak `lod2`. */ titik?: THREE.BufferGeometry; lod2?: number }
interface Isi { bentuk: number; m: THREE.Matrix4; warna?: THREE.Color }
interface Bentuk { g: THREE.BufferGeometry; jauh: number; kecil: number; lod: number; jari: number; pusat: THREE.Vector3 }

/**
 * Ribuan benda berbeda yang memakai bahan yang sama, digambar dengan satu draw call.
 * Tiap benda tetap disaring sendiri: yang di luar pandangan atau terlalu jauh tidak ikut digambar, dan yang jauh memakai bentuk sederhana.
 */
export class Gabung {
  mesh: THREE.BatchedMesh | null = null;
  private bentuk: Bentuk[] = [];
  private sudah = new Map<THREE.BufferGeometry, number>();
  private isi: Isi[] = [];
  private id: number[] = [];
  private letak = new Float32Array(0);
  /** Nomor bentuk yang sedang dipakai. -1 disembunyikan, -2 belum diatur. */
  private keadaan = new Int16Array(0);
  private idBentuk: number[] = [];
  private giliran = 0;

  constructor(private bahan: THREE.Material, private o: { bayangan?: boolean; terima?: boolean; /** Pengali semua jarak pandang. */ skalaJauh?: number; urut?: number } = {}) {}

  daftar(g: THREE.BufferGeometry, a: AturanBenda = {}): number {
    const ada = this.sudah.get(g);
    if (ada !== undefined) return ada;
    const kecil = a.sederhana ? this.daftar(a.sederhana, { jauh: a.jauh, sederhana: a.titik, lod: a.lod2 }) : -1;
    g.computeBoundingSphere();
    const s = g.boundingSphere!;
    this.bentuk.push({ g, jauh: (a.jauh ?? 1e4) * (this.o.skalaJauh ?? 1), kecil, lod: a.lod ?? 1e9, jari: s.radius, pusat: s.center.clone() });
    this.sudah.set(g, this.bentuk.length - 1);
    return this.bentuk.length - 1;
  }
  taruh(bentuk: number, m: THREE.Matrix4, warna?: string): number { this.isi.push({ bentuk, m: m.clone(), warna: warna ? new THREE.Color(warna) : undefined }); return this.isi.length - 1; }
  /** Benda yang hanya ada satu. */
  satu(g: THREE.BufferGeometry, m = new THREE.Matrix4(), a: AturanBenda = {}) { return this.taruh(this.daftar(g, a), m); }
  get jumlah() { return this.isi.length; }

  bangun(): THREE.Object3D {
    if (!this.isi.length) return new THREE.Group();
    const dipakai = this.bentuk;
    const titik = dipakai.reduce((n, b) => n + b.g.attributes.position!.count, 0);
    const indeks = dipakai.reduce((n, b) => n + (b.g.index?.count ?? 0), 0);
    const mesh = new THREE.BatchedMesh(this.isi.length, titik, indeks, this.bahan);
    mesh.sortObjects = false;
    // Yang jauh sudah disaring sendiri, jadi seluruh kelompoknya tidak perlu diperiksa lagi.
    mesh.frustumCulled = false;
    mesh.castShadow = this.o.bayangan === true;
    mesh.receiveShadow = this.o.terima !== false;
    if (this.o.urut !== undefined) mesh.renderOrder = this.o.urut;
    this.idBentuk = dipakai.map((b) => { const id = mesh.addGeometry(b.g); b.g.dispose(); return id; });
    this.letak = new Float32Array(this.isi.length * 4);
    this.keadaan = new Int16Array(this.isi.length).fill(-2);
    const p = new THREE.Vector3();
    this.isi.forEach((x, i) => {
      const id = mesh.addInstance(this.idBentuk[x.bentuk]!);
      this.id.push(id);
      mesh.setMatrixAt(id, x.m);
      if (x.warna) mesh.setColorAt(id, x.warna);
      const b = this.bentuk[x.bentuk]!;
      p.copy(b.pusat).applyMatrix4(x.m);
      this.letak.set([p.x, p.y, p.z, b.jari * x.m.getMaxScaleOnAxis()], i * 4);
    });
    this.mesh = mesh;
    return mesh;
  }
  /** Kalikan warna satu benda, misalnya kristal yang menyala. */
  warnai(i: number, w: THREE.Color) { this.mesh?.setColorAt(this.id[i]!, w); }
  /** Pindahkan satu benda, misalnya penonton yang melompat. */
  atur(i: number, m: THREE.Matrix4) { this.mesh?.setMatrixAt(this.id[i]!, m); }
  /** Saring menurut jarak. Dikerjakan bergiliran, seperdelapan setiap frame, jadi tidak pernah terasa. */
  perbarui(kamera: THREE.Vector3, semua = false) {
    const { mesh, letak } = this;
    if (!mesh) return;
    const n = this.isi.length;
    const langkah = semua || this.giliran === 0 ? 1 : 8;
    for (let i = langkah === 1 ? 0 : this.giliran % 8; i < n; i += langkah) {
      const d = Math.hypot(letak[i * 4]! - kamera.x, letak[i * 4 + 1]! - kamera.y, letak[i * 4 + 2]! - kamera.z) - letak[i * 4 + 3]!;
      let mau = this.isi[i]!.bentuk;
      if (d > this.bentuk[mau]!.jauh) mau = -1;
      else while (this.bentuk[mau]!.kecil >= 0 && d > this.bentuk[mau]!.lod) mau = this.bentuk[mau]!.kecil;
      const tadi = this.keadaan[i]!;
      if (mau === tadi) continue;
      this.keadaan[i] = mau;
      const id = this.id[i]!;
      if ((mau === -1) !== (tadi === -1)) mesh.setVisibleAt(id, mau !== -1);
      if (mau !== -1) mesh.setGeometryIdAt(id, this.idBentuk[mau]!);
    }
    this.giliran++;
  }
}
