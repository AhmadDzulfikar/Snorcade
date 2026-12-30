import type Phaser from "phaser";
import type { Objek } from "../../shared/world";
import { type GayaGuri, jendelaGuri, palkaDaun, palkaLubang, palkaRoda, palkaTangga, tanganGuri } from "../art/palka";
import type { Gambar } from "../art/svg";
import { audio } from "../audio";

const GAYA: GayaGuri[] = ["intip", "kedip", "tempel", "sst", "hormat", "gelap"];
export const teksturPalka = (): Record<string, Gambar> => ({ "palka-lubang": palkaLubang(), "palka-daun": palkaDaun(), "palka-roda": palkaRoda(), "palka-tangga": palkaTangga(), "guri-tangan": tanganGuri(), ...Object.fromEntries(GAYA.map((s) => [`guri-${s}`, jendelaGuri(s)])) });
const S = 0.5;

/** Pintu ruang rahasia dan Guri, gurita kecil penjaganya. */
export class Palka {
  private daun: Phaser.GameObjects.Container;
  private guri: Phaser.GameObjects.Image;
  private roda: Phaser.GameObjects.Image;
  private tangan: Phaser.GameObjects.Image;
  private sinar: Phaser.GameObjects.Image;
  private riak: Phaser.GameObjects.Ellipse[] = [];
  private umur = 0;
  private gaya: GayaGuri = "gelap";
  private paksa: { gaya: GayaGuri; sampai: number } | null = null;
  private dekatTadi = false;
  readonly y: number;

  constructor(private scene: Phaser.Scene, readonly o: Objek, private tenang: boolean) {
    this.y = o.y - 84;
    const d = -13;
    const gambar = (k: string, x: number, y: number, n: number) => scene.add.image(x, y, k).setScale(S).setDepth(n);
    this.tangan = gambar("guri-tangan", o.x, this.y, d).setScale(0.1).setVisible(false);
    gambar("palka-lubang", o.x, this.y, d + 0.1);
    this.sinar = gambar("cahaya", o.x, this.y, d + 0.2).setTint(0x7fe3e0).setScale(0.2).setAlpha(0);
    const daun = scene.add.image(0, 0, "palka-daun").setScale(S);
    this.guri = scene.add.image(0, -22, "guri-intip").setScale(S);
    this.roda = scene.add.image(0, 44, "palka-roda").setScale(S);
    this.daun = scene.add.container(o.x, this.y, [daun, this.guri, this.roda]).setDepth(d + 0.3);
    gambar("palka-tangga", o.x, o.y + 6, d + 0.4);
    // Cahaya air yang bergerak pelan di lantai depannya.
    gambar("cahaya", o.x, o.y + 62, -12).setTint(0x7fe3e0).setScale(0.8, 0.3).setAlpha(0.4);
    for (let i = 0; i < 4; i++) this.riak.push(scene.add.ellipse(o.x, o.y + 50, 60, 10).setStrokeStyle(3, 0x7fe3e0, 0.5).setDepth(-11.9));
  }
  /** Kotak yang dipakai gambarnya, dalam satuan dunia. */
  kotak() { return { x: this.o.x - 84, y: this.y - 84, w: 168, h: this.o.y + 30 - this.y + 84 }; }
  private tampil(s: GayaGuri) { if (s !== this.gaya) { this.gaya = s; this.guri.setTexture(`guri-${s}`); } }
  sst() { this.paksa = { gaya: "sst", sampai: this.umur + 2.4 }; audio.emit("kubah.sst"); }
  /** Memberi hormat, roda berputar, palka terbuka, dan cahaya biru keluar. */
  buka(selesai: () => void) {
    this.paksa = { gaya: "hormat", sampai: this.umur + 9 };
    const cepat = this.tenang ? 0.2 : 1;
    audio.emit("kubah.guri");
    this.tangan.setVisible(true).setScale(0.3);
    this.scene.tweens.add({ targets: this.tangan, scale: S, duration: 260 * cepat, ease: "Back.out" });
    this.scene.time.delayedCall(360 * cepat, () => audio.emit("kubah.palka"));
    this.scene.tweens.add({ targets: this.roda, rotation: this.tenang ? 0 : Math.PI * 3, delay: 340 * cepat, duration: 620 * cepat, ease: "Sine.inOut" });
    this.scene.tweens.add({ targets: this.sinar, alpha: 0.95, scale: 1.500, delay: 960 * cepat, duration: 420 * cepat });
    // Engselnya di kiri, jadi daunnya menyempit ke arah kiri.
    this.scene.tweens.add({ targets: this.daun, scaleX: 0.12, x: this.o.x - 70, delay: 940 * cepat, duration: 380 * cepat, ease: "Quad.in", onComplete: selesai });
  }
  tutup() {
    this.paksa = null;
    this.scene.tweens.killTweensOf([this.daun, this.sinar, this.tangan, this.roda]);
    this.daun.setScale(1).setX(this.o.x);
    this.sinar.setAlpha(0).setScale(0.2);
    this.tangan.setVisible(false);
    this.roda.setRotation(0);
  }
  /** `penuh`: sudah ada dua orang di dalam, jadi jendelanya gelap. */
  perbarui(dt: number, dekat: boolean, penuh: boolean) {
    this.umur += dt;
    if (this.paksa && this.umur > this.paksa.sampai) this.paksa = null;
    const kedip = this.umur % 4.300 < 0.16;
    this.tampil(this.paksa?.gaya ?? (penuh ? "gelap" : dekat ? "tempel" : kedip ? "kedip" : "intip"));
    if (dekat && !this.dekatTadi && !penuh) audio.emit("kubah.guri", { vol: -8 });
    this.dekatTadi = dekat;
    const t = this.tenang ? 0 : this.umur;
    this.guri.setPosition(this.gaya === "intip" ? Math.sin(t * 0.7) * 1.500 : 0, -22);
    this.riak.forEach((r, i) => { const f = (t * 0.22 + i / 4) % 1; r.setPosition(this.o.x + Math.sin(t * 0.6 + i * 2) * 26, this.o.y + 46 + i * 9).setScale(0.7 + f * 1.300, 1).setAlpha(penuh ? 0.12 : Math.sin(f * Math.PI) * 0.75); });
  }
}
