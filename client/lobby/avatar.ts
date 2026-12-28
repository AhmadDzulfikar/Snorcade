import type Phaser from "phaser";
import type { Profile } from "../../shared/look";
import type { Arah } from "../../shared/protocol";
import { KOLOM, lembarKarakter, NAMA_FRAME, SEL } from "../art/karakter";
import { raster } from "../art/raster";
import { C } from "../art/svg";
import { Pegas } from "./pegas";

const SKALA = 2;
const LANGKAH = 30;
let nomor = 0;

export class Avatar {
  readonly c: Phaser.GameObjects.Container;
  x = 0;
  y = 0;
  arah: Arah = "bawah";
  jalan = false;
  onLangkah: (() => void) | null = null;
  readonly pegas = new Pegas();

  private sprite: Phaser.GameObjects.Sprite | null = null;
  private nama: Phaser.GameObjects.Text;
  private tekstur = "";
  private jarak = 0;
  private fase = -1;
  private tadiJalan = false;
  private kedip = 2;
  private umur = Math.random() * 9;
  private antrean = 0;

  constructor(private scene: Phaser.Scene, private tenang: boolean) {
    const bayang = scene.add.ellipse(0, 0, 62, 17, 0x16303d, 0.3);
    this.nama = scene.add.text(0, -146, "", {
      fontFamily: '"Lilita One", sans-serif', fontSize: "19px", color: C.susu, stroke: C.tinta, strokeThickness: 6, resolution: 2.5,
    }).setOrigin(0.5, 1);
    this.c = scene.add.container(0, 0, [bayang, this.nama]);
  }

  async pakai(p: Profile) {
    this.nama.setText(p.name);
    const giliran = ++this.antrean;
    const canvas = await raster(lembarKarakter(p.look), SKALA);
    if (giliran !== this.antrean || !this.c.scene) return;
    const kunci = `kar-${nomor++}`;
    const t = this.scene.textures.addCanvas(kunci, canvas);
    if (!t) return;
    NAMA_FRAME.forEach((n, i) => t.add(n, 0, (i % KOLOM) * SEL.w * SKALA, Math.floor(i / KOLOM) * SEL.h * SKALA, SEL.w * SKALA, SEL.h * SKALA));
    if (this.sprite) this.sprite.setTexture(kunci, "bawah-diam");
    else {
      this.sprite = this.scene.add.sprite(0, 0, kunci, "bawah-diam").setOrigin(SEL.kakiX / SEL.w, SEL.kakiY / SEL.h);
      this.c.addAt(this.sprite, 1);
    }
    if (this.tekstur) this.scene.textures.remove(this.tekstur);
    this.tekstur = kunci;
    this.pegas.tendang(-4);
  }

  online(v: boolean) { this.c.setAlpha(v ? 1 : 0.45); }

  pindah(x: number, y: number, arah: Arah, jalan: boolean) {
    if (jalan) this.jarak += Math.hypot(x - this.x, y - this.y);
    this.x = x;
    this.y = y;
    this.arah = arah;
    this.jalan = jalan;
  }

  perbarui(dt: number) {
    this.umur += dt;
    if (this.tadiJalan && !this.jalan) this.pegas.tendang(-4.5);
    if (!this.tadiJalan && this.jalan) this.pegas.tendang(2.5);
    this.tadiJalan = this.jalan;
    this.c.setPosition(this.x, this.y).setDepth(this.y);
    if (!this.sprite) return;

    const samping = this.arah === "kiri" || this.arah === "kanan";
    const dasar = samping ? "samping" : this.arah;
    let frame = `${dasar}-diam`;
    if (this.jalan) {
      const fase = Math.floor(this.jarak / LANGKAH) % 4;
      if (fase !== this.fase && fase % 2 === 0) this.onLangkah?.();
      this.fase = fase;
      frame = `${dasar}-${["a", "diam", "b", "diam"][fase]}`;
    } else {
      this.kedip -= dt;
      if (this.kedip < 0) this.kedip = 1.8 + Math.random() * 3.5;
      if (this.kedip < 0.13 && dasar === "bawah") frame = "kedip";
    }
    this.sprite.setFrame(frame).setFlipX(this.arah === "kiri");
    const napas = this.tenang || this.jalan ? 0 : Math.sin(this.umur * 2.6) * 0.012;
    const s = (this.tenang ? 1 : this.pegas.perbarui(dt)) + napas;
    this.sprite.setScale((2 - s) / SKALA, s / SKALA);
  }

  hancur() {
    this.antrean++;
    this.c.destroy();
    if (this.tekstur) this.scene.textures.remove(this.tekstur);
  }
}
