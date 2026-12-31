import * as THREE from "three";
import type { Look } from "../../../shared/look";
import { C } from "../../art/svg";
import { audio } from "../../audio";
import { Kart3D, pemain3D } from "./kart3d";
import { PETAK_DUA, type Petak, petakRamai } from "./petak";
import { buang, Rakit } from "./rakit";

/** Tinggi permukaan podium. */
const ATAS = 0.62;
const PODIUM = 1;
const LAPIS = [PODIUM, 0] as const;
const LAPIS_KOSONG = 9;
interface Tempat { x: number; podium: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>; /** Perlu digambar ulang. */ kotor: boolean; kart: Kart3D | null; kunci: string; kain: THREE.Mesh | null; tarik: number; putar: number; warnaBaru: (() => void) | null; arah: number; t: number; /** Sisa waktu melompat senang. */ gembira?: number }

/** Kain penutup kart: kubah yang dilebarkan, dengan lipatan bergelombang di bagian bawah. */
function bikinKain() {
  const g = new THREE.SphereGeometry(1, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = g.attributes.position!;
  const c = new Float32Array(p.count * 3);
  const [polos, titik] = [new THREE.Color("#F6E7C8"), new THREE.Color("#EAD5AC")];
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const a = Math.atan2(z, x);
    const turun = 1 - y;
    const r = Math.hypot(x, z) ** 0.55 * (1 + Math.sin(a * 11) * 0.055 * turun ** 2);
    const l = Math.hypot(x, z) || 1;
    p.setXYZ(i, (x / l) * r * 1.86, y ** 0.8 * 2.250 + (y < 0.02 ? Math.sin(a * 11 + 1) * 0.05 : 0), (z / l) * r * 1.220);
    const w = Math.sin(a * 11) > 0.35 ? titik : polos;
    c.set([w.r, w.g, w.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}
function bikinPodium() {
  const r = new Rakit().tabung(2.250, 2.350, 0.34, "#22424F", { di: [0, 0.17, 0] }, 40).tabung(2.02, 2.1, 0.3, "#35607A", { di: [0, 0.46, 0] }, 40).cincin(2.03, 0.055, C.kunyit, { di: [0, ATAS - 0.02, 0], putar: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + 0.17; r.bola(0.075, "#FFE9AE", { di: [Math.cos(a) * 2.320, 0.2, Math.sin(a) * 2.320] }, 1); }
  // Tempat memasukkan koin, menghadap ke kita.
  r.kotak(0.92, 0.5, 0.2, C.kunyit, { di: [0, 0.32, 2.28] }, 0.08).kotak(0.5, 0.11, 0.06, C.tinta, { di: [0, 0.32, 2.39] }, 0.02);
  return new THREE.Mesh(r.geometri(), new THREE.MeshLambertMaterial({ vertexColors: true }));
}

/**
 * Kart di atas podium, dari dua sampai seisi mesinnya, dengan satu renderer. Tiap benda digambar dulu ke tekstur, lalu diberi garis tepi tinta,
 * supaya menyatu dengan gambar 2D di sekelilingnya.
 */
export class Garasi3D {
  readonly el: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(20, 1, 1, 60);
  /** Podium dan kart digambar terpisah, supaya masing-masing punya garis tepinya sendiri. */
  private rt: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private layar: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private kameraLayar = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private tempat: Tempat[] = [];
  private petak: readonly Petak[] = PETAK_DUA;
  private bingkai = 0;
  private lalu = performance.now();
  private terakhir = 0;
  private pantau: ResizeObserver;
  private mati = false;
  /** Untuk tes: kart berhenti bergoyang, supaya dua gambar bisa dibandingkan. */
  beku = false;

  /** `onUkur` memberi tahu di mana slot koinnya, dalam piksel dari atas. */
  constructor(private wadah: HTMLElement, private tenang: boolean, private kursi: number, private onUkur: (slot: number) => void) {
    const r = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "default" });
    this.renderer = r;
    this.el = r.domElement;
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.autoClear = false;
    r.toneMapping = THREE.NeutralToneMapping;
    const bikinRt = () => new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    this.rt = [bikinRt(), bikinRt()];
    this.layar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { t: { value: this.rt[0].texture }, px: { value: new THREE.Vector2() } }, transparent: true, depthTest: false, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
      vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `uniform sampler2D t; uniform vec2 px; varying vec2 v;
        void main(){
          vec4 c = texture2D(t, v); float m = c.a;
          for (int i = 0; i < 16; i++) { float a = float(i) * 0.3927; vec2 d = vec2(cos(a), sin(a)) * px; m = max(m, max(texture2D(t, v + d).a, texture2D(t, v + d * 0.5).a)); }
          m = max(c.a, smoothstep(0.42, 0.9, m));
          gl_FragColor = vec4(c.rgb, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb + vec3(0.086, 0.188, 0.239) * (m - c.a), m);
        }`,
    }));
    this.layar.frustumCulled = false;
    const langit = new THREE.HemisphereLight("#FFFFFF", "#C9A988", 3.100);
    const lampu = new THREE.DirectionalLight("#FFF1D8", 2.200);
    lampu.position.set(2.500, 8, 6);
    for (const l of [langit, lampu]) { l.layers.enableAll(); this.scene.add(l); }
    this.tata(false);
    wadah.prepend(this.el);
    this.pantau = new ResizeObserver(() => this.ukur());
    this.pantau.observe(wadah);
    this.ukur();
    this.bingkai = requestAnimationFrame(this.putaran);
  }

  /** Berdua: dua podium besar. Ramai: kita di depan, yang lain berjajar di belakang. */
  tata(ramai: boolean) {
    this.petak = ramai ? petakRamai(this.kursi) : PETAK_DUA;
    while (this.tempat.length < this.petak.length) {
      const i = this.tempat.length;
      const podium = bikinPodium();
      podium.position.x = i * 40;
      podium.layers.set(PODIUM);
      this.scene.add(podium);
      this.tempat.push({ x: i * 40, podium, kotor: true, kart: null, kunci: "", kain: null, tarik: 0, putar: 1, warnaBaru: null, arah: i ? 1.980 : 1.160, t: i * 3 });
    }
    while (this.tempat.length > this.petak.length) { const t = this.tempat.pop()!; this.lepasKart(t); if (t.kain) { this.scene.remove(t.kain); buang(t.kain); } this.scene.remove(t.podium); buang(t.podium); }
    // Podium kosong di barisan ramai cukup redup, tanpa kain besar.
    this.tempat.forEach((t, i) => { if (ramai && t.kain) { this.scene.remove(t.kain); buang(t.kain); t.kain = null; t.kunci = ""; } t.arah = !ramai ? (i ? 1.980 : 1.160) : i === 0 ? 1.160 : 1.32 + i * 0.1; });
    this.ramai = ramai;
    this.ukur();
  }
  private ramai = false;
  /** Susunan petaknya berubah, jadi seluruh kanvasnya dibersihkan, bukan petak yang baru saja. */
  private kosongkan = true;
  /** `orang` null berarti tempatnya kosong: ditutup kain, atau podiumnya redup kalau sedang ramai. */
  atur(i: number, orang: { look: Look; warna: string; bentuk: number } | null) {
    const t = this.tempat[i];
    if (!t) return;
    t.kotor = true;
    t.podium.material.color.set(orang || !this.ramai ? "#ffffff" : "#6d7f88");
    const kunci = orang ? JSON.stringify([orang.look, orang.warna, orang.bentuk]) : "kain";
    if (t.kunci === kunci) return;
    const tadi = t.kunci;
    t.kunci = kunci;
    if (!orang) {
      this.lepasKart(t);
      if (this.ramai) { t.tarik = 0; return; }
      if (!t.kain) { t.kain = bikinKain(); t.kain.position.set(t.x, ATAS, 0); t.kain.rotation.y = i ? 0.5 : -0.5; this.scene.add(t.kain); }
      t.tarik = 0;
      return;
    }
    const pasang = () => {
      this.lepasKart(t);
      t.kart = new Kart3D(orang.warna, () => pemain3D(orang.look), i ? 7 : 1, orang.bentuk);
      this.scene.add(t.kart.akar);
    };
    // Pasangan baru datang: kart-nya sudah ada di bawah kain, lalu kainnya ditarik.
    if (t.kain) { pasang(); audio.emit("garasi.kain"); t.tarik = 0.001; t.kart!.senang(); } else if (!tadi || !t.kart || this.tenang) pasang();
    else { t.warnaBaru = pasang; if (t.putar >= 1) t.putar = 0; }
  }
  senang(i: number) { const t = this.tempat[i]; if (t?.kart) { t.kart.senang(); t.gembira = 0.8; } }

  private lepasKart(t: Tempat) { if (t.kart) { this.scene.remove(t.kart.akar); t.kart.lepas(); buang(t.kart.akar); t.kart = null; } }
  private ukur() {
    const [w, h] = [this.wadah.clientWidth, this.wadah.clientHeight];
    if (!w || !h || this.mati) return;
    this.renderer.setSize(w, h, false);
    const d = this.renderer.getPixelRatio();
    for (const rt of this.rt) rt.setSize(Math.round(w * d), Math.round(h * d));
    (this.layar.material.uniforms.px!.value as THREE.Vector2).set((3.200 * d) / this.rt[0].width, (3.200 * d) / this.rt[0].height);
    const p = this.petak[0]!;
    this.arahkan(p, w, h);
    this.onUkur(h * (p.y + (p.h * (1 - new THREE.Vector3(0, 0.32, 2.4).project(this.kamera).y)) / 2));
    for (const t of this.tempat) t.kotor = true;
    this.kosongkan = true;
    this.terakhir = 0;
  }
  /** Kamera untuk satu petak: podium dan kartnya harus muat, lebar dan tingginya. */
  private arahkan(p: Petak, w: number, h: number) {
    const k = this.kamera;
    k.aspect = (w * p.w) / (h * p.h);
    const jarak = Math.max(4.450 / 2 / Math.tan((k.fov * Math.PI) / 360), 5.100 / 2 / (Math.tan((k.fov * Math.PI) / 360) * k.aspect)) + 1.500;
    const s = 0.23;
    // Podiumnya selalu duduk di bagian bawah, walau ruangnya tinggi.
    const tengah = Math.max(1.480, jarak * Math.tan((k.fov * Math.PI) / 360) - 0.95);
    k.position.set(0, tengah + Math.sin(s) * jarak, Math.cos(s) * jarak);
    k.lookAt(0, tengah, 0);
    k.updateProjectionMatrix();
    k.updateMatrixWorld();
  }
  private putaran = (saat: number) => {
    if (this.mati) return;
    this.bingkai = requestAnimationFrame(this.putaran);
    const sibuk = this.tempat.some((t) => t.putar < 1 || t.tarik > 0);
    // Saat diam cukup 30 gambar per detik.
    if (saat - this.terakhir < (sibuk ? 0 : 30)) return;
    this.terakhir = saat;
    const dt = Math.min(0.05, (saat - this.lalu) / 1000);
    this.lalu = saat;
    this.tempat.forEach((t, i) => {
      // Di barisan belakang, kart yang tidak berubah tidak digambar ulang.
      const gerak = t.putar < 1 || t.tarik > 0 || (t.gembira ?? 0) > 0;
      if (t.gembira) t.gembira = Math.max(0, t.gembira - dt);
      if (this.ramai && i > 0 && !gerak && !t.kotor) return;
      t.kotor = true;
      t.t = this.beku ? 0 : t.t + (this.tenang || (this.ramai && i > 0) ? 0 : dt);
      if (t.putar < 1) {
        t.putar = Math.min(1, t.putar + dt / 0.75);
        if (t.putar > 0.32 && t.warnaBaru) { t.warnaBaru(); t.warnaBaru = null; }
      }
      if (t.tarik > 0 && t.kain) {
        t.tarik += dt / 0.8;
        const k = Math.min(1, t.tarik);
        t.kain.position.set(t.x + (i ? 1 : -1) * k * k * 3.500, ATAS + k * k * 4.600, 0);
        t.kain.rotation.z = (i ? -1 : 1) * k * 0.9;
        t.kain.scale.set(1 - k * 0.45, 1 + k * 0.25, 1 - k * 0.45);
        if (k >= 1) { this.scene.remove(t.kain); buang(t.kain); t.kain = null; t.tarik = 0; }
      }
      const e = t.putar < 0.5 ? 2 * t.putar ** 2 : 1 - (2 - 2 * t.putar) ** 2 / 2;
      t.kart?.perbarui(dt, { x: t.x, y: ATAS, z: 0, arah: t.arah + e * Math.PI * 2, v: 0, setir: Math.sin(t.t * 0.7) * 0.35, drift: 0, boost: false, t: t.t, udara: false, lereng: 0, tanah: ATAS, pusing: 0, gaya: false, kasar: 0.012, rem: false });
    });
    this.gambar();
  };
  private gambar() {
    const r = this.renderer;
    const { width: w, height: h } = this.rt[0];
    const kotor = this.tempat.flatMap((t, i) => (t.kotor ? [[t, this.petak[i]!] as const] : []));
    if (!kotor.length) return;
    r.setClearColor(0, 0);
    LAPIS.forEach((lapis, n) => {
      const rt = this.rt[n]!;
      // Dirender sekali tanpa isi, karena hasil anti-geriginya baru disalin ke tekstur saat `render`, dan salinannya ikut dipotong.
      if (this.kosongkan) { rt.scissorTest = false; rt.viewport.set(0, 0, w, h); r.setRenderTarget(rt); r.clear(); this.kamera.layers.set(LAPIS_KOSONG); r.render(this.scene, this.kamera); }
      for (const [t, p] of kotor) {
        const [x, y] = [Math.round(p.x * w), Math.round((1 - p.y - p.h) * h)];
        const [l, g] = [Math.round((p.x + p.w) * w) - x, Math.round((1 - p.y) * h) - y];
        // Batas potongnya diatur sebelum `setRenderTarget`, karena three.js menyalin nilainya saat itu juga.
        // Kalau terbalik, yang dibersihkan petak sebelumnya, dan kart di petak ini menumpuk.
        rt.scissorTest = true;
        rt.viewport.set(x, y, l, g);
        rt.scissor.set(x, y, l, g);
        r.setRenderTarget(rt);
        r.clear();
        this.arahkan(p, w, h);
        this.kamera.position.x = t.x;
        this.kamera.layers.set(lapis);
        this.kamera.updateMatrixWorld();
        r.render(this.scene, this.kamera);
      }
    });
    this.kosongkan = false;
    for (const [t] of kotor) t.kotor = false;
    r.setRenderTarget(null);
    r.clear();
    for (const rt of this.rt) { this.layar.material.uniforms.t!.value = rt.texture; r.render(this.layar, this.kameraLayar); }
  }
  /** Untuk tes: semua gerakannya sudah selesai. */
  get diam() { return this.tempat.every((t) => t.putar >= 1 && t.tarik === 0 && !t.warnaBaru); }
  /** Untuk tes: gambar yang sedang tampil, dibaca langsung setelah digambar. */
  potret() { for (const t of this.tempat) t.kotor = true; this.gambar(); return this.el.toDataURL(); }
  tutup() {
    if (this.mati) return;
    this.mati = true;
    cancelAnimationFrame(this.bingkai);
    this.pantau.disconnect();
    buang(this.scene);
    this.layar.geometry.dispose();
    this.layar.material.dispose();
    for (const rt of this.rt) rt.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.el.remove();
  }
}
