import * as THREE from "three";

interface Butir { x: number; y: number; z: number; vx: number; vy: number; vz: number; umur: number; lama: number; besar: number; warna: THREE.Color; jatuh: number }
const MAKS = 140;

/** Asap, percikan, dan debu. Satu InstancedMesh untuk semuanya. */
export class Efek {
  readonly mesh: THREE.InstancedMesh;
  private butir: Butir[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  constructor(private hemat: boolean) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.88 }), MAKS);
    this.mesh.setColorAt(0, new THREE.Color("#fff"));
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }
  semprot(x: number, y: number, z: number, warna: string, n: number, o: { sebar?: number; naik?: number; besar?: number; lama?: number; jatuh?: number; vx?: number; vz?: number } = {}) {
    const jumlah = this.hemat ? Math.ceil(n / 2) : n;
    for (let i = 0; i < jumlah && this.butir.length < MAKS; i++) {
      const s = o.sebar ?? 1.4;
      const r = () => (Math.random() - 0.5) * 2 * s;
      this.butir.push({ x, y, z, vx: r() + (o.vx ?? 0), vy: (o.naik ?? 1) * (0.5 + Math.random()), vz: r() + (o.vz ?? 0), umur: 0, lama: (o.lama ?? 0.55) * (0.7 + Math.random() * 0.6), besar: (o.besar ?? 0.2) * (0.7 + Math.random() * 0.7), warna: new THREE.Color(warna), jatuh: o.jatuh ?? 0 });
    }
  }
  perbarui(dt: number) {
    this.butir = this.butir.filter((b) => (b.umur += dt) < b.lama);
    this.butir.forEach((b, i) => {
      b.vy -= b.jatuh * dt;
      b.x += b.vx * dt;
      b.y = Math.max(0.06, b.y + b.vy * dt);
      b.z += b.vz * dt;
      const f = b.umur / b.lama;
      const s = b.besar * (b.jatuh ? 1 - f : Math.sin(Math.min(1, f * 1.3 + 0.2) * Math.PI) + 0.12);
      this.mesh.setMatrixAt(i, this.m.compose(new THREE.Vector3(b.x, b.y, b.z), this.q, new THREE.Vector3(s, s, s)));
      this.mesh.setColorAt(i, b.warna);
    });
    this.mesh.count = this.butir.length;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
