import type { AreaBoost, Bagian, DataLintasan, Lompat, Titik } from "./lintasan";
import type { Tuning } from "./tuning";

/** Posisi di jaringan lintasan. `r` nomor ruas (0 utama), `maju` jarak setara di ruas utama. */
export interface Proyeksi { r: number; i: number; s: number; d: number; maju: number }
const TAU = Math.PI * 2;
/** Selisih sudut terpendek, dari -PI sampai PI. */
export const selisihSudut = (a: number, b: number) => ((((a - b) % TAU) + TAU + Math.PI) % TAU) - Math.PI;

type P4 = [number, number, number, number];
/** Catmull-Rom centripetal: tidak membuat simpul di tikungan tajam. */
function spline(titik: readonly P4[], tutup: boolean, potong: number): P4[] {
  const hasil: P4[] = [];
  const n = titik.length;
  const ambil = (i: number): P4 => {
    if (tutup) return titik[(i + n) % n]!;
    if (i < 0) { const [a, b] = [titik[0]!, titik[1]!]; return a.map((v, k) => 2 * v - b[k]!) as P4; }
    if (i >= n) { const [a, b] = [titik[n - 1]!, titik[n - 2]!]; return a.map((v, k) => 2 * v - b[k]!) as P4; }
    return titik[i]!;
  };
  const campur = (a: P4, b: P4, ta: number, tb: number, t: number) => a.map((v, k) => ((tb - t) * v + (t - ta) * b[k]!) / (tb - ta)) as P4;
  for (let i = 0; i < (tutup ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [ambil(i - 1), ambil(i), ambil(i + 1), ambil(i + 2)];
    const j = (t: number, a: P4, b: P4) => t + Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]));
    const t1 = j(0, p0, p1);
    const t2 = j(t1, p1, p2);
    const t3 = j(t2, p2, p3);
    for (let k = 0; k < potong; k++) {
      const t = t1 + ((t2 - t1) * k) / potong;
      const [a1, a2, a3] = [campur(p0, p1, 0, t1, t), campur(p1, p2, t1, t2, t), campur(p2, p3, t2, t3, t)];
      hasil.push(campur(campur(a1, a2, 0, t2, t), campur(a2, a3, t1, t3, t), t1, t2, t));
    }
  }
  if (!tutup) hasil.push(titik[n - 1]!);
  return hasil;
}

/** Kecepatan putar maksimal tanpa drift pada kecepatan tertentu. */
export const putarMaks = (v: number, T: Tuning) => {
  const k = Math.min(1, Math.max(0, (v - 5) / (T.kecepatanMaks - 5)));
  return T.belokPelan + (T.belokKencang - T.belokPelan) * k;
};

/** Satu ruas jalan, dipotong kira-kira tiap 1 meter. Arah kanan adalah (-tz, tx). */
export class Ruas {
  readonly n: number;
  readonly panjang: number;
  readonly jarak: number;
  readonly x: Float64Array;
  readonly z: Float64Array;
  readonly y: Float64Array;
  readonly tx: Float64Array;
  readonly tz: Float64Array;
  /** Kemiringan: naik per meter. */
  readonly lereng: Float64Array;
  readonly setengah: Float64Array;
  readonly tembok: Float64Array;
  readonly bagian: Bagian[] = [];
  /** 1 kalau tidak ada tanah di bawahnya. */
  readonly lubang: Uint8Array;
  readonly lengkung: Float64Array;
  /** Garis balap: geser dari tengah, positif berarti ke kanan. */
  readonly garis: Float64Array;
  readonly lengkungGaris: Float64Array;
  readonly aman: Float64Array;

  constructor(readonly nomor: number, readonly tutup: boolean, titik: readonly Titik[], daftar: Record<string, Bagian>, setengah: number, bagianAwal: string, readonly lompat: readonly Lompat[], readonly boost: readonly AreaBoost[], readonly T: Tuning, tembok: number | null) {
    let w = setengah;
    let y = 0;
    const lengkap = titik.map((t) => { w = t[3] ?? w; y = t[2] ?? y; return [t[0], t[1], y, w] as P4; });
    const kasar = spline(lengkap, tutup, 30);
    const m = tutup ? kasar.length : kasar.length - 1;
    const s = [0];
    for (let i = 1; i <= m; i++) { const a = kasar[i - 1]!; const b = kasar[i % kasar.length]!; s.push(s[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    this.panjang = s.at(-1)!;
    this.n = Math.round(this.panjang) + (tutup ? 0 : 1);
    this.jarak = this.panjang / (tutup ? this.n : this.n - 1);
    const baru = () => new Float64Array(this.n);
    [this.x, this.z, this.y, this.tx, this.tz, this.lereng, this.setengah, this.tembok] = [baru(), baru(), baru(), baru(), baru(), baru(), baru(), baru()];
    [this.lengkung, this.garis, this.lengkungGaris, this.aman] = [baru(), baru(), baru(), baru()];
    this.lubang = new Uint8Array(this.n);
    let nama = titik[0]![4] ?? bagianAwal;
    for (let i = 0, j = 0; i < this.n; i++) {
      const d = Math.min(this.panjang, i * this.jarak);
      while (j < m - 1 && s[j + 1]! < d) j++;
      const f = (d - s[j]!) / (s[j + 1]! - s[j]!);
      const a = kasar[j]!;
      const b = kasar[(j + 1) % kasar.length]!;
      const v = a.map((q, k) => q + (b[k]! - q) * f);
      [this.x[i], this.z[i], this.y[i], this.setengah[i]] = v as P4;
      nama = titik[Math.min(titik.length - 1, Math.floor(j / 30))]![4] ?? nama;
      this.bagian.push(daftar[nama]!);
      this.tembok[i] = tembok ?? this.setengah[i]! + daftar[nama]!.lebarBahu;
    }
    // Ramp menanjak sebelum bibir, lalu celah tanpa tanah.
    for (const l of lompat) {
      const bibir = Math.round(l.di / this.jarak);
      const ramp = 11;
      for (let k = 0; k <= ramp; k++) { const i = bibir - k; if (i >= 0) this.y[i] = this.y[i]! + l.naik * (1 - k / ramp) ** 1.6; }
      for (let i = bibir + 1; i < bibir + l.celah / this.jarak; i++) this.lubang[this.ke(i)] = 1;
    }
    for (let i = 0; i < this.n; i++) {
      const a = this.ke(i - 1);
      const b = this.ke(i + 1);
      const dx = this.x[b]! - this.x[a]!;
      const dz = this.z[b]! - this.z[a]!;
      const p = Math.hypot(dx, dz);
      this.tx[i] = dx / p;
      this.tz[i] = dz / p;
      // Di bibir ramp dan tepi celah, kemiringan dihitung dari sisi yang masih ada tanahnya.
      const lepas = this.lubang[b]! !== this.lubang[i]!;
      this.lereng[i] = lepas ? (this.y[i]! - this.y[a]!) / this.jarak : this.lubang[a]! !== this.lubang[i]! ? (this.y[b]! - this.y[i]!) / this.jarak : (this.y[b]! - this.y[a]!) / p;
    }
    this.hitungLengkung(this.lengkung, 0);
    this.hitungGaris();
    this.hitungAman();
  }

  ke(i: number) { return this.tutup ? ((i % this.n) + this.n) % this.n : Math.min(this.n - 1, Math.max(0, i)); }
  indeks(s: number) { return this.ke(Math.floor(s / this.jarak)); }
  /** Titik dunia pada jarak `s` dengan geser `d` ke kanan. */
  titik(s: number, d: number): { x: number; y: number; z: number; arah: number; i: number } {
    const f = s / this.jarak;
    const i = this.ke(Math.floor(f));
    const j = this.ke(i + 1);
    const k = Math.min(1, Math.max(0, f - Math.floor(f)));
    const c = (a: Float64Array) => a[i]! + (a[j]! - a[i]!) * k;
    const tx = c(this.tx);
    const tz = c(this.tz);
    return { x: c(this.x) - tz * d, y: c(this.y), z: c(this.z) + tx * d, arah: Math.atan2(tz, tx), i };
  }
  tinggi(s: number) {
    const f = s / this.jarak;
    const i = this.ke(Math.floor(f));
    return this.y[i]! + (this.y[this.ke(i + 1)]! - this.y[i]!) * Math.min(1, Math.max(0, f - Math.floor(f)));
  }
  /** Titik terdekat. Dengan `dekat`, pencarian hanya di sekitar posisi terakhir supaya tidak pindah ke ruas sebelah. */
  cari(x: number, z: number, dekat: number | null, lebar = 16): { i: number; s: number; d: number; sisa: number } {
    let i = 0;
    let min = Infinity;
    if (dekat !== null && lebar === 16) {
      // Kart cuma bergeser sedikit tiap langkah, jadi cukup berjalan ke arah yang makin dekat.
      i = this.ke(dekat);
      min = (x - this.x[i]!) ** 2 + (z - this.z[i]!) ** 2;
      for (const arah of [1, -1]) for (let k = 0; k < lebar; k++) {
        const j = this.ke(i + arah);
        const q = (x - this.x[j]!) ** 2 + (z - this.z[j]!) ** 2;
        if (q >= min) break;
        min = q;
        i = j;
      }
    } else {
      const [mulai, jumlah] = dekat === null ? [0, this.n] : [dekat - lebar, lebar * 2 + 1];
      for (let k = 0; k < jumlah; k++) {
        const j = this.ke(mulai + k);
        const q = (x - this.x[j]!) ** 2 + (z - this.z[j]!) ** 2;
        if (q < min) { min = q; i = j; }
      }
    }
    const dx = x - this.x[i]!;
    const dz = z - this.z[i]!;
    const maju = dx * this.tx[i]! + dz * this.tz[i]!;
    let s = i * this.jarak + maju;
    let sisa = 0;
    if (this.tutup) s = ((s % this.panjang) + this.panjang) % this.panjang;
    else { sisa = s < 0 ? -s : Math.max(0, s - this.panjang); s = Math.min(this.panjang, Math.max(0, s)); }
    return { i, s, d: -dx * this.tz[i]! + dz * this.tx[i]!, sisa };
  }

  private hitungLengkung(hasil: Float64Array, geser: 0 | 1) {
    const m = 4;
    const px = (i: number) => this.x[i]! - this.tz[i]! * this.garis[i]! * geser;
    const pz = (i: number) => this.z[i]! + this.tx[i]! * this.garis[i]! * geser;
    for (let i = 0; i < this.n; i++) {
      const a = this.ke(i - m);
      const b = this.ke(i + m);
      if (a === i || b === i) continue;
      const h1 = Math.atan2(pz(i) - pz(a), px(i) - px(a));
      const h2 = Math.atan2(pz(b) - pz(i), px(b) - px(i));
      hasil[i] = selisihSudut(h2, h1) / ((Math.hypot(px(i) - px(a), pz(i) - pz(a)) + Math.hypot(px(b) - px(i), pz(b) - pz(i))) / 2);
    }
  }
  /** Garis balap: tali yang ditarik kencang di dalam jalan, jadi otomatis lebar, dalam, lebar. */
  private hitungGaris() {
    const m = 5;
    const jauh = this.n > 600 ? 900 : 500;
    for (let ulang = 0; ulang < jauh; ulang++) {
      for (let i = this.tutup ? 0 : 6; i < (this.tutup ? this.n : this.n - 6); i++) {
        const a = this.ke(i - m);
        const b = this.ke(i + m);
        const batas = Math.max(0.4, this.setengah[i]! - 1.4);
        const ax = (this.x[a]! - this.tz[a]! * this.garis[a]! + this.x[b]! - this.tz[b]! * this.garis[b]!) / 2 - this.x[i]!;
        const az = (this.z[a]! + this.tx[a]! * this.garis[a]! + this.z[b]! + this.tx[b]! * this.garis[b]!) / 2 - this.z[i]!;
        this.garis[i] = Math.min(batas, Math.max(-batas, this.garis[i]! + (-ax * this.tz[i]! + az * this.tx[i]! - this.garis[i]!) * 0.5));
      }
    }
    this.hitungLengkung(this.lengkungGaris, 1);
  }
  /** Kecepatan aman di garis balap, sudah termasuk jarak mengerem sebelum tikungan. */
  private hitungAman() {
    const maks = this.T.kecepatanMaks * 1.05;
    for (let i = 0; i < this.n; i++) {
      const k = Math.abs(this.lengkungGaris[i]!);
      let v = maks;
      while (v > 5 && v * k > putarMaks(v, this.T) * 0.96) v -= 0.1;
      this.aman[i] = v;
    }
    for (let ulang = 0; ulang < 2; ulang++)
      for (let i = this.n - 1; i >= 0; i--) this.aman[i] = Math.min(this.aman[i]!, Math.sqrt(this.aman[this.ke(i + 1)]! ** 2 + 2 * this.T.rem * 0.55 * this.jarak));
  }
}

export interface Cabang { ruas: Ruas; id: string; jenis: "pintas" | "setara"; /** Titik masuk dan keluar di ruas utama. */ masuk: number; keluar: number }

/** Jaringan lintasan: ruas utama yang tertutup, ditambah cabang dan jalan pintas. */
export class Jalur extends Ruas {
  readonly cabang: Cabang[];
  readonly semua: Ruas[];

  constructor(readonly data: DataLintasan) {
    super(0, true, data.titik, data.bagian, data.setengah, Object.keys(data.bagian)[0]!, data.lompat, data.boost, data.tuning, data.id === "mini" ? data.tembok : null);
    this.cabang = data.cabang.map((c, k) => {
      const ruas = new Ruas(k + 1, false, c.titik, data.bagian, 4, c.bagian, c.lompat ?? [], c.boost ?? [], data.tuning, null);
      const masuk = this.cari(ruas.x[0]!, ruas.z[0]!, null).s;
      const keluar = this.cari(ruas.x[ruas.n - 1]!, ruas.z[ruas.n - 1]!, null).s;
      // Ujung cabang disamakan tingginya dengan jalan utama supaya tidak ada undakan.
      for (let i = 0; i < 14; i++) {
        const f = 1 - i / 14;
        for (const q of [i, ruas.n - 1 - i]) { const t = this.tinggi(this.cari(ruas.x[q]!, ruas.z[q]!, null).s); ruas.y[q] = ruas.y[q]! + (t - ruas.y[q]!) * f; }
      }
      return { ruas, id: c.id, jenis: c.jenis, masuk, keluar };
    });
    this.semua = [this, ...this.cabang.map((c) => c.ruas)];
  }

  /** Jarak setara di ruas utama, dipakai untuk urutan dan checkpoint. */
  maju(r: number, s: number) {
    if (r === 0) return s;
    const c = this.cabang[r - 1]!;
    return c.masuk + (s / c.ruas.panjang) * (c.keluar - c.masuk);
  }
  /** Posisi kart di jaringan. Di persimpangan, dipilih ruas yang badan jalannya paling pas. */
  proyeksi(x: number, z: number, dari: Proyeksi | null = null, /** Cabang yang sedang tertutup, satu bit per nomor ruas. */ larang = 0): Proyeksi {
    if (this.cabang.length === 0 || dari === null) {
      let terbaik: Proyeksi | null = null;
      let min = Infinity;
      for (const u of this.semua) {
        const q = u.cari(x, z, dari ? dari.i : null);
        const lebih = Math.abs(q.d) - u.setengah[q.i]! + q.sisa * 4;
        if (lebih < min) { min = lebih; terbaik = { r: u.nomor, i: q.i, s: q.s, d: q.d, maju: this.maju(u.nomor, q.s) }; }
      }
      return terbaik!;
    }
    const kini = this.semua[dari.r]!.cari(x, z, dari.i);
    const jadi = (r: number, q: { i: number; s: number; d: number }) => ({ r, i: q.i, s: q.s, d: q.d, maju: this.maju(r, q.s) });
    const isi = (u: Ruas, q: { i: number; d: number; sisa: number }) => Math.abs(q.d) / u.setengah[q.i]! + q.sisa * 2;
    if (dari.r === 0) {
      // Jalan utama menang selama kart masih di badan jalannya, jadi memotong tikungan tidak menyedot ke jalan pintas.
      if (isi(this, kini) < 1) return jadi(0, kini);
      for (const c of this.cabang) {
        if (larang & (1 << c.ruas.nomor) || dari.maju < c.masuk - 14 || dari.maju > c.keluar + 14) continue;
        const q = c.ruas.cari(x, z, Math.round((((dari.maju - c.masuk) / (c.keluar - c.masuk)) * c.ruas.panjang) / c.ruas.jarak), 34);
        if (isi(c.ruas, q) < 1.1) return jadi(c.ruas.nomor, q);
      }
      return jadi(0, kini);
    }
    const c = this.cabang[dari.r - 1]!;
    const f = dari.s / c.ruas.panjang;
    // Kembali ke jalan utama hanya di dekat ujung cabang.
    if (f < 0.3 || f > 0.6) {
      const q = this.cari(x, z, Math.round(dari.maju / this.jarak), 34);
      if (isi(this, q) < 0.94) return jadi(0, q);
    }
    return jadi(dari.r, kini);
  }
  /** Posisi untuk mengemudi: di mulut cabang yang dipilih, anggap sudah berada di cabang itu. */
  posisiRute(x: number, z: number, p: Proyeksi, pilihan: ReadonlySet<number>): { r: number; s: number } {
    if (p.r !== 0 || pilihan.size === 0) return p;
    for (const c of this.cabang) {
      if (!pilihan.has(c.ruas.nomor) || p.maju < c.masuk || p.maju > c.masuk + (c.keluar - c.masuk) * 0.4) continue;
      const q = c.ruas.cari(x, z, Math.round((p.maju - c.masuk) / c.ruas.jarak), 34);
      if (Math.abs(q.d) < 9) return { r: c.ruas.nomor, s: q.s };
    }
    return p;
  }

  /** Titik di depan sejauh `jauh` meter, mengikuti cabang yang dipilih. */
  susur(p: { r: number; s: number }, jauh: number, pilihan: ReadonlySet<number>): { ruas: Ruas; s: number } {
    let { r, s } = p;
    if (r === 0 && pilihan.size === 0) return { ruas: this, s: (s + jauh) % this.panjang };
    let sisa = jauh;
    for (let k = 0; k < 4; k++) {
      if (r === 0) {
        let dekat: Cabang | null = null;
        let jarak = Infinity;
        for (const c of this.cabang) {
          const d = (((c.masuk - s) % this.panjang) + this.panjang) % this.panjang;
          if (pilihan.has(c.ruas.nomor) && d < jarak) { dekat = c; jarak = d; }
        }
        if (!dekat || jarak > sisa) return { ruas: this, s: (s + sisa) % this.panjang };
        sisa -= jarak;
        r = dekat.ruas.nomor;
        s = 0;
      } else {
        const c = this.cabang[r - 1]!;
        if (s + sisa <= c.ruas.panjang) return { ruas: c.ruas, s: s + sisa };
        sisa -= c.ruas.panjang - s;
        r = 0;
        s = c.keluar;
      }
    }
    return { ruas: this.semua[r]!, s };
  }
  /** Tinggi tanah di bawah posisi ini, atau null kalau tidak ada tanah. */
  tanah(p: Proyeksi): number | null {
    const u = this.semua[p.r]!;
    if (u.lubang[p.i] || (!u.bagian[p.i]!.pagar && Math.abs(p.d) > u.tembok[p.i]!)) return null;
    return u.tinggi(p.s);
  }
}
