/** Halaman /dev/suara: dengarkan, setel, dan ukur semua suara. Tidak ikut ke production. */
import { audio } from "../audio";
import { type Aturan, aturanSuara, JALUR, type Jalur, type NamaSuara } from "../audio/mix";
import isiMix from "../audio/mix.ts?raw";
import { jedaAwal, keDb, keras, panggang, puncak, SR } from "../audio/olah";
import { bikinRamai, jadiWav, LAMA_RAMAI, renderRamai, SEMUA_SUARA } from "../audio/ramai";
import { RESEP_BALAP } from "../audio/resep/balap";
import { RESEP_KATA } from "../audio/resep/kata";
import { RESEP_KUBAH } from "../audio/resep/kubah";
import { RESEP_PUZZLE } from "../audio/resep/puzzle";
import { RESEP_UMUM } from "../audio/resep/umum";
import { NAMA_JALUR, type Tetap } from "../audio/sistem";
import { SERUAN } from "../../content/player-lines";
import { CELETUKAN } from "../../content/voice-lines";
import { LETAK_BICARA } from "../audio/bicara";
import { h } from "../ui/dom";
import { pasangTombolSuara } from "../ui/tombolSuara";
import "../style.css";
import "./suara.css";

audio.siapkan();
audio.daftarkan("balap", RESEP_BALAP);
audio.daftarkan("kata", RESEP_KATA);
audio.daftarkan("kubah", RESEP_KUBAH);
audio.daftarkan("puzzle", RESEP_PUZZLE);
pasangTombolSuara();
Object.assign(window, { __audio: audio });
const AWAL = { ...JALUR };
/** Kalimat di tiap file suara, urut seperti di filenya. */
const KALIMAT: Partial<Record<string, string[]>> = Object.fromEntries(Object.keys(LETAK_BICARA).map((x) => [`${x in CELETUKAN ? "bicara" : "pemain"}.${x}`, x in CELETUKAN ? Object.values(CELETUKAN[x as keyof typeof CELETUKAN]).flat().map(([t]) => t) : Object.values(SERUAN).flat() as string[]]));
const semua = { ...RESEP_UMUM, ...RESEP_BALAP, ...RESEP_KATA, ...RESEP_KUBAH, ...RESEP_PUZZLE };

const siap = h("p", { class: "info" }, "Klik di mana saja untuk menyalakan audio, lalu tunggu sebentar sampai semua suara jadi.");
const status = h("output", {}, "0 suara");
const tinggi = h("i", {});
const angka = h("output", {}, "-∞ dB");

// Slider tiap jalur, dalam dB.
const sliders = NAMA_JALUR.map((n) => {
  const nilai = h("output", {}, `${JALUR[n]} dB`);
  const g = h("input", { type: "range", min: "-40", max: "6", step: "1", value: String(JALUR[n]), "aria-label": n });
  g.addEventListener("input", () => { JALUR[n] = Number(g.value); nilai.textContent = `${g.value} dB`; audio.aturVolume(n, audio.volume[n]); });
  return h("label", {}, h("span", {}, n), g, nilai);
});
const salin = h("button", { onclick: () => {
  let t = isiMix;
  for (const n of NAMA_JALUR) t = t.replace(new RegExp(`(\\n  ${n}: )-?[\\d.]+,`), `$1${JALUR[n]},`);
  for (const [n, a] of Object.entries(ubahan)) t = t.replace(new RegExp(`("${n.replace(".", "\\.")}": a\\("[^"]*", "[^"]*", \\d, )-?[\\d.]+`), `$1${a}`);
  void navigator.clipboard.writeText(t).then(() => { salin.textContent = "Tersalin!"; setTimeout(() => (salin.textContent = "Salin isi mix.ts"), 1500); });
} }, "Salin isi mix.ts");

let jalan = 0;
const ramai = h("button", { class: "ramai", onclick: () => {
  if (!audio.ctx || jalan) return;
  const r = bikinRamai(audio);
  const t0 = audio.ctx.currentTime;
  audio.puncakBersamaan = 0;
  const maju = () => {
    const t = audio.ctx!.currentTime - t0;
    ramai.textContent = `Simulasi ramai: ${Math.min(LAMA_RAMAI, t).toFixed(1)} detik, terbanyak ${audio.puncakBersamaan} suara`;
    if (t < LAMA_RAMAI) { r.langkah(t); jalan = requestAnimationFrame(maju); } else { r.selesai(); jalan = 0; }
  };
  maju();
} }, "Simulasi ramai (10 detik)");
const unduh = h("button", { onclick: () => void renderRamai().then((r) => {
  hasil.textContent = JSON.stringify(r.ukur, null, 1);
  const a = h("a", { href: URL.createObjectURL(new Blob([jadiWav(r.kiri, r.kanan, r.sr)], { type: "audio/wav" })), download: "simulasi-ramai.wav" });
  a.click();
}) }, "Render ke WAV dan ukur");
const hasil = h("pre", {});

// Tombol tiap suara. Loop jadi saklar.
const ubahan: Partial<Record<NamaSuara, number>> = {};
const loop = new Map<NamaSuara, Tetap>();
const grup = new Map<string, HTMLElement>();
for (const n of SEMUA_SUARA) {
  const a: Aturan = aturanSuara(n);
  let g = grup.get(a.kelompok);
  if (!g) { g = h("div", { class: "daftar" }); grup.set(a.kelompok, g); }
  const vol = h("input", { type: "number", step: "1", value: String(a.vol), "aria-label": `Volume ${n}` });
  vol.addEventListener("change", () => { a.vol = Number(vol.value); ubahan[n] = a.vol; loop.get(n)?.atur(a.vol); });
  // Orang bicara: tiap klik kalimat berikutnya, dan tulisannya ikut tampil.
  const isi = KALIMAT[n];
  let ke = -1;
  const main = h("button", { onclick: () => {
    if (isi) { ke = (ke + 1) % isi.length; main.textContent = `${n} ${ke + 1}/${isi.length}: ${isi[ke]}`; audio.emit(n, { variasi: ke, tingkat: 2 }); return; }
    if (!a.loop) { audio.emit(n); return; }
    const ada = loop.get(n);
    if (ada) { audio.matikan(ada, 0.2); loop.delete(n); } else { const s = audio.loop(n); if (s) { s.atur(a.vol); loop.set(n, s); } }
    main.classList.toggle("nyala", loop.has(n));
  } }, n, a.loop ? " (loop)" : "");
  g.append(h("div", { class: "satu" }, main, vol, h("span", { class: a.sementara ? "sementara" : "final" }, a.sementara ? "sementara" : "final"), h("small", { "data-ukur": n }, `${a.jalur}, tingkat ${a.tingkat}`)));
}
const ukur = h("button", { onclick: () => {
  for (const n of SEMUA_SUARA) {
    const a: Aturan = aturanSuara(n);
    const d = panggang(n, semua[n]!, 0, a.loop === true);
    document.querySelector(`[data-ukur="${n}"]`)!.textContent = `${a.jalur}, tingkat ${a.tingkat}, ${(d.length / SR).toFixed(2)} dtk, keras ${keras(d).toFixed(0)}, puncak ${keDb(puncak(d)).toFixed(0)} dB, jeda ${(jedaAwal(d) * 1000).toFixed(0)} ms`;
  }
} }, "Ukur semua suara");

document.getElementById("app")!.append(h("div", { class: "halamanSuara" },
  h("aside", {}, h("h2", {}, "Setel suara"), siap, h("div", { class: "meter" }, tinggi), h("div", { class: "barisDev" }, angka, status), ...sliders, ramai, unduh, ukur, salin,
    h("button", { onclick: () => { audio.hentikanSemua(); loop.clear(); document.querySelectorAll(".nyala").forEach((e) => e.classList.remove("nyala")); } }, "Hentikan semua"),
    h("button", { onclick: () => { for (const [i, n] of NAMA_JALUR.entries()) { const g = sliders[i]!.querySelector("input")!; g.value = String(AWAL[n as Jalur]); g.dispatchEvent(new Event("input")); } } }, "Kembalikan slider"), hasil),
  h("main", {}, ...[...grup].map(([nama, g]) => h("section", {}, h("h3", {}, nama), g)))));

let meter: AnalyserNode | null = null;
const data = new Float32Array(2048);
let tahan = 0;
function layar() {
  requestAnimationFrame(layar);
  if (!audio.ctx) return;
  if (!meter) { meter = audio.meter(); audio.siapkanBicara(Object.keys(LETAK_BICARA).map((x) => [x, `${x in CELETUKAN ? "bicara" : "pemain"}.${x}` as NamaSuara] as const)); audio.panggangkan(SEMUA_SUARA.filter((n) => !KALIMAT[n]), () => { siap.textContent = "Semua suara siap. Pakai headphone dulu, lalu coba speaker HP."; }); }
  meter?.getFloatTimeDomainData(data);
  tahan = Math.max(puncak(data), tahan * 0.95);
  const db = keDb(tahan);
  tinggi.style.transform = `scaleX(${Math.max(0, Math.min(1, (db + 48) / 48))})`;
  angka.textContent = `puncak ${db.toFixed(0)} dB`;
  const c = audio.hitung();
  status.textContent = `${c.total} dari ${audio.batas} suara`;
}
layar();
