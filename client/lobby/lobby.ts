import Phaser from "phaser";
import type { Profile } from "../../shared/look";
import { type Arah, type Gandengan, JARAK_GANDENG, type PemainPublik, type SlotId } from "../../shared/protocol";
import { batasi, DUNIA, geser, nabrak, type Objek, OBJEK, PINTU } from "../../shared/world";
import { WARNA } from "../art/karakter";
import * as P from "../art/perabot";
import { raster } from "../art/raster";
import { C, type Gambar } from "../art/svg";
import { audio } from "../audio";
import { type NamaSuara, SUARA } from "../audio/mix";
import { keDb } from "../audio/olah";
import { PengirimGerak, Penghalus } from "../net/haluskan";
import type { Net } from "../net/net";
import { Avatar } from "./avatar";
import { Dekat } from "./dekat";
import type { Kendali } from "./kendali";
import { gambarMesin, Mesin, S } from "./mesin";

const LAJU = 235;
/** Jarak dua karakter saat gandengan. */
const JARAK_TANGAN = 78;
let nomorPajangan = 0;
const SOFA = OBJEK.find((o) => o.jenis === "sofa")!;
const kursiX = (k: SlotId) => SOFA.x + (k === 0 ? -50 : 50);

export interface OpsiLobby {
  net: Net;
  kendali: Kendali;
  tenang: boolean;
  onSiap: () => void;
  /** Objek yang bisa dipakai berubah. */ onObjek: (o: Objek | null) => void;
  /** Pasangan masuk atau keluar jarak gandeng. */ onDekatPasangan: (dekat: boolean) => void;
}

/** Lobby hanya tahu denah dan pemain. Isi game tidak pernah disentuh dari sini. */
export class Lobby extends Phaser.Scene {
  aku: Avatar | null = null;
  dia: Avatar | null = null;
  readonly mesin = new Map<string, Mesin>();
  kursi: [SlotId | null, SlotId | null] = [null, null];
  private slot: SlotId = 0;
  private diaOnline = false;
  private halus = new Penghalus();
  private pengirim: PengirimGerak;
  private tunggu: (() => void)[] | null = [];
  private dekat = new Dekat(OBJEK);
  private objek: Objek | null = null;
  private dekatPasangan = false;
  private penuntun: SlotId | null = null;
  private sisi = 1;
  private penuntunTadi = { x: 0, y: 0 };
  private tangan!: Phaser.GameObjects.Graphics;
  private kulit = [0, 0];
  private skorTeks: Phaser.GameObjects.Text[] = [];
  private dengkur = 2;
  private mati = false;

  constructor(private o: OpsiLobby) {
    super("lobby");
    this.pengirim = new PengirimGerak((t) => o.net.kirim({ t: "gerak", ...t }));
  }

  create() {
    this.events.once("destroy", () => { this.mati = true; });
    void this.muat();
  }
  private async muat() {
    const g: Record<string, Gambar> = {
      ...gambarMesin(), sofa: P.sofa(), minuman: P.minuman(), cermin: P.cermin(), "papan-skor": P.papanSkor(), "dinding-foto": P.dindingFoto(),
      keset: P.keset(), pintu: P.pintu(), karpet: P.karpet(), dinding: P.dinding(), gelas: P.gelas(), "balon-s": P.balon(96), "balon-l": P.balon(176),
      ...Object.fromEntries([0, 1, 2, 3].map((n) => [`emote-${n}`, P.ikonEmote(n)])),
    };
    await Promise.all(Object.entries(g).map(async ([k, v]) => { const c = await raster(v); if (!this.mati) this.textures.addCanvas(k, c); }));
    if (this.mati) return;
    this.gambarRuangan();
    this.tangan = this.add.graphics();
    this.aturKamera();
    this.scale.on("resize", this.aturKamera, this);
    const antre = this.tunggu ?? [];
    this.tunggu = null;
    for (const fn of antre) fn();
    this.o.onSiap();
  }
  private siap(fn: () => void) { if (this.tunggu) this.tunggu.push(fn); else fn(); }

  /** Dipanggil tiap kali tersambung, termasuk setelah reconnect. */
  sinkron(slot: SlotId, pemain: [PemainPublik | null, PemainPublik | null], g: Gandengan) {
    this.siap(() => {
      this.slot = slot;
      const p = pemain[slot]!;
      if (!this.aku) {
        this.aku = new Avatar(this, this.o.tenang);
        this.aku.onLangkah = () => audio.emit("lobby.langkah");
        this.aku.pindah(p.x, p.y, p.arah, false);
        this.cameras.main.startFollow(this.aku.c, false, 0.16, 0.16, 0, 70);
        this.cameras.main.centerOn(p.x, p.y - 70);
      }
      // Posisi lokal lebih baru daripada yang diingat server.
      this.kirimPosisi();
      this.profilSendiri(p.profile);
      this.aturKursi(slot, p.kursi);
      this.aku.minumSampai = p.minumSampai;
      this.pasangan(pemain[slot === 0 ? 1 : 0]);
      this.gandengan(g);
    });
  }
  private kirimPosisi() {
    const a = this.aku!;
    this.o.net.kirim({ t: "gerak", x: Math.round(a.x), y: Math.round(a.y), arah: a.arah, jalan: false, at: Math.round(performance.now()) });
  }

  profilSendiri(p: Profile) { this.kulit[0] = p.look.kulit; void this.aku?.pakai(p); }

  pasangan(p: PemainPublik | null) {
    this.siap(() => {
      const s: SlotId = this.slot === 0 ? 1 : 0;
      if (!p) { this.dia?.hancur(); this.dia = null; this.kursi[s] = null; return; }
      const baru = !this.dia;
      if (!this.dia) {
        this.dia = new Avatar(this, this.o.tenang);
        this.dia.pindah(p.x, p.y, p.arah, false);
        audio.emit("ui.tekan");
      }
      if (baru || this.diaOnline !== p.online) this.halus.reset(p);
      this.diaOnline = p.online;
      this.dia.online(p.online);
      this.dia.minumSampai = p.minumSampai;
      this.kulit[1] = p.profile.look.kulit;
      this.aturKursi(s, p.kursi);
      void this.dia.pakai(p.profile);
    });
  }

  gerakPasangan(m: { x: number; y: number; arah: Arah; jalan: boolean; at: number; dari: SlotId }) {
    if (m.dari !== this.slot) this.halus.tambah(m, performance.now());
  }
  avatar(s: SlotId) { return s === this.slot ? this.aku : this.dia; }

  aturKursi(s: SlotId, k: SlotId | null) {
    const a = this.avatar(s);
    const tadi = this.kursi[s];
    this.kursi[s] = k;
    if (!a || tadi === k) return;
    a.duduk = k !== null;
    a.pegas.tendang(-6);
    audio.emit("lobby.duduk");
    if (k !== null) a.pindah(kursiX(k), SOFA.y - 6, "bawah", false);
    else {
      a.pindah(kursiX(tadi!), SOFA.y + SOFA.berdiri.y, "bawah", false);
      if (s === this.slot) this.kirimPosisi(); else this.halus.reset(a);
    }
  }
  /** Kursi kosong yang paling dekat. */
  kursiKosong(): SlotId | null {
    const x = this.aku?.x ?? 0;
    const urut: SlotId[] = x < SOFA.x ? [0, 1] : [1, 0];
    return urut.find((k) => !this.kursi.includes(k)) ?? null;
  }

  gandengan(g: Gandengan) {
    this.siap(() => {
      if (g.penuntun === this.penuntun) return;
      const dulu = this.penuntun;
      this.penuntun = g.penuntun;
      if (!this.aku) return;
      if (g.penuntun !== null && this.dia) {
        const [a, b] = this.pasanganGandeng()!;
        this.sisi = b.x < a.x ? -1 : 1;
        this.penuntunTadi = { x: a.x, y: a.y };
        this.aku.jingkrak();
        this.dia.jingkrak();
        audio.emit("lobby.gandeng");
      } else if (dulu !== null) {
        audio.emit("lobby.lepas");
        // Yang tadi diajak baru sekarang mengabarkan posisinya.
        if (dulu === this.slot) { if (this.dia) this.halus.reset(this.dia); } else this.kirimPosisi();
      }
    });
  }
  /** [penuntun, yang diajak] */
  private pasanganGandeng(): [Avatar, Avatar] | null {
    if (this.penuntun === null || !this.aku || !this.dia) return null;
    return this.penuntun === this.slot ? [this.aku, this.dia] : [this.dia, this.aku];
  }

  aturSkor(menang: readonly [number, number]) {
    this.siap(() => [menang[this.slot], menang[this.slot === 0 ? 1 : 0]].forEach((v, i) => this.skorTeks[i]?.setText(String(v))));
  }

  override update(_t: number, delta: number) {
    const aku = this.aku;
    if (this.tunggu || !aku) return;
    const dt = Math.min(delta, 60) / 1000;
    const jam = this.o.net.serverNow();
    const v = this.o.kendali.vektor();
    const mauJalan = Math.hypot(v.x, v.y) > 0.05;
    const dituntun = this.penuntun !== null && this.penuntun !== this.slot && this.dia !== null;

    if (mauJalan && aku.duduk) {
      this.aturKursi(this.slot, null);
      this.o.net.kirim({ t: "duduk", kursi: null });
    }
    if (!dituntun && !aku.duduk) {
      let arah = aku.arah;
      if (mauJalan) arah = Math.abs(v.x) > Math.abs(v.y) * 0.9 ? (v.x < 0 ? "kiri" : "kanan") : v.y < 0 ? "atas" : "bawah";
      // Titik awal dikirim sebelum bergeser, supaya gerakan di layar pasangan mulai dari tempat yang benar.
      this.pengirim.perbarui({ x: aku.x, y: aku.y, arah }, mauJalan, performance.now());
      const p = mauJalan ? geser(aku.x, aku.y, v.x * LAJU * dt, v.y * LAJU * dt) : aku;
      aku.pindah(p.x, p.y, arah, mauJalan);
    }
    const dia = this.dia;
    if (dia && !dia.duduk && this.penuntun !== this.slot) {
      const p = this.halus.ambil(performance.now());
      if (p) dia.pindah(p.x, p.y, p.arah, p.jalan);
    }
    this.tuntun(dt);
    aku.perbarui(dt, jam);
    dia?.perbarui(dt, jam);
    this.gambarTangan();
    this.perbaruiMesin(dt, aku, dia);

    const o = this.dekat.perbarui(aku.x, aku.y);
    if (o !== this.objek) { this.objek = o; this.o.onObjek(o); }
    const j = dia && this.diaOnline ? Math.hypot(dia.x - aku.x, dia.y - aku.y) : Infinity;
    const dekat = j < JARAK_GANDENG * (this.dekatPasangan ? 1.35 : 1) && !aku.duduk && !dia?.duduk;
    if (dekat !== this.dekatPasangan) { this.dekatPasangan = dekat; this.o.onDekatPasangan(dekat); }
  }

  /** Yang diajak selalu dihitung dari posisi penuntun di layar ini, jadi tangannya tidak pernah lepas karena delay. */
  private tuntun(dt: number) {
    const g = this.pasanganGandeng();
    if (!g) return;
    const [a, b] = g;
    if (nabrak(a.x + this.sisi * JARAK_TANGAN, a.y) || batasi(a.x + this.sisi * JARAK_TANGAN, a.y).x !== a.x + this.sisi * JARAK_TANGAN) {
      if (!nabrak(a.x - this.sisi * JARAK_TANGAN, a.y)) this.sisi *= -1;
    }
    const k = Math.min(1, dt * 11);
    const tx = a.x + this.sisi * JARAK_TANGAN;
    // Ikut bergeser persis sebanyak penuntun, baru sisanya dihaluskan. Jadi fps rendah tidak membuat tangannya molor.
    const ikut = geser(b.x, b.y, a.x - this.penuntunTadi.x, a.y - this.penuntunTadi.y);
    this.penuntunTadi = { x: a.x, y: a.y };
    const p = geser(ikut.x, ikut.y, (tx - ikut.x) * k, (a.y + 1 - ikut.y) * k);
    const jauh = Math.hypot(tx - p.x, a.y - p.y);
    if (jauh > 150) Object.assign(p, batasi(a.x + this.sisi * 40, a.y));
    b.pindah(p.x, p.y, a.jalan ? a.arah : b.arah, a.jalan || jauh > 14);
  }

  private gambarTangan() {
    const g = this.pasanganGandeng();
    this.tangan.clear();
    if (!g) return;
    const [a, b] = g[0].x < g[1].x ? g : [g[1], g[0]];
    const w = (x: Avatar) => Number.parseInt(WARNA.kulit[x === this.aku ? this.kulit[0]! : this.kulit[1]!]!.slice(1), 16);
    const x1 = a.x + 24;
    const x2 = b.x - 24;
    const y1 = a.y - 38;
    const y2 = b.y - 38;
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2 + 9;
    this.tangan.setDepth(Math.max(a.y, b.y) + 0.5);
    for (const [tebal, tinta] of [[17, true], [9, false]] as const) {
      this.tangan.lineStyle(tebal, tinta ? 0x16303d : w(a)).lineBetween(x1, y1, mx, my);
      this.tangan.lineStyle(tebal, tinta ? 0x16303d : w(b)).lineBetween(x2, y2, mx, my);
      this.tangan.fillStyle(tinta ? 0x16303d : w(a)).fillCircle(mx, my, tebal * 0.62).fillCircle(x1, y1, tebal / 2).fillStyle(tinta ? 0x16303d : w(b)).fillCircle(x2, y2, tebal / 2);
    }
  }

  private perbaruiMesin(dt: number, aku: Avatar, dia: Avatar | null) {
    let terdekat = Infinity;
    for (const m of this.mesin.values()) {
      const jarak = (a: Avatar | null) => (a ? Math.hypot(a.x - m.o.x, (a.y - m.o.y) * 1.25) : Infinity);
      const [ja, jd] = [jarak(aku), jarak(this.diaOnline ? dia : null)];
      const batas = m.mood === "tidur" ? 190 : 235;
      m.perbarui(dt, Math.min(ja, jd) < batas ? (ja <= jd ? aku : dia) : null);
      if (m.mood === "tidur") terdekat = Math.min(terdekat, ja);
    }
    this.dengkur -= dt;
    if (this.dengkur < 0) {
      this.dengkur = 3.6;
      if (terdekat < 480) audio.emit("hewan.dengkur", { vol: keDb(1 - terdekat / 520) });
    }
  }

  /** Berhenti menggambar selama game lain tampil. */
  tidur(v: boolean) {
    if (this.mati) return;
    if (v) this.game.loop.sleep(); else this.game.loop.wake();
  }
  /** Posisi papan nama mesin di layar, dalam piksel CSS. */
  posisiMesin(id: string): { x: number; y: number } | null {
    const m = this.mesin.get(id);
    if (!m || this.tunggu) return null;
    const cam = this.cameras.main;
    const k = cam.zoom * this.scale.zoom;
    return { x: (m.o.x - cam.worldView.x) * k, y: (m.o.y - 120 - cam.worldView.y) * k };
  }

  /** Isi bingkai di dinding dengan foto dari photobooth. */
  pajang(foto: readonly HTMLCanvasElement[]) {
    this.siap(() => {
      for (const x of this.pajangan) { const k = x.texture.key; x.destroy(); this.textures.remove(k); }
      const o = OBJEK.find((q) => q.jenis === "foto")!;
      this.pajangan = foto.slice(0, P.BINGKAI.length).flatMap((g, i) => {
        const [x, y, w, h, d] = P.BINGKAI[i]!;
        const [iw, ih] = [w - 18, h - 18];
        const c = document.createElement("canvas");
        c.width = iw * 4; c.height = ih * 4;
        // Bingkainya kecil, jadi yang ditampilkan bagian atas-tengah fotonya, tempat muka biasanya berada.
        const s = Math.max(c.width / g.width, c.height / g.height);
        const k = c.getContext("2d")!;
        k.imageSmoothingQuality = "high";
        k.drawImage(g, (c.width - g.width * s) / 2, (c.height - g.height * s) * 0.3, g.width * s, g.height * s);
        const kunci = `pajangan-${nomorPajangan++}`;
        if (!this.textures.addCanvas(kunci, c)) return [];
        const r = (d * Math.PI) / 180;
        const dy = 9 + ih / 2;
        return [this.add.image(o.x - 220 + x + w / 2 - Math.sin(r) * dy, 104 - 70 + y + Math.cos(r) * dy, kunci).setScale(0.25).setRotation(r).setDepth(-14)];
      });
    });
  }
  private pajangan: Phaser.GameObjects.Image[] = [];

  private aturKamera() {
    const cam = this.cameras.main;
    const dpr = 1 / this.scale.zoom;
    const { width, height } = this.scale;
    const lebar = width / dpr;
    const tinggi = height / dpr;
    // Laptop melihat kira-kira 1.600 px dunia. Di HP karakternya dijaga tetap jelas.
    const z = Math.max(lebar / 1600, tinggi / 1100, tinggi < 500 ? 0.7 : 0.82);
    cam.setZoom(z * dpr).setBounds(0, 0, DUNIA.w, DUNIA.h);
  }

  private gambarRuangan() {
    const { w, h, dinding } = DUNIA;
    this.add.tileSprite(0, dinding - 4, w, h - dinding + 4, "karpet").setOrigin(0).setTileScale(0.5).setDepth(-20);
    this.add.tileSprite(0, 0, w, 214, "dinding").setOrigin(0).setTileScale(0.5).setDepth(-19);
    this.add.image(PINTU.x, h - 14, "pintu").setScale(S).setDepth(-17);
    this.add.image(PINTU.x, h - 72, "keset").setScale(S).setDepth(-18);
    this.add.text(PINTU.x, h - 71, "Berdua lebih seru", { fontFamily: '"Lilita One"', fontSize: "24px", color: C.krem, resolution: 2.5 }).setOrigin(0.5).setDepth(-16);
    const ALAS: Record<string, number> = { sofa: 156 / 170, minuman: 208 / 220, cermin: 178 / 190, "papan-skor": 238 / 250 };
    for (const o of OBJEK) {
      if (o.jenis === "mesin" || o.jenis === "kain") {
        this.mesin.set(o.id, new Mesin(this, o, this.o.tenang, (j) => { if (`hewan.${j}` in SUARA) audio.emit(`hewan.${j}` as NamaSuara); }));
      } else if (o.jenis === "foto") this.add.image(o.x, 104, o.id).setScale(S).setDepth(-15);
      else this.add.image(o.x, o.y, o.id).setScale(S).setOrigin(0.5, ALAS[o.id]!).setDepth(o.y);
      if (o.jenis === "skor") {
        const isi = (dx: number, dy: number, t: string, u: number, warna: string) =>
          this.add.text(o.x + dx, o.y + dy, t, { fontFamily: '"Lilita One"', fontSize: `${u}px`, color: warna, resolution: 2.5 }).setOrigin(0.5).setDepth(o.y + 1);
        isi(-46, -98, "Aku", 15, C.mint);
        isi(46, -98, "Kamu", 15, C.permen);
        this.skorTeks = [isi(-46, -73, "0", 32, C.krem), isi(46, -73, "0", 32, C.krem)];
      }
    }
  }
}

export function mulaiPhaser(lobby: Lobby, parent: HTMLElement): { hancur: () => void } {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ukuran = () => ({ width: Math.round(parent.clientWidth * dpr), height: Math.round(parent.clientHeight * dpr) });
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: C.karpet, scene: lobby, banner: false,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr, ...ukuran() },
    audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    render: { antialias: true, powerPreference: "default" }, autoFocus: false,
  });
  const pantau = new ResizeObserver(() => { const u = ukuran(); if (u.width && u.height) game.scale.resize(u.width, u.height); });
  pantau.observe(parent);
  return { hancur: () => { pantau.disconnect(); game.destroy(true); } };
}
