import { APP_NAME } from "../../shared/config";
import type { Look, Profile } from "../../shared/look";
import type { Pid } from "../../shared/protocol";
import type { OrangDuduk } from "../../shared/machines";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import type { NamaSuara } from "../audio/mix";
import { aturanSuara } from "../audio/mix";
import { panggang } from "../audio/olah";
import { RESEP_FOTO } from "../audio/resep/foto";
import type { Net } from "../net/net";
import { h } from "../ui/dom";
import { salinTeks } from "../ui/hud";
import { orangBaru, rapikan } from "./adegan";
import { FRAME } from "./data/frame";
import { LATAR, muatLatar } from "./data/latar";
import { cetakFrame, gambarTeks, isiTeks, muatHuruf } from "./gambar/susun";
import { layarKamera } from "./layar/cekKamera";
import { layarHasil } from "./layar/hasil";
import { layarHanyaLaptop, layarNama, layarPilih, rapikanNamaFoto } from "./layar/pilih";
import { layarRak, type PilihanRak } from "./layar/rak";
import { layarStudio, type Studio } from "./layar/studio";
import { type Layar, pastikanKeluar } from "./layar/umum";
import { AlurDua } from "./dua/alur";
import { type Progres, unduh } from "./otak";
import { PAKET } from "./otak/pesan";
import { buangCetak, EfekFoto } from "./efek";
import { Panggung } from "./panggung";
import { lukisSel, Sesi } from "./sesi";
import { nilSedih, ruangMulut } from "./seni/mulut";
import "./foto.css";

export interface OrangFoto { nama: string; look: Look; online: boolean; mesin: string | null; solo: boolean }
export interface KonteksFoto {
  induk: HTMLElement;
  net: Net;
  room: string;
  /** Kursi kita di booth. */ kamu: () => number;
  profil: () => Profile;
  /** Pasangan, walau dia masih di lobby. */ dia: () => OrangFoto | null;
  /** Orang lain yang sedang di booth, urut kursi. */ teman: () => OrangDuduk[];
  /** Nomor pemain di sebuah kursi, untuk warnanya. */ pid: (kursi: number) => Pid;
  tenang: boolean;
  /** Langsung ke mode dua laptop: dari link ajakan, atau balik setelah refresh. */ dua: boolean;
  onTutup: () => void;
  /** Masuk ke room lain lewat kode. */ onPindah: (room: string) => void;
  /** Pajang foto di dinding lobby. */ onPajang?: (id: string, g: HTMLCanvasElement) => void;
}
audio.daftarkan("foto", RESEP_FOTO);
/** Siapkan suara satu per satu di sela waktu, supaya tidak ada yang tersendat saat pertama berbunyi. */
function siapkanSuara(batal: AbortSignal) {
  const antre = (Object.keys(RESEP_FOTO) as NamaSuara[]).flatMap((n) => Array.from({ length: aturanSuara(n).variasi ?? 1 }, (_, v) => [n, v] as const));
  const satu = () => { if (batal.aborted) return; const x = antre.shift(); if (!x) return; audio.simpan(x[0], x[1], panggang(x[0], RESEP_FOTO[x[0]]!, x[1], false)); setTimeout(satu, 40); };
  if (typeof AudioBuffer !== "undefined") setTimeout(satu, 1500);
}
export const cumaHp = () => matchMedia("(hover: none) and (pointer: coarse)").matches || Math.min(screen.width, screen.height) < 500;

/** Photobooth dari dibuka sampai ditutup. Semua isinya baru diunduh saat mesinnya dibuka. */
export class Photobooth {
  readonly el = h("div", { class: "foto" });
  private isi = h("div", { class: "isiFoto" });
  private layar: Layar | null = null;
  readonly s = new Sesi();
  p: Panggung | null = null;
  dua: AlurDua | null = null;
  private milik: HTMLCanvasElement | null = null;
  progres: Progres & { siap: boolean; gagal: boolean } = { sudah: 0, total: 1, siap: false, gagal: false };
  readonly pantau = new Set<() => void>();
  private batal = new AbortController();
  private jam = 0;
  studio: Studio | null = null;
  /** Efek dan aksesori. Pilihannya bertahan selama photobooth terbuka. */ efek: EfekFoto | null = null;
  mati = false;

  constructor(readonly o: KonteksFoto) {
    this.el.append(ruangMulut(), this.isi);
    o.induk.append(this.el);
    if (cumaHp()) { this.ganti(() => layarHanyaLaptop(() => this.tutup(), dataUrl(nilSedih(), 1.5))); return; }
    this.bukaMulut();
    siapkanSuara(this.batal.signal);
    this.s.nama = [rapikanNamaFoto(o.profil().name), ""];
    addEventListener("beforeunload", this.cegah);
    if (o.dua) this.mulaiDua(); else this.halamanPilih();
    // Alat bantu tes. Build production membuang blok ini sepenuhnya.
    if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __foto: { booth: this, gambarTeks, isiTeks, muatHuruf, LATAR, FRAME, lukisSel, cetakFrame, orangBaru, rapikan, muatLatar } });
  }
  /** Peringatan bawaan browser kalau tab ditutup saat ada foto yang belum diunduh. */
  private cegah = (e: BeforeUnloadEvent) => { if (this.s.foto.some(Boolean) && !this.s.diunduh) e.preventDefault(); };
  private bukaMulut() {
    // Animasi penuh hanya di kunjungan pertama.
    let sudah = true;
    try { sudah = sessionStorage.getItem("kd.foto.masuk") === "1"; sessionStorage.setItem("kd.foto.masuk", "1"); } catch { /* mode privat */ }
    this.el.classList.add(sudah || this.o.tenang ? "masukCepat" : "masukPenuh");
    if (!sudah) audio.emit("hewan.kudanil");
  }
  /** Halaman lama ditutup dulu, baru yang baru dibuat. Kalau terbalik, pembersihannya merusak halaman baru. */
  ganti<L extends Layar>(buat: () => L, tenang = false): L {
    this.layar?.tutup?.();
    this.layar = null;
    this.studio = null;
    clearInterval(this.jam);
    if (this.p) this.p.onFrame = this.p.onLukis = this.p.onMuka = this.p.onSesudah = this.p.bergerak = this.p.onRingan = null;
    const l = buat();
    this.layar = l;
    // Studio memakai warna netral, supaya warna kulit di foto tidak terpengaruh.
    this.el.classList.toggle("tenang", tenang);
    this.isi.replaceChildren(l.el);
    return l;
  }

  // ---- Alur satu laptop ----
  private halamanPilih() {
    this.lepasKamera();
    const d = this.o.dia();
    this.ganti(() => layarPilih({ nunggu: d?.online && d.mesin === "foto" ? d.nama : null, kembali: () => this.tutup(), satu: () => { this.s.mode = "satu"; this.halamanNama(); }, dua: () => this.mulaiDua() }));
  }
  private mulaiDua() { this.dua = new AlurDua(this); }
  /** Keluar dari mode dua laptop, balik ke halaman pilih perangkat. */
  selesaiDua() { this.dua?.tutup(); this.dua = null; this.s.foto = []; this.s.antre.clear(); this.s.mode = "satu"; this.halamanPilih(); }
  private halamanNama() {
    this.siapkanStudio();
    this.ganti(() => layarNama({ nama: [this.s.nama[0] ?? "", this.s.nama[1] ?? ""], kembali: () => this.halamanPilih(), lanjut: (n) => { this.s.nama = [...n]; this.halamanKamera(); } }));
  }
  panggung() { return (this.p ??= new Panggung()); }
  /** Unduh dan siapkan AI lebih awal, selagi nama diisi dan kamera dicek. */
  siapkanStudio() {
    const p = this.panggung();
    if (this.siapUntuk === p && !this.progres.gagal) return;
    this.siapUntuk = p;
    // Kalau pemain mundur dan masuk lagi, panggungnya sudah baru. Laporan dari yang lama tidak boleh ikut terhitung.
    const kabar = (x: Partial<typeof this.progres>) => { if (this.p !== p || this.mati) return; Object.assign(this.progres, x); for (const f of this.pantau) f(); };
    kabar({ gagal: false, siap: false });
    void unduh(PAKET.studio, (x) => kabar(x), this.batal.signal).then(() => (p.mati ? undefined : p.otak.mulai())).then(() => kabar({ siap: true }), () => kabar({ gagal: true }));
  }
  private siapUntuk: Panggung | null = null;
  private halamanKamera() {
    const p = this.panggung();
    this.siapkanStudio();
    this.ganti(() => layarKamera({
      p, nama: this.s.nama, satuKamera: true, progres: () => this.progres, pantau: (f) => { this.pantau.add(f); return () => this.pantau.delete(f); }, ulangUnduh: () => this.siapkanStudio(),
      kembali: () => { p.kamera.matikan(); this.halamanNama(); }, lanjut: () => this.halamanRak(), namaKedua: (n) => { this.s.nama[1] = rapikanNamaFoto(n).trim(); },
    }));
  }
  get fotoMilik() { return this.milik; }
  pakaiMilik(k: HTMLCanvasElement) { this.milik = k; this.panggung().pilihan.milik = k; }
  bukaFoto = async (f: File) => {
    const bm = await createImageBitmap(f);
    const s = Math.min(1, 2560 / Math.max(bm.width, bm.height));
    const k = document.createElement("canvas");
    k.width = Math.round(bm.width * s); k.height = Math.round(bm.height * s);
    k.getContext("2d")!.drawImage(bm, 0, 0, k.width, k.height);
    bm.close();
    this.pakaiMilik(k);
    const p = this.panggung();
    p.pilihan.latar = "kita";
    await p.pasangLatar();
  };
  private halamanRak() {
    this.ganti(() => layarRak({ p: this.panggung(), s: this.s, milik: () => this.milik, unggah: this.bukaFoto, kembali: () => this.halamanKamera(), lanjut: () => this.halamanStudio() }));
  }
  /** `jam` dipakai menggambar efek. Dua laptop memakai jam server supaya bentuknya sama. */
  pasangEfek(slot: number, jam: () => number, nama: () => string[]) {
    if (this.efek && this.efek.slot !== slot) { this.efek.tutup(); this.efek = null; }
    this.efek ??= new EfekFoto(this.panggung(), slot, jam, nama);
    this.efek.gambarAks();
    return this.efek;
  }
  private halamanStudio(mulai = Math.max(0, this.s.kosong)) {
    const p = this.panggung();
    const efek = this.pasangEfek(0, () => performance.now(), () => (this.s.nama[1]?.trim() ? [...this.s.nama] : [this.s.nama[0]!]));
    const st: Studio = this.ganti(() => layarStudio({ p, s: this.s, efek: efek.panel, mulai, dua: false, kembali: () => this.halamanRak(), selesai: () => this.halamanHasil(false), jepret: (i, d) => this.hitungMundur(i, d), batal: () => { clearInterval(this.jam); st.hitung(null, -1); }, keluar: () => pastikanKeluar(st.el, this.s.foto.some(Boolean) && !this.s.diunduh, () => this.tutup()) }), true);
    this.studio = st;
    p.onFrame = (bm) => efek.frame(bm);
    p.onLukis = (a) => efek.lukis(a, a.orang[0]!, []);
    p.bergerak = () => efek.bergerak;
  }
  private hitungMundur(i: number, detik: number) {
    const st = this.studio!;
    const saat = performance.now() + detik * 1000;
    clearInterval(this.jam);
    const tik = () => {
      const sisa = (saat - performance.now()) / 1000;
      if (sisa > 0) { st.hitung(Math.ceil(sisa), detik); return; }
      clearInterval(this.jam);
      st.hitung(null, detik);
      this.jepret(i);
    };
    this.jam = window.setInterval(tik, 50);
    tik();
  }
  private jepret(i: number) {
    const p = this.panggung();
    const { s } = this;
    const orang = structuredClone(p.orang);
    const paket = this.efek?.rekam() ?? null;
    const efek = paket && { t: paket.t, paket: [paket] };
    const siap = p.potret();
    this.studio?.kilat();
    const kerja = siap.then(({ jadi }) => jadi).then((potongan) => { if (s.antre.get(i) === kerja) { s.foto[i] = { orang: [{ potongan, orang }], urut: [0], kursi: [0], efek }; s.diunduh = false; } });
    s.antre.set(i, kerja);
    void kerja.catch(() => { s.foto[i] = null; }).finally(() => { if (s.antre.get(i) === kerja) s.antre.delete(i); this.studio?.segar(); });
    this.studio?.tersimpan(i);
  }
  siapkanCetak = async (lapor: (v: number) => void) => {
    const { s } = this;
    const p = this.panggung();
    const n = s.jumlah;
    let sudah = 0;
    const maju = () => lapor(++sudah / (n * 2 + 1));
    await Promise.all(Array.from({ length: n }, async (_, i) => { await s.antre.get(i); maju(); }));
    const sel: (HTMLCanvasElement | null)[] = [];
    for (let i = 0; i < n; i++) { sel.push(await lukisSel(p, s, i)); maju(); await new Promise((ok) => setTimeout(ok)); }
    const k = await cetakFrame(s.frame, sel, s.teks);
    for (const c of sel) if (c) c.width = c.height = 1;
    maju();
    return k;
  };
  private halamanHasil(langsung: boolean) {
    const p = this.panggung();
    p.jedakan(true);
    const { s } = this;
    const lanjutkan = () => p.jedakan(false);
    this.ganti(() => layarHasil({
      s, langsung, tenang: this.o.tenang, siapkan: this.siapkanCetak,
      ulang: (daftar) => { lanjutkan(); for (const i of daftar) s.foto[i] = null; this.halamanStudio(daftar[0]!); },
      gantiFrame: () => { lanjutkan(); this.gantiRak(); },
      baru: () => { lanjutkan(); s.foto = []; s.diunduh = false; const { mirror } = p.orang; p.orang = { ...orangBaru(), mirror }; this.halamanRak(); },
      keluar: () => this.tutup(),
      // Satu laptop: yang ada di depan laptop ini sudah setuju semua, dan fotonya hanya tampil di sini.
      pajang: this.o.onPajang ? async () => { this.o.onPajang!(`satu-${Date.now().toString(36)}`, await this.siapkanCetak(() => {})); return "Dipajang di lobby. Fotonya tersimpan di browser ini saja."; } : undefined,
      ajak: () => salinTeks(this.ajakan()),
    }), false);
  }
  /** Ganti frame atau latar tanpa foto ulang. Potongan orangnya masih ada. */
  private gantiRak() {
    const { s } = this;
    const p = this.panggung();
    const tersedia = s.foto.filter(Boolean).length;
    const ket = h("p", { class: "ketFoto" });
    const lihat = (_x?: PilihanRak) => { const kurang = s.jumlah - tersedia; ket.textContent = kurang > 0 ? `Frame ini butuh ${kurang} foto lagi.` : ""; };
    lihat();
    this.ganti(() => layarRak({ p, s, milik: () => this.milik, unggah: this.bukaFoto, tombol: "Pakai ini", ket, ubah: lihat, kembali: () => this.halamanHasil(true), lanjut: () => { s.foto = s.foto.filter(Boolean); s.diunduh = false; if (s.lengkap) this.halamanHasil(true); else this.halamanStudio(); } }));
  }
  ajakan() { return `Foto bareng yuk di ${APP_NAME}! ${location.origin}/?room=${this.o.room}&ke=foto`; }

  private lepasKamera() { this.efek?.tutup(); this.efek = null; buangCetak(); this.p?.tutup(); this.p = null; this.progres = { sudah: 0, total: 1, siap: false, gagal: false }; }
  tutup() {
    if (this.mati) return;
    this.mati = true;
    removeEventListener("beforeunload", this.cegah);
    clearInterval(this.jam);
    this.batal.abort();
    this.layar?.tutup?.();
    this.dua?.tutup();
    this.lepasKamera();
    this.pantau.clear();
    audio.lepasBank("foto");
    this.el.remove();
    this.o.onTutup();
  }
}
