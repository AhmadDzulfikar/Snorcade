import { ATURAN, type Aturan, aturanSuara, BATAS, dariDb, DUCK, JALUR, type Jalur, JARAK, LIMITER, type NamaSuara, type Tingkat } from "./mix";
import { panggang, type Resep, SR } from "./olah";

export interface Titik { x: number; y: number; z: number }
export interface OpsiEmit {
  posisi?: Titik;
  /** Siapa yang membuat suara ini. Suara lawan yang sama tetap digabung per pelaku. */ pelaku?: string;
  /** Pengali nada. */ nada?: number;
  /** Tambahan dB. */ vol?: number;
  /** Detik dari sekarang. */ tunda?: number;
  tingkat?: Tingkat;
  /** Variasi tertentu, bukan yang diacak. Dipakai kalimat celetukan. */ variasi?: number;
}
interface Suara { nama: NamaSuara; tingkat: Tingkat; sumber: AudioBufferSourceNode; gain: GainNode; mulai: number; akhir: number }
export const NAMA_JALUR = Object.keys(JALUR) as Jalur[];

/** Gain yang turun lalu balik lagi. Nilainya dihitung sendiri, jadi permintaan yang bertumpuk tidak melompat. */
export class Selubung {
  private titik: [number, number][] = [[0, 1]];
  constructor(private p: AudioParam) {}
  nilai(t: number): number {
    const { titik } = this;
    let i = titik.length - 1;
    while (i > 0 && titik[i]![0] > t) i--;
    const [a, b] = [titik[i]!, titik[i + 1]];
    return !b || t <= a[0] ? a[1] : a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]);
  }
  turun(t: number, ke: number, tahan: number) {
    const kini = this.nilai(t);
    const dasar = this.titik.at(-2);
    // Masih tertahan lebih dalam atau lebih lama? Ambil yang paling dalam dan paling lama.
    if (dasar && this.titik.length > 2 && dasar[0] > t) { tahan = Math.max(tahan, dasar[0] - t - DUCK.turun); ke = Math.min(ke, dasar[1]); }
    const bawah = t + DUCK.turun;
    this.titik = [[t, kini], [bawah, ke], [bawah + tahan, ke], [bawah + tahan + DUCK.balik, 1]];
    this.p.cancelScheduledValues(t);
    this.p.setValueAtTime(kini, t);
    this.p.linearRampToValueAtTime(ke, bawah);
    this.p.setValueAtTime(ke, bawah + tahan);
    this.p.linearRampToValueAtTime(1, bawah + tahan + DUCK.balik);
  }
}

/** Suara yang terus berbunyi: mesin, angin, ban. Volumenya diatur dari luar tiap frame. */
export class Tetap {
  private vol = 0;
  private laju = 1;
  private pan = 0;
  readonly sumber: AudioBufferSourceNode;
  readonly gain: GainNode;
  private geser: StereoPannerNode | null = null;
  /** Loop yang sudah lama diam dilepas dari mixer supaya tidak ikut dihitung prosesor. */
  private tersambung = false;
  private diamSejak = 0;
  constructor(private s: SistemAudio, readonly nama: NamaSuara, readonly tingkat: Tingkat, buffer: AudioBuffer, private tujuan: AudioNode, berposisi: boolean) {
    const c = s.ctx!;
    this.sumber = new AudioBufferSourceNode(c, { buffer, loop: true });
    this.gain = new GainNode(c, { gain: 0 });
    if (berposisi) { this.geser = new StereoPannerNode(c); this.sumber.connect(this.geser).connect(this.gain); } else this.sumber.connect(this.gain);
    this.sumber.start(c.currentTime, Math.random() * buffer.duration);
  }
  /** `db` di bawah -50 berarti diam dan tidak dihitung. */
  atur(db: number, laju = this.laju, pan = 0, tau = 0.05) {
    const t = this.s.ctx!.currentTime;
    let v = db <= -50 || (this.s.redamSampai > t && this.tingkat >= 4) ? 0 : dariDb(db);
    // Loop yang baru mau berbunyi juga harus dapat tempat.
    if (v > 0 && this.vol === 0 && !this.s.tempat(this.tingkat, t)) v = 0;
    if (Math.abs(v - this.vol) > 0.002 || (v === 0) !== (this.vol === 0)) { const baru = this.vol === 0; this.vol = v; if (v === 0) this.diamSejak = t; if (baru) this.s.catatPuncak(); this.gain.gain.setTargetAtTime(v, t, tau); }
    if (v > 0 && !this.tersambung) { this.gain.connect(this.tujuan); this.tersambung = true; }
    if (v === 0) { if (this.tersambung && t - this.diamSejak > 0.6) { this.gain.disconnect(); this.tersambung = false; } return; }
    if (Math.abs(laju - this.laju) > 0.001) { this.laju = laju; this.sumber.playbackRate.setTargetAtTime(laju, t, Math.min(tau, 0.03)); }
    if (this.geser && Math.abs(pan - this.pan) > 0.01) { this.pan = pan; this.geser.pan.setTargetAtTime(pan, t, 0.05); }
  }
  get bunyi() { return this.vol > 0; }
  hentikan(lama = 0.06) {
    const t = this.s.ctx!.currentTime;
    // Sumber yang tidak tersambung tidak pernah selesai, jadi sambungkan dulu dalam keadaan diam.
    if (!this.tersambung) { this.gain.gain.cancelScheduledValues(t); this.gain.gain.setValueAtTime(0, t); this.gain.connect(this.tujuan); this.tersambung = true; }
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setTargetAtTime(0, t, lama / 3);
    this.sumber.stop(t + lama * 1.5);
    this.sumber.onended = () => { this.sumber.disconnect(); this.geser?.disconnect(); this.gain.disconnect(); };
  }
}

/** Satu sistem audio untuk seluruh game. Game memanggil `emit("nama.suara")`, aturannya ada di mix.ts. */
export class SistemAudio {
  ctx: BaseAudioContext | null = null;
  batas = BATAS.laptop;
  /** Loop yang kurang penting diam sampai waktu ini, karena tempatnya dipakai suara penting. */
  redamSampai = 0;
  readonly volume: Record<Jalur, number> = { musik: 1, mesin: 1, efek: 1, karakter: 1, suasana: 1, info: 1 };
  /** Dipanggil untuk tiap permintaan bunyi. Dipakai tes dan halaman tes. */
  onEmit: ((nama: NamaSuara, main: boolean, t: number) => void) | null = null;
  puncakBersamaan = 0;
  protected master: GainNode | null = null;
  protected ujung: AudioNode | null = null;
  protected offline = false;
  private jalur = new Map<Jalur, { masuk: GainNode; duck: Selubung }>();
  private bank = new Map<string, Partial<Record<NamaSuara, Resep>>>();
  private buffer = new Map<string, AudioBuffer>();
  private aktif: Suara[] = [];
  private tetap = new Set<Tetap>();
  private antre: { nama: NamaSuara; o: OpsiEmit; saat: number }[] = [];
  private terakhir = new Map<string, number>();
  private variasiLalu = new Map<NamaSuara, number>();
  private telinga: { p: Titik; kanan: Titik } | null = null;
  private lagu: { nama: NamaSuara; suara: Tetap } | null = null;

  /** Rangkai mixer. Offline dipakai untuk merender dan mengukur. */
  pasang(ctx: BaseAudioContext, offline = false, tanpaLimiter = false) {
    this.ctx = ctx;
    this.offline = offline;
    this.master = new GainNode(ctx, { gain: 1 });
    for (const n of NAMA_JALUR) {
      const masuk = new GainNode(ctx, { gain: this.gainJalur(n) });
      const duck = new GainNode(ctx, { gain: 1 });
      masuk.connect(duck).connect(this.master);
      this.jalur.set(n, { masuk, duck: new Selubung(duck.gain) });
    }
    if (tanpaLimiter) { this.master.connect(ctx.destination); return; }
    const L = LIMITER;
    const limiter = new DynamicsCompressorNode(ctx, { threshold: L.ambang, ratio: L.rasio, knee: L.lutut, attack: L.serang, release: L.lepas });
    // Pagar terakhir: lurus sampai 0,8, lalu melengkung halus. Hasilnya tidak pernah melewati 0,97.
    const n = 2049;
    const kurva = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; const a = Math.abs(x); kurva[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.17 * Math.tanh((a - 0.8) / 0.17)); }
    const keluar = new GainNode(ctx, { gain: dariDb(L.keluar) });
    this.ujung = new WaveShaperNode(ctx, { curve: kurva });
    this.master.connect(limiter).connect(keluar).connect(this.ujung).connect(ctx.destination);
  }
  private gainJalur(n: Jalur) { const v = this.volume[n]; return v <= 0 ? 0 : dariDb(JALUR[n]) * v * v; }
  /** Volume dari slider, 0 sampai 1. */
  aturVolume(n: Jalur, v: number) {
    this.volume[n] = v;
    const j = this.jalur.get(n);
    if (j) j.masuk.gain.setTargetAtTime(this.gainJalur(n), this.ctx!.currentTime, 0.03);
  }
  tujuan(n: Jalur): AudioNode { return this.jalur.get(n)!.masuk; }

  // ---- Bahan suara ----
  daftarkan(nama: string, resep: Partial<Record<NamaSuara, Resep>>) { this.bank.set(nama, resep); }
  /** Berapa gelombang dari bank ini yang masih di memori. */
  sisaBank(nama: string) { const b = this.bank.get(nama) ?? {}; return [...this.buffer.keys()].filter((k) => k.slice(0, k.indexOf("#")) in b).length; }
  /** Buang suara satu bank dari memori. Resepnya tetap ada. */
  lepasBank(nama: string) { const b = this.bank.get(nama) ?? {}; for (const k of [...this.buffer.keys()]) if (k.slice(0, k.indexOf("#")) in b) this.buffer.delete(k); }
  simpan(nama: NamaSuara, v: number, d: Float32Array) {
    const b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR });
    b.copyToChannel(d as Float32Array<ArrayBuffer>, 0);
    this.buffer.set(`${nama}#${v}`, b);
    return b;
  }
  /** Sedang disiapkan di belakang layar. Suara yang tidak wajib lebih baik dilewati daripada membuat gambar tersendat. */
  protected menunggu = new Set<string>();
  siap(...nama: NamaSuara[]) { return nama.every((n) => this.buffer.has(`${n}#0`)); }
  private ambil(nama: NamaSuara, v: number, wajib: boolean): AudioBuffer | null {
    const ada = this.buffer.get(`${nama}#${v}`);
    if (ada) return ada;
    if (!wajib && this.menunggu.has(nama)) return this.buffer.get(`${nama}#0`) ?? null;
    for (const b of this.bank.values()) { const r = b[nama]; if (r) return this.simpan(nama, v, panggang(nama, r, v, aturanSuara(nama).loop === true)); }
    return null;
  }

  // ---- Hitungan ----
  private rapikan(t: number) { this.aktif = this.aktif.filter((s) => s.akhir > t); }
  hitung() {
    if (this.ctx) this.rapikan(this.ctx.currentTime);
    let loop = 0;
    for (const s of this.tetap) if (s.bunyi) loop++;
    return { sekali: this.aktif.length, loop, total: this.aktif.length + loop, tetap: this.tetap.size, buffer: this.buffer.size };
  }
  catatPuncak() { this.puncakBersamaan = Math.max(this.puncakBersamaan, this.hitung().total); }
  protected bisaBunyi(): boolean { return this.ctx !== null; }

  /** Posisi kamera dan arah kanannya. */
  dengarDari(p: Titik | null, kanan?: Titik) { this.telinga = p && kanan ? { p: { ...p }, kanan: { ...kanan } } : null; }
  /** Volume dan geser kiri kanan untuk satu titik di arena. */
  ruang(p: Titik, jauh = JARAK.jauh): { db: number; pan: number; jarak: number } {
    if (!this.telinga) return { db: 0, pan: 0, jarak: 0 };
    const { p: q, kanan } = this.telinga;
    const [x, y, z] = [p.x - q.x, p.y - q.y, p.z - q.z];
    const r = Math.hypot(x, y, z);
    if (r > jauh) return { db: -99, pan: 0, jarak: r };
    const tepi = Math.min(1, (jauh - r) / (jauh * 0.25));
    return { db: 20 * Math.log10((JARAK.dekat / Math.max(JARAK.dekat, r)) * tepi + 1e-5), pan: ((x * kanan.x + y * kanan.y + z * kanan.z) / Math.max(4, r)) * JARAK.geser, jarak: r };
  }

  emit(nama: NamaSuara, o: OpsiEmit = {}): boolean {
    if (!this.bisaBunyi()) return false;
    const main = this.bunyikan(nama, o, true);
    this.onEmit?.(nama, main, this.ctx!.currentTime);
    return main;
  }
  private bunyikan(nama: NamaSuara, o: OpsiEmit, bolehTunda: boolean): boolean {
    const c = this.ctx!;
    const t = c.currentTime;
    const a: Aturan = aturanSuara(nama);
    const tingkat = o.tingkat ?? a.tingkat;
    let db = a.vol + (o.vol ?? 0);
    let pan = 0;
    if (o.posisi) { const r = this.ruang(o.posisi); if (r.db < -40) return false; db += r.db; pan = r.pan; }
    const kunci = `${nama}|${o.pelaku ?? ""}`;
    const mulai = t + (o.tunda ?? 0);
    if (Math.abs(mulai - (this.terakhir.get(kunci) ?? -9)) < ATURAN.gabung) return false;
    this.rapikan(t);
    if (tingkat >= 3) {
      const menonjol = this.aktif.filter((s) => s.tingkat <= 3 && s.mulai <= t && s.akhir - t > 0.05).length;
      if (menonjol >= ATURAN.menonjol) {
        if (tingkat === 5) return false;
        if (tingkat === 4) return bolehTunda && this.nantikan(nama, o, t);
        db += ATURAN.mengalah;
      }
    }
    if (a.tunggal) for (const s of this.aktif) if (s.nama === nama) this.potong(s, t);
    if (!this.tempat(tingkat, t)) return tingkat === 4 && bolehTunda && this.nantikan(nama, o, t);
    const n = a.variasi ?? 1;
    let v = o.variasi ?? Math.floor(Math.random() * n);
    if (o.variasi === undefined && n > 1 && v === this.variasiLalu.get(nama)) v = (v + 1) % n;
    const buffer = this.ambil(nama, v, tingkat <= 2);
    if (!buffer) return false;
    this.variasiLalu.set(nama, v);
    this.terakhir.set(kunci, mulai);
    const laju = (o.nada ?? 1) * (1 + (Math.random() * 2 - 1) * (a.acak ?? ATURAN.acak));
    const sumber = new AudioBufferSourceNode(c, { buffer, playbackRate: laju });
    const gain = new GainNode(c, { gain: dariDb(db) });
    if (o.posisi) { const g = new StereoPannerNode(c, { pan }); sumber.connect(g).connect(gain); } else sumber.connect(gain);
    gain.connect(this.tujuan(a.jalur));
    sumber.start(mulai);
    const s: Suara = { nama, tingkat, sumber, gain, mulai, akhir: mulai + buffer.duration / laju };
    sumber.onended = () => gain.disconnect();
    this.aktif.push(s);
    const duck = a.duck ?? (tingkat <= 2 ? "penting" : undefined);
    if (duck) this.kecilkan(duck, mulai, Math.min(DUCK.tahanMaks, buffer.duration * 0.6));
    this.catatPuncak();
    return true;
  }
  private kecilkan(jenis: NonNullable<Aturan["duck"]>, t: number, tahan: number) {
    for (const [n, db] of Object.entries(DUCK[jenis]) as [Jalur, number][]) this.jalur.get(n)!.duck.turun(t, dariDb(db), tahan);
  }
  private potong(s: Suara, t: number) {
    s.akhir = 0;
    s.gain.gain.cancelScheduledValues(t);
    s.gain.gain.setTargetAtTime(0, t, ATURAN.potong / 3);
    s.sumber.stop(t + ATURAN.potong * 1.5);
  }
  /** Cari tempat. Suara tingkat 1 sampai 3 boleh memotong yang kurang penting, dan tingkat 1 dan 2 selalu dapat tempat. */
  tempat(tingkat: Tingkat, t: number): boolean {
    this.rapikan(t);
    if (this.hitung().total < this.batas) return true;
    if (tingkat > 3) return false;
    const urut = [...this.aktif].sort((a, b) => b.tingkat - a.tingkat || a.mulai - b.mulai);
    const korban = urut[0];
    if (korban && (korban.tingkat > Math.max(3, tingkat) || (tingkat <= 2 && korban.tingkat >= tingkat))) { this.potong(korban, t); this.rapikan(t); return true; }
    // Tidak ada yang bisa dipotong? Mesin lawan diam sebentar.
    const loop = [...this.tetap].filter((s) => s.tingkat >= 4 && s.bunyi);
    if (loop.length && tingkat <= 3) { this.redamSampai = t + 0.6; for (const s of loop) s.atur(-99, undefined, 0, 0.01); return true; }
    if (tingkat <= 2 && korban) { this.potong(korban, t); this.rapikan(t); return true; }
    return tingkat <= 2;
  }
  private nantikan(nama: NamaSuara, o: OpsiEmit, t: number): false {
    this.antre.push({ nama, o, saat: t + ATURAN.tunda });
    if (!this.offline) setTimeout(() => this.tik(), ATURAN.tunda * 1000 + 20);
    return false;
  }
  /** Coba lagi suara yang tadi ditunda. Sekali saja, sesudah itu batal. */
  tik() {
    const t = this.ctx?.currentTime ?? 0;
    const siap = this.antre.filter((a) => a.saat <= t);
    if (!siap.length) return;
    this.antre = this.antre.filter((a) => a.saat > t);
    for (const a of siap) if (this.bisaBunyi()) { const main = this.bunyikan(a.nama, a.o, false); this.onEmit?.(a.nama, main, t); }
  }

  // ---- Loop dan musik ----
  /** Mulai loop dalam keadaan diam. null kalau audionya belum hidup. */
  loop(nama: NamaSuara, o: { posisi?: boolean; ke?: AudioNode; tingkat?: Tingkat } = {}): Tetap | null {
    if (!this.ctx) return null;
    const b = this.ambil(nama, 0, true);
    if (!b) return null;
    const a: Aturan = aturanSuara(nama);
    const s = new Tetap(this, nama, o.tingkat ?? a.tingkat, b, o.ke ?? this.tujuan(a.jalur), o.posisi === true);
    this.tetap.add(s);
    return s;
  }
  matikan(s: Tetap | null | undefined, lama?: number) { if (s && this.tetap.delete(s)) s.hentikan(lama); }
  /** Satu musik saja dalam satu waktu. */
  mainkanMusik(nama: NamaSuara | null, lenyap = 0.4) {
    if (this.lagu?.nama === nama) return;
    if (this.lagu) { this.matikan(this.lagu.suara, lenyap); this.lagu = null; }
    if (!nama) return;
    const s = this.loop(nama, { tingkat: 1 });
    if (!s) return;
    s.atur(aturanSuara(nama).vol, 1, 0, lenyap / 2);
    this.lagu = { nama, suara: s };
  }
  get musikKini() { return this.lagu?.nama ?? null; }
  /** Hentikan semua suara, misalnya saat keluar dari balapan. */
  hentikanSemua() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const s of this.aktif) this.potong(s, t);
    this.aktif = [];
    this.antre = [];
    this.lagu = null;
    for (const s of [...this.tetap]) this.matikan(s);
    this.dengarDari(null);
  }
  /** Alat ukur untuk halaman tes. */
  meter(): AnalyserNode | null { if (!this.ctx || !this.ujung) return null; const m = new AnalyserNode(this.ctx, { fftSize: 2048 }); this.ujung.connect(m); return m; }
}
