import { ambil, bukaRingkas, cariCocok, cocokPapan, type DaftarTetangga, jarakTempel, kunci, type Meja, type MejaRingkas, pindah, putarDi, satukan, type Tempat } from "./aturan";
import { kelompokDi, type StatusPuzzle, terapkan, type UbahPuzzle } from "./jaringan";

export interface HasilTaruh { /** Kelompok sesudah disatukan. */ id: number; gabung: number[]; kunci: boolean; /** Berapa keping di kelompok yang ditempeli. */ besar: number }
/**
 * Meja di satu laptop. Gerakan sendiri langsung terlihat tanpa menunggu server, lalu disamakan dengan kabar server.
 * Dipakai layar permainan, bot, dan tes.
 */
export class MejaPemain {
  meja: Meja | null = null;
  status: StatusPuzzle | null = null;
  kursi = 0;
  tetangga: DaftarTetangga = [];
  /** Taruhan sendiri yang belum dijawab server, per keping. */
  private tunda = new Map<number, number>();
  /** Keping yang benar-benar sedang di tangan kita. */ private tangan = new Set<number>();
  private aksi = 0;
  /** Aksi sampai nomor ini dikirim sebelum meja disamakan ulang, jadi jawabannya diterapkan utuh. */ private sebelumSama = 0;
  /** Berubah oleh kabar dari luar: keping mana saja, dan kenapa. */
  onUbah: (u: UbahPuzzle, sendiri: boolean) => void = () => {};
  onTolak: (keping: number[]) => void = () => {};
  onMeja: () => void = () => {};

  constructor(private kirim: (tipe: string, isi: unknown) => void) {}

  terima(tipe: string, isi: unknown): boolean {
    switch (tipe) {
      case "status": this.status = isi as StatusPuzzle; if (this.meja) this.meja.petunjuk = this.status.petunjuk; if (this.status.tahap === "pilih") { this.meja = null; this.tunda.clear(); } return true;
      case "meja": this.meja = bukaRingkas(isi as MejaRingkas); this.tunda.clear(); this.sebelumSama = this.aksi;
        // Yang sedang dipegang dilepas dulu. Pesan "ambil" yang masih di jalan bisa membuat server mengira kita memegang sesuatu.
        if (this.meja && (this.tangan.size || [...this.meja.kelompok.values()].some((g) => g.pegang === this.kursi) || this.aksi)) this.kirim("lepas", {});
        this.tangan.clear();
        this.onMeja();
        return true;
      case "ubah": this.ubah(isi as UbahPuzzle); return true;
      case "putar": { const { s, g, t } = isi as { s: number; g: number; t: [number, number, number] }; if (this.meja && s !== this.kursi) Object.assign(kelompokDi(this.meja, g), { k: t[0], x: t[1], y: t[2] }); return true; }
      case "tolak": {
        const m = this.meja;
        if (!m) return true;
        const g = (isi as { g: number[][] }).g;
        for (const [i, k, x, y, p, terkunci] of g) { const q = kelompokDi(m, i!); Object.assign(q, { k, x, y, pegang: p! < 0 ? null : p, kunci: terkunci === 1 }); }
        for (const x of g) this.tangan.delete(x[0]!);
        this.onTolak(g.map((x) => x[0]!));
        return true;
      }
    }
    return false;
  }
  private ubah(u: UbahPuzzle) {
    const m = this.meja;
    if (!m) return;
    const sendiri = "s" in u && u.s === this.kursi && !("u" in u && u.u <= this.sebelumSama);
    if (sendiri && u.j === "ambil") { for (const i of u.g) kelompokDi(m, i).z = u.z + u.g.indexOf(i); m.z = Math.max(m.z, u.z + u.g.length); }
    else if (sendiri && u.j === "taruh") {
      // Sudah lebih dulu terlihat di sini. Tempatnya hanya dipakai kalau kepingnya belum kita ambil lagi.
      let baru = false;
      for (const i of u.g) { const n = (this.tunda.get(i) ?? 1) - 1; if (n > 0) this.tunda.set(i, n); else this.tunda.delete(i); if (n > 0 || kelompokDi(m, i).pegang === this.kursi) baru = true; }
      if (!baru) terapkan(m, u);
      else if (u.gabung.length) { const g = kelompokDi(m, u.g[0]!); const simpan = { k: g.k, x: g.x, y: g.y, pegang: g.pegang }; terapkan(m, u); Object.assign(kelompokDi(m, u.g[0]!), simpan); }
    } else if (u.j === "lepas" && u.s === this.kursi) { for (const g of m.kelompok.values()) if (g.pegang === this.kursi && !g.isi.some((i) => this.tangan.has(i))) g.pegang = null; }
    else terapkan(m, u);
    // Kabar orang lain bisa mendahului jawaban atas ambilan kita. Selama belum ditolak, kepingnya tetap di tangan kita.
    for (const i of this.tangan) { const g = kelompokDi(m, i); if (g.kunci) this.tangan.delete(i); else g.pegang = this.kursi; }
    this.onUbah(u, sendiri);
  }

  /** Ambil beberapa kelompok sekaligus. Mengembalikan yang berhasil, sebagai nomor kelompok. */
  ambil(id: number[]): number[] {
    const m = this.meja;
    if (!m) return [];
    const dapat = id.filter((i) => ambil(m, i, this.kursi));
    for (const i of dapat) this.tangan.add(i);
    if (dapat.length) this.kirim("ambil", { g: dapat, u: ++this.aksi });
    return dapat;
  }
  /** Sedang di tangan kita. */ pegang(keping: number) { return this.meja !== null && kelompokDi(this.meja, keping).pegang === this.kursi && kelompokDi(this.meja, keping).isi.some((i) => this.tangan.has(i)); }
  geser(keping: number, t: Tempat) { return this.meja !== null && pindah(this.meja, this.meja.di[keping]!, this.kursi, t); }
  /** Masukkan ke nampan, atau keluarkan dengan nomor -1. Yang sedang di tangan ikut dilepas, karena server juga melepasnya. */
  masuk(semua: number[], n: number) {
    const m = this.meja;
    if (!m) return;
    const id = semua.filter((i) => { const g = kelompokDi(m, i); return !g.kunci && (g.pegang === null || g.pegang === this.kursi); });
    if (!id.length) return;
    for (const i of id) for (const k of kelompokDi(m, i).isi) this.tangan.delete(k);
    terapkan(m, { j: "masuk", g: id, n, z: m.z + 1 });
    for (let i = 0; i < id.length; i += 300) this.kirim("masuk", { g: id.slice(i, i + 300), n });
  }
  /** Putar satu kelompok yang sedang dipegang, di sekitar satu titik meja. */
  putar(id: number, x: number, y: number, kali = 1): boolean {
    const g = this.meja ? kelompokDi(this.meja, id) : null;
    if (!this.meja?.putar || !g || g.pegang !== this.kursi) return false;
    Object.assign(g, putarDi(g, x, y, kali));
    this.kirim("putar", { g: id, t: [g.k, g.x, g.y] });
    return true;
  }
  /**
   * Taruh yang sedang dipegang. Kalau cocok dengan tetangganya, langsung menempel. Kalau tidak, dia hanya diam di meja.
   * `piksel` adalah satuan meja per piksel layar, supaya jarak tempelnya tetap masuk akal saat zoom.
   */
  taruh(id: number[], piksel: number, pinggir: readonly boolean[] = []): HasilTaruh | null {
    const m = this.meja;
    if (!m) return null;
    const milik = [...new Set(id.map((i) => m.di[i]!))].filter((i) => this.pegang(i));
    if (!milik.length) return null;
    // Nomor kelompok bisa berubah setelah menyatu, jadi yang dikirim adalah keping dan tempat sebelum menyatu.
    const t = milik.map((i) => { const g = m.kelompok.get(i)!; return [g.k, g.x, g.y]; });
    const jarak = jarakTempel(m, piksel);
    const gabung: number[] = [];
    let besar = 0;
    let terkunci = false;
    let jumlahPinggir = 0;
    let kini = milik[0]!;
    if (m.mode === "garis") {
      const cocok = milik.filter((i) => cocokPapan(m, i, jarak));
      if (cocok.length === milik.length || milik.length === 1) for (const i of cocok) { if (pinggir[i]) jumlahPinggir++; terkunci = kunci(m, i, this.kursi) || terkunci; }
    } else if (milik.length === 1) for (let n = 0; n < 24; n++) {
      const g = m.kelompok.get(kini)!;
      const q = cariCocok(m, kini, this.tetangga, n ? jarak * 0.6 : jarak);
      if (q === null) break;
      const isi = m.kelompok.get(q)!.isi;
      besar = Math.max(besar, Math.min(isi.length, g.isi.length));
      if (pinggir[id[0]!] && isi.some((i) => pinggir[i])) jumlahPinggir++;
      const keping = isi[0]!;
      const jadi = satukan(m, q, kini, this.kursi);
      if (!jadi) break;
      gabung.push(keping);
      kini = jadi.id;
    }
    for (const i of milik) { const g = kelompokDi(m, i); g.pegang = null; for (const k of g.isi) this.tangan.delete(k); this.tunda.set(i, (this.tunda.get(i) ?? 0) + 1); }
    this.kirim("taruh", { g: milik, t, gabung, kunci: terkunci, pinggir: Math.min(24, jumlahPinggir), u: ++this.aksi });
    return { id: m.di[milik[0]!]!, gabung, kunci: terkunci, besar };
  }
}
