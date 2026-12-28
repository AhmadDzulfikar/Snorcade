/** Halaman bantu photobooth: memotong foto contoh lalu melukisnya di atas latar. Tidak ikut ter-deploy. */
import { type AdeganGL, Perender } from "../foto/gambar/perender";
import { type CahayaLatar, type Letak, orangBaru, rapikan } from "../foto/adegan";
import { cariFrame, FRAME, UKURAN } from "../foto/data/frame";
import { LATAR, muatLatar } from "../foto/data/latar";
import { lapisan, muatHuruf, susun } from "../foto/gambar/susun";
import { type HasilFoto, Otak } from "../foto/otak";
import "../style.css";
import "../foto/foto.css";

const muat = (u: string) => new Promise<HTMLImageElement>((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = u; });
const otak = new Otak();
const siap = otak.mulai();
const warnaLatar = (css: string) => { const c = document.createElement("canvas"); c.width = 1920; c.height = 1080; const g = c.getContext("2d")!; const r = g.createLinearGradient(0, 0, 0, 1080); r.addColorStop(0, css); r.addColorStop(1, "#ffffff"); g.fillStyle = r; g.fillRect(0, 0, 1920, 1080); return c; };

/** Potong satu foto, lalu lukis di beberapa latar. Hasil: kanvas berjajar. */
async function uji(url: string, latar: { css: string; cahaya: CahayaLatar }[], o: { matang?: boolean; rapikan?: boolean; aspek?: number; samakan?: number; tinggi?: number } = {}) {
  await siap;
  const img = await muat(url);
  const k = Math.min(1, 1280 / img.naturalWidth);
  const [w, h] = [Math.round(img.naturalWidth * k), Math.round(img.naturalHeight * k)];
  const p = new Perender(document.createElement("canvas"));
  const s = p.sumber();
  const kw = Math.min(960, w);
  const kh = Math.round((kw * h) / w);
  let lama = 0;
  for (let i = 0; i < 3; i++) {
    const bm = await createImageBitmap(img, { resizeWidth: kw, resizeHeight: kh, resizeQuality: "high" });
    const r = await otak.bingkai(await createImageBitmap(bm), true);
    s.muka = r.muka ?? [];
    lama = r.lama;
    if (i === 2) p.aturMentah(s, bm, kw, kh, r.mask);
    bm.close();
  }
  if (o.matang) {
    const t = performance.now();
    const f = await otak.foto(await createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }));
    lama = performance.now() - t;
    s.muka = f.muka;
    const a = new ImageData(f.w, f.h);
    for (let i = 0; i < f.alfa.length; i++) { a.data[i * 4] = a.data[i * 4 + 1] = a.data[i * 4 + 2] = f.alfa[i]!; a.data[i * 4 + 3] = 255; }
    p.aturMatang(s, new ImageData(f.warna, f.w, f.h), a, f.w, f.h);
  }
  const H = o.tinggi ?? 480;
  const aspek = o.aspek ?? w / h;
  let orang = { ...orangBaru(), mirror: false };
  if (o.rapikan) orang = rapikan(orang, s.muka, w / h, aspek);
  const W = Math.round(H * aspek);
  const lembar = document.createElement("canvas");
  lembar.width = W * latar.length;
  lembar.height = H;
  latar.forEach((l, i) => {
    const g = p.latar({ belakang: warnaLatar(l.css) }, 16 / 9, l.cahaya);
    const a: AdeganGL = { latar: g, orang: [{ sumber: s, orang: { ...orang, samakan: o.samakan ?? 0.35 } }], hapusLatar: true };
    lembar.getContext("2d")!.putImageData(p.cetak(W, H, a), i * W, 0);
    p.buangLatar(g);
  });
  p.buang();
  document.body.append(lembar);
  return { cara: otak.cara, lama: Math.round(lama), muka: s.muka, orang };
}
/** Susun satu frame lengkap di atas satu latar, dengan satu foto contoh. Dipakai menilai semua frame dan latar. */
const matangSimpan = new Map<string, Promise<HasilFoto>>();
async function susunan(url: string, frame: string, latar: string, o: { nama?: [string, string]; skala?: number; samakan?: number; letak?: Partial<Letak>; hanyaSel?: boolean } = {}) {
  await siap;
  let f = matangSimpan.get(url);
  if (!f) { f = muat(url).then(async (i) => otak.foto(await createImageBitmap(i, { resizeWidth: Math.min(1600, i.naturalWidth), resizeHeight: Math.round((Math.min(1600, i.naturalWidth) * i.naturalHeight) / i.naturalWidth), resizeQuality: "high" }))); matangSimpan.set(url, f); }
  const m = await f;
  const p = new Perender(document.createElement("canvas"));
  const s = p.sumber();
  s.muka = m.muka;
  const a = new ImageData(m.w, m.h);
  for (let i = 0; i < m.alfa.length; i++) { a.data[i * 4] = a.data[i * 4 + 1] = a.data[i * 4 + 2] = m.alfa[i]!; a.data[i * 4 + 3] = 255; }
  p.aturMatang(s, new ImageData(m.warna, m.w, m.h), a, m.w, m.h);
  const L = await muatLatar(latar);
  const gl = p.latar(L, L.aspek, L.cahaya);
  const F = cariFrame(frame);
  const skala = o.skala ?? 1;
  const sel = F.foto.map((k, i) => {
    const aspek = k.w / k.h;
    const orang = rapikan({ ...orangBaru(), mirror: i % 2 === 1 }, m.muka, m.w / m.h, aspek);
    Object.assign(orang.letak, o.letak);
    const c = document.createElement("canvas");
    c.width = Math.round(k.w * skala * (o.hanyaSel ? 2 : 1)); c.height = Math.round(k.h * skala * (o.hanyaSel ? 2 : 1));
    c.getContext("2d")!.putImageData(p.cetak(c.width, c.height, { latar: gl, orang: [{ sumber: s, orang: { ...orang, samakan: o.samakan ?? 0.35 } }], hapusLatar: true }), 0, 0);
    return c;
  });
  p.buang();
  if (o.hanyaSel) { document.body.append(sel[0]!); return; }
  await muatHuruf();
  const u = UKURAN[F.bentuk];
  const k = document.createElement("canvas");
  k.width = u.w * skala; k.height = u.h * skala;
  susun(k.getContext("2d")!, F, skala, await lapisan(F, "bawah", skala), await lapisan(F, "atas", skala), sel, { nama: o.nama ?? ["Delf", "Kirana"], tanggal: "29 Des 2026", merek: true });
  document.body.append(k);
}
Object.assign(window, { __otak: { Otak }, __uji: uji, __susunan: susunan, __daftar: { frame: FRAME.map((f) => f.id), latar: LATAR.map((l) => l.id) } });
