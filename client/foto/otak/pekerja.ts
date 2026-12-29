/** Worker: semua AI jalan di sini, supaya tombol dan preview tidak pernah macet. Satu worker memisahkan orang, satu lagi membaca gestur. */
import { FaceDetector, FaceLandmarker, GestureRecognizer, ImageSegmenter, type WasmFileset } from "@mediapipe/tasks-vision";
import { BERKAS_AI, type Cara, type DariPekerja, type KePekerja, SISI_MASK } from "./pesan";
import { buatPagar, maskMasukAkal, matangkan, type MukaTerukur, type Pagar, pagari, redamKedip, ubahUkuran, ukurMuka } from "./potong";

const pos = self as unknown as { postMessage(m: DariPekerja, t?: Transferable[]): void; onmessage: ((e: MessageEvent<KePekerja>) => void) | null };
const N = SISI_MASK * SISI_MASK;
let nomor = 0;
// MediaPipe menghapus pabrik mesinnya setelah sekali pakai. Alamat yang berbeda membuat modulnya dimuat ulang.
async function berkas(): Promise<WasmFileset> {
  let js = `${BERKAS_AI.mesinJs.url}?n=${nomor++}`;
  // Server development menolak import dari folder public, jadi di sana modulnya dibungkus blob.
  if (import.meta.env.DEV) js = URL.createObjectURL(new Blob([await (await fetch(js)).text()], { type: "text/javascript" }));
  return { wasmLoaderPath: js, wasmBinaryPath: new URL(BERKAS_AI.mesin.url, location.origin).href };
}

let jam = 1;
const waktu = () => (jam = Math.max(jam + 1, Math.round(performance.now())));

// ---- Memisahkan orang ----
let seg: ImageSegmenter | null = null;
let cara: Cara = "teliti-gpu";
let cepat: ImageSegmenter | null = null;
let pagar: Pagar | null = null;
let sejakPagar = 0;
const SELANG_PAGAR = 4;
let detektor: FaceDetector | null = null;
let lalu: Float32Array | null = null;
let muka: MukaTerukur[] = [];
let cek = 0;
const kecil = new OffscreenCanvas(192, 108);
const kecilCtx = kecil.getContext("2d", { willReadFrequently: true })!;

const URUTAN: Cara[] = ["teliti-gpu", "teliti-cpu", "ringan-gpu", "ringan-cpu"];
const bikinSeg = async (c: Cara) => ImageSegmenter.createFromOptions(await berkas(), {
  baseOptions: { modelAssetPath: location.origin + BERKAS_AI[c.startsWith("teliti") ? "potong" : "potongRingan"].url, delegate: c.endsWith("gpu") ? "GPU" : "CPU" },
  runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false,
});
function hitungMask(s: ImageSegmenter, c: Cara, g: ImageBitmap | OffscreenCanvas): Float32Array {
  let m: Float32Array | null = null;
  s.segmentForVideo(g, waktu(), (r) => {
    const semua = r.confidenceMasks!;
    // Model teliti: mask pertama adalah latar. Model ringan: hanya ada satu mask, yaitu orangnya.
    const teliti = c.startsWith("teliti");
    const a = semua[teliti ? 0 : semua.length - 1]!;
    const d = a.getAsFloat32Array();
    m = a.width === SISI_MASK && a.height === SISI_MASK ? new Float32Array(d) : ubahUkuran(d, a.width, a.height, SISI_MASK, SISI_MASK);
    if (teliti) for (let i = 0; i < N; i++) m[i] = 1 - m[i]!;
  });
  return m ?? new Float32Array(N);
}
/** Coba dari yang paling rapi. Kalau gagal dibuat, turun ke cara berikutnya. */
async function pasangSeg(mulai: Cara) {
  let akhir: unknown = null;
  for (const c of URUTAN.slice(URUTAN.indexOf(mulai))) {
    try {
      const s = await bikinSeg(c);
      seg?.close();
      seg = s;
      cara = c;
      return;
    } catch (e) { akhir = e; }
  }
  throw akhir instanceof Error ? akhir : new Error("Model tidak bisa dimuat");
}
let banding: ImageSegmenter | null = null;
/** GPU menyusun programnya saat pertama kali dipakai. Dilakukan sekarang, supaya preview tidak membeku nanti. */
function pemanasan(f: (k: OffscreenCanvas) => void) {
  const k = new OffscreenCanvas(256, 144);
  const c = k.getContext("2d")!;
  c.fillStyle = "#B9A58C";
  c.fillRect(0, 0, 256, 144);
  c.fillStyle = "#8A5A44";
  c.beginPath();
  c.ellipse(128, 70, 26, 34, 0, 0, 7);
  c.fill();
  f(k);
}
/** Beberapa GPU mengeluarkan mask kacau. Frame pertama dicocokkan dengan hitungan CPU. */
async function periksa(bm: ImageBitmap) {
  if (!cara.endsWith("gpu")) return;
  const m = hitungMask(seg!, cara, bm);
  if (maskMasukAkal(m)) {
    try {
      if (!banding) return;
      const b = hitungMask(banding, "ringan-cpu", bm);
      // Model ringan memang lebih kasar. Yang dicari cuma beda yang keterlaluan.
      let beda = 0;
      for (let i = 0; i < N; i++) beda += Math.abs(m[i]! - b[i]!);
      if (beda / N < 0.45) return;
    } catch { return; } finally { banding?.close(); banding = null; }
  }
  await pasangSeg(cara === "teliti-gpu" ? "teliti-cpu" : "ringan-cpu");
  pos.postMessage({ t: "siap", cara });
}
function cariMuka(bm: ImageBitmap | OffscreenCanvas): MukaTerukur[] {
  if (!detektor) return [];
  const { width: w, height: h } = bm;
  const d = detektor.detectForVideo(bm, waktu()).detections;
  kecil.width = 192;
  kecil.height = Math.round((192 * h) / w);
  kecilCtx.drawImage(bm, 0, 0, kecil.width, kecil.height);
  const px = kecilCtx.getImageData(0, 0, kecil.width, kecil.height).data;
  const hasil = d.filter((x) => x.boundingBox && x.boundingBox.width / w > 0.035).map((x) => { const b = x.boundingBox!; return ukurMuka(px, kecil.width, kecil.height, { x: b.originX / w, y: b.originY / h, w: b.width / w, h: b.height / h }); });
  // Paling banyak dua orang: yang mukanya paling besar. Urut dari kiri.
  return hasil.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 2).sort((a, b) => a.x - b.x);
}
const ke8 = (m: Float32Array) => { const o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = Math.max(0, Math.min(255, m[i]! * 255)); return o; };

/** Foto resolusi penuh: mask dihitung ulang, lalu daerah tiap kepala dihitung lagi dari dekat supaya rambut dan kerudung rapi. */
function foto(n: number, bm: ImageBitmap) {
  const { width: w, height: h } = bm;
  const mk = Math.min(1024, Math.round(w / 2));
  const mh = Math.round((mk * h) / w);
  const dasar = ubahUkuran(hitungMask(seg!, cara, bm), SISI_MASK, SISI_MASK, mk, mh);
  const m = cariMuka(bm);
  const potong = new OffscreenCanvas(512, 512);
  const pc = potong.getContext("2d", { willReadFrequently: true })!;
  const dekat = (cx: number, cy: number, sisi: number) => {
    const x0 = Math.round(Math.max(0, Math.min(w - sisi, cx - sisi / 2)));
    const y0 = Math.round(Math.max(0, Math.min(h - sisi, cy - sisi / 2)));
    pc.drawImage(bm, x0, y0, sisi, sisi, 0, 0, 512, 512);
    const d = hitungMask(seg!, cara, potong);
    const f = mk / w;
    const [ax, ay, L] = [Math.round(x0 * f), Math.round(y0 * f), Math.round(sisi * f)];
    const u = ubahUkuran(d, SISI_MASK, SISI_MASK, L, L);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const X = ax + x, Y = ay + y;
      if (X >= mk || Y >= mh) continue;
      // Pinggir potongan kurang bisa dipercaya, kecuali kalau itu memang pinggir foto.
      const tepi = Math.min(x + (x0 <= 0 ? L : 0), L - 1 - x + (x0 + sisi >= w ? L : 0), y + (y0 <= 0 ? L : 0), L - 1 - y + (y0 + sisi >= h ? L : 0)) / (L * 0.16);
      const b = Math.min(1, tepi);
      const i = Y * mk + X;
      dasar[i] = dasar[i]! * (1 - b) + u[y * L + x]! * b;
    }
  };
  const sisiMaks = Math.min(w, h);
  if (cara.startsWith("teliti")) for (const k of m) dekat((k.x + k.w / 2) * w, (k.y + k.h * 0.5) * h, Math.min(sisiMaks, Math.max(256, k.w * w * 3.3)));
  const c = new OffscreenCanvas(w, h);
  const cc = c.getContext("2d", { willReadFrequently: true })!;
  cc.drawImage(bm, 0, 0);
  const r = matangkan(cc.getImageData(0, 0, w, h).data, w, h, dasar, mk, mh);
  bm.close();
  pos.postMessage({ t: "foto", n, w, h, warna: r.warna, alfa: r.alfa, muka: m }, [r.warna.buffer, r.alfa.buffer]);
}

// ---- Gestur dan ekspresi ----
let gestur: GestureRecognizer | null = null;
let wajah: FaceLandmarker | null = null;
let orang = 1;
async function pasangEfek() {
  for (const delegate of ["GPU", "CPU"] as const) {
    try {
      gestur = await GestureRecognizer.createFromOptions(await berkas(), { baseOptions: { modelAssetPath: location.origin + BERKAS_AI.gestur.url, delegate }, runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: 0.55, minTrackingConfidence: 0.5 });
      wajah = await FaceLandmarker.createFromOptions(await berkas(), { baseOptions: { modelAssetPath: location.origin + BERKAS_AI.wajah.url, delegate }, runningMode: "VIDEO", numFaces: 1, outputFaceBlendshapes: true });
      return;
    } catch (e) { gestur?.close(); gestur = null; if (delegate === "CPU") throw e; }
  }
}

pos.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.t === "siap") {
      await pasangSeg(m.paksa ?? "teliti-gpu");
      detektor = await FaceDetector.createFromOptions(await berkas(), { baseOptions: { modelAssetPath: location.origin + BERKAS_AI.muka.url, delegate: "CPU" }, runningMode: "VIDEO", minDetectionConfidence: 0.5 });
      banding = await bikinSeg("ringan-cpu").catch(() => null);
      // Model cepat disiapkan sekalian. Kalau ditunda, preview membeku sedetik di tengah sesi.
      if (cara === "teliti-gpu") cepat = await bikinSeg("ringan-gpu").catch(() => null);
      pemanasan((k) => { hitungMask(seg!, cara, k); if (cepat) hitungMask(cepat, "ringan-gpu", k); cariMuka(k); });
      pos.postMessage({ t: "siap", cara });
    } else if (m.t === "bingkai") {
      const t = performance.now();
      if (!seg) { m.bm.close(); pos.postMessage({ t: "bingkai", n: m.n, mask: null, muka: null, lama: 0 }); return; }
      if (cek++ === 0) await periksa(m.bm);
      let kini: Float32Array;
      if (m.irit && cepat && cara === "teliti-gpu") {
        if (!pagar || ++sejakPagar >= SELANG_PAGAR) { pagar = buatPagar(hitungMask(seg, cara, m.bm), SISI_MASK, SISI_MASK); sejakPagar = 0; }
        kini = hitungMask(cepat, "ringan-gpu", m.bm);
        pagari(kini, pagar);
      } else { pagar = null; kini = hitungMask(seg, cara, m.bm); }
      if (lalu) redamKedip(lalu, kini); else lalu = kini;
      if (m.muka) muka = cariMuka(m.bm);
      const mask = ke8(lalu);
      m.bm.close();
      pos.postMessage({ t: "bingkai", n: m.n, mask, muka: m.muka ? muka : null, lama: performance.now() - t }, [mask.buffer]);
    } else if (m.t === "foto") {
      foto(m.n, m.bm);
    } else if (m.t === "efek-siap") {
      await pasangEfek();
      pemanasan((k) => { gestur!.recognizeForVideo(k, waktu()); wajah!.detectForVideo(k, waktu()); });
      pos.postMessage({ t: "efek-siap" });
    } else {
      const t = performance.now();
      const jm = waktu();
      // Mencari tangan yang tidak ada itu mahal, jadi batasnya mengikuti jumlah orang.
      if (m.orang !== orang) { orang = m.orang; await gestur?.setOptions({ numHands: orang * 2 }); await wajah?.setOptions({ numFaces: orang }); }
      const g = m.tangan ? gestur?.recognizeForVideo(m.bm, jm) : null;
      const w = m.wajah ? wajah?.detectForVideo(m.bm, jm) : null;
      m.bm.close();
      pos.postMessage({
        t: "efek", n: m.n, lama: performance.now() - t,
        tangan: g ? g.landmarks.map((l, i) => ({ titik: l.map(({ x, y, z }) => ({ x, y, z })), nama: g.gestures[i]?.[0]?.categoryName ?? "None", skor: g.gestures[i]?.[0]?.score ?? 0, kanan: g.handedness[i]?.[0]?.categoryName === "Right" })) : null,
        wajah: w ? w.faceLandmarks.map((l, i) => {
          const b = new Map(w.faceBlendshapes[i]?.categories.map((c) => [c.categoryName, c.score]));
          const v = (k: string) => b.get(k) ?? 0;
          return { titik: l.map(({ x, y, z }) => ({ x, y, z })), kerucut: v("mouthPucker"), corong: v("mouthFunnel"), buka: v("jawOpen"), senyum: (v("mouthSmileLeft") + v("mouthSmileRight")) / 2 };
        }) : null,
      });
    }
  } catch (x) {
    if (m.t === "bingkai") { m.bm.close(); pos.postMessage({ t: "bingkai", n: m.n, mask: null, muka: null, lama: 0 }); return; }
    pos.postMessage({ t: "gagal", pesan: x instanceof Error ? x.message : String(x) });
  }
};
