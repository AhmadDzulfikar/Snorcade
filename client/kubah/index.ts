import type Phaser from "phaser";
import type { Barang } from "../../shared/barang";
import { bunga } from "../../shared/barang";
import { acakDari } from "../../shared/balap/supir";
import { type AksiKubah, type KejadianKubah, type Kubah, dudukMeja, kubahRamai, LANGKAH_DANSA, terbuka } from "../../shared/kubah/aturan";
import { type Benda, DUDUK, type IdBenda, type TempatDuduk, UCAPAN } from "../../shared/kubah/denah";
import { HARAPAN_MAKS, LAGU, MAKANAN, MINUMAN, PESAN_MAKS, TUMPUKAN } from "../../shared/kubah/menu";
import type { Pid } from "../../shared/protocol";
import { koin } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { RESEP_KUBAH } from "../audio/resep/kubah";
import type { Kendali } from "../lobby/kendali";
import type { Net } from "../net/net";
import { h } from "../ui/dom";
import type { Hud } from "../ui/hud";
import { sebutkan, type Warga } from "../warga";
import { KARTU } from "./kartu";
import { Orkestra } from "./orkestra";
import { LUKISAN, PanggungKubah } from "./panggung";
import { kertasPesan, polaroid, unduhPng } from "./polaroid";
import { makanan, minuman } from "./seni/makanan";
import { buntal } from "./seni/warga";
import "./kubah.css";

audio.daftarkan("kubah", RESEP_KUBAH);

export interface OpsiKubah {
  phaser: Phaser.Game;
  induk: HTMLElement;
  net: Net;
  kendali: Kendali;
  warga: Warga;
  hud: Hud;
  room: string;
  tenang: boolean;
  /** Baru lewat pintu, jadi turun naik gelembung. Setelah refresh langsung di tempatnya. */ lewatPintu: boolean;
  barang: () => Barang | null;
  onDekat: (p: Pid | null) => void;
  onPajang: (id: string, g: HTMLCanvasElement) => void;
  /** Sudah naik lagi ke lobby. */ onTutup: () => void;
}
const AKSI: Record<IdBenda, string> = { meja: "Duduk", panggung: "Lagu", bangku: "Duduk", botol: "Tulis", harapan: "Harapan", dansa: "Dansa", periskop: "Putar", kamera: "Foto", kartu: "Kartu", palka: "Keluar", kami: "Lihat", lukisan0: "Lihat", lukisan1: "Lihat", lukisan2: "Lihat" };
/** Kelonggaran irama dansa ke dua arah. */
const TOLERANSI = 0.18;
const KIRI_BAWAH_ATAS_KANAN = ["ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight"];
const WASD = ["KeyA", "KeyS", "KeyW", "KeyD"];
interface InfoKami { foto: { w: number; h: number } | null; tanggal: string }

/** Kunjungan ke Kubah Laut, dari pintu dibuka sampai naik lagi. */
export class KubahLaut {
  readonly panggung: PanggungKubah;
  private orkestra = new Orkestra();
  private k: Kubah | null = null;
  private benda: Benda | null = null;
  private lapis = h("div", { class: "kubah" });
  private bar = h("div", { class: "barMeja", hidden: true });
  private kartuEl = h("div", { class: "kartuNgobrol", hidden: true });
  private tanya = h("div", { class: "tanyaKubah", hidden: true });
  private panah = h("div", { class: "panahDansa", hidden: true }, ...(["l", "b", "a", "r"] as const).map((g, i) => { const b = h("button", { "aria-label": ["Kiri", "Bawah", "Atas", "Kanan"][i]!, onpointerdown: (e: Event) => { e.preventDefault(); this.tekanPanah(i); } }, "←↓↑→"[i]!); b.style.gridArea = g; return b; }));
  private dialog: { el: HTMLElement; id: string; tutup: () => void } | null = null;
  private lepas: (() => void)[] = [];
  private batal = new AbortController();
  private fotoUrl: string | null = null;
  private fotoAda = false;
  private mati = false;
  private laut: ReturnType<typeof audio.loop> = null;
  private pudar = 0;
  private antreBotol: string[] = [];
  private suratMasuk: { teks: string; dari: number } | null = null;
  /** Kursi orang terdekat yang bisa diajak. */ private terdekat: number | null = null;
  /** Bisikan pelayan hanya sekali tiap mendekat. */ private sudahDibisiki = false;
  private jamBuka = 0;
  siap: Promise<void>;

  constructor(private o: OpsiKubah) {
    this.panggung = new PanggungKubah({
      net: o.net, kendali: o.kendali, tenang: o.tenang, orkestra: this.orkestra, aku: o.warga.kamu, onDekat: (p) => { this.terdekat = p === null ? null : this.pid().indexOf(p); o.onDekat(p); this.tampilAksi(); },
      onBenda: (b) => { this.benda = b; if (b?.id !== "meja") this.sudahDibisiki = false; this.tampilAksi(); }, onBerdiri: () => { if (!this.k?.dansa) this.aksi({ j: "duduk", di: null }); },
    });
    this.lapis.append(this.bar, this.kartuEl, this.tanya, this.panah);
    o.induk.append(this.lapis);
    o.induk.classList.add("diKubah");
    const s = { signal: this.batal.signal };
    this.lepas.push(o.net.on("game", (m) => this.pesan(m.tipe, m.isi)), o.net.on("pemain", () => this.segarkan()), () => this.batal.abort());
    o.induk.addEventListener("click", this.klik, s);
    o.induk.addEventListener("pointermove", (e) => { this.bangun(); if (e.pointerType === "mouse") o.induk.classList.toggle("tunjuk", !this.dialog && this.dariKanvas(e) && this.panggung.di(e.clientX, e.clientY) !== null); }, s);
    addEventListener("keydown", (e) => this.tombol(e), { ...s, capture: true });
    this.jamBuka = window.setInterval(() => this.tik(), 30);
    o.net.kirim({ t: "game", tipe: "minta", isi: {} });
    this.siap = this.buka();
  }
  private async buka() {
    const { o } = this;
    o.phaser.scene.add("kubah", this.panggung, true);
    const [ok, foto] = await Promise.all([this.panggung.muat(), this.ambilFoto(), this.orkestra.muat().catch(() => {}), document.fonts.load('800 19px "Nunito"').catch(() => {})]);
    if (!ok || this.mati) return;
    this.panggung.bangun(foto);
    this.lepas.push(audio.siapkanBank("kubah", Object.keys(RESEP_KUBAH) as (keyof typeof RESEP_KUBAH)[]));
    this.laut = audio.loop("kubah.laut");
    this.laut?.atur(0);
    // Keadaan yang datang selagi gambarnya dimuat baru dipasang sekarang.
    const k = this.k;
    this.k = null;
    if (k) this.terima(k);
    if (o.lewatPintu) this.panggung.gelembungTurun(o.warga.kamu);
    void this.info.then((i) => { const n = hariKe(i?.tanggal ?? ""); if (n !== null && !this.mati) this.panggung.ukir(`Hari ke-${n.toLocaleString("id-ID")}`); });
    this.bangun();
  }

  // ---- Foto pribadi ----
  private info: Promise<InfoKami | null> = Promise.resolve(null);
  private terimaTiket: ((t: string) => void) | null = null;
  private tiketDatang = new Promise<string>((ok) => { this.terimaTiket = ok; });
  /** Tiket dari server ditukar dengan cookie, lalu fotonya diambil. Pemain tidak perlu mengetik apa pun. */
  private async ambilFoto(): Promise<HTMLCanvasElement | null> {
    const o = { signal: this.batal.signal };
    try {
      this.o.net.kirim({ t: "game", tipe: "tiket", isi: {} });
      const tiket = await Promise.race([this.tiketDatang, new Promise<null>((ok) => setTimeout(() => ok(null), 6_000))]);
      if (!tiket) return null;
      const r = await fetch(`/api/kubah/masuk?room=${this.o.room}`, { ...o, method: "POST", headers: { "X-Kd-Tiket": tiket } });
      if (!r.ok) return null;
      this.info = fetch("/rahasia/info", o).then((x) => (x.ok ? (x.json() as Promise<InfoKami>) : null)).catch(() => null);
      const info = await this.info;
      if (!info?.foto) return null;
      const f = await fetch("/rahasia/foto", o);
      if (!f.ok) return null;
      this.fotoUrl = URL.createObjectURL(await f.blob());
      const i = new Image();
      await new Promise((ok, gagal) => { i.onload = ok; i.onerror = gagal; i.src = this.fotoUrl!; });
      const c = document.createElement("canvas");
      const s = Math.min(1, 900 / Math.max(i.naturalWidth, i.naturalHeight));
      c.width = Math.round(i.naturalWidth * s); c.height = Math.round(i.naturalHeight * s);
      c.getContext("2d")!.drawImage(i, 0, 0, c.width, c.height);
      this.fotoAda = true;
      return c;
    } catch { return null; }
  }

  /** Sedang ada dialog, jadi tombol lobby seperti emote tidak boleh ikut jalan. */
  get sibukMengetik() { return this.dialog !== null || this.k?.dansa !== null && this.k !== null; }
  /** Barang di tangan berubah, jadi tombol "Taruh bunga" ikut berubah. */
  segarkanBarang() { if (this.k) this.tampil(); }

  // ---- Pesan dari server ----
  private get aku(): number { return this.o.warga.kursi("kubah"); }
  /** Tiga orang ke atas: mejanya tetap untuk berdua, dan mengajak dansa atau melempar botol menyebut orangnya. */
  private get ramai() { return this.k !== null && kubahRamai(this.k); }
  /** Lawan bicara kita sekarang: pasangan dansa, teman semeja, atau satu-satunya orang lain. -1 kalau tidak ada. */
  private get dia(): number {
    const { k } = this;
    if (!k) return -1;
    if (k.dansa) return k.dansa.orang.find((s) => s !== this.aku) ?? -1;
    const meja = dudukMeja(k);
    if (this.ramai) return meja.includes(this.aku) ? (meja.find((s) => s !== this.aku) ?? -1) : -1;
    return k.orang.findIndex((o, s) => o !== null && s !== this.aku);
  }
  private get adaDia() { return this.k?.orang[this.dia]?.online === true; }
  private namaDi(s: number) { const p = this.pid()[s]; return p === null || p === undefined ? "Dia" : this.o.warga.nama(p); }
  private get namaDia() { return this.namaDi(this.dia); }
  private get namaku() { return this.o.warga.nama(this.o.warga.kamu); }
  private aksi(a: AksiKubah) { this.o.net.kirim({ t: "game", tipe: "aksi", isi: a }); }
  private pesan(tipe: string, isi: unknown) {
    if (tipe === "tiket") this.terimaTiket?.((isi as { tiket: string }).tiket);
    else if (tipe === "keadaan") this.terima(isi as Kubah);
    else if (tipe === "jadi") this.kejadian(isi as KejadianKubah);
  }
  private segarkan() { if (this.k) { this.panggung.terima(this.k, this.pid(), (p) => this.o.warga.di(p)); this.tampil(); } }
  private pid(): (Pid | null)[] { return this.o.warga.sesi.get("kubah")?.pemain ?? []; }
  private terima(k: Kubah) {
    const lama = this.k;
    this.k = k;
    this.panggung.terima(k, this.pid(), (p) => this.o.warga.di(p));
    this.aturLagu(k, lama);
    if (!this.ramai && !lama?.orang[this.dia]?.online && this.adaDia) for (const t of this.antreBotol.splice(0)) this.aksi({ j: "botol", teks: t });
    const duduk = k.orang[this.aku]?.duduk ?? null;
    const tadi = lama?.orang[this.aku]?.duduk ?? null;
    if (duduk !== tadi) { audio.emit("lobby.duduk"); this.aturSender(duduk?.startsWith("bangku") ?? false); if (duduk?.startsWith("meja") && !k.meja.pesan[this.aku]) this.bukaMenu(); }
    if (this.dialog?.id === "menu") this.perbaruiMenu();
    this.tampil();
  }
  private kejadian(e: KejadianKubah) {
    const p = this.panggung;
    switch (e.j) {
      case "suap": return p.suap(e.s, null);
      case "disuapin": return p.suap(e.ke, e.dari);
      case "angkatGelas": return p.angkatGelas(e.s);
      case "cheers": return p.cheers();
      case "samaan": return void setTimeout(() => this.o.hud.beritahu("Wah, samaan!"), 3_300);
      case "bunga": audio.emit("barang.terima"); return;
      case "solo": return e.hewan === 0 && e.kali >= 5 ? this.orkestra.kilat() : this.orkestra.majukan((["biola", "cello", "harpa", "triangle"] as const)[e.hewan]!);
      case "sambung": if (e.hadiah) p.hadiahDansa(e.hadiah, e.di, e.paus); return;
      case "terinjak": return p.terinjak(e.di);
      case "dansaSelesai": return;
      case "botol": this.suratMasuk = { teks: e.teks, dari: e.dari }; return p.botol(e.dari, this.aku, true);
      case "botolLewat": return p.botol(e.dari, e.ke, false);
      case "botolBalik": return this.o.hud.beritahu("Botolnya balik lagi. Dia lagi nggak di sini");
      case "harapan": return p.harapan(e.dari, e.teks);
      case "mekar": { const s = e.sampai - this.o.net.serverNow(); setTimeout(() => { if (!this.mati) p.mekar(10); }, Math.max(0, s - 10_000)); return; }
      case "foto": return this.hitungFoto(e.saat);
      case "ucap": return e.f === 0 ? this.mulaiUcap(e.s) : e.f === 1 ? void this.lengkapiUcap(e.s) : this.tutupUcap(e.s);
      case "ucapBareng": return p.ucapBareng();
    }
  }

  // ---- Ucapan di depan foto ----
  private ucapan = new Map<number, { el: HTMLElement; terlihat: HTMLElement; sisa: HTMLElement; mulai: number; huruf: number; lengkap: number | null }>();
  private mulaiUcap(s: number) {
    this.tutupUcap(s);
    this.panggung.ucapMulai(s);
    const [terlihat, sisa] = [h("span", {}), h("i", { "aria-hidden": "true" }, UCAPAN)];
    const el = h("div", { class: "ucapKubah", role: "status", "aria-label": UCAPAN }, h("p", {}, terlihat, sisa));
    this.lapis.append(el);
    this.ucapan.set(s, { el, terlihat, sisa, mulai: performance.now() + 450, huruf: 0, lengkap: null });
    this.perbaruiUcap();
  }
  private lengkapiUcap(s: number) { const u = this.ucapan.get(s); if (u) { u.mulai = -Infinity; this.perbaruiUcap(); } }
  private tutupUcap(s: number) { const u = this.ucapan.get(s); if (!u) return; u.el.remove(); this.ucapan.delete(s); this.panggung.ucapSelesai(s); }
  /** Sekitar 35 huruf per detik, lalu bertahan 4 detik. Huruf yang belum muncul sudah punya tempat, jadi balonnya tidak berubah ukuran. */
  private perbaruiUcap() {
    const now = performance.now();
    /** Tinggi yang sudah terpakai di tiap sisi foto, supaya balonnya bersusun ke atas. */
    const terpakai = new Map<number, number>();
    const rapat = this.ucapan.size > 2;
    for (const [s, u] of this.ucapan) {
      u.el.classList.toggle("rapat", rapat);
      if ((u.lengkap !== null && now - u.lengkap > 4_000) || (s === this.aku && this.panggung.ucapDitinggal(s)) || !this.k?.orang[s]) {
        if (s === this.aku && u.lengkap === null) this.aksi({ j: "ucap", f: 2 });
        this.tutupUcap(s);
        continue;
      }
      const n = Math.min(UCAPAN.length, Math.max(0, Math.floor((now - u.mulai) * 0.035)));
      if (n !== u.huruf) {
        // Gumaman lembut, satu suku kata kira-kira tiap tiga huruf.
        if (Math.floor(n / 3) !== Math.floor(u.huruf / 3) && n < UCAPAN.length && /\w/.test(UCAPAN[n]!)) audio.emit("kubah.gumam", { nada: (s % 2 ? 1.25 : 1) * (0.92 + Math.random() * 0.2) });
        u.huruf = n;
        u.terlihat.textContent = UCAPAN.slice(0, n);
        u.sisa.textContent = UCAPAN.slice(n);
        if (n === UCAPAN.length) u.lengkap = now;
      }
      const l = this.panggung.letakUcap(s);
      u.el.hidden = l === null;
      if (!l) continue;
      // Di samping foto. Kalau layarnya terlalu sempit, turun ke bawah kakinya.
      const ruang = l.sisi < 0 ? l.foto.kiri - 16 : innerWidth - l.foto.kanan - 16;
      u.el.style.maxWidth = rapat ? `${Math.max(180, Math.min(560, ruang - 4))}px` : "";
      const [w, t] = [u.el.offsetWidth, u.el.offsetHeight];
      const muat = ruang >= w;
      const x = muat ? (l.sisi < 0 ? Math.min(l.foto.kiri - 8 - w, l.x - w * 0.42) : Math.max(l.foto.kanan + 8, l.x - w * 0.58)) : l.x - w / 2;
      // Sudah mentok di atas layar: yang berikutnya di bawah kaki, tetap di samping foto.
      const atas = muat && l.atas - t - 16 - (terpakai.get(l.sisi) ?? 0) >= 8;
      const kunci = atas ? l.sisi : muat ? l.sisi * 2 : 0;
      const naik = terpakai.get(kunci) ?? 0;
      terpakai.set(kunci, naik + t + 8);
      const y = atas || (muat && !rapat) ? l.atas - t - 16 - naik : (muat ? l.bawah + 12 : Math.max(l.foto.bawah + 10, l.bawah + 12)) + naik;
      u.el.classList.toggle("bawah", !muat || (rapat && !atas));
      u.el.style.transform = `translate(${Math.max(8, Math.min(innerWidth - w - 8, x)).toFixed(1)}px, ${Math.max(8, y).toFixed(1)}px)`;
    }
  }

  // ---- Musik ----
  private laguKini = "";
  private aturLagu(k: Kubah, lama: Kubah | null) {
    if (k.dansa?.mulaiAt !== lama?.dansa?.mulaiAt) { this.dansa = null; if (k.dansa) this.mulaiDansa(k); }
    // Musiknya satu untuk semua orang: waltz selama masih ada yang berdansa, lalu balik ke lagu sebelumnya.
    const mau = k.waltz !== null ? `waltz ${k.waltz}` : k.lagu ? `${k.lagu.n} ${k.lagu.mulaiAt}` : "";
    if (mau === this.laguKini) return;
    this.laguKini = mau;
    const dalam = (t: number) => (t - this.o.net.serverNow()) / 1000;
    if (k.waltz !== null) this.orkestra.mainkan(0, dalam(k.waltz));
    else if (k.lagu) this.orkestra.mainkan(k.lagu.n, dalam(k.lagu.mulaiAt)); else this.orkestra.berhenti();
  }

  // ---- Dansa ----
  /** Jam audio dan jam server disamakan sekali di awal. Sesudah itu iramanya hanya memakai jam audio. */
  private dansa: { nol: number; jeda: number; arah: number[]; dinilai: Set<number> } | null = null;
  private jamDansa() { const c = audio.ctx as AudioContext | null; return c && audio.jalan ? c.currentTime - (c.outputLatency || c.baseLatency || 0) : performance.now() / 1000; }
  private mulaiDansa(k: Kubah) {
    const d = k.dansa!;
    const acak = acakDari(d.seed);
    let lalu = -1;
    const arah = Array.from({ length: LANGKAH_DANSA }, () => { let a = Math.floor(acak() * 4); if (a === lalu) a = (a + 1 + Math.floor(acak() * 3)) % 4; lalu = a; return a; });
    const c = audio.ctx as AudioContext | null;
    const kini = c && audio.jalan ? c.currentTime : performance.now() / 1000;
    // Satu langkah tiap awal bar waltz.
    this.dansa = { nol: kini + (d.mulaiAt - this.o.net.serverNow()) / 1000, jeda: (this.orkestra.partitur(0)?.ketuk ?? 0.4) * 3, arah, dinilai: new Set() };
    this.tutupDialog();
    this.o.hud.beritahu(d.santai ? "Dansa santai. Nikmatin aja" : "Ikuti jejaknya pakai panah");
  }
  private perbaruiDansa() {
    const [x, d] = [this.dansa, this.k?.dansa];
    if (!x || !d) return;
    const t = this.jamDansa() - x.nol;
    if (t > (LANGKAH_DANSA + 1.5) * x.jeda) { if (d.orang[0] === this.aku || !this.adaDia) this.aksi({ j: "berhentiDansa" }); this.dansa = null; return; }
    if (d.santai) return;
    for (let n = Math.max(0, Math.floor(t / x.jeda) - 1); n < LANGKAH_DANSA && n * x.jeda - t < 2.2; n++) {
      if (x.dinilai.has(n)) continue;
      const sisa = n * x.jeda - t;
      if (sisa < -TOLERANSI) this.nilai(n, false); else this.panggung.tampilJejak(n, x.arah[n]!, sisa);
    }
  }
  private nilai(n: number, tepat: boolean) { const x = this.dansa!; x.dinilai.add(n); this.panggung.langkah(n, tepat ? x.arah[n]! : null); this.aksi({ j: "langkah", n, tepat }); }
  /** Panah ditekan: cocokkan dengan langkah terdekat. */
  tekanPanah(a: number) {
    const x = this.dansa;
    if (!x || this.k?.dansa?.santai) return;
    const t = this.jamDansa() - x.nol;
    const n = Math.round(t / x.jeda);
    if (n < 0 || n >= LANGKAH_DANSA || x.dinilai.has(n) || Math.abs(n * x.jeda - t) > TOLERANSI) return;
    this.nilai(n, x.arah[n] === a);
  }

  // ---- Tombol dan klik ----
  private dariKanvas(e: Event) { const t = e.target as HTMLElement; return t instanceof HTMLCanvasElement || t.classList.contains("sentuh") || t.classList.contains("kanvas") || t.classList.contains("kubah"); }
  private kaliKepiting = { n: 0, saat: 0 };
  private klik = (e: MouseEvent) => {
    this.bangun();
    if (!this.dariKanvas(e) || this.dialog) return;
    if (this.panggung.lewati()) return;
    const x = this.panggung.di(e.clientX, e.clientY);
    // Pintu keluar selalu bisa diklik, juga saat sedang duduk. Saat berdansa tidak, supaya tidak kepencet.
    if (x?.j === "pintu") { if (!this.k?.dansa) this.pergi(); return; }
    if (this.panggung.menyender) return this.o.hud.beritahu("Tekan E untuk berdiri");
    if (!x) return;
    if (x.j === "musisi") {
      const now = performance.now();
      if (x.n === 0) this.kaliKepiting = { n: now - this.kaliKepiting.saat < 1200 ? this.kaliKepiting.n + 1 : 1, saat: now };
      this.aksi({ j: "solo", hewan: x.n, kali: x.n === 0 ? Math.min(99, this.kaliKepiting.n) : 1 });
      if (this.kaliKepiting.n >= 5) this.kaliKepiting.n = 0;
    } else if (x.j === "kami") this.lihatKami();
    else if (x.j === "lukisan") this.lihatLukisan(x.n);
    else this.bukaSurat();
  };
  private tombol(e: KeyboardEvent) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    this.bangun();
    const ketik = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if (this.dialog) { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.tutupDialog(); } else if (!ketik && this.dialog.id !== "menu" && e.code === "KeyE") this.tutupDialog(); return; }
    if (ketik) return;
    if (this.k?.dansa) {
      const a = Math.max(KIRI_BAWAH_ATAS_KANAN.indexOf(e.code), WASD.indexOf(e.code));
      if (a >= 0) { e.preventDefault(); this.tekanPanah(a); } else if (e.key === "Escape" || e.code === "KeyE") this.aksi({ j: "berhentiDansa" });
      return;
    }
    if (e.code === "KeyE" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement))) { e.preventDefault(); if (!this.panggung.lewati()) this.pakai(); }
    else if (e.key === "Escape" && this.k?.kartu) this.aksi({ j: "tutupKartu" });
  }
  /** Tombol aksi: duduk, berdiri, atau memakai benda di depan. */
  pakai() {
    const { k } = this;
    if (!k || this.dialog) return;
    if (k.orang[this.aku]?.duduk) return this.aksi({ j: "duduk", di: null });
    if (k.dansa) return this.aksi({ j: "berhentiDansa" });
    const b = this.benda;
    if (!b) { if (this.bisaDiajak !== null) this.bukaDansa(this.bisaDiajak); return; }
    const kursi = (a: TempatDuduk, c: TempatDuduk) => { const x = this.panggung.r.aku!.x; const urut = Math.abs(x - DUDUK[a].x) < Math.abs(x - DUDUK[c].x) ? [a, c] : [c, a]; return urut.find((s) => !k.orang.some((o, i) => i !== this.aku && o?.duduk === s)) ?? null; };
    const duduk = (a: TempatDuduk, c: TempatDuduk) => { const di = kursi(a, c); if (di !== null || !this.ramai) this.aksi({ j: "duduk", di }); };
    switch (b.id) {
      case "meja": return duduk("meja0", "meja1");
      case "bangku": return duduk("bangku0", "bangku1");
      case "panggung": return this.bukaLagu();
      case "dansa": return this.bukaDansa(this.bisaDiajak);
      case "botol": return this.bukaBotol();
      case "harapan": return this.bukaHarapan();
      case "kamera": return this.aksi({ j: "foto" });
      case "periskop": { const sisa = this.ramai ? Math.ceil((k.periskop - this.o.net.serverNow()) / 1000) : 0; if (sisa > 0) return this.o.hud.beritahu(`Baru diputar. ${sisa} detik lagi, ya`); audio.emit("kubah.periskop"); return this.aksi({ j: "pandang", n: k.pemandangan ? 0 : 1 }); }
      case "palka": return this.pergi();
      // Tekan sekali mulai, sekali lagi langsung lengkap, sekali lagi menutup.
      case "kami": { const u = this.ucapan.get(this.aku); return this.aksi({ j: "ucap", f: !u ? 0 : u.lengkap === null ? 1 : 2 }); }
    }
  }
  private sedangPergi = false;
  /** Lewat pintu, lalu balik ke lobby. */
  pergi() {
    if (this.mati || this.sedangPergi) return;
    this.sedangPergi = true;
    this.tutupDialog();
    this.o.hud.setAksi(null);
    this.panggung.lewatPintu(() => { this.o.net.kirim({ t: "mesin", id: null }); this.tutup(); });
  }

  // ---- Tampilan ----
  /** Setelah 5 detik diam, semua tombol memudar. */
  private bangun() {
    this.o.induk.classList.remove("tenangKubah");
    clearTimeout(this.pudar);
    this.pudar = window.setTimeout(() => { if (!this.dialog) this.o.induk.classList.add("tenangKubah"); }, 5_000);
  }
  private aturSender(v: boolean) {
    this.panggung.menyender = v;
    this.o.induk.classList.toggle("menyender", v);
    this.orkestra.volume(v ? 0.45 : 1);
  }
  private tampilAksi() {
    const { k } = this;
    const o = k?.orang[this.aku];
    let teks = k?.dansa ? "Selesai" : o?.duduk ? "Berdiri" : this.benda ? AKSI[this.benda.id] : this.bisaDiajak !== null ? "Ajak dansa" : null;
    // Kursinya sudah terisi dua-duanya: tidak ada tombolnya, dan pelayannya yang memberi tahu.
    if (k && this.ramai && !o?.duduk && !k.dansa && (this.benda?.id === "meja" || this.benda?.id === "bangku")) {
      const { id } = this.benda;
      if (k.orang.filter((x) => x?.duduk?.startsWith(id)).length > 1) { teks = null; if (id === "meja" && !this.sudahDibisiki) { this.sudahDibisiki = true; this.panggung.bisik("Mejanya lagi dipakai, dansa dulu yuk"); } }
    }
    this.o.hud.setAksi(teks);
  }
  /** Ramai-ramai: orang di dekat kita yang bisa diajak berdansa. */
  private get bisaDiajak(): number | null {
    const { k, terdekat: s } = this;
    if (!k || !this.ramai || s === null || s < 0 || k.orang[this.aku]?.duduk || k.dansa) return null;
    const o = k.orang[s];
    return o?.online && !o.duduk && !k.lantai.some((d) => d.orang.includes(s)) ? s : null;
  }
  private tampil() {
    const { k } = this;
    if (!k) return;
    this.tampilAksi();
    // Tombol meja
    const s = this.aku;
    const p = k.meja.pesan[s];
    const diMeja = k.orang[s]?.duduk?.startsWith("meja") ?? false;
    const diaDiMeja = k.orang[this.dia]?.duduk?.startsWith("meja") ?? false;
    const buka = terbuka(k.meja, this.o.net.serverNow());
    const t = (teks: string, a: () => void, kelas = "") => h("button", { class: `tombolMeja ${kelas}`, onclick: () => { audio.emit("ui.tekan"); a(); } }, teks);
    const isi: (HTMLElement | null)[] = !diMeja ? [] : [
      k.meja.suapin === this.dia ? t("Aaa...", () => this.aksi({ j: "mangap" }), "penting") : null,
      p && buka && p.sisa > 0 ? t("Makan", () => this.aksi({ j: "suap" }), "penting") : null,
      p && buka && p.sisa > 0 && diaDiMeja && k.meja.suapin !== s ? t("Suapin", () => this.aksi({ j: "suapin" })) : null,
      k.meja.suapin === s ? h("span", { class: "ketMeja" }, `Nunggu ${this.namaDia} mangap...`) : null,
      p && buka ? t("Cheers", () => this.aksi({ j: "cheers" })) : null,
      p && buka && p.sisa === 0 ? t("Pesan lagi", () => { this.aksi({ j: "bersihkan" }); setTimeout(() => this.bukaMenu(), 200); }) : null,
      !p ? t("Lihat menu", () => this.bukaMenu(), "penting") : !buka && k.meja.datang === null ? h("span", { class: "ketMeja" }, `Nunggu ${this.namaDia} milih...`) : !buka ? h("span", { class: "ketMeja" }, "Lagi dimasak...") : null,
      ((b) => (b && bunga(b) ? t("Taruh bunga", () => this.aksi({ j: "bunga" })) : null))(this.o.barang()),
      k.kartu ? null : t("Kartu Ngobrol", () => this.bukaKartu()),
    ];
    const ada = isi.filter((x): x is HTMLElement => x !== null);
    this.bar.hidden = !ada.length;
    this.bar.replaceChildren(...ada);
    if (diMeja && k.meja.datang !== null && !buka) setTimeout(() => { if (!this.mati) this.tampil(); }, k.meja.datang - this.o.net.serverNow() + 60);
    this.tampilKartu(k);
    this.panah.hidden = !k.dansa || k.dansa.santai;
    // Ajakan dansa
    const ajak = k.ajakDansa;
    this.tanya.hidden = ajak?.ke !== this.aku;
    if (ajak?.ke === this.aku) this.tanya.replaceChildren(h("p", {}, `${this.namaDi(ajak.dari)} ngajak dansa${ajak.santai ? " santai" : ""}`), h("div", { class: "baris" }, h("button", { class: "tombol utama", onclick: () => this.aksi({ j: "jawabDansa", v: true }) }, "Ayo!"), h("button", { class: "tombol", onclick: () => this.aksi({ j: "jawabDansa", v: false }) }, "Nanti")));
  }
  private kartuTadi = "";
  private tampilKartu(k: Kubah) {
    this.kartuEl.hidden = !k.kartu;
    if (!k.kartu) { this.kartuTadi = ""; return; }
    const { tumpukan, n, giliran } = k.kartu;
    const kunci = `${tumpukan} ${n} ${giliran} ${this.namaDia}`;
    if (kunci === this.kartuTadi) return;
    if (!this.kartuTadi.startsWith(`${tumpukan} ${n} `)) { audio.emit("kubah.kertas"); this.kartuEl.classList.remove("balik"); void this.kartuEl.offsetWidth; this.kartuEl.classList.add("balik"); }
    this.kartuTadi = kunci;
    const sendiri = this.dia < 0 || !k.orang[this.dia];
    this.kartuEl.dataset.tumpukan = String(tumpukan);
    this.kartuEl.replaceChildren(h("small", {}, TUMPUKAN[tumpukan]!), h("p", {}, KARTU[tumpukan]![n]!), h("div", { class: "giliran" }, sendiri ? "Simpan dulu, buat ditanyain nanti" : `Giliran ${giliran === this.aku ? "kamu" : this.namaDia} yang jawab`),
      h("div", { class: "tombolKartu" }, sendiri ? null : h("button", { onclick: () => this.aksi({ j: "giliran" }) }, "Gantian"), h("button", { class: "penting", onclick: () => this.aksi({ j: "kartu", tumpukan }) }, "Kartu lain"), h("button", { onclick: () => this.aksi({ j: "tutupKartu" }) }, "Udahan")));
  }

  // ---- Dialog ----
  private bukaDialog(id: string, kelas: string, ...isi: Node[]) {
    this.tutupDialog();
    this.o.kendali.aktif = false;
    this.o.kendali.lepas();
    const el = h("div", { class: `lapisKubah ${kelas}`, onclick: (e) => { if (e.target === el) this.tutupDialog(); } }, ...isi);
    this.lapis.append(el);
    this.dialog = { el, id, tutup: () => { el.remove(); this.dialog = null; this.o.kendali.aktif = true; this.bangun(); } };
    this.bangun();
    return el;
  }
  private tutupDialog() { this.dialog?.tutup(); }
  private kertas(id: string, judul: string, ...isi: Node[]) { audio.emit("kubah.kertas"); return this.bukaDialog(id, "", h("div", { class: "kertasKubah", role: "dialog", "aria-modal": true, "aria-label": judul }, h("h2", {}, judul), ...isi)); }

  private pilihan = { makan: -1, minum: -1 };
  private bukaMenu() {
    if (!this.k || this.k.meja.pesan[this.aku]) return;
    this.pilihan = { makan: -1, minum: -1 };
    audio.emit("kubah.buntal");
    this.bukaDialog("menu", "lapisMenu", h("div", { class: "bukuMenu", role: "dialog", "aria-modal": true, "aria-label": "Menu makan malam" }));
    this.perbaruiMenu();
  }
  private perbaruiMenu() {
    const buku = this.dialog?.el.firstElementChild;
    if (!buku || this.dialog?.id !== "menu") return;
    if (this.k?.meja.pesan[this.aku]) return this.tutupDialog();
    const dia = this.k?.meja.pesan[this.dia] ?? null;
    const { pilihan: p } = this;
    const petak = (jenis: "makan" | "minum", n: number, nama: string, g: string) => h("button", { class: "menuPetak", "aria-pressed": String(p[jenis] === n), onclick: () => { audio.emit("ui.tekan"); p[jenis] = n; this.perbaruiMenu(); } }, h("img", { src: g, alt: "" }), h("b", {}, nama), dia?.[jenis] === n ? h("i", {}, this.namaDia) : null);
    const lengkap = p.makan >= 0 && p.minum >= 0;
    buku.replaceChildren(h("img", { class: "pelayanMenu", src: dataUrl(buntal("menu"), 2), alt: "" }), h("h2", {}, "Mau makan apa?"), h("div", { class: "menuGrid" }, ...MAKANAN.map((n, i) => petak("makan", i, n, dataUrl(makanan(i), 1.5)))), h("h3", {}, "Minumnya?"), h("div", { class: "menuGrid minumGrid" }, ...MINUMAN.map((n, i) => petak("minum", i, n, dataUrl(minuman(i), 1.5)))),
      h("div", { class: "kakiMenu" }, h("span", {}, dia ? `${this.namaDia} pesan ${MAKANAN[dia.makan]} dan ${MINUMAN[dia.minum]}` : ""), h("button", { class: "tombol", onclick: () => this.tutupDialog() }, "Nanti dulu"), h("button", { class: "tombol utama", disabled: !lengkap, onclick: () => { audio.emit("ui.simpan"); this.aksi({ j: "pesan", ...p }); } }, "Pesan")));
  }
  private bukaKartu() {
    this.kertas("kartu", "Kartu Ngobrol", h("p", {}, "Tarik satu, baca bareng, lalu gantian jawab."), h("div", { class: "tigaTumpukan" }, ...TUMPUKAN.map((n, i) => h("button", { "data-tumpukan": String(i), onclick: () => { this.tutupDialog(); this.aksi({ j: "kartu", tumpukan: i }); } }, n))));
  }
  private bukaLagu() {
    const kini = this.k?.lagu?.n;
    const nanti = this.ramai && this.k?.waltz !== null;
    this.kertas("lagu", nanti ? "Lagu sesudah dansanya" : "Papan lagu", h("div", { class: "daftarLagu" }, ...LAGU.map((l, i) => h("button", { "aria-pressed": String(kini === i), onclick: () => { this.tutupDialog(); this.aksi({ j: "lagu", n: i }); } }, h("b", {}, l.judul), h("span", {}, l.pencipta)))),
      kini === undefined ? h("p", { class: "kecilKubah" }, "Klik salah satu pemainnya untuk minta solo.") : h("button", { class: "tombol", onclick: () => { this.tutupDialog(); this.aksi({ j: "lagu", n: null }); } }, "Istirahat dulu"));
  }
  private bukaDansa(ke: number | null = null) {
    // Ramai-ramai tanpa siapa pun di dekat kita: joget sendiri, tanpa panah.
    if (this.ramai && ke === null) return this.aksi({ j: "ajakDansa", santai: true });
    const nama = ke === null ? this.namaDia : this.namaDi(ke);
    const ada = ke !== null || this.adaDia;
    const mulai = (santai: boolean) => { this.tutupDialog(); this.aksi({ j: "ajakDansa", santai, ...(ke === null ? {} : { ke }) }); if (ada) this.o.hud.beritahu(`Nunggu ${nama}...`); };
    this.kertas("dansa", ada ? `Ajak ${nama} dansa?` : "Dansa sendiri dulu?", h("div", { class: "duaDansa" }, h("button", { onclick: () => mulai(false) }, h("b", {}, "Dansa"), h("span", {}, "Ikuti jejak kaki dengan tombol panah")), h("button", { onclick: () => mulai(true) }, h("b", {}, "Dansa santai"), h("span", {}, "Tinggal bergerak bersama"))));
  }
  private tulisan(maks: number, baris: boolean, petunjuk: string) {
    const isi = baris ? h("textarea", { rows: 6, placeholder: petunjuk, "aria-label": petunjuk }) : h("input", { placeholder: petunjuk, "aria-label": petunjuk, autocomplete: "off" });
    const sisa = h("span", { class: "hitungHuruf" }, `0/${maks}`);
    isi.addEventListener("input", () => { const x = [...isi.value]; if (x.length > maks) isi.value = x.slice(0, maks).join(""); sisa.textContent = `${Math.min(maks, x.length)}/${maks}`; });
    return { isi, sisa };
  }
  /** Ramai-ramai: penerimanya dipilih dulu, dan hanya dia yang bisa membacanya. */
  private pilihPenerima() {
    const orang = this.k!.orang.flatMap((o, s) => (o?.online && s !== this.aku ? [s] : []));
    this.kertas("penerima", "Buat siapa?", h("div", { class: "penerimaBotol" }, ...orang.map((s) => { const p = this.o.warga.di(this.pid()[s]!); return h("button", { onclick: () => { audio.emit("ui.tekan"); this.tutupDialog(); this.bukaBotol(s); } }, p ? h("img", { src: dataUrl(koin(p.profile.look), 2), alt: "" }) : null, this.namaDi(s)); })),
      h("p", { class: "kecilKubah" }, "Cuma dia yang bisa baca isinya."));
  }
  private bukaBotol(ke: number | null = null) {
    if (this.ramai && ke === null) return this.pilihPenerima();
    const { isi, sisa } = this.tulisan(PESAN_MAKS, true, "Tulis pesannya di sini");
    this.kertas("botol", `Buat ${ke !== null ? this.namaDi(ke) : this.adaDia ? this.namaDia : "yang nanti datang"}`, isi, h("div", { class: "kakiKertas" }, sisa, h("button", { class: "tombol utama", onclick: () => {
      const teks = isi.value.trim();
      if (!teks) return isi.focus();
      this.tutupDialog();
      if (ke !== null) { this.aksi({ j: "botol", teks, ke }); this.panggung.botol(this.aku, ke, false); }
      else if (this.adaDia) { this.aksi({ j: "botol", teks }); this.panggung.botol(this.aku, this.dia, false); } else { this.antreBotol.push(teks); this.o.hud.beritahu("Botolnya siap. Dilempar begitu dia datang"); }
    } }, "Gulung, lalu lempar")));
    isi.focus();
  }
  private bukaHarapan() {
    const { isi, sisa } = this.tulisan(HARAPAN_MAKS, false, "Semoga...");
    const kirim = () => { const teks = isi.value.trim(); if (!teks) return isi.focus(); this.tutupDialog(); this.aksi({ j: "harapan", teks }); };
    isi.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") { e.preventDefault(); e.stopPropagation(); kirim(); } });
    this.kertas("harapan", "Satu harapan malam ini", isi, h("div", { class: "kakiKertas" }, sisa, h("button", { class: "tombol utama", onclick: kirim }, "Lepas ubur-uburnya")));
    isi.focus();
  }
  /** Isinya selalu teks biasa, tidak pernah HTML. */
  private bukaSurat() {
    const s = this.suratMasuk;
    if (!s) return;
    this.suratMasuk = null;
    this.panggung.ambilBotol();
    const nama = this.namaDi(s.dari);
    const simpan = h("button", { class: "tombol", onclick: () => void kertasPesan(s.teks, nama).then((c) => unduhPng(c, "pesan-dalam-botol.png")).then((ok) => { simpan.textContent = ok ? "Tersimpan" : "Gagal menyimpan"; }) }, "Simpan gambar");
    this.kertas("surat", `Dari ${nama}`, h("div", { class: "isiSurat" }, s.teks), h("div", { class: "kakiKertas" }, h("span", { class: "hitungHuruf" }, "Tidak disimpan di mana pun"), simpan, h("button", { class: "tombol utama", onclick: () => this.tutupDialog() }, "Tutup")));
  }
  private lihatKami() { if (this.fotoUrl && this.fotoAda) this.bukaDialog("kami", "lihatGambar", h("img", { src: this.fotoUrl, alt: "Foto kami" })); else this.o.hud.beritahu("Fotonya nyusul"); }
  private lihatLukisan(n: number) { const l = LUKISAN[n]!; this.bukaDialog("lukisan", "lihatGambar", h("img", { src: `/kubah/v1/${l.id}.webp`, alt: l.judul }), h("p", {}, h("b", {}, l.judul), `${l.pelukis}, ${l.tahun}`)); }

  // ---- Foto malam ini ----
  private hitungFoto(saat: number) {
    const el = h("div", { class: "hitungKubah" });
    this.lapis.append(el);
    const jam = setInterval(() => {
      const s = Math.ceil((saat - this.o.net.serverNow()) / 1000);
      el.textContent = s > 0 ? String(Math.min(3, s)) : "";
      if (s > 0 && !this.mati) return;
      clearInterval(jam);
      el.remove();
      if (!this.mati) void this.ambilGambar();
    }, 60);
  }
  private async ambilGambar() {
    audio.emit("kubah.kamera");
    const kilat = h("div", { class: "kilatKubah" });
    this.lapis.append(kilat);
    setTimeout(() => kilat.remove(), 500);
    const g = await this.panggung.jepret();
    const [w, t] = [g.width, g.height];
    const tengah = this.panggung.kotakBenda().find((b) => b.id === "meja")!;
    const s = w / innerWidth;
    const l = Math.min(t, w * 0.62);
    const x = Math.max(0, Math.min(w - l, (tengah.x + tengah.w / 2) * s - l / 2));
    const lain = (this.k?.orang ?? []).flatMap((o, i) => (o && i !== this.aku ? [this.namaDi(i)] : []));
    const nama = lain.length > 3 ? `${this.namaku}, ${lain[0]}, & ${lain.length - 1} teman` : lain.length > 1 ? sebutkan([this.namaku, ...lain]) : lain.length ? `${this.namaku} & ${lain[0]}` : this.namaku;
    const c = await polaroid(g, { x, y: t - l, w: l, h: l }, nama, new Date());
    if (this.mati) return;
    const pajang = h("button", { class: "tombol", onclick: () => { this.o.onPajang(`kubah-${Date.now().toString(36)}`, c); pajang.textContent = "Dipajang di lobby"; pajang.disabled = true; } }, "Pajang di lobby");
    const simpan = h("button", { class: "tombol utama", onclick: () => void unduhPng(c, "malam-ini-di-kubah-laut.png") }, "Simpan PNG");
    this.bukaDialog("foto", "lapisPolaroid", h("div", { class: "polaroid", role: "dialog", "aria-label": "Foto malam ini" }, c), h("div", { class: "baris" }, pajang, simpan, h("button", { class: "tombol", onclick: () => this.tutupDialog() }, "Tutup")));
  }

  private tik() {
    this.perbaruiDansa();
    if (this.ucapan.size) this.perbaruiUcap();
    // Audio baru hidup setelah sentuhan pertama, jadi lagunya menyusul.
    if (audio.jalan && this.orkestra.siap && this.laguKini && !this.orkestra.ada) { this.laguKini = ""; if (this.k) this.aturLagu(this.k, this.k); }
    if (audio.jalan && !this.laut) { this.laut = audio.loop("kubah.laut"); this.laut?.atur(0); }
  }
  tutup() {
    if (this.mati) return;
    this.mati = true;
    clearInterval(this.jamBuka);
    clearTimeout(this.pudar);
    this.dialog?.tutup();
    for (const f of this.lepas) f();
    this.orkestra.tutup();
    this.laut?.hentikan();
    if (this.fotoUrl) URL.revokeObjectURL(this.fotoUrl);
    this.lapis.remove();
    this.o.induk.classList.remove("diKubah", "tenangKubah", "menyender", "tunjuk");
    this.o.phaser.scene.remove("kubah");
    this.o.hud.setAksi(null);
    this.o.onTutup();
  }
}
/** Hari keberapa sejak tanggal itu. Hari pertama dihitung satu. */
export function hariKe(tanggal: string, kini = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tanggal);
  if (!m) return null;
  const n = Math.round((Date.UTC(kini.getFullYear(), kini.getMonth(), kini.getDate()) - Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!)) / 86_400_000) + 1;
  return n >= 1 ? n : null;
}
