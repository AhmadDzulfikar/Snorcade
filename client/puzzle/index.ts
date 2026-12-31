import { bukaRingkas, kemajuan, type Meja, mejaBaru, ringkas, tumpahkan } from "../../shared/puzzle/aturan";
import { BAGIAN, bongkar, bungkus, type InfoPuzzle, kelompokDi, KEPALA_BINER, type PilihanPuzzle, type StatusPuzzle, type UbahPuzzle } from "../../shared/puzzle/jaringan";
import { MejaPemain } from "../../shared/puzzle/pemain";
import { type Potongan, pusatKeping, tetanggaSemua } from "../../shared/puzzle/potong";
import type { Rekor } from "../../shared/puzzle/rekor";
import type { Pid } from "../../shared/protocol";
import type { Profile } from "../../shared/look";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { RESEP_PUZZLE } from "../audio/resep/puzzle";
import type { NamaSuara } from "../audio/mix";
import type { Net } from "../net/net";
import { h } from "../ui/dom";
import type { Warga } from "../warga";
import { dinding } from "../dinding";
import { gambarDari, jenisGambar, keBlob, kecilkan, kerjakan, SISI_GAMBAR } from "./bahan";
import { alamatBesar, cariGambar } from "./gambar";
import { LayarHasil } from "./hasil";
import { LayarMain } from "./main";
import { RuangPuzzle } from "./ruang";
import { gajahGunting } from "./seni";
import { koleksi, rekor, simpanan, SIMPANAN_MAKS, type SimpananPuzzle } from "./simpanan";
import "./puzzle.css";

audio.daftarkan("puzzle", RESEP_PUZZLE);
const JENIS = { potongan: 1, gambar: 2 } as const;
/** Paling banyak segini catatan rekor dalam satu pesan. */
const REKOR_KIRIM = 40;

export interface KonteksPuzzle {
  induk: HTMLElement;
  net: Net;
  warga: Warga;
  profil: () => Profile;
  tenang: boolean;
  onPajang: (id: string, g: HTMLCanvasElement) => void;
  onBaju: () => void;
  ajakan: () => string;
  onTutup: () => void;
}
/** Semua yang dibutuhkan untuk menampilkan satu puzzle. */
export interface BahanPuzzle { kunci: string; potongan: Potongan; paket: Uint8Array<ArrayBuffer>; gambar: HTMLCanvasElement; /** Gambar terkompresi untuk dikirim dan disimpan. null untuk gambar bawaan. */ berkas: Uint8Array<ArrayBuffer> | null }

export interface PotonganSiap { p: Potongan; b: Uint8Array<ArrayBuffer>; benih: number }
/** Potong dengan angka acak baru, jadi puzzle yang sama tidak pernah punya bentuk yang sama dua kali. */
export async function potongBaru(p: PilihanPuzzle, rasio: number, batal: AbortSignal): Promise<PotonganSiap> {
  const benih = Math.floor(Math.random() * 2 ** 32);
  return { ...(await kerjakan({ j: "potong", o: { gaya: p.gaya, jumlah: p.jumlah, rasio, benih, kejutan: p.kejutan } }, batal)), benih };
}
/** Loteng Gajah, dari dibuka sampai ditutup: ruang tunggu, main, dan hasil. */
export class Puzzle {
  readonly el = h("div", { class: "puzzle" });
  readonly pemain: MejaPemain;
  status: StatusPuzzle | null = null;
  bahan: BahanPuzzle | null = null;
  private ruang: RuangPuzzle | null = null;
  main: LayarMain | null = null;
  private hasil: LayarHasil | null = null;
  private tunggu: { el: HTMLElement; ket: HTMLElement; img: HTMLImageElement; jam: number } | null = null;
  private lepas: (() => void)[] = [];
  private batal = new AbortController();
  private samaJam = 0;
  private sedangMulai = false;
  private terima = new Map<number, { bagian: (Uint8Array<ArrayBuffer> | null)[]; kunci: string }>();
  private memuat: string | null = null;
  private coba = 0;
  private hujan: ReturnType<typeof audio.loop> = null;
  /** Hujan dan musik bisa dimatikan terpisah lewat pengaturan suara. */ private jamSuara = 0;
  mati = false;

  constructor(readonly o: KonteksPuzzle) {
    const { net } = o;
    this.pemain = new MejaPemain((tipe, isi) => net.kirim({ t: "game", tipe, isi }));
    this.pemain.onMeja = () => { if (this.main) this.main.samakan(); else this.cekMulai(); };
    this.pemain.onTolak = (k) => this.meja?.ditolak(k);
    o.induk.append(this.el);
    this.lepas.push(
      net.on("game", (m) => this.pesan(m.tipe, m.isi)),
      net.on("halo", () => { net.kirim({ t: "mesin", id: "puzzle" }); this.kirim("minta", {}); if (this.bahan) this.kirim("punya", { v: 100 }); }),
      net.on("sesi", (m) => { if (m.sesi.mesin === "puzzle") { this.pemain.kursi = Math.max(0, m.sesi.pemain.indexOf(o.warga.kamu)); this.segarkan(); } }),
      // Ada pesan yang dibuang server, misalnya karena terlalu cepat. Tebakan di laptop ini bisa jadi salah, jadi mejanya disamakan ulang.
      net.on("error", () => { clearTimeout(this.samaJam); this.samaJam = window.setTimeout(() => { if (!this.mati && this.pemain.meja) this.kirim("minta", {}); }, 900); }),
      net.on("pemain", () => this.segarkan()),
      net.on("emote", (m) => { const s = this.kursiDari(m.dari); if (s >= 0) this.main?.emote(s, m.n); }),
    );
    net.biner.add(this.biner);
    this.lepas.push(() => net.biner.delete(this.biner));
    this.pemain.kursi = Math.max(0, o.warga.sesi.get("puzzle")?.pemain.indexOf(o.warga.kamu) ?? 0);
    this.lepas.push(audio.siapkanBank("puzzle", (Object.keys(RESEP_PUZZLE) as NamaSuara[]).filter((n) => n !== "musik.puzzle")));
    audio.mintaMusik("musik.puzzle");
    this.jamSuara = window.setInterval(() => { if (!this.hujan && audio.jalan) { this.hujan = audio.loop("puzzle.hujan"); this.hujan?.atur(0); } }, 400);
    const simpan = () => { if (document.hidden) void this.main?.simpan(); };
    document.addEventListener("visibilitychange", simpan);
    window.addEventListener("pagehide", this.pergiMendadak);
    this.lepas.push(() => { document.removeEventListener("visibilitychange", simpan); window.removeEventListener("pagehide", this.pergiMendadak); });
    this.tampilTunggu("Naik ke loteng...");
    net.kirim({ t: "mesin", id: "puzzle" });
    this.kirim("minta", {});
    void dinding.muat();
    if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __puzzle: this });
  }
  private pergiMendadak = () => { void this.main?.simpan(); };
  kirim(tipe: string, isi: unknown) { this.o.net.kirim({ t: "game", tipe, isi }); }
  /** Mejanya, kalau gambarnya sudah siap. Selama kepingnya masih dipanggang, kabar tetap diterapkan lewat `pemain`. */
  private get meja() { const m = this.main?.meja; return m?.siap ? m : null; }
  get kursi() { return this.pemain.kursi; }
  get pemegang() { return this.status?.pemegang === this.kursi; }
  /** Siapa saja yang duduk di meja ini, urut kursi. */
  orang() { const s = this.o.warga.sesi.get("puzzle")?.pemain ?? []; return s.flatMap((p, k) => { if (p === null) return []; if (p === this.o.warga.kamu) return [{ s: k, pid: p, nama: this.o.profil().name, look: this.o.profil().look, online: true, aku: true }]; const d = this.o.warga.di(p); return d ? [{ s: k, pid: p, nama: d.profile.name, look: d.profile.look, online: d.online, aku: false }] : []; }); }
  private kursiDari(p: Pid) { return this.o.warga.sesi.get("puzzle")?.pemain.indexOf(p) ?? -1; }
  segarkan() { this.ruang?.tampil(); this.main?.aturOrang(this.orang()); }

  // ---- Pesan ----
  private pesan(tipe: string, isi: unknown) {
    const { meja } = this;
    if (tipe === "ubah" && this.pemain.meja && meja) {
      const u = isi as UbahPuzzle;
      const lama = meja.tempatKini(u);
      this.pemain.onUbah = (x, sendiri) => meja.ubah(x, sendiri, lama);
      this.pemain.terima(tipe, isi);
      this.pemain.onUbah = () => {};
      this.main?.berubah();
      return;
    }
    if (this.pemain.terima(tipe, isi)) { if (tipe === "status") this.aturStatus(isi as StatusPuzzle); if (tipe === "putar" && this.pemain.meja) { const g = kelompokDi(this.pemain.meja, (isi as { g: number }).g); meja?.ubah({ j: "ratakan", s: -1, t: [[g.id, g.x, g.y]] }, false, new Map()); } return; }
    if (tipe === "gerak2") { for (const m of isi as { s: number; x: number; y: number; d?: [number, number] }[]) if (m.s !== this.kursi) meja?.gerakOrang(m.s, m.x, m.y, m.d); return; }
    if (tipe === "gerak") { const m = isi as { s: number; x: number; y: number; d?: [number, number] }; meja?.gerakOrang(m.s, m.x, m.y, m.d); } else if (tipe === "tunjuk") { const m = isi as { s: number; x: number; y: number }; this.main?.tunjuk(m.s, m.x, m.y); } else if (tipe === "petunjuk") meja?.sorotPetunjuk();
    else if (tipe === "kirimKe") void this.kirimBerkas((isi as { ke: number }).ke);
    else if (tipe === "rekor") void rekor.gabung((isi as { daftar: Rekor[] }).daftar).then((baru) => { if (baru) { this.ruang?.tampil(); this.hasil?.segarkan(); } });
    else if (tipe === "gagalMulai") { this.sedangMulai = false; this.tampilRuang(); this.ruang?.kabari("Puzzle-nya gagal dimulai. Coba lagi, ya"); }
  }
  private aturStatus(s: StatusPuzzle) {
    const lama = this.status;
    this.status = s;
    if (!lama || lama.punya.length !== s.punya.length) void this.bagiRekor();
    if (s.tahap === "pilih") { if (!this.sedangMulai) { this.tutupMain(); this.hasil?.tutup(); this.hasil = null; this.bahan = null; this.memuat = null; this.tampilRuang(); } } else if (s.tahap === "siap") { if (!this.sedangMulai) { this.tutupMain(); this.hasil?.tutup(); this.hasil = null; this.bahan = null; this.memuat = null; this.tampilTunggu(`${this.namaKursi(s.pemegang)} lagi memotong puzzle-nya`); } } else this.cekMulai();
    this.ruang?.tampil();
    this.main?.aturStatus(s);
    if (s.tahap === "selesai" && lama?.tahap === "main") this.selesai(s);
    if (lama && lama.sumbangan.length && this.jumlahOrang !== this.orang().length) { this.jumlahOrang = this.orang().length; void this.bagiRekor(); }
  }
  private jumlahOrang = 0;
  namaKursi(s: number) { return this.orang().find((o) => o.s === s)?.nama ?? "Temanmu"; }

  // ---- Layar ----
  private tampilRuang() {
    this.tunggu?.el.remove(); this.hentikanTunggu();
    if (this.ruang || this.mati) return;
    this.ruang = new RuangPuzzle(this);
    this.el.append(this.ruang.el);
  }
  private hentikanTunggu() { if (this.tunggu) clearInterval(this.tunggu.jam); this.tunggu = null; }
  /** Gajah menggunting selama potongannya dibuat atau dikirim. */
  tampilTunggu(teks: string, persen?: number) {
    if (this.mati) return;
    this.ruang?.tutup(); this.ruang = null;
    if (!this.tunggu) {
      const img = h("img", { alt: "", src: dataUrl(gajahGunting(true), 1.5) });
      const ket = h("p", {});
      const el = h("div", { class: "tungguPuzzle" }, img, ket, h("div", { class: "lajuPuzzle" }, h("i", {})), h("button", { class: "tombol", onclick: () => this.tutup() }, "Balik ke lobby"));
      let buka = true;
      this.tunggu = { el, ket, img, jam: window.setInterval(() => { buka = !buka; img.src = dataUrl(gajahGunting(buka), 1.5); if (!buka) audio.emit("puzzle.gunting"); }, 420) };
      this.el.append(el);
    }
    this.tunggu.ket.textContent = teks;
    const laju = this.tunggu.el.querySelector<HTMLElement>(".lajuPuzzle")!;
    laju.hidden = persen === undefined;
    (laju.firstElementChild as HTMLElement).style.width = `${Math.round((persen ?? 0) * 100)}%`;
  }

  // ---- Memulai, untuk pemegang kotak ----
  /** Gambar yang dipilih, dari mana pun asalnya. */
  async ambilGambar(id: string): Promise<{ g: HTMLCanvasElement; judul: string; bawaan: boolean } | null> {
    const b = cariGambar(id);
    if (b) { const r = await fetch(alamatBesar(id), { signal: this.batal.signal }); if (!r.ok) throw new Error("Gambarnya gagal diunduh"); const i = await gambarDari(await r.blob()); return { g: kecilkan(i, i.naturalWidth, i.naturalHeight, SISI_GAMBAR), judul: b.judul, bawaan: true }; }
    if (id.startsWith("d-")) { const f = dinding.daftar.find((x) => `d-${x.id}` === id); return f ? { g: f.gambar, judul: "Foto kita", bawaan: false } : null; }
    const s = (await koleksi.daftar()).find((x) => x.id === id);
    if (!s) return null;
    const i = await gambarDari(new Blob([s.data]));
    return { g: kecilkan(i, i.naturalWidth, i.naturalHeight, SISI_GAMBAR), judul: s.judul, bawaan: false };
  }
  /** Potong gambarnya, tumpahkan, lalu kabari semua orang. */
  async mulai(p: PilihanPuzzle, siap: Promise<PotonganSiap> | null = null) {
    if (!this.pemegang || this.sedangMulai) return;
    this.sedangMulai = true;
    this.tampilTunggu(p.jumlah >= 1000 ? `Memotong ${p.jumlah.toLocaleString("id-ID")} keping. Sebentar, ya` : "Memotong puzzle-nya");
    try {
      const x = await this.ambilGambar(p.gambar);
      if (!x) throw new Error("Gambarnya sudah tidak ada di browser ini");
      const { p: potongan, b: paket, benih } = (await siap?.catch(() => null)) ?? (await potongBaru(p, x.g.width / x.g.height, this.batal.signal));
      const berkas = x.bawaan ? null : new Uint8Array(await (await keBlob(x.g, 0.88)).arrayBuffer());
      const n = potongan.keping.length;
      const dasar = { n, w: potongan.w, h: potongan.h, mode: p.mode, putar: p.putar };
      const meja = mejaBaru(dasar, tumpahkan(dasar, pusatKeping(potongan), benih ^ 0x5bd1e995));
      const info: InfoPuzzle = { ...p, kunci: `${Date.now().toString(36)}-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")}`, judul: x.judul.slice(0, 40), n, w: potongan.w, h: potongan.h, benih, bawaan: x.bawaan };
      this.bahan = { kunci: info.kunci, potongan, paket, gambar: x.g, berkas };
      this.umumkan(info, meja, 0);
    } catch (e) { this.gagalMulai(e); }
  }
  /** Lanjutkan yang belum selesai, dari browser siapa pun. */
  async lanjutkan(s: SimpananPuzzle) {
    if (!this.pemegang || this.sedangMulai) return;
    this.sedangMulai = true;
    this.tampilTunggu("Mengeluarkan kotaknya dari rak");
    try {
      const { p: potongan } = await kerjakan({ j: "buka", b: s.potongan }, this.batal.signal);
      const meja = bukaRingkas({ ...s.meja, pegang: [] });
      if (!meja || meja.n !== potongan.keping.length) throw new Error("Simpanannya rusak");
      const g = s.gambar ? await gambarDari(new Blob([s.gambar])).then((i) => kecilkan(i, i.naturalWidth, i.naturalHeight, SISI_GAMBAR)) : (await this.ambilGambar(s.info.gambar))!.g;
      this.bahan = { kunci: s.info.kunci, potongan, paket: s.potongan, gambar: g, berkas: s.gambar };
      this.umumkan(s.info, meja, s.lama);
    } catch (e) { this.gagalMulai(e); }
  }
  private gagalMulai(e: unknown) { this.sedangMulai = false; if (this.mati) return; this.tampilRuang(); this.ruang?.kabari(e instanceof Error && !/abort/i.test(e.name) ? e.message : "Puzzle-nya gagal dimulai"); }
  private umumkan(info: InfoPuzzle, meja: Meja, lama: number) {
    const r = ringkas(meja);
    this.kirim("mulai", { info, lama: Math.round(lama), petunjuk: Math.min(3, r.petunjuk), z: r.z, nampan: r.nampan });
    this.kirimIsi("isi", r.g);
    this.tumpahkanNanti = lama === 0;
  }
  /** Posisi keping dikirim beberapa pesan, masing-masing jauh di bawah batas server. */
  private kirimIsi(tipe: "isi" | "isiUsul", semua: number[][]) {
    let isi: number[][] = [];
    let besar = 0;
    const lempar = () => { if (isi.length) this.kirim(tipe, { g: isi }); isi = []; besar = 0; };
    for (const g of semua) { const l = g.length * 7; if (besar + l > 11_000 || isi.length >= 400) lempar(); isi.push(g); besar += l; }
    lempar();
  }
  private tumpahkanNanti = false;

  // ---- Mengirim dan menerima gambar ----
  private async kirimBerkas(ke: number) {
    const b = this.bahan;
    if (!b) return;
    const sandi = async (d: Uint8Array<ArrayBuffer>) => { const s = new Uint8Array(await crypto.subtle.digest("SHA-256", d)); const x = new Uint8Array(32 + d.length); x.set(s); x.set(d, 32); return x; };
    for (const [jenis, d] of [[JENIS.potongan, b.paket], [JENIS.gambar, b.berkas]] as const) {
      if (!d) continue;
      const isi = await sandi(d);
      const n = Math.ceil(isi.length / BAGIAN);
      for (let i = 0; i < n; i++) if (this.mati || !(await this.o.net.kirimBiner(bungkus(ke, jenis, i, n, isi.subarray(i * BAGIAN, (i + 1) * BAGIAN))))) return;
    }
  }
  private biner = (d: ArrayBuffer) => {
    const b = d.byteLength > KEPALA_BINER ? bongkar(d) : null;
    const info = this.status?.info;
    if (!b || !info || this.bahan || (b.jenis !== JENIS.potongan && b.jenis !== JENIS.gambar) || b.jumlah < 1 || b.jumlah > 40 || b.nomor >= b.jumlah) return;
    let t = this.terima.get(b.jenis);
    if (!t || t.kunci !== info.kunci || t.bagian.length !== b.jumlah) { t = { kunci: info.kunci, bagian: Array.from({ length: b.jumlah }, () => null) }; this.terima.set(b.jenis, t); }
    t.bagian[b.nomor] = b.isi.slice();
    const perlu = info.bawaan ? [JENIS.potongan] : [JENIS.potongan, JENIS.gambar];
    const semua = perlu.map((j) => this.terima.get(j));
    const [ada, total] = semua.reduce(([x, y], q) => [x + (q?.bagian.filter(Boolean).length ?? 0), y + (q?.bagian.length ?? 4)], [0, 0]);
    const v = Math.min(99, Math.round((ada / total) * 99));
    this.tampilTunggu(info.bawaan ? "Mengambil potongannya" : `Mengambil gambar dari ${this.namaKursi(b.dari)}`, v / 100);
    if (v !== this.persenTadi && (v % 10 === 0 || v === 99)) this.kirim("punya", { v });
    this.persenTadi = v;
    if (semua.every((q) => q && q.kunci === info.kunci && q.bagian.every(Boolean))) void this.rakit(info);
  };
  private persenTadi = -1;
  /** Semua bagian sudah sampai: periksa utuh, benar-benar gambar, dan potongannya pas. */
  private async rakit(info: InfoPuzzle) {
    if (this.memuat === info.kunci) return;
    this.memuat = info.kunci;
    const satukan = async (j: number) => {
      const q = this.terima.get(j)!.bagian as Uint8Array<ArrayBuffer>[];
      const x = new Uint8Array(q.reduce((n, b) => n + b.length, 0));
      let i = 0;
      for (const b of q) { x.set(b, i); i += b.length; }
      const isi = x.slice(32);
      const s = new Uint8Array(await crypto.subtle.digest("SHA-256", isi));
      if (!s.every((v, k) => v === x[k])) throw new Error("tidak utuh");
      return isi;
    };
    try {
      const paket = await satukan(JENIS.potongan);
      const { p: potongan } = await kerjakan({ j: "buka", b: paket }, this.batal.signal);
      if (potongan.keping.length !== info.n || potongan.w !== info.w || potongan.h !== info.h) throw new Error("potongannya beda");
      let berkas: Uint8Array<ArrayBuffer> | null = null;
      let g: HTMLCanvasElement;
      if (info.bawaan) g = (await this.ambilGambar(info.gambar))!.g;
      else { berkas = await satukan(JENIS.gambar); const b = new Blob([berkas]); if (!(await jenisGambar(b))) throw new Error("bukan gambar"); const i = await gambarDari(b); g = kecilkan(i, i.naturalWidth, i.naturalHeight, SISI_GAMBAR); }
      if (this.mati || this.status?.info?.kunci !== info.kunci) return;
      this.bahan = { kunci: info.kunci, potongan, paket, gambar: g, berkas };
      this.terima.clear();
      this.kirim("punya", { v: 100 });
      this.cekMulai();
    } catch {
      this.memuat = null;
      this.terima.clear();
      if (this.mati) return;
      if (this.coba++ < 3) { this.kirim("punya", { v: 0 }); this.kirim("butuh", {}); } else this.tampilTunggu("Gambarnya tidak sampai dengan utuh. Coba masuk lagi, ya");
    }
  }

  // ---- Main ----
  /** Mulai begitu meja dan bahannya sudah lengkap. */
  private cekMulai() {
    const s = this.status;
    if (this.mati || !s?.info || (s.tahap !== "main" && s.tahap !== "selesai") || this.main || this.hasil) return;
    if (!this.bahan || this.bahan.kunci !== s.info.kunci) { this.bahan = null; if (this.memuat !== s.info.kunci) void this.dariSimpanan(s.info); return; }
    if (!this.pemain.meja) return;
    this.sedangMulai = false;
    this.coba = 0;
    this.pemain.tetangga = tetanggaSemua(this.bahan.potongan);
    if (s.tahap === "main" && s.waktu.sejak === null) void this.usulkan(s.info);
    this.ruang?.tutup(); this.ruang = null;
    const tumpah = this.tumpahkanNanti || (s.waktu.lama === 0 && s.waktu.sejak === null && this.pemain.meja.kelompok.size === s.info.n);
    this.tumpahkanNanti = false;
    this.tampilTunggu("Menyiapkan mejanya", 0);
    this.main = new LayarMain(this, this.bahan, s, tumpah, (v) => { if (v < 1) this.tampilTunggu("Menyiapkan mejanya", v); else { this.tunggu?.el.remove(); this.hentikanTunggu(); if (this.status?.tahap === "selesai") this.selesai(this.status); } });
    this.el.append(this.main.el);
    this.main.aturOrang(this.orang());
  }
  /** Punya simpanan puzzle ini yang lebih jauh? Tawarkan, supaya yang dilanjutkan adalah yang progresnya paling banyak. */
  private async usulkan(info: InfoPuzzle) {
    const s = await simpanan.ambil(info.kunci);
    const m = this.pemain.meja;
    if (!s || !m || this.mati || s.meja.n !== info.n || s.persen <= Math.floor(kemajuan(m) * 100)) return;
    this.kirim("usul", { kunci: info.kunci, lama: Math.round(s.lama), petunjuk: Math.min(3, s.meja.petunjuk), z: s.meja.z, nampan: s.meja.nampan });
    this.kirimIsi("isiUsul", s.meja.g);
  }
  /** Baru menyusul atau habis refresh: pakai simpanan sendiri kalau ada, supaya tidak perlu diunduh lagi. */
  private async dariSimpanan(info: InfoPuzzle) {
    this.memuat = info.kunci;
    this.tampilTunggu("Mengambil potongannya", 0);
    const s = await simpanan.ambil(info.kunci);
    if (s) try {
      const { p: potongan } = await kerjakan({ j: "buka", b: s.potongan }, this.batal.signal);
      const g = s.gambar ? await gambarDari(new Blob([s.gambar])).then((i) => kecilkan(i, i.naturalWidth, i.naturalHeight, SISI_GAMBAR)) : (await this.ambilGambar(info.gambar))!.g;
      if (this.mati || this.status?.info?.kunci !== info.kunci) return;
      this.bahan = { kunci: info.kunci, potongan, paket: s.potongan, gambar: g, berkas: s.gambar };
      this.kirim("punya", { v: 100 });
      return this.cekMulai();
    } catch { /* simpanannya rusak: minta dari yang lain */ }
    this.memuat = null;
    if (!this.mati) this.kirim("butuh", {});
  }
  private tutupMain() { if (!this.main) return; void this.main.simpan(); this.main.tutup(); this.main = null; }
  private selesai(s: StatusPuzzle) {
    const { main, bahan } = this;
    const { info } = s;
    if (!main || !bahan || !info || this.hasil) return;
    const pemain = [...new Set([...s.sumbangan.map((x) => x.nama), ...this.orang().map((o) => o.nama)])].slice(0, 5);
    const r: Rekor = { id: info.kunci, gambar: info.gambar.slice(0, 80), judul: info.judul, jumlah: info.jumlah, gaya: info.gaya, kejutan: info.kejutan, mode: info.mode, putar: info.putar, lama: Math.max(1000, Math.round(s.waktu.lama)), pemain, tanggal: Date.now(), petunjuk: s.petunjuk };
    void rekor.gabung([r]).then(() => this.bagiRekor());
    void simpanan.hapus(info.kunci);
    main.selesai(() => { if (this.mati || this.main !== main) return; this.hasil = new LayarHasil(this, main, bahan, s, r); this.el.append(this.hasil.el); });
  }
  /** Hanya catatan dengan jumlah keping yang sama yang dibagikan, supaya semua orang di meja melihat daftar yang sama. */
  private async bagiRekor() { const d = await rekor.daftar(); const p = this.status?.info ?? this.status?.pilihan; if (!d.length || !p || this.mati) return; const setara = d.filter((r) => r.jumlah === p.jumlah); if (setara.length) this.kirim("rekor", { daftar: setara.slice(-REKOR_KIRIM) }); }
  /** Pilih puzzle lain. Hanya pemegang kotak yang bisa. */
  lagi() { this.kirim("lagi", {}); }
  /** Yang paling lama tidak disentuh dihapus, setelah ditanya. */
  async sediakanTempat(kunci: string, tanya: (lama: SimpananPuzzle) => Promise<boolean>): Promise<boolean> {
    const d = await simpanan.daftar();
    if (d.some((x) => x.kunci === kunci) || d.length < SIMPANAN_MAKS) return true;
    const tua = d.at(-1)!;
    if (!(await tanya(tua))) return false;
    await simpanan.hapus(tua.kunci);
    return true;
  }
  /** Alat bantu saat mengetes: susun sendiri sampai tersisa segini. Tidak ikut ke production. */
  async susunSampai(sisa: number, tiap = 7) {
    if (!import.meta.env.DEV && import.meta.env.MODE !== "uji") return;
    const { sisaKeping, susunSatu } = await import("../../shared/puzzle/otomatis");
    for (let mentok = 0, tadi = -1; mentok < 12 && !this.mati && this.pemain.meja && sisaKeping(this.pemain.meja) > sisa; mentok = tadi === sisaKeping(this.pemain.meja!) ? mentok + 1 : 0) {
      tadi = sisaKeping(this.pemain.meja);
      for (let i = 0; i < tiap && sisaKeping(this.pemain.meja) > sisa; i++) susunSatu(this.pemain);
      this.meja?.segarkan(); this.main?.berubah();
      await new Promise((ok) => setTimeout(ok, 420));
    }
  }
  tutup() {
    if (this.mati) return;
    this.tutupMain();
    this.mati = true;
    this.batal.abort();
    clearInterval(this.jamSuara);
    clearTimeout(this.samaJam);
    this.hujan?.hentikan();
    for (const f of this.lepas) f();
    this.ruang?.tutup();
    this.hasil?.tutup();
    this.hentikanTunggu();
    this.terima.clear();
    this.bahan = null;
    this.o.net.kirim({ t: "mesin", id: null });
    this.el.remove();
    if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __puzzle: null });
    this.o.onTutup();
  }
}
