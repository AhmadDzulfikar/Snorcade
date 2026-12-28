import { Jalur, selisihSudut } from "./jalur";
import { beriBoost, DT, type Kart, kartBaru, type Kejadian, laju, langkahKart, type Setir } from "./kart";
import type { DataLintasan } from "./lintasan";
import { type Sifat, Supir, type Tetangga, type Tingkat } from "./supir";

export interface Peserta {
  id: string;
  nama: string;
  manusia: boolean;
  /** Dihitung di perangkat ini. Kart pasangan datang dari jaringan. */
  lokal: boolean;
  sifat: Sifat | null;
  kart: Kart;
  supir: Supir;
  /** Checkpoint yang sudah dilewati, dihitung terus dari start. */
  cek: number;
  lapMulai: number;
  lap: number[];
  /** Total waktu dalam milidetik, null kalau belum finish. */
  total: number | null;
  perkiraan: boolean;
  posisi: number;
  driftKini: number;
  driftTerlama: number;
  menyalip: number;
  terbalik: number;
  gasSejak: number | null;
  sudahStart: boolean;
  kejadian: Kejadian[];
}
export interface BahanPeserta { id: string; nama: string; manusia: boolean; lokal: boolean; sifat?: Sifat; tingkat?: Tingkat; rnd?: () => number; bentuk?: number }
export const DIAM: Setir = { gas: 0, rem: false, belok: 0, drift: false };

/** Satu balapan penuh, tanpa gambar. Dipakai game, bot pasangan, dan tes. */
export class Balapan {
  readonly jalur: Jalur;
  readonly peserta: Peserta[];
  /** Detik sejak lampu start. Negatif berarti masih hitung mundur. */
  waktu: number;
  private readonly ruas: number;

  constructor(readonly data: DataLintasan, bahan: readonly BahanPeserta[], hitungMundur = 3) {
    this.jalur = new Jalur(data);
    this.ruas = this.jalur.panjang / data.cekpoin;
    this.waktu = -hitungMundur;
    this.peserta = bahan.map((b, i) => {
      // Grid dua kolom di belakang garis start, urutan pertama paling depan.
      const kart = kartBaru(this.jalur, this.jalur.panjang - 5 - i * 3.4, (i % 2 ? 1 : -1) * data.setengah * 0.45);
      return {
        id: b.id, nama: b.nama, manusia: b.manusia, lokal: b.lokal, sifat: b.sifat ?? null, kart, supir: new Supir(b.sifat, b.tingkat, b.rnd, b.bentuk),
        cek: 0, lapMulai: 0, lap: [], total: null, perkiraan: false, posisi: i + 1, driftKini: 0, driftTerlama: 0, menyalip: 0, terbalik: 0, gasSejak: null, sudahStart: false, kejadian: [],
      };
    });
  }

  /** Jarak tempuh dari garis start, dipakai untuk urutan. */
  tempuh(p: Peserta): number {
    const { panjang } = this.jalur;
    if (p.cek === 0) return p.kart.di.maju > panjang / 2 ? p.kart.di.maju - panjang : 0;
    const dasar = (p.cek - 1) * this.ruas;
    const di = (((p.kart.di.maju - dasar) % panjang) + panjang) % panjang;
    return dasar + (di < panjang / 2 ? Math.min(di, this.ruas) : 0);
  }
  /** Lap yang sedang dijalani, mulai dari 1. */
  lapKe(p: Peserta) { return Math.min(this.data.lap, Math.max(1, Math.floor((p.cek - 1) / this.data.cekpoin) + 1)); }

  /** Satu langkah 1/60 detik. `setir` untuk peserta manusia lokal, sisanya dikemudikan supirnya. */
  langkah(setir: ReadonlyMap<string, Setir>) {
    this.waktu += DT;
    const { jalur } = this;
    const pemain = this.peserta.filter((p) => p.manusia && p.total === null);
    const acuan = pemain.length ? Math.max(...pemain.map((p) => this.tempuh(p))) : null;

    for (const p of this.peserta) {
      p.kejadian.length = 0;
      if (!p.lokal) continue;
      const k = p.kart;
      let i = p.total === null ? setir.get(p.id) : undefined;
      if (!i) {
        const kejar = acuan === null || p.manusia ? 0 : (acuan - this.tempuh(p)) / 25;
        p.supir.pilihRute(jalur, this.lapKe(p), this.terbuka);
        i = p.supir.putuskan(k, jalur, DT, this.tetangga(p), kejar, this.lapKe(p) === this.data.lap);
        if (this.waktu < (p.sifat?.reaksi ?? 0.25) && !p.manusia) i = DIAM;
        else if (p.total !== null) i = { ...i, gas: Math.min(i.gas, 0.6) };
      }
      if (this.waktu < 0) { this.siapStart(p, i); continue; }
      if (!p.sudahStart) this.start(p, i);
      k.tempel = this.menempel(p) ? k.tempel + DT : 0;
      langkahKart(k, i, jalur, p.kejadian);
      p.driftKini = k.drift !== 0 ? p.driftKini + DT : 0;
      p.driftTerlama = Math.max(p.driftTerlama, p.driftKini);
      const v = Math.hypot(k.vx, k.vz);
      const u = jalur.semua[k.di.r]!;
      const mundur = v > 2 && !k.udara && k.vx * u.tx[k.di.i]! + k.vz * u.tz[k.di.i]! < -0.3 * v;
      p.terbalik = mundur ? p.terbalik + DT : 0;
    }
    this.senggol();
    for (const p of this.peserta) this.cekpoin(p);
    this.urutkan();
  }

  /** Cabang yang sedang bisa dilewati. */
  terbuka = (_id: string) => true;

  private siapStart(p: Peserta, i: Setir) {
    // Gas (atau tombol drift di HP) ditekan tepat sebelum lampu terakhir memberi boost.
    const tekan = p.manusia && (i.otomatis ? i.drift : i.gas > 0);
    if (tekan) p.gasSejak ??= this.waktu; else p.gasSejak = null;
  }
  private start(p: Peserta, i: Setir) {
    if (this.waktu < 0) return;
    if (p.gasSejak !== null) {
      p.sudahStart = true;
      if (p.gasSejak >= -this.jalur.T.startJendela) this.startCepat(p); else p.kart.selip = this.jalur.T.startSelip;
    } else if (i.otomatis ? i.drift || this.waktu > this.jalur.T.startJendela : i.gas > 0) {
      p.sudahStart = true;
      if (p.manusia && this.waktu <= this.jalur.T.startJendela) this.startCepat(p);
    }
  }
  private startCepat(p: Peserta) { beriBoost(p.kart, this.jalur.T.startBoost, this.jalur.T.startBoostLama); p.kejadian.push({ jenis: "boost", tingkat: 1 }); }

  private tetangga(p: Peserta): Tetangga[] {
    const { panjang } = this.jalur;
    const hasil: Tetangga[] = [];
    for (const q of this.peserta) {
      if (q === p) continue;
      let jarak = (((q.kart.di.maju - p.kart.di.maju) % panjang) + panjang) % panjang;
      if (jarak > panjang / 2) jarak -= panjang;
      if (Math.abs(jarak) < 18 && q.kart.di.r === p.kart.di.r) hasil.push({ kart: q.kart, jarak });
    }
    return hasil;
  }
  private menempel(p: Peserta) {
    return laju(p.kart) > 10 && this.tetangga(p).some((t) => t.jarak > 1.6 && t.kart.di.r === p.kart.di.r && t.jarak < this.jalur.T.tempelJarak && Math.abs(t.kart.di.d - p.kart.di.d) < 1.5 && Math.abs(selisihSudut(t.kart.arah, p.kart.arah)) < 0.6);
  }

  /** Senggolan ringan. Dua kart manusia saling tembus, dan hanya kart lokal yang digeser. */
  private senggol() {
    const D = 1.8;
    for (let a = 0; a < this.peserta.length; a++) for (let b = a + 1; b < this.peserta.length; b++) {
      const p = this.peserta[a]!;
      const q = this.peserta[b]!;
      if (p.manusia && q.manusia) continue;
      const dx = q.kart.x - p.kart.x;
      const dz = q.kart.z - p.kart.z;
      const r = Math.hypot(dx, dz);
      if (r >= D || r < 1e-6 || Math.abs(p.kart.y - q.kart.y) > 1.4 || p.kart.camar > 0 || q.kart.camar > 0) continue;
      const nx = dx / r;
      const nz = dz / r;
      const relatif = Math.max(0, (p.kart.vx - q.kart.vx) * nx + (p.kart.vz - q.kart.vz) * nz);
      for (const [o, arah] of [[p, -1], [q, 1]] as const) {
        if (!o.lokal) continue;
        const dorong = (D - r) * 0.5 * arah;
        o.kart.x += nx * dorong;
        o.kart.z += nz * dorong;
        o.kart.vx += nx * arah * Math.min(2.2, relatif * 0.5);
        o.kart.vz += nz * arah * Math.min(2.2, relatif * 0.5);
        o.kart.di = this.jalur.proyeksi(o.kart.x, o.kart.z, o.kart.di);
        if (relatif > 2) o.kejadian.push({ jenis: "bentur", kuat: Math.min(0.5, relatif / 14) });
      }
    }
  }

  /** Checkpoint harus dilewati berurutan ke depan. Memotong atau mundur tidak menghasilkan apa-apa. */
  private cekpoin(p: Peserta) {
    if (p.total !== null) return;
    const { panjang } = this.jalur;
    const target = (p.cek % this.data.cekpoin) * this.ruas;
    const lewat = (((p.kart.di.maju - target) % panjang) + panjang) % panjang;
    if (lewat > this.ruas * 0.5) return;
    p.cek++;
    const lapSelesai = p.cek > 1 && (p.cek - 1) % this.data.cekpoin === 0;
    if (!lapSelesai) return;
    const kini = Math.round(this.waktu * 1000);
    p.lap.push(kini - p.lapMulai);
    p.lapMulai = kini;
    // Waktu finish kart pasangan datang dari server, bukan ditebak di sini.
    if (p.lokal && p.lap.length >= this.data.lap) p.total = kini;
  }

  urutkan() {
    const urut = [...this.peserta].sort((a, b) => (a.total !== null && b.total !== null ? a.total - b.total : a.total !== null ? -1 : b.total !== null ? 1 : this.tempuh(b) - this.tempuh(a)));
    urut.forEach((p, i) => {
      if (this.waktu > 4 && i + 1 < p.posisi && p.total === null) p.menyalip += p.posisi - i - 1;
      p.posisi = i + 1;
    });
  }

  /** Beri waktu perkiraan untuk yang belum finish, dari kecepatan rata-ratanya sendiri. */
  tutup() {
    const penuh = this.jalur.panjang * this.data.lap;
    for (const p of this.peserta) {
      if (p.total !== null) continue;
      const tempuh = Math.max(20, this.tempuh(p));
      p.total = Math.round((Math.max(this.waktu, 1) * 1000 * penuh) / tempuh);
      p.perkiraan = true;
    }
    this.urutkan();
  }
}
