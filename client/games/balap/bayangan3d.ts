import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Pemutar, type Rekaman, type SikapBayangan } from "../../../shared/balap/bayangan";
import { LAWAN } from "../../../shared/balap/supir";
import type { Efek } from "./efek";
import { hewan3D, kartUtuh, pemain3D } from "./kart3d";

const HIJAU = "#4FE08A";
const MUDA = "#D8FFE6";
/** Lama jejak di belakangnya, dalam detik, dan jumlah ruasnya. */
const JEJAK = 0.6;
const RUAS = 14;

/** Pita tipis yang memudar. Titiknya digeser terus, jadi tidak ada objek baru tiap frame. */
class JejakHantu {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private titik: THREE.Vector3[] = [];
  private sejak = 0;
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(RUAS * 6), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute("umur", new THREE.BufferAttribute(Float32Array.from({ length: RUAS * 2 }, (_, i) => Math.floor(i / 2) / (RUAS - 1)), 1));
    g.setIndex(Array.from({ length: RUAS - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { w: { value: new THREE.Color(HIJAU) }, o: { value: 1 } },
      vertexShader: "attribute float umur; varying float u; void main(){ u = umur; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 w; uniform float o; varying float u; void main(){ gl_FragColor = vec4(w, (1.0 - u) * 0.55 * o); }",
    }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 997;
  }
  perbarui(dt: number, p: THREE.Vector3, arah: number, o: number) {
    this.sejak += dt;
    if (!this.titik.length || this.titik[0]!.distanceTo(p) > 12) this.titik = Array.from({ length: RUAS }, () => p.clone());
    while (this.sejak > JEJAK / (RUAS - 1)) { this.sejak -= JEJAK / (RUAS - 1); this.titik.unshift(this.titik.pop()!.copy(p)); }
    this.titik[0]!.copy(p);
    const a = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const [sx, sz] = [-Math.sin(arah) * 0.09, Math.cos(arah) * 0.09];
    this.titik.forEach((t, i) => { a.setXYZ(i * 2, t.x - sx, t.y, t.z - sz); a.setXYZ(i * 2 + 1, t.x + sx, t.y, t.z + sz); });
    a.needsUpdate = true;
    this.mesh.material.uniforms.o!.value = o;
  }
}

/** Pembalap dari rekaman: hijau tembus pandang, tidak bisa ditabrak, dan tidak punya bayangan. Tepat empat draw call. */
export class Hantu {
  readonly akar = new THREE.Group();
  readonly pemutar: Pemutar;
  kini: SikapBayangan;
  private badan = new THREE.Group();
  private bahan: THREE.ShaderMaterial;
  private label: THREE.Sprite;
  private jejak = new JejakHantu();
  private pudar = 0;
  private hilang = 0;
  private miring = 0;
  private angguk = 0;

  constructor(readonly rek: Rekaman, readonly nama: string) {
    this.pemutar = new Pemutar(rek);
    this.kini = this.pemutar.pada(0);
    const { bot, look, bentuk } = rek.rupa;
    const orang = bot ? hewan3D(LAWAN.find((l) => l.id === bot)!) : pemain3D(look!);
    const semua = kartUtuh(bentuk, orang);
    const g = mergeGeometries(semua);
    for (const x of semua) x.dispose();
    g.deleteAttribute("color");
    // Kedalamannya digambar dulu, baru warnanya, jadi bagian dalam kart tidak pernah terlihat bertumpuk.
    const dalam = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    dalam.renderOrder = 998;
    this.bahan = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { hijau: { value: new THREE.Color(HIJAU) }, muda: { value: new THREE.Color(MUDA) }, o: { value: 1 }, t: { value: 0 } },
      vertexShader: "varying vec3 n; varying vec3 v; varying vec3 p; void main(){ p = position; vec4 m = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -m.xyz; gl_Position = projectionMatrix * m; }",
      fragmentShader: `uniform vec3 hijau; uniform vec3 muda; uniform float o; uniform float t; varying vec3 n; varying vec3 v; varying vec3 p;
        void main(){
          float tepi = pow(1.0 - abs(dot(normalize(n), normalize(v))), 2.6);
          // Bagian belakang memudar bergelombang, seperti asap.
          float asap = smoothstep(-1.9, -0.5, p.x + sin(p.y * 5.0 + t * 3.0) * 0.16);
          gl_FragColor = vec4(mix(hijau, muda, tepi * 0.9), mix(0.46, 0.95, tepi) * mix(0.25, 1.0, asap) * o);
          #include <colorspace_fragment>
        }`,
    });
    const luar = new THREE.Mesh(g, this.bahan);
    luar.renderOrder = 999;
    this.badan.add(dalam, luar);
    this.label = bikinLabel(nama);
    this.akar.add(this.badan, this.label, this.jejak.mesh);
  }

  /** `ms`: waktu balapan. Sesudah finish dia memudar jadi percikan hijau. */
  perbarui(dt: number, ms: number, t: number, kamera: THREE.Vector3, efek: Efek | null) {
    const s = (this.kini = this.pemutar.pada(ms));
    const melayang = s.y + 0.15 + Math.sin(t * 2.1) * 0.05;
    this.badan.position.set(s.x, melayang, s.z);
    this.angguk += (Math.atan(s.lereng) - this.angguk) * Math.min(1, dt * 8);
    this.miring += ((s.drift ? s.drift * 0.09 : 0) - this.miring) * Math.min(1, dt * 7);
    this.badan.rotation.set(0, -s.arah - (s.drift ? s.drift * 0.16 : 0), 0);
    this.badan.rotateZ(this.angguk);
    this.badan.rotateX(this.miring + (s.gaya ? Math.sin(t * 9) * 0.4 : 0));
    if (s.selesai) {
      if (this.hilang === 0) efek?.semprot(s.x, s.y + 1, s.z, HIJAU, 26, { sebar: 4, besar: 0.2, naik: 3.4, lama: 1.1, jatuh: 3 });
      this.hilang = Math.min(1, this.hilang + dt * 2.2);
    } else this.hilang = 0;
    // Dekat kamera hampir hilang, supaya jalan tidak pernah tertutup.
    const jauh = this.badan.position.distanceTo(kamera);
    const mau = jauh < 6 ? 0.1 : Math.min(1, 0.1 + (jauh - 6) * 0.3);
    this.pudar += (mau - this.pudar) * Math.min(1, dt * 9);
    if (dt === 0 || jauh < 6) this.pudar = Math.min(this.pudar, mau);
    const o = this.pudar * (1 - this.hilang);
    this.akar.visible = o > 0.01;
    this.bahan.uniforms.o!.value = o;
    this.bahan.uniforms.t!.value = t;
    this.jejak.perbarui(dt, new THREE.Vector3(s.x - Math.cos(s.arah) * 1.3, melayang + 0.45, s.z - Math.sin(s.arah) * 1.3), s.arah, s.v > 3 ? o : 0);
    this.label.position.set(s.x, melayang + 3, s.z);
    this.label.material.opacity = Math.min(1, o * 1.4) * (jauh < 6 ? 0.3 : 1);
    // Ukurannya tidak ikut mengecil sampai tak terbaca.
    const k = Math.min(2.6, Math.max(1, jauh / 16));
    this.label.scale.set(this.label.userData.rasio * 0.52 * k, 0.52 * k, 1);
  }
}

function bikinLabel(nama: string): THREE.Sprite {
  const c = document.createElement("canvas");
  const x = c.getContext("2d")!;
  const huruf = '40px "Lilita One", sans-serif';
  x.font = huruf;
  c.width = Math.min(760, Math.ceil(x.measureText(nama).width) + 44);
  c.height = 64;
  x.font = huruf;
  x.fillStyle = "rgb(22 48 61 / 0.62)";
  x.beginPath();
  x.roundRect(2, 4, c.width - 4, 56, 24);
  x.fill();
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = MUDA;
  x.fillText(nama, c.width / 2, 34, c.width - 30);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }));
  s.renderOrder = 1000;
  s.userData.rasio = c.width / c.height;
  return s;
}
