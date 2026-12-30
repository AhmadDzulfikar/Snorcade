import { garisKeping, type Potongan } from "../../shared/puzzle/potong";

/** Tempat satu keping di dalam atlas, dan letaknya terhadap gambar asli. Satuannya piksel atlas. */
export interface Petak { hal: number; x: number; y: number; w: number; h: number; /** Pojok kiri atas petak ini di gambar asli, dalam satuan potong. */ ax: number; ay: number }
export interface Atlas { halaman: HTMLCanvasElement[]; petak: Petak[]; /** Piksel atlas per satuan potong. */ skala: number; garis: Int32Array[] }
export const SISI_ATLAS = 4096;
const TEPI = 3;
export const pangkatDua = (n: number) => 2 ** Math.ceil(Math.log2(Math.max(1, n)));

function susun(kotak: readonly [number, number, number, number][], skala: number, sisi: number): { petak: Petak[]; hal: number } | null {
  const ukur = kotak.map(([x0, y0, x1, y1], i) => ({ i, w: Math.ceil((x1 - x0) * skala) + TEPI * 2, h: Math.ceil((y1 - y0) * skala) + TEPI * 2 }));
  if (ukur.some((u) => u.w > sisi || u.h > sisi)) return null;
  ukur.sort((a, b) => b.h - a.h);
  const petak: Petak[] = new Array(kotak.length);
  let [hal, x, y, t] = [0, 0, 0, 0];
  for (const u of ukur) {
    if (x + u.w > sisi) { x = 0; y += t; t = 0; }
    if (y + u.h > sisi) { hal++; x = 0; y = 0; t = 0; }
    petak[u.i] = { hal, x, y, w: u.w, h: u.h, ax: kotak[u.i]![0] - TEPI / skala, ay: kotak[u.i]![1] - TEPI / skala };
    x += u.w;
    t = Math.max(t, u.h);
  }
  return { petak, hal: hal + 1 };
}
export function jalurKeping(k: CanvasRenderingContext2D | Path2D, t: ArrayLike<number>, s: number, dx: number, dy: number) {
  for (let i = 0; i < t.length; i += 2) { const [x, y] = [t[i]! * s + dx, t[i + 1]! * s + dy]; if (i) k.lineTo(x, y); else k.moveTo(x, y); }
  k.closePath();
}
/** Satu keping dari gambar sumbernya, lengkap dengan sisi terang dan gelapnya. */
export function lukisKeping(c: CanvasRenderingContext2D, sumber: CanvasImageSource, jalur: Path2D, dx: number, dy: number, tebal: number) {
  c.save();
  c.clip(jalur);
  c.drawImage(sumber, dx, dy);
  c.lineJoin = "round";
  // Sisi terang jatuh di kiri atas karena garisnya digeser ke kanan bawah, dan sebaliknya.
  c.lineWidth = tebal * 1.5;
  c.strokeStyle = "rgba(255,250,235,0.62)";
  c.translate(tebal * 0.62, tebal * 0.62); c.stroke(jalur); c.translate(-tebal * 0.62, -tebal * 0.62);
  c.strokeStyle = "rgba(20,26,40,0.55)";
  c.translate(-tebal * 0.62, -tebal * 0.62); c.stroke(jalur); c.translate(tebal * 0.62, tebal * 0.62);
  c.restore();
  c.lineWidth = Math.max(0.8, tebal * 0.42);
  c.strokeStyle = "rgba(24,28,36,0.72)";
  c.stroke(jalur);
}
/**
 * Panggang semua keping ke paling banyak dua halaman 4096x4096. Tiap keping terasa seperti karton tebal:
 * sisi terang di kiri atas, sisi gelap di kanan bawah. `lapor` menerima 0 sampai 1.
 */
export async function panggangAtlas(p: Potongan, gambar: CanvasImageSource & { width: number; height: number }, o: { lapor?: (v: number) => void; batal?: AbortSignal; /** Batas ukuran texture di GPU ini. */ sisi?: number } = {}): Promise<Atlas> {
  const sisi = Math.min(SISI_ATLAS, o.sisi ?? SISI_ATLAS);
  const garis = p.keping.map((_, i) => garisKeping(p, i));
  const kotak = garis.map((t): [number, number, number, number] => { let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < t.length; i += 2) { a = Math.min(a, t[i]!); c = Math.max(c, t[i]!); b = Math.min(b, t[i + 1]!); d = Math.max(d, t[i + 1]!); } return [a, b, c, d]; });
  // Setajam gambar aslinya, asal muat. Tidak pernah lebih tajam dari yang ada.
  let skala = Math.min(gambar.width / p.w, 3000 / Math.max(p.w, p.h));
  let s = susun(kotak, skala, sisi);
  while (!s || s.hal > 2) { skala *= 0.965; s = susun(kotak, skala, sisi); }
  // Potongan yang sedikit tidak perlu halaman penuh. Tingginya pangkat dua, karena tanpa itu GPU tidak membuat mipmap dan gambarnya bergerigi saat jauh.
  const halaman = Array.from({ length: s.hal }, (_, h) => { const c = document.createElement("canvas"); c.width = sisi; c.height = Math.min(sisi, pangkatDua(Math.max(...s.petak.filter((q) => q.hal === h).map((q) => q.y + q.h)))); return c; });
  // Ribuan potongan kecil jauh lebih cepat dilukis CPU daripada GPU, dan hasilnya langsung siap dipakai tanpa ditunggu.
  const k = halaman.map((c) => c.getContext("2d", { willReadFrequently: true })!);
  let mulai = performance.now();
  const jeda = async (v: number) => { if (performance.now() - mulai < 14) return; o.lapor?.(v); await new Promise((ok) => setTimeout(ok)); if (o.batal?.aborted) throw new DOMException("batal", "AbortError"); mulai = performance.now(); };
  // Gambar sumbernya disiapkan sekali, lengkap dengan sisi terang dan gelap semua keping. Setelah itu tiap keping tinggal digunting.
  // Garis yang digeser ke kanan bawah selalu jatuh di dalam keping sebelah kanan bawahnya, jadi satu garis cukup untuk dua keping.
  const sumber = document.createElement("canvas");
  sumber.width = Math.round(p.w * skala); sumber.height = Math.round(p.h * skala);
  const ks = sumber.getContext("2d", { willReadFrequently: true })!;
  ks.imageSmoothingQuality = "high";
  ks.drawImage(gambar, 0, 0, sumber.width, sumber.height);
  const u = Math.sqrt((p.w * p.h) / p.keping.length) * skala;
  const tebal = Math.max(1.1, Math.min(4, u * 0.032));
  const SEKALI = 60;
  const lapis = [["rgba(255,250,235,0.62)", tebal * 1.5, tebal * 0.62], ["rgba(20,26,40,0.55)", tebal * 1.5, -tebal * 0.62], ["rgba(24,28,36,0.72)", Math.max(1.1, tebal * 0.6), 0]] as const;
  ks.lineJoin = "round"; ks.lineCap = "round";
  for (const [n, [warna, lebar, geser]] of lapis.entries()) {
    ks.strokeStyle = warna; ks.lineWidth = lebar;
    for (let i = 0; i < p.sisi.length; i += SEKALI) {
      ks.beginPath();
      for (const { t } of p.sisi.slice(i, i + SEKALI)) for (let q = 0; q < t.length; q += 2) { const [x, y] = [t[q]! * skala + geser, t[q + 1]! * skala + geser]; if (q) ks.lineTo(x, y); else ks.moveTo(x, y); }
      ks.stroke();
      await jeda(((n + i / p.sisi.length) / 3) * 0.6);
    }
  }
  for (let i = 0; i < garis.length; i++) {
    const q = s.petak[i]!;
    const c = k[q.hal]!;
    const [dx, dy] = [q.x - q.ax * skala, q.y - q.ay * skala];
    const jalur = new Path2D();
    jalurKeping(jalur, garis[i]!, skala, dx, dy);
    c.save();
    c.clip(jalur);
    // Hanya bagian gambar di balik keping ini yang disalin.
    const [x, y] = [Math.max(0, Math.floor(q.x - dx)), Math.max(0, Math.floor(q.y - dy))];
    const [w, t] = [Math.min(sumber.width - x, q.w + 2), Math.min(sumber.height - y, q.h + 2)];
    c.drawImage(sumber, x, y, w, t, x + dx, y + dy, w, t);
    c.restore();
    await jeda(0.6 + (i / garis.length) * 0.4);
  }
  sumber.width = sumber.height = 1;
  o.lapor?.(1);
  return { halaman, petak: s.petak, skala, garis };
}
