import Phaser from "phaser";
import type { Profile } from "../../shared/look";
import { type Gandengan, JARAK_GANDENG, type PemainPublik, type Pid, SEMUA_PID, type ServerMsg, type SlotId, WARNA_PEMAIN } from "../../shared/protocol";
import { batasi, DUNIA, geser, HIASAN, jepit, nabrak, type Objek, OBJEK, PINTU } from "../../shared/world";
import type { Barang, KeadaanBarang, Pemberian } from "../../shared/barang";
import { GEROBAK, gerobak, lebah, teksturBarang } from "../art/barang";
import * as P from "../art/perabot";
import { raster } from "../art/raster";
import { cahaya, DINDING_FOTO, HIAS, JENDELA, jendela, type Langit, langitKini, LATAR, latarLobby, PAPAN_RUANG, papanRuang, PIGURA, pigura, relTirai, TEBAL_PIGURA } from "../art/ruangan";
import { C, type Gambar } from "../art/svg";
import { audio } from "../audio";
import { type NamaSuara, SUARA } from "../audio/mix";
import { keDb } from "../audio/olah";
import type { Net } from "../net/net";
import type { Avatar } from "./avatar";
import { Dekat } from "./dekat";
import type { Kendali } from "./kendali";
import { gambarMesin, Mesin, S } from "./mesin";
import { Palka, teksturPalka } from "./palka";
import { Rombongan } from "./rombongan";

const LAJU = 235;
let nomorPajangan = 0;
const SOFA = OBJEK.find((o) => o.jenis === "sofa")!;
const kursiX = (k: SlotId) => SOFA.x + (k === 0 ? -50 : 50);

export interface OpsiLobby {
  net: Net;
  kendali: Kendali;
  tenang: boolean;
  onSiap: () => void;
  /** Objek yang bisa dipakai berubah. */ onObjek: (o: Objek | null) => void;
  /** Tiap frame, sesudah semua orang berpindah. */ onLangkah?: () => void;
  /** Orang terdekat yang bisa diajak berubah. */ onDekat: (siapa: Pid | null) => void;
}

/** Lobby hanya tahu denah dan pemain. Isi game tidak pernah disentuh dari sini. */
export class Lobby extends Phaser.Scene {
  readonly mesin = new Map<string, Mesin>();
  /** Kursi sofa yang diduduki, urut nomor pemain. */ kursi: (SlotId | null)[] = SEMUA_PID.map(() => null);
  private r!: Rombongan;
  private menang: number[] = [];
  private tunggu: (() => void)[] | null = [];
  private dekat = new Dekat(OBJEK);
  private objek: Objek | null = null;
  private orangDekat: Pid | null = null;
  private skorTeks: Phaser.GameObjects.Text[] = [];
  private skorNama: Phaser.GameObjects.Text[] = [];
  /** Papan untuk tiga orang ke atas: satu baris per orang. */ private skorRamai: Phaser.GameObjects.Container | null = null;
  private namaRuang: Phaser.GameObjects.Text | null = null;
  private jendela: Phaser.GameObjects.Image[] = [];
  private langit: Langit = langitKini();
  private debu: { o: Phaser.GameObjects.Arc; x: number; y: number; f: number }[] = [];
  private benda: { id: string; o: Phaser.GameObjects.Image }[] = [];
  /** Seluruh ruangan muat di layar, jadi kameranya diam. */ private penuh = false;
  private kamera: { x: number; y: number } | null = null;
  private umur = 0;
  private dengkur = 2;
  private mati = false;

  constructor(private o: OpsiLobby) { super("lobby"); }
  get aku(): Avatar | null { return this.r?.aku ?? null; }
  /** Orang lain pertama di room. */
  get dia(): Avatar | null { return this.r ? ([...this.r.lain.values()][0]?.a ?? null) : null; }

  create() {
    this.events.once("destroy", () => { this.mati = true; });
    void this.muat();
  }
  private async muat() {
    const g: Record<string, Gambar> = {
      ...gambarMesin(), sofa: P.sofa(), minuman: P.minuman(), cermin: P.cermin(), "papan-skor": P.papanSkor(),
      ...teksturBarang(), ...teksturPalka(), gerobak: gerobak(), "lebah-tidur": lebah("tidur"), "lebah-bangun": lebah("bangun"), "lebah-kerja": lebah("kerja"), "balon-s": P.balon(96), "balon-l": P.balon(176), "dinding-foto": pigura(), "papan-ruang": papanRuang(), "rel-tirai": relTirai(), cahaya: cahaya(),
      ...Object.fromEntries((["pagi", "sore", "malam"] as const).map((l) => [`jendela-${l}`, jendela(l)])),
      ...Object.fromEntries([...new Set(HIASAN.map((h) => h.jenis))].map((j) => [`hias-${j}`, HIAS[j]()])),
      ...Object.fromEntries([0, 1, 2, 3].map((n) => [`emote-${n}`, P.ikonEmote(n)])),
    };
    // Dinding, lantai, dan karpetnya diam, jadi cukup satu gambar besar. HP kecil memakai yang lebih ringan.
    const besar = Math.min(1.5, 4096 / LATAR.w, Math.max(1, (window.devicePixelRatio || 1) * 0.9));
    await Promise.all([...Object.entries(g).map(async ([k, v]) => { const c = await raster(v); if (!this.mati) this.textures.addCanvas(k, c); }),
      raster(latarLobby(), besar).then((c) => { if (!this.mati) this.textures.addCanvas("latar", c); })]);
    if (this.mati) return;
    this.gambarRuangan();
    this.r = new Rombongan(this, { net: this.o.net, kendali: this.o.kendali, denah: { geser, batasi, nabrak }, laju: LAJU, tenang: this.o.tenang, onBerdiri: () => { this.aturKursi(this.r.pid, null); this.o.net.kirim({ t: "duduk", kursi: null }); } });
    this.aturKamera();
    this.scale.on("resize", this.aturKamera, this);
    const antre = this.tunggu ?? [];
    this.tunggu = null;
    for (const fn of antre) fn();
    this.o.onSiap();
  }
  private siap(fn: () => void) { if (this.tunggu) this.tunggu.push(fn); else fn(); }

  /** Dipanggil tiap kali tersambung, termasuk setelah reconnect. */
  sinkron(pid: Pid, pemain: readonly (PemainPublik | null)[], g: readonly Gandengan[]) {
    this.siap(() => {
      const p = pemain[pid]!;
      this.r.masuk(pid, p);
      // Posisi lokal lebih baru daripada yang diingat server.
      this.r.kirimPosisi();
      this.aturKursi(pid, p.kursi);
      for (const s of SEMUA_PID) if (s !== pid) this.orang(s, pemain[s] ?? null);
      this.r.gandengan(g);
      this.tulisNama();
    });
  }

  profilSendiri(p: Profile) { this.siap(() => { this.r.pakai(p); this.tulisNama(); }); }

  /** Semua yang ada di room: kita dulu, lalu urut nomor pemain. */
  private warga() {
    const aku = this.r.profil ? [{ pid: this.r.pid, nama: this.r.profil.name }] : [];
    return [...aku, ...[...this.r.lain].sort(([a], [b]) => a - b).map(([pid, x]) => ({ pid, nama: x.profil.name }))];
  }
  /** Nama semua orang di papan ruangan dan di papan skor. */
  private tulisNama() {
    this.siap(() => {
      const w = this.warga();
      const [a, b] = w;
      const muat = (t: Phaser.GameObjects.Text | null | undefined, isi: string, l: number) => { if (t) t.setText(isi).setScale(1).setScale(Math.min(1, l / Math.max(1, t.width))); };
      muat(this.namaRuang, !a ? "" : !b ? a.nama : w.length === 2 ? `${a.nama} & ${b.nama}` : `${a.nama}, ${b.nama}, +${w.length - 2}`, 212);
      // Berdua: dua angka besar. Lebih dari itu: satu baris per orang, dari poin tertinggi.
      const ramai = w.length > 2;
      const poin = (pid?: Pid) => (pid === undefined ? 0 : (this.menang[pid] ?? 0));
      muat(this.skorNama[0], a?.nama ?? "", 78);
      muat(this.skorNama[1], b?.nama ?? "...", 78);
      this.skorTeks.forEach((t, i) => t.setText(String(poin(w[i]?.pid))));
      for (const t of [...this.skorNama, ...this.skorTeks]) t.setVisible(!ramai);
      this.skorRamai?.destroy();
      this.skorRamai = ramai ? this.papanRamai(w.map((x) => ({ ...x, poin: poin(x.pid) })).sort((x, y) => y.poin - x.poin)) : null;
    });
  }
  private papanRamai(baris: { pid: Pid; nama: string; poin: number }[]) {
    const o = OBJEK.find((x) => x.jenis === "skor")!;
    // Lebih dari empat orang: dua kolom, supaya hurufnya tetap terbaca dan papannya tidak membesar.
    const dua = baris.length > 4;
    const perKolom = dua ? Math.ceil(baris.length / 2) : baris.length;
    const t = Math.min(dua ? 33 : 27, 104 / perKolom);
    const c = this.add.container(o.x, o.y - 118).setDepth(o.y + 1);
    c.add(this.add.graphics().fillStyle(0x16303d).fillRoundedRect(-96, -2, 192, 116, 14).fillStyle(0x274c5e).fillRoundedRect(-92, 2, 184, 108, 11));
    baris.forEach((b, i) => {
      const y = 56 + ((i % perKolom) - (perKolom - 1) / 2) * t;
      const [kiri, kanan] = !dua ? [-78, 80] : i < perKolom ? [-80, -6] : [12, 86];
      const gaya = { fontFamily: '"Lilita One"', fontSize: `${Math.round(dua ? 18 : t * 0.72)}px`, color: C.krem, resolution: 3 };
      const nama = this.add.text(kiri + (dua ? 9 : 12), y, b.nama, gaya).setOrigin(0, 0.5);
      nama.setScale(Math.min(1, (dua ? 48 : 108) / Math.max(1, nama.width)));
      c.add([this.add.circle(kiri, y, dua ? 5 : t * 0.22, Number.parseInt(WARNA_PEMAIN[b.pid]!.slice(1), 16)).setStrokeStyle(2, 0xfff4dc), nama, this.add.text(kanan, y, String(b.poin), gaya).setOrigin(1, 0.5)]);
    });
    return c;
  }

  /** Orang lain masuk, berubah, atau pergi. */
  orang(s: Pid, p: PemainPublik | null, muncul = false) {
    this.siap(() => {
      this.r.atur(s, p, muncul);
      if (!p) this.kursi[s] = null; else { this.aturKursi(s, p.kursi); this.tempat(s, p.mesin); }
      this.tulisNama();
    });
  }
  /** Yang masuk ruangan lain tidak kelihatan di lobby. */
  tempat(s: Pid, mesin: string | null) { this.siap(() => { const a = this.avatar(s); if (a && a.tampak !== (mesin !== "kubah")) a.lihat(mesin !== "kubah"); }); }
  palka: Palka | null = null;
  /** Sudah ada dua orang di ruang rahasia. */ kubahPenuh = false;
  gerakOrang(m: Extract<ServerMsg, { t: "gerak" }>) { this.siap(() => this.r.gerak(m)); }
  avatar(s: Pid) { return this.r?.avatar(s) ?? null; }
  /** Lebah gerobak: tidur, bangun saat didekati, lalu bergumam sambil merapikan bunga. */
  private penjaga: { o: Phaser.GameObjects.Image; x: number; y: number; mood: "tidur" | "bangun" | "kerja"; kerja: number; gumam: number } | null = null;
  private perbaruiLebah(dt: number, aku: Avatar) {
    const p = this.penjaga;
    if (!p) return;
    const jarak = Math.min(...[aku, ...[...this.r.lain.values()].map((x) => x.a)].filter((a) => a.tampak).map((a) => Math.hypot(a.x - p.x, a.y - p.y)));
    const dekat = jarak < (p.mood === "tidur" ? 170 : 220);
    p.kerja = dekat ? p.kerja + dt : 0;
    const mood = !dekat ? "tidur" : p.kerja < 0.9 || p.kerja % 5 > 3.4 ? "bangun" : "kerja";
    if (mood !== p.mood) { p.mood = mood; p.o.setTexture(`lebah-${mood}`); if (mood === "bangun" && p.kerja < 0.9) audio.emit("hewan.lebah"); }
    p.gumam -= dt;
    if (mood === "kerja" && p.gumam < 0) { p.gumam = 2.6 + Math.random() * 2; audio.emit("hewan.lebah", { vol: -9 }); }
    const t = this.o.tenang ? 0 : this.umur;
    p.o.setRotation(mood === "kerja" ? Math.sin(t * 7) * 0.08 : 0).setScale(S * 0.74, S * 0.74 * (1 + Math.sin(t * (mood === "tidur" ? 1.800 : 4)) * 0.03));
  }
  barang(k: KeadaanBarang) { this.siap(() => this.r.aturBarang(k)); }
  beri(m: Pemberian) { this.siap(() => this.r.beri(m)); }
  simpan(p: Pid, b: Barang) { this.siap(() => this.r.simpan(p, b)); }
  /** Lingkari kaki orang yang akan diberi. */
  tandai(p: Pid | null) { this.siap(() => this.r.tandai(p)); }
  gandengan(g: readonly Gandengan[]) { this.siap(() => this.r.gandengan(g)); }

  aturKursi(s: Pid, k: SlotId | null) {
    this.siap(() => {
      const tadi = this.kursi[s] ?? null;
      this.kursi[s] = k;
      if (!this.avatar(s) || tadi === k) return;
      audio.emit("lobby.duduk");
      if (k !== null) this.r.taruh(s, kursiX(k), SOFA.y - 6, "bawah", true);
      else this.r.taruh(s, kursiX(tadi!), SOFA.y + SOFA.berdiri.y, "bawah", false);
    });
  }
  /** Kursi kosong yang paling dekat. */
  kursiKosong(): SlotId | null {
    const x = this.aku?.x ?? 0;
    const urut: SlotId[] = x < SOFA.x ? [0, 1] : [1, 0];
    return urut.find((k) => !this.kursi.includes(k)) ?? null;
  }

  aturSkor(menang: readonly number[]) { this.menang = [...menang]; this.tulisNama(); }

  override update(_t: number, delta: number) {
    const { aku } = this;
    if (this.tunggu || !aku) return;
    const dt = Math.min(delta, 60) / 1000;
    this.r.perbarui(dt);
    this.perbaruiMesin(dt, aku);
    this.perbaruiLebah(dt, aku);
    this.palka?.perbarui(dt, Math.hypot(aku.x - this.palka.o.x, aku.y - this.palka.o.y) < 190, this.kubahPenuh);
    this.ikutiKamera(dt);
    this.perbaruiSuasana(dt);

    const o = this.dekat.perbarui(aku.x, aku.y);
    if (o !== this.objek) { this.objek = o; this.o.onObjek(o); }
    // Sedikit lebih longgar untuk yang sudah terpilih, supaya tombolnya tidak berkedip.
    const s = aku.duduk ? null : this.r.terdekat(JARAK_GANDENG * (this.orangDekat !== null ? 1.35 : 1));
    const dekat = s !== null && this.avatar(s)?.duduk ? null : s;
    if (dekat !== this.orangDekat) { this.orangDekat = dekat; this.o.onDekat(dekat); }
    this.o.onLangkah?.();
  }

  private perbaruiMesin(dt: number, aku: Avatar) {
    let terdekat = Infinity;
    let pendengkur = 0;
    const semua = [aku, ...[...this.r.lain.values()].filter((x) => x.online && x.a.tampak).map((x) => x.a)];
    for (const m of this.mesin.values()) {
      const jarak = (a: Avatar) => Math.hypot(a.x - m.o.x, (a.y - m.o.y) * 1.25);
      const a = semua.reduce((x, y) => (jarak(y) < jarak(x) ? y : x));
      m.perbarui(dt, jarak(a) < (m.mood === "tidur" ? 190 : 235) ? a : null);
      // Tiap mesin punya dengkurannya sendiri. Yang terdengar cuma yang paling dekat.
      if (m.mood === "tidur" && jarak(aku) < terdekat) { terdekat = jarak(aku); pendengkur = Math.max(0, ["balap", "foto", "kata", "puzzle"].indexOf(m.o.id)); }
    }
    this.dengkur -= dt;
    if (this.dengkur < 0) {
      this.dengkur = 3.6;
      if (terdekat < 480) audio.emit("hewan.dengkur", { variasi: pendengkur, vol: keDb(1 - terdekat / 520) });
    }
  }

  /** Berhenti menggambar selama game lain tampil. */
  tidur(v: boolean) {
    if (this.mati) return;
    if (v) this.game.loop.sleep(); else this.game.loop.wake();
  }
  /** Kita sedang di ruangan lain. Lobby berhenti menggambar, tapi tetap mendengar kabar. */
  pergi(v: boolean) { if (this.mati) return; if (v) this.scene.sleep(); else { this.scene.wake(); this.palka?.tutup(); this.aturKamera(); } }
  private keLayar(x: number, y: number) { const c = this.cameras.main; const k = c.zoom * this.scale.zoom; return { x: (x - c.worldView.x) * k, y: (y - c.worldView.y) * k, k }; }
  /** Posisi tepat di atas papan nama mesin, dalam piksel CSS. */
  posisiMesin(id: string): { x: number; y: number } | null {
    if (this.tunggu) return null;
    if (id === "kubah" && this.palka) return this.keLayar(this.palka.o.x, this.palka.kotak().y - 46);
    const m = this.mesin.get(id);
    if (!m) return null;
    return this.keLayar(m.o.x, m.kotak().y - 62);
  }
  /** Pigura keberapa yang ada di titik layar ini. */
  piguraDi(x: number, y: number): number | null {
    if (this.tunggu) return null;
    const nol = this.keLayar(DINDING_FOTO.x - DINDING_FOTO.w / 2, DINDING_FOTO.atas);
    const [px, py] = [(x - nol.x) / nol.k, (y - nol.y) / nol.k];
    const i = PIGURA.findIndex(([a, b, w, h]) => px > a - 6 && px < a + w + 6 && py > b - 8 && py < b + h + 8);
    return i < 0 ? null : i;
  }
  /** Semua benda di layar dalam piksel CSS. Dipakai tes untuk memastikan tidak ada yang terpotong atau tertutup tombol. */
  kotakBenda() {
    const k = (id: string, x: number, y: number, w: number, h: number) => { const p = this.keLayar(x, y); return { id, x: p.x, y: p.y, w: w * p.k, h: h * p.k }; };
    return [...this.benda.map(({ id, o }) => { const b = o.getBounds(); return k(id, b.x, b.y, b.width, b.height); }), ...[...this.mesin.values(), ...(this.palka ? [this.palka] : [])].map((m) => { const b = m.kotak(); return k(m.o.id, b.x, b.y, b.w, b.h); })];
  }

  /** Isi pigura dengan foto dari photobooth. `null` berarti piguranya masih kosong. */
  pajang(foto: readonly (HTMLCanvasElement | null)[]) {
    this.siap(() => {
      for (const x of this.pajangan) { const k = x.texture.key; x.destroy(); this.textures.remove(k); }
      this.pajangan = PIGURA.flatMap(([x, y, w, h, d], i) => {
        const g = foto[i];
        this.kosong[i]?.setVisible(!g);
        if (!g) return [];
        const [iw, ih] = [w - 2 * TEBAL_PIGURA, h - 2 * TEBAL_PIGURA];
        const c = document.createElement("canvas");
        c.width = iw * 4; c.height = ih * 4;
        // Bingkainya kecil, jadi yang ditampilkan bagian atas-tengah fotonya, tempat muka biasanya berada.
        const s = Math.max(c.width / g.width, c.height / g.height);
        const k = c.getContext("2d")!;
        k.imageSmoothingQuality = "high";
        k.drawImage(g, (c.width - g.width * s) / 2, (c.height - g.height * s) * 0.3, g.width * s, g.height * s);
        const kunci = `pajangan-${nomorPajangan++}`;
        if (!this.textures.addCanvas(kunci, c)) return [];
        const p = this.diPigura(x, y, w, d, TEBAL_PIGURA + ih / 2);
        return [this.add.image(p.x, p.y, kunci).setScale(0.25).setRotation(p.r).setDepth(-14)];
      });
    });
  }
  private pajangan: Phaser.GameObjects.Image[] = [];
  private kosong: Phaser.GameObjects.Text[] = [];
  /** Titik di dalam pigura yang miring, `turun` dihitung dari sisi atasnya. */
  private diPigura(x: number, y: number, w: number, d: number, turun: number) {
    const r = (d * Math.PI) / 180;
    return { x: DINDING_FOTO.x - DINDING_FOTO.w / 2 + x + w / 2 - Math.sin(r) * turun, y: DINDING_FOTO.atas + y + Math.cos(r) * turun, r };
  }

  private aturKamera() {
    const cam = this.cameras.main;
    const dpr = 1 / this.scale.zoom;
    const { width, height } = this.scale;
    const lebar = width / dpr;
    const tinggi = height / dpr;
    // Laptop melihat seluruh ruangan sekaligus. Di HP kameranya mengikuti, supaya karakternya tetap jelas.
    this.penuh = lebar >= 900 && lebar / tinggi >= 1.2;
    const z = this.penuh ? Math.min(lebar / DUNIA.w, tinggi / DUNIA.h) : Math.max(lebar / 1600, tinggi / 1100, tinggi < 500 ? 0.7 : 0.82);
    cam.setZoom(z * dpr);
    this.kamera = null;
    this.ikutiKamera(1);
  }
  private ikutiKamera(dt: number) {
    const cam = this.cameras.main;
    const [w, h] = [this.scale.width / cam.zoom, this.scale.height / cam.zoom];
    const a = this.aku;
    // Yang lebih lebar dari ruangannya diisi terusan dinding dan lantai, sepertiga di atas dan sisanya di bawah.
    const x = w >= DUNIA.w || !a ? DUNIA.w / 2 : jepit(a.x, w / 2, DUNIA.w - w / 2);
    const y = h >= DUNIA.h ? h / 2 - (h - DUNIA.h) * 0.34 : a ? jepit(a.y - 70, h / 2, DUNIA.h - h / 2) : DUNIA.h / 2;
    const k = this.kamera ? 1 - Math.exp(-dt * 10) : 1;
    this.kamera = this.kamera ? { x: this.kamera.x + (x - this.kamera.x) * k, y: this.kamera.y + (y - this.kamera.y) * k } : { x, y };
    cam.centerOn(this.kamera.x, this.kamera.y);
  }
  /** Langit mengikuti jam laptop, dan debu halus melayang di cahaya. */
  private perbaruiSuasana(dt: number) {
    this.umur += dt;
    const l = langitKini();
    if (l !== this.langit) { this.langit = l; for (const j of this.jendela) j.setTexture(`jendela-${l}`); }
    for (const d of this.debu) d.o.setPosition(d.x + Math.sin(this.umur * 0.23 + d.f) * 46, d.y + Math.sin(this.umur * 0.17 + d.f * 2) * 26).setAlpha(0.16 + Math.sin(this.umur * 0.8 + d.f * 3) * 0.12);
  }

  private gambarRuangan() {
    const teks = (x: number, y: number, t: string, u: number, warna: string, d: number, gaya: Phaser.Types.GameObjects.Text.TextStyle = {}) => this.add.text(x, y, t, { fontFamily: '"Lilita One"', fontSize: `${u}px`, color: warna, resolution: 2.5, ...gaya }).setOrigin(0.5).setDepth(d);
    const benda = (id: string, x: number, y: number, kunci: string, d: number, asal = 0.5) => { const o = this.add.image(x, y, kunci).setScale(S).setOrigin(0.5, asal).setDepth(d); this.benda.push({ id, o }); return o; };
    const latar = this.textures.get("latar").getSourceImage();
    this.add.image(LATAR.x, LATAR.y, "latar").setOrigin(0).setScale(LATAR.w / latar.width).setDepth(-20);
    teks(PINTU.x, PINTU.y + 3, "Berdua lebih seru", 24, C.krem, -16);
    this.jendela = JENDELA.map((j, i) => benda(`jendela-${i}`, j.x, j.y + 65, `jendela-${this.langit}`, -15));
    benda("papan-ruang", PAPAN_RUANG.x, PAPAN_RUANG.y, "papan-ruang", -15);
    this.namaRuang = teks(PAPAN_RUANG.x, PAPAN_RUANG.y + 9, "", 33, C.tinta, -14);
    benda("dinding-foto", DINDING_FOTO.x, DINDING_FOTO.atas + DINDING_FOTO.h / 2, "dinding-foto", -15);
    this.kosong = PIGURA.map(([x, y, w, h, d]) => { const p = this.diPigura(x, y, w, d, h * 0.7); return teks(p.x, p.y, "Foto dulu\nyuk", 14.500, C.tinta, -14, { align: "center", lineSpacing: -3 }).setRotation(p.r); });
    // Lampu baca, lampu lantai, dan lampu studio ikut menerangi lantainya.
    const lampu = (x: number, y: number, warna: number, sx: number, sy: number, a: number) => this.add.image(x, y, "cahaya").setTint(warna).setScale(sx, sy).setAlpha(a).setDepth(-11);
    for (const h of HIASAN) {
      const g = HIAS[h.jenis]();
      benda(h.jenis, h.x, h.y, `hias-${h.jenis}`, h.y, g.kaki / g.h);
      if (h.jenis === "lampuBaca") { lampu(h.x - 40, h.y + 14, 0xffe3a1, 0.72, 0.3, 0.5); lampu(h.x - 41, h.y - 160, 0xffe3a1, 0.42, 0.42, 0.28); }
      if (h.jenis === "lampuLantai") { lampu(h.x + 40, h.y + 22, 0xffe3a1, 1.050, 0.4, 0.5); lampu(h.x, h.y - 150, 0xffe3a1, 0.62, 0.62, 0.3); }
    }
    benda("rel-tirai", PAPAN_RUANG.x + 8, 211, "rel-tirai", 447, 0);
    const ALAS: Record<string, number> = { sofa: 156 / 170, minuman: 208 / 220, gerobak: GEROBAK.kaki / GEROBAK.h, cermin: 178 / 190, "papan-skor": 238 / 250 };
    for (const o of OBJEK) {
      if (o.jenis === "mesin") {
        this.mesin.set(o.id, new Mesin(this, o, this.o.tenang, (j) => { if (`hewan.${j}` in SUARA) audio.emit(`hewan.${j}` as NamaSuara); }));
      } else if (o.jenis === "palka") this.palka = new Palka(this, o, this.o.tenang);
      else if (o.jenis !== "foto") benda(o.id, o.x, o.y, o.id, o.y, ALAS[o.id]!);
      if (o.jenis === "gerobak") {
        const [kiri, atas] = [o.x - GEROBAK.w / 2, o.y - GEROBAK.kaki];
        teks(kiri + GEROBAK.papan.x, atas + GEROBAK.papan.y, "Ambil aja", 13, C.krem, o.y + 1);
        this.penjaga = { o: this.add.image(kiri + GEROBAK.lebah.x, atas + GEROBAK.lebah.y, "lebah-tidur").setScale(S * 0.74).setOrigin(0.5, 0.74).setDepth(o.y + 1), x: o.x, y: o.y, mood: "tidur", kerja: 0, gumam: 0 };
      }
      if (o.jenis === "skor") {
        this.skorNama = [teks(o.x - 46, o.y - 98, "", 17, C.mint, o.y + 1), teks(o.x + 46, o.y - 98, "", 17, C.permen, o.y + 1)];
        this.skorTeks = [teks(o.x - 46, o.y - 72, "0", 33, C.krem, o.y + 1), teks(o.x + 46, o.y - 72, "0", 33, C.krem, o.y + 1)];
      }
    }
    if (!this.o.tenang) for (let i = 0; i < 14; i++) {
      const j = i % 2 ? JENDELA[(i >> 1) % 2]! : { x: 470, y: 480 };
      const [x, y] = [j.x + (((i * 97) % 200) - 100), j.y + 90 + ((i * 61) % 220)];
      this.debu.push({ o: this.add.circle(x, y, 2 + (i % 3) * 0.8, 0xfff4dc).setDepth(1500), x, y, f: i * 1.7 });
    }
  }
}

export function mulaiPhaser(lobby: Lobby, parent: HTMLElement): { game: Phaser.Game; hancur: () => void } {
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
  return { game, hancur: () => { pantau.disconnect(); game.destroy(true); } };
}
