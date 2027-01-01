import { BINER_GAMBAR, GAMBAR_CADANGAN, KURSI_FOTO, SISI_FOTO_RAMAI, type StatusFoto } from "../../../shared/foto";
import type { OrangDuduk } from "../../../shared/machines";
import { WARNA_PEMAIN } from "../../../shared/protocol";
import { h } from "../../ui/dom";
import { salinTeks } from "../../ui/hud";
import { type Orang, orangBaru, rapikanDua, rapikanRamai, urutLukis } from "../adegan";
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
import { layarUndian, type LayarUndian } from "../layar/undian";
import type { MukaTerukur } from "../otak/potong";
import type { Potongan } from "../panggung";
import { ikonFoto, tombolFoto } from "../seni/ikon";
import { bukaBungkus, bungkus, Kiriman } from "./kirim";
import { Pengemas, siluet } from "./pengemas";
import { type Mutu, Sambungan, TEKS_MUTU } from "./sambungan";

interface Paruh { potongan: Potongan; orang: Orang; efek: PaketEfek | null }
interface MetaFoto { jenis: "foto"; id: number; ke: number; slot: number; panjang: number[]; w: number; h: number; muka: MukaTerukur[]; orang: Orang; aspek: number; efek: PaketEfek | null }
interface MetaLatar { jenis: "latar"; sesi: number }
/** Kabar cepat antar laptop. */
interface Rt { o?: Orang; m?: MukaTerukur | null; a?: number; punya?: number[]; e?: PaketEfek }

/** Foto seseorang yang belum sampai selama ini dikirim ulang lewat server. */
const TUNGGU_FOTO = 25_000;
/** Satu laptop lain, dan orangnya seperti yang terakhir dia kabarkan. */
export class Teman {
  orang: Orang = orangBaru();
  muka: MukaTerukur | null = null;
  aspek = 16 / 9;
  ada = false;
  sumber: Sumber | null = null;
  t = -1;
  /** Bagian fotonya yang sudah sampai di sini, 0 sampai 1. Null kalau tidak ada yang sedang dikirim. */ progres: number | null = null;
  /** Siluet sudah dilukis sebagai sumbernya. */ bayangan = false;
  sambungan!: Sambungan;
  kiriman!: Kiriman;
  constructor(readonly kursi: number) {}
}

/** Photobooth di dua sampai empat laptop. Langkahnya ditentukan server, videonya langsung antar laptop. */
export class AlurDua {
  status: StatusFoto | null = null;
  readonly teman = new Map<number, Teman>();
  private pengemas = new Pengemas();
  private antreWs: Promise<void> = Promise.resolve();
  private cadanganAt = 0;
  private efekKabar = 0;
  private memuatKabar = -Infinity;
  /** "Sip, lanjut" sudah ditekan, tapi server belum mengakuinya. Ditekan saat sambungan putus pun tidak boleh hilang. */ private mintaSiap: number | null = null;
  private efekSepi = true;
  private paruh = new Map<number, { ke: number; isi: Map<number, Paruh> }>();
  private tunggu = new Map<number, () => void>();
  private lokal: "room" | "kamera" | "jalan" = "room";
  private tampil = "";
  private room: LayarRoom | null = null;
  private suit: LayarSuit | null = null;
  private undian: LayarUndian | null = null;
  /** Halaman tunggu dengan sisa waktunya. */ private tungguan: { tulis: (t: string) => void; teks: string } | null = null;
  private hasil: ReturnType<typeof layarHasil> | null = null;
  private lepas: (() => void)[] = [];
  private jam: ReturnType<typeof setInterval>;
  private rtKotor = true;
  private rtKabar = 0;
  private diambil = 0;
  /** Foto yang potongannya masih dikerjakan di belakang layar. Belum ada bukan berarti hilang. */ private dipotong = new Set<number>();
  private dimuat = false;
  private mati = false;
  private chip = h("div", { class: "mutuFoto", role: "status" }, h("i", {}), h("span", {}));
  private otomatis = false;
  private latarSampai: { sesi: number; k: HTMLCanvasElement } | null = null;
  /** Kursi yang sudah dikirimi latar milik kita di sesi ini. */ private latarTerkirim = new Set<number>();

  constructor(private b: Photobooth) {
    const { net } = b.o;
    b.s.mode = "dua";
    b.siapkanStudio();
    this.lepas.push(
      net.on("game", (m) => { if (m.tipe === "status") void this.terapkan(m.isi as StatusFoto); }),
      net.on("halo", () => { net.kirim({ t: "mesin", id: "foto" }); net.kirim({ t: "game", tipe: "minta", isi: {} }); this.cekDia(); }),
      net.on("pemain", () => queueMicrotask(() => this.cekDia())),
      net.on("mesin", () => queueMicrotask(() => this.cekDia())),
      net.on("sesi", () => queueMicrotask(() => this.cekDia())),
    );
    const biner = (d: ArrayBuffer) => { const x = new Uint8Array(d); if (x[1] === BINER_GAMBAR && x.length > 8) this.teman.get(x[0]!)?.sambungan.terimaGambar(x.slice(8)); };
    net.biner.add(biner);
    this.lepas.push(() => net.biner.delete(biner));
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
  get slot() { return this.b.o.kamu(); }
  /** Orang di laptop lain yang pertama. Berdua, dialah pasangannya. */
  get dia() { return this.temanLain[0] ?? this.kosong; }
  private kosong = new Teman(-1);
  private get temanLain() { return [...this.teman.values()].sort((a, b) => a.kursi - b.kursi); }
  /** Sambungan ke pasangan. Dipakai tes. */
  get sambungan() { return this.dia.sambungan; }
  get kiriman() { return this.dia.kiriman; }
  /** Tiga laptop atau lebih, sedang di booth atau sudah dalam satu sesi. */
  private get ramai() { return this.status?.ramai === true || (this.status?.langkah !== "studio" && this.status?.langkah !== "hasil" && this.diBooth().length > 1); }
  /** Ikut di sesi yang sedang berjalan. */
  private get ikut() { const s = this.status; return !s || s.langkah === "kamera" || s.peserta.includes(this.slot); }
  private get slotDia() { return this.status?.peserta.find((k) => k !== this.slot) ?? this.dia.kursi; }
  private diBooth(): OrangDuduk[] { return this.b.o.teman(); }
  private hadir(k: number) { return this.diBooth().find((x) => x.kursi === k)?.online === true; }
  /** Berapa orang lain yang gambarnya sudah kelihatan di sini. Dipakai tes. */
  get temanSiap() { return this.temanLain.filter((t) => t.sumber?.jadi && t.muka).length; }
  namaKursi(k: number) { return this.status?.nama[k] || this.diBooth().find((x) => x.kursi === k)?.nama || (this.ramai ? "Teman" : "Pasanganmu"); }
  get namaDia() { return this.status?.nama[this.slotDia] || this.b.o.dia()?.nama || "Pasanganmu"; }

  private bikinTeman(k: number): Teman {
    const t = new Teman(k);
    const { net } = this.b.o;
    t.sambungan = new Sambungan({
      net, room: this.b.o.room, kamu: () => this.slot, kursi: k, pengemas: this.pengemas, ramai: () => this.teman.size > 1,
      gerbang: () => (this.antreWs = this.antreWs.then(() => new Promise((ok) => setTimeout(ok, 45)))),
      onMutu: () => this.gambarMutu(), onRt: (x) => this.terimaRt(t, x as Rt), onKabar: (x) => t.kiriman.terimaKabar(x),
      onBagian: (i, n, d) => t.kiriman.terimaBagian(i, n, d), onJalur: () => { t.kiriman.lanjutkan(); this.kabariPunya(t); this.rtKotor = true; },
    });
    t.kiriman = new Kiriman(() => t.sambungan.jalur(), (_id, d, meta) => { t.progres = null; void this.berkasUtuh(t, d, meta as MetaFoto | MetaLatar); }, (_id, f, meta) => { if ((meta as MetaFoto).jenis === "foto") { t.progres = f; this.gambarMutu(); } });
    const look = this.diBooth().find((x) => x.kursi === k)?.look;
    if (look) void siluet(look, "#35607A").then((g) => { if (!this.mati) t.sambungan.siluet = g; }, () => {});
    return t;
  }
  private buangTeman(t: Teman) { this.teman.delete(t.kursi); t.sambungan.tutup(); t.kiriman.tutup(); if (t.sumber && this.b.p) this.b.p.perender.buangSumber(t.sumber); this.b.efek?.lain.delete(t.kursi); }

  /** Ada yang datang, pergi, atau baru tersambung lagi. */
  private cekDia() {
    if (this.mati) return;
    this.room?.segar();
    const s = this.status;
    // Yang sedang menunggu giliran tidak melihat dan tidak dilihat peserta sesi ini.
    const boleh = (k: number) => !s || s.langkah === "kamera" || (s.peserta.includes(k) && s.peserta.includes(this.slot));
    const ada = this.diBooth().filter((x) => boleh(x.kursi));
    const baru: Teman[] = [];
    for (const x of ada) if (x.online) {
      let t = this.teman.get(x.kursi);
      if (!t) { t = this.bikinTeman(x.kursi); this.teman.set(x.kursi, t); }
      if (!this.tersambung.has(x.kursi)) { this.tersambung.add(x.kursi); baru.push(t); }
    }
    for (const k of [...this.tersambung]) if (!ada.some((x) => x.kursi === k && x.online)) this.tersambung.delete(k);
    // Berdua, tempat pasangan yang terputus ditahan supaya gambarnya tidak hilang. Ramai-ramai, yang pergi langsung dilepas.
    for (const t of [...this.teman.values()]) if (!this.tersambung.has(t.kursi) && !(s && !s.ramai && s.peserta.includes(t.kursi)) && !this.b.o.teman().some((x) => x.kursi === t.kursi && boleh(x.kursi))) this.buangTeman(t);
    for (const t of baru) t.sambungan.mulai();
    for (const t of this.teman.values()) if (!baru.includes(t)) t.sambungan.sesuaikan();
    if (baru.length) this.rtKotor = true;
    this.gambarMutu();
  }
  private tersambung = new Set<number>();
  /** Berdua: satu kalimat. Ramai-ramai: titik kecil di samping nama tiap orang, dan fotonya yang sedang datang. */
  private gambarMutu() {
    if (this.mati) return;
    const semua = this.temanLain;
    this.chip.classList.toggle("ramai", this.ramai);
    if (this.ramai) {
      const warna = (t: Teman) => (!this.hadir(t.kursi) || t.sambungan.mutu === "putus" ? "abu" : t.sambungan.mutu === "bagus" ? "hijau" : "kuning");
      const isi = semua.map((t) => [warna(t), `${this.namaKursi(t.kursi)}${t.progres !== null && t.progres < 1 ? ` ${Math.round(t.progres * 100)}%` : ""}`, !this.hadir(t.kursi) ? "Terputus" : TEKS_MUTU[t.sambungan.mutu]] as const);
      const kunci = JSON.stringify(isi);
      if (this.chip.dataset.kunci === kunci) return;
      this.chip.dataset.kunci = kunci;
      this.chip.replaceChildren(...isi.map(([w, n, ket]) => h("span", { "data-mutu": w, title: ket }, h("i", {}), n)));
      return;
    }
    if (this.chip.dataset.kunci) { delete this.chip.dataset.kunci; this.chip.replaceChildren(h("i", {}), h("span", {})); }
    const hilang = !this.hadir(this.slotDia);
    const m: Mutu = this.dia.sambungan?.mutu ?? "menyambung";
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
    // Nama yang tercetak: semua yang ikut, termasuk yang sudah pergi tapi ada di fotonya.
    const tercetak = [...new Set([...s.peserta, ...s.isi.flat()])].sort((x, y) => x - y);
    b.s.nama = tercetak.length ? tercetak.map((k) => s.nama[k] ?? "") : s.nama.slice(0, 2);
    if (lama?.peserta.join() !== s.peserta.join() || lama?.langkah !== s.langkah) { this.cekDia(); if (lama?.peserta.join() !== s.peserta.join()) { this.sudahRapi = false; if (s.langkah === "studio" && this.tampil.startsWith("studio")) this.menungguRapi = true; } }
    if (lama?.sesi !== s.sesi) {
      // Sesi baru, atau balik setelah refresh: ambil lagi foto yang tersimpan di laptop ini.
      this.dimuat = false;
      const kunci = this.kunci;
      for (const x of await bacaFoto(kunci)) if (!this.paruh.get(x.id)?.isi.has(x.slot)) this.isiParuh(x.id, x.ke, x.slot, { potongan: x.potongan, orang: x.orang, efek: x.efek as PaketEfek | null });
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
    // Satu laptop gagal menangkapnya, atau ada yang mengulang: tanpa kabar, fotonya seperti hilang begitu saja di layar yang lain.
    const kosong = s.ramai && s.langkah === "studio" && lama?.langkah === "studio" && lama.sesi === s.sesi ? s.foto.findIndex((id, i) => !id && lama.foto[i]) : -1;
    if (kosong >= 0) this.b.studio?.kabar(`Foto ${kosong + 1} perlu dijepret lagi.`);
    if (s.ramai) return;
    if (s.langkah === "hasil" && s.pajang[this.slotDia] && !s.pajang[this.slot] && !lama?.pajang[this.slotDia]) this.hasil?.kabari(`${this.namaDia} mau majang foto ini di lobby. Tekan "Pajang di lobby" kalau kamu setuju.`);
    const setuju = (x: StatusFoto | null) => x !== null && x.peserta.length > 1 && x.peserta.every((k) => x.pajang[k]);
    if (s.langkah === "hasil" && setuju(s) && !setuju(lama)) this.pasangDinding();
  }
  private get kunci() { return `dua-${this.b.o.room}-${this.status?.sesi ?? 0}`; }
  private isiParuh(id: number, ke: number, slot: number, p: Paruh) {
    const x = this.paruh.get(id) ?? { ke, isi: new Map<number, Paruh>() };
    x.isi.set(slot, p);
    this.paruh.set(id, x);
    if (this.status) this.cocokkanFoto(this.status);
    // Daftar isinya baru datang bersama status, jadi yang menunggu dilepas begitu semua orangnya ada.
    if (this.utuh(id)) { this.tunggu.get(id)?.(); this.tunggu.delete(id); }
  }
  /** Semua orang yang seharusnya ada di foto ini sudah sampai. */
  private utuh(id: number) { const i = this.status?.foto.indexOf(id) ?? -1; const butuh = this.status?.isi[i]; const x = this.paruh.get(id); return id > 0 && x !== undefined && butuh !== undefined && butuh.length > 0 && butuh.every((k) => x.isi.has(k)); }
  /** Samakan isi frame dengan daftar jepretan di server. */
  private cocokkanFoto(s: StatusFoto) {
    const S = this.b.s;
    for (let i = 0; i < Math.max(S.foto.length, s.foto.length); i++) {
      const id = s.foto[i] ?? 0;
      if (this.utuh(id)) {
        const kursi = s.isi[i]!;
        const depan = kursi.indexOf(s.depan);
        const kunci = `${id} ${depan}`;
        if ((S.foto[i] as { kunci?: string } | null)?.kunci !== kunci) {
          const q = kursi.map((k) => this.paruh.get(id)!.isi.get(k)!);
          const urut = s.ramai ? urutLukis(kursi.length, depan) : depan === 0 ? [1, 0] : [0, 1];
          S.foto[i] = Object.assign({ orang: q.map((x) => ({ potongan: x.potongan, orang: x.orang })), urut, kursi: [...kursi], efek: q.some((x) => x.efek) ? { t: Math.max(...q.map((x) => x.efek?.t ?? 0)), paket: q.map((x) => x.efek) } : null }, { id, kunci });
          S.diunduh = false;
        }
        S.antre.delete(i);
        this.tunggu.get(id)?.(); this.tunggu.delete(id);
      } else {
        S.foto[i] = null;
        if (id) { if (!this.tunggu.has(id)) S.antre.set(i, new Promise<void>((ok) => { this.tunggu.set(id, ok); })); } else S.antre.delete(i);
      }
    }
    S.foto.length = Math.max(s.foto.length, 0);
    // Foto yang diulang tidak perlu dikirim lagi.
    for (const id of [...this.paruh.keys()]) if (!s.foto.includes(id) && s.jepret?.id !== id && this.jadwal?.id !== id) { this.paruh.delete(id); for (const t of this.teman.values()) t.kiriman.batal(id * KURSI_FOTO + this.slot); this.tunggu.delete(id); }
    // Potongan kita sendiri hilang, misalnya browsernya menolak menyimpan: minta foto itu diulang.
    if (this.dimuat && !s.jepret && s.peserta.includes(this.slot)) s.foto.forEach((id, i) => { if (id && s.isi[i]?.includes(this.slot) && id !== this.jadwal?.id && !this.dipotong.has(id) && !this.paruh.get(id)?.isi.has(this.slot)) this.kirim("gagal", { id }); });
    this.b.studio?.segar();
  }

  // ---- Halaman ----
  private halaman(s: StatusFoto) {
    const { b } = this;
    if (!this.ikut) { this.lokal = this.lokal === "room" ? "room" : "kamera"; return this.ganti("giliran", () => this.menunggu("Mereka lagi foto bareng. Kamu ikut di sesi berikutnya, ya", tombol("Balik ke lobby", () => b.tutup()))); }
    if (s.langkah === "kamera") {
      if (this.lokal === "jalan" && !s.siap[this.slot]) this.lokal = "kamera";
      if (this.lokal === "room") return this.room?.segar();
      if (s.siap[this.slot]) this.ganti("tunggu-kamera", () => this.menunggu(this.ramai ? "Nunggu yang lain siapin kamera..." : `Nunggu ${this.namaDia} siapin kamera...`, tombol("Balik cek kamera", () => { this.mintaSiap = null; this.kirim("siap", { v: false }); this.lokal = "kamera"; })));
      else this.halamanKamera(() => { this.lokal = "jalan"; this.mintaSiap = performance.now(); this.kirim("siap", { v: true }); }, () => { this.mintaSiap = null; this.b.panggung().kamera.matikan(); this.halamanRoom(); });
      return;
    }
    // Baru balik setelah refresh: kameranya perlu nyala lagi sebelum lanjut.
    if (!b.panggung().kamera.hidup && s.langkah !== "hasil") { void this.nyalakanLagi(); return; }
    this.lokal = "jalan";
    if (s.langkah === "pilih") {
      if (s.siap[this.slot]) this.ganti("tunggu-pilih", () => this.menunggu(this.ramai ? "Pilihanmu aman. Nunggu yang lain milih..." : `Pilihanmu aman. Nunggu ${this.namaDia} milih...`));
      else this.ganti("pilih", () => this.halamanRak());
    } else if (s.langkah === "suit") {
      this.ganti("suit", () => { this.suit = b.ganti(() => layarSuit({ kamu: s.peserta[0] === this.slot ? 0 : 1, nama: [s.nama[s.peserta[0]!] ?? "", s.nama[s.peserta[1]!] ?? ""], pilih: (t) => this.kirim("tangan", { t }), terserah: () => this.kirim("terserah", {}) })); });
      this.suit?.terapkan(s.suit!);
    } else if (s.langkah === "undian") {
      this.ganti("undian", () => { this.undian = b.ganti(() => layarUndian({ kamu: this.slot, orang: s.peserta.map((k) => this.orangUndi(k)), pilih: (t) => this.kirim("tangan", { t }), terserah: () => this.kirim("terserah", {}) })); });
      this.undian?.terapkan(s.undian!);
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
    this.undian = null;
    this.tungguan = null;
    this.hasil = null;
    f();
  }
  private menunggu(teks: string, ...isi: Node[]) { const l = this.b.ganti(() => layarTunggu(teks, ...isi)); this.tungguan = { tulis: l.tulis, teks }; }
  private orangUndi(kursi: number) {
    const aku = kursi === this.slot;
    const x = aku ? null : this.diBooth().find((q) => q.kursi === kursi);
    return { kursi, nama: this.namaKursi(kursi) || "Kamu", look: aku ? this.b.o.profil().look : (x?.look ?? this.b.o.profil().look), warna: WARNA_PEMAIN[this.b.o.pid(kursi)] };
  }
  private halamanRoom() {
    const { b } = this;
    this.lokal = "room";
    this.ganti("room", () => {
      this.room = b.ganti(() => layarRoom({
        kode: b.o.room, salin: salinTeks, ajakan: b.ajakan(), namaku: this.status?.nama[this.slot] || rapikanNamaFoto(b.o.profil().name),
        orang: () => {
          const p = b.o.profil();
          const aku = { nama: this.status?.nama[this.slot] || rapikanNamaFoto(p.name), look: p.look, ada: true, kursi: this.slot };
          const booth = this.diBooth().map((x) => ({ nama: x.nama, look: x.look, ada: x.online, kursi: x.kursi }));
          // Pasangan yang masih di lobby tetap ditunjukkan, supaya kelihatan siapa yang ditunggu.
          const d = b.o.dia();
          if (!booth.length && d) booth.push({ nama: d.nama, look: d.look, ada: d.online, kursi: this.slot === 0 ? 1 : 0 });
          return [aku, ...booth].sort((x, y) => x.kursi - y.kursi);
        },
        nama: (nama) => this.kirim("nama", { nama }), kembali: () => b.selesaiDua(), keluar: () => b.tutup(), pindah: b.o.onPindah,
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
    const terserah = tombol(this.status?.ramai ? "Terserah kalian" : "Terserah kamu", () => this.kirim("terserah", {}), false, "kecil");
    b.ganti(() => layarRak({
      p, s: b.s, milik: () => b.fotoMilik, unggah: b.bukaFoto, tombol: "Pilih ini", ket: terserah,
      kembali: null, lanjut: () => this.kirim("pilih", { frame: b.s.frame, latar: p.pilihan.latar, warna: p.pilihan.warna.toLowerCase() }),
    }));
    p.onFrame = (bm, m) => this.kirimFrame(bm, m);
  }
  private halamanStudio() {
    const { b } = this;
    const p = b.panggung();
    const s = this.status!;
    const ramai = s.ramai;
    p.pilihan.hapusLatar = true;
    const efek = b.pasangEfek(this.slot, b.o.net.serverNow, () => [this.status!.nama[this.slot] || "Kamu"]);
    const st: Studio = b.ganti(() => layarStudio({
      p, s: b.s, efek: efek.panel, mulai: this.berikut(s), dua: true, status: this.chip,
      kembali: () => this.gantiRak("studio"), selesai: () => this.kirim("selesai", {}),
      jepret: (i, detik) => { if (b.o.net.status !== "tersambung") return b.studio?.kabar("Sambunganmu lagi putus. Tunggu sebentar, lalu tekan Jepret lagi."); this.kirim("jepret", { ke: i, detik, jumlah: b.s.jumlah }); }, batal: () => this.kirim("tunggu", {}),
      ulang: (i) => this.kirim("ulang", { ke: [i] }), berubah: () => { this.rtKotor = true; },
      rapikan: () => this.rapikanAku(), tambahan: this.alat(),
      keluar: () => pastikanKeluar(st.el, b.s.foto.some(Boolean) && !b.s.diunduh, () => b.tutup()),
    }), true);
    b.studio = st;
    p.onFrame = (bm, m) => { this.kirimFrame(bm, m); efek.frame(bm); };
    p.onLukis = (a) => {
      const aku: OrangGL = { sumber: p.aku, orang: p.orang };
      const lain = this.temanLain.flatMap((t) => { const gl = this.sumberTeman(t); return gl ? [{ kursi: t.kursi, gl }] : []; });
      const semua = [{ kursi: this.slot, gl: aku }, ...lain];
      const kini = this.status!;
      const urutan = ramai ? urutLukis(kini.peserta.length, kini.peserta.indexOf(kini.depan)).map((i) => kini.peserta[i]!) : [...kini.peserta].sort((x, y) => Number(x === kini.depan) - Number(y === kini.depan));
      a.orang = urutan.flatMap((k) => { const x = semua.find((q) => q.kursi === k); return x ? [x.gl] : []; });
      efek.lukis(a, aku, lain);
    };
    p.bergerak = () => efek.bergerak || this.temanLain.some((t) => t.sambungan.video.currentTime !== t.t && !t.sambungan.tanpaVideo);
    // Tata letak otomatis cukup sekali di awal, setelah dua muka terbaca.
    if (!this.sudahRapi) { this.rapikanAku(); this.menungguRapi = true; }
    st.segarOrang();
  }
  private sudahRapi = false;
  private menungguRapi = false;
  private rapikanAku() {
    const p = this.b.panggung();
    const { peserta, ramai } = this.status!;
    const m = peserta.map((k) => { const t = this.teman.get(k); return k === this.slot ? (p.muka[0] ?? null) : t?.ada ? t.muka : null; });
    p.otomatis = true;
    const aku = peserta.indexOf(this.slot);
    p.orang = ramai ? rapikanRamai(aku, m, p.aspekSumber, p.aspek, p.orang) : rapikanDua(aku === 0 ? 0 : 1, m, p.aspekSumber, p.aspek, p.orang);
    this.rtKotor = true;
    p.segarkan();
    return m.length > 1 && m.every((x) => x !== null);
  }
  /** Satu frame kamera yang sudah dipotong: dikemas sekali, lalu lewat jalur masing-masing. */
  private kirimFrame(bm: ImageBitmap, m: Uint8Array | null) {
    this.pengemas.frame(bm, m);
    if (!m) return;
    const macet = this.temanLain.filter((t) => t.sambungan.tanpaVideo && this.hadir(t.kursi));
    if (this.teman.size < 2) { for (const t of macet) t.sambungan.pelan(); return; }
    // Hanya pasangan yang sambungannya diblokir yang memakai gambar bergerak lewat server.
    const t = performance.now();
    const { net } = this.b.o;
    if (!macet.length || t - this.cadanganAt < GAMBAR_CADANGAN.jeda || net.status !== "tersambung" || net.sesak()) return;
    this.cadanganAt = t;
    void this.pengemas.kecilkan().then((g) => { if (!g || this.mati) return; const d = new Uint8Array(8 + g.length); d[0] = macet.reduce((n, x) => n | (1 << x.kursi), 0); d[1] = BINER_GAMBAR; d.set(g, 8); void net.kirimBiner(d); });
  }
  /** Gambar orang lain dari video langsung, gambar pelan, atau siluetnya kalau semuanya gagal. */
  private sumberTeman(d: Teman): OrangGL | null {
    const g = d.sambungan.sumber();
    const p = this.b.panggung();
    if (!this.hadir(d.kursi) && !d.sumber?.jadi) return null;
    d.sumber ??= p.perender.sumber();
    if (g) {
      const t = g.g instanceof HTMLVideoElement ? g.g.currentTime : g.siluet ? -2 : (d.sambungan.gambarPelan ? performance.now() : 0);
      if (t !== d.t) { d.t = t; p.perender.aturMentah(d.sumber, g.g, g.w, g.h, null, true); }
    }
    d.sumber.muka = d.muka ? [d.muka] : [];
    return d.sumber.jadi ? { sumber: d.sumber, orang: d.orang } : null;
  }
  private alat(): HTMLElement[] {
    const mic = tombolFoto("micMati", "Mic", () => { klik(); mic.disabled = true; void this.aturMic(!this.mic).catch(() => { this.b.studio && (this.b.studio.el.querySelector(".pitaFoto span")!.textContent = "Mic-nya belum diizinkan browser."); }).then(() => { mic.disabled = false; mic.setAttribute("aria-pressed", String(this.mic)); mic.replaceChildren(ikonFoto(this.mic ? "mic" : "micMati"), h("span", {}, "Mic")); }); }, true);
    mic.setAttribute("aria-pressed", String(this.mic));
    if (this.status?.ramai) {
      const diDepan = tombolFoto("depan", "Di depan", () => { klik(); this.kirim("depan", { s: this.status?.depan === this.slot ? -1 : this.slot }); }, true);
      const acak = tombolFoto("tukar", "Acak posisi", () => { klik(); this.kirim("acak", {}); }, true);
      return [mic, diDepan, acak];
    }
    const depan = tombolFoto("depan", "Di depan", () => { klik(); this.kirim("depan", { s: this.status?.depan === this.slot ? this.slotDia : this.slot }); }, true);
    const tukar = tombolFoto("tukar", "Tukar", () => { klik(); const p = this.b.panggung(); const x = p.orang.letak.x; p.orang.letak.x = this.dia.orang.letak.x; p.segarkan(); this.sambungan?.kirimRt({ tukar: x }, true); this.rtKotor = true; this.b.studio?.segarOrang(); }, true);
    return [mic, depan, tukar];
  }
  /** Mic mati secara bawaan. Suaranya langsung ke semua laptop lain. */
  private mic = false;
  private async aturMic(v: boolean) {
    for (const t of this.temanLain) await t.sambungan.aturMic(v);
    this.mic = v;
    const pita = this.b.studio?.el.querySelector(".pitaFoto span");
    if (v && this.ramai && pita) pita.textContent = "Pakai headphone ya, supaya suaranya nggak menggema.";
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
      pajang: !b.o.onPajang ? undefined : this.status!.ramai ? () => { this.pasangDinding(true); return "Dipajang di lobby kamu!"; } : () => { const mau = !this.status!.pajang[this.slot]; this.kirim("pajang", { v: mau }); return mau ? (this.status!.pajang[this.slotDia] ? "Dipajang!" : `Nunggu ${this.namaDia} setuju juga.`) : "Batal dipajang."; },
      gantian: this.status!.ramai && this.diBooth().length + 1 >= KURSI_FOTO ? () => { this.kirim("gantian", {}); b.tutup(); } : undefined,
    }));
    if (this.status?.langkah === "hasil") p.jedakan(true);
  }
  private pasangDinding(sendiri = false) { void this.b.siapkanCetak(() => {}).then((k) => { this.b.o.onPajang?.(`${sendiri ? "rame" : "dua"}-${this.status!.sesi}-${this.status!.foto.join("-")}`, k); if (!sendiri) this.hasil?.kabari("Sudah dipajang di lobby kalian berdua."); }); }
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
    p.onFrame = (bm, m) => this.kirimFrame(bm, m);
    p.jedakan(false);
    const balik = () => { b.s.gantiFrame(lama); Object.assign(p.pilihan, { latar: awal.latar, warna: awal.warna }); p.orang = orang; void p.pasangLatar(); this.tampil = ""; if (this.status) this.halaman(this.status); };
    const ket = h("p", { class: "ketFoto" });
    const jumlah = s.foto.filter(Boolean).length;
    const lihat = (_x?: PilihanRak) => { ket.textContent = b.s.jumlah !== s.foto.length && dari === "hasil" ? `Frame ini isinya ${b.s.jumlah} foto, kalian punya ${jumlah}.` : ""; };
    b.ganti(() => layarRak({
      p, s: b.s, milik: () => b.fotoMilik, unggah: b.bukaFoto, tombol: "Pakai ini", ket, ubah: lihat, kembali: balik,
      lanjut: () => { p.orang = orang; const x = { frame: b.s.frame, latar: p.pilihan.latar, warna: p.pilihan.warna.toLowerCase() }; if (x.latar === "kita") this.latarTerkirim.clear(); this.tampil = ""; this.kirim("ganti", x); if (b.s.jumlah > jumlah && dari === "hasil") this.kirim("ulang", { ke: Array.from({ length: Math.min(4, b.s.jumlah) }, (_, i) => i).filter((i) => !s.foto[i]) }); },
    }));
  }

  // ---- Jepret bersama ----
  private detak() {
    const s = this.status;
    this.undian?.detak(this.b.o.net.serverNow());
    if (this.mintaSiap !== null && s) {
      if (s.langkah !== "kamera" || s.siap[this.slot]) this.mintaSiap = null;
      else if (this.b.o.net.status === "tersambung" && performance.now() - this.mintaSiap > 2_500) { this.mintaSiap = performance.now(); this.kirim("siap", { v: true }); }
    }
    // Bertiga ke atas ada batas waktunya, jadi server perlu tahu kalau laptop ini masih mengunduh, bukan ditinggal orangnya.
    if (s?.langkah === "kamera" && this.ramai && this.tampil === "kamera" && !this.b.progres.siap && !this.b.progres.gagal && performance.now() - this.memuatKabar > 5_000) { this.memuatKabar = performance.now(); this.kirim("memuat", {}); }
    if (this.tungguan && s?.tenggat) { const n = Math.max(0, Math.ceil((s.tenggat - this.b.o.net.serverNow()) / 1000)); this.tungguan.tulis(`${this.tungguan.teks} (${n} detik)`); }
    const j = this.jadwal;
    if (s && j && this.tampil.startsWith("studio")) this.gambarHitung();
    if (j && this.b.o.net.serverNow() >= j.saat) { this.jadwal = null; if (this.diambil !== j.id) void this.ambil(j.id, j.ke); }
    // Posisi dikirim saat berubah, dan diulang tiap detik untuk berjaga-jaga.
    const t = performance.now();
    const semua = this.temanLain.filter((x) => this.hadir(x.kursi));
    if (semua.length && (this.rtKotor || t - this.rtKabar > 1000) && this.b.p) {
      const p = this.b.p;
      const m = p.muka[0];
      const isi = { o: p.orang, m: m ?? null, a: p.aspekSumber } satisfies Rt;
      if (semua.map((x) => x.sambungan.kirimRt(isi)).every(Boolean)) { this.rtKotor = false; this.rtKabar = t; }
    }
    // Efek dikabarkan 15 kali per detik selama ada yang aktif, lalu sekali lagi setelah selesai.
    const e = this.b.efek;
    if (e && semua.length && t - this.efekKabar > 66 && (e.perluKirim || !this.efekSepi)) { const sepi = !e.perluKirim; const isi = { e: e.amat.paket } satisfies Rt; if (semua.map((x) => x.sambungan.kirimRt(isi)).some(Boolean)) { this.efekSepi = sepi; this.efekKabar = t; } }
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
    if (sisa > 0) st.hitung(Math.min(dari, Math.ceil(sisa)), dari, j.oleh === this.slot ? undefined : this.namaKursi(j.oleh));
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
      const mentah = await (await siap).jadi;
      // Ramai-ramai, laptop ini juga memakai versi yang dikirim, supaya hasilnya sama persis di semua laptop.
      const potongan = this.status?.ramai ? await kecilkanPotongan(mentah) : mentah;
      if (this.mati) return;
      this.isiParuh(id, ke, this.slot, { potongan, orang, efek });
      this.dipotong.delete(id);
      void simpanFoto({ sesi: this.kunci, id, ke, slot: this.slot, potongan, orang, efek });
      void this.kirimParuh(id);
    } catch { this.diambil = 0; this.dipotong.delete(id); b.s.antre.delete(ke); this.kirim("gagal", { id }); }
  }
  /** Dibaca tes: jam server saat foto benar-benar diambil. */ readonly waktuJepret = new Map<number, number>();
  private catatWaktu(id: number) { this.waktuJepret.set(id, this.b.o.net.serverNow()); }
  private async kirimParuh(id: number, tujuan: readonly Teman[] = this.temanLain) {
    const x = this.paruh.get(id);
    const q = x?.isi.get(this.slot);
    const kepada = tujuan.filter((t) => this.hadir(t.kursi));
    if (!q || !kepada.length) return;
    const { data, panjang } = await bungkus([q.potongan.warna, ...(q.potongan.alfa ? [q.potongan.alfa] : [])]);
    const meta: MetaFoto = { jenis: "foto", id, ke: x!.ke, slot: this.slot, panjang, w: q.potongan.w, h: q.potongan.h, muka: q.potongan.muka, aspek: q.potongan.aspek, orang: q.orang, efek: q.efek };
    const no = id * KURSI_FOTO + this.slot;
    await Promise.all(kepada.map(async (t) => {
      // Terlalu lama di jalur langsung: lewat server saja, khusus untuk orang ini.
      const jam = this.status?.ramai ? setTimeout(() => { if (t.sambungan.lewatServer || this.mati) return; t.sambungan.lewatServer = true; t.kiriman.ulangi(no); }, TUNGGU_FOTO) : undefined;
      try { await t.kiriman.kirim(no, data, meta); } finally { clearTimeout(jam); }
    }));
  }
  private async berkasUtuh(dari: Teman, d: Uint8Array<ArrayBuffer>, meta: MetaFoto | MetaLatar) {
    this.gambarMutu();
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
    if (meta.slot !== dari.kursi) return;
    const [warna, alfa] = bukaBungkus(d, meta.panjang, ["image/jpeg", "image/png"]);
    const p: Paruh = { potongan: { w: meta.w, h: meta.h, warna: warna!, alfa: alfa ?? null, muka: meta.muka, aspek: meta.aspek }, orang: meta.orang, efek: meta.efek };
    this.isiParuh(meta.id, meta.ke, dari.kursi, p);
    void simpanFoto({ sesi: this.kunci, id: meta.id, ke: meta.ke, slot: dari.kursi, ...p });
  }
  /** Latar milik salah satu dikirim ke laptop pasangannya saja, tidak lewat penyimpanan mana pun. */
  private urusLatar(s: StatusFoto) {
    const { b } = this;
    const p = b.panggung();
    if (s.milik.latar === this.slot) {
      const tuju = this.temanLain.filter((t) => this.hadir(t.kursi) && !this.latarTerkirim.has(t.kursi));
      if (b.fotoMilik && tuju.length) {
        for (const t of tuju) this.latarTerkirim.add(t.kursi);
        b.fotoMilik.toBlob((x) => { if (x) void x.arrayBuffer().then((a) => { for (const t of tuju) void t.kiriman.kirim(0x7000_0000 + Math.floor(Math.random() * 0xffffff), new Uint8Array(a), { jenis: "latar", sesi: s.sesi } satisfies MetaLatar); }); }, "image/jpeg", 0.88);
      }
      return;
    }
    if (this.latarSampai?.sesi === s.sesi && p.pilihan.milik !== this.latarSampai.k) { b.pakaiMilik(this.latarSampai.k); void p.pasangLatar(); }
  }
  /** Kabari foto siapa saja yang sudah utuh di sini. Sisanya akan dikirim lagi oleh pemiliknya. */
  private kabariPunya(hanya?: Teman) {
    const s = this.status;
    if (!s?.foto.some(Boolean) || !s.peserta.includes(this.slot)) return;
    for (const t of hanya ? [hanya] : this.temanLain) t.sambungan.kirimRt({ punya: s.foto.filter((id) => id && this.paruh.get(id)?.isi.has(t.kursi)) } satisfies Rt, true);
  }
  private terimaRt(t: Teman, m: Rt & { tukar?: number }) {
    const { b } = this;
    if (m.o) { t.orang = m.o; t.ada = true; b.p?.segarkan(); }
    if (m.m !== undefined) t.muka = m.m;
    if (m.a) t.aspek = m.a;
    if (m.e) this.b.efek?.dariDia(t.kursi, m.e, () => t.orang, () => t.aspek);
    if (typeof m.tukar === "number" && b.p) { b.p.orang.letak.x = m.tukar; b.p.segarkan(); this.rtKotor = true; b.studio?.segarOrang(); }
    if (m.punya && this.status) for (const id of this.status.foto) if (id && !m.punya.includes(id) && this.paruh.get(id)?.isi.has(this.slot)) void this.kirimParuh(id, [t]);
  }

  tutup() {
    if (this.mati) return;
    this.mati = true;
    clearInterval(this.jam);
    clearTimeout(this.pelatuk);
    for (const f of this.lepas) f();
    for (const t of [...this.teman.values()]) this.buangTeman(t);
    this.pengemas.tutup();
    if (this.b.p) { this.b.p.onLukis = null; this.b.p.onFrame = null; }
    // Sesi selesai: foto sementara di laptop ini dihapus.
    void hapusSesi(this.kunci);
    this.b.o.net.kirim({ t: "mesin", id: null });
    aturUrl(this.b.o.room, false);
  }
}
/** Foto untuk tiga orang ke atas cukup sebesar yang tercetak: sisi terpanjang 1.400 piksel, sekitar 500 KB. */
async function kecilkanPotongan(p: Potongan): Promise<Potongan> {
  const k = Math.min(1, SISI_FOTO_RAMAI / Math.max(p.w, p.h));
  const [w, h] = [Math.round(p.w * k), Math.round(p.h * k)];
  const gambar = async (b: Blob, jenis: string, mutu?: number) => {
    const bm = await createImageBitmap(b);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(bm, 0, 0, w, h);
    bm.close();
    const jadi = await new Promise<Blob | null>((ok) => c.toBlob(ok, jenis, mutu));
    c.width = c.height = 1;
    return jadi ?? b;
  };
  const [warna, alfa] = await Promise.all([gambar(p.warna, "image/jpeg", 0.88), p.alfa ? gambar(p.alfa, "image/png") : null]);
  return { ...p, w, h, warna, alfa };
}
/** Selama di mode dua laptop, alamatnya menunjuk ke photobooth. Jadi refresh langsung balik ke sini. */
function aturUrl(room: string, foto: boolean) {
  const u = new URL(location.href);
  u.searchParams.set("room", room);
  if (foto) u.searchParams.set("ke", "foto"); else u.searchParams.delete("ke");
  history.replaceState(null, "", u);
}
