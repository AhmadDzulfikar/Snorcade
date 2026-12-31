/**
 * Mengumpulkan posisi semua orang menjadi satu paket. Kabar terbaru tiap orang menggantikan yang lama,
 * dan paketnya berangkat paling sering sekali tiap `jeda`. Untuk 6 orang yang masing-masing mengirim 15 kali
 * per detik, pesan keluarnya turun dari 450 menjadi 90 per detik.
 */
export class Paket<T> {
  private isi = new Map<number, T>();
  private akhir = -Infinity;
  constructor(private now: () => number, private jeda: number, private kirim: (isi: T[]) => void) {}
  taruh(s: number, x: T) {
    this.isi.set(s, x);
    if (this.now() - this.akhir >= this.jeda) this.siram();
  }
  /** Kabar pasti sudah datang dari orang ini, jadi posisi yang tertahan sudah basi. */
  buang(s: number) { this.isi.delete(s); }
  siram() {
    if (!this.isi.size) return;
    const x = [...this.isi.values()];
    this.isi.clear();
    this.akhir = this.now();
    this.kirim(x);
  }
  /** Kapan yang tertahan harus berangkat. Null kalau tidak ada. */
  jatuh() { return this.isi.size ? this.akhir + this.jeda : null; }
}
