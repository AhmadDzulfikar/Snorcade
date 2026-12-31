import Phaser from "phaser";
import { batasMeja, dariMeja, type Kelompok, keMeja, kemajuan, type Meja, tempatDi, ukuranKeping } from "../../shared/puzzle/aturan";
import { kelompokDi, type UbahPuzzle } from "../../shared/puzzle/jaringan";
import type { MejaPemain } from "../../shared/puzzle/pemain";
import { dalamPoligon, pinggiran, type Potongan, pusatKeping } from "../../shared/puzzle/potong";
import { TINTA_PEMAIN, WARNA_PEMAIN } from "../../shared/protocol";
import { raster } from "../art/raster";
import { C } from "../art/svg";
import { audio } from "../audio";
import { type Atlas, pangkatDua } from "./atlas";
import { belalai, cangkirTeh, type GayaTangan, gunting, KAIN, kain, kayuMeja, tangan } from "./seni";

/** Satuan dunia per satuan potong. Papannya selebar 3000. */
const U = 0.1;
/** Kayu mejanya diteruskan jauh ke luar, supaya tepinya tidak pernah kelihatan di layar lebar. */
const LUAR = 9000;
export const angka = (warna: string) => Number.parseInt(warna.slice(1), 16);
const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface OrangMeja { s: number; nama: string; warna: number; x: number; y: number; tx: number; ty: number; gaya: GayaTangan; diam: number; sejak: number; geser: [number, number]; tujuan: [number, number]; c: Phaser.GameObjects.Container; img: Phaser.GameObjects.Image }
export interface OpsiMeja {
  pemain: MejaPemain;
  potongan: Potongan;
  atlas: Atlas;
  /** Gambar utuh, untuk bayangan tipis di papan dan layar selesai. */ gambar: HTMLCanvasElement;
  tenang: boolean;
  kain: number;
  bayangan: boolean;
  /** Nomor pemain sendiri, untuk warna lengan bajunya. */ warnaSendiri: number;
  /** Kabar gerakan tangan sendiri, sudah dibatasi 12 kali per detik. */ onGerak: (x: number, y: number, d?: [number, number]) => void;
  onKamera: () => void;
  onSeret: (v: boolean) => void;
  onPilih: (n: number) => void;
  onPasang: () => void;
  /** Tinggal satu keping lagi, atau batal tinggal satu. */ onTerakhir?: (v: boolean) => void;
}
/** Tampilan satu kelompok yang sedang bergerak. Yang diam tidak dihitung tiap frame. */
interface Tampil { ox: number; oy: number; /** 0 di meja, 1 terangkat penuh. */ angkat: number; miring: number }

/** Meja puzzle: papan, keping, tangan semua orang, dan kamera. Aturannya ada di shared/puzzle. */
export class MejaPuzzle extends Phaser.Scene {
  private keping: Phaser.GameObjects.Image[] = [];
  private bayang: Phaser.GameObjects.Image[] = [];
  private pusat: [number, number][];
  readonly pinggir: boolean[];
  private tampil = new Map<number, Tampil>();
  private kotor = true;
  private kamera = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1 };
  private pilihan = new Set<number>();
  hanyaPinggir = false;
  private pegang: { id: number[]; dari: [number, number]; asal: Map<number, { x: number; y: number }>; lengket: boolean; saat: number; jauh: number; vx: number } | null = null;
  private kursor = { x: 0, y: 0, ada: false };
  private tarik: { j: "geser" | "pilih"; x: number; y: number; cx: number; cy: number } | null = null;
  spasi = false;
  private orang = new Map<number, OrangMeja>();
  private garis!: Phaser.GameObjects.Graphics;
  private cahaya: { jalur: number[][]; umur: number; lama: number; warna: number; tebal: number; jalan: boolean }[] = [];
  private papan!: Phaser.GameObjects.Image;
  private hantu: Phaser.GameObjects.Image | null = null;
  private rangkaNyala = 0;
  private pinggirSelesai = false;
  private umur = 0;
  private tumpah: { t: number; jeda: Float32Array; dari: [number, number]; kotak: Phaser.GameObjects.Container } | null = null;
  private petunjuk: { i: number; umur: number } | null = null;
  private tanda: { x: number; y: number; umur: number; warna: number; nama: string; t: Phaser.GameObjects.Text }[] = [];
  private usai: { t: number; selesai: () => void } | null = null;
  private gerakAkhir = 0;
  private gerakKirim = false;
  private kliks: number[] = [];
  private belalai: Phaser.GameObjects.Image | null = null;
  private belalaiLagi = 25;
  private mati = false;
  siap = false;
  /** Untuk peta kecil: berubah setiap kali ada yang pindah. */ versi = 0;

  constructor(readonly o: OpsiMeja) {
    super("meja");
    this.pusat = pusatKeping(o.potongan);
    this.pinggir = pinggiran(o.potongan);
  }
  get m(): Meja { return this.o.pemain.meja!; }

  async muat() {
    const { atlas } = this.o;
    const t = this.textures;
    // `addCanvas` milik Phaser menyalin semua pikselnya ke memori. `addImage` tidak, dan hasilnya sama.
    atlas.halaman.forEach((c, h) => t.addImage(`atlas-${h}`, c as unknown as HTMLImageElement));
    atlas.petak.forEach((q, i) => t.get(`atlas-${q.hal}`).add(i, 0, q.x, q.y, q.w, q.h));
    t.addCanvas("kayu", kayuMeja());
    this.pasangKain(this.o.kain);
    if (this.m.mode === "garis") this.tambahPangkat("garis", this.gambarGaris());
    const gambar = document.createElement("canvas");
    const s = Math.min(1, 2048 / Math.max(this.o.gambar.width, this.o.gambar.height));
    gambar.width = Math.round(this.o.gambar.width * s); gambar.height = Math.round(this.o.gambar.height * s);
    gambar.getContext("2d")!.drawImage(this.o.gambar, 0, 0, gambar.width, gambar.height);
    this.tambahPangkat("utuh", gambar);
    await Promise.all([...WARNA_PEMAIN.flatMap((w, i) => (["buka", "jepit", "tunjuk"] as const).map(async (j) => { const c = await raster(tangan(j, w), 2); if (!this.mati) t.addCanvas(`tangan-${i}-${j}`, c); })),
      ...([["teh", cangkirTeh()], ["gunting", gunting()], ["belalai-0", belalai(false)], ["belalai-1", belalai(true)]] as const).map(async ([k, g]) => { const c = await raster(g, 2); if (!this.mati) t.addCanvas(k, c); })]);
    if (this.mati) return;
    this.bangun();
  }
  /** Texture berukuran pangkat dua punya mipmap, jadi tetap halus saat dilihat dari jauh. Isinya di pojok kiri atas, dengan frame "isi". */
  private tambahPangkat(kunci: string, isi: HTMLCanvasElement) {
    const c = document.createElement("canvas");
    c.width = pangkatDua(isi.width); c.height = pangkatDua(isi.height);
    c.getContext("2d")!.drawImage(isi, 0, 0);
    this.textures.addImage(kunci, c as unknown as HTMLImageElement)!.add("isi", 0, 0, 0, isi.width, isi.height);
    isi.width = isi.height = 1;
  }
  /** Bentuk semua keping di papan, digambar sekali saja. */
  private gambarGaris() {
    const { w, h } = this.o.potongan;
    const s = 2048 / Math.max(w, h);
    const c = document.createElement("canvas");
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const k = c.getContext("2d")!;
    k.lineJoin = "round";
    for (const [warna, tebal, geser] of [["rgba(0,0,0,0.42)", 2.2, 0], ["rgba(255,255,255,0.28)", 1.3, 1.2]] as const) {
      k.strokeStyle = warna; k.lineWidth = tebal;
      k.beginPath();
      for (const { t } of this.o.potongan.sisi) for (let i = 0; i < t.length; i += 2) { const [x, y] = [t[i]! * s + geser, t[i + 1]! * s + geser]; if (i) k.lineTo(x, y); else k.moveTo(x, y); }
      k.stroke();
    }
    return c;
  }
  pasangKain(n: number) {
    const k = `kain-${n}`;
    if (!this.textures.exists(k)) this.textures.addCanvas(k, kain(KAIN[n]!.warna));
    this.kainKini = k;
    this.alas?.setTexture(k);
  }
  private kainKini = "";
  private alas: Phaser.GameObjects.TileSprite | null = null;

  private bangun() {
    const { m } = this;
    const [w, h] = [m.w * U, m.h * U];
    const b = batasMeja(m);
    const [bx, by, bw, bh] = [b.x0 * U, b.y0 * U, (b.x1 - b.x0) * U, (b.y1 - b.y0) * U];
    this.add.tileSprite(bx - LUAR, by - LUAR, bw + 2 * LUAR, bh + 2 * LUAR, "kayu").setOrigin(0).setTileScale(1.7).setDepth(-100);
    // Lampu dari kiri atas: terang di sana, meredup ke kanan bawah.
    const lampu = this.add.graphics().setDepth(-99);
    lampu.fillGradientStyle(0xffd58a, 0x000000, 0x000000, 0x000000, 0.2, 0.05, 0.05, 0.34).fillRect(bx - LUAR, by - LUAR, bw + 2 * LUAR, bh + 2 * LUAR);
    this.add.rectangle(w / 2 + 14, h / 2 + 18, w + 96, h + 96, 0x1a0e06, 0.42).setDepth(-60);
    this.add.rectangle(w / 2, h / 2, w + 84, h + 84, 0x8a5a33).setStrokeStyle(8, 0x3a2212).setDepth(-59);
    this.alas = this.add.tileSprite(0, 0, w, h, this.kainKini).setOrigin(0).setDepth(-58);
    this.papan = this.add.image(0, 0, m.mode === "garis" ? "garis" : "__WHITE", m.mode === "garis" ? "isi" : undefined).setOrigin(0).setDepth(-56).setVisible(m.mode === "garis");
    if (m.mode === "garis") this.papan.setDisplaySize(w, h);
    this.hantu = this.add.image(0, 0, "utuh", "isi").setOrigin(0).setDepth(-57).setAlpha(0.2).setVisible(m.mode === "garis" && this.o.bayangan).setDisplaySize(w, h);
    // Cangkir teh dan gunting tergeletak tepat di luar tumpukan kepingnya.
    const t = this.isiMeja();
    this.add.image(t.x0 * U - 230, (t.y0 + (t.y1 - t.y0) * 0.3) * U, "teh").setScale(1.5).setDepth(-50);
    this.add.image(t.x1 * U + 230, (t.y0 + (t.y1 - t.y0) * 0.72) * U, "gunting").setScale(1.5).setDepth(-50).setRotation(0.3);
    this.belalai = this.add.image(bx + bw + 420, by + bh * 0.62, "belalai-0").setScale(2).setDepth(9000).setVisible(false);
    const s = U / this.o.atlas.skala;
    this.o.atlas.petak.forEach((q, i) => {
      this.bayang.push(this.add.image(0, 0, `atlas-${q.hal}`, i).setOrigin(0).setScale(s).setTint(0x120a06).setTintMode(Phaser.TintModes.FILL).setAlpha(0.36));
      this.keping.push(this.add.image(0, 0, `atlas-${q.hal}`, i).setOrigin(0).setScale(s));
    });
    this.garis = this.add.graphics().setDepth(1e7);
    this.siap = true;
    this.segarkan();
    this.semuaMeja(true);
  }
  /** Seluruh meja berubah sekaligus, misalnya setelah menyusul. */
  segarkan() { if (!this.siap || !this.o.pemain.meja) return; this.tampil.clear(); this.pilihan.clear(); if (this.pegang) this.jatuhkan(); for (const g of this.m.kelompok.values()) this.pasang(g); this.cekPinggir(true); this.versi++; }

  // ---- Menaruh gambar keping sesuai kelompoknya ----
  private titikTengah(g: Kelompok): [number, number] { let [x, y] = [0, 0]; const n = Math.min(g.isi.length, 40); const l = g.isi.length / n; for (let i = 0; i < n; i++) { const [a, b] = this.pusat[g.isi[Math.floor(i * l)]!]!; x += a; y += b; } return keMeja(g, x / n, y / n); }
  private pasang(g: Kelompok, t: Tampil | undefined = this.tampil.get(g.id)) {
    const putar = (g.k * Math.PI) / 2 + (t?.miring ?? 0);
    const naik = t?.angkat ?? 0;
    const besar = 1 + naik * (g.isi.length > 60 ? 0.012 : 0.04);
    const [cx, cy] = naik || t?.miring ? this.titikTengah(g) : [0, 0];
    const [ox, oy] = [t?.ox ?? 0, t?.oy ?? 0];
    const { petak, skala } = this.o.atlas;
    const s = (U / skala) * besar;
    const [co, si] = [Math.cos(t?.miring ?? 0), Math.sin(t?.miring ?? 0)];
    const u = ukuranKeping(this.m) * U;
    // Bayangannya selalu ke kanan bawah. Saat terangkat, dia menjauh dan melembut.
    const [bx, by] = [u * (0.028 + naik * 0.09), u * (0.04 + naik * 0.13)];
    const z = g.kunci ? -20 : g.pegang !== null ? 5e6 + g.z * 2 : g.z * 2;
    const orang = g.pegang !== null && g.pegang !== this.o.pemain.kursi ? this.orang.get(g.pegang) : undefined;
    for (const i of g.isi) {
      const q = petak[i]!;
      let [x, y] = keMeja(g, q.ax, q.ay);
      if (t && (naik || t.miring)) { const [dx, dy] = [(x - cx) * besar, (y - cy) * besar]; x = cx + dx * co - dy * si; y = cy + dx * si + dy * co; }
      x = (x + ox) * U; y = (y + oy) * U;
      const k = this.keping[i]!.setPosition(x, y).setRotation(putar).setScale(s).setDepth(z + 1);
      const b = this.bayang[i]!.setRotation(putar).setDepth(z);
      if (orang) { const r = 1.05; b.setTint(orang.warna).setAlpha(0.95).setScale(s * r); const [px, py] = keMeja({ k: g.k, x: 0, y: 0 }, (q.w / skala) * (r - 1) * 0.5, (q.h / skala) * (r - 1) * 0.5); b.setPosition(x - px * U, y - py * U); }
      else b.setTint(0x120a06).setAlpha(g.kunci ? 0 : 0.38 - naik * 0.14).setScale(s).setPosition(x + bx, y + by);
      this.warnai(i, g, k);
    }
    this.kotor = true;
  }
  /** Yang bukan pinggiran memudar, dan yang terpilih diberi warna. */
  private warnai(i: number, g: Kelompok, k = this.keping[i]!) {
    const redup = (this.hanyaPinggir && !this.pinggirKelompok(g)) || (g.nampan >= 0 && !this.diNampan(g));
    k.setAlpha(redup ? 0.13 : 1).setTint(this.pilihan.has(g.id) ? 0xffdf9a : 0xffffff);
    if (redup) this.bayang[i]!.setAlpha(0);
  }
  /** Yang sudah masuk nampan tidak ikut memenuhi meja. */ private diNampan(_g: Kelompok) { return false; }
  private pinggirKelompok(g: Kelompok) { return g.isi.some((i) => this.pinggir[i]); }
  aturPinggiran(v: boolean) { this.hanyaPinggir = v; for (const g of this.m.kelompok.values()) this.pasang(g); }
  aturBayangan(v: boolean) { this.hantu?.setVisible(v && this.m.mode === "garis"); }

  /** Kabar dari pemain lain atau server. */
  ubah(u: UbahPuzzle, sendiri: boolean, lama: Map<number, [number, number]>) {
    if (!this.siap) return;
    const { m } = this;
    this.versi++;
    if (u.j === "nampan") { for (const g of m.kelompok.values()) this.pasang(g); return; }
    if (u.j === "lepas") { for (const g of m.kelompok.values()) if (g.pegang === null && this.tampil.has(g.id)) this.tampil.get(g.id)!.angkat = Math.min(1, this.tampil.get(g.id)!.angkat); for (const g of m.kelompok.values()) this.pasang(g); return; }
    const kena = new Set((u.j === "ratakan" ? u.t.map((t) => t[0]!) : u.g).map((i) => kelompokDi(m, i)));
    for (const g of kena) {
      if (!sendiri) {
        // Mulai dari tempatnya yang terlihat, lalu meluncur ke tempat barunya.
        const l = lama.get(g.isi[0]!) ?? lama.get(g.id);
        const t = this.tampil.get(g.id) ?? { ox: 0, oy: 0, angkat: 0, miring: 0 };
        if (l) { const o = u.j === "taruh" ? (this.orang.get(u.s)?.geser ?? [0, 0]) : [0, 0]; t.ox = l[0] + (u.j === "taruh" ? o[0]! : 0) - g.x; t.oy = l[1] + (u.j === "taruh" ? o[1]! : 0) - g.y; }
        this.tampil.set(g.id, t);
      }
      this.pasang(g);
    }
    if (u.j === "taruh") {
      if (!sendiri) { const p = this.orang.get(u.s); if (p) { p.geser = [0, 0]; p.tujuan = [0, 0]; } }
      if (!sendiri && (u.gabung.length || u.kunci)) { this.nyalakan(u.g[0]!, u.gabung, false); this.o.onPasang(); }
      if (u.kunci || u.gabung.length) this.cekPinggir();
    }
  }
  /** Tempat semua kelompok sebelum kabar diterapkan, supaya gerakannya bisa dihaluskan. */
  tempatKini(u: UbahPuzzle): Map<number, [number, number]> { const p = new Map<number, [number, number]>(); if (u.j === "taruh" || u.j === "ratakan" || u.j === "ambil") for (const i of u.j === "ratakan" ? u.t.map((t) => t[0]!) : u.g) { const g = kelompokDi(this.m, i); const t = this.tampil.get(g.id); p.set(g.isi[0]!, [g.x + (t?.ox ?? 0), g.y + (t?.oy ?? 0)]); p.set(g.id, [g.x + (t?.ox ?? 0), g.y + (t?.oy ?? 0)]); } return p; }
  /** Kalah cepat: kepingnya lepas pelan dari tangan. */
  ditolak(keping: number[]) { for (const i of keping) { const g = kelompokDi(this.m, i); if (this.pegang?.id.some((k) => this.m.di[k] === g.id)) { this.pegang = null; this.o.onSeret(false); } this.tampil.set(g.id, { ox: 0, oy: 0, angkat: 1, miring: 0 }); this.pasang(g); } audio.emit("puzzle.taruh", { vol: -6 }); }

  // ---- Mencari keping di bawah kursor ----
  private dunia(sx: number, sy: number): [number, number] { const c = this.kamera; const { w, h } = this.layar(); return [(sx - w / 2) / c.z + c.x, (sy - h / 2) / c.z + c.y]; }
  keLayar(x: number, y: number): [number, number] { const c = this.kamera; const { w, h } = this.layar(); return [(x * U - c.x) * c.z + w / 2, (y * U - c.y) * c.z + h / 2]; }
  layar() { return { w: this.scale.width * this.scale.zoom, h: this.scale.height * this.scale.zoom }; }
  /** Keping paling atas di titik ini, berdasarkan bentuk aslinya. */
  cari(sx: number, sy: number): Kelompok | null {
    const [wx, wy] = this.dunia(sx, sy).map((v) => v / U) as [number, number];
    const { petak, skala, garis } = this.o.atlas;
    let pilih: Kelompok | null = null;
    for (const g of this.m.kelompok.values()) {
      if (g.kunci || (pilih && g.z < pilih.z) || (this.hanyaPinggir && !this.pinggirKelompok(g)) || g.nampan >= 0) continue;
      const [x, y] = dariMeja(g, wx, wy);
      for (const i of g.isi) { const q = petak[i]!; if (x < q.ax || y < q.ay || x > q.ax + q.w / skala || y > q.ay + q.h / skala) continue; if (dalamPoligon(garis[i]!, x, y)) { pilih = g; break; } }
    }
    return pilih;
  }

  // ---- Mouse ----
  tekan(sx: number, sy: number, tombol: number, shift: boolean) {
    if (!this.siap || this.tumpah || this.usai) return;
    this.kursor = { x: sx, y: sy, ada: true };
    if (this.pegang?.lengket) { this.lepaskan(); return; }
    if (this.pegang) return;
    if (tombol === 1 || this.spasi) { this.mulaiGeser(sx, sy); return; }
    if (tombol !== 0) return;
    const g = this.cari(sx, sy);
    if (!g) { if (shift) this.tarik = { j: "pilih", x: sx, y: sy, cx: sx, cy: sy }; else { this.bersihkanPilihan(); this.mulaiGeser(sx, sy); } return; }
    if (shift) { if (this.pilihan.has(g.id)) this.pilihan.delete(g.id); else this.pilihan.add(g.id); this.pasang(g); this.o.onPilih(this.pilihan.size); return; }
    if (g.pegang !== null && g.pegang !== this.o.pemain.kursi) return;
    this.ambil(this.pilihan.has(g.id) ? [...this.pilihan] : [g.id], sx, sy);
  }
  private mulaiGeser(sx: number, sy: number) { this.tarik = { j: "geser", x: sx, y: sy, cx: this.kamera.tx, cy: this.kamera.ty }; }
  private ambil(id: number[], sx: number, sy: number) {
    const dapat = this.o.pemain.ambil(id);
    if (!dapat.length) return;
    if (!this.pilihan.has(dapat[0]!)) this.bersihkanPilihan();
    this.pegang = { id: dapat, dari: this.dunia(sx, sy), asal: new Map(dapat.map((i) => { const g = this.m.kelompok.get(i)!; return [i, { x: g.x, y: g.y }]; })), lengket: false, saat: performance.now(), jauh: 0, vx: 0 };
    for (const i of dapat) { this.terakhir.set(i, [...this.m.kelompok.get(i)!.isi]); if (!this.tampil.has(i)) this.tampil.set(i, { ox: 0, oy: 0, angkat: 0, miring: 0 }); this.pasang(this.m.kelompok.get(i)!); }
    audio.emit("puzzle.ambil");
    this.o.onSeret(true);
  }
  gerak(sx: number, sy: number) {
    if (!this.siap) return;
    this.kursor = { x: sx, y: sy, ada: true };
    if (this.tarik?.j === "geser") { const c = this.kamera; c.tx = c.x = this.tarik.cx - (sx - this.tarik.x) / c.z; c.ty = c.y = this.tarik.cy - (sy - this.tarik.y) / c.z; this.jagaKamera(); } else if (this.tarik) { this.tarik.cx = sx; this.tarik.cy = sy; }
    this.seret();
    this.gerakKirim = true;
  }
  private seret() {
    const p = this.pegang;
    if (!p) return;
    const [x, y] = this.dunia(this.kursor.x, this.kursor.y);
    const [dx, dy] = [(x - p.dari[0]) / U, (y - p.dari[1]) / U];
    p.jauh = Math.max(p.jauh, Math.hypot(dx, dy) * U * this.kamera.z);
    for (const i of p.id) { const a = p.asal.get(i)!; const g = kelompokDi(this.m, i); const lama = g.x; if (this.o.pemain.geser(i, { k: g.k, x: a.x + dx, y: a.y + dy })) p.vx += (g.x - lama) * U * this.kamera.z; }
    this.versi++;
  }
  lepas(sx: number, sy: number) {
    if (!this.siap) return;
    this.kursor = { x: sx, y: sy, ada: true };
    if (this.tarik) { const t = this.tarik; this.tarik = null; if (t.j === "pilih") this.pilihKotak(t); return; }
    const p = this.pegang;
    if (!p || p.lengket) return;
    // Klik singkat tanpa menggeser: kepingnya menempel di kursor sampai diklik lagi.
    if (p.jauh < 5 && performance.now() - p.saat < 320) { p.lengket = true; return; }
    this.lepaskan();
  }
  /** Batal di tengah jalan, misalnya jendelanya kehilangan fokus. */
  jatuhkan() { this.tarik = null; if (this.pegang) this.lepaskan(true); }
  private lepaskan(diam = false) {
    const p = this.pegang!;
    this.pegang = null;
    this.o.onSeret(false);
    const { m } = this;
    const sebelum = p.id.map((i) => { const g = kelompokDi(m, i); return { i, x: g.x, y: g.y, t: this.tampil.get(g.id) }; });
    const h = this.o.pemain.taruh(p.id, 1 / (U * this.kamera.z), this.pinggir);
    if (!h) { for (const { i } of sebelum) this.pasang(kelompokDi(m, i)); return; }
    this.versi++;
    for (const { i, x, y, t } of sebelum) {
      const g = kelompokDi(m, i);
      if (t) this.tampil.delete(i);
      // Ditarik ke posisi yang pas dalam 90 ms: gambarnya mulai dari tempat dilepas.
      const cocok = h.gabung.length > 0 || g.kunci;
      if (!cocok) this.tampil.set(g.id, { ox: 0, oy: 0, angkat: t?.angkat ?? 0, miring: t?.miring ?? 0 });
      this.pasang(g);
      if (cocok) this.tarikan.push({ keping: this.isiLama(g, i, p.id), dx: x - g.x, dy: y - g.y, t: 0 });
    }
    if (h.gabung.length || h.kunci) { this.klik(h.besar); this.nyalakan(p.id[0]!, h.gabung, true); this.cekPinggir(); this.bersihkanPilihan(); this.o.onPasang(); } else if (!diam) audio.emit("puzzle.taruh");
  }
  /** Keping yang tadi dipegang, sebelum menjadi bagian kelompok yang lebih besar. */
  private isiLama(g: Kelompok, i: number, _semua: number[]): number[] { const n = this.terakhir.get(i); return n && n.every((k) => g.isi.includes(k)) ? n : [i]; }
  private terakhir = new Map<number, number[]>();
  private tarikan: { keping: number[]; dx: number; dy: number; t: number }[] = [];
  /** Bunyi klik. Beruntun dalam 10 detik membuat nadanya naik sedikit, dan dua kelompok besar berbunyi lebih dalam. */
  private klik(besar: number) {
    const now = performance.now();
    this.kliks = [...this.kliks.filter((t) => now - t < 10_000), now];
    if (besar >= 8) audio.emit("puzzle.satu");
    audio.emit("puzzle.klik", { nada: besar >= 8 ? 0.84 : 2 ** (Math.min(9, this.kliks.length - 1) / 24) });
  }
  /** Celah di antara dua keping menyala sesaat. Untuk dua kelompok besar, kilaunya berjalan di sepanjang sambungan. */
  private nyalakan(i: number, gabung: readonly number[], sendiri: boolean) {
    const g = kelompokDi(this.m, i);
    const baru = new Set(this.terakhir.get(i) ?? [i]);
    const jalur: number[][] = [];
    for (const { t, a, b } of this.o.potongan.sisi) if (b >= 0 && baru.has(a) !== baru.has(b) && this.m.di[a] === g.id && this.m.di[b] === g.id) { const l: number[] = []; for (let k = 0; k < t.length; k += 2) { const [x, y] = keMeja(g, t[k]!, t[k + 1]!); l.push(x * U, y * U); } jalur.push(l); }
    if (g.kunci) { const t = this.o.atlas.garis[i]!; const l: number[] = []; for (let k = 0; k <= t.length; k += 2) l.push(t[k % t.length]! * U, t[(k + 1) % t.length]! * U); jalur.push(l); }
    const banyak = gabung.length > 0 && baru.size >= 8;
    if (jalur.length) this.cahaya.push({ jalur, umur: 0, lama: banyak ? 0.8 : 0.34, warna: sendiri ? 0xfff4dc : 0xcfeaf0, tebal: 5, jalan: banyak && jalur.length > 2 });
  }
  private cekPinggir(diam = false) {
    if (this.pinggirSelesai) return;
    const p = this.pinggir.flatMap((v, i) => (v ? [i] : []));
    const g = kelompokDi(this.m, p[0]!);
    if (!p.every((i) => (this.m.mode === "garis" ? kelompokDi(this.m, i).kunci : this.m.di[i] === g.id))) return;
    this.pinggirSelesai = true;
    if (diam || this.m.kelompok.size === 1) return;
    this.rangkaNyala = 1;
    audio.emit("puzzle.pinggir");
  }

  // ---- Memilih banyak ----
  private pilihKotak(t: { x: number; y: number; cx: number; cy: number }) {
    const [a, b] = [this.dunia(Math.min(t.x, t.cx), Math.min(t.y, t.cy)), this.dunia(Math.max(t.x, t.cx), Math.max(t.y, t.cy))];
    this.bersihkanPilihan();
    for (const g of this.m.kelompok.values()) { if (g.kunci || g.pegang !== null || g.nampan >= 0 || (this.hanyaPinggir && !this.pinggirKelompok(g))) continue; const [x, y] = this.titikTengah(g).map((v) => v * U) as [number, number]; if (x > a[0] && x < b[0] && y > a[1] && y < b[1] && this.pilihan.size < 400) this.pilihan.add(g.id); }
    for (const i of this.pilihan) this.pasang(this.m.kelompok.get(i)!);
    this.o.onPilih(this.pilihan.size);
  }
  bersihkanPilihan() { if (!this.pilihan.size) return; const l = [...this.pilihan]; this.pilihan.clear(); for (const i of l) { const g = this.m.kelompok.get(i); if (g) this.pasang(g); } this.o.onPilih(0); }
  /** Yang sedang dipegang, atau yang terpilih. */
  terpilih(): number[] { return (this.pegang?.id ?? [...this.pilihan]).filter((i) => this.m.kelompok.has(i)); }
  segarkanKelompok(keping: readonly number[]) { for (const i of keping) { this.tampil.delete(this.m.di[i]!); this.pasang(kelompokDi(this.m, i)); } this.versi++; }
  /** Dipegang lalu dijatuhkan di sebuah nampan: lepas tanpa menempel. */
  lepasKe(): number[] { const l = this.terpilih(); if (this.pegang) { this.pegang = null; this.o.onSeret(false); } this.pilihan.clear(); this.o.onPilih(0); return l; }

  // ---- Putar, tunjuk, petunjuk ----
  /** Putar yang dipegang. Kalau tidak ada, putar yang di bawah kursor. */
  putar(sx = this.kursor.x, sy = this.kursor.y): boolean {
    if (!this.m.putar || this.usai || this.tumpah) return false;
    const p = this.pegang;
    const pusat = this.dunia(sx, sy).map((v) => v / U) as [number, number];
    if (p) {
      for (const i of p.id) if (this.o.pemain.putar(i, ...pusat)) { const g = kelompokDi(this.m, i); p.asal.set(i, { x: g.x, y: g.y }); this.ayunkan(g); }
      p.dari = this.dunia(sx, sy);
      audio.emit("puzzle.putar");
      return true;
    }
    const g = this.cari(sx, sy);
    if (!g || !this.o.pemain.ambil([g.id]).length) return false;
    const [x, y] = this.titikTengah(g);
    this.o.pemain.putar(g.id, x, y);
    this.o.pemain.taruh([g.id], 0);
    this.ayunkan(kelompokDi(this.m, g.isi[0]!));
    this.versi++;
    audio.emit("puzzle.putar");
    return true;
  }
  private ayunkan(g: Kelompok) { const t = this.tampil.get(g.id) ?? { ox: 0, oy: 0, angkat: 0, miring: 0 }; if (!this.o.tenang) t.miring = -Math.PI / 2 * 0.6; this.tampil.set(g.id, t); this.pasang(g); }
  titik(sx: number, sy: number): [number, number] { return this.dunia(sx, sy).map((v) => Math.round(v / U)) as [number, number]; }
  tunjuk(x: number, y: number, warna: string, nama: string) {
    const t = this.add.text(x * U, y * U, `${nama}: coba lihat sini`, { fontFamily: '"Lilita One"', fontSize: "20px", color: C.susu, stroke: C.tinta, strokeThickness: 6, resolution: 2 }).setOrigin(0.5, 0).setDepth(1e7 + 2);
    this.tanda.push({ x: x * U, y: y * U, umur: 0, warna: angka(warna), nama, t });
    audio.emit("puzzle.tunjuk");
  }
  /** Sorot satu keping lepas dan daerah asalnya selama 4 detik. */
  sorotPetunjuk() {
    const lepas = [...this.m.kelompok.values()].filter((g) => !g.kunci && g.pegang === null && g.nampan < 0).sort((a, b) => a.isi.length - b.isi.length);
    const g = lepas[Math.floor(Math.random() * Math.min(lepas.length, 12))];
    if (!g) return;
    this.petunjuk = { i: g.isi[0]!, umur: 0 };
    const [x, y] = this.titikTengah(g).map((v) => v * U) as [number, number];
    const { w, h } = this.layar();
    const c = this.kamera;
    // Kalau kepingnya di luar layar, kameranya mundur sampai dua-duanya terlihat.
    const [ax, ay] = this.pusat[g.isi[0]!]!.map((v) => v * U) as [number, number];
    const z = Math.min(c.tz, (w - 200) / (Math.abs(ax - x) + 200), (h - 240) / (Math.abs(ay - y) + 200));
    c.tx = (ax + x) / 2; c.ty = (ay + y) / 2; c.tz = z;
    audio.emit("puzzle.petunjuk");
  }

  /** Keping lepas di layar disusun supaya tidak bertumpuk. Yang dipegang orang lain tidak ikut. */
  ratakan(): number[][] {
    const { m } = this;
    const u = ukuranKeping(m);
    const { w, h } = this.layar();
    const [a, b] = [this.dunia(0, 60).map((v) => v / U), this.dunia(w, h - 76).map((v) => v / U)] as [[number, number], [number, number]];
    const bt = batasMeja(m);
    const [x0, y0, x1, y1] = [Math.max(a[0], bt.x0) + u, Math.max(a[1], bt.y0) + u, Math.min(b[0], bt.x1) - u, Math.min(b[1], bt.y1) - u];
    const isi = [...m.kelompok.values()].filter((g) => !g.kunci && g.pegang === null && g.nampan < 0 && g.isi.length === 1).map((g) => ({ g, p: this.titikTengah(g) })).filter(({ p }) => p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1);
    const besar = [...m.kelompok.values()].filter((g) => !g.kunci && g.isi.length > 1).map((g) => { let k: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const i of g.isi) { const [x, y] = keMeja(g, ...this.pusat[i]!); k = [Math.min(k[0], x), Math.min(k[1], y), Math.max(k[2], x), Math.max(k[3], y)]; } return k; });
    let jarak = u * 1.55;
    let petak: [number, number][] = [];
    for (let c = 0; c < 26; c++) {
      petak = [];
      for (let y = y0; y <= y1; y += jarak) for (let x = x0; x <= x1; x += jarak) {
        const diPapan = m.mode === "garis" && x > -u * 0.7 && x < m.w + u * 0.7 && y > -u * 0.7 && y < m.h + u * 0.7;
        if (!diPapan && !besar.some((k) => x > k[0] - u && x < k[2] + u && y > k[1] - u && y < k[3] + u)) petak.push([x, y]);
      }
      if (petak.length >= isi.length) break;
      jarak *= 0.95;
    }
    // Tiap keping ke petak kosong terdekat, supaya yang sedang dilihat tidak pergi jauh.
    const pakai = new Set<number>();
    return isi.flatMap(({ g, p }) => {
      let [n, d] = [-1, Infinity];
      petak.forEach(([x, y], i) => { if (pakai.has(i)) return; const q = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (q < d) { d = q; n = i; } });
      if (n < 0) return [];
      pakai.add(n);
      const t = tempatDi(g.k, ...this.pusat[g.isi[0]!]!, ...petak[n]!);
      return [[g.isi[0]!, t.x, t.y]];
    });
  }

  // ---- Tangan orang lain ----
  tambahOrang(s: number, nama: string, pid: number) {
    this.hapusOrang(s);
    const img = this.add.image(0, 0, `tangan-${pid}-buka`).setScale(0.5).setOrigin(0.24, 0.15);
    const t = this.add.text(30, 66, nama, { fontFamily: '"Lilita One"', fontSize: "17px", color: TINTA_PEMAIN[pid], backgroundColor: WARNA_PEMAIN[pid], padding: { x: 8, y: 3 }, resolution: 2 }).setOrigin(0.5, 0);
    const c = this.add.container(0, 0, [img, t]).setDepth(1e7 + 1).setVisible(false);
    this.orang.set(s, { s, nama, warna: angka(WARNA_PEMAIN[pid]!), x: 0, y: 0, tx: 0, ty: 0, gaya: "buka", diam: 0, sejak: pid, geser: [0, 0], tujuan: [0, 0], c, img });
  }
  hapusOrang(s: number) { this.orang.get(s)?.c.destroy(); this.orang.delete(s); }
  daftarOrang() { return [...this.orang.values()]; }
  gerakOrang(s: number, x: number, y: number, d?: [number, number]) {
    const p = this.orang.get(s);
    if (!p) return;
    if (!p.c.visible) { p.x = x; p.y = y; }
    p.tx = x; p.ty = y; p.diam = 0;
    p.tujuan = d ?? [0, 0];
    p.c.setVisible(true);
  }

  // ---- Kamera ----
  /** Sejauh ini saja mundurnya: seluruh meja, atau semua isinya kalau lebih luas. */
  private zoomKecil() { const b = batasMeja(this.m); const { w, h } = this.layar(); return Math.min(w / ((b.x1 - b.x0) * U), h / ((b.y1 - b.y0) * U)) * 0.9; }
  zoom(kali: number, sx = this.layar().w / 2, sy = this.layar().h / 2) {
    const c = this.kamera;
    const [x, y] = this.dunia(sx, sy);
    const { w, h } = this.layar();
    const u = ukuranKeping(this.m) * U;
    c.tz = jepit(c.tz * kali, this.zoomKecil(), Math.max(this.zoomSemua() * 1.5, 190 / u));
    // Titik di bawah kursor tetap di bawah kursor.
    const nx = x - (sx - w / 2) / c.tz;
    const ny = y - (sy - h / 2) / c.tz;
    if (kali !== 1) { c.tx = nx; c.ty = ny; }
    this.jagaKamera();
  }
  geserLayar(dx: number, dy: number) { const c = this.kamera; c.tx += dx / c.z; c.ty += dy / c.z; this.jagaKamera(); }
  /** Papan dan semua keping di atas meja, dengan sedikit ruang di sekelilingnya. */
  private isiMeja() {
    const { m } = this;
    const u = ukuranKeping(m);
    let [x0, y0, x1, y1] = [0, 0, m.w, m.h];
    for (const g of m.kelompok.values()) { if (g.nampan >= 0 || g.kunci) continue; for (const i of g.isi.length > 40 ? g.isi.filter((_, n) => n % 7 === 0) : g.isi) { const [x, y] = keMeja(g, ...this.pusat[i]!); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
    return { x0: x0 - u, y0: y0 - u, x1: x1 + u, y1: y1 + u };
  }
  private zoomSemua(b = this.isiMeja()) { const { w, h } = this.layar(); return Math.min((w - this.ruangKanan) / ((b.x1 - b.x0) * U), (h - 134) / ((b.y1 - b.y0) * U)); }
  /** Lebar yang dipakai contekan di kanan. Kepingnya tidak ditaruh di baliknya. */ ruangKanan = 0;
  /** Lihat seluruh meja. */
  semuaMeja(langsung = false) { const b = this.isiMeja(); const c = this.kamera; c.tz = this.zoomSemua(b); c.tx = ((b.x0 + b.x1) * U) / 2 + Math.max(0, this.ruangKanan - Math.max(0, (this.layar().w - (b.x1 - b.x0) * U * c.tz) / 2)) / c.tz; c.ty = ((b.y0 + b.y1) * U) / 2 + 8 / c.tz; if (langsung) Object.assign(c, { x: c.tx, y: c.ty, z: c.tz }); this.o.onKamera(); }
  /** Papannya memenuhi layar. */
  lihatPapan(langsung = false) { const { m } = this; const c = this.kamera; const { w, h } = this.layar(); c.tz = Math.min((w - 60) / (m.w * U), (h - 160) / (m.h * U)); c.tx = (m.w * U) / 2; c.ty = (m.h * U) / 2 + 8 / c.tz; if (langsung) Object.assign(c, { x: c.tx, y: c.ty, z: c.tz }); this.o.onKamera(); }
  keTitik(x: number, y: number) { this.kamera.tx = x * U; this.kamera.ty = y * U; this.jagaKamera(); }
  private jagaKamera() { const b = batasMeja(this.m); const c = this.kamera; c.tx = jepit(c.tx, b.x0 * U, b.x1 * U); c.ty = jepit(c.ty, b.y0 * U, b.y1 * U); c.x = jepit(c.x, b.x0 * U - 400, b.x1 * U + 400); c.y = jepit(c.y, b.y0 * U - 400, b.y1 * U + 400); this.o.onKamera(); }
  /** Bagian meja yang terlihat, dalam satuan potong. */
  pandangan() { const { w, h } = this.layar(); const [a, b] = [this.dunia(0, 0), this.dunia(w, h)]; return { x0: a[0] / U, y0: a[1] / U, x1: b[0] / U, y1: b[1] / U, z: this.kamera.z }; }
  /** Lebar satu keping di layar, dalam piksel. */
  get pikselKeping() { return ukuranKeping(this.m) * U * this.kamera.z; }

  // ---- Tumpah dan selesai ----
  /** Kotak dimiringkan dari atas, lalu semua keping tumpah berantakan. */
  tumpahkan() {
    if (this.o.tenang) return;
    const n = this.keping.length;
    const jeda = Float32Array.from({ length: n }, () => Math.random() ** 0.8 * 1.15);
    const atas = this.isiMeja().y0;
    const dari: [number, number] = [this.m.w / 2, atas + this.m.h * 0.02];
    // Kotaknya sendiri: karton cokelat dengan gambar yang sama di depannya.
    const s = (this.m.w * U * 0.34) / Math.max(1, this.m.w * U);
    const [w, h] = [this.m.w * U * s, this.m.h * U * s];
    const kotak = this.add.container(dari[0] * U, dari[1] * U, [this.add.rectangle(10, 14, w + 60, h + 50, 0x1a0e06, 0.35), this.add.rectangle(0, 0, w + 54, h + 44, 0x8a5a33).setStrokeStyle(9, 0x16303d), this.add.rectangle(0, h / 2 + 12, w + 20, 16, 0x5b3820), this.add.image(0, -6, "utuh", "isi").setDisplaySize(w, h)]).setDepth(1e7 + 2);
    this.tumpah = { t: 0, jeda, dari, kotak };
    audio.emit("puzzle.tumpah");
  }
  private perbaruiTumpah(dt: number) {
    const q = this.tumpah!;
    q.t += dt;
    const { petak } = this.o.atlas;
    const s = U / this.o.atlas.skala;
    // Datang dari atas, dimiringkan, bergoyang selama isinya keluar, lalu pergi lagi.
    const datang = 1 - (1 - jepit(q.t / 0.28, 0, 1)) ** 3;
    const pergi = jepit((q.t - 1.5) / 0.45, 0, 1) ** 2;
    q.kotak.setPosition(q.dari[0] * U, (q.dari[1] - this.m.h * 0.5 * (1 - datang + pergi)) * U).setRotation(datang * 2.75 + Math.sin(q.t * 26) * 0.05 * (1 - pergi)).setAlpha(1 - pergi);
    for (const g of this.m.kelompok.values()) for (const i of g.isi) {
      const f = jepit((q.t - 0.24 - q.jeda[i]!) / 0.75, 0, 1);
      const [x, y] = keMeja(g, petak[i]!.ax, petak[i]!.ay);
      const e = 1 - (1 - f) ** 3;
      const [px, py] = [q.dari[0] + (((i * 7919) % 2000) / 1000 - 1) * this.m.w * 0.13, q.dari[1]];
      const naik = Math.sin(f * Math.PI) * this.m.h * 0.16;
      const r = (g.k * Math.PI) / 2 + (1 - e) * (((i * 37) % 13) - 6);
      this.keping[i]!.setPosition((px + (x - px) * e) * U, (py + (y - py) * e - naik) * U).setRotation(r).setScale(s * (1 + (1 - f) * 0.25)).setAlpha(f > 0 ? 1 : 0).setVisible(true);
      this.bayang[i]!.setPosition((px + (x - px) * e) * U + 6 + naik * U * 0.2, (py + (y - py) * e) * U + 9).setRotation(r).setAlpha(f > 0 ? 0.3 : 0).setVisible(true);
    }
    if (q.t > 2.15) { q.kotak.destroy(); this.tumpah = null; for (const g of this.m.kelompok.values()) this.pasang(g); }
  }
  /** Keping terakhir berdenyut, hening sebentar, lalu cahaya menyapu seluruh gambar mengikuti garis potongannya. */
  rayakan(selesai: () => void) {
    for (const g of this.m.kelompok.values()) { if (g.x || g.y || g.k) this.tampil.set(g.id, { ox: g.x, oy: g.y, angkat: 0, miring: 0 }); g.x = g.y = 0; g.k = 0; this.pasang(g); }
    this.bersihkanPilihan();
    this.lihatPapan();
    this.denyut = null;
    for (const o of this.orang.values()) o.c.setVisible(false);
    this.usai = { t: 0, selesai };
  }
  private perbaruiUsai(dt: number) {
    const u = this.usai!;
    const tadi = u.t;
    u.t += dt;
    if (tadi < 0.75 && u.t >= 0.75) audio.emit("puzzle.selesai");
    const f = (u.t - 0.75) / 2.2;
    if (f > 0 && f < 1.15) {
      const L = (this.m.w + this.m.h) * 1.1;
      for (const { t } of this.o.potongan.sisi) {
        const d = ((t[0]! + t[1]!) / L - f) * 7;
        if (d > 0 || d < -1.6) continue;
        this.garis.lineStyle(7 * (1 + d / 1.6), 0xfff4c4, 0.95 * (1 + d / 1.6)).beginPath();
        for (let k = 0; k < t.length; k += 2) if (k) this.garis.lineTo(t[k]! * U, t[k + 1]! * U); else this.garis.moveTo(t[k]! * U, t[k + 1]! * U);
        this.garis.strokePath();
      }
    }
    if (tadi < 2.9 && u.t >= 2.9) { this.bertepuk(); this.hambur(); }
    if (u.t > 5) { const { selesai } = u; this.usai = null; selesai(); }
  }
  /** Semua yang ikut menyusun bertepuk tangan di tepi bawah. */
  private bertepuk() {
    const pid = [this.o.warnaSendiri, ...[...this.orang.values()].map((o) => o.sejak)];
    const { w, h } = this.layar();
    const z = this.kamera.z;
    pid.forEach((p, i) => {
      const [x, y] = this.dunia(w / 2 + (i - (pid.length - 1) / 2) * Math.min(190, w / (pid.length + 1)), h - 74);
      for (const d of [-1, 1]) {
        const t = this.add.image(x + (d * 46) / z, y + 160 / z, `tangan-${p}-buka`).setOrigin(0.4, 0.4).setScale((-d * 0.62) / z, 0.62 / z).setDepth(1e7 + 4).setRotation(d * 0.12);
        this.tweens.add({ targets: t, y, duration: 260, ease: "Back.out" });
        if (!this.o.tenang) this.tweens.add({ targets: t, x: x + (d * 17) / z, rotation: d * -0.1, delay: 260, duration: 120, yoyo: true, repeat: 6, ease: "Quad.in" });
        this.tweens.add({ targets: t, y: y + 220 / z, delay: 2_100, duration: 260, onComplete: () => t.destroy() });
      }
    });
    for (let i = 0; i < 5; i++) this.time.delayedCall(380 + i * 240, () => audio.emit("puzzle.taruh", { vol: -3 }));
  }
  /** Potongan warna dan kelopak yang beterbangan setelah selesai. */
  hambur() {
    if (this.o.tenang) return;
    const v = this.pandangan();
    for (let i = 0; i < 70; i++) {
      const q = Math.floor(Math.random() * this.keping.length);
      const p = this.o.atlas.petak[q]!;
      const x = (v.x0 + Math.random() * (v.x1 - v.x0)) * U;
      const o = this.add.image(x, v.y0 * U - 60, `atlas-${p.hal}`, q).setScale((U / this.o.atlas.skala) * 0.55).setDepth(1e7 + 3).setRotation(Math.random() * 6);
      if (i % 2) {
        const k = this.add.ellipse(v.x0 * U + Math.random() * (v.x1 - v.x0) * U, v.y0 * U - 40, 26 / this.kamera.z, 15 / this.kamera.z, [0xf7a6b8, 0xfffdf6, 0xf6b73c][i % 3]).setDepth(1e7 + 3).setRotation(Math.random() * 6);
        this.tweens.add({ targets: k, y: v.y1 * U + 60, x: k.x + (Math.random() - 0.5) * 700, rotation: k.rotation + (Math.random() - 0.5) * 16, delay: Math.random() * 1200, duration: 2600 + Math.random() * 1600, ease: "Sine.in", onComplete: () => k.destroy() });
      }
      this.tweens.add({ targets: o, y: v.y1 * U + 80, x: x + (Math.random() - 0.5) * 500, rotation: o.rotation + (Math.random() - 0.5) * 12, delay: Math.random() * 1500, duration: 2200 + Math.random() * 1400, onComplete: () => o.destroy() });
    }
  }

  // ---- Tiap frame ----
  override update(_t: number, delta: number) {
    if (!this.siap || !this.o.pemain.meja) return;
    const dt = Math.min(delta, 50) / 1000;
    this.umur += dt;
    this.perbaruiKamera(dt);
    this.garis.clear();
    if (this.tumpah) { this.perbaruiTumpah(dt); return; }
    const p = this.pegang;
    if (p) {
      // Di tepi layar, mejanya ikut bergeser.
      const { w, h } = this.layar();
      const T = 46;
      const { x, y } = this.kursor;
      const [gx, gy] = [x < T ? x / T - 1 : x > w - T ? 1 - (w - x) / T : 0, y < T ? y / T - 1 : y > h - T ? 1 - (h - y) / T : 0];
      if ((gx || gy) && p.jauh > 5) { const c = this.kamera; const l = (760 * dt) / c.z; c.tx = c.x += gx * l; c.ty = c.y += gy * l; this.jagaKamera(); this.gerakKirim = true; }
      this.seret();
      for (const i of p.id) this.terakhir.set(i, [...kelompokDi(this.m, i).isi]);
    }
    this.perbaruiKelompok(dt);
    this.perbaruiTerakhir();
    this.perbaruiOrang(dt);
    if (this.gerakKirim && performance.now() - this.gerakAkhir > 83) {
      this.gerakKirim = false;
      this.gerakAkhir = performance.now();
      const [x, y] = this.titik(this.kursor.x, this.kursor.y);
      let d: [number, number] | undefined;
      if (p) { const g = kelompokDi(this.m, p.id[0]!); const a = p.asal.get(p.id[0]!)!; d = [Math.round(g.x - a.x), Math.round(g.y - a.y)]; }
      this.o.onGerak(x, y, d);
    }
    if (this.usai) this.perbaruiUsai(dt);
    this.gambarGerak(dt);
    this.perbaruiBelalai(dt);
    if (this.kotor) this.saring();
  }
  /** Keping terakhir berdenyut pelan sampai ada yang mengambilnya. */
  private denyut: number | null = null;
  private denyutVersi = -1;
  private perbaruiTerakhir() {
    if (this.usai) return;
    if (this.denyutVersi !== this.versi) {
      this.denyutVersi = this.versi;
      const { m } = this;
      let sisa: Kelompok | null = null;
      if (m.mode === "garis") { let n = 0; for (const g of m.kelompok.values()) if (!g.kunci) { sisa = g; if (++n > 1) break; } if (n !== 1) sisa = null; }
      else if (m.kelompok.size === 2) sisa = [...m.kelompok.values()].sort((a, b) => a.isi.length - b.isi.length)[0]!;
      const id = sisa?.isi[0] ?? null;
      if ((id === null) !== (this.denyut === null)) this.o.onTerakhir?.(id !== null);
      this.denyut = id;
    }
    if (this.denyut === null || this.o.tenang) return;
    const g = kelompokDi(this.m, this.denyut);
    if (g.pegang === null && !this.tampil.has(g.id)) this.pasang(g, { ox: 0, oy: 0, angkat: 0.5 + Math.sin(this.umur * 3.4) * 0.5, miring: 0 });
  }
  private perbaruiKelompok(dt: number) {
    const p = this.pegang;
    const milik = new Set(p?.id.map((i) => this.m.di[i]!) ?? []);
    if (p) p.vx *= Math.exp(-dt * 9);
    for (const [id, t] of this.tampil) {
      const g = this.m.kelompok.get(id);
      if (!g) { this.tampil.delete(id); continue; }
      const orang = g.pegang !== null && !milik.has(id) ? this.orang.get(g.pegang) : undefined;
      const naik = milik.has(id) || orang ? 1 : 0;
      t.angkat += (naik - t.angkat) * Math.min(1, dt * 18);
      const miring = milik.has(id) && !this.o.tenang && g.isi.length < 40 ? jepit(p!.vx * 0.0011, -0.07, 0.07) : 0;
      t.miring += (miring - t.miring) * Math.min(1, dt * 12);
      if (orang) { t.ox += (orang.geser[0] - t.ox) * Math.min(1, dt * 20); t.oy += (orang.geser[1] - t.oy) * Math.min(1, dt * 20); } else { const f = Math.exp(-dt * 16); t.ox *= f; t.oy *= f; }
      if (!naik && t.angkat < 0.01 && Math.abs(t.miring) < 0.002 && Math.hypot(t.ox, t.oy) * U * this.kamera.z < 0.3) { this.tampil.delete(id); this.pasang(g, undefined); } else this.pasang(g, t);
    }
    // Tarikan 90 ms ke posisi yang pas.
    this.tarikan = this.tarikan.filter((x) => {
      x.t += dt / 0.09;
      const f = Math.max(0, 1 - x.t) ** 2;
      const g = kelompokDi(this.m, x.keping[0]!);
      if (g.pegang === null) for (const i of x.keping) { const q = this.o.atlas.petak[i]!; const [a, b] = keMeja(g, q.ax, q.ay); this.keping[i]!.setPosition((a + x.dx * f) * U, (b + x.dy * f) * U); }
      return x.t < 1;
    });
  }
  private perbaruiOrang(dt: number) {
    for (const o of this.orang.values()) {
      o.diam += dt;
      const f = Math.min(1, dt * 14);
      o.x += (o.tx - o.x) * f; o.y += (o.ty - o.y) * f;
      o.geser = [o.geser[0] + (o.tujuan[0] - o.geser[0]) * f, o.geser[1] + (o.tujuan[1] - o.geser[1]) * f];
      let pegang = false;
      for (const g of this.m.kelompok.values()) if (g.pegang === o.s) { pegang = true; if (!this.tampil.has(g.id)) this.tampil.set(g.id, { ox: 0, oy: 0, angkat: 0, miring: 0 }); }
      const gaya: GayaTangan = pegang ? "jepit" : this.tanda.some((t) => t.nama === o.nama && t.umur < 1.5) ? "tunjuk" : "buka";
      if (gaya !== o.gaya) { o.gaya = gaya; o.img.setTexture(`tangan-${o.sejak}-${gaya}`); }
      // Besarnya tetap di layar, berapa pun zoom-nya.
      o.c.setPosition(o.x * U, o.y * U).setScale(0.86 / this.kamera.z).setAlpha(o.diam > 25 ? 0.4 : 1);
    }
  }
  private gambarGerak(dt: number) {
    const g = this.garis;
    const z = this.kamera.z;
    this.cahaya = this.cahaya.filter((c) => {
      c.umur += dt;
      const f = c.umur / c.lama;
      if (f >= 1) return false;
      c.jalur.forEach((l, n) => {
        const a = c.jalan ? Math.max(0, 1 - Math.abs(f * 1.3 - n / c.jalur.length) * 4) : 1 - f;
        if (a <= 0) return;
        g.lineStyle((c.tebal / z) * (0.6 + a * 0.6), c.warna, a).beginPath();
        for (let k = 0; k < l.length; k += 2) if (k) g.lineTo(l[k]!, l[k + 1]!); else g.moveTo(l[k]!, l[k + 1]!);
        g.strokePath();
      });
      return true;
    });
    if (this.tarik?.j === "pilih") { const [a, b] = [this.dunia(this.tarik.x, this.tarik.y), this.dunia(this.tarik.cx, this.tarik.cy)]; g.fillStyle(0xf6b73c, 0.16).fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])).lineStyle(3 / z, 0xf6b73c, 0.95).strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); }
    const q = this.petunjuk;
    if (q) {
      q.umur += dt;
      const a = Math.min(1, q.umur * 4, (4 - q.umur) * 2) * (0.75 + Math.sin(q.umur * 9) * 0.25);
      if (q.umur >= 4) this.petunjuk = null; else {
        const k = kelompokDi(this.m, q.i);
        const t = this.o.atlas.garis[q.i]!;
        for (const [tempat, warna] of [[k, 0xffd58a], [{ k: 0, x: 0, y: 0 }, 0x7fe3e0]] as const) {
          g.lineStyle(6 / z, warna, a).beginPath();
          for (let i = 0; i <= t.length; i += 2) { const [x, y] = keMeja(tempat, t[i % t.length]!, t[(i + 1) % t.length]!); if (i) g.lineTo(x * U, y * U); else g.moveTo(x * U, y * U); }
          g.strokePath();
        }
        // Di mode Polos yang ditunjuk hanya daerahnya, bukan tempat persisnya.
        const [cx, cy] = this.pusat[q.i]!;
        g.lineStyle(4 / z, 0x7fe3e0, a * 0.7).strokeCircle(cx * U, cy * U, ukuranKeping(this.m) * U * (1.5 + Math.sin(q.umur * 5) * 0.15));
      }
    }
    this.tanda = this.tanda.filter((t) => {
      t.umur += dt;
      if (t.umur > 3) { t.t.destroy(); return false; }
      for (let i = 0; i < 2; i++) { const f = (t.umur * 1.1 + i * 0.5) % 1; g.lineStyle(6 / z, t.warna, (1 - f) * Math.min(1, (3 - t.umur) * 2)).strokeCircle(t.x, t.y, (14 + f * 54) / z); }
      t.t.setScale(1 / z).setPosition(t.x, t.y + 34 / z).setAlpha(Math.min(1, (3 - t.umur) * 2));
      return true;
    });
    // Seluruh pinggiran selesai: bingkai papan menyala keliling satu kali.
    if (this.rangkaNyala > 0) {
      this.rangkaNyala = Math.max(0, this.rangkaNyala - dt / 1.8);
      const [w, h] = [this.m.w * U, this.m.h * U];
      const total = 2 * (w + h);
      const s = (1 - this.rangkaNyala) * total;
      const di = (d: number): [number, number] => { const k = ((d % total) + total) % total; return k < w ? [k, 0] : k < w + h ? [w, k - w] : k < 2 * w + h ? [2 * w + h - k, h] : [0, total - k]; };
      for (let i = 0; i < 26; i++) { const [a, b] = [di(s - i * 34), di(s - (i + 1) * 34)]; if (s - i * 34 < 0) break; g.lineStyle(16 * (1 - i / 26), 0xffd58a, (1 - i / 26) * Math.min(1, this.rangkaNyala * 5)).lineBetween(a[0], a[1], b[0], b[1]); }
    }
  }
  /** Ujung belalai yang kadang mengintip dari tepi meja. */
  private perbaruiBelalai(dt: number) {
    if (this.o.tenang || !this.belalai) return;
    this.belalaiLagi -= dt;
    if (this.belalaiLagi > 0) return;
    this.belalaiLagi = 45 + Math.random() * 50;
    const b = batasMeja(this.m);
    const x = b.x1 * U;
    this.belalai.setTexture(`belalai-${Math.random() < 0.5 ? 1 : 0}`).setVisible(true).setPosition(x + 480, (b.y0 + Math.random() * (b.y1 - b.y0)) * U);
    this.tweens.add({ targets: this.belalai, x: x + 130, duration: 1400, ease: "Sine.inOut", hold: 2600, yoyo: true, onComplete: () => this.belalai?.setVisible(false) });
  }
  private perbaruiKamera(dt: number) {
    const c = this.kamera;
    const f = this.o.tenang ? 1 : 1 - Math.exp(-dt * 16);
    const beda = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) + Math.abs(c.tz / c.z - 1) * 1000;
    if (beda > 0.05) {
      // Zoom dihaluskan di sekitar titik tujuannya, jadi kursor tidak bergeser selama bergerak.
      const z0 = c.z;
      c.z += (c.tz - c.z) * f;
      const g = c.tz === z0 ? f : (1 / z0 - 1 / c.z) / (1 / z0 - 1 / c.tz);
      c.x += (c.tx - c.x) * jepit(Number.isFinite(g) ? g : f, 0, 1);
      c.y += (c.ty - c.y) * jepit(Number.isFinite(g) ? g : f, 0, 1);
      if (beda < 0.4) Object.assign(c, { x: c.tx, y: c.ty, z: c.tz });
      this.o.onKamera();
      this.kotor = true;
    }
    this.cameras.main.setZoom(c.z / this.scale.zoom).centerOn(c.x, c.y);
  }
  /** Hanya keping yang terlihat di layar yang digambar. */
  private saring() {
    this.kotor = false;
    const v = this.pandangan();
    const u = ukuranKeping(this.m) * 2.2;
    const [x0, y0, x1, y1] = [(v.x0 - u) * U, (v.y0 - u) * U, (v.x1 + u) * U, (v.y1 + u) * U];
    for (let i = 0; i < this.keping.length; i++) {
      const k = this.keping[i]!;
      const g = this.m.kelompok.get(this.m.di[i]!)!;
      const lihat = g.nampan < 0 && k.x > x0 && k.x < x1 && k.y > y0 && k.y < y1;
      k.visible = lihat;
      this.bayang[i]!.visible = lihat && this.bayang[i]!.alpha > 0;
    }
  }
  get posisiKursor(): [number, number] { return [this.kursor.x, this.kursor.y]; }
  get sedangSeret() { return this.pegang !== null; }
  get sedangTumpah() { return this.tumpah !== null; }
  /** Satu keping yang sedang dipegang, untuk tes. */
  get dipegang() { return this.pegang?.id ?? []; }
  persen() { return kemajuan(this.m); }
  tutup() { this.mati = true; this.siap = false; }
}
/** Kain yang paling beda dari gambarnya. */
export function kainTerbaik(rata: [number, number, number]): number { let [n, d] = [0, -1]; KAIN.forEach((k, i) => { const w = angka(k.warna); const j = Math.hypot(((w >> 16) & 255) - rata[0], ((w >> 8) & 255) - rata[1], (w & 255) - rata[2]); if (j > d) { d = j; n = i; } }); return n; }

export function mulaiMeja(meja: MejaPuzzle, induk: HTMLElement): { game: Phaser.Game; hancur: () => void } {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ukuran = () => ({ width: Math.max(1, Math.round(induk.clientWidth * dpr)), height: Math.max(1, Math.round(induk.clientHeight * dpr)) });
  const game = new Phaser.Game({
    type: Phaser.WEBGL, parent: induk, backgroundColor: "#4a2e1a", scene: meja, banner: false, scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr, ...ukuran() },
    audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false }, render: { antialias: true, mipmapFilter: "LINEAR_MIPMAP_LINEAR", powerPreference: "default" }, autoFocus: false,
  });
  const pantau = new ResizeObserver(() => { const u = ukuran(); game.scale.resize(u.width, u.height); });
  pantau.observe(induk);
  return { game, hancur: () => { meja.tutup(); pantau.disconnect(); game.destroy(true); } };
}
