import type Phaser from "phaser";
import type { Profile } from "../../shared/look";
import { type Arah, type Pid, TINTA_PEMAIN, WARNA_PEMAIN } from "../../shared/protocol";
import { KOLOM, lembarKarakter, NAMA_FRAME, SEL } from "../art/karakter";
import { raster } from "../art/raster";
import { C } from "../art/svg";
import { Pegangan } from "./pegangan";
import { Pegas } from "./pegas";

const SKALA = 2;
const LANGKAH = 30;
const TEKS_EMOTE: Record<number, string> = { 4: "Sini dong!", 5: "Main ini yuk!" };
type Pose = "lambai" | "senang" | "ngambek" | "senyum";
const POSE_EMOTE: Pose[] = ["lambai", "senang", "senang", "ngambek", "lambai", "senang"];
let nomor = 0;

export class Avatar {
  readonly c: Phaser.GameObjects.Container;
  x = 0;
  y = 0;
  arah: Arah = "bawah";
  jalan = false;
  onLangkah: (() => void) | null = null;
  readonly pegas = new Pegas();
  readonly tangan: Pegangan;
  private putarSampai = 0;
  duduk = false;
  /** Nomor warna kulit, untuk tangan yang bergandengan. */ kulit = 0;
  /** Sedang masuk ruangan lain, jadi tidak kelihatan di sini. */ tampak = true;

  private sprite: Phaser.GameObjects.Sprite | null = null;
  private nama: Phaser.GameObjects.Text;
  private label: Phaser.GameObjects.Graphics;
  private tekstur = "";
  private jarak = 0;
  private fase = -1;
  private tadiJalan = false;
  private kedip = 2;
  private umur = Math.random() * 9;
  private antrean = 0;
  private pose: { jenis: Pose; sampai: number } | null = null;
  private balon: Phaser.GameObjects.Container | null = null;
  private balonUmur = 0;

  constructor(private scene: Phaser.Scene, private tenang: boolean, skala = 1) {
    const bayang = scene.add.ellipse(0, 0, 62, 17, 0x16303d, 0.3);
    this.nama = scene.add.text(0, -160, "", { fontFamily: '"Lilita One", sans-serif', fontSize: "18px", color: C.susu, resolution: 2.5 }).setOrigin(0.5);
    this.label = scene.add.graphics();
    this.c = scene.add.container(0, 0, [bayang, this.label, this.nama]).setScale(skala);
    this.tangan = new Pegangan(scene, this, tenang);
  }

  /** Label nama memakai warna pemainnya, sama di semua tempat. */
  private tulisNama(nama: string, pid: Pid) {
    this.nama.setText(nama).setColor(TINTA_PEMAIN[pid]!);
    const w = this.nama.width + 20;
    const warna = Number.parseInt(WARNA_PEMAIN[pid]!.slice(1), 16);
    this.label.clear().fillStyle(0x16303d).fillRoundedRect(-w / 2 - 3, -175, w + 6, 30, 13).fillStyle(warna).fillRoundedRect(-w / 2, -172, w, 24, 10);
  }

  async pakai(p: Profile, pid: Pid) {
    this.tulisNama(p.name, pid);
    this.kulit = p.look.kulit;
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

  emote(n: number) {
    const teks = TEKS_EMOTE[n];
    const dasar = this.scene.add.image(0, 0, teks ? "balon-l" : "balon-s").setScale(0.5).setOrigin(0.5, 1);
    const isi = teks
      ? this.scene.add.text(0, -56, teks, { fontFamily: '"Lilita One"', fontSize: "23px", color: C.tinta, resolution: 2.5 }).setOrigin(0.5)
      : this.scene.add.image(0, -56, `emote-${n}`).setScale(0.5);
    this.balon?.destroy();
    this.balon = this.scene.add.container(0, -178, [dasar, isi]);
    this.c.add(this.balon);
    this.balonUmur = 0;
    this.pose = { jenis: POSE_EMOTE[n] ?? "lambai", sampai: this.umur + 2 };
    this.pegas.tendang(-4);
  }
  /** Urutan gambar badannya di dalam container. */
  urutBadan() { return this.sprite ? this.c.getIndex(this.sprite) : -1; }
  /** Berputar sekali di tempat. */
  putar() { if (!this.tenang) this.putarSampai = this.umur + 0.7; this.jingkrak(); }
  senyum() { this.pose = { jenis: "senyum", sampai: this.umur + 1.3 }; }
  jingkrak() { this.pose = { jenis: "senang", sampai: this.umur + 1.6 }; }

  online(v: boolean) { this.c.setAlpha(v ? 1 : 0.45); }
  /** Warna cahaya yang jatuh ke badannya. */ sinari(w: number) { this.sprite?.setTint(w); }
  /** Tambahan geser tampilan, misalnya saat diangkat. Tidak mengubah posisi aslinya. */ angkat = 0;
  /** Label nama yang memudar, misalnya di depan foto. */ pudar = 1;
  pudarNama(v: number) { this.pudar = v; this.aturLabel(); }
  /** Kalah tempat dari label lain yang lebih dekat. Bergerak pelan ke nilai tujuannya. */
  private redup = 1;
  redupNama(tuju: number, dt: number) { const v = this.tenang ? tuju : this.redup + (tuju - this.redup) * Math.min(1, dt * 9); if (Math.abs(v - this.redup) > 0.001 || v !== tuju) { this.redup = Math.abs(v - tuju) < 0.01 ? tuju : v; this.aturLabel(); } }
  private aturLabel() { const v = this.pudar * this.redup; this.nama.setAlpha(v); this.label.setAlpha(v); }
  /** Kotak label di ruangan, untuk memeriksa apakah dua label bertumpuk. */
  kotakLabel() { const s = this.c.scaleX; const w = (this.nama.width + 26) * s; return { x: this.x - w / 2, y: this.y - this.angkat - 175 * s, w, h: 30 * s }; }
  /** Gambar pengganti badannya selama satu sikap khusus. Null mengembalikan badan biasanya. */
  private ganti: Phaser.GameObjects.Image | null = null;
  sikap(kunci: string | null) {
    this.ganti?.destroy();
    this.ganti = null;
    if (!kunci || !this.sprite) return;
    this.ganti = this.scene.add.image(0, 0, kunci).setOrigin(SEL.kakiX / SEL.w, SEL.kakiY / SEL.h).setScale(1 / SKALA);
    this.c.addAt(this.ganti, this.c.getIndex(this.sprite) + 1);
  }
  get alfaLabel() { return this.nama.alpha; }
  lihatNama(v: boolean) { this.nama.setVisible(v); this.label.setVisible(v); }
  lihat(v: boolean) { this.tampak = v; this.c.setVisible(v); }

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
    this.c.setPosition(this.x, this.y - this.angkat).setDepth(this.duduk ? this.y + 14 : this.y);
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
    let naik = 0;
    let miring = 0;
    if (this.jalan) this.pose = null;
    if (this.duduk) frame = "duduk";
    if (this.pose && this.umur < this.pose.sampai) {
      const f = this.umur * 9;
      if (this.pose.jenis === "lambai" && !this.duduk) frame = Math.floor(f / 1.6) % 2 ? "lambai-a" : "lambai-b";
      if (this.pose.jenis === "senang" && !this.duduk) { frame = "lompat"; naik = this.tenang ? 0 : Math.abs(Math.sin(f * 0.75)) * 24; }
      if (this.pose.jenis === "senyum" && !this.duduk) frame = "lambai-a";
      if (this.pose.jenis === "ngambek" && !this.duduk) { frame = "kedip"; miring = this.tenang ? 0 : Math.sin(f * 3) * 4; }
    }
    const putar = this.umur < this.putarSampai ? (["samping-diam", "atas-diam", "samping-diam", "bawah-diam"] as const)[Math.floor((this.putarSampai - this.umur) / 0.175) % 4]! : null;
    if (putar) frame = putar;
    this.sprite.setFrame(frame).setFlipX((putar ? Math.floor((this.putarSampai - this.umur) / 0.175) % 4 === 0 : this.arah === "kiri") && frame.startsWith("samping")).setPosition(miring, -naik);
    const napas = this.tenang || this.jalan ? 0 : Math.sin(this.umur * 2.6) * 0.012;
    const s = (this.tenang ? 1 : this.pegas.perbarui(dt)) + napas;
    this.sprite.setScale((2 - s) / SKALA, s / SKALA);
    if (this.ganti) this.ganti.setFlipX(this.arah === "kiri").setScale((2 - s) / SKALA, s / SKALA).setTint(this.sprite.tintTopLeft);
    this.sprite.setAlpha(this.ganti ? 0 : 1);

    this.tangan.perbarui(dt, naik);

    if (this.balon) {
      this.balonUmur += dt;
      const t = this.balonUmur;
      // Muncul dengan pantulan kecil, lalu mengecil.
      const b = t < 0.28 ? 1 + Math.sin((t / 0.28) * Math.PI) * 0.18 - (1 - t / 0.28) * 0.8 : t > 2.3 ? Math.max(0, 1 - (t - 2.3) / 0.18) : 1;
      this.balon.setScale(this.tenang ? 1 : b);
      if (t > 2.5) { this.balon.destroy(); this.balon = null; }
    }
  }

  hancur() {
    this.antrean++;
    this.c.destroy();
    if (this.tekstur) this.scene.textures.remove(this.tekstur);
  }
}
