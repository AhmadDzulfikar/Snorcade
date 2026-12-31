import * as THREE from "three";
import { C } from "../../art/svg";
import { Gabung } from "./gabung";
import { Rakit } from "./rakit";

const HITAM = "#2A343B";
/** Ban rebah: bentuk donat gemuk dengan tapak datar. Pita tengahnya putih, jadi bisa diwarnai per instance. */
function satuBan(r: Rakit, y: number, besar: number, putar: number, sisi: number) {
  const t = (a: number[][], w: string) => r.tambah(new THREE.LatheGeometry(a.map(([x, h]) => new THREE.Vector2(x! * besar, h!)), sisi), w, { di: [0, y, 0], putar: [0, putar, 0] });
  t([[0.4, 0.1], [0.42, 0.02], [0.66, 0], [0.82, 0.07], [0.86, 0.16]], HITAM);
  t([[0.86, 0.16], [0.88, 0.28], [0.86, 0.4]], "#FFFFFF");
  t([[0.86, 0.4], [0.82, 0.49], [0.66, 0.56], [0.42, 0.54], [0.38, 0.44], [0.4, 0.1]], "#36434B");
}
export const ban = (hemat: boolean) => { const r = new Rakit(); satuBan(r, 0, 1, 0, hemat ? 7 : 9); satuBan(r, 0.56, 0.95, 0.3, hemat ? 7 : 9); return r.geometri(); };

const DAUN = ["#3E9A63", "#57AE72", "#2F8557"] as const;
/** Satu pelepah: melengkung ke bawah, terlipat di tulang tengah, dan bertepi gerigi. */
export function pelepah(panjang: number, lebar: number, naik: number, n: number) {
  const pos: number[] = [];
  const titik = (f: number, sisi: number) => {
    const x = panjang * f * (1 - f * 0.12);
    const y = Math.sin(f * 1.9) * naik - f * f * panjang * 0.62;
    const w = lebar * Math.sin(Math.PI * Math.min(0.97, 0.1 + f * 0.86)) * (sisi ? 1 : 0);
    return [x, y - w * 0.42, sisi * w];
  };
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const [f0, f1] = [i / n, (i + 1) / n];
    const [a, b, c, d] = [titik(f0, 0), titik(f1, 0), titik(f0, s), titik(Math.min(1, f1 - 0.045), s)];
    const segi = [...a!, ...b!, ...c!, ...b!, ...d!, ...c!];
    const balik = [...a!, ...c!, ...b!, ...b!, ...c!, ...d!];
    pos.push(...segi, ...balik);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
/** Pohon kelapa, batangnya melengkung dan daunnya menjuntai. */
function kelapa(tinggi: number, condong: number, hemat = false) {
  const r = new Rakit();
  const ruas = hemat ? 3 : 6;
  const daun = hemat ? 7 : 9;
  const p = (f: number) => [condong * f * f, tinggi * f] as const;
  for (let i = 0; i < ruas; i++) {
    const [x, y] = p((i + 0.5) / ruas);
    const f = i / ruas;
    r.tabung(0.2 + (1 - f) * 0.09, 0.26 + (1 - f) * 0.12, tinggi / ruas + 0.05, i % 2 ? "#B07B4C" : "#9A683D", { di: [x, y, 0], putar: [0, 0, -Math.atan((2 * condong * (i + 0.5)) / ruas / tinggi)] }, hemat ? 5 : 7);
  }
  const [ax, ay] = p(1);
  for (let k = 0; k < daun; k++) {
    const a = (k / daun) * Math.PI * 2 + 0.2;
    r.tambah(pelepah(2.9 + (k % 3) * 0.35, hemat ? 0.75 : 0.62, k % 2 ? 1 : 0.72, hemat ? 3 : 5), DAUN[k % 3]!, { di: [ax, ay + 0.12, 0], putar: [0, -a, 0] });
  }
  r.bola(0.3, DAUN[2], { di: [ax, ay + 0.12, 0] }, 1);
  if (!hemat) for (let k = 0; k < 3; k++) r.bola(0.23, "#8A5A33", { di: [ax + Math.cos(k * 2.1) * 0.3, ay - 0.18, Math.sin(k * 2.1) * 0.3] }, 1);
  return r.redup(0, 1.4, 0.35).geometri();
}
/** Pohon rimbun tiga gumpal. */
const rimbun = (a: string, b: string, c: string) => new Rakit().tabung(0.3, 0.46, 2.6, "#9A683D", { di: [0, 1.3, 0] }, 7)
  .bola(1.75, a, { di: [0, 3.5, 0], skala: [1.08, 0.88, 1] }, 2).bola(1.25, b, { di: [1, 4.3, 0.5] }, 1).bola(1.15, c, { di: [-0.95, 4.1, -0.4] }, 1).bola(0.8, b, { di: [0.1, 5.1, 0] }, 1).redup(1.6, 4.6, 0.42).geometri();
const batu = (w: string) => new Rakit().tambah(new THREE.DodecahedronGeometry(0.9, 0), w, { di: [0, 0.45, 0], skala: [1.2, 0.75, 1] }).tambah(new THREE.DodecahedronGeometry(0.55, 0), w, { di: [0.95, 0.25, 0.4] }).redup(-0.2, 1, 0.45).geometri();
function rumput(w: string[], tinggi = 0.62) {
  const r = new Rakit();
  for (let k = 0; k < 6; k++) { const a = k * 1.05; r.kerucut(0.085, tinggi * (0.75 + (k % 3) * 0.18), w[k % w.length]!, { di: [Math.cos(a) * 0.17, tinggi * 0.36, Math.sin(a) * 0.17], putar: [Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42] }, 4); }
  return r.redup(0, tinggi * 0.7, 0.35).geometri();
}
function bunga(w: string) {
  const r = new Rakit();
  for (const [x, z, t] of [[0, 0, 0.55], [0.26, 0.16, 0.4], [-0.2, 0.2, 0.45]] as const) {
    r.kerucut(0.05, t, DAUN[0], { di: [x, t / 2, z] }, 3).kerucut(0.21, 0.12, w, { di: [x, t, z], putar: [Math.PI, 0, 0] }, 5).kerucut(0.07, 0.09, C.kunyit, { di: [x, t + 0.09, z] }, 4);
  }
  return r.geometri();
}
const semak = (a: string, b: string) => new Rakit().bola(0.8, a, { di: [0, 0.5, 0], skala: [1.1, 0.85, 1] }, 1).bola(0.58, b, { di: [0.75, 0.42, 0.2] }, 1).bola(0.52, b, { di: [-0.65, 0.38, 0.32] }, 1).redup(-0.1, 1, 0.42).geometri();
const awan = () => new Rakit().bola(3.4, "#FFFDF6", { skala: [1.25, 0.72, 0.95] }, 2).bola(2.6, "#FFFDF6", { di: [3.3, -0.2, 0.4], skala: [1.15, 0.72, 0.9] }, 2).bola(2.4, "#FFFDF6", { di: [-3.4, -0.35, 0], skala: [1.2, 0.68, 0.9] }, 2).bola(2.3, "#FFFDF6", { di: [0.9, 1.5, 0], skala: [1.15, 0.8, 0.9] }, 2).bola(1.7, "#FFFDF6", { di: [-1.7, 1.2, 0.3] }, 2).redup(-2.6, 1.1, 0.17).geometri();

function payung(a: string, b: string) {
  const r = new Rakit().tabung(0.06, 0.06, 2.7, C.krem, { di: [0, 1.35, 0], putar: [0.12, 0, 0] }, 6);
  for (let k = 0; k < 10; k++) r.tambah(new THREE.ConeGeometry(1.7, 0.72, 3, 1, true, (k / 10) * Math.PI * 2, Math.PI / 5), k % 2 ? a : b, { di: [0, 2.72, 0.17], putar: [0.12, 0, 0] });
  // Handuk dan bantal kecil di bawahnya.
  return r.bola(0.1, C.tomat, { di: [0, 3.12, 0.2] }, 1).kotak(0.95, 0.06, 1.9, b, { di: [1.15, 0.05, 0.2] }, 0.03).kotak(0.95, 0.07, 0.3, C.susu, { di: [1.15, 0.055, 0.6] }, 0.03).kotak(0.7, 0.16, 0.36, a, { di: [1.15, 0.14, -0.55] }, 0.07).geometri();
}
function istanaPasir() {
  const w = "#F2CF8C";
  const r = new Rakit().kotak(2.6, 0.5, 2.1, w, { di: [0, 0.25, 0] }, 0.16).tabung(0.55, 0.62, 1.1, "#F6DBA2", { di: [0, 0.95, 0] }, 12).kerucut(0.68, 0.75, C.tomat, { di: [0, 1.85, 0] }, 12);
  for (const [x, z] of [[-1.05, -0.8], [1.05, -0.8], [-1.05, 0.8], [1.05, 0.8]] as const) {
    r.tabung(0.36, 0.42, 1, w, { di: [x, 0.5, z] }, 10);
    for (let k = 0; k < 5; k++) r.kotak(0.16, 0.18, 0.16, w, { di: [x + Math.cos(k * 1.257) * 0.28, 1.06, z + Math.sin(k * 1.257) * 0.28] }, 0.03);
  }
  return r.tabung(0.03, 0.03, 0.8, C.krem, { di: [0, 2.5, 0] }, 5).kotak(0.5, 0.28, 0.04, C.kunyit, { di: [0.26, 2.74, 0] }, 0.02).redup(-0.2, 0.9, 0.3).geometri();
}
/** Perahu cadik kecil. */
function perahu() {
  const r = new Rakit().kotak(4.4, 0.55, 1.05, "#5FB597", { di: [0, 0.45, 0] }, 0.26).kotak(4.2, 0.18, 1.12, C.krem, { di: [0, 0.72, 0] }, 0.08).kotak(3.3, 0.2, 0.7, "#8A5A33", { di: [0, 0.76, 0] }, 0.06);
  for (const s of [-1, 1]) r.kerucut(0.4, 1.1, "#5FB597", { di: [s * 2.45, 0.68, 0], putar: [0, 0, -s * 1.15], skala: [1, 1, 0.8] }, 8).tabung(0.13, 0.13, 3.6, C.kunyit, { di: [0, 0.22, s * 1.75], putar: [0, 0, Math.PI / 2] }, 7);
  for (const x of [-1, 1]) r.tabung(0.06, 0.06, 3.6, "#C98A4B", { di: [x, 0.7, 0], putar: [Math.PI / 2, 0, 0] }, 6);
  return r.bola(0.16, C.susu, { di: [2.15, 0.72, 0.42] }, 1).bola(0.16, C.susu, { di: [2.15, 0.72, -0.42] }, 1).bola(0.08, C.tinta, { di: [2.28, 0.74, 0.46] }, 1).bola(0.08, C.tinta, { di: [2.28, 0.74, -0.46] }, 1).redup(0, 0.6, 0.3).geometri();
}
const bintangLaut = () => { const r = new Rakit(); for (let k = 0; k < 5; k++) { const a = k * 1.257; r.kerucut(0.1, 0.36, "#F2805A", { di: [Math.cos(a) * 0.19, 0.05, Math.sin(a) * 0.19], putar: [0, -a, -Math.PI / 2], skala: [0.5, 1, 1] }, 4); } return r.bola(0.12, "#F79B78", { di: [0, 0.06, 0], skala: [1, 0.5, 1] }, 0).geometri(); };
const kerang = (w: string) => new Rakit().tambah(new THREE.SphereGeometry(0.24, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), w, { skala: [1, 0.55, 1.15] }).tambah(new THREE.SphereGeometry(0.15, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), C.susu, { di: [0.02, 0.06, 0], skala: [1, 0.55, 1.15] }).geometri();
const bolaPantai = () => { const r = new Rakit(); [C.tomat, C.susu, C.kunyit, C.susu, "#35607A", C.susu].forEach((w, k) => r.tambah(new THREE.SphereGeometry(0.55, 4, 9, (k / 6) * Math.PI * 2, Math.PI / 3), w, { di: [0, 0.55, 0], putar: [0.4, 0, 0.3] })); return r.geometri(); };
const papanSelancar = (a: string, b: string) => new Rakit().bola(1, a, { di: [0, 1.25, 0], skala: [0.42, 1.45, 0.09] }, 2).bola(1, b, { di: [0, 1.25, 0.03], skala: [0.1, 1.3, 0.09] }, 2).geometri();

/** Penonton hewan. Badannya sederhana, tapi langsung dikenali dari lobby. */
const penonton = {
  katak: () => new Rakit().bola(0.62, C.mint, { di: [0, 0.6, 0], skala: [1.08, 0.95, 1] }).bola(0.42, C.krem, { di: [0, 0.5, 0.3], skala: [1, 0.9, 0.75] }, 1).bola(0.23, C.mint, { di: [-0.27, 1.17, 0.15] }, 1).bola(0.23, C.mint, { di: [0.27, 1.17, 0.15] }, 1)
    .bola(0.15, C.susu, { di: [-0.27, 1.2, 0.29] }, 1).bola(0.15, C.susu, { di: [0.27, 1.2, 0.29] }, 1).bola(0.075, C.tinta, { di: [-0.27, 1.2, 0.41] }, 1).bola(0.075, C.tinta, { di: [0.27, 1.2, 0.41] }, 1).bola(0.12, C.permen, { di: [-0.42, 0.88, 0.42] }, 1).bola(0.12, C.permen, { di: [0.42, 0.88, 0.42] }, 1)
    .bola(0.2, "#68B795", { di: [-0.62, 0.95, 0.12], skala: [0.7, 1.5, 0.7] }, 1).bola(0.2, "#68B795", { di: [0.62, 0.95, 0.12], skala: [0.7, 1.5, 0.7] }, 1).geometri(),
  kudanil: () => new Rakit().bola(0.72, C.permen, { di: [0, 0.66, 0], skala: [1.08, 0.95, 1] }).bola(0.5, C.permen, { di: [0, 1.42, 0.05] }).bola(0.4, "#F9BAC8", { di: [0, 1.28, 0.42], skala: [1.35, 0.8, 0.8] }).bola(0.13, "#E98BA0", { di: [-0.32, 1.86, 0] }, 1).bola(0.13, "#E98BA0", { di: [0.32, 1.86, 0] }, 1)
    .bola(0.07, C.tinta, { di: [-0.2, 1.62, 0.47] }, 1).bola(0.07, C.tinta, { di: [0.2, 1.62, 0.47] }, 1).bola(0.05, "#B8546B", { di: [-0.15, 1.36, 0.75] }, 1).bola(0.05, "#B8546B", { di: [0.15, 1.36, 0.75] }, 1).bola(0.2, C.permen, { di: [-0.75, 1.1, 0.1], skala: [0.7, 1.6, 0.7] }, 1).bola(0.2, C.permen, { di: [0.75, 1.1, 0.1], skala: [0.7, 1.6, 0.7] }, 1).geometri(),
  hantu: () => new Rakit().bola(0.55, "#A9744A", { di: [0, 0.68, 0], skala: [1, 1.2, 0.95] }).bola(0.36, "#E9C79B", { di: [0, 0.5, 0.28], skala: [1, 1.1, 0.7] }, 1).bola(0.23, C.krem, { di: [-0.2, 1, 0.35], skala: [1, 1, 0.5] }, 1).bola(0.23, C.krem, { di: [0.2, 1, 0.35], skala: [1, 1, 0.5] }, 1).bola(0.1, C.tinta, { di: [-0.19, 1, 0.47] }, 1).bola(0.1, C.tinta, { di: [0.19, 1, 0.47] }, 1)
    .kerucut(0.09, 0.2, C.kunyit, { di: [0, 0.88, 0.54], putar: [Math.PI, 0, 0] }, 5).kerucut(0.13, 0.32, "#A9744A", { di: [-0.3, 1.36, 0], putar: [0, 0, 0.35] }, 5).kerucut(0.13, 0.32, "#A9744A", { di: [0.3, 1.36, 0], putar: [0, 0, -0.35] }, 5).bola(0.2, "#8A5A33", { di: [-0.55, 0.85, 0], skala: [0.5, 1.5, 0.9] }, 1).bola(0.2, "#8A5A33", { di: [0.55, 0.85, 0], skala: [0.5, 1.5, 0.9] }, 1).geometri(),
};

export const BENDA = {
  ban, kelapaA: (h: boolean) => kelapa(6.4, 1.5, h), kelapaB: (h: boolean) => kelapa(5, -0.9, h), kelapaC: (h: boolean) => kelapa(7.6, 2.6, h),
  rimbunA: () => rimbun("#4FA574", "#63B884", "#3E9A63"), rimbunB: () => rimbun("#7DBB6B", "#93CB79", "#69A95B"),
  batuA: () => batu("#B9A58C"), batuB: () => batu("#8FA0A3"), rumputA: () => rumput(["#5FB57F", "#79C796", "#4FA26E"]), rumputPasir: () => rumput(["#B7C46C", "#9DB35C", "#CDD68A"], 0.75),
  bungaA: () => bunga(C.permen), bungaB: () => bunga(C.susu), semakA: () => semak("#4FA574", "#66BB88"), semakB: () => semak("#74B565", "#8FCB79"), awan,
  payungA: () => payung(C.tomat, C.krem), payungB: () => payung("#35607A", C.kunyit), payungC: () => payung("#5FB597", C.permen), istanaPasir, perahu, bintangLaut, kerangA: () => kerang(C.permen), kerangB: () => kerang(C.kunyit), bolaPantai,
  papanA: () => papanSelancar(C.tomat, C.susu), papanB: () => papanSelancar("#5FB597", C.kunyit), katak: penonton.katak, kudanil: penonton.kudanil, hantu: penonton.hantu,
} satisfies Record<string, (hemat: boolean) => THREE.BufferGeometry>;
export type NamaBenda = keyof typeof BENDA;

/** Bentuk paling ringan untuk pohon di kejauhan. */
function kelapaTitik(tinggi: number, condong: number) {
  const r = new Rakit().tabung(0.24, 0.36, tinggi + 0.2, "#9A683D", { di: [condong * 0.42, tinggi / 2, 0], putar: [0, 0, -Math.atan(condong / tinggi)] }, 4);
  for (let k = 0; k < 5; k++) r.tambah(pelepah(3.1, 0.95, 0.8, 2), DAUN[k % 3]!, { di: [condong, tinggi + 0.1, 0], putar: [0, -k * 1.257, 0] });
  return r.redup(0, 1.4, 0.35).geometri();
}
const rimbunTitik = (a: string, b: string) => new Rakit().tabung(0.34, 0.46, 2.4, "#9A683D", { di: [0, 1.2, 0] }, 4).bola(2, a, { di: [0, 3.5, 0], skala: [1.05, 0.88, 1] }, 0).bola(1.4, b, { di: [0.2, 4.6, 0], skala: [1.2, 0.8, 1] }, 0).redup(1.6, 4.6, 0.42).geometri();
const TITIK: Partial<Record<NamaBenda, () => THREE.BufferGeometry>> = { kelapaA: () => kelapaTitik(6.4, 1.5), kelapaB: () => kelapaTitik(5, -0.9), kelapaC: () => kelapaTitik(7.6, 2.6), rimbunA: () => rimbunTitik("#4FA574", "#63B884"), rimbunB: () => rimbunTitik("#7DBB6B", "#93CB79") };
/** Jarak pandang benda kecil, dalam meter. */
const JAUH: Partial<Record<NamaBenda, number>> = { rumputA: 62, rumputPasir: 62, bungaA: 55, bungaB: 55, bintangLaut: 36, kerangA: 36, kerangB: 36, semakA: 130, semakB: 130, ban: 150, katak: 120, kudanil: 120, hantu: 120, bolaPantai: 80, istanaPasir: 110, payungA: 190, payungB: 190, payungC: 190, papanA: 90, papanB: 90, batuA: 90, batuB: 90 };
/** Dari jarak ini memakai bentuk sederhana. */
const LOD: Partial<Record<NamaBenda, number>> = { kelapaA: 48, kelapaB: 48, kelapaC: 48, rimbunA: 40, rimbunB: 40, semakA: 34, semakB: 34, katak: 24, kudanil: 24, hantu: 24, papanA: 24, papanB: 24, perahu: 60, payungA: 60, payungB: 60, payungC: 60 };
const PENONTON: ReadonlySet<NamaBenda> = new Set(["katak", "kudanil", "hantu"]);
interface Isi { jenis: NamaBenda; x: number; y: number; z: number; putar: number; skala: number; warna?: string }
/** Menanam banyak benda. Semuanya digabung ke tiga kelompok: yang berbayangan, yang tidak, dan penonton yang bergerak. */
export class Tanam {
  readonly akar = new THREE.Group();
  private isi: Isi[] = [];
  private kelompok: Gabung[] = [];
  private gerak: { i: number; b: Isi }[] = [];
  private hidup: Gabung | null = null;
  constructor(private bahan: THREE.Material, private hemat: boolean) {}

  /** Bentuk satu benda, untuk yang perlu digerakkan sendiri. */
  bentuk(jenis: NamaBenda) { return BENDA[jenis](this.hemat); }
  taruh(jenis: NamaBenda, x: number, y: number, z: number, putar = 0, skala = 1, warna?: string) { this.isi.push({ jenis, x, y, z, putar, skala, warna }); }
  bangun(bayangan: ReadonlySet<NamaBenda> = new Set()) {
    const { hemat, bahan } = this;
    const skalaJauh = hemat ? 0.62 : 1;
    const [teduh, polos, hidup] = [new Gabung(bahan, { bayangan: true, skalaJauh }), new Gabung(bahan, { skalaJauh }), new Gabung(bahan, { skalaJauh })];
    const awan = new Gabung(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), { terima: false });
    const geo = new Map<NamaBenda, [THREE.BufferGeometry, THREE.BufferGeometry | undefined, THREE.BufferGeometry | undefined]>();
    const ambil = (jenis: NamaBenda) => {
      let g = geo.get(jenis);
      if (!g) {
        const tadi = Rakit.kasar;
        Rakit.kasar = 1;
        const kecil = LOD[jenis] !== undefined || hemat ? BENDA[jenis](true) : undefined;
        Rakit.kasar = 0;
        const titik = TITIK[jenis]?.();
        g = hemat ? [kecil!, titik, undefined] : [BENDA[jenis](false), kecil, titik];
        Rakit.kasar = tadi;
        geo.set(jenis, g);
      }
      return g;
    };
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const atas = new THREE.Vector3(0, 1, 0);
    for (const b of this.isi) {
      const [g, kecil, titik] = ambil(b.jenis);
      const k = b.jenis === "awan" ? awan : PENONTON.has(b.jenis) ? hidup : bayangan.has(b.jenis) ? teduh : polos;
      const i = k.taruh(k.daftar(g, { jauh: b.jenis === "awan" ? 1e4 : (JAUH[b.jenis] ?? 260), sederhana: kecil, lod: hemat && kecil ? 45 : LOD[b.jenis], titik, lod2: 105 }), m.compose(new THREE.Vector3(b.x, b.y, b.z), q.setFromAxisAngle(atas, b.putar), new THREE.Vector3(b.skala, b.skala, b.skala)), b.warna);
      if (k === hidup) this.gerak.push({ i, b });
    }
    this.kelompok = [teduh, polos, hidup, awan];
    this.hidup = hidup;
    for (const k of this.kelompok) this.akar.add(k.bangun());
    this.isi = [];
    return this.akar;
  }
  /** Benda kecil yang jauh tidak digambar. Penonton melompat-lompat dengan irama masing-masing. */
  perbarui(t: number, dekat: THREE.Vector3) {
    for (const k of this.kelompok) k.perbarui(dekat);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    for (const { i, b } of this.gerak) {
      if (Math.abs(b.x - dekat.x) + Math.abs(b.z - dekat.z) > 90) continue;
      const f = t * (5 + (i % 3)) + i * 1.7;
      const l = Math.max(0, Math.sin(f));
      const s = 1 - Math.max(0, -Math.sin(f)) * 0.12;
      this.hidup!.atur(i, m.compose(new THREE.Vector3(b.x, b.y + l * 0.45, b.z), q.setFromEuler(e.set(0, b.putar + Math.sin(f * 0.5) * 0.2, Math.sin(f) * 0.08)), new THREE.Vector3(b.skala * (2 - s), b.skala * s, b.skala * (2 - s))));
    }
  }
}

/** Langit bergradasi dengan matahari sore. Mengikuti kamera, jadi selalu jauh. */
export function langit(atas: string, tengah: string, bawah: string, matahari: THREE.Vector3, jari = 240) {
  const g = new THREE.SphereGeometry(jari, 32, 20);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { atas: { value: new THREE.Color(atas) }, tengah: { value: new THREE.Color(tengah) }, bawah: { value: new THREE.Color(bawah) }, surya: { value: matahari.clone().normalize() } },
    vertexShader: "varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 atas, tengah, bawah, surya; varying vec3 v;
      void main(){ vec3 d = normalize(v); float h = d.y;
        vec3 c = mix(bawah, tengah, smoothstep(-0.02, 0.16, h)); c = mix(c, atas, smoothstep(0.14, 0.62, h));
        float s = max(0.0, dot(d, surya)); c += vec3(1.0, 0.72, 0.38) * pow(s, 9.0) * 0.28; c = mix(c, vec3(1.0, 0.96, 0.82), smoothstep(0.9968, 0.9976, s));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.renderOrder = -10;
  return o;
}
