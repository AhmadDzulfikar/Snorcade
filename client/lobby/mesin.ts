import type Phaser from "phaser";
import { MESIN } from "../../shared/machines";
import type { Objek } from "../../shared/world";
import { type Hewan, HEWAN, kain, type Kain, type Mood, pupilSvg } from "../art/hewan";
import { labelSegera, papanMesin, WARNA_MESIN } from "../art/ruangan";
import { C, type Gambar } from "../art/svg";
import { Pegas } from "./pegas";

const ALAS: Record<string, number> = { katak: 222, kudanil: 240, kura: 226, kain: 204 };
const MOOD: Mood[] = ["tidur", "bangun", "senang"];
export const S = 0.5;
/** Cahaya di lantai: biasa, dan saat ada yang mendekat. */
const REDUP = 0.34;
const TERANG = 0.72;

const bisa = (id: string) => MESIN[id]?.siap === true;
/** Daftar gambar yang perlu dijadikan texture untuk semua mesin. */
export function gambarMesin(kainDipakai: readonly Kain[]): Record<string, Gambar> {
  const g: Record<string, Gambar> = { "papan-abu": papanMesin(null), segera: labelSegera(), pupil: pupilSvg(10) };
  for (const id of Object.keys(MESIN)) if (bisa(id)) { const w = WARNA_MESIN[id]!; g[`papan-${id}-0`] = papanMesin(w); g[`papan-${id}-1`] = papanMesin(w, true); }
  for (const [n, h] of Object.entries(HEWAN)) for (const m of MOOD) g[`${n}-${m}`] = h.gambar(m);
  for (const k of kainDipakai) g[`kain-${k}`] = kain(k);
  return g;
}

type Titik = { x: number; y: number };

/** Mesin hidup: tidur sambil bernapas, bangun saat didekati, melirik, dan jingkrak saat senang. */
export class Mesin {
  mood: Mood = "tidur";
  private c: Phaser.GameObjects.Container;
  private img: Phaser.GameObjects.Image;
  private pupil: Phaser.GameObjects.Image[] = [];
  private papan: Phaser.GameObjects.Image;
  private gantung: Phaser.GameObjects.Container;
  private cahaya: Phaser.GameObjects.Image | null = null;
  private terang = REDUP;
  private ayun = 0;
  private zzz: Phaser.GameObjects.Text[] = [];
  private pegas = new Pegas(260, 9);
  private umur = Math.random() * 10;
  private senangSampai = 0;
  private sepiSejak = 0;
  private hewan: Hewan | null;
  private kunci: string;
  private lebar: number;
  /** Tinggi gambar di atas garis lantai. */ readonly alas: number;
  private nyala: boolean;

  constructor(scene: Phaser.Scene, readonly o: Objek, private tenang: boolean, private onBangun: (jenis: string) => void) {
    const info = MESIN[o.id];
    this.kunci = info?.animal ?? "kain";
    this.hewan = info ? HEWAN[info.animal as keyof typeof HEWAN] : null;
    this.alas = ALAS[this.kunci]!;
    this.nyala = bisa(o.id);
    if (this.nyala) this.cahaya = scene.add.image(o.x, o.y + 26, "cahaya").setTint(Number.parseInt(WARNA_MESIN[o.id]!.slice(1), 16)).setScale(1.150, 0.46).setAlpha(REDUP).setDepth(-12);
    this.img = scene.add.image(0, 0, info ? `${this.kunci}-tidur` : `kain-${o.id}`).setScale(S);
    this.lebar = this.img.width * S;
    const tinggi = this.img.height * S;
    this.img.setOrigin(0.5, this.alas / tinggi);
    this.c = scene.add.container(o.x, o.y, [this.img]).setDepth(o.y);
    for (const p of this.hewan?.pupil ?? []) {
      const e = scene.add.image(0, 0, "pupil").setScale((p.r / 10) * S).setVisible(false);
      this.pupil.push(e);
      this.c.add(e);
    }
    for (let i = 0; i < 3; i++) {
      this.zzz.push(scene.add.text(o.x, o.y, "z", { fontFamily: '"Lilita One"', fontSize: `${18 + i * 7}px`, color: C.krem, stroke: C.tinta, strokeThickness: 5, resolution: 2 }).setOrigin(0.5).setDepth(o.y + 1));
    }
    // Papan nama digantung dari atas, jadi berayun di pakunya.
    this.papan = scene.add.image(0, 0, this.nyala ? `papan-${o.id}-0` : info ? "papan-abu" : "segera").setScale(S).setOrigin(0.5, info ? 4 / 72 : 0.5);
    const teks = scene.add.text(0, info ? 38 : 0, info?.name ?? "Segera", { fontFamily: '"Lilita One"', fontSize: "23px", color: this.nyala ? C.tinta : C.susu, resolution: 2.5 }).setOrigin(0.5).setRotation(info ? 0 : -0.07);
    this.gantung = scene.add.container(o.x, o.y - (info ? this.alas + 42 : 84), [this.papan, teks]).setDepth(o.y + 1);
  }

  jingkrak(ms = 2600) {
    this.senangSampai = this.umur + ms / 1000;
    this.pegas.tendang(this.hewan ? -7 : -5);
    this.ayun = 0.1;
  }
  /** Menggeleng: tidak mau. */
  geleng() { this.gelengSampai = this.umur + 0.9; }
  private gelengSampai = 0;
  /** Kotak yang dipakai gambar dan papan namanya, dalam satuan dunia. */
  kotak() { const y = Math.min(this.gantung.y, this.o.y - this.alas); return { x: this.o.x - this.lebar / 2, y, w: this.lebar, h: this.o.y - y }; }

  /** `dekat` adalah pemain terdekat, atau null kalau tidak ada yang di sekitar. */
  perbarui(dt: number, dekat: Titik | null) {
    this.umur += dt;
    if (dekat) this.sepiSejak = this.umur;
    const senang = this.umur < this.senangSampai;
    // Setelah ditinggal, dia celingukan sebentar sebelum tidur lagi.
    const mood: Mood = senang ? "senang" : dekat || (this.mood !== "tidur" && this.umur - this.sepiSejak < 1.4) ? "bangun" : "tidur";
    if (mood !== this.mood) {
      if (this.mood === "tidur") { this.pegas.tendang(5); this.ayun = 0.12; if (this.hewan) this.onBangun(this.kunci); }
      this.mood = mood;
      if (this.hewan) this.img.setTexture(`${this.kunci}-${mood}`);
      if (this.nyala) this.papan.setTexture(`papan-${this.o.id}-${mood === "tidur" ? 0 : 1}`);
    }
    const tidur = this.mood === "tidur" || !this.hewan;
    const napas = this.tenang ? 0 : Math.sin(this.umur * (tidur ? 1.7 : 3)) * (tidur ? 0.026 : 0.01);
    const s = (this.tenang ? 1 : this.pegas.perbarui(dt)) + napas;
    this.c.setScale(2 - s, s);
    const lompat = senang && this.hewan && !this.tenang ? Math.abs(Math.sin(this.umur * 9)) * 13 : 0;
    this.c.y = this.o.y - lompat;
    this.c.setRotation(this.umur < this.gelengSampai && !this.tenang ? Math.sin((this.gelengSampai - this.umur) * 21) * 0.09 : 0);
    this.ayun = Math.max(this.mood === "tidur" ? 0 : 0.016, this.ayun * Math.exp(-dt * 1.500));
    this.gantung.setRotation(this.tenang ? 0 : Math.sin(this.umur * 4.600) * this.ayun);
    if (this.cahaya) {
      this.terang += ((this.mood === "tidur" ? REDUP : TERANG) - this.terang) * Math.min(1, dt * 5);
      this.cahaya.setAlpha(this.terang);
    }

    this.pupil.forEach((e, i) => {
      const p = this.hewan!.pupil[i]!;
      e.setVisible(this.mood === "bangun");
      const x = p.x - this.lebar / 2;
      const y = p.y - this.alas;
      const t = dekat ?? { x: this.o.x + Math.sin(this.umur * 5) * 200, y: this.o.y };
      const dx = t.x - this.o.x - x;
      const dy = t.y - 70 - this.o.y - y;
      const d = Math.hypot(dx, dy) || 1;
      const ruang = p.r * 0.75;
      e.setPosition(x + (dx / d) * ruang, y + (dy / d) * ruang);
    });
    this.zzz.forEach((z, i) => {
      const f = (this.umur * 0.38 + i / 3) % 1;
      z.setVisible(this.mood === "tidur").setAlpha(this.tenang ? 0.9 : Math.sin(f * Math.PI))
        .setPosition(this.o.x + this.lebar * 0.36 + (this.tenang ? i * 16 : f * 30 + Math.sin(f * 7) * 6), this.o.y - this.alas * 0.66 - (this.tenang ? i * 20 : f * 56));
    });
  }
}
