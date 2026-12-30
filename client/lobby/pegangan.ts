import type Phaser from "phaser";
import { type Barang, bunga } from "../../shared/barang";
import type { Arah } from "../../shared/protocol";
import { GENGGAM, kunciBarang } from "../art/barang";
import type { Avatar } from "./avatar";

/** Besar barang di tangan, dan setengahnya karena texture-nya dua kali lebih tajam. */
const S = 0.4;
/** Letak tangan relatif ke telapak kaki. */
const TANGAN: Record<Arah, [number, number]> = { bawah: [30, -32], atas: [-31, -32], kiri: [-20, -32], kanan: [20, -32] };

/** Barang di tangan satu karakter, dan semua geraknya: dipegang, diulurkan, disimpan, dan reaksi saat menerima. */
export class Pegangan {
  barang: Barang | null = null;
  private img: Phaser.GameObjects.Image | null = null;
  private umur = 0;
  /** Barangnya sedang melayang di udara, jadi belum kelihatan di tangan. */ private tunda = 0;
  /** Arah tangan terulur, atau null. */ private ulur: { x: number; y: number } | null = null;
  private maju = 0;
  private balon: Phaser.GameObjects.Container | null = null;
  private merona: Phaser.GameObjects.Image[] = [];
  private meronaSampai = 0;
  private minumSampai = 0;
  /** Teman gandengan di kiri (-1) atau kanan (1). Barangnya pindah ke tangan sebelah luar. */ sisiTeman = 0;

  constructor(private scene: Phaser.Scene, private a: Avatar, private tenang: boolean) {}

  pegang(b: Barang | null) {
    if (b === this.barang) return;
    this.barang = b;
    this.img?.destroy();
    this.img = null;
    if (b) { this.img = this.scene.add.image(0, 0, kunciBarang(b)).setOrigin(GENGGAM.x / 80, GENGGAM.y / 108).setScale(S); this.a.c.add(this.img); }
  }
  /** Sembunyikan sampai barangnya mendarat. */
  tungguMendarat(detik: number) { this.tunda = this.umur + detik; }
  ulurkan(ke: { x: number; y: number } | null) { this.ulur = ke; }
  /** Balon di atas kepala: barang yang sedang ditawarkan ke orang ini. */
  tawari(b: Barang | null) {
    const kunci = b && kunciBarang(b);
    if (this.balon?.name === (kunci ?? "")) return;
    this.balon?.destroy();
    this.balon = null;
    if (!kunci) return;
    this.balon = this.scene.add.container(0, -178, [this.scene.add.image(0, 0, "balon-s").setScale(0.5).setOrigin(0.5, 1), this.scene.add.image(0, -56, kunci).setScale(0.31)]).setName(kunci);
    this.a.c.add(this.balon);
  }
  /** Titik tangan di dunia, untuk barang yang melayang. */
  titik() { const s = this.a.c.scale; const [x, y] = this.letak(); return { x: this.a.x + x * s, y: this.a.y + y * s }; }
  private letak(): [number, number] {
    const [x, y] = TANGAN[this.a.arah];
    return [this.sisiTeman ? -this.sisiTeman * Math.abs(x || 30) : x, y];
  }

  // ---- Reaksi ----
  terima(b: Barang) {
    if (!bunga(b)) { this.minumSampai = this.umur + 1.1; return; }
    this.meronaSampai = this.umur + 3;
    this.hujan(b === "buket" ? 26 : 9, b === "buket" ? 1.7 : 0.4);
    if (b === "buket") this.a.putar();
    this.naik("hati-kecil", 0, -150);
  }
  /** Dimasukkan ke balik baju, ditepuk dua kali, lalu muncul kilau kecil. */
  simpan(b: Barang) {
    const o = this.scene.add.image(...this.letak(), kunciBarang(b)).setOrigin(0.5, 0.6).setScale(S);
    this.a.c.add(o);
    this.scene.tweens.add({ targets: o, x: 0, y: -44, scale: S * 0.35, duration: this.tenang ? 1 : 260, ease: "Quad.in", onComplete: () => o.destroy() });
    for (const t of [300, 470]) this.scene.time.delayedCall(t, () => this.a.pegas.tendang(-3));
    this.scene.time.delayedCall(560, () => this.naik("kilau", 14, -58));
  }
  private naik(kunci: string, x: number, y: number) {
    if (!this.a.c.scene) return;
    const o = this.scene.add.image(x, y, kunci).setScale(0.1);
    this.a.c.add(o);
    this.scene.tweens.add({ targets: o, scale: 0.5, y: y - 14, duration: 220, ease: "Back.out" });
    this.scene.tweens.add({ targets: o, alpha: 0, y: y - 40, delay: 900, duration: 420, onComplete: () => o.destroy() });
  }
  /** Kelopak berjatuhan di sekitar karakter. */
  private hujan(n: number, lama: number) {
    if (this.tenang) return;
    for (let i = 0; i < n; i++) {
      const x = (Math.random() - 0.5) * 130;
      const o = this.scene.add.image(x, -190 - Math.random() * 20, `kelopak-${i % 3}`).setScale(0.42).setRotation(Math.random() * 6).setAlpha(0);
      this.a.c.add(o);
      this.scene.tweens.add({ targets: o, y: -4 - Math.random() * 16, x: x + (Math.random() - 0.5) * 70, rotation: o.rotation + 5, delay: Math.random() * lama * 1000, duration: 1100 + Math.random() * 500, onStart: () => o.setAlpha(1), onComplete: () => o.destroy() });
    }
  }

  perbarui(dt: number, naik: number) {
    this.umur += dt;
    const minum = this.umur < this.minumSampai;
    this.maju += ((this.ulur ? 1 : 0) - this.maju) * Math.min(1, dt * 12);
    if (this.img) {
      const [x, y] = this.letak();
      const [dx, dy] = this.ulur ? [this.ulur.x, this.ulur.y] : [0, 0];
      const ayun = this.ulur && !this.tenang ? Math.sin(this.umur * 6) * 3 : 0;
      const belakang = this.a.arah === "atas";
      this.img.setVisible(this.umur >= this.tunda)
        .setPosition(minum ? (this.a.arah === "kiri" ? -12 : 12) : x + dx * 22 * this.maju, (minum ? -74 : y - 12 * this.maju + dy * 6 * this.maju + ayun) - naik)
        .setRotation(minum ? -0.35 : (x < 0 ? -1 : 1) * 0.16 * (1 - this.maju));
      // Dari belakang, barangnya di depan badannya, jadi tertutup sebagian.
      const urut = this.a.c.getIndex(this.img);
      const badan = this.a.urutBadan();
      if (belakang !== urut < badan && badan >= 0) { if (belakang) this.a.c.moveBelow(this.img, this.a.c.getAt(badan) as Phaser.GameObjects.Image); else this.a.c.moveAbove(this.img, this.a.c.getAt(badan) as Phaser.GameObjects.Image); }
    }
    if (this.minumSampai && !minum) { this.minumSampai = 0; this.a.senyum(); }
    const merah = this.umur < this.meronaSampai && this.a.arah !== "atas";
    if (merah && !this.merona.length) { this.merona = [-1, 1].map(() => this.scene.add.image(0, 0, "merona").setScale(0.42)); this.a.c.add(this.merona); }
    this.merona.forEach((m, i) => {
      const s = this.a.arah === "bawah" ? (i ? 25 : -25) : (this.a.arah === "kiri" ? -1 : 1) * (i ? 26 : 2);
      m.setPosition(s, -76 - naik).setAlpha(merah ? Math.min(1, (this.meronaSampai - this.umur) * 1.500) : 0);
    });
    if (!merah && this.merona.length && this.umur > this.meronaSampai) { for (const m of this.merona) m.destroy(); this.merona = []; }
    this.balon?.setScale(this.tenang ? 1 : 1 + Math.sin(this.umur * 5) * 0.025);
  }
}
