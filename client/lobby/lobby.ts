import Phaser from "phaser";
import type { Arah, PemainPublik, SlotId } from "../../shared/protocol";
import { DUNIA, geser, OBJEK } from "../../shared/world";
import { suara } from "../audio";
import { PengirimGerak, Penghalus } from "../net/haluskan";
import type { Net } from "../net/net";
import { Avatar } from "./avatar";
import type { Kendali } from "./kendali";

const LAJU = 235;
export interface OpsiLobby { parent: HTMLElement; net: Net; kendali: Kendali; tenang: boolean }

/** Lobby hanya tahu denah dan pemain. Isi game tidak pernah disentuh dari sini. */
export class Lobby extends Phaser.Scene {
  aku: Avatar | null = null;
  dia: Avatar | null = null;
  private slot: SlotId = 0;
  private diaOnline = false;
  private halus = new Penghalus();
  private pengirim: PengirimGerak;
  private tunggu: (() => void)[] | null = [];

  constructor(private o: OpsiLobby) {
    super("lobby");
    this.pengirim = new PengirimGerak((t) => o.net.kirim({ t: "gerak", ...t }));
  }

  create() {
    this.gambarRuangan();
    this.aturKamera();
    this.scale.on("resize", this.aturKamera, this);
    const antre = this.tunggu ?? [];
    this.tunggu = null;
    for (const fn of antre) fn();
  }

  /** Jalankan setelah scene siap. */
  private siap(fn: () => void) { if (this.tunggu) this.tunggu.push(fn); else fn(); }

  /** Dipanggil tiap kali tersambung, termasuk setelah reconnect. */
  sinkron(slot: SlotId, pemain: [PemainPublik | null, PemainPublik | null]) {
    this.siap(() => {
      this.slot = slot;
      const p = pemain[slot]!;
      if (!this.aku) {
        this.aku = new Avatar(this, this.o.tenang);
        this.aku.onLangkah = () => suara.langkah();
        this.aku.pindah(p.x, p.y, p.arah, false);
        this.cameras.main.startFollow(this.aku.c, false, 0.16, 0.16, 0, 60);
        this.cameras.main.centerOn(p.x, p.y);
      }
      // Posisi lokal lebih baru daripada yang diingat server.
      this.o.net.kirim({ t: "gerak", x: this.aku.x, y: this.aku.y, arah: this.aku.arah, jalan: false, at: Math.round(performance.now()) });
      void this.aku.pakai(p.profile);
      this.pasangan(pemain[slot === 0 ? 1 : 0]);
    });
  }

  pasangan(p: PemainPublik | null) {
    this.siap(() => {
      if (!p) { this.dia?.hancur(); this.dia = null; return; }
      const baru = !this.dia;
      if (!this.dia) {
        this.dia = new Avatar(this, this.o.tenang);
        this.dia.pindah(p.x, p.y, p.arah, false);
        suara.pop();
      }
      if (baru || this.diaOnline !== p.online) this.halus.reset(p);
      this.diaOnline = p.online;
      this.dia.online(p.online);
      void this.dia.pakai(p.profile);
    });
  }

  gerakPasangan(m: { x: number; y: number; arah: Arah; jalan: boolean; at: number; dari: SlotId }) {
    if (m.dari !== this.slot) this.halus.tambah(m, performance.now());
  }

  override update(_t: number, delta: number) {
    const dt = Math.min(delta, 60) / 1000;
    const aku = this.aku;
    if (aku) {
      const v = this.o.kendali.vektor();
      const jalan = Math.hypot(v.x, v.y) > 0.05;
      let arah = aku.arah;
      if (jalan) arah = Math.abs(v.x) > Math.abs(v.y) * 0.9 ? (v.x < 0 ? "kiri" : "kanan") : v.y < 0 ? "atas" : "bawah";
      // Titik awal dikirim sebelum bergeser, supaya gerakan di layar pasangan mulai dari tempat yang benar.
      this.pengirim.perbarui({ x: aku.x, y: aku.y, arah }, jalan, performance.now());
      const p = jalan ? geser(aku.x, aku.y, v.x * LAJU * dt, v.y * LAJU * dt) : aku;
      aku.pindah(p.x, p.y, arah, jalan);
      aku.perbarui(dt);
    }
    if (this.dia) {
      const p = this.halus.ambil(performance.now());
      if (p) this.dia.pindah(p.x, p.y, p.arah, p.jalan);
      this.dia.perbarui(dt);
    }
  }

  private aturKamera() {
    const cam = this.cameras.main;
    const dpr = 1 / this.scale.zoom;
    const { width, height } = this.scale;
    const z = Phaser.Math.Clamp(Math.max(width / dpr / 1450, height / dpr / 900), 0.82, 1.6);
    cam.setZoom(z * dpr).setBounds(0, 0, DUNIA.w, DUNIA.h);
  }

  private gambarRuangan() {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0x274c5e).fillRect(0, 0, DUNIA.w, DUNIA.h);
    g.fillStyle(0xfff4dc).fillRect(0, 0, DUNIA.w, DUNIA.dinding);
    g.fillStyle(0x16303d).fillRect(0, DUNIA.dinding - 4, DUNIA.w, 8);
    for (const o of OBJEK) {
      const w = o.alas?.w ?? 180;
      this.add.rectangle(o.x, o.y, w, 110, o.jenis === "mesin" ? 0x8fd3b6 : 0xf6b73c).setOrigin(0.5, 1).setStrokeStyle(4, 0x16303d).setDepth(o.y);
    }
  }
}

export function mulaiPhaser(lobby: Lobby, parent: HTMLElement): { hancur: () => void } {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ukuran = () => ({ width: Math.round(parent.clientWidth * dpr), height: Math.round(parent.clientHeight * dpr) });
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent, backgroundColor: "#274C5E", scene: lobby, banner: false,
    scale: { mode: Phaser.Scale.NONE, zoom: 1 / dpr, ...ukuran() },
    audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    render: { antialias: true, powerPreference: "default" }, autoFocus: false,
  });
  const pantau = new ResizeObserver(() => { const u = ukuran(); if (u.width && u.height) game.scale.resize(u.width, u.height); });
  pantau.observe(parent);
  return { hancur: () => { pantau.disconnect(); game.destroy(true); } };
}
