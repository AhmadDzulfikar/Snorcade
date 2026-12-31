import * as THREE from "three";
import type { Jalur, Ruas } from "../../../shared/balap/jalur";
import type { Medan } from "../../../shared/balap/lintasan";
import { acakDari } from "../../../shared/balap/supir";
import { C } from "../../art/svg";
import { langit, Tanam } from "./alam";
import type { BabakPulau, Dunia } from "./dunia";
import { Gabung } from "./gabung";
import { bikinGerbang } from "./gerbang";
import { riasPantai } from "./pantai";
import { riasDermaga, riasGoa, riasHutan, riasKampung, riasSirip, riasTebing } from "./rias";
import { Rakit } from "./rakit";
import { bikinRambu } from "./rambu";
import { teksturJalan } from "./tekstur";

export const SURYA = new THREE.Vector3(-0.55, 0.52, -0.62).normalize();
export const KABUT = "#FBE0C6";
const halus = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const campur = (a: number, b: number, t: number) => a + (b - a) * t;

/** Bentuk tanah pulau. Dihitung sekali di grid, dipakai untuk tanah, laut, dan menanam benda. */
export class Tanah {
  readonly x0 = -350;
  readonly z0 = -130;
  readonly kol: number;
  readonly bar: number;
  readonly h: Float32Array;
  /** Jarak ke jalan darat terdekat, dan apakah di dalam lingkaran lintasan. */
  readonly jalan: Float32Array;
  constructor(readonly j: Jalur, readonly sel = 5) {
    this.kol = Math.ceil(610 / sel) + 1;
    this.bar = Math.ceil(430 / sel) + 1;
    const n = this.kol * this.bar;
    this.h = new Float32Array(n);
    this.jalan = new Float32Array(n).fill(1e3);
    const tinggi = new Float32Array(n);
    const lebar = new Float32Array(n);
    const laut = new Float32Array(n).fill(1e3);
    const gosong = new Float32Array(n).fill(-1e3);
    /** Jarak ke celah loncatan di darat: tanahnya dikeruk jadi jurang berair. */
    const jurang = new Float32Array(n).fill(1e3);
    const cap = (px: number, pz: number, jari: number, fn: (k: number, d: number) => void) => {
      const [i0, i1] = [Math.floor((px - jari - this.x0) / sel), Math.ceil((px + jari - this.x0) / sel)];
      const [k0, k1] = [Math.floor((pz - jari - this.z0) / sel), Math.ceil((pz + jari - this.z0) / sel)];
      for (let k = Math.max(0, k0); k <= Math.min(this.bar - 1, k1); k++) for (let i = Math.max(0, i0); i <= Math.min(this.kol - 1, i1); i++)
        fn(k * this.kol + i, Math.hypot(this.x0 + i * sel - px, this.z0 + k * sel - pz));
    };
    for (const u of j.semua) for (let i = 0; i < u.n; i += 2) {
      const [px, pz] = [u.x[i]!, u.z[i]!];
      const b = u.bagian[i]!.id;
      if (b === "dermaga") cap(px, pz, 70, (k, d) => { laut[k] = Math.min(laut[k]!, d); });
      else if (u.lubang[i]) cap(px, pz, 45, (k, d) => { jurang[k] = Math.min(jurang[k]!, Math.abs((this.x0 + (k % this.kol) * sel - px) * u.tx[i]! + (this.z0 + Math.floor(k / this.kol) * sel - pz) * u.tz[i]!) < 4 ? Math.max(0, d - 34) : 1e3); });
      else if (b === "pasirBasah") cap(px, pz, 30, (k, d) => { gosong[k] = Math.max(gosong[k]!, u.y[i]! - 0.22 - Math.max(0, d - 4.4) * 0.3); });
      else cap(px, pz, 120, (k, d) => { const e = d - u.tembok[i]!; if (e < this.jalan[k]!) { this.jalan[k] = e; tinggi[k] = u.y[i]!; lebar[k] = u.tembok[i]!; } });
    }
    for (let k = 0; k < this.bar; k++) for (let i = 0; i < this.kol; i++) {
      const q = k * this.kol + i;
      const [x, z] = [this.x0 + i * sel, this.z0 + k * sel];
      const e = this.jalan[q]!;
      const y = tinggi[q]! - 0.35;
      let h: number;
      if (this.dalam(x, z)) {
        // Punggung kura-kura: bukit bulat di tengah pulau.
        const r = Math.hypot((x + 50) / 150, (z - 78) / 62);
        const bukit = 4 + 27 * (1 - halus(0, 1.05, r)) + Math.sin(x * 0.07) * Math.cos(z * 0.09) * 1.2;
        h = campur(y, bukit, halus(3, 34, e));
        h = campur(-3, h, halus(16, 48, laut[q]!));
      } else {
        h = y - Math.max(0, e - 4) * campur(0.12, 0.4, halus(4, 24, e)) * (y > 6 ? 1.4 : 1);
        h = campur(-3, h, halus(3, 16, laut[q]!));
      }
      h = campur(-3.6, h, halus(0, 9, jurang[q]!));
      this.h[q] = Math.max(-4, Math.max(h, gosong[q]!));
    }
  }
  private dalam(x: number, z: number) {
    let isi = false;
    const j = this.j;
    for (let a = 0, b = j.n - 5; a < j.n; b = a, a += 5) if (j.z[a]! > z !== j.z[b]! > z && x < ((j.x[b]! - j.x[a]!) * (z - j.z[a]!)) / (j.z[b]! - j.z[a]!) + j.x[a]!) isi = !isi;
    return isi;
  }
  private ambil(a: Float32Array, x: number, z: number) {
    const fx = Math.min(this.kol - 1.001, Math.max(0, (x - this.x0) / this.sel));
    const fz = Math.min(this.bar - 1.001, Math.max(0, (z - this.z0) / this.sel));
    const [i, k] = [Math.floor(fx), Math.floor(fz)];
    const q = k * this.kol + i;
    return campur(campur(a[q]!, a[q + 1]!, fx - i), campur(a[q + this.kol]!, a[q + this.kol + 1]!, fx - i), fz - k);
  }
  tinggi(x: number, z: number) { return this.ambil(this.h, x, z); }
  jarakJalan(x: number, z: number) { return this.ambil(this.jalan, x, z); }
}

/** Bahan bersama untuk merias satu bagian pulau. Hampir semua benda masuk ke salah satu kelompok, jadi menambah benda tidak menambah draw call. */
export interface Alat {
  j: Jalur;
  t: Tanah;
  tanam: Tanam;
  /** Benda yang berbayangan. */ tegak: Gabung;
  /** Benda datar atau jauh, tanpa bayangan. */ datar: Gabung;
  /** Yang menyala sendiri: kristal, lampion, jendela. */ terang: Gabung;
  /** Yang bergerak sendiri. */ gerak: THREE.Group;
  bahan: THREE.Material;
  hemat: boolean;
  /** Air laut yang sedang naik, dalam meter. */ air: { naik: number };
}

const PASIR = new THREE.Color("#FBE6BE");
const PASIR_BASAH = new THREE.Color("#E0BC8A");
const HIJAU = [new THREE.Color("#7CC27F"), new THREE.Color("#5FAF6E"), new THREE.Color("#8FCB79")];
const CADAS = new THREE.Color("#A8957F");

/** Tanah dibagi beberapa petak supaya yang tidak terlihat tidak digambar. */
function bikinTanah(t: Tanah, datar: Gabung) {
  const P = 18;
  const warna = new THREE.Color();
  const normal = (i: number, k: number) => {
    const h = (a: number, b: number) => t.h[Math.min(t.bar - 1, Math.max(0, b)) * t.kol + Math.min(t.kol - 1, Math.max(0, a))]!;
    return new THREE.Vector3(h(i - 1, k) - h(i + 1, k), 2 * t.sel, h(i, k - 1) - h(i, k + 1)).normalize();
  };
  for (let pk = 0; pk < t.bar - 1; pk += P) for (let pi = 0; pi < t.kol - 1; pi += P) {
    const [ni, nk] = [Math.min(P, t.kol - 1 - pi), Math.min(P, t.bar - 1 - pk)];
    const pos: number[] = [];
    const nor: number[] = [];
    const rona: number[] = [];
    let tampak = false;
    for (let k = 0; k <= nk; k++) for (let i = 0; i <= ni; i++) {
      const q = (pk + k) * t.kol + pi + i;
      const [x, z] = [t.x0 + (pi + i) * t.sel, t.z0 + (pk + k) * t.sel];
      const h = t.h[q]!;
      if (h > -2) tampak = true;
      const n = normal(pi + i, pk + k);
      const riak = Math.sin(x * 0.13 + z * 0.07) * 0.5 + Math.sin(z * 0.19 - x * 0.05) * 0.5;
      const pantai = halus(3.4, 1.9, h + riak * 0.5) + halus(-30, 20, x) * halus(22, 4, z) * halus(18, 6, t.jalan[q]!) * 0.9;
      warna.copy(HIJAU[0]!).lerp(HIJAU[riak > 0 ? 1 : 2]!, Math.abs(riak) * 0.8);
      warna.lerp(PASIR, Math.min(1, pantai));
      warna.lerp(PASIR_BASAH, halus(0.75, 0.1, h) * 0.75);
      warna.lerp(CADAS, halus(0.86, 0.7, n.y));
      const f = 0.9 + riak * 0.05;
      pos.push(x, h, z);
      nor.push(n.x, n.y, n.z);
      rona.push(warna.r * f, warna.g * f, warna.b * f);
    }
    if (!tampak) continue;
    const ind: number[] = [];
    for (let k = 0; k < nk; k++) for (let i = 0; i < ni; i++) { const a = k * (ni + 1) + i; ind.push(a, a + ni + 1, a + 1, a + 1, a + ni + 1, a + ni + 2); }
    const g = new THREE.BufferGeometry();
    const urai = (a: number[]) => new THREE.Float32BufferAttribute(ind.flatMap((i) => [a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!]), 3);
    g.setAttribute("position", urai(pos));
    g.setAttribute("normal", urai(nor));
    g.setAttribute("color", urai(rona));
    datar.satu(g);
  }
}

/** Naiknya air laut di lap 2, cukup untuk merendam jalan pasir. */
const TINGGI_PASANG = 1.05;
/** Laut: warna mengikuti kedalaman, ombak bergerak, dan buih di tepi pantai. */
function bikinLaut(t: Tanah, hemat: boolean) {
  const S = 1100;
  const n = hemat ? 28 : 64;
  const g = new THREE.PlaneGeometry(S, S, n, n);
  g.rotateX(-Math.PI / 2);
  g.translate(-60, 0, 80);
  const p = g.attributes.position!;
  const dalam = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    const diGrid = x > t.x0 && x < t.x0 + (t.kol - 1) * t.sel && z > t.z0 && z < t.z0 + (t.bar - 1) * t.sel;
    dalam[i] = diGrid ? -t.tinggi(x, z) : 4;
  }
  g.setAttribute("dalam", new THREE.BufferAttribute(dalam, 1));
  // Kedalaman yang tajam di tepi pantai dibaca dari tekstur kecil, bukan dari titik mesh.
  const px = new Uint8Array(t.kol * t.bar);
  for (let i = 0; i < px.length; i++) px[i] = Math.min(255, Math.max(0, Math.round(((-t.h[i]! + 3) / 7) * 255)));
  const peta = new THREE.DataTexture(px, t.kol, t.bar, THREE.RedFormat);
  peta.minFilter = peta.magFilter = THREE.LinearFilter;
  peta.needsUpdate = true;
  const m = new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { waktu: { value: 0 }, naik: { value: 0 }, dangkal: { value: new THREE.Color("#7DE8D6") }, tengah: { value: new THREE.Color("#22B8B4") }, jauh: { value: new THREE.Color("#1290A8") }, surya: { value: SURYA.clone() }, kotak: { value: new THREE.Vector4(t.x0, t.z0, (t.kol - 1) * t.sel, (t.bar - 1) * t.sel) } }]),
    vertexShader: `uniform float waktu; varying vec3 dunia;
      #include <fog_pars_vertex>
      void main(){ vec3 p = position; p.y += sin(p.x*0.09 + waktu*1.1)*0.10 + sin(p.z*0.13 - waktu*0.9)*0.09;
        vec4 w = modelMatrix * vec4(p,1.0); dunia = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float waktu, naik; uniform vec3 dangkal, tengah, jauh, surya; uniform vec4 kotak; uniform sampler2D peta; varying vec3 dunia;
      #include <fog_pars_fragment>
      float acak(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float bising(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(acak(i),acak(i+vec2(1,0)),f.x), mix(acak(i+vec2(0,1)),acak(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 uv = (dunia.xz - kotak.xy) / kotak.zw;
        float d = 4.0;
        // Tepi dibuat bergelombang supaya bentuk grid tanahnya tidak kelihatan.
        vec2 goyang = (vec2(bising(dunia.xz*0.22), bising(dunia.zx*0.22 + 7.0)) - 0.5) * 5.0 / kotak.zw;
        vec2 u2 = uv + goyang; vec2 px = 3.0 / kotak.zw;
        if (uv.x>0.0 && uv.x<1.0 && uv.y>0.0 && uv.y<1.0) d = (texture2D(peta, u2).r*2.0 + texture2D(peta, u2+vec2(px.x,0.0)).r + texture2D(peta, u2-vec2(px.x,0.0)).r + texture2D(peta, u2+vec2(0.0,px.y)).r + texture2D(peta, u2-vec2(0.0,px.y)).r) / 6.0 * 7.0 - 3.0;
        d += naik;
        float riak = bising(dunia.xz*0.35 + vec2(waktu*0.35, -waktu*0.22)) + bising(dunia.xz*0.8 - vec2(waktu*0.3, waktu*0.4))*0.5;
        vec3 c = mix(dangkal, tengah, smoothstep(0.2, 1.9, d)); c = mix(c, jauh, smoothstep(2.2, 4.0, d));
        // Pantulan garis cahaya bergaya mainan.
        float garis = smoothstep(0.60, 0.64, bising(vec2(dunia.x*0.16 + waktu*0.15, dunia.z*0.5 - waktu*0.25))) * smoothstep(0.8, 2.2, d);
        c += vec3(0.16,0.17,0.13)*garis;
        vec3 lihat = normalize(cameraPosition - dunia); vec3 nn = normalize(vec3((riak-0.75)*0.5, 1.0, (bising(dunia.zx*0.5+waktu*0.3)-0.5)*0.5));
        float kilau = pow(max(0.0, dot(reflect(-surya, nn), lihat)), 90.0); c += vec3(1.0,0.92,0.75)*kilau*0.55;
        c = mix(c, vec3(0.62,0.90,0.92), pow(1.0-max(0.0,lihat.y), 6.0)*0.30);
        // Buih: dua garis yang maju mundur di tepi pantai.
        float ayun = sin(waktu*0.8 + bising(dunia.xz*0.05)*6.0)*0.16;
        float tepi = d + riak*0.22 - 0.17;
        float buih = smoothstep(0.20+ayun*0.6, 0.07+ayun*0.6, tepi) * smoothstep(-0.32, -0.1, tepi) * smoothstep(0.42, 0.6, riak + 0.25);
        buih = max(buih, smoothstep(0.07,0.0,abs(tepi - 0.62 - ayun*1.6)) * smoothstep(0.5,0.75,riak) * 0.75);
        c = mix(c, vec3(1.0,0.995,0.96), buih);
        float a = mix(smoothstep(-0.14, 0.7, d)*0.93, 1.0, buih);
        gl_FragColor = vec4(c, max(a, buih*0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  m.uniforms.peta = { value: peta };
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 2;
  return { mesh: o, waktu: m.uniforms.waktu as { value: number }, naik: m.uniforms.naik as { value: number }, peta };
}

interface GayaJalan { tepi: string; tepi2: string; bahu: string }
const GAYA: Record<string, GayaJalan> = {
  pantai: { tepi: C.susu, tepi2: "#EE6B55", bahu: "#FBE6BE" }, dermaga: { tepi: "#8A5A33", tepi2: "#8A5A33", bahu: "#B97C45" }, hutan: { tepi: "#6FA35B", tepi2: "#86B96C", bahu: "#8E7347" },
  goa: { tepi: "#7A86B8", tepi2: "#9AA6D4", bahu: "#6E7A83" }, tebing: { tepi: C.krem, tepi2: C.tomat, bahu: "#A8957F" }, kampung: { tepi: C.kunyit, tepi2: C.tomat, bahu: "#9C7A4E" },
  sirip: { tepi: C.susu, tepi2: "#F6B73C", bahu: "#FBE6BE" }, pasirBasah: { tepi: "#D9AE76", tepi2: "#D9AE76", bahu: "#D9AE76" }, akar: { tepi: "#8A5A33", tepi2: "#A9744A", bahu: "#8E7347" }, gang: { tepi: "#9C7A4E", tepi2: "#9C7A4E", bahu: "#7D5A3A" }, becek: { tepi: "#7D5A3A", tepi2: "#7D5A3A", bahu: "#6B4A2E" },
};

/** Badan jalan. Tiap potong punya tekstur sesuai medannya, dengan bahu dan garis tepi berwarna. */
function bikinJalan(j: Jalur, datar: Gabung) {
  const akar = new THREE.Group();
  /** Satu kelompok per medan, karena teksturnya berbeda. */
  const kelompok = new Map<Medan, Gabung>();
  const jalan = (m: Medan) => kelompok.get(m) ?? kelompok.set(m, new Gabung(new THREE.MeshLambertMaterial({ map: teksturJalan(m) }))).get(m)!;
  for (const u of [...j.semua].reverse()) {
    const angkat = u.nomor === 0 ? 0.05 : 0.025;
    const akhir = u.tutup ? u.n : u.n - 1;
    for (let dari = 0; dari < akhir; ) {
      const b = u.bagian[dari]!;
      let sampai = dari;
      while (sampai < akhir && sampai - dari < 48 && u.bagian[sampai] === b && u.lubang[sampai] === u.lubang[dari]) sampai++;
      if (!u.lubang[dari]) {
        const pos: number[] = [];
        const uv: number[] = [];
        const tp: number[] = [];
        const tr: number[] = [];
        const w = new THREE.Color();
        const gaya = GAYA[b.id] ?? GAYA.hutan!;
        const titik = (i: number, d: number, y: number) => { const q = u.ke(i); return [u.x[q]! - u.tz[q]! * d, u.y[q]! + y, u.z[q]! + u.tx[q]! * d] as const; };
        const segi = (ke: number[], a: readonly number[], c: readonly number[], d: readonly number[], e: readonly number[]) => ke.push(...a, ...c, ...d, ...c, ...e, ...d);
        const lajur = (i: number, d0: number, d1: number, e0: number, e1: number, y: number, warna: string, gelap = 1) => {
          segi(tp, titik(i, d0, y), titik(i, d1, y), titik(i + 1, e0, y), titik(i + 1, e1, y));
          w.set(warna).multiplyScalar(gelap);
          for (let k = 0; k < 6; k++) tr.push(w.r, w.g, w.b);
        };
        for (let i = dari; i < sampai; i++) {
          // Di bibir celah, potongan berikutnya tidak punya tanah: berhenti tepat di sana.
          const n = u.ke(i + 1);
          const [a, c] = [u.setengah[i]!, u.setengah[n]!];
          const nyambung = u.lubang[n] ? i : i + 1;
          if (nyambung === i) continue;
          segi(pos, titik(i, -a, angkat), titik(i, a, angkat), titik(i + 1, -c, angkat), titik(i + 1, c, angkat));
          const [v0, v1] = [(i * u.jarak) / 11, ((i + 1) * u.jarak) / 11];
          uv.push(0, v0, 1, v0, 0, v1, 1, v0, 1, v1, 0, v1);
          const belang = Math.floor(i / 3) % 2 ? gaya.tepi : gaya.tepi2;
          const [ta, tc] = [u.tembok[i]! + 0.6, u.tembok[n]! + 0.6];
          lajur(i, -ta, -a, -tc, -c, angkat - 0.02, gaya.bahu, 0.98);
          lajur(i, a, ta, c, tc, angkat - 0.02, gaya.bahu, 0.98);
          if (u.nomor === 0 && !dekatCabang(j, i)) { lajur(i, -a, -a + 0.45, -c, -c + 0.45, angkat + 0.02, belang); lajur(i, a - 0.45, a, c - 0.45, c, angkat + 0.02, belang); }
          // Sisi tebal dermaga dan jalan yang menggantung.
          if (b.id === "dermaga" || b.id === "akar" || b.id === "tebing") for (const s of [-1, 1]) {
            const [p, q, r, t] = [titik(i, s * ta, angkat - 0.02), titik(i, s * ta, -0.55), titik(i + 1, s * tc, angkat - 0.02), titik(i + 1, s * tc, -0.55)];
            if (s > 0) segi(tp, p, q, r, t); else segi(tp, q, p, t, r);
            w.set(b.id === "tebing" ? "#9C8A76" : "#7A4E2B");
            for (let k = 0; k < 6; k++) tr.push(w.r, w.g, w.b);
          }
        }
        // Muka jurang di bibir celah.
        for (const i of [dari, sampai]) {
          const lain = u.ke(i === dari ? dari - 1 : sampai);
          if (!u.lubang[lain]) continue;
          const q = i === dari ? dari : sampai - 1;
          const t = u.tembok[q]! + 0.6;
          const [a, c, d, e] = [titik(q, -t, angkat - 0.02), titik(q, t, angkat - 0.02), titik(q, -t, -0.6), titik(q, t, -0.6)];
          if (i === dari) segi(tp, a, d, c, e); else segi(tp, d, a, e, c);
          w.set(b.id === "dermaga" ? "#6E4526" : "#8F7D69");
          for (let k = 0; k < 6; k++) tr.push(w.r, w.g, w.b);
        }
        const pasang = (p: number[], rona: number[] | null, uvs: number[] | null, m: Gabung) => {
          if (!p.length) return;
          const g = new THREE.BufferGeometry();
          g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
          if (rona) g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
          if (uvs) g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
          g.computeVertexNormals();
          m.satu(g);
        };
        pasang(pos, null, uv, jalan(b.medan));
        pasang(tp, tr, null, datar);
      }
      dari = Math.max(sampai, dari + 1);
    }
  }
  for (const k of kelompok.values()) akar.add(k.bangun());
  return akar;
}
function dekatCabang(j: Jalur, i: number) {
  const s = i * j.jarak;
  return j.cabang.some((c) => (s > c.masuk - 2 && s < c.masuk + 26) || (s > c.keluar - 26 && s < c.keluar + 2));
}
/** Apakah titik di pinggir ruas ini jatuh di badan jalan ruas lain? Dipakai untuk membuka pagar di persimpangan. */
export function dijalanLain(j: Jalur, u: Ruas, x: number, z: number, longgar = 1) {
  return j.semua.some((v) => { if (v === u) return false; const q = v.cari(x, z, null); return q.sisa < 1 && Math.abs(q.d) < v.tembok[q.i]! + longgar; });
}

/** Pagar tiap bagian: tiang instanced dengan palang di antaranya. */
function bikinPagar(j: Jalur, tegak: Gabung, hemat: boolean) {
  const bentuk: Record<string, () => Rakit> = {
    pantai: () => new Rakit().tabung(0.13, 0.16, 1.15, "#C98A4B", { di: [0, 0.55, 0] }, 7).bola(0.19, C.krem, { di: [0, 1.15, 0] }, 1).tabung(0.055, 0.055, 2.6, "#EED9A8", { di: [0, 0.72, 1.25], putar: [Math.PI / 2 + 0.14, 0, 0] }, 5).tabung(0.055, 0.055, 0.6, "#EED9A8", { di: [0, 0.72, 2.3], putar: [Math.PI / 2 - 0.3, 0, 0] }, 5),
    dermaga: () => new Rakit().kotak(0.24, 1.25, 0.24, "#8A5A33", { di: [0, 0.6, 0] }, 0.05).kotak(0.14, 0.16, 2.6, "#A9744A", { di: [0, 1.02, 1.25] }, 0.04).kotak(0.12, 0.12, 2.6, "#A9744A", { di: [0, 0.55, 1.25] }, 0.04).tabung(0.26, 0.3, 5, "#7A4E2B", { di: [-0.1, -2.6, 0] }, 7),
    hutan: () => new Rakit().tabung(0.24, 0.28, 2.6, "#9A683D", { di: [0, 0.32, 1.25], putar: [Math.PI / 2, 0, 0] }, 8).tabung(0.2, 0.24, 2.6, "#B07B4C", { di: [0.02, 0.74, 1.25], putar: [Math.PI / 2, 0, 0] }, 8).kotak(0.16, 1.1, 0.16, "#7A4E2B", { di: [0.24, 0.5, 0] }, 0.03),
    goa: () => new Rakit().tambah(new THREE.DodecahedronGeometry(0.75, 0), "#77838C", { di: [0.2, 0.35, 0], skala: [1, 1.1, 1.3] }).tambah(new THREE.DodecahedronGeometry(0.6, 0), "#8B979E", { di: [0.25, 0.3, 1.3], skala: [1, 0.9, 1.25] }),
    kampung: () => { const r = new Rakit(); for (let k = 0; k < 6; k++) r.tabung(0.075, 0.075, 1.25 + (k % 2) * 0.14, k % 2 ? "#E0C36A" : "#CDAE52", { di: [0, 0.62, k * 0.42] }, 6); return r.tabung(0.06, 0.06, 2.5, "#A98B3C", { di: [-0.08, 0.86, 1.2], putar: [Math.PI / 2, 0, 0] }, 5); },
  };
  bentuk.tebing = bentuk.goa!;
  bentuk.sirip = bentuk.pantai!;
  bentuk.akar = bentuk.hutan!;
  bentuk.gang = bentuk.becek = bentuk.kampung!;
  /** Dari jauh pagarnya cukup dua balok. */
  const ringan = (nama: string) => { const w = { pantai: ["#C98A4B", "#EED9A8"], sirip: ["#C98A4B", "#EED9A8"], dermaga: ["#8A5A33", "#A9744A"], goa: ["#77838C", "#8B979E"], tebing: ["#77838C", "#8B979E"], kampung: ["#CDAE52", "#E0C36A"], gang: ["#CDAE52", "#E0C36A"], becek: ["#CDAE52", "#E0C36A"] }[nama] ?? ["#7A4E2B", "#9A683D"]; const batu = nama === "goa" || nama === "tebing"; return new Rakit().kotak(0.22, 1.1, 0.24, w[0]!, { di: [0, 0.5, 0] }, 0.02).kotak(batu ? 1 : 0.14, batu ? 0.95 : nama === "kampung" ? 0.75 : 0.34, 2.5, w[1]!, { di: [0.05, batu ? 0.35 : 0.65, 1.25] }, 0.02).geometri(); };
  const geo = new Map<string, number>();
  const nomor = (nama: string) => geo.get(nama) ?? geo.set(nama, tegak.daftar(bentuk[nama]!().redup(-0.1, 0.8, 0.3).geometri(), { jauh: hemat ? 120 : 150, sederhana: ringan(nama), lod: hemat ? 17 : 46 })).get(nama)!;
  const m = new THREE.Matrix4();
  for (const u of j.semua) {
    for (const sisi of [-1, 1]) {
      let sisa = 0;
      for (let i = 0; i < u.n; i++) {
        const b = u.bagian[i]!;
        if (!b.pagar || u.lubang[i]) continue;
        sisa -= u.jarak;
        if (sisa > 0) continue;
        sisa = 2.5;
        const d = sisi * (u.tembok[i]! + 0.15);
        const [x, z] = [u.x[i]! - u.tz[i]! * d, u.z[i]! + u.tx[i]! * d];
        if (dijalanLain(j, u, x, z)) continue;
        // Bentuknya memanjang ke +Z, diputar supaya mengikuti arah jalan.
        tegak.taruh(nomor(b.id), m.makeRotationY(Math.atan2(u.tx[i]!, u.tz[i]!)).setPosition(x, u.y[i]!, z));
      }
    }
  }
}

/** Goa: lengkung batu di atas jalan, dengan kristal yang menerangi dari dalam. */
function bikinGoa(j: Jalur, bahan: THREE.Material) {
  const akar = new THREE.Group();
  const idx = j.bagian.map((b, i) => (b.id === "goa" ? i : -1)).filter((i) => i >= 0);
  const [a, b] = [idx[0]! + 6, idx.at(-1)! - 4];
  const rnd = acakDari(31);
  const segi = 11;
  const lingkar = (i: number, k: number, luar: number) => {
    const f = k / segi;
    const s = Math.PI * (1 - f);
    const r = j.tembok[i]! + 0.8 + luar + (luar ? 0 : Math.sin(i * 1.7 + k * 2.3) * 0.35);
    const d = Math.cos(s) * r;
    const y = Math.sin(s) * (r * 0.92) - 0.6;
    return new THREE.Vector3(j.x[i]! - j.tz[i]! * d, j.y[i]! + y, j.z[i]! + j.tx[i]! * d);
  };
  const pos: number[] = [];
  const rona: number[] = [];
  const w = new THREE.Color();
  for (let i = a; i < b; i += 4) for (let k = 0; k < segi; k++) for (const luar of [0, 3.2]) {
    const q = [lingkar(i, k, luar), lingkar(i, k + 1, luar), lingkar(Math.min(b, i + 4), k, luar), lingkar(Math.min(b, i + 4), k + 1, luar)] as const;
    const t = luar ? [q[0], q[1], q[2], q[1], q[3], q[2]] : [q[0], q[2], q[1], q[1], q[2], q[3]];
    w.set(luar ? "#8C9A6B" : "#5E6A86").multiplyScalar(0.85 + rnd() * 0.3);
    for (const v of t) { pos.push(v.x, v.y, v.z); rona.push(w.r, w.g, w.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(rona, 3));
  g.computeVertexNormals();
  akar.add(new THREE.Mesh(g, bahan));
  const kristal = new Rakit();
  const terang = ["#8FF0E0", "#F7B6E0", "#B9C8FF"];
  for (let i = a + 4; i < b; i += 5) for (const s of [-1, 1]) {
    const d = s * (j.tembok[i]! + 0.3);
    const [x, z, y] = [j.x[i]! - j.tz[i]! * d, j.z[i]! + j.tx[i]! * d, j.y[i]!];
    for (let k = 0; k < 3; k++) kristal.kerucut(0.28 - k * 0.05, 1.5 + rnd() * 1.4, terang[(i + k) % 3]!, { di: [x + (rnd() - 0.5) * 1.2, y + 0.9, z + (rnd() - 0.5) * 1.2], putar: [(rnd() - 0.5) * 0.7, 0, (rnd() - 0.5) * 0.7] }, 5);
  }
  akar.add(new THREE.Mesh(kristal.geometri(), new THREE.MeshBasicMaterial({ vertexColors: true })));
  // Mulut goa dari batu besar.
  for (const [i, n] of [[a, 0], [b, 1]] as const) {
    const r = new Rakit();
    for (let k = 0; k <= 9; k++) {
      const s = (k / 9) * Math.PI;
      const jari = j.tembok[i]! + 2.6;
      const d = Math.cos(s) * jari;
      r.tambah(new THREE.DodecahedronGeometry(2.1 + rnd() * 0.9, 0), ["#A8957F", "#8FA06F", "#9C8A76"][k % 3]!, { di: [j.x[i]! - j.tz[i]! * d, j.y[i]! + Math.sin(s) * jari * 0.95 - 0.4, j.z[i]! + j.tx[i]! * d], putar: [rnd() * 3, rnd() * 3, 0] });
    }
    akar.add(new THREE.Mesh(r.geometri(), bahan));
    void n;
  }
  return akar;
}

/** Kepala kura-kura raksasa di laut, bernapas pelan. */
function bikinKepala(bahan: THREE.Material) {
  const akar = new THREE.Group();
  const kulit = "#A9C96A";
  const tua = "#8DB053";
  const r = new Rakit().bola(24, kulit, { skala: [1.12, 0.94, 1] }, 4).bola(13, tua, { di: [-17, -6, 0], skala: [1.2, 0.85, 1.25] }, 3).bola(20, kulit, { di: [27, -14, 0], skala: [1.6, 0.8, 0.85] }, 3);
  for (const s of [-1, 1]) r.bola(5, "#F59DB0", { di: [-15, -4, s * 15.5], skala: [0.6, 0.7, 1] }, 2).bola(1.2, "#5E7A35", { di: [-31.5, -1, s * 3.6] }, 1);
  for (const [x, y, z, b] of [[6, 21, 4, 3], [12, 19, -6, 2.2], [-2, 21.5, -5, 2]] as const) r.bola(b, "#74B565", { di: [x, y, z], skala: [1.4, 0.5, 1.2] }, 1);
  akar.add(new THREE.Mesh(r.geometri(), bahan));
  // Mata tertutup: kelopak tebal dengan garis lengkung.
  const mata = new Rakit();
  for (const s of [-1, 1]) mata.bola(6.4, "#9DBE5F", { di: [-15.5, 6, s * 12.5], skala: [0.8, 1, 0.9] }, 2).cincin(5.2, 0.62, "#2F4420", { di: [-19.2, 6.4, s * 14.2], putar: [Math.PI, s * 0.85 + Math.PI / 2, 0] }, Math.PI);
  mata.cincin(7, 0.55, "#2F4420", { di: [-30.4, -6.5, 0], putar: [Math.PI, Math.PI / 2, 0] }, Math.PI);
  const merem = new THREE.Mesh(mata.geometri(), bahan);
  // Bangun di lap 3: mata besar yang ramah, dan mulut terbuka sedikit.
  const melek = new Rakit();
  for (const s of [-1, 1]) melek.bola(6.6, "#FFFDF6", { di: [-16, 7, s * 12.5], skala: [0.8, 1.05, 0.92] }, 3).bola(3.7, "#2A3B1C", { di: [-19.4, 7.2, s * 14], skala: [0.62, 1.15, 0.9] }, 2).bola(1.25, "#FFFFFF", { di: [-21.6, 9.2, s * 13.4] }, 1).bola(5.4, "#8DB053", { di: [-15.4, 12.4, s * 12.6], skala: [0.95, 0.34, 1.02] }, 2);
  melek.cincin(7.6, 0.6, "#2F4420", { di: [-30.4, -5.4, 0], putar: [Math.PI, Math.PI / 2, 0] }, Math.PI).bola(4.4, "#7A2B2B", { di: [-29.6, -10.4, 0], skala: [0.34, 0.62, 1.1] }, 2).bola(2.6, "#E8647C", { di: [-30.6, -11.6, 0], skala: [0.3, 0.45, 1.2] }, 1);
  const buka = new THREE.Mesh(melek.geometri(), bahan);
  buka.visible = false;
  akar.add(merem, buka);
  return { akar, melek(v: boolean) { merem.visible = !v; buka.visible = v; } };
}
/** Pelampung yang muncul menutup mulut jalan pasir saat airnya naik, persis di garis pagar yang terbuka. */
function bikinPalang(j: Jalur, bahan: THREE.Material) {
  const k = new Gabung(bahan, { bayangan: true });
  const c = j.cabang.find((x) => x.id === j.data.babak?.rendam);
  const isi: { i: number; x: number; y: number; z: number; f: number }[] = [];
  if (c) {
    const rupa = [C.tomat, C.krem].map((w) => k.daftar(new Rakit().tabung(0.52, 0.52, 1.05, w, { di: [0, 0.35, 0] }, 12).tabung(0.54, 0.54, 0.26, w === C.krem ? C.tomat : C.krem, { di: [0, 0.4, 0] }, 12).kubah(0.52, Math.PI / 2, w, { di: [0, 0.86, 0], skala: [1, 0.55, 1] }).tabung(0.06, 0.06, 0.7, "#5E7C86", { di: [0, 1.4, 0] }, 5).bola(0.17, C.kunyit, { di: [0, 1.8, 0] }, 1).kotak(0.12, 0.12, 1.7, "#C98A4B", { di: [0, 0.62, 0.95] }, 0.02).redup(-0.2, 0.9, 0.25).geometri(), { jauh: 190 }));
    let n = 0;
    for (const sisi of [-1, 1]) for (let i = 0, sisa = 0; i < j.n; i++) {
      sisa -= j.jarak;
      const d = sisi * (j.tembok[i]! + 0.15);
      const [x, z] = [j.x[i]! - j.tz[i]! * d, j.z[i]! + j.tx[i]! * d];
      const q = c.ruas.cari(x, z, null);
      if (sisa > 0 || q.sisa >= 1 || Math.abs(q.d) > c.ruas.tembok[q.i]! + 1.4) continue;
      sisa = 1.75;
      // Pasirnya melandai di antara dua jalan, jadi pelampungnya berdiri sedikit di atas tengahnya.
      const y = Math.max(TINGGI_PASANG, (j.y[i]! + c.ruas.y[q.i]!) / 2 + 0.15);
      isi.push({ i: k.taruh(rupa[n++ % 2]!, new THREE.Matrix4()), x, y, z, f: Math.atan2(j.tx[i]!, j.tz[i]!) });
    }
  }
  const mesh = k.bangun();
  mesh.visible = false;
  const o = new THREE.Object3D();
  return { mesh, perbarui(t: number, kamera: THREE.Vector3, naik: number) {
    mesh.visible = naik > 0;
    if (!naik) return;
    k.perbarui(kamera);
    isi.forEach((b, n) => {
      const f = Math.min(1, Math.max(0, naik * 3 - n * 0.06));
      o.position.set(b.x, b.y - 2.4 * (1 - f) ** 2 + Math.sin(t * 2.2 + n) * 0.06, b.z);
      o.rotation.set(Math.sin(t * 1.7 + n) * 0.06, b.f, 0);
      o.updateMatrix();
      k.atur(b.i, o.matrix);
    });
  } };
}

export function bikinPulau(j: Jalur, scene: THREE.Scene, hemat: boolean): Dunia & { tanah: Tanah } {
  const akar = new THREE.Group();
  const bahan = new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.fog = new THREE.Fog(KABUT, hemat ? 90 : 130, hemat ? 330 : 430);
  scene.add(new THREE.HemisphereLight("#D3E8F5", "#E6C79A", 1.18));
  const surya = new THREE.DirectionalLight("#FFDDAE", 3.5);
  surya.position.copy(SURYA).multiplyScalar(120);
  scene.add(surya, surya.target);

  const tanah = new Tanah(j, hemat ? 6 : 5);
  const skalaJauh = hemat ? 0.62 : 1;
  const tegak = new Gabung(bahan, { bayangan: true, skalaJauh });
  const datar = new Gabung(bahan, { skalaJauh });
  const gerak = new THREE.Group();
  const terang = new Gabung(new THREE.MeshBasicMaterial({ vertexColors: true }), { terima: false });
  const alat: Alat = { j, t: tanah, tanam: new Tanam(bahan, hemat), tegak, datar, terang, gerak, bahan, hemat, air: { naik: 0 } };
  bikinPagar(j, tegak, hemat);
  bikinTanah(tanah, datar);
  bikinRambu(j, tegak, datar);
  const goa = bikinGoa(j, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: "#3D4A78", emissiveIntensity: 0.75 }));
  akar.add(bikinJalan(j, datar), goa, gerak);
  const laut = bikinLaut(tanah, hemat);
  akar.add(laut.mesh);
  const kepala = bikinKepala(bahan);
  // Sedekat ini supaya memenuhi pandangan saat melayang di Tebing.
  kepala.akar.position.set(-352, 22, 176);
  kepala.akar.rotation.y = Math.PI;
  const palang = bikinPalang(j, bahan);
  akar.add(kepala.akar, palang.mesh);
  let keadaan: BabakPulau = { air: 0, sirip: 0, goyang: 0, bangun: false };
  let bangun = 0;
  let lalu = 0;
  const { tanam } = alat;
  const sirip = riasSirip(alat);
  const riasan = [riasPantai(alat), riasDermaga(alat), riasHutan(alat), riasGoa(alat), riasTebing(alat), riasKampung(alat), sirip];
  latarHijau(j, tanah, tanam, hemat);
  akar.add(tanam.bangun(new Set(["kelapaA", "kelapaB", "kelapaC", "rimbunA", "rimbunB", "payungA", "payungB", "payungC", "istanaPasir", "katak", "kudanil", "hantu"])), tegak.bangun(), datar.bangun(), terang.bangun());
  const gerbang = bikinGerbang(j);
  akar.add(gerbang.akar);
  const kubah = langit("#45A9CC", "#B9DDD6", "#FFD3AC", SURYA, 500);
  scene.add(kubah, akar);
  return {
    akar, tanah, surya, lampu: gerbang.lampu,
    babak(b) { keadaan = b; },
    perbarui(t, kamera, kart = []) {
      const dt = Math.min(0.1, Math.max(0, t - lalu));
      lalu = t;
      laut.waktu.value = t;
      const air = keadaan.air * keadaan.air * (3 - 2 * keadaan.air) * TINGGI_PASANG;
      alat.air.naik = laut.naik.value = laut.mesh.position.y = air;
      palang.perbarui(t, kamera, keadaan.air);
      sirip.angkat(keadaan.sirip);
      kepala.melek(keadaan.bangun);
      gerbang.perbarui(t);
      for (const r of riasan) r.perbarui(t, kamera, kart);
      terang.perbarui(kamera);
      tanam.perbarui(t, kamera);
      tegak.perbarui(kamera);
      datar.perbarui(kamera);
      goa.visible = Math.hypot(kamera.x + 77, kamera.z - 166) < (hemat ? 190 : 330);
      kubah.position.copy(kamera);
      const n = Math.sin(t * 0.7);
      // Bangun: kepalanya terangkat dan menoleh pelan ke pembalap.
      bangun += ((keadaan.bangun ? 1 : 0) - bangun) * Math.min(1, dt * 1.2);
      kepala.akar.position.y = 22 + n * 1.3 + bangun * 9;
      kepala.akar.rotation.set(0, Math.PI + Math.sin(t * 0.5) * 0.16 * bangun, Math.sin(t * 0.8) * 0.03 * bangun);
      kepala.akar.scale.setScalar(1.62 * (1 + n * 0.008));
    },
  };
}

/** Pohon dan semak di bukit tengah dan di sela-sela, supaya latarnya penuh. Tiap bagian menambahkan riasannya sendiri. */
function latarHijau(j: Jalur, t: Tanah, tanam: Tanam, hemat: boolean) {
  const rnd = acakDari(23);
  const kali = hemat ? 0.36 : 1;
  for (let i = 0, ada = 0; i < 6000 && ada < 520 * kali; i++) {
    const [x, z] = [-300 + rnd() * 480, -60 + rnd() * 290];
    const h = t.tinggi(x, z);
    const e = t.jarakJalan(x, z);
    if (h < 1.1 || e < 3.2 || dijalanLain(j, j, x, z, 3)) continue;
    if (e > 40 && rnd() < 0.55) continue;
    // Pantai sudah punya riasannya sendiri.
    if (z < 34 && x > -150 && x < 150) continue;
    ada++;
    const q = rnd();
    tanam.taruh(h < 3.4 ? (["kelapaA", "kelapaB", "kelapaC"] as const)[Math.floor(q * 3)]! : q < 0.45 ? "rimbunA" : q < 0.75 ? "rimbunB" : "kelapaC", x, h - 0.1, z, rnd() * 6, 0.85 + rnd() * 0.5);
  }
  for (let i = 0; i < 11; i++) tanam.taruh("awan", -60 + Math.cos(i * 0.62) * (230 + (i % 3) * 50), 66 + (i % 4) * 13, 80 + Math.sin(i * 0.62) * (210 + (i % 2) * 50), i, 2.6 + (i % 3) * 0.8);
}
