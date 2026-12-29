import { APP_NAME } from "../../../shared/config";
import { raster } from "../../art/raster";
import { h } from "../../ui/dom";
import { type DataFrame, FRAME, lapisFrame, UKURAN } from "../data/frame";
import { KATEGORI, type Kategori, LATAR, LH, LW, polos } from "../data/latar";
import { lapisan, muatHuruf, susun } from "../gambar/susun";
import type { Panggung } from "../panggung";
import type { Sesi } from "../sesi";
import { ikonFoto } from "../seni/ikon";
import { kepala, klik, type Layar, tombol } from "./umum";

const BENTUK = { strip: "Strip", lebar: "Lebar", grid: "Grid", tunggal: "Satu foto" } as const;
const kecil = new Map<string, Promise<string>>();
/** Gambar kecil dibuat sekali, satu per satu, supaya halamannya tidak tersendat. */
let antre: Promise<unknown> = Promise.resolve();
const gambarKecil = (k: string, buat: () => Promise<string>) => { let p = kecil.get(k); if (!p) { p = antre.then(buat); antre = p.catch(() => {}); kecil.set(k, p); } return p; };
const kecilFrame = (f: DataFrame) => gambarKecil(`f-${f.id}`, async () => {
  const u = UKURAN[f.bentuk];
  const s = 220 / Math.max(u.w, u.h);
  const c = document.createElement("canvas");
  c.width = Math.round(u.w * s); c.height = Math.round(u.h * s);
  const [a, b] = await Promise.all([raster(lapisFrame(f, "bawah"), s), raster(lapisFrame(f, "atas"), s)]);
  await muatHuruf();
  susun(c.getContext("2d")!, f, s, a, b, [], { nama: [APP_NAME, ""], tanggal: null, merek: false }, (x, i, w, h2) => { x.fillStyle = ["#CFE6DC", "#F6D9C9", "#D8CDEB", "#FBE7B8"][i % 4]!; x.fillRect(0, 0, w, h2); x.fillStyle = "rgb(22 48 61 / .32)"; x.beginPath(); x.ellipse(w / 2, h2 * 0.42, h2 * 0.17, h2 * 0.2, 0, 0, 7); x.ellipse(w / 2, h2 * 1.05, h2 * 0.36, h2 * 0.4, 0, 0, 7); x.fill(); });
  return c.toDataURL();
});
const kecilLatar = (l: (typeof LATAR)[number]) => gambarKecil(`l-${l.id}`, async () => {
  if (l.foto) return l.foto.replace(/\.jpg$/, "-kecil.jpg");
  const lapis = l.warna ? [polos(l.warna).isi] : [l.belakang!(), l.tengah?.() ?? "", l.depan?.() ?? ""];
  const c = document.createElement("canvas");
  c.width = 176; c.height = 99;
  for (const isi of lapis) if (isi) c.getContext("2d")!.drawImage(await raster({ w: LW, h: LH, isi }, 0.2), 0, 0, 176, 99);
  return c.toDataURL("image/jpeg", 0.85);
});

export interface PilihanRak { frame: string; latar: string; warna: string }
/** Dua rak: frame dan latar. Dipakai di awal, dan lagi saat mengganti frame atau latar di halaman hasil. */
export function rak(o: { nilai: PilihanRak; milik: () => HTMLCanvasElement | null; ubah: (p: PilihanRak) => void; unggah: (f: File) => Promise<void>; tersedia?: () => number }) {
  const kini = { ...o.nilai };
  const kabar = h("p", { class: "ketFoto", role: "status" });
  const pilih = (p: Partial<PilihanRak>) => { klik(); Object.assign(kini, p); tandai(); o.ubah({ ...kini }); };
  const kartuFrame = new Map<string, HTMLButtonElement>();
  const kartuLatar = new Map<string, HTMLButtonElement>();
  const tandai = () => { for (const [k, b] of kartuFrame) b.setAttribute("aria-pressed", String(k === kini.frame)); for (const [k, b] of kartuLatar) b.setAttribute("aria-pressed", String(k === kini.latar)); };
  const papan = (kelas: string) => h("div", { class: `papanRak ${kelas}` });
  const isiFrame = papan("rakFrame");
  let bentuk: keyof typeof BENTUK | "semua" = "semua";
  const isiF = () => {
    kartuFrame.clear();
    isiFrame.replaceChildren(...FRAME.filter((f) => bentuk === "semua" || f.bentuk === bentuk).map((f) => {
      const g = h("img", { alt: "", draggable: "false" });
      void kecilFrame(f).then((u) => { g.src = u; });
      const kurang = o.tersedia ? f.foto.length - o.tersedia() : 0;
      const b = h("button", { class: `kartuRak ${f.bentuk}`, "aria-label": `Frame ${f.nama}`, onclick: () => pilih({ frame: f.id }) }, h("span", { class: "gambarRak" }, g), h("b", {}, f.nama), kurang > 0 && h("small", {}, `+${kurang} foto lagi`));
      kartuFrame.set(f.id, b);
      return b;
    }));
    tandai();
  };
  const chip = <T extends string>(isi: Record<T, string>, awal: T, ubah: (k: T) => void, label: string) => {
    const el = h("div", { class: "chipFoto", role: "group", "aria-label": label });
    const b = (Object.entries(isi) as [T, string][]).map(([k, t]) => h("button", { "aria-pressed": String(k === awal), onclick: () => { klik(); b.forEach((x, i) => x.setAttribute("aria-pressed", String(Object.keys(isi)[i] === k))); ubah(k); } }, t));
    el.append(...b);
    return el;
  };
  const isiLatar = papan("rakLatar");
  const berkas = h("input", { type: "file", accept: "image/*", class: "sembunyi", "aria-hidden": "true", tabindex: -1 });
  berkas.addEventListener("change", () => { const f = berkas.files?.[0]; berkas.value = ""; if (!f) return; kabar.textContent = "Lagi menyiapkan fotonya..."; o.unggah(f).then(() => { kabar.textContent = ""; isiL("kita"); pilih({ latar: "kita" }); }, () => { kabar.textContent = "Foto itu tidak bisa dibuka. Coba JPG atau PNG lain."; }); });
  const isiL = (k: Kategori) => {
    kartuLatar.clear();
    const kartu = (id: string, nama: string, gambar: Promise<string> | string, aksi: () => void) => {
      const g = h("img", { alt: "", draggable: "false" });
      void Promise.resolve(gambar).then((u) => { g.src = u; });
      const b = h("button", { class: "kartuRak latar", "aria-label": `Latar ${nama}`, onclick: aksi }, h("span", { class: "gambarRak" }, g), h("b", {}, nama));
      kartuLatar.set(id, b);
      return b;
    };
    const daftar: Node[] = LATAR.filter((l) => l.kategori === k).map((l) => kartu(l.id, l.nama, kecilLatar(l), () => pilih({ latar: l.id })));
    if (k === "polos") {
      const w = h("input", { type: "color", value: kini.warna, "aria-label": "Warna latar bebas" });
      w.addEventListener("input", () => pilihWarna(w.value));
      const pilihWarna = (v: string) => { Object.assign(kini, { latar: "polos-bebas", warna: v }); tandai(); o.ubah({ ...kini }); };
      const b = h("label", { class: "kartuRak latar warnaBebas" }, h("span", { class: "gambarRak" }, w), h("b", {}, "Warna bebas"));
      daftar.push(b);
    }
    if (k === "kita") {
      const m = o.milik();
      if (m) { const c = document.createElement("canvas"); c.width = 176; c.height = 99; const s = Math.max(176 / m.width, 99 / m.height); c.getContext("2d")!.drawImage(m, (176 - m.width * s) / 2, (99 - m.height * s) / 2, m.width * s, m.height * s); daftar.push(kartu("kita", "Foto kita", c.toDataURL("image/jpeg", 0.85), () => pilih({ latar: "kita" }))); }
      daftar.push(h("button", { class: "kartuRak latar unggah", onclick: () => { klik(); berkas.click(); } }, h("span", { class: "gambarRak" }, ikonFoto("tambah")), h("b", {}, m ? "Ganti foto" : "Pilih foto")));
      daftar.push(h("p", { class: "ketFoto lebarRak" }, "Misalnya tempat yang pernah kalian datangi. Fotonya tetap di laptop, tidak masuk server."));
    }
    isiLatar.replaceChildren(...daftar);
    tandai();
  };
  isiF();
  const katAwal: Kategori = kini.latar === "kita" ? "kita" : kini.latar === "polos-bebas" ? "polos" : LATAR.find((l) => l.id === kini.latar)?.kategori ?? "snorcade";
  isiL(katAwal);
  return h("div", { class: "duaRak" },
    h("section", { class: "satuRak" }, h("div", { class: "judulRak" }, h("h3", {}, "Frame"), chip({ semua: "Semua", ...BENTUK }, "semua", (k) => { bentuk = k; isiF(); }, "Bentuk frame")), isiFrame),
    h("section", { class: "satuRak" }, h("div", { class: "judulRak" }, h("h3", {}, "Latar"), chip(KATEGORI, katAwal, isiL, "Jenis latar")), isiLatar, berkas, kabar));
}

/** Preview frame utuh yang terus hidup: semua kotaknya menampilkan kamera sekarang. */
export function previewFrame(p: Panggung, s: Sesi, induk: HTMLElement, sel?: () => (CanvasImageSource | null)[]) {
  const k = h("canvas", { class: "frameBesar", role: "img", "aria-label": "Preview frame" });
  induk.append(k);
  let bawah: HTMLCanvasElement | null = null;
  let atas: HTMLCanvasElement | null = null;
  let skala = 0;
  let giliran = 0;
  let id = "";
  const pasang = async () => {
    const f = s.data;
    const u = UKURAN[f.bentuk];
    const r = induk.getBoundingClientRect();
    if (!r.width) return;
    const css = Math.min((r.width - 28) / u.w, (r.height - 28) / u.h);
    const sk = css * Math.min(1.5, devicePixelRatio);
    if (f.id === id && Math.abs(sk - skala) < 1e-3) return;
    const g = ++giliran;
    const [a, b] = await Promise.all([lapisan(f, "bawah", sk), lapisan(f, "atas", sk), muatHuruf()]);
    if (g !== giliran) return;
    bawah = a; atas = b; skala = sk; id = f.id;
    k.width = Math.round(u.w * sk); k.height = Math.round(u.h * sk);
    k.style.width = `${u.w * css}px`; k.style.height = `${u.h * css}px`;
    k.dataset.bentuk = f.bentuk;
    p.aspek = s.aspek(0);
    const m = f.foto.reduce((x, y) => (y.w * y.h > x.w * x.h ? y : x));
    p.aturUkuran(Math.min(900, m.w * sk * 1.1), (Math.min(900, m.w * sk * 1.1) * m.h) / m.w);
    gambar();
  };
  const gambar = () => { if (!bawah || !atas || s.data.id !== id) return; susun(k.getContext("2d")!, s.data, skala, bawah, atas, sel?.() ?? s.data.foto.map(() => p.kanvas), s.teks); };
  const amati = new ResizeObserver(() => void pasang());
  amati.observe(induk);
  p.onSesudah = gambar;
  return { pasang, gambar, tutup: () => { giliran++; amati.disconnect(); p.onSesudah = null; k.remove(); } };
}

export function layarRak(o: { p: Panggung; s: Sesi; milik: () => HTMLCanvasElement | null; unggah: (f: File) => Promise<void>; kembali: (() => void) | null; lanjut: () => void; tombol?: string; ket?: HTMLElement; ubah?: (p: PilihanRak) => void }): Layar {
  const { p, s } = o;
  const kiri = h("div", { class: "kiriRak" });
  const pv = previewFrame(p, s, kiri);
  let isi: HTMLElement;
  const el = h("section", { class: "halamanFoto" }, kepala("Pilih frame dan latar", o.kembali), h("div", { class: "tengahFoto duaKolomRak" }, kiri,
    h("div", { class: "kananRak" }, (isi = rak({
      nilai: { frame: s.frame, latar: p.pilihan.latar, warna: p.pilihan.warna }, milik: o.milik, unggah: o.unggah,
      ubah: (x) => { const ganti = x.latar !== p.pilihan.latar || x.warna !== p.pilihan.warna; s.gantiFrame(x.frame); p.pilihan.latar = x.latar; p.pilihan.warna = x.warna; if (ganti) void p.pasangLatar(); void pv.pasang(); o.ubah?.(x); },
    })), h("div", { class: "barisTombol kananTombol" }, o.ket ?? null, tombol(o.tombol ?? "Masuk studio", o.lanjut, true)))));
  void isi;
  p.luar = 0;
  p.rapikan();
  // Muka baru terbaca sesaat setelah studionya siap, jadi posisinya dirapikan sekali lagi.
  let sudah = p.muka.length > 0;
  p.onMuka = (m) => { if (!sudah && m.length) { sudah = true; p.rapikan(); } };
  void p.pasangLatar();
  requestAnimationFrame(() => void pv.pasang());
  return { el, tutup: () => { pv.tutup(); p.onMuka = null; p.luar = 0.62; } };
}
