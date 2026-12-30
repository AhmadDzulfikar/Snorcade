import { JUMLAH_KEPING, KURSI_PUZZLE, type PilihanPuzzle } from "../../shared/puzzle/jaringan";
import { BISA_KEJUTAN, GAYA, type Gaya, garisKeping, NAMA_GAYA, perkiraanKeping, type Potongan } from "../../shared/puzzle/potong";
import { terbaik, tulisLama } from "../../shared/puzzle/rekor";
import { WARNA_PEMAIN } from "../../shared/protocol";
import { HEWAN, hewanUtuh } from "../art/hewan";
import { koin, potret } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { dinding } from "../dinding";
import { h } from "../ui/dom";
import { tombolIkon } from "../ui/ikon";
import { salinTeks } from "../ui/hud";
import { jalurKeping, lukisKeping } from "./atlas";
import { bagianPolos, KEPING_TAJAM, kecilkan, lebarKeping, SISI_GAMBAR } from "./bahan";
import { bukaBuku } from "./buku";
import { alamatKecil, cariGambar, GAMBAR } from "./gambar";
import { potongBaru, type PotonganSiap, type Puzzle } from "./index";
import * as L from "./loteng";
import { dariBerkas, potongGambar } from "./unggah";
import { dariFile, type GambarSendiri, keFile, koleksi, rekor, simpanan, SIMPANAN_MAKS, type SimpananPuzzle } from "./simpanan";
import "../mesin/tunggu.css";

const KATEGORI = ["Semua", "Lukisan", "Tempat", "Sepermainan", "Foto kita"] as const;
const LABEL: Record<number, [string, string]> = { 60: ["Pemanasan", "kurang dari 1 jam"], 150: ["Sekali duduk", "1 sampai 2 jam"], 300: ["Satu malam", "2 sampai 4 jam"], 500: ["Kencan panjang", "2 sampai 6 jam"], 1000: ["Proyek berdua", "5 sampai 10 jam"], 1500: ["Nekat", "di atas 10 jam"], 2000: ["Nggak tidur", "15 sampai 20 jam"] };
const CARA: readonly [string[], string][] = [
  [["Tarik"], "Ambil keping dan taruh. Atau klik, gerakkan, klik lagi"], [["Roda", "Cubit"], "Zoom ke arah kursor. Tombol + dan - juga bisa"],
  [["Tarik meja"], "Geser meja dari tempat kosong, atau tahan Spasi"], [["Shift", "Tarik"], "Pilih banyak keping, lalu tarik ke nampan"],
  [["R", "Klik kanan"], "Putar keping, kalau kepingnya terputar"], [["Klik kanan"], "Di tempat kosong: tunjuk, supaya yang lain ikut lihat"],
  [["Q"], "Tahan untuk mengintip gambarnya"], [["0", "P"], "Lihat seluruh meja, dan hanya pinggiran"],
  [["1 sampai 6"], "Emote, muncul di samping tanganmu"], [["Esc"], "Lepas yang dipegang, atau tutup nampan"],
];
const ribu = (n: number) => n.toLocaleString("id-ID");
export const diSafari = () => /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
/** Satu kotak di rak, dari mana pun gambarnya. */
interface Kotak { id: string; judul: string; ket: string; warna: string; w: number; h: number; kecil: string; jenis: "bawaan" | "sendiri" | "dinding"; gaya: Gaya; kejutan: boolean }
const WARNA_SENDIRI = ["#C97B9A", "#35607A", "#3C7657", "#C98A1E", "#7A4E9E"];

/** Ruang tunggu Loteng Gajah: rak kotak puzzle di kiri, pilihan di kanan, dan semua orang di meja bundar. */
export class RuangPuzzle {
  readonly el: HTMLElement;
  private rak = h("div", { class: "rakPuzzle" });
  private tab: HTMLButtonElement[];
  private kategori: (typeof KATEGORI)[number] = "Semua";
  private kotak = new Map<string, Kotak>();
  private elKotak = new Map<string, HTMLElement>();
  private belum: SimpananPuzzle[] = [];
  private raknya = "";
  private papan = h("div", { class: "kertasPapan kertasPuzzle" });
  private besar: { el: HTMLElement; img: HTMLImageElement; garis: HTMLCanvasElement; jumlah: HTMLElement; judul: HTMLElement; punggung: HTMLElement };
  private contoh = h("div", { class: "contohKeping" });
  private kursi: { el: HTMLElement; img: HTMLImageElement; nama: HTMLElement; ket: HTMLElement; kunci: string }[];
  private utama = h("button", { class: "tombol utama tombolKoin", onclick: () => this.tumpahkan() }, "TUMPAHKAN");
  private ajak = h("button", { class: "tombol", onclick: () => { void salinTeks(this.z.o.ajakan()).then((ok) => { this.ajak.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (this.ajak.textContent = "Salin ajakan"), 1800); }); } }, "Salin ajakan");
  private kabar = h("p", { class: "kabarRuangPuzzle", role: "status", hidden: true });
  private kabarJam = 0;
  private kunciContoh = "";
  private contohJam = 0;
  private batalContoh = new AbortController();
  private polos = 0;
  private buku: ReturnType<typeof bukaBuku> | null = null;
  private lapis: (() => void) | null = null;
  private lepas: (() => void)[] = [];
  private mati = false;
  private pilihan: PilihanPuzzle;

  constructor(private z: Puzzle) {
    this.pilihan = z.status!.pilihan;
    this.tab = KATEGORI.map((k) => h("button", { "aria-pressed": String(k === "Semua"), onclick: () => { audio.emit("ui.tekan"); this.kategori = k; this.raknya = ""; this.isiRak(); this.rak.scrollTop = 0; } }, k));
    const berkas = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.sepermainan", hidden: true });
    berkas.addEventListener("change", () => { const f = berkas.files?.[0]; berkas.value = ""; if (f) void this.terimaBerkas(f); });
    this.besar = { el: h("div", { class: "kotakBesar" }), img: h("img", { alt: "" }), garis: h("canvas", {}), jumlah: h("b", { class: "capJumlah" }), judul: h("b", { class: "judulKotak" }), punggung: h("i", { class: "punggung" }) };
    this.besar.el.append(h("div", { class: "badanKotak" }, this.besar.punggung, h("div", { class: "mukaKotak" }, this.besar.img, this.besar.garis, this.besar.jumlah), this.besar.judul));
    this.kursi = Array.from({ length: KURSI_PUZZLE }, (_, s) => { const k = { el: h("div", { class: "kursiPuzzle", "data-kursi": String(s) }), img: h("img", { alt: "" }), nama: h("b", {}), ket: h("span", {}), kunci: "" }; k.el.append(k.img, h("div", { class: "namaKursi" }, k.nama, k.ket)); return k; });
    const tenang = z.o.tenang;
    const latar = h("div", { class: "latarLoteng" }, h("div", { class: "jendelaLoteng" }, h("div", { class: "kacaLoteng" }, h("img", { src: dataUrl(L.langitHujan(), 1.5), alt: "" }), tenang ? null : h("div", { class: "hujanLoteng" })), h("img", { src: dataUrl(L.bingkaiJendela(), 1.5), alt: "" })), ...["lampuKiri", "lampuKanan"].map((k) => h("img", { class: `lampuLoteng ${k}`, src: dataUrl(L.lampuLoteng(), 1.5), alt: "" })), h("img", { class: "gajahLoteng", src: dataUrl(hewanUtuh(HEWAN.gajah, "bangun"), 1.5), alt: "" }));
    latar.style.setProperty("--papan", `url("${dataUrl(L.papanDinding())}")`);
    this.el = h("div", { class: "ruangTunggu di-puzzle" }, latar,
      h("header", {}, tombolIkon("kembali", "Kembali", () => z.tutup()), h("h2", {}, "Puzzle"), tombolIkon("baju", "Ganti baju", z.o.onBaju)),
      h("div", { class: "isiTunggu isiPuzzle" }, h("div", { class: "lemariPuzzle" }, h("div", { class: "tabRak" }, ...this.tab, h("button", { class: "unggahPuzzle", title: "JPG, PNG, WebP, atau file .sepermainan. Bisa juga ditarik ke sini", onclick: () => berkas.click() }, "+ Unggah"), berkas), this.rak, this.kabar),
        h("div", { class: "papanJepit" }, h("i", { class: "jepit" }), this.papan)),
      h("footer", {}, h("div", { class: "mejaPuzzle" }, ...this.kursi.map((k) => k.el), h("img", { class: "mejaBundar", src: dataUrl(L.mejaBundar(), 1.5), alt: "" })), h("div", { class: "aksiPuzzle" }, h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); this.bukaCara(); } }, "Cara main"), this.ajak, this.utama)));
    const seret = (e: DragEvent, v: boolean) => { if (!e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); this.el.classList.toggle("tarikBerkas", v); };
    this.el.addEventListener("dragover", (e) => seret(e, true));
    this.el.addEventListener("dragleave", (e) => { if (e.target === this.el || !this.el.contains(e.relatedTarget as Node)) seret(e, false); });
    this.el.addEventListener("drop", (e) => { seret(e, false); const f = e.dataTransfer?.files[0]; if (f) void this.terimaBerkas(f); });
    try { if (localStorage.getItem("kd.cara.puzzle") !== "1") this.bukaCara(); } catch { /* mode privat */ }
    this.lepas.push(dinding.pantau(() => void this.muatKoleksi()));
    void this.muatKoleksi();
  }

  private cara: HTMLElement | null = null;
  /** Muncul penuh hanya pertama kali. Setelah itu lewat tombolnya. */
  private bukaCara() {
    if (this.cara) return;
    const tutup = () => { document.removeEventListener("keydown", tekan, true); this.cara?.remove(); this.cara = null; try { localStorage.setItem("kd.cara.puzzle", "1"); } catch { /* mode privat: muncul lagi lain kali */ } };
    const tekan = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); tutup(); } };
    const baris = CARA.map(([t, k]) => h("div", {}, h("dt", {}, ...t.map((x) => h("kbd", {}, x))), h("dd", {}, k)));
    this.cara = h("div", { class: "lapis lapisCara", onclick: (e) => { if (e.target === this.cara) tutup(); } }, h("div", { class: "panel panelCara caraPuzzle", role: "dialog", "aria-modal": true, "aria-label": "Cara main" }, h("h2", {}, "Cara main"), h("dl", {}, ...baris), h("button", { class: "tombol utama", onclick: () => { audio.emit("ui.tekan"); tutup(); } }, "Siap!")));
    document.addEventListener("keydown", tekan, true);
    this.el.append(this.cara);
    this.lepas.push(() => document.removeEventListener("keydown", tekan, true));
  }
  // ---- Isi rak ----
  private async muatKoleksi() {
    const [milik, belum] = await Promise.all([koleksi.daftar(), simpanan.daftar(), dinding.muat()]);
    if (this.mati) return;
    this.belum = belum;
    this.kotak.clear();
    for (const g of GAMBAR) this.kotak.set(g.id, { id: g.id, judul: g.judul, ket: g.pembuat, warna: g.warna, w: g.rasio >= 1 ? SISI_GAMBAR : SISI_GAMBAR * g.rasio, h: g.rasio >= 1 ? SISI_GAMBAR / g.rasio : SISI_GAMBAR, kecil: alamatKecil(g.id), jenis: "bawaan", gaya: g.gaya, kejutan: g.kejutan === true });
    milik.forEach((g, i) => this.kotak.set(g.id, { id: g.id, judul: g.judul, ket: "Unggahanmu", warna: WARNA_SENDIRI[i % 5]!, w: g.w, h: g.h, kecil: g.kecil, jenis: "sendiri", gaya: "klasik", kejutan: false }));
    // Puzzle yang sudah jadi lalu dipajang tidak ikut ditawarkan lagi. Garis potongannya sudah menempel di gambarnya.
    dinding.daftar.filter((f) => !f.id.startsWith("p-") && /^[a-z0-9-]{1,62}$/.test(f.id)).forEach((f, i) => this.kotak.set(`d-${f.id}`, { id: `d-${f.id}`, judul: "Foto kita", ket: "Dari dinding lobby", warna: WARNA_SENDIRI[(i + 2) % 5]!, w: f.gambar.width, h: f.gambar.height, kecil: this.kecilDinding(f.id, f.gambar), jenis: "dinding", gaya: "hati", kejutan: false }));
    this.raknya = "";
    this.tampil();
  }
  private kecilan = new Map<string, string>();
  private kecilDinding(id: string, g: HTMLCanvasElement) { let k = this.kecilan.get(id); if (!k) { k = kecilkan(g, g.width, g.height, 420).toDataURL("image/jpeg", 0.8); this.kecilan.set(id, k); } return k; }
  private isiRak() {
    const kunci = `${this.kategori}|${[...this.kotak.keys()].join()}|${this.belum.map((b) => `${b.kunci}${b.persen}`).join()}|${this.z.pemegang}`;
    this.tab.forEach((t, i) => t.setAttribute("aria-pressed", String(KATEGORI[i] === this.kategori)));
    if (kunci === this.raknya) return;
    this.raknya = kunci;
    this.elKotak.clear();
    const daftar = [...this.kotak.values()].filter((k) => this.kategori === "Semua" || (this.kategori === "Foto kita" ? k.jenis !== "bawaan" : cariGambar(k.id)?.kategori === this.kategori));
    const isi: Node[] = [];
    if (this.belum.length && (this.kategori === "Semua" || this.kategori === "Foto kita")) {
      isi.push(h("h3", { class: "judulRak" }, "Belum selesai", diSafari() ? h("small", {}, "Safari bisa menghapus simpanan yang seminggu tidak dibuka. Unduh dulu, ya") : null));
      isi.push(h("div", { class: "barisRak" }, ...this.belum.map((b) => this.kotakBelum(b))));
      isi.push(h("h3", { class: "judulRak" }, "Pilih yang baru"));
    }
    if (daftar.length) isi.push(h("div", { class: "barisRak" }, ...daftar.map((k) => this.satuKotak(k))));
    else isi.push(h("p", { class: "rakKosong" }, "Belum ada foto di sini. Pajang hasil photobooth di lobby, atau tekan + Unggah."));
    this.rak.replaceChildren(...isi);
  }
  private badan(warna: string, judul: string, kecil: string, w: number, t: number) {
    const el = h("span", { class: "badanKotak" }, h("i", { class: "punggung" }, h("span", {}, judul)), h("span", { class: "mukaKotak" }, h("img", { src: kecil, alt: "", loading: "lazy", draggable: "false" })), h("b", { class: "judulKotak" }, judul));
    el.style.setProperty("--w", warna);
    el.style.setProperty("--r", (w / t).toFixed(3));
    return el;
  }
  private satuKotak(k: Kotak) {
    const el = h("div", { class: "tempatKotak" }, h("button", { class: "kotakRak", "data-gambar": k.id, "aria-label": `${k.judul}, ${k.ket}`, onclick: () => this.pilihKotak(k) }, this.badan(k.warna, k.judul, k.kecil, k.w, k.h), h("span", { class: "ajakanKotak" }, this.z.pemegang ? "Pilih ini" : "Mau yang ini")), h("span", { class: "mukaMau" }),
      k.jenis === "sendiri" ? h("button", { class: "hapusKotak", "aria-label": `Hapus ${k.judul} dari rak`, onclick: () => void koleksi.hapus(k.id).then(() => this.muatKoleksi()) }, "×") : null);
    this.elKotak.set(k.id, el);
    return el;
  }
  private kotakBelum(b: SimpananPuzzle) {
    const r = b.info.w / b.info.h;
    return h("div", { class: "tempatKotak belumJadi" }, h("button", { class: "kotakRak", "data-simpanan": b.kunci, "aria-label": `Lanjutkan ${b.info.judul}, ${b.persen} persen`, onclick: () => { audio.emit("ui.tekan"); if (this.z.pemegang) void this.z.lanjutkan(b); else this.kabari(`Minta ${this.z.namaKursi(this.z.status!.pemegang)} yang melanjutkan, atau tunggu giliranmu memegang kotak`); } }, this.badan("#8A5A33", b.info.judul, b.kecil, r, 1), h("span", { class: "capBelum" }, h("b", {}, `${b.persen}%`), ` ${tulisLama(b.lama)}`)),
      h("span", { class: "alatBelum" }, h("button", { onclick: () => this.unduh(b) }, "Unduh"), h("button", { onclick: (e) => { const t = e.currentTarget as HTMLElement; if (t.dataset.yakin) void simpanan.hapus(b.kunci).then(() => this.muatKoleksi()); else { t.dataset.yakin = "1"; t.textContent = "Yakin?"; setTimeout(() => { delete t.dataset.yakin; t.textContent = "Hapus"; }, 3000); } } }, "Hapus")));
  }
  private unduh(b: SimpananPuzzle) { const u = URL.createObjectURL(keFile(b)); const a = h("a", { href: u, download: `${b.info.judul.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "puzzle"}-${b.persen}persen.sepermainan` }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 20_000); }

  /** Pemegang kotak memilih. Yang lain menunjuk, dan muka karakternya muncul di gambar itu. */
  private pilihKotak(k: Kotak) {
    audio.emit("ui.tekan");
    const { z } = this;
    if (!z.pemegang) { const kini = z.status!.mau[z.kursi]; z.kirim("mau", { gambar: kini === k.id ? null : k.id }); return; }
    // Setiap gambar punya gaya bawaan yang paling cocok.
    this.atur({ gambar: k.id, gaya: k.gaya, kejutan: k.kejutan });
  }
  private atur(p: Partial<PilihanPuzzle>) {
    if (!this.z.pemegang) return this.kabari(`${this.z.namaKursi(this.z.status!.pemegang)} yang memegang kotaknya`);
    const baru = { ...this.pilihan, ...p };
    if (!BISA_KEJUTAN.includes(baru.gaya)) baru.kejutan = false;
    this.pilihan = baru;
    this.z.kirim("pilih", baru);
    this.tampil();
  }
  private async terimaBerkas(f: File) {
    if (this.lapis) return;
    if (/\.sepermainan$/i.test(f.name)) {
      try { const x = await dariFile(f); const d = await simpanan.daftar(); if (d.length >= SIMPANAN_MAKS && !d.some((b) => b.kunci === x.kunci)) return this.kabari("Raknya penuh. Hapus satu yang belum selesai dulu, ya"); await simpanan.tulis({ ...x, diubah: Date.now() }); this.kategori = "Semua"; await this.muatKoleksi(); this.rak.scrollTop = 0; this.kabari(`${x.info.judul} sudah kembali ke rak`); } catch (e) { this.kabari(e instanceof Error ? e.message : "Filenya rusak"); }
      return;
    }
    this.kabari("Membuka gambarnya...", 20_000);
    const x = await dariBerkas(f);
    if (this.mati) return;
    if ("salah" in x) return this.kabari(x.salah, 6_000);
    this.kabar.hidden = true;
    this.lapis = potongGambar(this.el, x.g, x.nama, (g: GambarSendiri | null) => { this.lapis = null; if (!g || this.mati) return; void koleksi.tulis(g).then(async () => { this.kategori = "Foto kita"; await this.muatKoleksi(); if (this.z.pemegang) this.atur({ gambar: g.id, gaya: "klasik", kejutan: false }); else this.z.kirim("mau", { gambar: g.id }); }); });
  }

  // ---- Papan pilihan ----
  private terpilih(): Kotak | null { return this.kotak.get(this.pilihan.gambar) ?? null; }
  tampil() {
    if (this.mati || !this.z.status) return;
    const s = this.z.status;
    this.pilihan = s.pilihan;
    if (!this.kotak.size) return;
    this.isiRak();
    for (const [id, el] of this.elKotak) {
      el.classList.toggle("dipilih", id === this.pilihan.gambar);
      const mau = this.z.orang().filter((o) => s.mau[o.s] === id);
      const kunci = mau.map((o) => o.pid).join();
      const wadah = el.querySelector<HTMLElement>(".mukaMau")!;
      if (wadah.dataset.k !== kunci) { wadah.dataset.k = kunci; wadah.replaceChildren(...mau.map((o) => { const i = h("img", { src: dataUrl(koin(o.look), 1.4), alt: `${o.nama} mau yang ini`, title: `${o.nama} mau yang ini` }); i.style.borderColor = WARNA_PEMAIN[o.pid]!; return i; })); }
    }
    this.isiPapan();
    this.isiKursi();
    this.buku?.segarkan();
    const bisa = this.z.pemegang && this.terpilih() !== null;
    this.utama.disabled = !bisa;
    this.utama.textContent = this.z.pemegang ? "TUMPAHKAN" : `Nunggu ${this.z.namaKursi(s.pemegang)}`;
    this.siapkanContoh();
  }
  private papanLama = "";
  private isiPapan() {
    const p = this.pilihan;
    const k = this.terpilih();
    const milik = this.z.pemegang;
    const kunci = JSON.stringify([p, milik, k?.judul, this.z.orang().map((o) => o.nama), this.polos]);
    void rekor.daftar().then((d) => this.tulisRekor(d));
    if (kunci === this.papanLama) return;
    this.papanLama = kunci;
    const rasio = k ? k.w / k.h : 1.5;
    const n = this.jumlahAsli?.kunci === this.kunciPilihan() ? this.jumlahAsli.n : perkiraanKeping(p.jumlah, rasio);
    const { besar } = this;
    const src = k?.kecil ?? dataUrl(L.kotakMisteri(), 2);
    if (besar.img.src !== new URL(src, location.href).href) { besar.img.src = src; besar.garis.getContext("2d")!.clearRect(0, 0, besar.garis.width, besar.garis.height); }
    besar.el.style.setProperty("--w", k?.warna ?? "#5E3A80"); besar.el.style.setProperty("--r", (k ? rasio : 1.333).toFixed(3));
    besar.jumlah.textContent = ribu(n);
    const judul = k?.judul ?? `Kotak misteri dari ${this.z.namaKursi(this.z.status!.pemegang)}`;
    besar.judul.textContent = judul;
    const pilih = <T,>(kelas: string, daftar: readonly T[], kini: T, teks: (x: T) => string | Node, atur: (x: T) => void, lain: (x: T) => { kelas?: string; judul?: string } = () => ({})) => h("div", { class: `saklar ${kelas}` }, ...daftar.map((x) => { const q = lain(x); return h("button", { class: q.kelas, title: q.judul, "aria-pressed": String(x === kini), disabled: !milik, onclick: () => { audio.emit("ui.tekan"); atur(x); } }, teks(x)); }));
    const saklar = (nama: string, kini: boolean, atur: () => void, bisa = true) => h("button", { class: "centang", "aria-pressed": String(kini), disabled: !milik || !bisa, onclick: () => { audio.emit("ui.tekan"); atur(); } }, h("i", {}), nama);
    const kurang = (x: number) => k !== null && lebarKeping(k.w, k.h, perkiraanKeping(x, rasio)) < KEPING_TAJAM;
    this.papan.replaceChildren(
      h("div", { class: "atasPapan" }, besar.el, h("div", { class: "infoKotak" }, h("h3", {}, judul), h("span", {}, k?.ket ?? "Gambarnya muncul begitu ditumpahkan"), h("b", { class: "kiraKira" }), h("button", { class: "tombolBuku", onclick: () => { audio.emit("ui.tekan"); this.buku ??= bukaBuku(this.el, { ...p, judul }, () => { this.buku = null; }); } }, "Buku rekor"))),
      h("section", {}, h("h3", {}, "Keping ", h("em", {}, `${ribu(n)}, ${LABEL[p.jumlah]![0].toLowerCase()}`)), pilih("jumlahKeping", JUMLAH_KEPING, p.jumlah as (typeof JUMLAH_KEPING)[number], (x) => ribu(x), (x) => this.atur({ jumlah: x }), (x) => (kurang(x) ? { kelas: "kurangTajam", judul: "Gambarnya kurang tajam" } : {})),
        kurang(p.jumlah) ? h("p", { class: "ingat" }, "Gambarnya kurang tajam untuk jumlah ini") : this.polos > 0.4 && p.jumlah > 150 && k?.jenis !== "bawaan" ? h("p", { class: "ingat" }, "Gambar ini banyak bagian polosnya. Mulai dari 150 dulu? ", milik ? h("button", { onclick: () => this.atur({ jumlah: 150 }) }, "Boleh") : null) : null),
      h("section", {}, h("h3", {}, "Potongan ", h("em", {}, NAMA_GAYA[p.gaya]), saklar("Kepingan kejutan", p.kejutan, () => this.atur({ kejutan: !p.kejutan }), BISA_KEJUTAN.includes(p.gaya)), h("button", { class: "daduPuzzle", "aria-label": "Pilih potongan acak", disabled: !milik, onclick: () => { audio.emit("puzzle.putar"); const lain = GAYA.filter((g) => g !== p.gaya); const gaya = lain[Math.floor(Math.random() * lain.length)]!; this.atur({ gaya, kejutan: Math.random() < 0.5 }); } }, h("img", { src: dataUrl(L.DADU()), alt: "" }))), pilih("gayaPotong", GAYA, p.gaya, (g) => NAMA_GAYA[g], (g) => this.atur({ gaya: g })), this.contoh),
      h("section", { class: "modePuzzle" }, pilih("duaMode", ["garis", "polos"] as const, p.mode, (m) => (m === "garis" ? "Ada garis" : "Polos"), (m) => this.atur({ mode: m }), (m) => ({ judul: m === "garis" ? "Bentuk kepingnya tergambar di papan. Yang pas langsung mengunci" : "Papannya kosong. Keping menempel ke tetangganya, di mana saja" })),
        h("div", { class: "barisCentang" }, saklar("Terputar", p.putar, () => this.atur({ putar: !p.putar })), saklar("Bayangan", p.bayangan && p.mode === "garis", () => this.atur({ bayangan: !p.bayangan }), p.mode === "garis"))));
  }
  private tulisRekor(d: Awaited<ReturnType<typeof rekor.daftar>>) {
    const el = this.papan.querySelector(".kiraKira");
    if (!el || this.mati) return;
    const r = terbaik(d, this.pilihan);
    const t = r ? `Rekor ${tulisLama(r.lama)}` : `Kira-kira ${LABEL[this.pilihan.jumlah]![1]}`;
    if (el.textContent !== t) el.textContent = t;
  }
  private isiKursi() {
    const s = this.z.status!;
    const orang = this.z.orang();
    this.kursi.forEach((k, i) => {
      const o = orang.find((x) => x.s === i);
      const kunci = o ? JSON.stringify(o.look) : "kosong";
      if (kunci !== k.kunci) { k.kunci = kunci; k.img.src = dataUrl(o ? potret(o.look, "duduk") : L.kursiKosong(), 1.6); }
      k.el.classList.toggle("kosong", !o);
      k.el.classList.toggle("hilang", o?.online === false);
      k.nama.textContent = o?.nama ?? "Kosong";
      k.ket.textContent = !o ? "" : !o.online ? "Lagi hilang" : s.pemegang === i ? "Pegang kotak" : o.aku ? "Kamu" : "";
      k.el.style.setProperty("--p", o ? WARNA_PEMAIN[o.pid]! : "transparent");
    });
  }

  // ---- Contoh keping dan pola potongan ----
  private kunciPilihan() { const p = this.pilihan; return `${p.gambar}|${p.gaya}|${p.jumlah}|${p.kejutan}|${this.terpilih() !== null}`; }
  private siapkanContoh() {
    const p = this.pilihan;
    const k = this.terpilih();
    const kunci = this.kunciPilihan();
    if (kunci === this.kunciContoh) return;
    this.kunciContoh = kunci;
    this.batalContoh.abort();
    this.batalContoh = new AbortController();
    clearTimeout(this.contohJam);
    this.contoh.classList.add("lama");
    if (!k) { this.contoh.replaceChildren(); this.contoh.classList.remove("lama"); return; }
    const { signal } = this.batalContoh;
    // Pemain sering mengganti beberapa kali berturut-turut. Yang dihitung hanya pilihan terakhirnya.
    this.contohJam = window.setTimeout(() => void (async () => {
      try {
        const g = await this.gambarContoh(k.id);
        if (signal.aborted || !g) return;
        const rasio = g.asli;
        // Sampai 500 keping, contohnya diambil dari potongan yang nanti benar-benar dipakai. Lebih dari itu dipotong diam-diam setelah pilihannya tenang.
        const banyak = p.jumlah > 500;
        const asli = banyak ? null : potongBaru(p, rasio, signal);
        if (asli) this.siap = { kunci, hasil: asli };
        const { p: potongan } = asli ? await asli : await potongBaru({ ...p, jumlah: 500 }, rasio, signal);
        if (signal.aborted) return;
        this.gambarGaris(potongan);
        this.gambarContohKeping(potongan, g.g);
        if (!banyak) return this.tulisJumlah(potongan.keping.length);
        await new Promise((ok) => setTimeout(ok, 700));
        if (signal.aborted || !this.z.pemegang) return;
        const penuh = potongBaru(p, rasio, signal);
        this.siap = { kunci, hasil: penuh };
        this.tulisJumlah((await penuh).p.keping.length);
      } catch { /* dibatalkan, atau gambarnya belum bisa dimuat */ }
    })(), 160);
  }
  private siap: { kunci: string; hasil: Promise<PotonganSiap> } | null = null;
  /** Jumlah keping yang sebenarnya, begitu gambarnya selesai dipotong. */
  private jumlahAsli: { kunci: string; n: number } | null = null;
  private tulisJumlah(n: number) { if (this.mati) return; this.jumlahAsli = { kunci: this.kunciContoh, n }; this.papanLama = ""; this.isiPapan(); }
  private gambarTajam: { id: string; g: Promise<{ g: HTMLCanvasElement; asli: number } | null> } | null = null;
  /** Gambar aslinya sekalian diunduh di sini, jadi puzzlenya bisa langsung mulai. */
  private gambarContoh(id: string) { if (this.gambarTajam?.id !== id) this.gambarTajam = { id, g: this.z.ambilGambar(id).then((x) => { if (!x) return null; const k = kecilkan(x.g, x.g.width, x.g.height, 1800); const v = bagianPolos(k); if (this.gambarTajam?.id === id && v !== this.polos) { this.polos = v; this.tampil(); } return { g: k, asli: x.g.width / x.g.height }; }) }; return this.gambarTajam.g; }
  private gambarGaris(p: Potongan) {
    const c = this.besar.garis;
    const s = 640 / Math.max(p.w, p.h);
    c.width = Math.round(p.w * s); c.height = Math.round(p.h * s);
    const k = c.getContext("2d")!;
    k.lineJoin = "round";
    for (const [warna, tebal] of [["rgba(255,253,246,0.4)", 2.6], ["rgba(22,48,61,0.62)", 1.1]] as const) { k.strokeStyle = warna; k.lineWidth = tebal; k.beginPath(); for (const { t } of p.sisi) for (let i = 0; i < t.length; i += 2) { if (i) k.lineTo(t[i]! * s, t[i + 1]! * s); else k.moveTo(t[i]! * s, t[i + 1]! * s); } k.stroke(); }
  }
  private gambarContohKeping(p: Potongan, g: HTMLCanvasElement) {
    const n = p.keping.length;
    // Kepingan kejutan ikut diperlihatkan kalau ada, sisanya tersebar dari seluruh gambar.
    const kejutan = p.figur.flatMap((f, i) => (f ? [i] : [])).slice(0, 2);
    const pilih = [...new Set([...kejutan, ...[0.18, 0.34, 0.47, 0.58, 0.72, 0.86].map((f) => Math.floor(f * n))])].slice(0, 6);
    const u = Math.sqrt((p.w * p.h) / n);
    const dpr = Math.min(2, devicePixelRatio || 1);
    const s = (46 * dpr) / u;
    const sumber = kecilkan(g, g.width, g.height, Math.max(p.w, p.h) * s);
    // Gambar kecil dibesarkan sampai pas, karena `kecilkan` tidak pernah membesarkan.
    const sk = document.createElement("canvas");
    sk.width = Math.round(p.w * s); sk.height = Math.round(p.h * s);
    sk.getContext("2d")!.drawImage(sumber, 0, 0, sk.width, sk.height);
    this.contoh.replaceChildren(...pilih.map((i, m) => {
      const t = garisKeping(p, i);
      let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
      for (let q = 0; q < t.length; q += 2) { a = Math.min(a, t[q]!); c = Math.max(c, t[q]!); b = Math.min(b, t[q + 1]!); d = Math.max(d, t[q + 1]!); }
      const el = h("canvas", { "aria-hidden": true });
      el.width = Math.ceil((c - a) * s) + 6; el.height = Math.ceil((d - b) * s) + 6;
      el.style.width = `${el.width / dpr}px`;
      el.style.transform = `rotate(${[-7, 5, -3, 8, -5, 4][m]}deg)`;
      const jalur = new Path2D();
      jalurKeping(jalur, t, s, 3 - a * s, 3 - b * s);
      lukisKeping(el.getContext("2d")!, sk, jalur, 3 - a * s, 3 - b * s, 1.6 * dpr);
      return el;
    }));
    this.contoh.classList.remove("lama");
  }

  private tumpahkan() { if (!this.z.pemegang || !this.terpilih()) return; audio.emit("ui.tekan"); this.dipakai = this.siap?.kunci === this.kunciPilihan(); void this.z.mulai(this.pilihan, this.dipakai ? this.siap!.hasil : null); }
  /** Potongannya sedang dipakai memulai, jadi jangan dibatalkan saat ruangan ini ditutup. */ private dipakai = false;
  kabari(t: string, lama = 4_000) { this.kabar.textContent = t; this.kabar.hidden = false; clearTimeout(this.kabarJam); this.kabarJam = window.setTimeout(() => (this.kabar.hidden = true), lama); }
  tutup() { if (this.mati) return; this.mati = true; if (!this.dipakai) this.batalContoh.abort(); clearTimeout(this.contohJam); clearTimeout(this.kabarJam); this.buku?.tutup(); this.lapis?.(); for (const f of this.lepas) f(); this.gambarTajam = null; this.el.remove(); }
}
