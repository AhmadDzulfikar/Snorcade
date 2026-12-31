import Phaser from "phaser";
import type { Bunga } from "../../shared/barang";
import { type Kubah, LANGKAH_DANSA, terbuka } from "../../shared/kubah/aturan";
import { BENDA, type Benda, DANSA, denahBerkursi, denahKubah, DUDUK, type IdBenda, KUBAH, MASUK, PINTU_KELUAR, SKALA_KUBAH } from "../../shared/kubah/denah";
import { SUAPAN } from "../../shared/kubah/menu";
import type { PemainPublik, Pid } from "../../shared/protocol";
import { jepit } from "../../shared/denah";
import { lapisKarakter, SEL } from "../art/karakter";
import { raster } from "../art/raster";
import { C, type Gambar } from "../art/svg";
import { kunciBarang } from "../art/barang";
import { audio } from "../audio";
import type { Avatar } from "../lobby/avatar";
import type { Kendali } from "../lobby/kendali";
import { Rombongan } from "../lobby/rombongan";
import type { Net } from "../net/net";
import { ALAT, type Orkestra } from "./orkestra";
import { PintuKeluar } from "./pintu";
import * as L from "./seni/laut";
import { makanan, minuman, sendok } from "./seni/makanan";
import * as R from "./seni/ruangan";
import { buntal, MUSISI } from "./seni/warga";

const S = 0.5;
/** Kecepatan jalan, sedikit lebih pelan daripada di lobby. */
const LAJU = 215;
/** Letak empat pemain di panggung kerang, dan besarnya. */
const LETAK = [[112, 432], [206, 424], [300, 426], [382, 438]] as const;
const BESAR = 0.64;
export const LUKISAN = [
  { id: "rhone", judul: "Starry Night Over the Rhône", pelukis: "Vincent van Gogh", tahun: "1888", x: 486, w: 142, h: 110, bingkai: "#35607A" },
  { id: "ombak", judul: "The Great Wave off Kanagawa", pelukis: "Katsushika Hokusai", tahun: "sekitar 1831", x: 984, w: 148, h: 100, bingkai: "#8A5A44" },
  { id: "ciuman", judul: "The Kiss", pelukis: "Gustav Klimt", tahun: "1908", x: 1176, w: 112, h: 112, bingkai: "#9A6B24" },
] as const;
/** Kotak paling besar untuk foto kami. Fotonya masuk utuh, tanpa dipotong. */
const KOTAK_KAMI = { w: 250, h: 188 };
export type KlikKubah = { j: "musisi"; n: number } | { j: "kami" } | { j: "lukisan"; n: number } | { j: "botol" } | { j: "pintu" };
export interface OpsiPanggung {
  net: Net;
  kendali: Kendali;
  tenang: boolean;
  orkestra: Orkestra;
  aku: Pid;
  onDekat: (p: Pid | null) => void;
  onBenda: (b: Benda | null) => void;
  onBerdiri: () => void;
}
type Img = Phaser.GameObjects.Image;
interface Penghuni { o: Img; x: number; y: number; laju: number; fase: number; naik: number; jenis: "ikan" | "ubur"; kunci: string; besar: number }
const campur = (a: number, b: number, t: number) => { let h = 0; for (const s of [16, 8, 0]) h |= Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s; return h; };

/** Ruangan Kubah Laut: gambar, gerak, dan kamera. Aturannya datang dari server lewat `terima`. */
export class PanggungKubah extends Phaser.Scene {
  r!: Rombongan;
  private k: Kubah | null = null;
  /** Pemain di tiap kursi. */ private pid: (Pid | null)[] = [];
  private mati = false;
  private jadi = false;
  private umur = 0;
  private kamera: { x: number; y: number; z: number } | null = null;
  private dekat: Pid | null = null;
  private benda: Benda | null = null;
  private laut: Img[] = [];
  private penghuni: Penghuni[] = [];
  private musisi: { badan: Img; gerak: Img; c: Phaser.GameObjects.Container; gaya: string; arah: number; sejakTadi: number; bangga: number; asap: number }[] = [];
  private sinar: { o: Img; a: number }[] = [];
  private lilin: Img[] = [];
  private lilinNyala = 0;
  private redup: Img | null = null;
  private terang = 0;
  private mekarSampai = 0;
  private pijar: Img[] = [];
  private foto: { o: Img; b: { x: number; y: number; w: number; h: number } } | null = null;
  // ---- Ucapan di depan foto ----
  /** Yang sedang mengucapkan doa, dan di sisi mana dia berdiri. */
  private pengucap = new Map<number, { sisi: -1 | 1; x: number; sampai: boolean }>();
  private hangat = 0;
  /** Setengah lebar pigura, dalam satuan ruangan. */ private get setengahFoto() { return this.foto ? this.foto.b.w / 2 : 150; }
  /** Bergeser sendiri ke samping bawah pigura, supaya fotonya tidak tertutup, lalu menghadap ke sana. */
  ucapMulai(s: number) {
    const a = this.orangDi(s);
    const p = this.pid[s] ?? null;
    if (!a || p === null) return;
    // Berpencar ke dua sisi pigura. Yang datang belakangan berdiri lebih ke luar, jadi fotonya tetap kelihatan.
    const ada = [...this.pengucap].filter(([q]) => q !== s).map(([, u]) => u);
    const [kiri, kanan] = [-1, 1].map((q) => ada.filter((u) => u.sisi === q).length) as [number, number];
    const sisi: -1 | 1 = kiri === kanan ? (a.x < 750 ? -1 : 1) : kiri < kanan ? -1 : 1;
    const x = 750 + sisi * (this.setengahFoto + 66 + 74 * (sisi < 0 ? kiri : kanan));
    this.pengucap.set(s, { sisi, x, sampai: false });
    const arah = sisi < 0 ? "kanan" : "kiri";
    const profil = p === this.r.pid ? this.r.profil : (this.r.lain.get(p)?.profil ?? null);
    const tiba = () => {
      const u = this.pengucap.get(s);
      if (this.mati || !u || u.x !== x) return;
      u.sampai = true;
      a.pindah(a.x, a.y, arah, false);
      const kunci = `dada-${s}-${this.umur.toFixed(2)}`;
      if (profil) void raster({ w: SEL.w, h: SEL.h, isi: `<g transform="translate(6 16)">${lapisKarakter(profil.look, "samping", { tangan: [[10, 4], [13, 9]], merem: true })}</g>` }, 2).then((c) => { if (this.mati || this.pengucap.get(s) !== u) return; this.tambah(kunci, c); a.sikap(`kb-${kunci}`); });
      for (let i = 0; i < 3; i++) this.time.delayedCall(350 + i * 700, () => { if (this.pengucap.get(s) === u) this.hatiPelan(a.x + sisi * (10 + i * 7), a.y - 178); });
    };
    if (p !== this.r.pid) { this.time.delayedCall(560, tiba); return; }
    // Kita sendiri: berjalan pendek, sambil mengabarkan posisinya ke orang lain.
    const dari = { x: a.x, y: a.y };
    const j = { t: 0 };
    let kirim = 0;
    this.r.beku = true;
    const lama = Math.min(700, 120 + Math.hypot(x - a.x, 356 - a.y) * 3);
    this.tweens.add({ targets: j, t: 1, duration: this.o.tenang ? 1 : lama, ease: "Sine.inOut", onUpdate: () => {
      a.pindah(dari.x + (x - dari.x) * j.t, dari.y + (356 - dari.y) * j.t, x < dari.x ? "kiri" : "kanan", j.t < 1);
      if (this.umur - kirim > 0.09) { kirim = this.umur; this.o.net.kirim({ t: "gerak", x: Math.round(a.x), y: Math.round(a.y), arah: a.arah, jalan: true, at: Math.round(performance.now()) }); }
    }, onComplete: () => { this.r.beku = false; a.pindah(x, 356, arah, false); this.r.kirimPosisi(); tiba(); } });
  }
  ucapSelesai(s: number) { this.pengucap.delete(s); this.orangDi(s)?.sikap(null); }
  /** Sudah berjalan menjauh dari tempatnya. */
  ucapDitinggal(s: number) { const u = this.pengucap.get(s); const a = this.orangDi(s); return !!u?.sampai && (!a || Math.hypot(a.x - u.x, a.y - 356) > 46); }
  private hatiPelan(x: number, y: number) { const o = this.add.image(x, y, "hati-kecil").setScale(0.1).setDepth(2000); this.tweens.add({ targets: o, scale: 0.5, duration: 420, ease: "Back.out" }); this.tweens.add({ targets: o, y: y - 96, duration: this.o.tenang ? 1 : 2600, ease: "Sine.out" }); this.tweens.add({ targets: o, alpha: 0, delay: 1700, duration: 900, onComplete: () => o.destroy() }); }
  /** Dua orang berdoa bersamaan: hati mereka bertemu di bawah pigura, menjadi satu yang besar. */
  ucapBareng() {
    const y = (this.foto ? this.foto.b.y + this.foto.b.h : 290) + 62;
    for (const s of this.pengucap.keys()) { const a = this.orangDi(s); if (!a) continue; const o = this.add.image(a.x, a.y - 150, "hati-kecil").setScale(0.7).setDepth(2100); this.tweens.add({ targets: o, x: 750, y, delay: 700, duration: 900, ease: "Sine.inOut", onComplete: () => o.destroy() }); }
    this.time.delayedCall(1_600, () => {
      if (this.mati) return;
      audio.emit("kubah.harapan");
      const b = this.add.image(750, y, "hati-kecil").setScale(0.4).setDepth(2100);
      this.tweens.add({ targets: b, scale: 1.9, duration: 520, ease: "Back.out" });
      this.tweens.add({ targets: b, alpha: 0, scale: 2.2, delay: 2_400, duration: 900, onComplete: () => b.destroy() });
    });
  }
  /** Badan dan label nama semua orang di layar, untuk tes "foto tidak tertutup". */
  kotakOrang() {
    return this.pid.flatMap((_, s) => {
      const a = this.orangDi(s);
      if (!a) return [];
      const k = SKALA_KUBAH;
      const kotak = (x: number, y: number, w: number, h: number) => { const p = this.keLayar(x, y); return { x: p.x, y: p.y, w: w * p.k, h: h * p.k }; };
      return [{ mengucap: this.pengucap.has(s), pudar: a.pudar, badan: kotak(a.x - 34 * k, a.y - 146 * k, 68 * k, 150 * k), label: kotak(a.x - 40 * k, a.y - 175 * k, 80 * k, 30 * k) }];
    });
  }
  /** Kotak foto dan pengucapnya di layar, supaya balonnya duduk di samping foto. */
  letakUcap(s: number) {
    const u = this.pengucap.get(s);
    const a = this.orangDi(s);
    if (!u || !a || !this.foto) return null;
    const b = this.foto.b;
    const [p, q, kepala, kaki] = [this.keLayar(b.x, b.y), this.keLayar(b.x + b.w, b.y + b.h), this.keLayar(a.x, a.y - 172 * SKALA_KUBAH), this.keLayar(a.x, a.y)];
    return { sisi: u.sisi, foto: { kiri: p.x, atas: p.y, kanan: q.x, bawah: q.y }, x: kepala.x, atas: kepala.y, bawah: kaki.y };
  }
  private lukisanB: { x: number; y: number; w: number; h: number }[] = [];
  private lewat: { o: Img; dari: number; ke: number; y: number; lama: number; t: number } | null = null;
  private lewatLagi = 14;
  /** Menyender di bangku: kameranya melihat laut. */ menyender = false;

  constructor(private o: OpsiPanggung) { super("kubah"); }

  async muat() {
    const g: Record<string, Gambar> = {
      redup: R.pinggirGelap(), "papan-keluar": R.papanKeluar(), "jendela-lobby": R.jendelaLobby(), meja: R.mejaMakan(), kursi: R.kursi(), cangkang: R.cangkang(), panggung: R.lantaiPanggung(), bangku: R.bangkuKaca(), tong: R.tongBotol(), baskom: R.baskomUbur(), periskop: R.periskop(), kamera: R.kameraTua(), vas: R.vas(), "lilin-0": R.lilin(false), "lilin-1": R.lilin(true), tudung: R.tudung(), botol: R.gambarBotol(), jejak: R.jejak(), sendok: sendok(),
      "ikan-0": L.ikan(L.W.koral, C.susu), "ikan-1": L.ikan("#F6B73C", "#E8674F"), "ikan-2": L.ikan("#7FB6E8", "#35607A"), penyu: L.penyu(), pari: L.pari(), paus: L.paus(), gelembung: L.gelembung(), "gelembung-besar": L.gelembungBesar(),
      ...Object.fromEntries([L.W.biolum, L.W.koral, "#C9A7E8"].flatMap((w, i) => [false, true].map((k, j) => [`ubur-${i}-${j}`, L.uburUbur(w, k)]))),
      ...Object.fromEntries((["biasa", "menu", "saji"] as const).map((m) => [`buntal-${m}`, buntal(m)])),
      ...Object.fromEntries(MUSISI.flatMap((m, i) => [...(["main", "merem", "bangga"] as const).map((x) => [`musisi-${i}-${x}`, m.badan(x)]), [`musisi-${i}-gerak`, m.gerak]])),
      ...Object.fromEntries(LUKISAN.map((l) => [`bingkai-${l.id}`, R.piguraLukisan(l.w, l.h, l.bingkai)])),
    };
    const tajam = Math.min(1.6, 4096 / L.LATAR.w, Math.max(1.1, (window.devicePixelRatio || 1) * 1.1));
    const pasang = async (k: string, x: Gambar, s = 2) => { const c = await raster(x, s); if (!this.mati) this.tambah(k, c); };
    await Promise.all([...Object.entries(g).map(([k, v]) => pasang(k, v)), pasang("laut-0", L.lautMalam(), tajam), pasang("laut-1", L.puncakMalam(), tajam), pasang("rangka", R.rangka(), tajam),
      ...LUKISAN.map(async (l, i) => { const k = await gambarKe(`/kubah/v1/${l.id}.webp`, l.w * 3, l.h * 3); if (k && !this.mati) this.tambah(`lukisan-${i}`, k); })]);
    return !this.mati;
  }
  /** Texture milik ruangan ini. Semuanya dibuang saat pergi. */
  private milik = new Set<string>();
  private tambah(kunci: string, c: HTMLCanvasElement) { const k = `kb-${kunci}`; if (this.textures.exists(k)) this.textures.remove(k); this.textures.addCanvas(k, c); this.milik.add(k); }
  private gambar(kunci: string, x: number, y: number, d: number, s = S) { return this.add.image(x, y, `kb-${kunci}`).setScale(s).setDepth(d); }
  private benda3(kunci: string, x: number, y: number, g: Gambar & { kaki: number }, s = S, d = y) { return this.gambar(kunci, x, y, d, s).setOrigin(0.5, g.kaki / g.h); }

  create() {
    this.events.once("shutdown", () => this.bersih());
    this.events.once("destroy", () => this.bersih());
  }
  /** Dipanggil sekali, setelah semua gambarnya siap. */
  bangun(foto: HTMLCanvasElement | null) {
    const lt = this.textures.get("kb-laut-0").getSourceImage();
    const s = L.LATAR.w / lt.width;
    this.laut = [0, 1].map((i) => this.gambar(`laut-${i}`, L.LATAR.x, L.LATAR.y, -60, s).setOrigin(0).setVisible(i === 0));
    this.gambar("rangka", L.LATAR.x, L.LATAR.y, -20, L.LATAR.w / this.textures.get("kb-rangka").getSourceImage().width).setOrigin(0);
    this.isiLaut();
    // Dua sumber cahaya: lilin yang hangat di tengah, dan biolum yang dingin dari luar kaca.
    const cahaya = (x: number, y: number, w: number, sx: number, sy: number, a: number, d: number, tambah = true) => { const o = this.add.image(x, y, "cahaya").setTint(w).setScale(sx, sy).setAlpha(a).setDepth(d); if (tambah) o.setBlendMode(Phaser.BlendModes.ADD); return o; };
    for (const x of [-40, 330, 750, 1130, 1500]) cahaya(x, 332, 0x7fe3e0, 1.9, 0.3, 0.12, -18);
    this.sinar = [{ o: cahaya(750, 524, 0xffc060, 3.7, 1.3, 0.3, -17), a: 0.3 }, { o: cahaya(750, 372, 0xffb040, 1.5, 1.15, 0.2, 900), a: 0.2 }, { o: cahaya(750, 150, 0xffc060, 1.6, 1.15, 0.24, -19), a: 0.24 }];
    // Pinggir ruangan sedikit lebih gelap, supaya mata jatuh ke meja yang diterangi lilin.
    this.redup = this.gambar("redup", 750, 430, 2500, 1).setDisplaySize(2700, 1750);
    for (let i = 0; i < 9; i++) this.pijar.push(cahaya(-120 + i * 218, 236, i % 2 ? 0xff8c7a : 0x7fe3e0, 1.5, 0.95, 0, -30));
    // Dinding: foto kami di tengah, tiga lukisan di sekelilingnya.
    this.pasangFoto(foto);
    LUKISAN.forEach((l, i) => {
      const [w, h] = [l.w + 30, l.h + 56];
      const [x, y] = [l.x - w / 2, 92];
      this.gambar(`bingkai-${l.id}`, x, y, -12).setOrigin(0);
      if (this.textures.exists(`kb-lukisan-${i}`)) this.gambar(`lukisan-${i}`, x + R.ISI_LUKISAN.x, y + R.ISI_LUKISAN.y, -11, 1 / 3).setOrigin(0);
      this.lukisanB.push({ x, y: y + 26, w, h: h - 26 });
    });
    // Perabot
    this.benda3("cangkang", 240, 446, R.cangkang(), S, 380);
    this.benda3("panggung", 240, 470, R.lantaiPanggung(), S, 400);
    for (const s of ["meja0", "meja1"] as const) this.benda3("kursi", DUDUK[s].x, 482, R.kursi(), S * 1.05, 478);
    this.benda3("meja", 750, 500, R.mejaMakan(), S, 502);
    this.gambar("vas", 750, 396, 503).setOrigin(0.5, 0.94);
    this.lilin = [722, 778].map((x) => this.gambar("lilin-0", x, 389, 502.4, S * 0.72).setOrigin(0.5, 0.92));
    this.benda3("bangku", 1250, 440, R.bangkuKaca(), S, 425);
    this.benda3("tong", 150, 640, R.tongBotol());
    this.benda3("baskom", 330, 690, R.baskomUbur());
    this.benda3("periskop", 1370, 662, R.periskop());
    this.benda3("kamera", 1060, 482, R.kameraTua());
    MUSISI.forEach((m, i) => {
      const [x, y] = LETAK[i]!;
      const b = m.badan("main");
      const badan = this.add.image(0, 0, `kb-musisi-${i}-main`).setScale(S).setOrigin(0.5, b.kaki / b.h);
      const gerak = this.add.image(m.tempel.x - b.w / 2, m.tempel.y - b.kaki, `kb-musisi-${i}-gerak`).setScale(S).setOrigin(m.pusat.x / m.gerak.w, m.pusat.y / m.gerak.h);
      this.musisi.push({ badan, gerak, c: this.add.container(x, y, [badan, gerak]).setScale(BESAR).setDepth(y), gaya: "main", arah: 1, sejakTadi: 0, bangga: 0, asap: 0 });
    });
    this.pintu = new PintuKeluar(this, this.teks(0, 0, "Keluar", 22, C.tinta, 0), this.o.tenang);
    this.garis = this.add.graphics().setDepth(-9);
    this.r = new Rombongan(this, { net: this.o.net, kendali: this.o.kendali, denah: this.denahKini, laju: LAJU, tenang: this.o.tenang, skala: SKALA_KUBAH, onBerdiri: this.o.onBerdiri });
    // Nomor kita harus benar sebelum orang lain dipasang. Kalau tidak, pemain nomor 0 dikira diri sendiri dan tidak pernah digambar.
    this.r.pid = this.o.aku;
    this.aturKamera();
    this.scale.on("resize", this.aturKamera, this);
    this.jadi = true;
  }
  private pintu: PintuKeluar | null = null;
  pasangFoto(foto: HTMLCanvasElement | null) {
    const s = foto ? Math.min(KOTAK_KAMI.w / foto.width, KOTAK_KAMI.h / foto.height) : 1;
    const [w, h] = foto ? [Math.round(foto.width * s), Math.round(foto.height * s)] : [150, 150];
    const g = R.piguraKami(w, h);
    const [x, y] = [750 - g.w / 2, 18];
    void raster(g, 2).then((c) => {
      if (this.mati) return;
      this.tambah("pigura-kami", c);
      this.gambar("pigura-kami", x, y, -12).setOrigin(0);
      if (foto) {
        const k = document.createElement("canvas");
        k.width = w * 3; k.height = h * 3;
        const x2 = k.getContext("2d")!;
        x2.imageSmoothingQuality = "high";
        x2.drawImage(foto, 0, 0, k.width, k.height);
        this.tambah("kami", k);
        this.gambar("kami", x + R.ISI_KAMI.x, y + R.ISI_KAMI.y, -11, 1 / 3).setOrigin(0);
      } else this.teks(750, y + R.ISI_KAMI.y + h / 2, "Fotonya\nnyusul", 26, C.tinta, -11);
      this.foto = { o: this.add.image(0, 0, "cahaya").setVisible(false), b: { x, y: y + 30, w: g.w, h: g.h - 30 } };
    });
  }
  /** Ukiran kecil di bawah foto. */
  ukir(t: string) { if (this.jadi) this.teks(750, 274, t, 17, L.W.lilin, -10); }
  private teks(x: number, y: number, t: string, u: number, warna: string, d: number) { return this.add.text(x, y, t, { fontFamily: '"Lilita One"', fontSize: `${u}px`, color: warna, resolution: 2.5, align: "center", stroke: C.tinta, strokeThickness: warna === C.tinta ? 0 : 5 }).setOrigin(0.5).setDepth(d); }

  private isiLaut() {
    const acak = (a: number, b: number) => a + Math.random() * (b - a);
    const tambah = (jenis: Penghuni["jenis"], kunci: string, besar: number, y: number, laju: number) => { const x = acak(-220, 1720); const o = this.gambar(kunci, x, y, jenis === "ikan" ? -42 : -38, S * besar); this.penghuni.push({ o, x, y, laju, fase: Math.random() * 9, naik: 0, jenis, kunci, besar }); };
    for (let i = 0; i < 9; i++) tambah("ikan", `ikan-${i % 3}`, acak(0.45, 0.85), acak(20, 215), acak(14, 34) * (i % 2 ? 1 : -1));
    for (let i = 0; i < 7; i++) tambah("ubur", `ubur-${i % 3}-0`, acak(0.7, 1.3), acak(-30, 170), acak(3, 8) * (i % 2 ? 1 : -1));
  }

  // ---- Keadaan dari server ----
  /** `pid[k]` adalah pemain di kursi ke-k. */
  terima(k: Kubah, pid: (Pid | null)[], siapa: (p: Pid) => PemainPublik | null) {
    if (!this.jadi) return;
    const lama = this.k;
    this.k = k;
    this.pid = pid;
    for (const s of pid.keys()) {
      const p = pid[s] ?? null;
      const o = k.orang[s] ?? null;
      const info = p === null ? null : siapa(p);
      if (p === null || !o || !info) continue;
      const di = { ...info, x: o.x, y: o.y, arah: o.arah, online: o.online };
      const baru = p === this.o.aku ? !this.r.aku : !this.r.lain.has(p);
      if (p === this.o.aku) { if (baru) this.r.masuk(p, di); } else this.r.atur(p, di);
      const tadi = baru ? null : (lama?.orang[s]?.duduk ?? null);
      if (o.duduk !== tadi || (baru && o.duduk)) this.r.taruh(p, o.x, o.y, o.arah, o.duduk !== null);
      if (baru && !o.duduk && lama !== null) this.gelembungTurun(p);
    }
    for (const p of [...this.r.lain.keys()]) if (!pid.includes(p)) { this.gelembungNaik(p); this.r.atur(p, null); }
    this.isiMeja(k, lama);
    if (k.vas.length !== (lama?.vas.length ?? 0)) this.isiVas(k.vas);
    this.laut.forEach((o, i) => o.setVisible(i === k.pemandangan));
    const diLaut = k.pemandangan === 0;
    for (const x of this.penghuni) x.o.setVisible(diLaut);
    if (!diLaut && this.lewat) { this.lewat.o.destroy(); this.lewat = null; }
    const terisi = k.orang.filter(Boolean).length > 2 ? k.orang.flatMap((o, s) => (o?.duduk?.startsWith("meja") && this.pid[s] !== this.o.aku ? [o.duduk] : [])) : [];
    this.denah = terisi.length ? denahBerkursi(terisi) : denahKubah;
    this.aturLantai(k, lama);
  }
  private orangDi(s: number): Avatar | null { const p = this.pid[s] ?? null; return p === null || !this.r ? null : this.r.avatar(p); }

  // ---- Meja makan ----
  private piring: (Img | null)[] = [null, null];
  private gelas: (Img | null)[] = [null, null];
  private tudung: (Img | null)[] = [null, null];
  private bungaVas: Img[] = [];
  private pelayan: Img | null = null;
  /** Piring di sisi meja ini, 0 kiri dan 1 kanan. */
  private piringDi(k: Kubah | null | undefined, sisi: 0 | 1) { return k?.meja.pesan.find((p) => p?.di === sisi) ?? null; }
  /** Yang duduk di sisi meja ini. */
  private dudukDi(sisi: 0 | 1) { return this.k?.orang.findIndex((o) => o?.duduk === `meja${sisi}`) ?? -1; }
  private letakPiring = (s: number) => ({ x: s === 0 ? 690 : 810, y: 396 });
  private letakGelas = (s: number) => ({ x: s === 0 ? 727 : 773, y: 427 });
  private isiMeja(k: Kubah, lama: Kubah | null) {
    const jam = this.o.net.serverNow();
    for (const s of [0, 1] as const) {
      const p = this.piringDi(k, s);
      const datang = k.meja.datang;
      const q = this.piringDi(lama, s);
      if (!p || datang === null) { for (const x of [this.piring, this.gelas, this.tudung]) { x[s]?.destroy(); x[s] = null; } continue; }
      const kunci = `${p.makan}-${p.sisa}`;
      if (!this.piring[s] || !q || q.sisa !== p.sisa || q.makan !== p.makan || lama?.meja.datang !== datang) {
        const tampil = terbuka(k.meja, jam);
        const mulai = Math.max(0, datang - jam);
        void Promise.all([this.bahan(`makan-${kunci}`, makanan(p.makan, p.sisa / SUAPAN)), this.bahan(`minum-${p.minum}-${p.sisa}`, minuman(p.minum, 0.15 + (0.85 * p.sisa) / SUAPAN))]).then(([a, b]) => {
          const kini = this.piringDi(this.k, s);
          if (this.mati || kini?.makan !== p.makan || kini.sisa !== p.sisa) return;
          const [l, m] = [this.letakPiring(s), this.letakGelas(s)];
          this.piring[s]?.destroy(); this.gelas[s]?.destroy();
          this.piring[s] = this.add.image(l.x, l.y, a).setScale(S * 0.62).setDepth(505);
          this.gelas[s] = this.add.image(m.x, m.y, b).setScale(S * 0.5).setOrigin(0.5, 0.92).setDepth(506);
          if (tampil) return;
          // Datang di bawah tudung saji, lalu dua-duanya dibuka di saat yang sama.
          this.piring[s]!.setVisible(false); this.gelas[s]!.setVisible(false);
          this.time.delayedCall(Math.max(0, mulai - 900), () => { if (!this.piringDi(this.k, s)) return; this.piring[s]?.setVisible(true); this.gelas[s]?.setVisible(true); this.tudung[s]?.destroy(); this.tudung[s] = this.gambar("tudung", l.x, l.y - 9, 507, S * 0.95); });
          this.time.delayedCall(mulai, () => { const t = this.tudung[s]; if (!t) return; this.tudung[s] = null; if (s === 0 || !this.piringDi(this.k, 0)) audio.emit("kubah.tudung"); this.uap(l.x, l.y - 14); this.tweens.add({ targets: t, y: t.y - 80, alpha: 0, duration: 420, ease: "Quad.out", onComplete: () => t.destroy() }); });
        });
      }
    }
    if (k.meja.datang !== null && lama?.meja.datang !== k.meja.datang && !terbuka(k.meja, jam)) this.antar(k.meja.datang - jam);
    if (k.meja.suapin !== (lama?.meja.suapin ?? null)) this.sodorkan(k.meja.suapin);
  }
  private async bahan(kunci: string, g: Gambar) { const k = `kb-${kunci}`; if (!this.textures.exists(k)) { const c = await raster(g, 2); if (!this.mati && !this.textures.exists(k)) this.tambah(kunci, c); } return k; }
  /** Pelayan ikan buntal datang membawa pesanan, lalu pulang. */
  private antar(sisa: number) {
    this.pelayan?.destroy();
    const g = buntal("saji");
    const o = (this.pelayan = this.gambar("buntal-saji", 1010, 540, 541, S * 0.8).setOrigin(0.5, g.kaki / g.h).setAlpha(0).setFlipX(true));
    this.tweens.add({ targets: o, x: 905, alpha: 1, delay: Math.max(0, sisa - 2100), duration: 1000, ease: "Sine.out", onStart: () => audio.emit("kubah.buntal") });
    this.tweens.add({ targets: o, x: 1030, alpha: 0, delay: sisa + 900, duration: 900, onStart: () => o.setFlipX(false), onComplete: () => { o.destroy(); if (this.pelayan === o) this.pelayan = null; } });
  }
  private uap(x: number, y: number) { for (let i = 0; i < 5; i++) { const o = this.add.circle(x + (i - 2) * 9, y, 5 + (i % 3) * 2, 0xffffff, 0.5).setDepth(508); this.tweens.add({ targets: o, y: y - 46 - i * 5, alpha: 0, scale: 1.8, delay: i * 60, duration: 900, onComplete: () => o.destroy() }); } }
  private sendok: Img | null = null;
  /** `orang` menyodorkan sendok ke yang duduk di seberangnya. */
  private sodorkan(orang: number | null) {
    this.sendok?.destroy();
    this.sendok = null;
    if (orang === null) return;
    const s = this.k?.meja.pesan[orang]?.di ?? 0;
    const [a, b] = [this.letakPiring(s), this.mulut(this.dudukDi(s === 0 ? 1 : 0))];
    const o = (this.sendok = this.gambar("sendok", a.x, a.y - 8, 620, S * 0.9).setFlipX(s === 0));
    this.tweens.add({ targets: o, x: b.x + (s === 0 ? -34 : 34), y: b.y + 2, duration: this.o.tenang ? 1 : 620, ease: "Sine.inOut" });
  }
  private mulut(s: number) { const a = this.orangDi(s); return { x: a?.x ?? 750, y: (a?.y ?? 486) - 66 }; }
  /** Bunyi dan gerak kecil untuk kejadian di meja. */
  suap(s: number, dari: number | null) {
    const m = this.mulut(s);
    audio.emit("kubah.suap");
    if (dari !== null) { this.sodorkan(null); this.orangDi(dari)?.senyum(); this.hati(m.x, m.y - 40); }
    for (let i = 0; i < 3; i++) this.time.delayedCall(i * 130, () => this.orangDi(s)?.pegas.tendang(-1.8));
    this.time.delayedCall(420, () => this.orangDi(s)?.senyum());
  }
  hati(x: number, y: number) { const o = this.add.image(x, y, "hati-kecil").setScale(0.1).setDepth(2000); this.tweens.add({ targets: o, scale: 0.55, duration: 240, ease: "Back.out" }); this.tweens.add({ targets: o, y: y - 44, alpha: 0, delay: 700, duration: 700, onComplete: () => o.destroy() }); }
  angkatGelas(orang: number) { const s = this.k?.meja.pesan[orang]?.di ?? 0; const o = this.gelas[s]; if (!o) return; const l = this.letakGelas(s); audio.emit("kubah.gelas"); this.tweens.killTweensOf(o); o.setPosition(l.x, l.y); this.tweens.add({ targets: o, y: l.y - 48, x: l.x + (s === 0 ? 12 : -12), angle: s === 0 ? 10 : -10, duration: 260, ease: "Quad.out", hold: 1250, yoyo: true }); }
  /** Gelas beradu, dan ubur-ubur di luar menyala bersama. */
  cheers() {
    audio.emit("kubah.cheers");
    for (let i = 0; i < 8; i++) { const o = this.add.image(750, 372, "kilau").setScale(0.16).setDepth(2000); const a = (i / 8) * Math.PI * 2; this.tweens.add({ targets: o, x: 750 + Math.cos(a) * 56, y: 372 + Math.sin(a) * 42, scale: 0.42, alpha: 0, duration: 700, ease: "Quad.out", onComplete: () => o.destroy() }); }
    this.terang = 1;
    for (const s of [0, 1] as const) this.orangDi(this.dudukDi(s))?.senyum();
  }
  /** Mejanya penuh: pelayan ikan buntal berbisik ke yang mendekat. */
  bisik(teks: string) {
    if (this.bisikan || !this.jadi) return;
    const g = buntal("saji");
    const o = this.gambar("buntal-saji", 1010, 560, 900, S * 0.7).setOrigin(0.5, g.kaki / g.h).setAlpha(0).setFlipX(true);
    const t = this.add.text(1010, 446, teks, { fontFamily: '"Nunito"', fontStyle: "800", fontSize: "19px", color: C.tinta, backgroundColor: C.krem, padding: { x: 14, y: 8 }, resolution: 2.5 }).setOrigin(0.5).setDepth(2200).setAlpha(0);
    this.bisikan = [o, t];
    audio.emit("kubah.buntal");
    this.tweens.add({ targets: [o, t], alpha: 1, duration: 260 });
    this.tweens.add({ targets: [o, t], alpha: 0, delay: 3_000, duration: 420, onComplete: () => { o.destroy(); t.destroy(); this.bisikan = null; } });
  }
  private bisikan: Phaser.GameObjects.GameObject[] | null = null;
  private isiVas(v: readonly Bunga[]) {
    for (const o of this.bungaVas) o.destroy();
    this.bungaVas = v.map((b, i) => { const t = v.length === 1 ? 0 : i / (v.length - 1) - 0.5; return this.add.image(750 + t * 34, 384, kunciBarang(b)).setScale(0.42).setOrigin(0.5, 0.88).setRotation(t * 1.15).setDepth(502.5); });
  }

  // ---- Gelembung masuk dan keluar ----
  private lewatiMasuk: (() => void) | null = null;
  /** Naik gelembung besar, turun perlahan melewati ikan. Bisa dilewati. */
  gelembungTurun(p: Pid, selesai?: () => void) {
    const a = this.r.avatar(p);
    if (!a) return selesai?.();
    const aku = p === this.o.aku;
    const lama = this.o.tenang ? 1 : 2500;
    const g = this.gambar("gelembung-besar", a.x, a.y - 70, a.y + 1, S * 1.05);
    const j = { t: 1 };
    audio.emit("kubah.turun", { vol: aku ? 0 : -8 });
    if (aku) this.r.beku = true;
    const tw = this.tweens.add({ targets: j, t: 0, duration: lama, ease: "Sine.inOut", onUpdate: () => { a.angkat = j.t * 640; g.setPosition(a.x + Math.sin(j.t * 9) * 14, a.y - 70 - a.angkat).setDepth(a.y + 1); }, onComplete: () => {
      a.angkat = 0; a.pegas.tendang(-7); audio.emit("kubah.gelembung"); this.lewatiMasuk = null;
      this.tweens.add({ targets: g, scale: S * 1.5, alpha: 0, duration: 200, onComplete: () => g.destroy() });
      if (aku) this.r.beku = false;
      selesai?.();
    } });
    if (aku) this.lewatiMasuk = () => tw.seek(lama).complete();
  }
  /** Klik di mana saja melewati animasi masuk. */
  lewati() { if (!this.lewatiMasuk) return false; const f = this.lewatiMasuk; this.lewatiMasuk = null; f(); return true; }
  /** Pintunya terbuka. Yang berdiri di dekatnya melangkah masuk, yang jauh dijemput gelembung. */
  lewatPintu(selesai: () => void) {
    const a = this.r.aku;
    if (!a || !this.pintu) return selesai();
    this.r.beku = true;
    const buka = this.pintu.buka();
    const [x, y] = [this.pintu.x, PINTU_KELUAR.y + 14];
    if (a.duduk || Math.hypot(a.x - x, a.y - y) > 130) { this.time.delayedCall(buka * 0.5, () => this.gelembungNaik(this.o.aku, selesai)); return; }
    const [ax, ay] = [a.x, a.y];
    const j = { t: 0 };
    this.tweens.add({ targets: j, t: 1, delay: buka * 0.8, duration: this.o.tenang ? 1 : 420, ease: "Sine.in", onUpdate: () => { a.pindah(ax + (x - ax) * j.t, ay + (y - ay) * j.t, "atas", true); a.c.setAlpha(1 - Math.max(0, j.t - 0.55) / 0.45); }, onComplete: selesai });
  }
  gelembungNaik(p: Pid, selesai?: () => void) {
    const a = this.r.avatar(p);
    if (!a) return selesai?.();
    const g = this.gambar("gelembung-besar", a.x, a.y - 70, a.y + 1, S * 0.4);
    audio.emit("kubah.gelembung");
    const aku = p === this.o.aku;
    if (aku) this.r.beku = true;
    this.tweens.add({ targets: g, scale: S * 1.05, duration: 220 });
    this.tweens.add({ targets: g, y: -260, delay: 200, duration: this.o.tenang ? 1 : 900, ease: "Quad.in", onUpdate: () => { if (aku) a.angkat = a.y - 70 - g.y; }, onComplete: () => { g.destroy(); selesai?.(); } });
  }

  /** Ramai-ramai, kursi yang sedang diduduki orang lain ikut menghalangi jalan. */
  private denah = denahKubah;
  private denahKini = { geser: (x: number, y: number, dx: number, dy: number) => this.denah.geser(x, y, dx, dy), batasi: (x: number, y: number) => this.denah.batasi(x, y), nabrak: (x: number, y: number) => this.denah.nabrak(x, y) };

  // ---- Dansa ----
  private garis!: Phaser.GameObjects.Graphics;
  private jejakan: { o: Img; panah: Phaser.GameObjects.Text; ring: Phaser.GameObjects.Ellipse; n: number }[] = [];
  /** Tiap pasangan punya tempat, putaran, dan garis cahayanya sendiri. Kuncinya nomor tempat di lantai. */
  private pasangan = new Map<number, { dasar: { x: number; y: number }; x: number; y: number; tx: number; ty: number; putar: number; angkat: number }>();
  /** Titik tengah tiap pasangan. Satu pasang memakai seluruh lantai, lebih dari itu diberi jarak. */
  private letakPasangan(urut: number, n: number) {
    if (n < 2) return { x: DANSA.x, y: DANSA.y };
    if (n <= 3) return { x: DANSA.x + (urut - (n - 1) / 2) * (n === 2 ? 220 : 156), y: DANSA.y + (n === 3 && urut === 1 ? 20 : -6) };
    return { x: DANSA.x + (urut - (n - 1) / 2) * (330 / (n - 1)), y: DANSA.y + (urut % 2 ? 26 : -14) };
  }
  private get milikku() { const d = this.k?.dansa; return d ? (this.pasangan.get(d.tempat) ?? null) : null; }
  /** Ada pasangan yang mulai atau selesai. */
  private aturLantai(k: Kubah, lama: Kubah | null) {
    const urut = [...k.lantai].sort((a, b) => a.tempat - b.tempat);
    for (const t of [...this.pasangan.keys()]) if (!urut.some((d) => d.tempat === t && lama?.lantai.some((x) => x.tempat === t && x.mulaiAt === d.mulaiAt))) this.pasangan.delete(t);
    urut.forEach((d, i) => {
      const dasar = this.letakPasangan(i, urut.length);
      const p = this.pasangan.get(d.tempat);
      if (!p) this.pasangan.set(d.tempat, { dasar, ...dasar, tx: dasar.x, ty: dasar.y, putar: 0, angkat: 0 });
      // Yang sudah berdansa bergeser pelan memberi tempat.
      else if (p.dasar.x !== dasar.x || p.dasar.y !== dasar.y) { p.tx += dasar.x - p.dasar.x; p.ty += dasar.y - p.dasar.y; p.dasar = dasar; }
    });
    this.r.diatur = new Set(k.lantai.flatMap((d) => d.orang.flatMap((s) => this.pid[s] ?? [])));
    // Yang baru selesai berdiri lagi di lantai.
    for (const d of lama?.lantai ?? []) for (const s of d.orang) if (!k.lantai.some((x) => x.orang.includes(s))) { const a = this.orangDi(s); const p = this.pid[s] ?? null; if (!a) continue; a.angkat = 0; if (p !== null && p !== this.r.pid) this.r.lain.get(p)?.halus.reset(a); }
    if (!k.lantai.length) this.garis.clear();
    if (k.dansa?.mulaiAt === lama?.dansa?.mulaiAt) return;
    for (const j of this.jejakan) { j.o.destroy(); j.panah.destroy(); j.ring.destroy(); }
    this.jejakan = [];
    this.r.beku = k.dansa !== null;
    if (!k.dansa && lama?.dansa) this.r.kirimPosisi();
  }
  /** Jejak langkah ke-n. `sisa` detik menuju ketukannya, `arah` 0 kiri, 1 bawah, 2 atas, 3 kanan. */
  tampilJejak(n: number, arah: number, sisa: number) {
    let j = this.jejakan.find((x) => x.n === n);
    if (!j) {
      const [dx, dy] = [[-96, 0], [0, 44], [0, -44], [96, 0]][arah]!;
      const q = this.milikku;
      if (!q) return;
      const [x, y] = [q.tx + dx!, q.ty + dy!];
      j = { n, o: this.gambar("jejak", x, y, -7, S * 1.15).setTint(0x7fe3e0).setRotation([-1.57, 3.14, 0, 1.57][arah]!), panah: this.teks(x, y - 1, "←↓↑→"[arah]!, 30, C.susu, 1900), ring: this.add.ellipse(x, y, 74, 46).setStrokeStyle(4, 0xffd58a).setDepth(-6) };
      this.jejakan.push(j);
    }
    const dekat = jepit(1 - sisa / 1.2, 0, 1);
    j.ring.setScale(1 + Math.max(0, sisa) * 1.5).setAlpha(dekat);
    j.o.setAlpha(0.25 + dekat * 0.75);
    j.panah.setAlpha(0.3 + dekat * 0.7).setScale(0.8 + dekat * 0.3);
  }
  /** Langkahnya selesai dinilai. Arah null berarti meleset. */
  langkah(n: number, arah: number | null) {
    const j = this.jejakan.find((x) => x.n === n);
    if (j) { this.jejakan = this.jejakan.filter((x) => x !== j); j.ring.destroy(); j.panah.destroy(); if (arah !== null) j.o.setTint(0xffd58a); this.tweens.add({ targets: j.o, alpha: 0, scale: arah === null ? S : S * 1.6, duration: 360, onComplete: () => j.o.destroy() }); }
    if (arah === null) return;
    const [dx, dy] = [[-30, 0], [0, 15], [0, -15], [30, 0]][arah]!;
    const q = this.milikku;
    if (q) {
      const [lx, atas, bawah] = this.pasangan.size > 1 ? [26, 10, 14] : [110, 22, 34];
      q.tx = jepit(q.tx + dx!, q.dasar.x - lx!, q.dasar.x + lx!);
      q.ty = jepit(q.ty + dy!, q.dasar.y - atas!, q.dasar.y + bawah!);
    }
    audio.emit("kubah.langkah");
  }
  private penari(di: number) { return this.k?.lantai.find((d) => d.tempat === di)?.orang ?? []; }
  terinjak(di: number) {
    if (this.k?.dansa?.tempat === di) audio.emit("kubah.terinjak");
    this.penari(di).forEach((s, i) => this.orangDi(s)?.pegas.tendang(i ? 4 : -4));
    this.time.delayedCall(260, () => { for (const s of this.penari(di)) this.orangDi(s)?.senyum(); });
  }
  hadiahDansa(h: "putar" | "angkat", di: number, paus: boolean) {
    const q = this.pasangan.get(di);
    if (!q) return;
    audio.emit("kubah.putar");
    if (h === "putar") { q.putar = 1.3; return; }
    q.angkat = 3.4;
    if (paus) this.lintasi("paus");
    this.hati(q.x, q.y - 200);
  }
  private perbaruiDansa(dt: number, k: Kubah) {
    const g = this.garis.clear();
    const f = 1 - Math.exp(-dt * 7);
    const banyak = k.lantai.length > 1;
    for (const d of k.lantai) {
      const q = this.pasangan.get(d.tempat);
      if (!q) continue;
      if (d.santai) { const t = this.umur * 0.55 + d.tempat * 1.7; q.tx = q.dasar.x + Math.sin(t) * (banyak ? 24 : 105); q.ty = q.dasar.y + (banyak ? 0 : 8) + Math.sin(t * 2) * (banyak ? 9 : 24); }
      const [vx, vy] = [q.tx - q.x, q.ty - q.y];
      q.x += vx * f; q.y += vy * f;
      q.putar = Math.max(0, q.putar - dt);
      q.angkat = Math.max(0, q.angkat - dt);
      const orang = d.orang.map((s) => this.orangDi(s)).filter((a): a is Avatar => a !== null);
      const sendiri = orang.length < 2;
      const ayun = Math.sin(this.umur * 2.6 + d.tempat) * 3;
      const putar = q.putar > 0 ? (1 - q.putar / 1.3) * Math.PI * 2 : 0;
      orang.forEach((a, i) => {
        const sisi = i ? 1 : -1;
        const x = sendiri ? q.x : q.x + Math.cos(putar) * sisi * 38;
        const y = q.y + (sendiri ? 0 : Math.sin(putar) * sisi * 13);
        a.pindah(x, y + (q.angkat > 0 && i ? 0.5 : 0), sendiri ? "bawah" : putar && Math.cos(putar) < 0 ? (i ? "kanan" : "kiri") : i ? "kiri" : "kanan", Math.hypot(vx, vy) > 5);
        const naik = Math.min(1, q.angkat * 2.5, (3.4 - q.angkat) * 2.5);
        a.angkat = Math.max(0, ayun) + (q.angkat > 0 && (i || sendiri) ? naik * 74 : 0);
        if (q.putar > 1.25) a.putar();
      });
      // Garis cahaya menyambung satu ruas demi satu ruas: di tepi lantai kalau cuma sepasang, di sekeliling tiap pasangan kalau lebih.
      const [cx, cy, rx, ry, tebal] = banyak ? [q.dasar.x, q.dasar.y + 2, 74, 34, 0.7] : [DANSA.x, DANSA.y, DANSA.rx - 14, DANSA.ry - 6, 1];
      const n = d.santai ? 12 : Math.min(12, d.sambung);
      for (let i = 0; i < 12; i++) {
        const nyala = i < n;
        const [a0, a1] = [(i / 12) * Math.PI * 2 - Math.PI / 2, ((i + 0.86) / 12) * Math.PI * 2 - Math.PI / 2];
        g.lineStyle((nyala ? 9 : 4) * tebal, nyala ? 0xffd58a : 0x7fe3e0, nyala ? 0.95 : 0.3).beginPath();
        for (let j = 0; j <= 6; j++) { const a = a0 + ((a1 - a0) * j) / 6; const [x, y] = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
        g.strokePath();
      }
    }
  }

  // ---- Botol, harapan, dan yang lewat di luar ----
  private botolan: { o: Img; t: number } | null = null;
  /** Botol mengapung dari pengirim ke penerima. */
  botol(dari: number, ke: number, buka: boolean) {
    const [a, b] = [this.orangDi(dari), this.orangDi(ke)];
    if (!a || !b) return;
    audio.emit("kubah.cemplung");
    const o = this.gambar("botol", a.x, a.y - 60, 1500, S * 0.9);
    const [x, y] = [jepit(b.x + (b.x < 750 ? 62 : -62), 60, KUBAH.w - 60), Math.min(KUBAH.h - 40, b.y + 6)];
    const j = { t: 0 };
    this.tweens.add({ targets: j, t: 1, duration: 2600, ease: "Sine.inOut", onUpdate: () => o.setPosition(a.x + (x - a.x) * j.t, a.y - 60 + (y - 30 - a.y + 60) * j.t - Math.sin(j.t * Math.PI) * 130).setRotation(Math.sin(j.t * 9) * 0.4), onComplete: () => {
      if (buka) { this.botolan?.o.destroy(); this.botolan = { o, t: 0 }; } else this.tweens.add({ targets: o, alpha: 0, delay: 1500, duration: 500, onComplete: () => o.destroy() });
    } });
  }
  ambilBotol() { this.botolan?.o.destroy(); this.botolan = null; }
  /** Harapan masuk ke ubur-ubur yang menyala, lalu naik melewati kaca sampai ke permukaan. */
  harapan(dari: number, isi: string) {
    const a = this.orangDi(dari);
    const [x, y] = [a?.x ?? 330, (a?.y ?? 640) - 190];
    audio.emit("kubah.harapan");
    const u = this.gambar(`ubur-${dari ? 1 : 0}-0`, 0, 0, 0, S * 1.5);
    // Teks biasa. Phaser menulisnya ke gambar, jadi kode HTML pun hanya jadi huruf.
    const t = this.add.text(0, 74, isi, { fontFamily: "Nunito", fontStyle: "800", fontSize: "19px", color: C.susu, stroke: "#0D2440", strokeThickness: 6, resolution: 2.5, align: "center", wordWrap: { width: 230, useAdvancedWrap: true } }).setOrigin(0.5, 0);
    const c = this.add.container(x, y, [u, t]).setDepth(2100).setScale(0.3);
    this.tweens.add({ targets: c, scale: 1, duration: 500, ease: "Back.out" });
    this.tweens.add({ targets: c, y: -330, x: x + (x < 750 ? 60 : -60), delay: 1300, duration: this.o.tenang ? 3000 : 6500, ease: "Sine.in", onUpdate: () => u.setTexture(`kb-ubur-${dari ? 1 : 0}-${Math.floor(this.umur * 1.6) % 2}`), onComplete: () => c.destroy() });
  }
  mekar(detik: number) { this.mekarSampai = this.umur + detik; audio.emit("kubah.mekar"); }
  private lintasi(j: "penyu" | "pari" | "paus") {
    if (this.k?.pemandangan !== 0) return;
    this.lewat?.o.destroy();
    const kanan = Math.random() < 0.5;
    const o = this.gambar(j, 0, 0, -36, S * (j === "paus" ? 1.15 : 1)).setFlipX(j === "paus" ? kanan : !kanan);
    const l = j === "paus" ? 420 : 170;
    this.lewat = { o, dari: kanan ? L.LATAR.x - l : L.LATAR.x + L.LATAR.w + l, ke: kanan ? L.LATAR.x + L.LATAR.w + l : L.LATAR.x - l, y: j === "paus" ? 20 : 40 + Math.random() * 90, lama: j === "paus" ? 15 : 17, t: 0 };
    if (j === "paus") audio.emit("kubah.paus");
  }

  // ---- Tiap frame ----
  override update(_t: number, delta: number) {
    const aku = this.r?.aku;
    if (!this.jadi || !aku) return;
    const dt = Math.min(delta, 60) / 1000;
    this.umur += dt;
    const { k } = this;
    if (k?.lantai.length) this.perbaruiDansa(dt, k);
    this.r.perbarui(dt);
    this.perbaruiLaut(dt);
    this.perbaruiMusisi(dt);
    // Lilin menyala kalau ada yang duduk di meja. Mejanya tetap paling terang.
    const makan = k?.orang.some((o) => o?.duduk?.startsWith("meja")) ?? false;
    this.lilinNyala += ((makan ? 1 : 0) - this.lilinNyala) * Math.min(1, dt * 3);
    this.lilin.forEach((o, i) => { o.setTexture(`kb-lilin-${this.lilinNyala > 0.3 ? 1 : 0}`); if (!this.o.tenang) o.setScale(S * 0.72, S * 0.72 * (1 + Math.sin(this.umur * 11 + i * 2) * 0.012)); });
    const kedip = this.o.tenang ? 1 : 1 + Math.sin(this.umur * 7.3) * 0.02 + Math.sin(this.umur * 3.1) * 0.025;
    for (const s of this.sinar) s.o.setAlpha(s.a * (0.82 + this.lilinNyala * 0.55) * kedip);
    // Yang jauh dari meja terkena cahaya laut, yang dekat terkena cahaya lilin.
    for (const p of [this.r.pid, ...this.r.lain.keys()]) { const a = this.r.avatar(p)!; a.sinari(campur(0xa8c9da, 0xfff3e0, jepit(1.25 - Math.hypot(a.x - 750, (a.y - 470) * 1.4) / 420, 0, 1))); }
    if (this.botolan) { this.botolan.t += dt; const { o, t } = this.botolan; o.setAngle(Math.sin(t * 2.4) * 9).setScale(S * 0.9 * (1 + Math.sin(t * 5) * 0.04)); }
    this.ikutiKamera(dt);
    this.redup?.setAlpha(this.redup.alpha + ((this.menyender ? 0.3 : 1) - this.redup.alpha) * Math.min(1, dt * 2));
    // Menyender: nama di atas kepala pun ikut hilang.
    for (const p of [this.r.pid, ...this.r.lain.keys()]) {
      const a = this.r.avatar(p)!;
      a.lihatNama(!this.menyender);
      // Di depan foto, label namanya tinggal bayangan tipis.
      a.pudarNama(a.y < 420 && Math.abs(a.x - 750) < this.setengahFoto + 90 ? 0.2 : 1);
    }
    // Lampu di atas pigura jadi lebih hangat selama ada yang mendoakan.
    this.hangat += ((this.pengucap.size ? 1 : 0) - this.hangat) * Math.min(1, dt * 2.4);
    this.sinar[2]?.o.setTint(campur(0xffc060, 0xff9a3c, this.hangat)).setAlpha((0.24 + this.hangat * 0.3) * kedip);
    this.sekitar(aku);
    this.pintu?.perbarui(dt, this.benda?.id === "palka");
  }
  private sekitar(aku: Avatar) {
    const b = aku.duduk || this.k?.dansa ? null : (BENDA.find((x) => Math.abs(aku.x - x.x - x.berdiri.x) < x.jangkau && Math.abs(aku.y - x.y - x.berdiri.y) < (x.id === "dansa" ? 62 : 46)) ?? null);
    if (b?.id !== this.benda?.id) { this.benda = b; this.o.onBenda(b); }
    const s = aku.duduk || this.k?.dansa ? null : this.r.terdekat();
    const d = s !== null && this.r.avatar(s)?.duduk ? null : s;
    if (d !== this.dekat) { this.dekat = d; this.o.onDekat(d); }
  }
  private perbaruiLaut(dt: number) {
    const t = this.o.tenang ? 0 : this.umur;
    this.terang = Math.max(0, this.terang - dt * 0.35);
    const mekar = jepit(this.mekarSampai - this.umur, 0, 1);
    this.pijar.forEach((o, i) => o.setAlpha(mekar * (0.34 + Math.sin(this.umur * 2.2 + i) * 0.12)));
    for (const x of this.penghuni) {
      if (!this.o.tenang) x.x += x.laju * dt * (1 + mekar);
      if (x.x > 1840) x.x = -300; else if (x.x < -320) x.x = 1820;
      if (x.jenis === "ikan") x.o.setPosition(x.x, x.y + Math.sin(t * 1.1 + x.fase) * 9).setFlipX(x.laju > 0).setRotation(Math.sin(t * 5 + x.fase) * 0.05).setAlpha(0.9);
      else {
        const denyut = Math.sin(t * 1.7 + x.fase);
        x.o.setTexture(`kb-${x.kunci.slice(0, -1)}${denyut > 0 ? 1 : 0}`).setPosition(x.x, x.y + Math.sin(t * 0.55 + x.fase) * 18 - Math.max(0, denyut) * 7).setScale(S * x.besar * (1 + (this.terang + mekar) * 0.22)).setAlpha(0.72 + Math.min(0.28, (this.terang + mekar) * 0.4));
      }
    }
    this.lewatLagi -= dt;
    if (this.lewatLagi < 0 && !this.lewat && !this.o.tenang) { this.lewatLagi = 26 + Math.random() * 30; this.lintasi((["penyu", "pari", "penyu", "pari", "paus"] as const)[Math.floor(Math.random() * 5)]!); if (this.k?.pemandangan === 1) this.bintangJatuh(); }
    const l = this.lewat;
    if (l) { l.t += dt / l.lama; l.o.setPosition(l.dari + (l.ke - l.dari) * l.t, l.y + Math.sin(l.t * 9) * 16).setRotation(Math.cos(l.t * 9) * 0.05); if (l.t >= 1) { l.o.destroy(); this.lewat = null; } }
  }
  private bintangJatuh() {
    const x = 200 + Math.random() * 1100;
    const o = this.add.rectangle(x, -120 + Math.random() * 90, 120, 4, 0xfff4dc).setOrigin(1, 0.5).setRotation(0.42).setDepth(-38).setAlpha(0);
    this.tweens.add({ targets: o, x: x + 330, y: o.y + 148, duration: 800, ease: "Quad.in" });
    this.tweens.add({ targets: o, alpha: 0.95, duration: 260, yoyo: true, hold: 180, onComplete: () => o.destroy() });
  }
  /** Gerak kuartet mengikuti not yang benar-benar terdengar. */
  private perbaruiMusisi(dt: number) {
    const ork = this.o.orkestra;
    this.musisi.forEach((m, i) => {
      const n = ork.kini(ALAT[i]!);
      if (n && n.sejak < m.sejakTadi) { m.arah *= -1; if (i === 3) m.bangga = 1.8; }
      m.sejakTadi = n ? n.sejak : 9;
      m.bangga = Math.max(0, m.bangga - dt);
      const hentak = n ? Math.exp(-n.sejak * 7) : 0;
      const d = MUSISI[i]!;
      const dasar = d.badan("main");
      const [gx, gy] = [d.tempel.x - dasar.w / 2, d.tempel.y - dasar.kaki];
      let gaya = "main";
      if (i < 2) {
        // Menggesek bolak-balik, satu arah per not. Nada tinggi mengangkat penggeseknya.
        const p = n ? jepit(n.sejak / Math.max(0.09, n.lama), 0, 1) : 0.5;
        const geser = n ? (p - 0.5) * m.arah * 62 : 0;
        const miring = n ? (n.nada - (i ? 48 : 78)) * -0.011 : 0.12;
        m.gerak.setPosition(gx + Math.cos(miring) * geser, gy + Math.sin(miring) * geser).setRotation(miring);
        if (i === 0 && n && n.nada >= 84) gaya = "merem";
      } else if (i === 2) m.gerak.setPosition(gx - (n ? jepit((n.nada - 52) * 1.35, 0, 52) : 20), gy + 8).setRotation(-0.75 * hentak + 0.15);
      else { m.gerak.setPosition(gx, gy).setRotation(n ? -0.5 + 0.62 * hentak : -0.5 + Math.sin(this.umur * 1.6) * 0.05); if (m.bangga > 0) gaya = "bangga"; }
      if (gaya !== m.gaya) { m.gaya = gaya; m.badan.setTexture(`kb-musisi-${i}-${gaya}`); }
      const napas = this.o.tenang ? 0 : Math.sin(this.umur * (i === 1 ? 1.2 : 2.1) + i) * 0.014 - hentak * 0.05;
      m.c.setScale(BESAR * (1 - napas), BESAR * (1 + napas)).setRotation(this.o.tenang || !n ? 0 : Math.sin(this.umur * 2.4 + i) * 0.03);
      // Kepiting yang main terlalu cepat sampai berasap.
      if (i === 0 && audio.ctx && audio.ctx.currentTime < ork.cepatSampai) { m.asap -= dt; if (m.asap < 0) { m.asap = 0.09; const o = this.add.circle(LETAK[0][0] + (Math.random() - 0.5) * 50, LETAK[0][1] - 60, 7, 0xd9e3e6, 0.7).setDepth(900); this.tweens.add({ targets: o, y: o.y - 60, scale: 2.4, alpha: 0, duration: 800, onComplete: () => o.destroy() }); } }
    });
  }

  // ---- Kamera ----
  private aturKamera = () => { this.kamera = null; this.ikutiKamera(1); };
  private ikutiKamera(dt: number) {
    const cam = this.cameras.main;
    const dpr = 1 / this.scale.zoom;
    const [lebar, tinggi] = [this.scale.width / dpr, this.scale.height / dpr];
    const penuh = lebar >= 900 && lebar / tinggi >= 1.2;
    const dasar = penuh ? Math.min(lebar / KUBAH.w, tinggi / KUBAH.h) : Math.max(lebar / 1100, tinggi / 980, 0.62);
    const aku = this.r?.aku;
    const duduk = this.k && aku ? this.k.orang[this.pid.indexOf(this.o.aku)]?.duduk : null;
    let t = { x: KUBAH.w / 2, y: KUBAH.h / 2, z: dasar };
    const [w, h] = [lebar / dasar, tinggi / dasar];
    if (duduk?.startsWith("meja")) { const z = Math.min(lebar / 860, tinggi / 440); t = { x: 750, y: 470 - (tinggi / z) * (this.k?.kartu ? 0.3 : 0.12), z: Math.max(dasar, z) }; }
    else if (this.menyender) t = { x: jepit(1140, L.LATAR.x + w / 2, L.LATAR.x + L.LATAR.w - w / 2), y: Math.max(L.LATAR.y + h / 2, 476 - h * 0.4), z: dasar };
    else if (!penuh && aku) t = { x: w >= KUBAH.w ? KUBAH.w / 2 : jepit(aku.x, w / 2, KUBAH.w - w / 2), y: h >= KUBAH.h ? KUBAH.h / 2 : jepit(aku.y - 90, h / 2, KUBAH.h - h / 2), z: dasar };
    else t.y = h / 2 - (h - KUBAH.h) * 0.4;
    const f = this.kamera ? 1 - Math.exp(-dt * (this.o.tenang ? 60 : penuh ? 2.6 : 9)) : 1;
    const q = this.kamera ?? t;
    this.kamera = { x: q.x + (t.x - q.x) * f, y: q.y + (t.y - q.y) * f, z: q.z + (t.z - q.z) * f };
    cam.setZoom(this.kamera.z * dpr).centerOn(this.kamera.x, this.kamera.y);
  }
  private keLayar(x: number, y: number) { const c = this.cameras.main; const k = c.zoom * this.scale.zoom; return { x: (x - c.worldView.x) * k, y: (y - c.worldView.y) * k, k }; }
  private keDunia(x: number, y: number) { const nol = this.keLayar(0, 0); return { x: (x - nol.x) / nol.k, y: (y - nol.y) / nol.k }; }
  /** Apa yang ada di titik layar ini. */
  di(x: number, y: number): KlikKubah | null {
    if (!this.jadi) return null;
    const p = this.keDunia(x, y);
    const dalam = (b: { x: number; y: number; w: number; h: number }) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
    if (this.botolan && Math.hypot(p.x - this.botolan.o.x, p.y - this.botolan.o.y) < 48) return { j: "botol" };
    const m = LETAK.findIndex(([a, b]) => Math.abs(p.x - a) < 46 && p.y < b + 6 && p.y > b - 118);
    if (m >= 0) return { j: "musisi", n: m };
    if (this.pintu && dalam(this.pintu.kotak())) return { j: "pintu" };
    if (this.foto && dalam(this.foto.b)) return { j: "kami" };
    const l = this.lukisanB.findIndex(dalam);
    return l >= 0 ? { j: "lukisan", n: l } : null;
  }
  /** Semua benda di layar dalam piksel CSS, untuk tes tata letak. */
  kotakBenda(): { id: IdBenda | string; x: number; y: number; w: number; h: number }[] {
    if (!this.jadi) return [];
    const k = (id: string, x: number, y: number, w: number, h: number) => { const p = this.keLayar(x, y); return { id, x: p.x, y: p.y, w: w * p.k, h: h * p.k }; };
    return [k("panggung", 30, 210, 420, 265), k("meja", 605, 380, 290, 125), k("bangku", 1125, 322, 250, 122), k("botol", 85, 502, 130, 140), k("harapan", 265, 564, 130, 130), k("periskop", 1310, 466, 120, 200), k("kamera", 1005, 304, 110, 180), k("dansa", DANSA.x - 244, DANSA.y - 81, 488, 162), ...(this.pintu ? [this.pintu.kotak()].map((b) => k("palka", b.x, b.y, b.w, b.h)) : []), ...(this.foto ? [k("kami", this.foto.b.x, this.foto.b.y, this.foto.b.w, this.foto.b.h)] : []), ...this.lukisanB.map((b, i) => k(`lukisan${i}`, b.x, b.y, b.w, b.h))];
  }
  /** Potret ruangan untuk "Foto malam ini". Diambil dari frame yang sedang tampil. */
  jepret(): Promise<HTMLImageElement> { return new Promise((ok) => this.game.renderer.snapshot((g) => ok(g as HTMLImageElement))); }
  /** Yang duduk di bangku dan yang berdansa tidak perlu tombol gandeng. */
  get sibuk() { return this.k?.dansa !== null || (this.r?.aku?.duduk ?? false); }
  static readonly JUMLAH_LANGKAH = LANGKAH_DANSA;
  static readonly PINTU = MASUK;

  private bersih() {
    if (this.mati) return;
    this.mati = true;
    this.jadi = false;
    this.scale.off("resize", this.aturKamera, this);
    this.r?.hancur();
    this.tweens.killAll();
    this.time.removeAllEvents();
    for (const k of this.milik) if (this.textures.exists(k)) this.textures.remove(k);
    this.milik.clear();
  }
}

/** Gambar dari alamat sendiri, dikecilkan supaya memenuhi kotaknya. null kalau gagal dimuat. */
function gambarKe(url: string, w: number, h: number): Promise<HTMLCanvasElement | null> {
  return new Promise((ok) => {
    const i = new Image();
    i.onload = () => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const k = c.getContext("2d")!;
      const s = Math.max(w / i.naturalWidth, h / i.naturalHeight);
      k.imageSmoothingQuality = "high";
      k.drawImage(i, (w - i.naturalWidth * s) / 2, (h - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s);
      ok(c);
    };
    i.onerror = () => ok(null);
    i.src = url;
  });
}
