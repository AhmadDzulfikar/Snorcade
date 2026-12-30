/** Halaman bantu puzzle: lihat semua gaya potongan dan coba satu meja sendirian. Tidak ikut ter-deploy. */
import { mejaBaru, tumpahkan } from "../../shared/puzzle/aturan";
import { sisaKeping, susunSatu } from "../../shared/puzzle/otomatis";
import { MejaPemain } from "../../shared/puzzle/pemain";
import { BISA_KEJUTAN, GAYA, type Gaya, garisKeping, NAMA_GAYA, periksa, type Potongan, pusatKeping, tetanggaSemua } from "../../shared/puzzle/potong";
import { h } from "../ui/dom";
import { jalurKeping, lukisKeping, panggangAtlas } from "../puzzle/atlas";
import { gambarDari, kecilkan, kerjakan } from "../puzzle/bahan";
import { alamatBesar, GAMBAR } from "../puzzle/gambar";
import { MejaPuzzle, mulaiMeja } from "../puzzle/meja";
import "../style.css";

const pilih = <T extends string | number>(isi: readonly T[], kini: T, nama: (x: T) => string = String) => { const s = h("select", {}, ...isi.map((x) => h("option", { value: x }, nama(x)))); s.value = String(kini); return s; };
const gambar = pilih(GAMBAR.map((g) => g.id), "starry-night");
const gaya = pilih(GAYA, "klasik", (g) => NAMA_GAYA[g]);
const jumlah = pilih([60, 150, 300, 500, 1000, 1500, 2000], 150);
const mode = pilih(["garis", "polos"] as const, "polos");
const benih = h("input", { type: "number", value: 1, style: "width:80px" });
const renggang = h("input", { type: "range", min: 0, max: 60, value: 22 });
const kejutan = h("input", { type: "checkbox" });
const kabar = h("b", {});
const wadah = h("div", { style: "position:absolute;inset:52px 0 0;overflow:auto;background:#2f5d50" });
document.querySelector("#app")!.append(h("div", { style: "position:absolute;inset:0 0 auto;height:52px;display:flex;gap:10px;align-items:center;padding:0 12px;background:#f3e3c3;font-size:15px" }, gambar, gaya, jumlah, mode, "seed", benih, "renggang", renggang, h("label", {}, kejutan, " kejutan"), h("button", { onclick: () => void lihat() }, "Potong"), h("button", { onclick: () => void main() }, "Mainkan"), h("button", { onclick: () => void selesaikan(5) }, "Selesaikan sampai tersisa 5"), kabar), wadah);

let p: Potongan | null = null;
let g: HTMLCanvasElement | null = null;
let meja: { hancur: () => void; scene: MejaPuzzle; pemain: MejaPemain } | null = null;
async function siapkan() {
  meja?.hancur(); meja = null;
  kabar.textContent = "Memotong...";
  const i = await gambarDari(await (await fetch(alamatBesar(gambar.value))).blob());
  g = kecilkan(i, i.naturalWidth, i.naturalHeight, 3000);
  const t = performance.now();
  p = (await kerjakan({ j: "potong", o: { gaya: gaya.value as Gaya, jumlah: Number(jumlah.value), rasio: g.width / g.height, benih: Number(benih.value), kejutan: kejutan.checked && BISA_KEJUTAN.includes(gaya.value as Gaya) } })).p;
  const lama = Math.round(performance.now() - t);
  const c = periksa(p);
  kabar.textContent = `${p.keping.length} keping, ${lama} ms, ${c.ok ? "semuanya utuh" : `RUSAK ${c.rusak}`}`;
}
/** Semua keping direnggangkan dari tengah gambar. */
async function lihat() { await siapkan(); gambarRenggang(); }
function gambarRenggang() {
  if (!p || !g || meja) return;
  const r = 1 + Number(renggang.value) / 100;
  const s = 1500 / Math.max(p.w, p.h);
  const c = h("canvas", {});
  c.width = p.w * s * r + 80; c.height = p.h * s * r + 80;
  const k = c.getContext("2d")!;
  const sumber = kecilkan(g, g.width, g.height, 1500);
  pusatKeping(p).forEach(([x, y], i) => { const [dx, dy] = [x * s * (r - 1) + 40, y * s * (r - 1) + 40]; const j = new Path2D(); jalurKeping(j, garisKeping(p!, i), s, dx, dy); lukisKeping(k, sumber, j, dx, dy, 1.6); });
  wadah.replaceChildren(c);
}
async function main() {
  await siapkan();
  const d = { n: p!.keping.length, w: p!.w, h: p!.h, mode: mode.value as "garis" | "polos", putar: false };
  const pemain = new MejaPemain(() => {});
  pemain.meja = mejaBaru(d, tumpahkan(d, pusatKeping(p!), Number(benih.value)));
  pemain.tetangga = tetanggaSemua(p!);
  const scene = new MejaPuzzle({ pemain, potongan: p!, atlas: await panggangAtlas(p!, g!), gambar: g!, tenang: false, warnaSendiri: 0, kain: 0, bayangan: false, onGerak: () => {}, onKamera: () => {}, onSeret: () => {}, onPilih: () => {}, onPasang: () => {} });
  wadah.replaceChildren();
  const m = mulaiMeja(scene, wadah);
  meja = { hancur: m.hancur, scene, pemain };
  m.game.events.once("ready", () => void scene.muat().then(() => scene.tumpahkan()));
  const di = (e: PointerEvent): [number, number] => { const r = wadah.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  wadah.onpointerdown = (e) => scene.tekan(...di(e), e.button, e.shiftKey);
  wadah.onpointermove = (e) => scene.gerak(...di(e));
  wadah.onpointerup = (e) => scene.lepas(...di(e));
  wadah.onwheel = (e) => { e.preventDefault(); const r = wadah.getBoundingClientRect(); scene.zoom(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top); };
}
async function selesaikan(sisa: number) {
  if (!meja) await main();
  const { pemain, scene } = meja!;
  while (!scene.siap || scene.sedangTumpah) await new Promise((ok) => setTimeout(ok, 100));
  for (let n = 0; n < 9000 && sisaKeping(pemain.meja!) > sisa; n++) susunSatu(pemain);
  scene.segarkan();
  scene.semuaMeja();
  kabar.textContent = `Tersisa ${sisaKeping(pemain.meja!)}`;
}
renggang.addEventListener("input", gambarRenggang);
for (const x of [gambar, gaya, jumlah, benih, kejutan]) x.addEventListener("change", () => void lihat());
void lihat();
Object.assign(window, { __puzzleDev: { lihat, main, selesaikan, get potongan() { return p; }, get meja() { return meja; } } });
