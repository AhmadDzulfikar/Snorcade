import Phaser from "phaser";
import { PINTU_KELUAR } from "../../shared/kubah/denah";
import { audio } from "../audio";

const S = 0.5;
/** Pintu di lobby berjari-jari 84. Yang di dalam lebih kecil, supaya muat di samping bangku. */
const K = 0.66;
const HANGAT = 0xffd58a;
/** Pintu keluar: pintu selam yang sama seperti saat masuk, dilihat dari dalam. Jendelanya terang karena di baliknya ada lobby. */
export class PintuKeluar {
  private daun: Phaser.GameObjects.Container;
  private roda: Phaser.GameObjects.Image;
  private sinar: Phaser.GameObjects.Image;
  private papan: Phaser.GameObjects.Container;
  private umur = 0;
  private terang = 0;
  readonly x = PINTU_KELUAR.x;
  readonly y = PINTU_KELUAR.y - 60;

  /** `tulisan` adalah teks papan yang sudah jadi, karena gaya hurufnya milik ruangan. */
  constructor(private scene: Phaser.Scene, tulisan: Phaser.GameObjects.Text, private tenang: boolean) {
    const { x, y } = this;
    const gambar = (k: string, a: number, b: number, d: number) => scene.add.image(a, b, k).setScale(S * K).setDepth(d);
    const cahaya = (a: number, b: number, sx: number, sy: number, alfa: number, d: number) => scene.add.image(a, b, "cahaya").setTint(HANGAT).setScale(sx, sy).setAlpha(alfa).setDepth(d).setBlendMode(Phaser.BlendModes.ADD);
    cahaya(x, y, 1, 1, 0.34, -13.1);
    gambar("palka-lubang", x, y, -13);
    this.sinar = cahaya(x, y, 0.1, 0.1, 0, -12.9);
    this.roda = scene.add.image(0, 44, "palka-roda").setScale(S);
    this.daun = scene.add.container(x, y, [scene.add.image(0, 0, "palka-daun").setScale(S), scene.add.image(0, -22, "kb-jendela-lobby").setScale(S), this.roda]).setScale(K).setDepth(-12.8);
    gambar("palka-tangga", x, PINTU_KELUAR.y + 5, -12.7);
    cahaya(x, PINTU_KELUAR.y + 42, 0.72, 0.24, 0.5, -12);
    // Pinggir ruangan sengaja redup, jadi papannya ditaruh di atas lapisan redup itu supaya selalu terbaca.
    cahaya(x, y - 20, 0.8, 0.9, 0.12, 2550);
    this.papan = scene.add.container(x, y - 88, [scene.add.image(0, 0, "kb-papan-keluar").setScale(S), tulisan.setPosition(0, 6)]).setDepth(2600);
  }
  /** Kotak yang bisa diklik: pintunya dan papannya. */
  kotak() { return { x: this.x - 62, y: this.y - 112, w: 124, h: PINTU_KELUAR.y + 20 - this.y + 112 }; }
  /** Rodanya berputar, pintunya terbuka, dan cahaya lobby masuk. */
  buka() {
    const cepat = this.tenang ? 0.2 : 1;
    audio.emit("kubah.palka");
    this.scene.tweens.add({ targets: this.roda, rotation: this.tenang ? 0 : -Math.PI * 2, duration: 420 * cepat, ease: "Sine.inOut" });
    this.scene.tweens.add({ targets: this.daun, scaleX: 0.08, x: this.x - 46, delay: 380 * cepat, duration: 300 * cepat, ease: "Quad.in" });
    this.scene.tweens.add({ targets: this.sinar, alpha: 0.95, scale: 1.1, delay: 380 * cepat, duration: 360 * cepat });
    return 620 * cepat;
  }
  perbarui(dt: number, dekat: boolean) {
    this.umur += dt;
    this.terang += ((dekat ? 1 : 0) - this.terang) * Math.min(1, dt * 7);
    this.papan.setScale(1 + this.terang * 0.12).setRotation(this.tenang ? 0 : Math.sin(this.umur * 1.3) * (0.02 + this.terang * 0.03));
  }
}
