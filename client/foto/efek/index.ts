import { raster } from "../../art/raster";
import { dataUrl } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import type { AdeganGL, OrangGL } from "../gambar/perender";
import { unduh } from "../otak";
import { PAKET } from "../otak/pesan";
import type { Panggung } from "../panggung";
import { gambarGestur } from "../seni/tangan";
import { klik, saklar, satuDua } from "../layar/umum";
import { AKSESORI, gambarAksesori } from "./aksesori";
import { type AdeganEfek, type Aksesori, type Aktif, type Ciri, type Gaya, type JenisEfek, type Kepala, kepalaDariMuka, kunciOrang, type PaketEfek, paketKosong, Pengamat, type Pengaturan, tokohDari } from "./keadaan";
import { lukisEfek, type MilikEfek } from "./lukis";

export const DAFTAR_EFEK: { j: JenisEfek; nama: string; cara: string; utama: boolean }[] = [
  { j: "petir", nama: "Petir", cara: "Tunjuk dengan satu jari, tahan sebentar", utama: true },
  { j: "pistol", nama: "Pistol", cara: "Dua jari rapat, jempol terbuka", utama: true },
  { j: "love", nama: "Love", cara: "Cukup kelihatan mukanya", utama: true },
  { j: "cium", nama: "Cium", cara: "Monyongin bibir, atau lepas ciuman dari tangan", utama: true },
  { j: "konfeti", nama: "Konfeti", cara: "Dua jari terbuka (peace)", utama: false },
  { j: "gelembung", nama: "Gelembung", cara: "Buka telapak tangan", utama: false },
  { j: "bintang", nama: "Bintang", cara: "Jempol ke atas", utama: false },
  { j: "saranghae", nama: "Saranghae", cara: "Jempol dan telunjuk menyilang", utama: false },
  { j: "berdua", nama: "Hati Berdua", cara: "Masing-masing bikin setengah hati, lalu temukan", utama: false },
];
/** Foto menyimpan paket efek semua laptop dan jamnya, jadi bisa dilukis lagi persis sama di ukuran cetak. */
export interface RekamEfek { t: number; paket: (PaketEfek | null)[] }
const perluTangan: JenisEfek[] = ["petir", "pistol", "cium", "konfeti", "gelembung", "bintang", "saranghae", "berdua"];

const siapGambar = new Map<string, HTMLCanvasElement>();
const muatAksesori = async (id: Aksesori) => { if (!siapGambar.has(id)) siapGambar.set(id, await raster(gambarAksesori(id), 2.4)); };
/** Pastikan gambar aksesori di foto sudah siap sebelum dicetak. */
export const siapkanAksesori = (r: RekamEfek | null) => Promise.all((r?.paket ?? []).flatMap((p) => p?.aks ?? []).filter((x): x is Aksesori => Boolean(x)).map(muatAksesori));

const PIKSEL = 132;
/** Membaca gestur memakai GPU yang sama dengan pemotong latar, jadi tidak perlu tiap frame. */
const JEDA_BACA = 105;
/** Kanvas efek di preview tidak perlu setajam cetakan. */
const LEBAR_PREVIEW = 960;
type C2 = CanvasRenderingContext2D;
/** Empat kanvas: depan dan belakang, masing-masing versi halus dan versi pixel. */
class Kanvas4 {
  private k = Array.from({ length: 4 }, () => document.createElement("canvas"));
  private c: C2[];
  private kotor = false;
  /** Cetakan dilukis di CPU, supaya hasilnya sama persis di dua laptop. */
  constructor(cetak = false) { this.c = this.k.map((x, i) => x.getContext("2d", { willReadFrequently: cetak || i > 1 })!); }
  /** `area` tempat foto di dalam kanvas, dalam piksel. */
  lukis(w: number, t: number, area: { x: number; y: number; w: number; h: number }, milik: MilikEfek[], jam: number) {
    const s = PIKSEL / area.h;
    const ukuran = [[w, t], [w, t], [Math.ceil(w * s), Math.ceil(t * s)], [Math.ceil(w * s), Math.ceil(t * s)]] as const;
    this.k.forEach((x, i) => { const [a, b] = ukuran[i]!; if (x.width !== a || x.height !== b) { x.width = a; x.height = b; } else if (this.kotor) { this.c[i]!.setTransform(1, 0, 0, 1, 0, 0); this.c[i]!.clearRect(0, 0, a, b); } });
    this.c.forEach((c, i) => { const f = i > 1 ? s : 1; c.setTransform(area.h * f, 0, 0, area.h * f, (area.x + area.w / 2) * f, area.y * f); });
    const [b, d, kb, kd] = this.c as [C2, C2, C2, C2];
    const r = lukisEfek({ belakang: b, depan: d, kecilB: kb, kecilD: kd }, milik, jam, area.w / area.h, (id) => siapGambar.get(id) ?? null);
    this.kotor = r.belakang || r.depan;
    for (const [ada, kecil, besar] of [[r.pixelB, 2, 0], [r.pixelD, 3, 1]] as const) if (ada) {
      const [x, y] = ukuran[kecil]!;
      const c = this.c[kecil]!;
      // Tepi setengah tembus dibulatkan, supaya kotak-kotaknya tegas.
      const px = c.getImageData(0, 0, x, y);
      const q = px.data;
      for (let i = 3; i < q.length; i += 4) if (q[i]) { const a = q[i]!; if (a < 96) q[i] = 0; else if (a < 255) q[i] = a > 150 ? 255 : 200; }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.putImageData(px, 0, 0);
      const e = this.c[besar]!;
      e.setTransform(1, 0, 0, 1, 0, 0);
      e.imageSmoothingEnabled = false;
      e.drawImage(this.k[kecil]!, 0, 0, x / s, y / s);
    }
    return { ...r, kanvasB: this.k[0]!, kanvasD: this.k[1]! };
  }
  buang() { for (const x of this.k) x.width = x.height = 1; }
}
/** Garis luar yang menyala. Kalau satu kamera berisi dua orang, hanya separuh yang kena. */
function pasangNyala(milik: MilikEfek[], gl: OrangGL[], nyala: ReturnType<typeof lukisEfek>["nyala"]) {
  milik.forEach((m, i) => {
    const g = gl[i];
    if (!g) return;
    g.nyala = null;
    for (const o of [0, 1]) {
      const n = nyala.get(kunciOrang(m.slot, o));
      if (!n) continue;
      const [a, b] = [m.paket.kepala[o], m.paket.kepala[o ? 0 : 1]];
      g.nyala = { warna: n.warna, kuat: n.kuat, belah: a && b ? [(a.x + b.x) / 2, a.x < b.x ? -1 : 1] : undefined };
    }
  });
}
let kanvasCetak: Kanvas4 | null = null;
/** Lukis efek ke satu foto di ukuran cetak. `kursi` menyebut kursi tiap orang di `gl`, sama urutannya dengan paketnya. */
export function efekCetak(a: AdeganGL, gl: OrangGL[], r: RekamEfek | null, w: number, t: number, kursi: readonly number[] = gl.map((_, i) => i)) {
  if (!r) return;
  const milik = gl.flatMap((g, i): MilikEfek[] => { const p = r.paket[i]; return p ? [{ slot: kursi[i]!, paket: p, orang: g.orang, sumber: g.sumber.w / g.sumber.h }] : []; });
  if (!milik.length) return;
  kanvasCetak ??= new Kanvas4(true);
  const x = kanvasCetak.lukis(w, t, { x: 0, y: 0, w, h: t }, milik, r.t);
  a.efekBelakang = x.belakang ? x.kanvasB : null;
  a.efekDepan = x.depan ? x.kanvasD : null;
  pasangNyala(milik, milik.map((m) => gl[kursi.indexOf(m.slot)]!), x.nyala);
}
export function buangCetak() { kanvasCetak?.buang(); kanvasCetak = null; }

/** Bacaan gestur datang belasan kali per detik. Di antaranya posisinya dihaluskan supaya tidak patah-patah. */
class Halus {
  paket = paketKosong();
  ikuti(m: PaketEfek, dt: number) {
    const k = 1 - Math.exp(-dt / 55);
    const l = (a: number, b: number) => a + (b - a) * k;
    const tadi = this.paket;
    this.paket = {
      ...m,
      kepala: m.kepala.map((q, i): Kepala | null => { const p = tadi.kepala[i]; return q && p ? { x: l(p.x, q.x), y: l(p.y, q.y), r: l(p.r, q.r), miring: l(p.miring, q.miring), mulut: [l(p.mulut[0], q.mulut[0]), l(p.mulut[1], q.mulut[1])], kasar: q.kasar } : q; }),
      aktif: m.aktif.map((e): Aktif => { const p = tadi.aktif.find((x) => x.id === e.id); return p ? { ...e, a: e.a.map((v, i) => l(p.a[i]!, v)) as Aktif["a"], p: e.p !== undefined && p.p !== undefined ? l(p.p, e.p) : e.p } : e; }),
    };
  }
}

/** Efek dan aksesori di studio: panel, pembaca gestur, gambar, dan suara. */
export class EfekFoto {
  readonly atur: Pengaturan = { hidup: {}, gaya: {}, aks: [null, null], ag: "k" };
  readonly amat: Pengamat;
  private halus = new Halus();
  /** Efek dari laptop lain, menurut kursinya. */
  readonly lain = new Map<number, { paket: PaketEfek; halus: Halus; orang: () => OrangGL["orang"]; sumber: () => number }>();
  private kanvas = new Kanvas4();
  private terakhir = 0;
  private bacaAt = 0;
  private giliran = false;
  private mukaTadi: unknown = null;
  private kecil = document.createElement("canvas");
  private dengar = new Map<number, number>();
  private kabar = h("div", { class: "barUnduh efekUnduh", hidden: true }, h("span", {}), h("div", { class: "relUnduh", role: "progressbar", "aria-label": "Menyiapkan efek" }, h("i", {})));
  private pemuatan: Promise<void> | null = null;
  private pasang = false;
  readonly panel: HTMLElement;
  private barisAks: HTMLElement;
  /** Dipanggil saat pengaturan atau efek berubah, untuk dikirim ke pasangan. */ onUbah: (() => void) | null = null;

  constructor(private p: Panggung, readonly slot: number, private jam: () => number, private namaOrang: () => string[]) {
    this.amat = new Pengamat(slot, this.atur);
    this.kecil.width = 96;
    this.kecil.height = 54;
    this.barisAks = h("div", { class: "aksesoriFoto" });
    this.panel = h("div", { class: "daftarEfek" }, this.kabar, ...DAFTAR_EFEK.filter((e) => e.utama).map((e) => this.kartu(e)), h("h4", {}, "Aksesori"), this.barisAks, h("h4", {}, "Efek lain"), ...DAFTAR_EFEK.filter((e) => !e.utama).map((e) => this.kartu(e)));
    this.gambarAks();
  }
  private pilihGaya(kini: Gaya, ubah: (g: Gaya) => void) {
    const b = (["k", "p"] as Gaya[]).map((g) => h("button", { "aria-pressed": String(g === kini), onclick: () => { klik(); b.forEach((x, i) => x.setAttribute("aria-pressed", String((["k", "p"] as Gaya[])[i] === g))); ubah(g); this.onUbah?.(); } }, g === "k" ? "Kartun" : "Pixel"));
    return h("div", { class: "gayaEfek", role: "group", "aria-label": "Gaya" }, ...b);
  }
  private kartu(e: (typeof DAFTAR_EFEK)[number]) {
    const s = saklar(e.nama, false, (v) => { this.atur.hidup[e.j] = v; el.classList.toggle("hidup", v); if (v) this.siapkan(); this.onUbah?.(); });
    const el = h("div", { class: "kartuEfek" }, h("img", { src: dataUrl(gambarGestur(e.j), 1), alt: "", draggable: "false" }), h("div", {}, s.el, h("p", {}, e.cara), this.pilihGaya("k", (g) => { this.atur.gaya[e.j] = g; })));
    return el;
  }
  /** Aksesori dipilih per orang, dan tetap ikut pemiliknya. */
  gambarAks() {
    const nama = this.namaOrang();
    this.barisAks.replaceChildren(...nama.map((n, o) => h("div", { class: "orangAks" }, nama.length > 1 ? h("b", {}, n) : null, h("div", { class: "pilihAks" }, ...([null, ...Object.keys(AKSESORI)] as (Aksesori | null)[]).map((id) => {
      const b = h("button", { "aria-pressed": String(this.atur.aks[o] === id), "aria-label": id ? AKSESORI[id].nama : "Tanpa aksesori", title: id ? AKSESORI[id].nama : "Tanpa aksesori", onclick: () => { klik(); this.atur.aks[o] = id; if (id) { void muatAksesori(id); this.siapkan(); } this.gambarAks(); this.onUbah?.(); } }, id ? h("img", { src: dataUrl(gambarAksesori(id), 0.5), alt: "" }) : "Polos");
      return b;
    })))), this.pilihGaya(this.atur.ag, (g) => { this.atur.ag = g; }));
  }
  /** Pendeteksi muka ringan melihat dua orang, atau memang ada dua nama di satu laptop. */
  private duaOrang() { return this.p.muka.length > 1 || this.namaOrang().length > 1; }
  private get perluWajah() { return this.atur.hidup.cium === true || this.atur.aks.some(Boolean); }
  private get perluTangan() { return perluTangan.some((j) => this.atur.hidup[j]); }
  /** Model tangan dan wajah baru diunduh saat efek pertama yang membutuhkannya dinyalakan. */
  private siapkan() {
    if (this.pemuatan || !(this.perluWajah || this.perluTangan)) return;
    const [teks, rel] = [this.kabar.children[0]!, this.kabar.children[1]!.firstElementChild as HTMLElement];
    this.kabar.hidden = false;
    this.pemuatan = unduh(PAKET.efek, (x) => { teks.textContent = x.sudah < x.total ? `Menyiapkan efek, ${satuDua(x.sudah)} dari ${satuDua(x.total)} MB` : "Sebentar, efeknya lagi latihan..."; rel.style.width = `${(x.sudah / x.total) * 100}%`; })
      .then(() => this.p.otak.mulaiEfek()).then(() => { this.kabar.hidden = true; }, () => { teks.replaceChildren("Efeknya gagal diunduh. ", h("button", { class: "tautan", onclick: () => { klik(); this.pemuatan = null; this.siapkan(); } }, "Coba lagi")); rel.style.width = "0"; });
  }

  // ---- Membaca gerakan ----
  /** Warna baju dan rambut tiap orang, untuk mengenali siapa yang mana. Hanya perlu kalau ada dua orang di satu kamera. */
  private ciri(k: Kepala[]): (Ciri | null)[] {
    if (k.length < 2 && !this.amat.pelacak.orang[1]) return k.map(() => null);
    const px = this.kecil.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, 96, 54).data;
    const rata = (x0: number, y0: number, x1: number, y1: number): number[] | null => {
      let [r, g, b, n] = [0, 0, 0, 0];
      for (let y = Math.max(0, Math.round(y0 * 54)); y < Math.min(54, y1 * 54); y++) for (let x = Math.max(0, Math.round(x0 * 96)); x < Math.min(96, x1 * 96); x++) { const i = (y * 96 + x) * 4; r += px[i]!; g += px[i + 1]!; b += px[i + 2]!; n++; }
      return n > 3 ? [r / n / 255, g / n / 255, b / n / 255] : null;
    };
    const a = this.p.aspekSumber;
    return k.map((q) => { const w = q.r / a; const baju = rata(q.x - w * 0.9, q.y + q.r * 1.7, q.x + w * 0.9, q.y + q.r * 2.9); const rambut = rata(q.x - w * 0.5, q.y - q.r * 1.35, q.x + w * 0.5, q.y - q.r * 0.95); return baju && rambut ? ([...baju, ...rambut] as Ciri) : null; });
  }
  private adegan(): AdeganEfek {
    const { p } = this;
    const tokoh = this.amat.paket.kepala.flatMap((q, o) => (q ? [tokohDari(q, kunciOrang(this.slot, o), p.orang, p.aspekSumber, p.aspek)] : []));
    for (const [kursi, d] of this.lain) d.paket.kepala.forEach((q, o) => { if (q) tokoh.push(tokohDari(q, kunciOrang(kursi, o), d.orang(), d.sumber(), p.aspek)); });
    return { orang: p.orang, sumber: p.aspekSumber, aspek: p.aspek, tokoh };
  }
  /** Dipanggil untuk tiap frame kamera yang sudah dipotong. */
  frame(bm: ImageBitmap) {
    const { p } = this;
    const t = this.jam();
    this.amat.pelacak.cermin = p.orang.mirror;
    this.kecil.getContext("2d", { willReadFrequently: true })!.drawImage(bm, 0, 0, 96, 54);
    if (p.muka !== this.mukaTadi && !(this.perluWajah && p.otak.efekSiap)) { this.mukaTadi = p.muka; const k = p.muka.map(kepalaDariMuka); this.amat.lihatKepala(k, this.ciri(k), t); }
    if (!p.otak.efekSiap || p.otak.efekSibuk || performance.now() - this.bacaAt < (p.fps < 19 ? JEDA_BACA * 1.5 : JEDA_BACA)) return;
    const [tangan, wajah] = [this.perluTangan, this.perluWajah];
    if (!tangan && !wajah) return;
    this.bacaAt = performance.now();
    // Tangan dan wajah dibaca bergantian, supaya preview tetap lancar.
    this.giliran = !this.giliran;
    const [bt, bw] = tangan && wajah ? [this.giliran, !this.giliran] : [tangan, wajah];
    const aspek = bm.width / bm.height;
    void createImageBitmap(bm, { resizeWidth: 512, resizeHeight: Math.round(512 / aspek) }).then(async (x) => {
      const r = await p.otak.bacaEfek(x, bt, bw, this.duaOrang() ? 2 : 1);
      if (!r || p.mati) return;
      const kini = this.jam();
      if (r.wajah) { const k = r.wajah.map((w) => ({ x: (w.titik[10]!.x + w.titik[152]!.x) / 2, y: (w.titik[10]!.y + w.titik[152]!.y) / 2, r: Math.abs(w.titik[10]!.y - w.titik[152]!.y) / 2, miring: 0, mulut: [0, 0] as [number, number] })); const sisa = p.muka.map(kepalaDariMuka).filter((q) => !k.some((z) => Math.abs(z.x - q.x) < 0.1)).slice(0, 2 - k.length); this.amat.lihatWajah(r.wajah, aspek, this.ciri([...k, ...sisa]), kini, this.adegan(), sisa); }
      if (r.tangan) this.amat.lihatTangan(r.tangan, aspek, kini, this.adegan());
    }).catch(() => {});
  }
  // ---- Orang di laptop lain ----
  dariDia(slot: number, paket: PaketEfek, orang: () => OrangGL["orang"], sumber: () => number) { this.lain.set(slot, { paket, orang, sumber, halus: this.lain.get(slot)?.halus ?? new Halus() }); for (const x of paket.aks) if (x) void muatAksesori(x); }
  get perluKirim() { return !this.amat.sepi; }

  // ---- Melukis ----
  /** `gl` urut slot; yang pertama selalu milik laptop ini di mode satu laptop. */
  lukis(a: AdeganGL, aku: OrangGL, lain: readonly { kursi: number; gl: OrangGL }[]) {
    const t = this.jam();
    const kini = performance.now();
    const dt = Math.min(100, kini - this.terakhir);
    this.terakhir = kini;
    this.amat.rapikan(t);
    this.halus.ikuti(this.amat.paket, dt);
    const milik: MilikEfek[] = [{ slot: this.slot, paket: this.halus.paket, orang: aku.orang, sumber: this.p.aspekSumber }];
    const gl = [aku];
    for (const x of lain) { const e = this.lain.get(x.kursi); if (!e) continue; e.halus.ikuti(e.paket, dt); milik.push({ slot: x.kursi, paket: e.halus.paket, orang: x.gl.orang, sumber: e.sumber() }); gl.push(x.gl); }
    const ada = milik.some((m) => m.paket.aktif.length || m.paket.tembak.length || m.paket.cium.length || m.paket.aks.some(Boolean));
    if (!ada && !this.pasang) return;
    this.pasang = ada;
    const { kanvas: k, area: q } = this.p;
    const f = Math.min(1, LEBAR_PREVIEW / k.width);
    const [W, H] = [Math.round(k.width * f), Math.round(k.height * f)];
    const x = this.kanvas.lukis(W, H, { x: q.x * W, y: q.y * H, w: q.w * W, h: q.h * H }, milik, t);
    a.efekBelakang = x.belakang ? x.kanvasB : null;
    a.efekDepan = x.depan ? x.kanvasD : null;
    pasangNyala(milik, gl, x.nyala);
    for (const m of milik) this.bunyi(m.paket, t);
  }
  /** Keadaan persis seperti yang sedang tampil, untuk ikut tercetak. */
  rekam(): PaketEfek | null { const q = this.halus.paket; return q.aktif.length || q.tembak.length || q.cium.length || q.aks.some(Boolean) ? structuredClone(q) : null; }

  private bunyi(m: PaketEfek, t: number) {
    const sekali = (id: number, tiap: number, f: () => void) => { const l = this.dengar.get(id); if (l === undefined || t - l >= tiap) { this.dengar.set(id, t); f(); } };
    for (const e of m.aktif) {
      if (e.t1 !== null) continue;
      if (e.j === "petir") sekali(e.id, 520, () => audio.emit("foto.petir", { vol: e.kena != null ? 1 : -2 }));
      else if (e.j === "love") sekali(e.id, 900, () => audio.emit("foto.love"));
      else if (e.j === "konfeti") sekali(e.id, 900, () => audio.emit("foto.letus"));
      else if (e.j === "gelembung") sekali(e.id, 420, () => audio.emit("foto.gelembung"));
      else if (e.j === "bintang" || e.j === "saranghae") sekali(e.id, 1300, () => audio.emit("foto.kilau"));
      else if (e.j === "berdua") sekali(e.id, 1e9, () => audio.emit("foto.love"));
    }
    for (const e of m.tembak) sekali(e.id, 1e9, () => { audio.emit("foto.pew"); if (e.kena) audio.emit("foto.pantul", { tunda: e.kena[0] / 1.75 }); });
    for (const e of m.cium) sekali(e.id, 1e9, () => audio.emit("foto.cium", { tunda: 0.05 }));
    if (this.dengar.size > 200) for (const [id, l] of this.dengar) if (t - l > 8000) this.dengar.delete(id);
  }
  /** Ada efek yang perlu digambar ulang walau kameranya belum memberi frame baru. */
  get bergerak() { return this.pasang || !this.amat.sepi; }
  tutup() { this.kanvas.buang(); this.lain.clear(); this.onUbah = null; }
}
