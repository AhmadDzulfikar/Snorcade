import type Phaser from "phaser";
import { type Barang, barangKosong, type KeadaanBarang, type Pemberian } from "../../shared/barang";
import type { Profile } from "../../shared/look";
import { type Arah, type Gandengan, JARAK_GANDENG, type PemainPublik, type Pid, type Posisi, SEMUA_PID } from "../../shared/protocol";
import { kunciBarang } from "../art/barang";
import { WARNA } from "../art/karakter";
import { audio } from "../audio";
import { PengirimGerak, Penghalus } from "../net/haluskan";
import type { Net } from "../net/net";
import { Avatar } from "./avatar";
import type { Kendali } from "./kendali";

/** Aturan tempat berjalan. Lobby dan ruang lain punya denahnya sendiri. */
export interface DenahJalan {
  geser(x: number, y: number, dx: number, dy: number): { x: number; y: number };
  batasi(x: number, y: number): { x: number; y: number };
  nabrak(x: number, y: number): boolean;
}
export interface OrangLain { a: Avatar; halus: Penghalus; online: boolean; profil: Profile }
export interface OpsiRombongan {
  net: Net;
  kendali: Kendali;
  denah: DenahJalan;
  laju: number;
  tenang: boolean;
  /** Besar karakter dibanding di lobby. */ skala?: number;
  /** Mulai berjalan selagi duduk. */ onBerdiri: () => void;
}

/** Semua orang di satu ruangan: kita, orang lain, dan siapa menggandeng siapa. Dipakai lobby dan ruang rahasia. */
export class Rombongan {
  aku: Avatar | null = null;
  pid: Pid = 0;
  profil: Profile | null = null;
  readonly lain = new Map<Pid, OrangLain>();
  private pasang: { dari: Pid; ke: Pid; sisi: number; tadi: { x: number; y: number } }[] = [];
  private pengirim: PengirimGerak;
  private tangan: Phaser.GameObjects.Graphics;
  /** Kita dilarang berjalan, misalnya sedang naik gelembung. */ beku = false;
  /** Orang yang posisinya ditentukan ruangannya, misalnya yang sedang berdansa. */ diatur: ReadonlySet<Pid> = new Set();

  constructor(private scene: Phaser.Scene, private o: OpsiRombongan) {
    this.pengirim = new PengirimGerak((t) => o.net.kirim({ t: "gerak", ...t }));
    this.tangan = scene.add.graphics();
  }
  private get skala() { return this.o.skala ?? 1; }
  private get jarakTangan() { return 78 * this.skala; }

  masuk(pid: Pid, p: PemainPublik) {
    this.pid = pid;
    if (!this.aku) {
      this.aku = new Avatar(this.scene, this.o.tenang, this.skala);
      this.aku.onLangkah = () => audio.emit("lobby.langkah");
      this.aku.pindah(p.x, p.y, p.arah, false);
    }
    this.pakai(p.profile);
    this.pasangBarang();
  }
  pakai(p: Profile) { this.profil = p; void this.aku?.pakai(p, this.pid); }
  kirimPosisi() {
    const a = this.aku;
    if (a) this.o.net.kirim({ t: "gerak", x: Math.round(a.x), y: Math.round(a.y), arah: a.arah, jalan: false, at: Math.round(performance.now()) });
  }
  /** Orang lain masuk, berubah, atau pergi. */
  atur(pid: Pid, p: PemainPublik | null, muncul = false) {
    if (pid === this.pid) return;
    let x = this.lain.get(pid);
    if (!p) { x?.a.hancur(); this.lain.delete(pid); return; }
    const baru = !x;
    if (!x) {
      x = { a: new Avatar(this.scene, this.o.tenang, this.skala), halus: new Penghalus(), online: p.online, profil: p.profile };
      x.a.pindah(p.x, p.y, p.arah, false);
      this.lain.set(pid, x);
      audio.emit("ui.tekan");
    }
    if (muncul && !x.a.duduk) x.a.pindah(p.x, p.y, p.arah, false);
    if (baru || muncul || x.online !== p.online) x.halus.reset(p);
    x.online = p.online;
    x.profil = p.profile;
    x.a.online(p.online);
    void x.a.pakai(p.profile, pid);
    this.pasangBarang();
  }
  gerak(m: { dari: Pid; at: number; jalan: boolean } & Posisi) { this.lain.get(m.dari)?.halus.tambah(m, performance.now()); }
  avatar(pid: Pid) { return pid === this.pid ? this.aku : (this.lain.get(pid)?.a ?? null); }
  /** Duduk di satu tempat, atau berdiri di titik itu kalau `duduk` false. */
  taruh(pid: Pid, x: number, y: number, arah: Arah, duduk: boolean) {
    const a = this.avatar(pid);
    if (!a) return;
    a.duduk = duduk;
    a.pegas.tendang(-6);
    a.pindah(x, y, arah, false);
    if (!duduk) { if (pid === this.pid) this.kirimPosisi(); else this.lain.get(pid)!.halus.reset(a); }
  }

  // ---- Gandengan ----
  gandengan(daftar: readonly Gandengan[]) {
    const jadi = daftar.filter((g) => g.jadi);
    for (const p of this.pasang.filter((p) => !jadi.some((g) => g.dari === p.dari && g.ke === p.ke))) {
      audio.emit("lobby.lepas");
      this.pasang = this.pasang.filter((x) => x !== p);
      // Yang tadi diajak baru sekarang mengabarkan posisinya.
      if (p.ke === this.pid) this.kirimPosisi(); else { const x = this.lain.get(p.ke); if (x) x.halus.reset(x.a); }
    }
    for (const g of jadi) {
      if (this.pasang.some((p) => p.dari === g.dari && p.ke === g.ke)) continue;
      const [a, b] = [this.avatar(g.dari), this.avatar(g.ke)];
      if (!a || !b) continue;
      this.pasang.push({ dari: g.dari, ke: g.ke, sisi: b.x < a.x ? -1 : 1, tadi: { x: a.x, y: a.y } });
      a.jingkrak();
      b.jingkrak();
      audio.emit("lobby.gandeng");
    }
  }
  /** Yang diajak selalu dihitung dari posisi penuntun di layar ini, jadi tangannya tidak pernah lepas karena delay. */
  private tuntun(dt: number) {
    const { denah } = this.o;
    const J = this.jarakTangan;
    for (const g of this.pasang) {
      const [a, b] = [this.avatar(g.dari), this.avatar(g.ke)];
      if (!a || !b || this.diatur.has(g.dari) || this.diatur.has(g.ke)) { if (a) g.tadi = { x: a.x, y: a.y }; continue; }
      if (denah.nabrak(a.x + g.sisi * J, a.y) || denah.batasi(a.x + g.sisi * J, a.y).x !== a.x + g.sisi * J) {
        if (!denah.nabrak(a.x - g.sisi * J, a.y)) g.sisi *= -1;
      }
      const k = Math.min(1, dt * 11);
      const tx = a.x + g.sisi * J;
      // Ikut bergeser persis sebanyak penuntun, baru sisanya dihaluskan. Jadi fps rendah tidak membuat tangannya molor.
      const ikut = denah.geser(b.x, b.y, a.x - g.tadi.x, a.y - g.tadi.y);
      g.tadi = { x: a.x, y: a.y };
      const p = denah.geser(ikut.x, ikut.y, (tx - ikut.x) * k, (a.y + 1 - ikut.y) * k);
      const jauh = Math.hypot(tx - p.x, a.y - p.y);
      if (jauh > 150 * this.skala) Object.assign(p, denah.batasi(a.x + g.sisi * 40, a.y));
      b.pindah(p.x, p.y, a.jalan ? a.arah : b.arah, a.jalan || jauh > 14);
    }
  }
  private gambarTangan() {
    this.tangan.clear();
    const s = this.skala;
    for (const g of this.pasang) {
      const [p, q] = [this.avatar(g.dari), this.avatar(g.ke)];
      if (!p || !q) continue;
      const [a, b] = p.x < q.x ? [p, q] : [q, p];
      const w = (x: Avatar) => Number.parseInt(WARNA.kulit[x.kulit]!.slice(1), 16);
      const [x1, x2, y1, y2] = [a.x + 24 * s, b.x - 24 * s, a.y - 38 * s, b.y - 38 * s];
      const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2 + 9 * s];
      this.tangan.setDepth(Math.max(a.y, b.y) + 0.5);
      for (const [tebal, tinta] of [[17 * s, true], [9 * s, false]] as const) {
        this.tangan.lineStyle(tebal, tinta ? 0x16303d : w(a)).lineBetween(x1, y1, mx, my);
        this.tangan.lineStyle(tebal, tinta ? 0x16303d : w(b)).lineBetween(x2, y2, mx, my);
        this.tangan.fillStyle(tinta ? 0x16303d : w(a)).fillCircle(mx, my, tebal * 0.62).fillCircle(x1, y1, tebal / 2).fillStyle(tinta ? 0x16303d : w(b)).fillCircle(x2, y2, tebal / 2);
      }
    }
  }
  /** Teman gandengan orang ini, dan di sisi mana dia berada (-1 kiri, 1 kanan). */
  teman(pid: Pid): { pid: Pid; sisi: number } | null {
    const g = this.pasang.find((p) => p.dari === pid || p.ke === pid);
    if (!g) return null;
    const t = g.dari === pid ? g.ke : g.dari;
    const [a, b] = [this.avatar(pid), this.avatar(t)];
    return { pid: t, sisi: a && b && b.x < a.x ? -1 : 1 };
  }

  // ---- Barang di tangan ----
  private barang: KeadaanBarang = barangKosong();
  aturBarang(k: KeadaanBarang) { this.barang = k; this.pasangBarang(); }
  private pasangBarang() { for (const p of SEMUA_PID) { const a = this.avatar(p); if (!a) continue; a.tangan.pegang(this.barang.pegang[p] ?? null); const t = this.barang.tawaran.find((x) => x.ke === p); a.tangan.tawari(t ? (this.barang.pegang[t.dari] ?? null) : null); } }
  /** Yang menawari mengulurkan tangan ke arah penerimanya. */
  private perbaruiTawaran() {
    for (const p of [this.pid, ...this.lain.keys()]) {
      const t = this.barang.tawaran.find((x) => x.dari === p);
      const [a, b] = [this.avatar(p)!, t ? this.avatar(t.ke) : null];
      if (!b) { a.tangan.ulurkan(null); continue; }
      const j = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      a.tangan.ulurkan({ x: (b.x - a.x) / j, y: (b.y - a.y) / j });
    }
  }
  /** Barangnya melayang dari tangan ke tangan, lalu penerimanya bereaksi. */
  beri(m: Pemberian) {
    const [a, b] = [this.avatar(m.dari), this.avatar(m.ke)];
    if (!a || !b) return;
    const terbang = (barang: Barang, dari: Avatar, ke: Avatar, tiba: () => void) => {
      const [p, q] = [dari.tangan.titik(), ke.tangan.titik()];
      const o = this.scene.add.image(p.x, p.y, kunciBarang(barang)).setScale(0.4 * this.skala).setDepth(5000);
      ke.tangan.tungguMendarat(0.42);
      const jalan = { t: 0 };
      this.scene.tweens.add({ targets: jalan, t: 1, duration: this.o.tenang ? 60 : 420, ease: "Sine.inOut", onUpdate: () => o.setPosition(p.x + (q.x - p.x) * jalan.t, p.y + (q.y - p.y) * jalan.t - Math.sin(jalan.t * Math.PI) * 60).setRotation(Math.sin(jalan.t * Math.PI) * 0.5), onComplete: () => { o.destroy(); if (ke.c.scene) tiba(); } });
    };
    terbang(m.barang, a, b, () => { b.tangan.terima(m.barang); audio.emit(m.barang === "minuman" ? "lobby.minum" : m.barang === "buket" ? "barang.buket" : "barang.terima"); });
    if (m.tukar) { const { tukar } = m; terbang(tukar, b, a, () => a.tangan.terima(tukar)); }
  }
  simpan(pid: Pid, b: Barang) { this.avatar(pid)?.tangan.simpan(b); audio.emit("barang.simpan"); }
  /** Lingkaran tipis di kaki orang yang akan diberi. */
  private lingkaran: Phaser.GameObjects.Ellipse | null = null;
  tandai(pid: Pid | null) {
    const a = pid === null ? null : this.avatar(pid);
    this.lingkaran ??= this.scene.add.ellipse(0, 0, 84 * this.skala, 28 * this.skala).setStrokeStyle(4, 0xf6b73c);
    this.lingkaran.setVisible(a !== null);
    if (a) this.lingkaran.setPosition(a.x, a.y + 1).setDepth(a.y - 1);
  }

  /** Orang lain yang paling cocok diajak: dekat, dan searah hadapan kita. */
  terdekat(batas = JARAK_GANDENG * this.skala): Pid | null {
    const { aku } = this;
    if (!aku) return null;
    const hadap = { kiri: [-1, 0], kanan: [1, 0], atas: [0, -1], bawah: [0, 1] }[aku.arah] as [number, number];
    let pilih: Pid | null = null;
    let nilai = Infinity;
    for (const [pid, { a, online }] of this.lain) {
      if (!online || !a.tampak) continue;
      const [dx, dy] = [a.x - aku.x, a.y - aku.y];
      const j = Math.hypot(dx, dy);
      if (j > batas) continue;
      const n = j * (1.3 - 0.5 * ((dx * hadap[0] + dy * hadap[1]) / (j || 1)));
      if (n < nilai) { nilai = n; pilih = pid; }
    }
    return pilih;
  }

  /** Satu langkah untuk semua orang. Dipanggil tiap frame oleh ruangannya. */
  perbarui(dt: number) {
    const { aku } = this;
    if (!aku) return;
    const v = this.beku ? { x: 0, y: 0 } : this.o.kendali.vektor();
    const jalan = Math.hypot(v.x, v.y) > 0.05;
    const dituntun = this.pasang.some((p) => p.ke === this.pid);
    if (jalan && aku.duduk) this.o.onBerdiri();
    if (!dituntun && !aku.duduk && !this.beku) {
      let { arah } = aku;
      if (jalan) arah = Math.abs(v.x) > Math.abs(v.y) * 0.9 ? (v.x < 0 ? "kiri" : "kanan") : v.y < 0 ? "atas" : "bawah";
      // Titik awal dikirim sebelum bergeser, supaya gerakan di layar orang lain mulai dari tempat yang benar.
      this.pengirim.perbarui({ x: aku.x, y: aku.y, arah }, jalan, performance.now());
      const p = jalan ? this.o.denah.geser(aku.x, aku.y, v.x * this.o.laju * dt, v.y * this.o.laju * dt) : aku;
      aku.pindah(p.x, p.y, arah, jalan);
    }
    for (const [pid, { a, halus }] of this.lain) {
      if (a.duduk || this.diatur.has(pid) || this.pasang.some((p) => p.ke === pid)) continue;
      const p = halus.ambil(performance.now());
      if (p) a.pindah(p.x, p.y, p.arah, p.jalan);
    }
    this.tuntun(dt);
    for (const pid of [this.pid, ...this.lain.keys()]) { const a = this.avatar(pid)!; a.tangan.sisiTeman = this.teman(pid)?.sisi ?? 0; }
    this.perbaruiTawaran();
    aku.perbarui(dt);
    for (const { a } of this.lain.values()) a.perbarui(dt);
    this.pisahkanLabel(dt);
    this.gambarTangan();
  }
  /** Tiga orang ke atas: label yang bertumpuk mengalah kepada yang lebih dekat ke kita. */
  private pisahkanLabel(dt: number) {
    const { aku } = this;
    if (!aku) return;
    const semua = [aku, ...[...this.lain.values()].map((x) => x.a).filter((a) => a.tampak).sort((a, b) => Math.hypot(a.x - aku.x, a.y - aku.y) - Math.hypot(b.x - aku.x, b.y - aku.y))];
    const dipakai: ReturnType<Avatar["kotakLabel"]>[] = [];
    for (const a of semua) {
      const k = a.kotakLabel();
      const kena = semua.length > 2 && dipakai.some((d) => k.x < d.x + d.w && d.x < k.x + k.w && k.y < d.y + d.h && d.y < k.y + k.h);
      if (!kena) dipakai.push(k);
      a.redupNama(kena ? 0 : 1, dt);
    }
  }
  hancur() { this.aku?.hancur(); for (const { a } of this.lain.values()) a.hancur(); this.lain.clear(); this.tangan.destroy(); }
}
