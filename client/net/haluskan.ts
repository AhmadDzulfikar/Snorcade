import type { Arah, Posisi } from "../../shared/protocol";

export interface Titik extends Posisi { jalan: boolean; at: number }

/**
 * Interpolation buffer untuk posisi pasangan.
 * `at` memakai jam pengirim. Selisih jamnya ditaksir dari paket yang paling cepat sampai,
 * jadi delay tetap tidak terasa dan cuma jitter yang perlu diredam.
 */
export class Penghalus {
  private titik: Titik[] = [];
  private selisih = Infinity;
  constructor(private tunda = 130) {}

  reset(p?: Posisi) {
    this.titik = p ? [{ x: p.x, y: p.y, arah: p.arah, jalan: false, at: -Infinity }] : [];
    this.selisih = Infinity;
  }
  tambah(t: Titik, tiba: number) {
    const akhir = this.titik.at(-1);
    if (akhir && t.at <= akhir.at) return;
    // Naik pelan supaya bisa menyesuaikan kalau rute jaringan melambat.
    this.selisih = Math.min(tiba - t.at, this.selisih === Infinity ? Infinity : this.selisih + 2);
    this.titik.push(t);
    if (this.titik.length > 40) this.titik.shift();
  }
  ambil(sekarang: number): { x: number; y: number; arah: Arah; jalan: boolean } | null {
    const t = sekarang - this.selisih - this.tunda;
    while (this.titik.length > 2 && this.titik[1]!.at <= t) this.titik.shift();
    const [a, b] = this.titik;
    if (!a) return null;
    if (!b || t <= a.at) return a;
    if (t >= b.at) return b;
    const k = a.at === -Infinity ? 1 : (t - a.at) / (b.at - a.at);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, arah: b.arah, jalan: a.jalan || b.jalan };
  }
}

const JEDA = 1000 / 12;
/** Menentukan kapan posisi sendiri dikirim: maksimal 12 kali per detik, dan hanya saat bergerak. */
export class PengirimGerak {
  private terakhir = -Infinity;
  private jalan = false;
  constructor(private kirim: (t: Titik) => void) {}

  perbarui(p: Posisi, jalan: boolean, at: number) {
    const berubah = jalan !== this.jalan;
    if (!jalan && !berubah) return;
    // Mulai dan berhenti dikirim segera supaya titik ujungnya tepat.
    if (!berubah && at - this.terakhir < JEDA) return;
    this.jalan = jalan;
    this.terakhir = at;
    this.kirim({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, arah: p.arah, jalan, at: Math.round(at) });
  }
}
