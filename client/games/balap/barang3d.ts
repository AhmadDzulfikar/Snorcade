import * as THREE from "three";
import type { Balapan } from "../../../shared/balap/balapan";
import type { Benda } from "../../../shared/balap/barang";
import { C } from "../../art/svg";
import type { Efek } from "./efek";
import type { Kart3D } from "./kart3d";
import { Rakit } from "./rakit";

const bentukBenda: Record<Benda["jenis"], () => THREE.BufferGeometry> = {
  klepon: () => { const r = new Rakit().bola(0.85, "#6FB56B", {}, 2); for (let k = 0; k < 26; k++) { const a = k * 2.4; const y = 1 - (k / 25) * 2; const q = Math.sqrt(1 - y * y); r.kotak(0.24, 0.07, 0.07, C.susu, { di: [Math.cos(a) * q * 0.86, y * 0.86, Math.sin(a) * q * 0.86], putar: [a, a * 2, k] }, 0.02); } return r.geometri(); },
  cilok: () => new Rakit().bola(0.72, "#EBCB9B", {}, 2).tabung(0.05, 0.05, 1.5, "#C98A4B", { di: [-0.95, 0.15, 0], putar: [0, 0, 1.4] }, 6).bola(0.14, C.susu, { di: [0.56, 0.2, 0.26] }, 1).bola(0.14, C.susu, { di: [0.56, 0.2, -0.26] }, 1).bola(0.075, C.tinta, { di: [0.68, 0.18, 0.25] }, 1).bola(0.075, C.tinta, { di: [0.68, 0.18, -0.25] }, 1)
    .kotak(0.07, 0.07, 0.3, C.tinta, { di: [0.6, 0.38, 0.26], putar: [0.5, 0, 0] }, 0.02).kotak(0.07, 0.07, 0.3, C.tinta, { di: [0.6, 0.38, -0.26], putar: [-0.5, 0, 0] }, 0.02).bola(0.4, C.tomat, { di: [-0.2, 0.46, 0], skala: [1, 0.35, 1] }, 1).geometri(),
  boba: () => { const r = new Rakit(); for (const [x, z, s] of [[0, 0, 1.45], [1.05, 0.5, 0.75], [-0.95, 0.6, 0.8], [0.3, -1.05, 0.8], [-0.7, -0.75, 0.6]] as const) r.tabung(s, s * 1.06, 0.07, "#B98A62", { di: [x, 0.09, z] }, 16); for (let k = 0; k < 11; k++) r.bola(0.17, "#3A2A26", { di: [Math.cos(k * 2.4) * (0.35 + k * 0.1), 0.17, Math.sin(k * 2.4) * (0.35 + k * 0.1)] }, 1); return r.geometri(); },
  kerupuk: () => { const r = new Rakit(); for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; r.bola(0.62, k % 2 ? "#FFF1DC" : "#FFE7C8", { di: [0, 1.35 + Math.sin(a) * 1.05, Math.cos(a) * 1.75], skala: [0.3, 1, 1.15] }, 1); } return r.bola(1.25, "#FFF6E6", { di: [0, 1.35, 0], skala: [0.18, 0.95, 1.4] }, 2).cincin(0.95, 0.12, "#F59DB0", { di: [0.12, 1.35, 0], putar: [0, Math.PI / 2, 0], skala: [1.3, 0.85, 1] }).cincin(0.95, 0.12, "#F59DB0", { di: [-0.12, 1.35, 0], putar: [0, Math.PI / 2, 0], skala: [1.3, 0.85, 1] }).geometri(); },
};
/** Kotak bekal bertingkat dengan pegangan, melayang dan berputar. */
const bekal = () => new Rakit().kotak(1.1, 0.42, 1.1, C.tomat, { di: [0, -0.3, 0] }, 0.14).kotak(1.06, 0.36, 1.06, C.krem, { di: [0, 0.08, 0] }, 0.14).kotak(1.1, 0.3, 1.1, C.kunyit, { di: [0, 0.4, 0] }, 0.14).cincin(0.34, 0.07, C.krem, { di: [0, 0.56, 0] }, Math.PI)
  .kotak(0.16, 0.3, 0.05, C.susu, { di: [0, 0.08, 0.55] }, 0.02).bola(0.09, C.tinta, { di: [-0.22, 0.12, 0.54] }, 0).bola(0.09, C.tinta, { di: [0.22, 0.12, 0.54] }, 0).bola(0.09, C.tinta, { di: [-0.22, 0.12, -0.54] }, 0).bola(0.09, C.tinta, { di: [0.22, 0.12, -0.54] }, 0).geometri();
const ayam = () => new Rakit().bola(0.34, C.susu, { di: [0, 0.42, 0], skala: [1.2, 1, 0.9] }, 1).bola(0.2, C.susu, { di: [0.34, 0.74, 0] }, 1).kerucut(0.07, 0.17, C.kunyit, { di: [0.57, 0.72, 0], putar: [0, 0, -Math.PI / 2] }, 5).bola(0.08, C.tomat, { di: [0.34, 0.95, 0], skala: [1.4, 1, 0.5] }, 1).bola(0.04, C.tinta, { di: [0.47, 0.79, 0.12] }, 0).bola(0.04, C.tinta, { di: [0.47, 0.79, -0.12] }, 0)
  .kerucut(0.2, 0.36, "#F4E6CF", { di: [-0.44, 0.62, 0], putar: [0, 0, 0.9] }, 5).tabung(0.03, 0.03, 0.22, C.kunyit, { di: [0, 0.1, 0.12] }, 4).tabung(0.03, 0.03, 0.22, C.kunyit, { di: [0, 0.1, -0.12] }, 4).geometri();
const kelapa = () => new Rakit().bola(0.48, "#7A4E2B", {}, 1).bola(0.08, "#4A2F1B", { di: [0.42, 0.14, 0.12] }, 0).bola(0.08, "#4A2F1B", { di: [0.42, 0.14, -0.12] }, 0).geometri();

/** Semua benda item dan rintangan di layar. Objeknya dipakai ulang, tidak dibuat tiap kali muncul. */
export class Barang3D {
  readonly akar = new THREE.Group();
  private bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  private kotak: THREE.InstancedMesh;
  private kolam = new Map<Benda["jenis"], THREE.Mesh[]>();
  private geo = new Map<Benda["jenis"], THREE.BufferGeometry>();
  private tudung = new Map<string, THREE.Mesh>();
  private awan: THREE.Mesh;
  private hujan: THREE.InstancedMesh;
  private tali: THREE.Mesh[] = [];
  private layangan: THREE.Mesh[] = [];
  private kelapa: { buah: THREE.Mesh; bayang: THREE.Mesh }[] = [];
  private ayam: THREE.InstancedMesh | null = null;
  private geiser: THREE.Mesh[] = [];
  private ombak: THREE.Mesh | null = null;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  constructor(private r: Balapan, private efek: Efek) {
    const b = r.barang!;
    this.kotak = new THREE.InstancedMesh(bekal(), this.bahan, b.kotak.length);
    this.kotak.castShadow = true;
    this.kotak.frustumCulled = false;
    this.akar.add(this.kotak);
    for (const j of ["klepon", "cilok", "boba", "kerupuk"] as const) { this.geo.set(j, bentukBenda[j]()); this.kolam.set(j, []); }
    this.awan = new THREE.Mesh(new Rakit().bola(0.9, "#7E97A8", { skala: [1.2, 0.7, 1] }, 2).bola(0.7, "#93AABA", { di: [0.85, -0.05, 0.1], skala: [1.1, 0.75, 1] }, 2).bola(0.7, "#93AABA", { di: [-0.85, -0.08, 0], skala: [1.1, 0.75, 1] }, 2).bola(0.09, C.tinta, { di: [-0.25, 0, 0.88] }, 1).bola(0.09, C.tinta, { di: [0.25, 0, 0.88] }, 1).geometri(), this.bahan);
    this.hujan = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), new THREE.MeshBasicMaterial({ color: "#8FD8EE" }), 18);
    this.hujan.frustumCulled = false;
    this.awan.visible = this.hujan.visible = false;
    this.akar.add(this.awan, this.hujan);
    const u = r.data.unsur;
    const bulat = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
    for (const k of u.kelapa) {
      const p = r.jalur.titik(k.di, k.geser);
      const buah = new THREE.Mesh(kelapa(), this.bahan);
      const bayang = new THREE.Mesh(bulat, new THREE.MeshBasicMaterial({ color: C.tinta, transparent: true, opacity: 0.5, depthWrite: false }));
      buah.position.set(p.x, p.y, p.z);
      bayang.position.set(p.x, p.y + 0.13, p.z);
      this.kelapa.push({ buah, bayang });
      this.akar.add(buah, bayang);
    }
    for (const g of u.geiser) {
      const p = r.jalur.titik(g.di, g.geser);
      const lubang = new THREE.Mesh(new Rakit().cincin(1.5, 0.32, "#8FA0A3", { di: [0, 0.05, 0], putar: [Math.PI / 2, 0, 0], skala: [1, 1, 0.7] }).tabung(1.35, 1.35, 0.06, "#4FC1BA", { di: [0, 0.07, 0] }, 16).geometri(), this.bahan);
      const semburan = new THREE.Mesh(new Rakit().tabung(0.75, 1.15, 5, "#BFF1EA", { di: [0, 2.5, 0] }, 10).bola(1.2, C.susu, { di: [0, 5, 0], skala: [1, 0.7, 1] }, 1).geometri(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72 }));
      lubang.position.set(p.x, p.y, p.z);
      semburan.position.copy(lubang.position);
      this.geiser.push(semburan);
      this.akar.add(lubang, semburan);
    }
    if (u.ombak) {
      const n = 34;
      const g = new THREE.BufferGeometry();
      const rona: number[] = [];
      const ind: number[] = [];
      for (let i = 0; i < n; i++) {
        rona.push(0.42, 0.84, 0.8, 0.3, 0.5, 0.88, 0.84, 0.55, 1, 1, 0.97, 0.95, 1, 1, 0.97, 0.9);
        if (i < n - 1) for (let k = 0; k < 3; k++) { const a = i * 4 + k; ind.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
      }
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 12), 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 4));
      g.setIndex(ind);
      this.ombak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      this.ombak.frustumCulled = false;
      this.ombak.renderOrder = 3;
      this.akar.add(this.ombak);
    }
    if (u.ayam.length) { this.ayam = new THREE.InstancedMesh(ayam(), this.bahan, u.ayam.length * 7); this.ayam.frustumCulled = false; this.ayam.castShadow = true; this.akar.add(this.ayam); }
  }

  /** `mata` posisi kamera: kotak bekal yang lebih jauh dari 130 meter tidak digambar. */
  perbarui(dt: number, t: number, kart: ReadonlyMap<string, Kart3D>, mata: THREE.Vector3) {
    const { r } = this;
    const b = r.barang!;
    if (this.ombak) this.gambarOmbak(t);
    let tampak = 0;
    b.kotak.forEach((k, i) => {
      if (k.lagi > r.waktu || Math.abs(k.x - mata.x) + Math.abs(k.z - mata.z) > 130) return;
      const ada = Math.min(1, Math.max(0, (r.waktu - k.lagi) / 0.3));
      const s = ada === 1 ? 1 : ada * 1.2;
      this.kotak.setMatrixAt(tampak++, this.m.compose(new THREE.Vector3(k.x, k.y + 1.05 + Math.sin(t * 2.6 + i) * 0.13, k.z), this.q.setFromEuler(this.e.set(0, t * 1.7 + i, Math.sin(t * 2 + i) * 0.08)), new THREE.Vector3(s, s, s)));
    });
    this.kotak.count = tampak;
    this.kotak.instanceMatrix.needsUpdate = true;

    for (const [jenis, kolam] of this.kolam) {
      const isi = b.benda.filter((x) => x.jenis === jenis);
      while (kolam.length < isi.length) { const o = new THREE.Mesh(this.geo.get(jenis)!, this.bahan); o.castShadow = jenis !== "boba"; kolam.push(o); this.akar.add(o); }
      kolam.forEach((o, i) => {
        const x = isi[i];
        o.visible = !!x;
        if (!x) return;
        const u = r.jalur.semua[x.r]!;
        const arah = Math.atan2(u.tz[u.indeks(x.s)]!, u.tx[u.indeks(x.s)]!);
        const baru = Math.min(1, (r.waktu - x.lahir) / 0.18);
        o.scale.setScalar(0.3 + baru * 0.7);
        if (jenis === "klepon") { o.position.set(x.x, x.y + 0.85, x.z); o.rotation.set(0, -arah, -t * 16 * Math.sign(x.vs), "YXZ"); if (Math.random() < dt * 22) this.efek.semprot(x.x, x.y + 0.3, x.z, C.susu, 1, { besar: 0.1, sebar: 1, jatuh: 6 }); }
        else if (jenis === "cilok") { o.position.set(x.x, x.y + 1 + Math.sin(t * 9) * 0.12, x.z); o.rotation.set(0, -arah, 0); if (Math.random() < dt * 20) this.efek.semprot(x.x, x.y + 0.9, x.z, C.tomat, 1, { besar: 0.13, sebar: 0.8 }); }
        else if (jenis === "kerupuk") { o.position.set(x.x, x.y, x.z); o.rotation.set(0, -arah, Math.sin(t * 2 + x.id) * 0.03); }
        else { o.position.set(x.x, x.y, x.z); o.rotation.y = x.id; }
      });
    }

    for (const p of r.peserta) {
      const k = kart.get(p.id)!;
      let o = this.tudung.get(p.id);
      if (p.tudung > 0 && !o) {
        const g = new Rakit().kubah(2, Math.PI / 2, C.kunyit, { skala: [1.05, 0.95, 0.95] });
        for (let n = 0; n < 6; n++) g.cincin(2.02, 0.05, "#C98A1E", { putar: [0, (n / 6) * Math.PI, 0], skala: [1.02, 0.95, 1] }, Math.PI);
        o = new THREE.Mesh(g.cincin(2.05, 0.13, C.tomat, { putar: [Math.PI / 2, 0, 0], skala: [1.05, 0.95, 1] }).bola(0.2, C.tomat, { di: [0, 1.95, 0] }, 1).geometri(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false }));
        o.renderOrder = 3;
        this.tudung.set(p.id, o);
        this.akar.add(o);
      }
      if (o) { o.visible = p.tudung > 0 && (p.tudung > 1.2 || Math.sin(t * 24) > -0.2); o.position.copy(k.akar.position); o.rotation.y = t * 0.8; }
      // Api dari mulut saat Sambal.
      if (p.sambal > 0 && Math.random() < dt * 60) { const a = p.kart.arah; this.efek.semprot(k.akar.position.x + Math.cos(a) * 0.5, k.akar.position.y + 1.65, k.akar.position.z + Math.sin(a) * 0.5, Math.random() < 0.5 ? "#FF7A3D" : C.kunyit, 1, { besar: 0.22, sebar: 0.9, lama: 0.32, vx: Math.cos(a) * 14 + p.kart.vx, vz: Math.sin(a) * 14 + p.kart.vz }); }
      if (p.kart.licin > 0 && b.awan?.target !== p.id && Math.random() < dt * 24) this.efek.semprot(k.akar.position.x, k.akar.position.y + 0.3, k.akar.position.z, "#3A2A26", 1, { besar: 0.13, sebar: 1.6, naik: 2, jatuh: 8 });
    }

    const sasaran = b.awan ? kart.get(b.awan.target) : undefined;
    this.awan.visible = this.hujan.visible = !!sasaran;
    if (sasaran) {
      const p = sasaran.akar.position;
      this.awan.position.lerp(new THREE.Vector3(p.x, p.y + 4, p.z), 1 - Math.exp(-dt * 14));
      if (this.awan.position.distanceTo(p) > 14) this.awan.position.set(p.x, p.y + 4, p.z);
      for (let i = 0; i < 18; i++) { const f = (t * 2.6 + i * 0.37) % 1; this.hujan.setMatrixAt(i, this.m.makeTranslation(this.awan.position.x + Math.cos(i * 2.4) * (0.3 + (i % 5) * 0.28), this.awan.position.y - 0.5 - f * 3.2, this.awan.position.z + Math.sin(i * 2.4) * (0.3 + (i % 4) * 0.3))); }
      this.hujan.instanceMatrix.needsUpdate = true;
    }

    while (this.tali.length < b.tali.length) {
      const o = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.susu }));
      const l = new THREE.Mesh(new Rakit().tambah(new THREE.OctahedronGeometry(1.1, 0), C.kunyit, { skala: [0.75, 1, 0.08] }).tambah(new THREE.OctahedronGeometry(0.62, 0), C.tomat, { di: [0, 0.2, 0.06], skala: [0.75, 1, 0.1] }).geometri(), this.bahan);
      this.tali.push(o);
      this.layangan.push(l);
      this.akar.add(o, l);
    }
    this.tali.forEach((o, i) => {
      const x = b.tali[i];
      o.visible = this.layangan[i]!.visible = !!x;
      if (!x) return;
      const [a, c] = [kart.get(x.dari)!.akar.position, kart.get(x.ke)!.akar.position];
      const [p, q] = [new THREE.Vector3(a.x, a.y + 1.2, a.z), new THREE.Vector3(c.x, c.y + 1.2, c.z)];
      o.position.copy(p).add(q).multiplyScalar(0.5);
      o.scale.z = p.distanceTo(q);
      o.lookAt(q);
      this.layangan[i]!.position.copy(o.position).y += 2.2 + Math.sin(t * 5) * 0.3;
      this.layangan[i]!.rotation.set(0, Math.atan2(q.x - p.x, q.z - p.z), Math.sin(t * 4) * 0.25);
    });

    r.data.unsur.kelapa.forEach((_k, n) => {
      const { buah, bayang } = this.kelapa[n]!;
      const f = b.kelapa(n);
      buah.visible = bayang.visible = f !== null;
      if (f === null) return;
      buah.position.y = bayang.position.y + 0.4 + (1 - f * f) * 9;
      buah.rotation.x = f * 5;
      bayang.scale.setScalar(0.5 + f * 1.1);
      if (f > 0.96) this.efek.semprot(buah.position.x, buah.position.y, buah.position.z, "#F3D49A", 2, { sebar: 3, besar: 0.2 });
    });
    r.data.unsur.geiser.forEach((_g, n) => {
      const o = this.geiser[n]!;
      const s = b.geiser(n);
      const mau = s === "sembur" ? 1 : 0;
      o.scale.y += (mau - o.scale.y) * (1 - Math.exp(-dt * (mau ? 16 : 7)));
      o.visible = o.scale.y > 0.03;
      if (s === "gelembung" && Math.random() < dt * 26) this.efek.semprot(o.position.x, o.position.y + 0.1, o.position.z, "#CFF5EE", 1, { sebar: 1.4, besar: 0.24, naik: 2.4 });
      if (s === "sembur" && Math.random() < dt * 40) this.efek.semprot(o.position.x, o.position.y + 4.5, o.position.z, C.susu, 1, { sebar: 3, besar: 0.26, naik: 1, jatuh: 9, lama: 0.8 });
    });
    if (this.ayam) this.gambarAyam(t);
  }

  /** Air tipis berbuih yang naik ke jalan. Bentuknya persis sama dengan batas yang memperlambat kart. */
  private gambarOmbak(t: number) {
    const u = this.r.data.unsur.ombak!;
    const j = this.r.jalur;
    const p = this.ombak!.geometry.attributes.position as THREE.BufferAttribute;
    let ada = false;
    const n = p.count / 4;
    for (let i = 0; i < n; i++) {
      const s = u.dari + ((u.sampai - u.dari) * i) / (n - 1);
      const batas = this.r.barang!.ombak(s) ?? -11;
      if (batas > -8.9) ada = true;
      const tepi = batas + Math.sin(s * 0.9 + t * 2) * 0.25;
      [-14, tepi - 1.1, tepi - 0.35, tepi].forEach((d, k) => { const q = j.titik(s, Math.max(-14, d)); p.setXYZ(i * 4 + k, q.x, q.y + (k === 0 ? 0.1 : 0.14), q.z); });
    }
    p.needsUpdate = true;
    this.ombak!.visible = ada;
  }
  private gambarAyam(t: number) {
    const { r } = this;
    const b = r.barang!;
    r.data.unsur.ayam.forEach((u, n) => {
      const a = b.ayam(n);
      const kabur = b.kabur.get(n);
      const panik = kabur && a && kabur.ke === a.ke ? r.waktu - kabur.saat : -1;
      for (let k = 0; k < 7; k++) {
        const i = n * 7 + k;
        if (!a) { this.ayam!.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; }
        const lari = panik >= 0 ? Math.min(1.6, panik) : 0;
        const d = a.f * 7.5 + (k - 3) * 0.62 + lari * (k - 3) * 2.6;
        const s = u.di + Math.sin(k * 2.3) * 1.1 + lari * Math.cos(k * 1.9) * 5;
        const p = r.jalur.titik(s, d);
        const lompat = panik >= 0 && panik < 1.4 ? Math.abs(Math.sin(panik * 9 + k)) * 1.7 : Math.abs(Math.sin(t * 11 + k)) * 0.14;
        const ke = a.ke % 2 ? -1 : 1;
        this.ayam!.setMatrixAt(i, this.m.compose(new THREE.Vector3(p.x, p.y + lompat, p.z), this.q.setFromEuler(this.e.set(0, -p.arah - (Math.PI / 2) * ke + (panik >= 0 ? Math.sin(t * 20 + k) : 0), Math.sin(t * 22 + k) * 0.12)), new THREE.Vector3(1, 1, 1)));
      }
    });
    this.ayam!.instanceMatrix.needsUpdate = true;
  }
}
