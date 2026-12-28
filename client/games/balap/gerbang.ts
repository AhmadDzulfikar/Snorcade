import * as THREE from "three";
import type { Jalur } from "../../../shared/balap/jalur";
import { C } from "../../art/svg";
import { Rakit } from "./rakit";

/** Gerbang start dengan tiga lampu, dan kura-kura petugas yang memegang bendera. */
export function bikinGerbang(j: Jalur) {
  const akar = new THREE.Group();
  const p = j.titik(9, 0);
  akar.position.set(p.x, p.y, p.z);
  akar.rotation.y = -p.arah;
  const t = j.tembok[9]! + 0.4;
  const rapat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const r = new Rakit();
  for (const z of [-t, t]) for (let k = 0; k < 4; k++) r.cincin(0.53, 0.12, k % 2 ? C.kunyit : C.tomat, { di: [0, 0.9 + k * 1.5, z], putar: [Math.PI / 2, 0, 0] });
  for (const z of [-t, t]) r.tabung(0.45, 0.55, 7.4, C.krem, { di: [0, 3.7, z] }, 12).bola(0.75, C.tomat, { di: [0, 7.7, z] }, 1);
  r.kotak(0.8, 1.9, t * 2 + 0.6, C.tomat, { di: [0, 6.4, 0] }, 0.3).kotak(1, 1.5, 6.4, C.tinta, { di: [-0.05, 6.4, 0] }, 0.3);
  for (let k = 0; k < 8; k++) for (let b = 0; b < 2; b++) for (const s of [-1, 1]) r.kotak(0.9, 0.5, 0.5, (k + b) % 2 ? C.tinta : C.susu, { di: [0, 6.15 + b * 0.5, s * (3.6 + k * 0.5)] }, 0.02);
  akar.add(new THREE.Mesh(r.geometri(), rapat));
  const lampu = [-1.9, 0, 1.9].map((z) => {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 2), new THREE.MeshBasicMaterial({ color: "#3A4A52" }));
    o.position.set(-0.55, 6.4, z);
    akar.add(o);
    return o;
  });

  // Kura-kura berdiri di pinggir, menghadap para pembalap.
  const kulit = "#B9CF6E";
  const kura = new THREE.Group();
  kura.position.set(-1, 0, j.setengah[9]! + 1.7);
  kura.rotation.y = Math.PI * 0.86;
  const badan = new Rakit()
    // Tempurung di punggung dengan kotak-kotak, perut krem
    .bola(1.12, "#D98F2B", { di: [-0.32, 1.5, 0], skala: [0.78, 1.06, 1] }, 3).cincin(1.05, 0.14, C.kunyit, { di: [-0.12, 1.5, 0], putar: [0, Math.PI / 2, 0], skala: [1, 1.05, 1] })
    .bola(0.92, "#FBE6BE", { di: [0.08, 1.42, 0], skala: [0.7, 1, 0.92] }, 3);
  for (const [x, y, z] of [[0, 1.95, 0.4], [0, 1.95, -0.4], [0, 1.2, 0], [0, 1.45, 0.75], [0, 1.45, -0.75]] as const) badan.bola(0.3, "#B9731E", { di: [-1.08 - x + Math.abs(z) * 0.18, y, z], skala: [0.35, 1, 1] }, 1);
  badan.bola(0.74, kulit, { di: [0.2, 2.92, 0], skala: [1, 0.94, 1.02] }, 3)
    // Helm merah bergaris, sama seperti di lobby
    .kubah(0.8, 1.5, C.tomat, { di: [0.14, 2.98, 0], putar: [0, 0, 0.3] }).kotak(0.95, 0.09, 0.26, C.susu, { di: [0.02, 3.76, 0], putar: [0, 0, 0.12] }, 0.04).bola(0.14, C.kunyit, { di: [0.24, 2.86, 0.76] }, 1).bola(0.14, C.kunyit, { di: [0.24, 2.86, -0.76] }, 1);
  for (const s of [-1, 1]) {
    badan.bola(0.2, C.susu, { di: [0.78, 2.98, s * 0.28], skala: [0.6, 1.1, 1] }, 2).bola(0.115, C.tinta, { di: [0.9, 2.98, s * 0.27], skala: [0.6, 1.15, 1] }, 1).bola(0.04, C.susu, { di: [0.96, 3.05, s * 0.23] }, 0).bola(0.13, C.permen, { di: [0.74, 2.68, s * 0.47], skala: [0.5, 0.7, 1] }, 1)
      .bola(0.42, kulit, { di: [0.16, 0.3, s * 0.5], skala: [1.25, 0.75, 1] }, 2);
  }
  badan.cincin(0.17, 0.035, "#4A2F1B", { di: [0.9, 2.68, 0], putar: [Math.PI, Math.PI / 2, 0] }, Math.PI)
    // Lengan kiri di pinggang
    .bola(0.27, kulit, { di: [0.12, 1.62, -1.02], putar: [0.5, 0, 0], skala: [0.9, 1.7, 0.85] }, 2);
  const tubuh = new THREE.Mesh(badan.redup(0, 0.9, 0.3).geometri(), rapat);
  kura.add(tubuh);
  const lengan = new THREE.Group();
  lengan.position.set(0.1, 1.95, 0.86);
  const bendera = new Rakit().bola(0.27, kulit, { di: [0, 0.42, 0.12], skala: [0.85, 1.9, 0.85] }, 2).bola(0.24, kulit, { di: [0.02, 0.95, 0.16] }, 2).tabung(0.05, 0.05, 2.5, C.krem, { di: [0.02, 1.95, 0.16] }, 7).bola(0.1, C.kunyit, { di: [0.02, 3.24, 0.16] }, 1);
  for (let a = 0; a < 5; a++) for (let b = 0; b < 4; b++) bendera.kotak(0.05, 0.27, 0.27, (a + b) % 2 ? C.tinta : C.susu, { di: [0.02 + Math.sin(a * 0.9) * 0.05, 2.2 + b * 0.27, 0.34 + a * 0.27] }, 0.01);
  lengan.add(new THREE.Mesh(bendera.geometri(), rapat));
  kura.add(lengan);
  kura.traverse((o) => { o.castShadow = true; });
  akar.add(kura);

  return {
    akar,
    lampu(n: number) {
      lampu.forEach((o, i) => o.material.color.set(n > 3 ? "#7BE0A6" : i < n ? "#FF5A3D" : "#3A4A52"));
    },
    perbarui(t: number) {
      lengan.rotation.x = Math.sin(t * 5) * 0.5 - 0.2;
      kura.position.y = Math.abs(Math.sin(t * 2.5)) * 0.12;
    },
  };
}
