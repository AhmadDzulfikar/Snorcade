import * as THREE from "three";
import type { Jalur, Ruas } from "../../../shared/balap/jalur";
import { C } from "../../art/svg";
import { Rakit } from "./rakit";

/** Bidang datar yang mengikuti permukaan jalan. */
class Tempel {
  private pos: number[] = [];
  private rona: number[] = [];
  private w = new THREE.Color();
  constructor(private u: Ruas) {}
  private titik(s: number, d: number, y: number) { const p = this.u.titik(s, d); return [p.x, p.y + y, p.z] as const; }
  /** Segi empat dari empat titik (jarak, geser), searah jarum jam dilihat dari atas. */
  segi(a: readonly [number, number], b: readonly [number, number], c: readonly [number, number], d: readonly [number, number], y: number, warna: string) {
    const [p, q, r, s] = [a, b, c, d].map(([x, g]) => this.titik(x, g, y)) as unknown as [readonly number[], readonly number[], readonly number[], readonly number[]];
    this.pos.push(...p, ...r, ...q, ...p, ...s, ...r);
    this.w.set(warna);
    for (let i = 0; i < 6; i++) this.rona.push(this.w.r, this.w.g, this.w.b);
    return this;
  }
  mesh(bahan: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.rona, 3));
    // Normal lurus ke atas, jadi warnanya rata seperti stiker.
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    return new THREE.Mesh(g, bahan);
  }
}

/** Daun boost: daun pisang rebah dengan panah kuning yang mengalir. */
function daun(t: Tempel, s: number, d: number, panjang: number, setengah: number) {
  const n = 7;
  const lebar = (f: number) => setengah * Math.min(1, Math.sin(Math.PI * Math.min(0.94, 0.12 + f * 0.86)) * 1.25);
  for (let k = 0; k < n; k++) {
    const [f0, f1] = [k / n, (k + 1) / n];
    const [s0, s1] = [s + f0 * panjang, s + f1 * panjang];
    const [w0, w1] = [lebar(f0), lebar(f1)];
    t.segi([s0, d - w0], [s1, d - w1], [s1, d], [s0, d], 0.09, k % 2 ? "#4DB86F" : "#43AB65").segi([s0, d], [s1, d], [s1, d + w1], [s0, d + w0], 0.09, k % 2 ? "#5CC67C" : "#51B971");
  }
  for (let k = 0; k < 3; k++) {
    const a = s + panjang * (0.16 + k * 0.26);
    const w = setengah * 0.62;
    const e = panjang * 0.13;
    t.segi([a, d - w], [a + e, d - w], [a + e * 2.1, d], [a + e * 1.1, d], 0.12, "#FFE27A").segi([a + e * 1.1, d], [a + e * 2.1, d], [a + e, d + w], [a, d + w], 0.12, "#FFD24F");
  }
}

/** Semua petunjuk di jalan: daun boost, bibir loncatan, jamur pantul, garis start, dan tanda jalan pintas. */
export function bikinRambu(j: Jalur, bahan: THREE.Material) {
  const akar = new THREE.Group();
  const mesh = (o: THREE.Mesh) => { o.receiveShadow = true; akar.add(o); };
  for (const u of j.semua) {
    for (const b of u.boost) {
      const t = new Tempel(u);
      if ((b.lebar ?? 0) > 4) for (const d of [-1, 0, 1]) daun(t, b.di, d * b.lebar! * 0.62, b.panjang, b.lebar! * 0.31);
      else daun(t, b.di, b.geser, b.panjang, b.lebar ?? 1.9);
      mesh(t.mesh(bahan));
    }
    for (const l of u.lompat) {
      const w = u.setengah[u.indeks(l.di)]!;
      if (l.jamur) {
        // Deretan jamur menutup jalan, jadi pasti terinjak.
        const r = new Rakit();
        for (const [d, b] of [[-w * 0.72, 1.25], [0, 1.55], [w * 0.72, 1.25]] as const) {
          const p = u.titik(l.di + 1.2, d);
          r.tabung(0.55 * b, 0.75 * b, 1.4, C.krem, { di: [p.x, p.y - 0.75, p.z] }, 12).kubah(1.35 * b, Math.PI / 2, "#F2708A", { di: [p.x, p.y - 0.25, p.z], skala: [1, 0.42, 1] });
          for (let k = 0; k < 5; k++) r.bola(0.2 * b, C.susu, { di: [p.x + Math.cos(k * 1.257) * 0.72 * b, p.y + 0.14 * b, p.z + Math.sin(k * 1.257) * 0.72 * b], skala: [1, 0.4, 1] }, 1);
        }
        mesh(new THREE.Mesh(r.geometri(), bahan));
        continue;
      }
      const t = new Tempel(u);
      for (let k = 0; k < 10; k++) {
        const [a, b] = [-w + (k * w) / 5, -w + ((k + 1) * w) / 5];
        t.segi([l.di - 1.5, a], [l.di - 0.1, a], [l.di - 0.1, b], [l.di - 1.5, b], 0.1, k % 2 ? C.tomat : C.susu);
      }
      for (let k = 0; k < 3; k++) { const s = l.di - 11 + k * 3; t.segi([s, -2.6], [s + 1, -2.6], [s + 2.6, 0], [s + 1.6, 0], 0.09, C.susu).segi([s + 1.6, 0], [s + 2.6, 0], [s + 1, 2.6], [s, 2.6], 0.09, C.susu); }
      mesh(t.mesh(bahan));
      // Umbul-umbul di kiri kanan, supaya loncatan kelihatan dari jauh.
      const r = new Rakit();
      for (const s of [-1, 1]) for (const [m, warna] of [[l.di - 1, C.tomat], [l.di - 9, C.kunyit]] as const) {
        const p = u.titik(m, s * (u.tembok[u.indeks(m)]! + 0.5));
        r.tabung(0.07, 0.09, 5.2, C.krem, { di: [p.x, p.y + 2.6, p.z] }, 6).bola(0.16, C.kunyit, { di: [p.x, p.y + 5.25, p.z] }, 1);
        for (let k = 0; k < 4; k++) r.kotak(0.06, 0.72, 0.95 - k * 0.12, k % 2 ? C.susu : warna, { di: [p.x, p.y + 4.6 - k * 0.74, p.z], putar: [0, -p.arah + Math.PI / 2 + s * 0.35, 0] }, 0.02);
      }
      const o = new THREE.Mesh(r.geometri(), bahan);
      o.castShadow = true;
      akar.add(o);
    }
  }

  // Garis start kotak-kotak.
  const t = new Tempel(j);
  const w = j.setengah[1]!;
  for (let k = 0; k < 16; k++) for (let b = 0; b < 2; b++) { const [a, c] = [-w + (k * w) / 8, -w + ((k + 1) * w) / 8]; t.segi([b * 1.1, a], [(b + 1) * 1.1, a], [(b + 1) * 1.1, c], [b * 1.1, c], 0.09, (k + b) % 2 ? C.tinta : C.susu); }
  mesh(t.mesh(bahan));

  for (const c of j.cabang) {
    if (c.id === "pasir") {
      // Jejak kaki kecil mengajak masuk ke jalan pasir.
      const jejak = new Tempel(c.ruas);
      for (let k = 0; k < 15; k++) { const s = 13 + k * 1.7; const d = (k % 2 ? 0.42 : -0.42) + Math.sin(k * 0.5) * 0.5; jejak.segi([s, d - 0.17], [s + 0.62, d - 0.2], [s + 0.62, d + 0.2], [s, d + 0.17], 0.07, "#A9763F"); for (const e of [-0.15, 0, 0.15]) jejak.segi([s + 0.7, d + e - 0.05], [s + 0.85, d + e - 0.05], [s + 0.85, d + e + 0.05], [s + 0.7, d + e + 0.05], 0.07, "#A9763F"); }
      mesh(jejak.mesh(bahan));
    }
    if (c.id === "gang") {
      const r = new Rakit();
      for (const s of [16, 30, 62]) for (const e of [-1, 1]) {
        const p = c.ruas.titik(s, e * (c.ruas.tembok[c.ruas.indeks(s)]! + 0.5));
        r.tabung(0.07, 0.09, 3, "#8A5A33", { di: [p.x, p.y + 1.5, p.z] }, 6).bola(0.42, s === 30 ? C.kunyit : C.tomat, { di: [p.x, p.y + 2.8, p.z], skala: [1, 0.85, 1] }, 2).tabung(0.2, 0.2, 0.14, C.kunyit, { di: [p.x, p.y + 3.18, p.z] }, 8);
      }
      akar.add(new THREE.Mesh(r.geometri(), bahan));
    }
  }
  return akar;
}
