import type { StatusFoto } from "../../../shared/foto";
import type { SlotId } from "../../../shared/protocol";
import { h } from "../../ui/dom";
import { salinTeks } from "../../ui/hud";
import { type Orang, orangBaru, rapikanDua } from "../adegan";
import type { PaketEfek } from "../efek/keadaan";
import type { OrangGL, Sumber } from "../gambar/perender";
import { bacaFoto, bersihkanLama, hapusSesi, simpanFoto } from "../gudang";
import type { Photobooth } from "../index";
import { layarKamera } from "../layar/cekKamera";
import { layarHasil } from "../layar/hasil";
import { rapikanNamaFoto } from "../layar/pilih";
import { layarRak, type PilihanRak } from "../layar/rak";
import { type LayarRoom, layarRoom, layarTunggu } from "../layar/room";
import { layarStudio, type Studio } from "../layar/studio";
import { type LayarSuit, layarSuit } from "../layar/suit";
import { klik, pastikanKeluar, tombol } from "../layar/umum";
import type { MukaTerukur } from "../otak/potong";
import type { Potongan } from "../panggung";
import { ikonFoto, tombolFoto } from "../seni/ikon";
import { bukaBungkus, bungkus, Kiriman } from "./kirim";
import { type Mutu, Sambungan, TEKS_MUTU } from "./sambungan";

interface Paruh { potongan: Potongan; orang: Orang; efek: PaketEfek | null }
interface MetaFoto { jenis: "foto"; id: number; ke: number; slot: SlotId; panjang: number[]; w: number; h: number; muka: MukaTerukur[]; orang: Orang; aspek: number; efek: PaketEfek | null }
interface MetaLatar { jenis: "latar"; sesi: number }
/** Kabar cepat antar laptop. */
interface Rt { o?: Orang; m?: MukaTerukur | null; a?: number; punya?: number[]; e?: PaketEfek }

/** Photobooth di dua laptop. Langkahnya ditentukan server, videonya langsung antar laptop. */
export class AlurDua {
  status: StatusFoto | null = null;
  readonly sambungan: Sambungan;
  readonly kiriman: Kiriman;
  /** Orang di laptop sana, seperti yang terakhir dia kabarkan. */
  dia: { orang: Orang; muka: MukaTerukur | null; aspek: number; ada: boolean; sumber: Sumber | null; t: number } = { orang: orangBaru(), muka: null, aspek: 16 / 9, ada: false, sumber: null, t: -1 };
  private efekKabar = 0;
  private efekSepi = true;
  private paruh = new Map<number, { ke: number; isi: [Paruh | null, Paruh | null] }>();
  private tunggu = new Map<number, () => void>();
  private lokal: "room" | "kamera" | "jalan" = "room";
  private tampil = "";
  private room: LayarRoom | null = null;
  private suit: LayarSuit | null = null;
  private hasil: ReturnType<typeof layarHasil> | null = null;
  private lepas: (() => void)[] = [];
  private jam: ReturnType<typeof setInterval>;
  private rtKotor = true;
  private rtKabar = 0;
  private diambil = 0;
  /** Foto yang potongannya masih dikerjakan di belakang layar. Belum ada bukan berarti hilang. */ private dipotong = new Set<number>();
  private diaTadi = false;
  private dimuat = false;
  private mati = false;
  private chip = h("div", { class: "mutuFoto", role: "status" }, h("i", {}), h("span", {}));
  private otomatis = false;
  private latarSampai: { sesi: number; k: HTMLCanvasElement } | null = null;
  private latarTerkirim = 0;
  private progresKirim = new Map<number, number>();

  constructor(private b: Photobooth) {
    const { net } = b.o;
    b.s.mode = "dua";
    b.siapkanStudio();
    this.sambungan = new Sambungan({
      net, room: b.o.room, kamu: b.o.kamu, onMutu: (m) => this.gambarMutu(m), onRt: (x) => this.terimaRt(x as Rt), onKabar: (k) => this.kiriman.terimaKabar(k),
      onBagian: (i, n, d) => this.kiriman.terimaBagian(i, n, d), onJalur: () => { this.kiriman.lanjutkan(); this.kabariPunya(); this.rtKotor = true; },
    });
    this.kiriman = new Kiriman(() => this.sambungan.jalur(), (_id, d, meta) => void this.berkasUtuh(d, meta as MetaFoto | MetaLatar), (id, f) => { this.progresKirim.set(id, f); });
    this.lepas.push(
      net.on("game", (m) => { if (m.tipe === "status") void this.terapkan(m.isi as StatusFoto); }),
      net.on("halo", () => { net.kirim({ t: "mesin", id: "foto" }); net.kirim({ t: "game", tipe: "minta", isi: {} }); this.cekDia(); }),
      net.on("pemain", () => queueMicrotask(() => this.cekDia())),
      net.on("mesin", () => queueMicrotask(() => this.cekDia())),
    );
    net.kirim({ t: "mesin", id: "foto" });
    this.kirim("minta", {});
    const nama = rapikanNamaFoto(b.o.profil().name).trim();
    if (nama) this.kirim("nama", { nama });
    aturUrl(b.o.room, true);
    this.jam = setInterval(() => this.detak(), 40);
    this.halamanRoom();
    this.cekDia();
  }
  private kirim(tipe: string, isi: unknown) { this.b.o.net.kirim({ t: "game", tipe, isi }); }
  get slot(): SlotId { return this.b.o.kamu(); }
  get slotDia(): SlotId { return this.slot === 0 ? 1 : 0; }
  get namaDia() { return this.status?.nama[this.slotDia] || this.b.o.dia()?.nama || "Pasanganmu"; }
  private get diaDiSini() { const d = this.b.o.dia(); return d?.online === true && d.mesin === "foto"; }

  /** Pasangan datang, pergi, atau baru tersambung lagi. */
  private cekDia() {
    this.room?.segar();
    const ada = this.diaDiSini;
    if (ada && !this.diaTadi) { this.sambungan.mulai(); this.rtKotor = true; }
    if (!ada && this.diaTadi) this.gambarMutu(this.sambungan.mutu);
    this.diaTadi = ada;
    this.gambarMutu(this.sambungan.mutu);
  }
  private gambarMutu(m: Mutu) {
    const hilang = !this.diaDiSini;
    this.chip.dataset.mutu = hilang ? "putus" : m;
    this.chip.lastElementChild!.textContent = hilang ? `${this.namaDia} lagi hilang` : TEKS_MUTU[m];
  }

  // ---- Status dari server ----
  private async terapkan(s: StatusFoto) {
    const lama = this.status;
    this.status = s;
    // Jadwal jepret dipegang sendiri. Kabar "sudah dijepret" dari server bisa sampai beberapa milidetik lebih cepat daripada jam di sini.
    if (s.jepret) { if (this.jadwal?.id !== s.jepret.id) { this.jadwal = s.jepret; clearTimeout(this.pelatuk); this.pelatuk = setTimeout(() => this.detak(), Math.max(0, s.jepret.saat - this.b.o.net.serverNow() + 1)); } } else if (this.jadwal && !s.foto.includes(this.jadwal.id)) this.jadwal = null;
    const { b } = this;
    b.s.nama = [...s.nama];
    if (lama?.sesi !== s.sesi) {
      // Sesi baru, atau balik setelah refresh: ambil lagi foto yang tersimpan di laptop ini.
      this.dimuat = false;
      const kunci = this.kunci;
      for (const x of await bacaFoto(kunci)) if (!this.paruh.get(x.id)?.isi[x.slot]) this.isiParuh(x.id, x.ke, x.slot as SlotId, { potongan: x.potongan, orang: x.orang, efek: x.efek as PaketEfek | null });
      void bersihkanLama(kunci);
      this.dimuat = true;
      if (this.mati || this.status !== s) return;
    }
    if (s.pilihan) {
      const p = b.panggung();
      const beda = lama?.pilihan?.latar !== s.pilihan.latar || lama?.pilihan?.warna !== s.pilihan.warna;
      b.s.gantiFrame(s.pilihan.frame);
      p.pilihan.latar = s.pilihan.latar;
      p.pilihan.warna = s.pilihan.warna;
      if (s.pilihan.latar === "kita") this.urusLatar(s);
      if (beda) void p.pasangLatar();
    }
    this.cocokkanFoto(s);
    this.kabariPunya();
    // Dari hasil, status "ganti" membuat frame dan latarnya disusun ulang di dua laptop.
    if (lama && s.langkah === "hasil" && lama.langkah === "hasil" && JSON.stringify(lama.pilihan) !== JSON.stringify(s.pilihan)) this.tampil = "";
    this.halaman(s);
    if (s.langkah === "hasil" && s.pajang[this.slotDia] && !s.pajang[this.slot] && !lama?.pajang[this.slotDia]) this.hasil?.kabari(`${this.namaDia} mau majang foto ini di dinding. Tekan "Pajang di dinding" kalau kamu setuju.`);
    if (s.langkah === "hasil" && s.pajang[0] && s.pajang[1] && !(lama?.pajang[0] && lama.pajang[1])) this.pasangDinding();
  }
  private get kunci() { return `dua-${this.b.o.room}-${this.status?.sesi ?? 0}`; }
  private isiParuh(id: number, ke: number, slot: SlotId, p: Paruh) {
    const x = this.paruh.get(id) ?? { ke, isi: [null, null] as [Paruh | null, Paruh | null] };
    x.isi[slot] = p;
    this.paruh.set(id, x);
    if (x.isi[0] && x.isi[1]) { this.tunggu.get(id)?.(); this.tunggu.delete(id); if (this.status) this.cocokkanFoto(this.status); }
  }
  /** Samakan isi frame dengan daftar jepretan di server. */
  private cocokkanFoto(s: StatusFoto) {
    const S = this.b.s;
    for (let i = 0; i < Math.max(S.foto.length, s.foto.length); i++) {
      const id = s.foto[i] ?? 0;
      const x = this.paruh.get(id);
      const jadi = id && x?.isi[0] && x.isi[1] ? x : null;
      if (jadi) { if ((S.foto[i] as { id?: number } | null)?.id !== id) { S.foto[i] = Object.assign({ orang: jadi.isi.map((q) => ({ potongan: q!.potongan, orang: q!.orang })), depan: s.depan, efek: jadi.isi.some((q) => q!.efek) ? { t: Math.max(...jadi.isi.map((q) => q!.efek?.t ?? 0)), paket: jadi.isi.map((q) => q!.efek) } : null }, { id }); S.diunduh = false; } S.antre.delete(i); } else {
        S.foto[i] = null;
        if (id) { if (!this.tunggu.has(id)) S.antre.set(i, new Promise<void>((ok) => { this.tunggu.set(id, ok); })); } else S.antre.delete(i);
      }
    }
    S.foto.length = Math.max(s.foto.length, 0);
    // Foto yang diulang tidak perlu dikirim lagi.
    for (const id of [...this.paruh.keys()]) if (!s.foto.includes(id) && s.jepret?.id !== id && this.jadwal?.id !== id) { this.paruh.delete(id); this.kiriman.batal(id * 2 + this.slot); this.tunggu.delete(id); }
    // Potongan kita sendiri hilang, misalnya browsernya menolak menyimpan: minta foto itu diulang.
    if (this.dimuat && !s.jepret) for (const id of s.foto) if (id && id !== this.jadwal?.id && !this.dipotong.has(id) && !this.paruh.get(id)?.isi[this.slot]) this.kirim("gagal", { id });
    this.b.studio?.segar();
  }

  // ---- Halaman ----
  private halaman(s: StatusFoto) {
    const { b } = this;
    if (s.langkah === "kamera") {
      if (this.lokal === "jalan" && !s.siap[this.slot]) this.lokal = "kamera";
      if (this.lokal === "room") return this.room?.segar();
      if (s.siap[this.slot]) this.ganti("tunggu-kamera", () => b.ganti(() => layarTunggu(`Nunggu ${this.namaDia} siapin kamera...`, tombol("Balik cek kamera", () => { this.kirim("siap", { v: false }); this.lokal = "kamera"; }))));
      else this.halamanKamera(() => { this.lokal = "jalan"; this.kirim("siap", { v: true }); });
      return;
    }
    // Baru balik setelah refresh: kameranya perlu nyala lagi sebelum lanjut.
    if (!b.panggung().kamera.hidup && s.langkah !== "hasil") { void this.nyalakanLagi(); return; }
    this.lokal = "jalan";
    if (s.langkah === "pilih") {
      if (s.siap[this.slot]) this.ganti("tunggu-pilih", () => b.ganti(() => layarTunggu(`Pilihanmu aman. Nunggu ${this.namaDia} milih...`)));
      else this.ganti("pilih", () => this.halamanRak());
    } else if (s.langkah === "suit") {
      this.ganti("suit", () => { this.suit = b.ganti(() => layarSuit({ kamu: this.slot, nama: s.nama, pilih: (t) => this.kirim("tangan", { t }), terserah: () => this.kirim("terserah", {}) })); });
      this.suit?.terapkan(s.suit!);
    } else if (s.langkah === "studio") {
      this.ganti(`studio-${s.pilihan!.frame}-${s.pilihan!.latar}-${s.pilihan!.warna}`, () => this.halamanStudio());
      const st = b.studio;
      if (st && !this.jadwal && ((st.ke < b.s.jumlah && s.foto[st.ke] && s.foto[st.ke] !== this.diambil) || s.foto.some((x, i) => !x && i < st.ke))) st.pindah(this.berikut(s));
      this.gambarHitung();
    } else this.ganti("hasil", () => this.halamanHasil());
  }
  private berikut(s: StatusFoto) { for (let i = 0; i < this.b.s.jumlah; i++) if (!s.foto[i]) return i; return this.b.s.jumlah; }
  private ganti(nama: string, f: () => void) {
    if (this.tampil === nama) return;
    this.tampil = nama;
    this.room = null;
    this.suit = null;
    this.hasil = null;
    f();
  }
  private halamanRoom() {
    const { b } = this;
    this.lokal = "room";
    this.ganti("room", () => {
      this.room = b.ganti(() => layarRoom({
        kode: b.o.room, kamu: this.slot, salin: salinTeks, ajakan: b.ajakan(),
        orang: () => { const p = b.o.profil(); const d = b.o.dia(); const aku = { nama: this.status?.nama[this.slot] || rapikanNamaFoto(p.name), look: p.look, ada: true }; const dia = d && { nama: d.nama, look: d.look, ada: d.online }; return this.slot === 0 ? [aku, dia] : [dia, aku]; },
        nama: (nama) => this.kirim("nama", { nama }), keluar: () => b.selesaiDua(), pindah: b.o.onPindah,
        lanjut: () => { this.lokal = "kamera"; if (this.status) this.halaman(this.status); },
      }));
    });
  }
  private halamanKamera(lanjut: () => void, kembali = () => { this.b.panggung().kamera.matikan(); this.halamanRoom(); }) {
    const { b } = this;
    this.ganti("kamera", () => b.ganti(() => layarKamera({ p: b.panggung(), nama: b.s.nama, satuKamera: false, progres: () => b.progres, pantau: (f) => { b.pantau.add(f); return () => b.pantau.delete(f); }, ulangUnduh: () => b.siapkanStudio(), kembali, namaKedua: () => {}, lanjut })));
  }
  /** Izin kamera sudah pernah diberikan: nyalakan langsung. Kalau belum, minta lewat halaman cek kamera. */
  private async nyalakanLagi() {
    if (this.otomatis || this.tampil === "kamera") return;
    this.otomatis = true;
    const { b } = this;
    this.ganti("sambung", () => b.ganti(() => layarTunggu("Balik ke studio...")));
    let boleh = false;
    try { boleh = (await navigator.permissions.query({ name: "camera" as PermissionName })).state === "granted"; } catch { /* Safari lama: lewat halaman cek kamera */ }
    const lanjut = () => { this.lokal = "jalan"; if (this.status) { this.tampil = ""; this.halaman(this.status); } };
    try { if (!boleh) throw new Error("belum"); await b.panggung().kamera.buka(); this.otomatis = false; if (!this.mati) lanjut(); } catch { this.otomatis = false; if (!this.mati) this.halamanKamera(lanjut, () => b.selesaiDua()); }
  }
  private halamanRak() {
    const { b } = this;
    const p = b.panggung();
    const terserah = tombol("Terserah kamu", () => this.kirim("terserah", {}), false, "kecil");
    b.ganti(() => layarRak({
      p, s: b.s, milik: () => b.fotoMilik, unggah: b.bukaFoto, tombol: "Pilih ini", ket: terserah,
      kembali: null, lanjut: () => this.kirim("pilih", { frame: b.s.frame, latar: p.pilihan.latar, warna: p.pilihan.warna.toLowerCase() }),
    }));
    p.onFrame = (bm, m) => this.sambungan.frame(bm, m);
  }
  private halamanStudio() {
    const { b } = this;
    const p = b.panggung();
    const s = this.status!;
    p.pilihan.hapusLatar = true;
    const efek = b.pasangEfek(this.slot, b.o.net.serverNow, () => [this.status!.nama[this.slot] || "Kamu"]);
    const st: Studio = b.ganti(() => layarStudio({
      p, s: b.s, efek: efek.panel, mulai: this.berikut(s), dua: true, status: this.chip,
      kembali: () => this.gantiRak("studio"), selesai: () => this.kirim("selesai", {}),
      jepret: (i, detik) => this.kirim("jepret", { ke: i, detik, jumlah: b.s.jumlah }), batal: () => this.kirim("tunggu", {}),
      ulang: (i) => this.kirim("ulang", { ke: [i] }), berubah: () => { this.rtKotor = true; },
      rapikan: () => this.rapikanAku(), tambahan: this.alat(),
      keluar: () => pastikanKeluar(st.el, b.s.foto.some(Boolean) && !b.s.diunduh, () => b.tutup()),
    }), true);
    b.studio = st;
    p.onFrame = (bm, m) => { this.sambungan.frame(bm, m); efek.frame(bm); };
    p.onLukis = (a) => { const q = this.sumberDia(); const aku: OrangGL = { sumber: p.aku, orang: p.orang }; a.orang = !q ? [aku] : (this.status?.depan ?? 0) === this.slot ? [q, aku] : [aku, q]; efek.lukis(a, aku, q); };
    p.bergerak = () => efek.bergerak || (this.sambungan.video.currentTime !== this.dia.t && !this.sambungan.tanpaVideo);
    // Tata letak otomatis cukup sekali di awal, setelah dua muka terbaca.
    if (!this.sudahRapi) { this.rapikanAku(); this.menungguRapi = true; }
    st.segarOrang();
  }
  private sudahRapi = false;
  private menungguRapi = false;
  private rapikanAku() {
    const p = this.b.panggung();
    const m = [null, null] as (MukaTerukur | null)[];
    m[this.slot] = p.muka[0] ?? null;
    m[this.slotDia] = this.dia.ada ? this.dia.muka : null;
    p.otomatis = true;
    p.orang = rapikanDua(this.slot, m, p.aspekSumber, p.aspek, p.orang);
    this.rtKotor = true;
    p.segarkan();
    return m[0] !== null && m[1] !== null;
  }
  /** Gambar pasangan dari video langsung, atau gambar pelan kalau videonya tidak bisa. */
  private sumberDia(): OrangGL | null {
    const g = this.sambungan.sumber();
    const p = this.b.panggung();
    if (!this.diaDiSini && !this.dia.sumber?.jadi) return null;
    const d = this.dia;
    d.sumber ??= p.perender.sumber();
    if (g) {
      const t = g.g instanceof HTMLVideoElement ? g.g.currentTime : (this.sambungan.gambarPelan ? performance.now() : 0);
      if (t !== d.t) { d.t = t; p.perender.aturMentah(d.sumber, g.g, g.w, g.h, null, true); }
    }
    d.sumber.muka = d.muka ? [d.muka] : [];
    return d.sumber.jadi ? { sumber: d.sumber, orang: d.orang } : null;
  }
  private alat(): HTMLElement[] {
    const mic = tombolFoto("micMati", "Mic", () => { klik(); mic.disabled = true; void this.sambungan.aturMic(!this.sambungan.mic).catch(() => { this.b.studio && (this.b.studio.el.querySelector(".pitaFoto span")!.textContent = "Mic-nya belum diizinkan browser."); }).then(() => { mic.disabled = false; mic.setAttribute("aria-pressed", String(this.sambungan.mic)); mic.replaceChildren(ikonFoto(this.sambungan.mic ? "mic" : "micMati"), h("span", {}, "Mic")); }); }, true);
    mic.setAttribute("aria-pressed", String(this.sambungan.mic));
    const depan = tombolFoto("depan", "Di depan", () => { klik(); this.kirim("depan", { s: this.status?.depan === this.slot ? this.slotDia : this.slot }); }, true);
    const tukar = tombolFoto("tukar", "Tukar", () => { klik(); const p = this.b.panggung(); const x = p.orang.letak.x; p.orang.letak.x = this.dia.orang.letak.x; p.segarkan(); this.sambungan.kirimRt({ tukar: x }, true); this.rtKotor = true; this.b.studio?.segarOrang(); }, true);
    return [mic, depan, tukar];
  }
  /** Foto yang sudah pernah keluar dari mulut kuda nil di laptop ini. Ganti frame atau latar tidak mencetaknya ulang. */
  private sudahKeluar = "";
  private halamanHasil() {
    const { b } = this;
    const p = b.panggung();
    const cetakan = `${this.status!.sesi}-${this.status!.foto.join("-")}`;
    p.jedakan(true);
    const lanjutkan = () => p.jedakan(false);
    this.hasil = b.ganti(() => layarHasil({
      s: b.s, langsung: this.sudahKeluar === cetakan || (this.status?.cetakAt != null && b.o.net.serverNow() > this.status.cetakAt + 1500), terbuka: () => { this.sudahKeluar = cetakan; }, tenang: b.o.tenang,
      siapkan: async (lapor) => { const k = await b.siapkanCetak(lapor); this.kirim("siapCetak", {}); return k; },
      tungguMulai: async () => { while (!this.mati && this.status?.langkah === "hasil" && (this.status.cetakAt === null || b.o.net.serverNow() < this.status.cetakAt)) await new Promise((ok) => setTimeout(ok, 15)); },
      ulang: (ke) => { lanjutkan(); this.kirim("ulang", { ke }); }, gantiFrame: () => { lanjutkan(); this.gantiRak("hasil"); },
      baru: () => { lanjutkan(); this.kirim("baru", {}); }, keluar: () => b.tutup(),
      pajang: b.o.onPajang ? () => { const mau = !this.status!.pajang[this.slot]; this.kirim("pajang", { v: mau }); return mau ? (this.status!.pajang[this.slotDia] ? "Dipajang!" : `Nunggu ${this.namaDia} setuju juga.`) : "Batal dipajang."; } : undefined,
    }));
    if (this.status?.langkah === "hasil") p.jedakan(true);
  }
  private pasangDinding() { void this.b.siapkanCetak(() => {}).then((k) => { this.b.o.onPajang?.(`dua-${this.status!.sesi}-${this.status!.foto.join("-")}`, k); this.hasil?.kabari("Sudah dipajang di dinding lobby. Siapa pun boleh menurunkannya."); }); }
  /** Salah satu mengganti frame atau latar, dan dua laptop ikut berubah. */
  private gantiRak(dari: "studio" | "hasil") {
    const { b } = this;
    const p = b.panggung();
    this.tampil = "ganti";
    const s = this.status!;
    const awal = { ...s.pilihan! };
    const lama = b.s.frame;
    const orang = p.orang;
    p.onLukis = null;
    p.onFrame = (bm, m) => this.sambungan.frame(bm, m);
    p.jedakan(false);
    const balik = () => { b.s.gantiFrame(lama); Object.assign(p.pilihan, { latar: awal.latar, warna: awal.warna }); p.orang = orang; void p.pasangLatar(); this.tampil = ""; if (this.status) this.halaman(this.status); };
    const ket = h("p", { class: "ketFoto" });
    const jumlah = s.foto.filter(Boolean).length;
    const lihat = (_x?: PilihanRak) => { ket.textContent = b.s.jumlah !== s.foto.length && dari === "hasil" ? `Frame ini isinya ${b.s.jumlah} foto, kalian punya ${jumlah}.` : ""; };
    b.ganti(() => layarRak({
      p, s: b.s, milik: () => b.fotoMilik, unggah: b.bukaFoto, tombol: "Pakai ini", ket, ubah: lihat, kembali: balik,
      lanjut: () => { p.orang = orang; const x = { frame: b.s.frame, latar: p.pilihan.latar, warna: p.pilihan.warna.toLowerCase() }; if (x.latar === "kita") this.latarTerkirim = 0; this.tampil = ""; this.kirim("ganti", x); if (b.s.jumlah > jumlah && dari === "hasil") this.kirim("ulang", { ke: Array.from({ length: Math.min(4, b.s.jumlah) }, (_, i) => i).filter((i) => !s.foto[i]) }); },
    }));
  }

  // ---- Jepret bersama ----
  private detak() {
    const s = this.status;
    const j = this.jadwal;
    if (s && j && this.tampil.startsWith("studio")) this.gambarHitung();
    if (j && this.b.o.net.serverNow() >= j.saat) { this.jadwal = null; if (this.diambil !== j.id) void this.ambil(j.id, j.ke); }
    // Posisi dikirim saat berubah, dan diulang tiap detik untuk berjaga-jaga.
    const t = performance.now();
    if (this.diaDiSini && (this.rtKotor || t - this.rtKabar > 1000) && this.b.p) {
      const p = this.b.p;
      const m = p.muka[0];
      if (this.sambungan.kirimRt({ o: p.orang, m: m ?? null, a: p.aspekSumber } satisfies Rt)) { this.rtKotor = false; this.rtKabar = t; }
    }
    // Efek dikabarkan 15 kali per detik selama ada yang aktif, lalu sekali lagi setelah selesai.
    const e = this.b.efek;
    if (e && this.diaDiSini && t - this.efekKabar > 66 && (e.perluKirim || !this.efekSepi)) { const sepi = !e.perluKirim; if (this.sambungan.kirimRt({ e: e.amat.paket } satisfies Rt)) { this.efekSepi = sepi; this.efekKabar = t; } }
    if (this.menungguRapi && this.tampil.startsWith("studio") && this.rapikanAku()) { this.menungguRapi = false; this.sudahRapi = true; this.b.studio?.segarOrang(); }
  }
  private gambarHitung() {
    const j = this.jadwal;
    const st = this.b.studio;
    if (!st) return;
    if (!j) { if (this.menghitung) { this.menghitung = false; st.hitung(null, this.diambil === this.jepretTadi ? 0 : -1); } return; }
    if (this.diambil === j.id) return;
    if (st.ke !== j.ke) st.pindah(j.ke);
    this.menghitung = true;
    this.jepretTadi = j.id;
    const sisa = (j.saat - this.b.o.net.serverNow()) / 1000;
    const dari = Math.round((j.saat - j.mulai) / 1000);
    if (sisa > 0) st.hitung(Math.min(dari, Math.ceil(sisa)), dari, j.oleh === this.slot ? undefined : this.namaDia);
  }
  private jadwal: StatusFoto["jepret"] = null;
  private pelatuk: ReturnType<typeof setTimeout> | undefined;
  private menghitung = false;
  private jepretTadi = 0;
  private async ambil(id: number, ke: number) {
    this.diambil = id;
    this.dipotong.add(id);
    const { b } = this;
    const p = b.panggung();
    const orang = structuredClone(p.orang);
    const efek = b.efek?.rekam() ?? null;
    try {
      this.catatWaktu(id);
      const siap = p.potret();
      this.menghitung = false;
      b.studio?.hitung(null, 0);
      b.studio?.kilat();
      b.s.antre.set(ke, new Promise<void>((ok) => { this.tunggu.set(id, ok); }));
      b.studio?.tersimpan(ke);
      const potongan = await (await siap).jadi;
      if (this.mati) return;
      this.isiParuh(id, ke, this.slot, { potongan, orang, efek });
      this.dipotong.delete(id);
      void simpanFoto({ sesi: this.kunci, id, ke, slot: this.slot, potongan, orang, efek });
      void this.kirimParuh(id);
    } catch { this.diambil = 0; this.dipotong.delete(id); b.s.antre.delete(ke); this.kirim("gagal", { id }); }
  }
  /** Dibaca tes: jam server saat foto benar-benar diambil. */ readonly waktuJepret = new Map<number, number>();
  private catatWaktu(id: number) { this.waktuJepret.set(id, this.b.o.net.serverNow()); }
  private async kirimParuh(id: number) {
    const x = this.paruh.get(id);
    const q = x?.isi[this.slot];
    if (!q || !this.diaDiSini) return;
    const { data, panjang } = await bungkus([q.potongan.warna, ...(q.potongan.alfa ? [q.potongan.alfa] : [])]);
    const meta: MetaFoto = { jenis: "foto", id, ke: x!.ke, slot: this.slot, panjang, w: q.potongan.w, h: q.potongan.h, muka: q.potongan.muka, aspek: q.potongan.aspek, orang: q.orang, efek: q.efek };
    await this.kiriman.kirim(id * 2 + this.slot, data, meta);
  }
  private async berkasUtuh(d: Uint8Array<ArrayBuffer>, meta: MetaFoto | MetaLatar) {
    if (meta.jenis === "latar") {
      const bm = await createImageBitmap(new Blob([d], { type: "image/jpeg" }));
      const k = document.createElement("canvas");
      k.width = bm.width; k.height = bm.height;
      k.getContext("2d")!.drawImage(bm, 0, 0);
      bm.close();
      this.latarSampai = { sesi: meta.sesi, k };
      if (this.status) this.urusLatar(this.status);
      return;
    }
    if (meta.slot !== this.slotDia) return;
    const [warna, alfa] = bukaBungkus(d, meta.panjang, ["image/jpeg", "image/png"]);
    const p: Paruh = { potongan: { w: meta.w, h: meta.h, warna: warna!, alfa: alfa ?? null, muka: meta.muka, aspek: meta.aspek }, orang: meta.orang, efek: meta.efek };
    this.isiParuh(meta.id, meta.ke, this.slotDia, p);
    void simpanFoto({ sesi: this.kunci, id: meta.id, ke: meta.ke, slot: this.slotDia, ...p });
  }
  /** Latar milik salah satu dikirim ke laptop pasangannya saja, tidak lewat penyimpanan mana pun. */
  private urusLatar(s: StatusFoto) {
    const { b } = this;
    const p = b.panggung();
    if (s.milik.latar === this.slot) {
      if (b.fotoMilik && this.latarTerkirim !== s.sesi && this.diaDiSini) { this.latarTerkirim = s.sesi; b.fotoMilik.toBlob((x) => { if (x) void x.arrayBuffer().then((a) => this.kiriman.kirim(0x7000_0000 + (Math.floor(Math.random() * 0xffffff)), new Uint8Array(a), { jenis: "latar", sesi: s.sesi } satisfies MetaLatar)); }, "image/jpeg", 0.88); }
      return;
    }
    if (this.latarSampai?.sesi === s.sesi && p.pilihan.milik !== this.latarSampai.k) { b.pakaiMilik(this.latarSampai.k); void p.pasangLatar(); }
  }
  /** Kabari foto pasangan mana saja yang sudah utuh di sini. Sisanya akan dia kirim lagi. */
  private kabariPunya() { if (this.status?.foto.some(Boolean)) this.sambungan.kirimRt({ punya: this.status.foto.filter((id) => id && this.paruh.get(id)?.isi[this.slotDia]) } satisfies Rt, true); }
  private terimaRt(m: Rt & { tukar?: number }) {
    const { b } = this;
    if (m.o) { this.dia.orang = m.o; this.dia.ada = true; b.p?.segarkan(); }
    if (m.m !== undefined) this.dia.muka = m.m;
    if (m.a) this.dia.aspek = m.a;
    if (m.e) this.b.efek?.dariDia(this.slotDia, m.e, () => this.dia.orang, () => this.dia.aspek);
    if (typeof m.tukar === "number" && b.p) { const tadi = b.p.orang.letak.x; void tadi; b.p.orang.letak.x = m.tukar; b.p.segarkan(); this.rtKotor = true; b.studio?.segarOrang(); }
    if (m.punya && this.status) for (const id of this.status.foto) if (id && !m.punya.includes(id) && this.paruh.get(id)?.isi[this.slot]) void this.kirimParuh(id);
  }

  tutup() {
    if (this.mati) return;
    this.mati = true;
    clearInterval(this.jam);
    clearTimeout(this.pelatuk);
    for (const f of this.lepas) f();
    this.sambungan.tutup();
    this.kiriman.tutup();
    if (this.dia.sumber && this.b.p) this.b.p.perender.buangSumber(this.dia.sumber);
    if (this.b.p) { this.b.p.onLukis = null; this.b.p.onFrame = null; }
    // Sesi selesai: foto sementara di laptop ini dihapus.
    void hapusSesi(this.kunci);
    this.b.o.net.kirim({ t: "mesin", id: null });
    aturUrl(this.b.o.room, false);
  }
}
/** Selama di mode dua laptop, alamatnya menunjuk ke photobooth. Jadi refresh langsung balik ke sini. */
function aturUrl(room: string, foto: boolean) {
  const u = new URL(location.href);
  u.searchParams.set("room", room);
  if (foto) u.searchParams.set("ke", "foto"); else u.searchParams.delete("ke");
  history.replaceState(null, "", u);
}
