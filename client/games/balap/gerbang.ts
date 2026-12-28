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
  kura.add(new THREE.Mesh(new Rakit().bola(1.05, "#D98F2B", { di: [-0.35, 1.45, 0], skala: [0.8, 1.05, 1] }).bola(0.86, C.kunyit, { di: [0.12, 1.35, 0], skala: [0.7, 1, 0.92] })
    .bola(0.66, kulit, { di: [0.25, 2.75, 0] }).kubah(0.72, 1.5, C.tomat, { di: [0.22, 2.85, 0], putar: [0, 0, 0.25] }).kotak(0.5, 0.06, 0.22, C.susu, { di: [0.25, 3.55, 0] }, 0.02)
    .bola(0.15, C.susu, { di: [0.78, 2.85, 0.24] }).bola(0.15, C.susu, { di: [0.78, 2.85, -0.24] }).bola(0.085, C.tinta, { di: [0.9, 2.86, 0.24] }).bola(0.085, C.tinta, { di: [0.9, 2.86, -0.24] })
    .bola(0.36, kulit, { di: [0.1, 0.28, 0.45], skala: [1.2, 0.8, 1] }).bola(0.36, kulit, { di: [0.1, 0.28, -0.45], skala: [1.2, 0.8, 1] }).bola(0.28, kulit, { di: [0.2, 1.6, -1], skala: [1, 1.5, 0.9] }).geometri(), rapat));
  const lengan = new THREE.Group();
  lengan.position.set(0.15, 1.95, 0.85);
  const bendera = new Rakit().tabung(0.17, 0.17, 1.1, kulit, { di: [0, 0.45, 0] }, 8).tabung(0.05, 0.05, 2.2, C.krem, { di: [0, 1.7, 0] }, 6);
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) bendera.kotak(0.05, 0.3, 0.3, (a + b) % 2 ? C.tinta : C.susu, { di: [0, 1.95 + b * 0.3, 0.2 + a * 0.3] }, 0.01);
  lengan.add(new THREE.Mesh(bendera.geometri(), rapat));
  kura.add(lengan);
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
