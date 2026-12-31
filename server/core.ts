import { type AlasanTolak, AMBANG_LAMPU, type ClientMsg, type Gandengan, JARAK_GANDENG, JEDA_MULAI, MAKS_BINER, MAX_PESAN, type PemainPublik, type Pid, type Posisi, PROTOCOL_VERSION, SEMUA_PID, type ServerMsg, type Sesi, type Skor, type SlotId, TUNGGU_SIAP, TUTUP } from "../shared/protocol";
import { ambil, barangKosong, basi, batalkan, JARAK_KASIH, kasih, type KeadaanBarang, lepas, simpan, terima } from "../shared/barang";
import { ROOM_MAX } from "../shared/config";
import type { Profile } from "../shared/look";
import { MESIN } from "../shared/mesin";
import type { JawabanKode } from "../shared/room";
import { MUNCUL } from "../shared/world";
import { GAME } from "./games/daftar";
import type { GameServer } from "./games/kontrak";
import { skemaClient } from "./skema";

/** Koneksi, tanpa bergantung ke Cloudflare supaya gampang dites. */
export interface Conn { send(data: string | ArrayBuffer | ArrayBufferView): void; close(kode: number, alasan: string): void }

interface Slot { id: string; profile: Profile; pos: Posisi; conn: Conn | null; hilangSejak: number; kursi: SlotId | null; mesin: string | null; solo: boolean; hp: boolean; /** Kabar barang terakhir yang dikirim ke dia. */ kabarBarang: string; /** Posisi di ruangan yang punya lantai sendiri. */ posDalam: Posisi | null }
interface Berjalan { sesi: Sesi; game: GameServer<number> | null; /** Game yang baru selesai, selama layar hasilnya masih terbuka. */ tamat: GameServer<number> | null; /** Paling lama menunggu yang masih memuat. */ batasMuat: number }
interface Info { slot: Pid | null; terakhir: number; token: number; diisi: number; pelanggaran: number }

export const BATAS = {
  /** Belum memperkenalkan diri. */ kenalan: 5_000,
  /** Tidak ada pesan sama sekali, anggap putus. */ basi: 15_000,
  /** Setelah ini tempatnya dikosongkan. */ kosongkan: 120_000,
  /** Ajakan gandeng yang tidak dijawab. */ ajakan: 12_000,
  /** Start diundur paling lama segini untuk HP yang masih memuat. */ muat: 20_000,
  /** Tiket file pribadi yang belum ditukar. */ tiket: 60_000,
  /** Tanda masuk file pribadi. */ tanda: 12 * 3_600_000,
  /** Pertanyaan "room ini ada?" per menit, dari semua orang. */ tanyaPerMenit: 20,
  pesanPerDetik: 40, tumpukan: 80, pelanggaran: 60,
};

const perOrang = <T>(v: T) => SEMUA_PID.map(() => v);
const kursiDi = (id: string) => MESIN[id]?.kapasitas ?? GAME[id]?.kapasitas ?? ROOM_MAX;

/** Yang terjadi di ruangan ini tidak pernah dikabarkan ke luar. */
const RAHASIA = "kubah";
const acak32 = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Aturan satu room. Semua state di memori, dan memang hilang saat room kosong. */
export class RoomCore {
  private slots: (Slot | null)[] = perOrang<Slot | null>(null);
  private conns = new Map<Conn, Info>();
  private rekor: Pick<Skor, "main" | "lapCepat"> = { main: 0, lapCepat: null };
  /** Poin dicatat per ID rahasia, jadi yang keluar lalu balik tetap punya poinnya, dan orang baru mulai dari nol. */
  private menang = new Map<string, number>();
  /** Paling banyak satu sesi per mesin. */
  private sesi = new Map<string, Berjalan>();
  private gandengan: (Gandengan & { sejak: number })[] = [];
  private barang = barangKosong();
  private ingatan = new Map<string, Record<string, unknown>>();
  /** Tiket sekali pakai, ditukar dengan tanda masuk untuk file pribadi. Keduanya hanya ada di memori room ini. */
  private tiket = new Map<string, number>();
  private tanda = new Map<string, number>();

  /** `tulis` menyimpan ingatan satu mesin ke penyimpanan room. Hanya puzzle yang memakainya. */
  constructor(private now: () => number = Date.now, private tulis: (mesin: string, isi: unknown) => void = () => {}) {}
  /** Ingatan yang tersimpan, dimuat sebelum ada yang masuk. */
  pulihkan(mesin: string, isi: Record<string, unknown>) { this.ingatan.set(mesin, isi); }
  get kosong() { return this.slots.every((s) => s === null); }

  buka(conn: Conn) {
    const now = this.now();
    this.conns.set(conn, { slot: null, terakhir: now, token: BATAS.tumpukan, diisi: now, pelanggaran: 0 });
  }

  pesan(conn: Conn, data: unknown) {
    const info = this.conns.get(conn);
    if (!info) return;
    if (data instanceof ArrayBuffer) return this.biner(conn, info, data);
    if (typeof data !== "string" || data.length > MAX_PESAN) return this.putuskan(conn, TUTUP.terlaluBesar, "pesan terlalu besar");
    const now = this.now();
    info.token = Math.min(BATAS.tumpukan, info.token + ((now - info.diisi) / 1000) * BATAS.pesanPerDetik);
    info.diisi = now;
    if (info.token < 1) return this.tegur(conn, info, "terlalu-cepat");
    info.token -= 1;
    info.terakhir = now;

    let isi: unknown;
    try { isi = JSON.parse(data); } catch { return this.tegur(conn, info, "pesan-tidak-sah"); }
    const hasil = skemaClient.safeParse(isi);
    if (!hasil.success) return this.tegur(conn, info, "pesan-tidak-sah");
    const msg = hasil.data;

    if (info.slot === null) {
      if (msg.t === "hello") this.masuk(conn, info, msg);
      else this.tegur(conn, info, "pesan-tidak-sah");
      return;
    }
    this.dariPemain(conn, info.slot, msg);
  }

  /** Gambar dan potongan puzzle. Hanya diteruskan, tidak dibuka dan tidak disimpan. */
  private biner(conn: Conn, info: Info, data: ArrayBuffer) {
    const slot = info.slot === null ? null : this.slots[info.slot];
    const b = this.sesi.get(slot?.mesin ?? "");
    const kursi = info.slot === null ? -1 : (b?.sesi.pemain.indexOf(info.slot) ?? -1);
    if (data.byteLength > MAKS_BINER) return this.putuskan(conn, TUTUP.terlaluBesar, "pesan terlalu besar");
    if (!b?.game?.biner || kursi < 0 || data.byteLength < 9) return this.tegur(conn, info, "pesan-tidak-sah");
    info.terakhir = this.now();
    b.game.biner(kursi, new Uint8Array(data));
  }

  tutup(conn: Conn) {
    const info = this.conns.get(conn);
    this.conns.delete(conn);
    if (!info || info.slot === null) return;
    const slot = this.slots[info.slot];
    if (!slot || slot.conn !== conn) return;
    slot.conn = null;
    slot.hilangSejak = this.now();
    slot.kursi = null;
    this.lepasGandengan(info.slot);
    this.aturBarang(batalkan(this.barang, (t) => t.dari === info.slot || t.ke === info.slot));
    // Terputus saat menunggu atau hitung mundur: koinnya keluar lagi. Kalau sudah main, sesi tetap jalan.
    const b = this.sesi.get(slot.mesin ?? "");
    if (b && b.sesi.status !== "playing") this.tinggalkanMesin(info.slot, slot); else if (b) { const k = b.sesi.pemain.indexOf(info.slot); if (k >= 0) b.game?.putus?.(k); }
    this.kabari(info.slot);
  }

  /** Jalankan semua batas waktu yang sudah lewat. */
  detak() {
    const now = this.now();
    for (const [conn, info] of [...this.conns]) {
      if (now - info.terakhir >= (info.slot === null ? BATAS.kenalan : BATAS.basi)) this.putuskan(conn, TUTUP.basi, "tidak ada kabar");
    }
    this.detakSesi(now);
    this.aturGandengan(this.gandengan.filter((g) => g.jadi || now - g.sejak < BATAS.ajakan));
    this.aturBarang(basi(this.barang, now));
    for (const s of SEMUA_PID) {
      const slot = this.slots[s];
      if (slot && !slot.conn && now - slot.hilangSejak >= BATAS.kosongkan) this.kosongkan(s);
    }
  }

  // ---- Mesin ----

  private kirimSesi(b: Berjalan) { this.keSemua({ t: "sesi", sesi: b.sesi }); }
  private namaDi(p: Pid | null | undefined) { return (p !== null && p !== undefined && this.slots[p]?.profile.name) || ""; }
  /** Orang yang benar-benar ada di mesin ini sekarang. Kursi yang ditinggal sebentar tidak ikut dihitung. */
  private diMesin(b: Berjalan) { return b.sesi.pemain.filter((p): p is Pid => p !== null && this.slots[p]?.mesin === b.sesi.mesin); }
  /** Kursi yang ditahan untuk orangnya: gamenya yang tahu, atau siapa pun yang ikut di permainan berkoin. */
  private ditahan(b: Berjalan, k: number) { return b.sesi.status === "playing" && (b.game?.simpanKursi ? b.game.simpanKursi(k) : b.game?.terkunci ? b.game.terkunci() : !GAME[b.sesi.mesin]!.langsung && b.sesi.ikut[k] === true); }
  /** Kosongkan kursi yang orangnya sudah tidak di sini. */
  private rapikanKursi(b: Berjalan) { const ada = this.diMesin(b); b.sesi.pemain = b.sesi.pemain.map((p, k) => (p !== null && (ada.includes(p) || this.ditahan(b, k)) ? p : null)); }
  /** Yang tadi ditolak karena penuh, dikabari begitu ada kursi. */
  private antre = new Map<string, Pid[]>();
  private panggilAntre(b: Berjalan) {
    const { mesin } = b.sesi;
    if (b.sesi.pemain.every((p) => p !== null)) return;
    const daftar = (this.antre.get(mesin) ?? []).filter((p) => this.slots[p]?.conn && this.slots[p]!.mesin === null);
    const p = daftar.shift();
    this.antre.set(mesin, daftar);
    if (p !== undefined) this.kirim(this.slots[p]!.conn!, { t: "giliran", id: mesin });
  }
  /** Kursi untuk orang ini, atau -1 kalau penuh. Kursi yang nomornya sama dengan nomor pemain didahulukan. */
  private cariKursi(b: Berjalan, s: Pid): number {
    const { pemain, ikut } = b.sesi;
    const lama = pemain.indexOf(s);
    if (lama >= 0) return lama;
    // Kursi yang ikut bermain tetap milik permainannya, walau orangnya sudah pergi dari room.
    const bebas = (k: number) => pemain[k] === null && !this.ditahan(b, k) && !(ikut[k] && b.sesi.status === "countdown");
    return s < pemain.length && bebas(s) ? s : pemain.findIndex((_, k) => bebas(k));
  }
  private bukaMesin(conn: Conn, s: Pid, slot: Slot, id: string | null) {
    const bikin = id === null ? null : GAME[id];
    if (id !== null && !bikin) return;
    if (slot.mesin === id) return;
    let b = id === null ? undefined : this.sesi.get(id);
    if (b && this.cariKursi(b, s) < 0) { const l = this.antre.get(id!) ?? []; if (!l.includes(s)) this.antre.set(id!, [...l, s]); return this.kirim(conn, { t: "mesinPenuh", id: id!, nama: b.sesi.pemain.filter((p) => p !== null).sort((x, y) => x - y).map((p) => this.namaDi(p)) }); }
    this.tinggalkanMesin(s, slot);
    if (id === null || !bikin) return;
    slot.mesin = id;
    slot.kursi = null;
    this.lepasGandengan(s);
    this.aturBarang(batalkan(this.barang, (t) => t.dari === s || t.ke === s));
    const baru = !b;
    if (!b) {
      const isi = <T>(v: T) => Array.from({ length: kursiDi(id) }, () => v);
      b = { sesi: { mesin: id, pemain: isi(null), status: "waiting", hadir: isi(false), siap: isi(false), opsi: 2, bawaan: isi(0), ikut: isi(false), pemilik: -1, usul: isi(null), tenggat: null, mulaiAt: 0, seed: 0, hasil: null }, game: null, tamat: null, batasMuat: 0 };
      this.sesi.set(id, b);
    }
    const k = this.cariKursi(b, s);
    b.sesi.pemain[k] = s;
    if (b.sesi.pemilik < 0) b.sesi.pemilik = k;
    // Mesin yang tidak butuh koin langsung hidup.
    if (baru && bikin.langsung) { b.sesi.status = "playing"; b.game = this.bikinGame(b); }
    b.sesi.hadir[k] = true;
    this.keSemua({ t: "mesin", slot: s, id, solo: false });
    this.aturBarang(this.barang);
    if (id === RAHASIA) this.lihatSekitar(s);
    // Nomor kursinya harus sampai lebih dulu daripada pesan pertama gamenya.
    this.kirimSesi(b);
    b.game?.masuk(k);
  }
  private tinggalkanMesin(s: Pid, slot: Slot) {
    if (slot.mesin === null) return;
    const b = this.sesi.get(slot.mesin);
    const k = b?.sesi.pemain.indexOf(s) ?? -1;
    slot.mesin = null;
    slot.solo = false;
    const dariDalam = b?.sesi.mesin === RAHASIA;
    if (dariDalam) { slot.posDalam = null; this.lepasGandengan(s); }
    this.keSemua({ t: "mesin", slot: s, id: null, solo: false });
    this.aturBarang(this.barang);
    if (dariDalam) this.lihatSekitar(s);
    if (!b || k < 0) return;
    b.sesi.hadir[k] = false;
    b.sesi.siap[k] = false;
    b.sesi.usul[k] = null;
    b.game?.pergi(k);
    // Hitung mundurnya batal hanya kalau yang tersisa kurang dari dua. Selebihnya, kursinya diisi bot.
    if (b.sesi.status === "countdown" && b.sesi.ikut[k]) { b.sesi.ikut[k] = false; if (b.sesi.ikut.filter(Boolean).length < 2) this.kembaliMenunggu(b); else this.bikinUlang(b); }
    this.rapikanKursi(b);
    this.panggilAntre(b);
    if (b.sesi.pemilik === k) b.sesi.pemilik = b.sesi.hadir.indexOf(true);
    if (b.sesi.status === "waiting") this.cekSiap(b);
    if (!this.diMesin(b).length) { this.sesi.delete(b.sesi.mesin); b.sesi.pemain = b.sesi.pemain.map(() => null); }
    this.kirimSesi(b);
  }
  private kembaliMenunggu(b: Berjalan) {
    b.game = b.tamat = null;
    const { pemain } = b.sesi;
    Object.assign(b.sesi, { status: "waiting", siap: pemain.map(() => false), ikut: pemain.map(() => false), tenggat: null, mulaiAt: 0, hasil: null });
    this.rapikanKursi(b);
  }
  /** Yang sedang menunggu bareng di mesin ini: ada, tersambung, dan tidak sedang main sendiri. */
  private menunggu(b: Berjalan) { return b.sesi.pemain.flatMap((p, k) => { const s = p === null ? null : this.slots[p]; return s?.conn && s.mesin === b.sesi.mesin && !s.solo ? [k] : []; }); }
  /** Semua siap: langsung mulai. Dua orang siap tapi masih ada yang belum: beri waktu, lalu mulai tanpa dia. */
  private cekSiap(b: Berjalan) {
    if (b.sesi.status !== "waiting") return;
    const orang = this.menunggu(b);
    const siap = orang.filter((k) => b.sesi.siap[k]);
    if (siap.length < 2) { b.sesi.tenggat = null; return; }
    if (siap.length === orang.length || (b.sesi.tenggat !== null && this.now() >= b.sesi.tenggat)) return this.mulaikan(b, siap);
    b.sesi.tenggat ??= this.now() + TUNGGU_SIAP;
  }
  private mulaikan(b: Berjalan, ikut: readonly number[]) {
    const mulaiAt = this.now() + JEDA_MULAI;
    b.batasMuat = mulaiAt + BATAS.muat;
    b.sesi.opsi = GAME[b.sesi.mesin]!.rapikanOpsi?.(b.sesi.opsi, this.menunggu(b).length) ?? b.sesi.opsi;
    Object.assign(b.sesi, { status: "countdown", mulaiAt, tenggat: null, ikut: b.sesi.pemain.map((_, k) => ikut.includes(k)), seed: Math.floor(Math.random() * 2 ** 31) });
    b.game = this.bikinGame(b);
  }
  /** Ada yang mundur saat hitung mundur: pesertanya berubah, jadi semua laptop memuat ulang. */
  private bikinUlang(b: Berjalan) { this.mulaikan(b, b.sesi.ikut.flatMap((v, k) => (v ? [k] : []))); }
  private siap(s: Pid, slot: Slot, v: boolean, bawaan: number) {
    const b = this.sesi.get(slot.mesin ?? "");
    const k = b?.sesi.pemain.indexOf(s) ?? -1;
    if (!b || slot.solo || k < 0 || (b.sesi.status !== "waiting" && b.sesi.ikut[k] !== false)) return;
    // Yang menunggu selagi balapan berjalan boleh memilih kart, tapi belum bisa siap.
    b.sesi.siap[k] = v && b.sesi.status === "waiting";
    b.sesi.bawaan[k] = bawaan;
    this.cekSiap(b);
    this.kirimSesi(b);
  }
  private bikinGame(b: Berjalan): GameServer<number> {
    const { mesin } = b.sesi;
    const di = (k: number) => b.sesi.pemain[k] ?? null;
    return GAME[mesin]!({
      now: this.now, mulaiAt: () => b.sesi.mulaiAt, seed: b.sesi.seed, opsi: b.sesi.opsi, bawaan: [...b.sesi.bawaan], ikut: [...b.sesi.ikut],
      nama: (k) => this.namaDi(di(k)),
      // Yang sedang di tempat lain tidak menerima apa pun dari mesin ini.
      kirim: (ke, tipe, isi, dari) => { const p = di(ke); const slot = p === null ? null : this.slots[p]; if (slot?.conn && slot.mesin === mesin) this.kirim(slot.conn, { t: "game", dari, tipe, isi }); },
      lap: (k, ms) => { if (!this.rekor.lapCepat || ms < this.rekor.lapCepat.ms) this.rekor.lapCepat = { nama: this.namaDi(di(k)), ms }; },
      simpanIngatan: () => this.tulis(mesin, this.ingatan.get(mesin)),
      kirimBiner: (ke, d) => { const p = di(ke); const slot = p === null ? null : this.slots[p]; if (slot?.conn && slot.mesin === mesin) try { slot.conn.send(d); } catch { /* sudah putus */ } },
      ingat: this.ingatan.get(mesin) ?? this.ingatan.set(mesin, {}).get(mesin)!,
      lihatBarang: (k) => { const p = di(k); return p === null ? null : (this.barang.pegang[p] ?? null); },
      habiskanBarang: (k) => { const p = di(k); if (p !== null) this.aturBarang(simpan(this.barang, p)); },
      buatTiket: () => { const t = acak32(); this.tiket.set(t, this.now() + BATAS.tiket); return t; },
      usir: (k) => { const p = di(k); const slot = p === null ? null : this.slots[p]; if (p !== null && slot?.mesin === mesin) this.tinggalkanMesin(p, slot); },
      lepasKursi: (k) => { const p = di(k); const slot = p === null ? null : this.slots[p]; if (p === null || slot?.mesin !== mesin) return; this.tinggalkanMesin(p, slot); if (b.sesi.pemain[k] === p) { b.sesi.pemain = b.sesi.pemain.map((x, n) => (n === k ? null : x)); this.panggilAntre(b); this.kirimSesi(b); } },
      selesai: (hasil, pemenang) => {
        const juara = pemenang === null ? null : di(pemenang);
        b.tamat = b.game;
        b.game = null;
        b.sesi.status = "result";
        b.sesi.siap = b.sesi.pemain.map(() => false);
        b.sesi.hasil = hasil;
        this.rapikanKursi(b);
        this.rekor.main++;
        const id = juara === null ? null : this.slots[juara]?.id;
        if (id) this.menang.set(id, (this.menang.get(id) ?? 0) + 1);
        this.keSemua({ t: "skor", skor: this.skor() });
        this.kirimSesi(b);
      },
    });
  }
  private skor(): Skor { return { menang: this.slots.map((s) => (s && this.menang.get(s.id)) || 0), ...this.rekor }; }
  /** Tukar tiket dengan tanda masuk. Tiket yang sama tidak bisa dipakai dua kali. */
  tukarTiket(t: string): string | null {
    const sampai = this.tiket.get(t);
    this.tiket.delete(t);
    if (sampai === undefined || sampai <= this.now()) return null;
    for (const [x, s] of this.tiket) if (s <= this.now()) this.tiket.delete(x);
    const tanda = acak32();
    this.tanda.set(tanda, this.now() + BATAS.tanda);
    return tanda;
  }
  tandaSah(t: string): boolean { const s = this.tanda.get(t); if (s === undefined) return false; if (s > this.now()) return true; this.tanda.delete(t); return false; }
  /** ID rahasia ini memang milik salah satu pemain di room. */
  kenal(id: string) { return this.slots.some((s) => s?.id === id && s.conn !== null); }
  private ditanya: number[] = [];
  /** Untuk mengecek kode sebelum masuk. `penuh` dihitung dari sudut pandang pemilik ID ini. */
  cek(id: string): JawabanKode {
    const now = this.now();
    this.ditanya = this.ditanya.filter((t) => now - t < 60_000);
    if (this.ditanya.length >= BATAS.tanyaPerMenit) return "sering";
    this.ditanya.push(now);
    const n = this.slots.filter(Boolean).length;
    return n === 0 ? "tidak ada" : n === ROOM_MAX && !this.slots.some((s) => s?.id === id) ? "penuh" : "ada";
  }
  private detakSesi(now: number) {
    for (const b of [...this.sesi.values()]) {
      // Lampu start baru menyala kalau dua-duanya sudah selesai memuat.
      if (b.sesi.status === "countdown" && now >= b.sesi.mulaiAt - AMBANG_LAMPU && now < b.sesi.mulaiAt && !b.game?.siap() && now < b.batasMuat) {
        b.sesi.mulaiAt = now + AMBANG_LAMPU + 1000;
        this.kirimSesi(b);
      }
      if (b.sesi.tenggat !== null && now >= b.sesi.tenggat) { this.cekSiap(b); this.kirimSesi(b); }
      if (b.sesi.status === "countdown" && now >= b.sesi.mulaiAt) { b.sesi.status = "playing"; this.kirimSesi(b); }
      b.game?.detak();
    }
  }

  /** Berangkatkan paket posisi yang sudah waktunya. */
  siram() { const now = this.now(); for (const { game } of this.sesi.values()) { const t = game?.paket?.jatuh() ?? null; if (t !== null && now >= t) game!.paket!.siram(); } }
  /** Kapan paket posisi berikutnya harus berangkat. */
  siramLagi(): number | null { let t = Infinity; for (const { game } of this.sesi.values()) t = Math.min(t, game?.paket?.jatuh() ?? Infinity); return t === Infinity ? null : t; }

  private daftarGandengan(untuk: Pid): Gandengan[] { return this.gandengan.filter((g) => this.seruang(untuk, g.dari) && this.seruang(untuk, g.ke)).map(({ dari, ke, jadi }) => ({ dari, ke, jadi })); }
  private aturGandengan(baru: RoomCore["gandengan"]) {
    if (baru.length === this.gandengan.length && baru.every((g, i) => g === this.gandengan[i])) return;
    const berubah = [...baru.filter((g) => !this.gandengan.includes(g)), ...this.gandengan.filter((g) => !baru.includes(g))];
    this.gandengan = baru;
    for (const p of SEMUA_PID) { const c = this.slots[p]?.conn; if (c && berubah.some((g) => this.seruang(p, g.dari) || this.seruang(p, g.ke))) this.kirim(c, { t: "gandengan", daftar: this.daftarGandengan(p) }); }
  }
  private lepasGandengan(s: Pid) { this.aturGandengan(this.gandengan.filter((g) => g.dari !== s && g.ke !== s)); }

  /** Kapan detak() perlu dipanggil lagi. null berarti room benar-benar sepi. */
  berikutnya(): number | null {
    let t = Infinity;
    for (const info of this.conns.values()) t = Math.min(t, info.terakhir + (info.slot === null ? BATAS.kenalan : BATAS.basi));
    for (const slot of this.slots) if (slot && !slot.conn) t = Math.min(t, slot.hilangSejak + BATAS.kosongkan);
    for (const { sesi, game } of this.sesi.values()) {
      if (sesi.tenggat !== null) t = Math.min(t, sesi.tenggat);
      if (sesi.status === "countdown") { const lampu = sesi.mulaiAt - AMBANG_LAMPU; t = Math.min(t, lampu > this.now() ? lampu : sesi.mulaiAt); }
      t = Math.min(t, game?.berikutnya() ?? Infinity);
    }
    for (const x of this.barang.tawaran) t = Math.min(t, x.sampai);
    for (const g of this.gandengan) if (!g.jadi) t = Math.min(t, g.sejak + BATAS.ajakan);
    return t === Infinity ? null : t;
  }

  private masuk(conn: Conn, info: Info, msg: Extract<ClientMsg, { t: "hello" }>) {
    if (msg.v !== PROTOCOL_VERSION) return this.tolak(conn, "versi", TUTUP.versi);
    this.detak();
    let s = SEMUA_PID.find((i) => this.slots[i]?.id === msg.id);
    if (s !== undefined) {
      const slot = this.slots[s]!;
      const lama = slot.conn;
      slot.conn = conn;
      slot.profile = msg.profile;
      slot.hp = msg.hp === true;
      if (lama) this.tolak(lama, "tab-lain", TUTUP.tabLain);
    } else {
      s = SEMUA_PID.find((i) => this.slots[i] === null);
      if (s === undefined) return this.tolak(conn, "penuh", TUTUP.penuh);
      this.slots[s] = { id: msg.id, profile: msg.profile, pos: { ...MUNCUL[s], arah: "bawah" }, conn, hilangSejak: 0, kursi: null, mesin: null, solo: false, hp: msg.hp === true, kabarBarang: "", posDalam: null };
    }
    info.slot = s;
    this.slots[s]!.kabarBarang = JSON.stringify(this.barangUntuk(s));
    this.kirim(conn, { t: "halo", v: PROTOCOL_VERSION, kamu: s, now: this.now(), pemain: SEMUA_PID.map((i) => this.publik(i)), skor: this.skor(), gandengan: this.daftarGandengan(s), barang: this.barangUntuk(s), sesi: [...this.sesi.values()].map((b) => b.sesi) });
    this.kabari(s);
    const g = this.sesi.get(this.slots[s]!.mesin ?? "");
    if (g?.sesi.status === "playing") g.game?.sambung?.(g.sesi.pemain.indexOf(s));
  }

  private dariPemain(conn: Conn, s: Pid, msg: ClientMsg) {
    const slot = this.slots[s]!;
    const b = this.sesi.get(slot.mesin ?? "");
    const kursi = b?.sesi.pemain.indexOf(s) ?? -1;
    switch (msg.t) {
      case "ping":
        return this.kirim(conn, { t: "pong", c: msg.c, s: this.now() });
      case "gerak": {
        const { x, y, arah, jalan, at } = msg;
        if (b?.game?.gerak && kursi >= 0) { slot.posDalam = { x, y, arah }; b.game.gerak(kursi, slot.posDalam); } else slot.pos = { x, y, arah };
        // Yang menawari atau ditawari menjauh: tangannya ditarik lagi.
        this.aturBarang(batalkan(this.barang, (t) => (t.dari === s || t.ke === s) && this.jarak(t.dari, t.ke) > JARAK_KASIH * 1.6));
        return this.keSeruang(s, { t: "gerak", dari: s, x, y, arah, jalan, at });
      }
      case "profil":
        slot.profile = msg.profile;
        return this.kabari(s);
      case "emote":
        return this.keSeruang(s, { t: "emote", dari: s, n: msg.n });
      case "mesin":
        return this.bukaMesin(conn, s, slot, msg.id);
      case "solo": {
        if (slot.mesin === null || slot.solo === msg.v) return;
        if (b && b.sesi.status !== "waiting") return;
        slot.solo = msg.v;
        if (b) { if (kursi >= 0) b.sesi.siap[kursi] = false; this.cekSiap(b); this.kirimSesi(b); }
        return this.keSemua({ t: "mesin", slot: s, id: slot.mesin, solo: msg.v });
      }
      case "siap":
        return this.siap(s, slot, msg.v, msg.bawaan);
      case "opsi": {
        const orang = b ? b.sesi.hadir.filter(Boolean).length : 0;
        if (b?.sesi.status !== "waiting" || kursi < 0 || (msg.awal && orang > 1)) return;
        // Berdua, siapa pun boleh mengganti. Mulai dari tiga orang, hanya yang pertama masuk.
        if (orang > 2 && kursi !== b.sesi.pemilik) return;
        b.sesi.opsi = msg.n;
        // Pilihan bersama berubah, jadi yang lain perlu setuju lagi.
        b.sesi.siap = b.sesi.siap.map((v, k) => v && k === kursi);
        b.sesi.usul[kursi] = null;
        this.cekSiap(b);
        return this.kirimSesi(b);
      }
      case "usul": {
        if (b?.sesi.status !== "waiting" || kursi < 0 || b.sesi.usul[kursi] === msg.n) return;
        b.sesi.usul[kursi] = msg.n;
        return this.kirimSesi(b);
      }
      case "lagi": {
        if (b?.sesi.status !== "result") return;
        this.kembaliMenunggu(b);
        return this.kirimSesi(b);
      }
      case "game": {
        if (b && kursi >= 0 && !(b.game ? b.game.pesan(kursi, msg.tipe, msg.isi) : (b.tamat?.susulan?.(kursi, msg.tipe, msg.isi) ?? true))) this.tegur(conn, this.conns.get(conn)!, "pesan-tidak-sah");
        return;
      }
      case "turun":
        return this.keLain(s, { t: "turun", id: msg.id });
      case "barang":
        return this.urusBarang(s, slot, msg);
      case "duduk": {
        // Kursi yang sudah diduduki orang lain tidak bisa direbut. Balasannya tetap dikirim supaya layar pengirim ikut benar.
        if (msg.kursi === null || !this.slots.some((x) => x !== slot && x?.kursi === msg.kursi)) slot.kursi = msg.kursi;
        if (slot.kursi !== null) this.lepasGandengan(s);
        return this.keSeruang(s, { t: "duduk", slot: s, kursi: slot.kursi }, true);
      }
      case "gandeng":
        return this.gandeng(s, slot, msg);
      case "keluar":
        this.kosongkan(s);
        return this.putuskan(conn, TUTUP.keluar, "keluar room");
      case "hello":
        return;
    }
  }

  private gandeng(s: Pid, slot: Slot, msg: Extract<ClientMsg, { t: "gandeng" }>) {
    if (msg.aksi === "lepas") return this.lepasGandengan(s);
    const terikat = (p: Pid) => this.gandengan.some((g) => g.jadi && (g.dari === p || g.ke === p));
    const jadikan = (dari: Pid, ke: Pid) => this.aturGandengan([...this.gandengan.filter((g) => ![g.dari, g.ke].some((p) => p === dari || p === ke)), { dari, ke, jadi: true, sejak: this.now() }]);
    if (terikat(s)) return;
    if (msg.aksi === "ajak") {
      const dia = this.slots[msg.ke];
      if (msg.ke === s || !dia?.conn || terikat(msg.ke)) return;
      if (!this.seruang(s, msg.ke)) return;
      const dekat = this.jarak(s, msg.ke) <= JARAK_GANDENG * 1.6;
      // Dua-duanya mengajak bersamaan: anggap saja setuju.
      if (this.gandengan.some((g) => g.dari === msg.ke && g.ke === s)) return jadikan(msg.ke, s);
      if (dekat && slot.kursi === null && dia.kursi === null) this.aturGandengan([...this.gandengan.filter((g) => g.dari !== s), { dari: s, ke: msg.ke, jadi: false, sejak: this.now() }]);
      return;
    }
    // Menjawab ajakan yang paling dulu datang.
    const g = this.gandengan.find((x) => x.ke === s);
    if (!g) return;
    if (msg.aksi === "mau") jadikan(g.dari, s); else this.aturGandengan(this.gandengan.filter((x) => x !== g));
  }

  private jarak(a: Pid, b: Pid) { const [p, q] = [a, b].map((x) => { const s = this.slots[x]; return s && (s.posDalam ?? s.pos); }); return p && q && this.seruang(a, b) ? Math.hypot(p.x - q.x, p.y - q.y) : Infinity; }
  /** Barang di mata satu orang. Yang dibawa di ruang rahasia tidak kelihatan dari luar, dan sebaliknya. */
  private barangUntuk(s: Pid): KeadaanBarang {
    return { pegang: this.barang.pegang.map((b, i) => (this.seruang(s, i as Pid) ? b : null)), tawaran: this.barang.tawaran.filter((t) => this.seruang(s, t.ke)) };
  }
  private aturBarang(k: KeadaanBarang) {
    this.barang = k;
    for (const s of SEMUA_PID) {
      const slot = this.slots[s];
      if (!slot?.conn) continue;
      const v = this.barangUntuk(s);
      const isi = JSON.stringify(v);
      if (isi === slot.kabarBarang) continue;
      slot.kabarBarang = isi;
      this.kirim(slot.conn, { t: "barang", ...v });
    }
  }
  private urusBarang(s: Pid, slot: Slot, msg: Extract<ClientMsg, { t: "barang" }>) {
    const now = this.now();
    if (msg.aksi === "ambil") { if (slot.mesin === null) this.aturBarang(ambil(this.barang, s, msg.jenis)); return; }
    if (msg.aksi === "kasih") {
      const dia = this.slots[msg.ke];
      if (dia?.conn && dia.mesin === slot.mesin && this.jarak(s, msg.ke) <= JARAK_KASIH * 1.4) this.aturBarang(kasih(this.barang, s, msg.ke, now));
      return;
    }
    if (msg.aksi === "terima") {
      const h = terima(this.barang, s, now);
      if (!h) return;
      this.keSeruang(s, { t: "beri", ...h.beri }, true);
      return this.aturBarang(h.k);
    }
    const b = this.barang.pegang[s];
    if (!b) return;
    this.keSeruang(s, { t: "simpan", slot: s, barang: b }, true);
    this.aturBarang(simpan(this.barang, s));
  }

  private publik(s: Pid): PemainPublik | null {
    const slot = this.slots[s];
    return slot === null || slot === undefined ? null : { ...slot.pos, profile: slot.profile, online: slot.conn !== null, kursi: slot.kursi, mesin: slot.mesin, solo: slot.solo, hp: slot.hp };
  }
  private kabari(s: Pid) { this.keLain(s, { t: "pemain", slot: s, p: this.publik(s) }); }
  private kosongkan(s: Pid) {
    const slot = this.slots[s];
    if (slot) this.tinggalkanMesin(s, slot);
    this.lepasGandengan(s);
    this.slots[s] = null;
    this.aturBarang(lepas(this.barang, s));
    // Kursi yang disimpan untuknya tidak boleh jatuh ke orang baru yang mendapat nomor yang sama.
    for (const b of this.sesi.values()) if (b.sesi.pemain.includes(s)) { b.sesi.pemain = b.sesi.pemain.map((p) => (p === s ? null : p)); this.kirimSesi(b); }
    if (this.slots.every((x) => x === null)) { this.rekor = { main: 0, lapCepat: null }; this.menang.clear(); for (const m of [...this.ingatan.keys()]) if (m !== "puzzle") this.ingatan.delete(m); }
    this.kabari(s);
  }
  private keLain(s: Pid, msg: ServerMsg) { this.slots.forEach((x, i) => { if (i !== s && x?.conn) this.kirim(x.conn, msg); }); }
  /** Dua orang ini saling melihat: sama-sama di ruang rahasia, atau sama-sama di luarnya. */
  private seruang(a: Pid, b: Pid) { return (this.slots[a]?.mesin === RAHASIA) === (this.slots[b]?.mesin === RAHASIA); }
  /** Pindah ruangan: dua arah saling mengabarkan keadaan yang terlewat selama tidak saling melihat. */
  private lihatSekitar(s: Pid) {
    const c = this.slots[s]?.conn;
    for (const p of SEMUA_PID) if (p !== s && this.slots[p] && this.seruang(s, p)) {
      if (c) this.kirim(c, { t: "pemain", slot: p, p: this.publik(p), muncul: true });
      const d = this.slots[p]!.conn;
      if (d) this.kirim(d, { t: "pemain", slot: s, p: this.publik(s), muncul: true });
    }
    if (c) this.kirim(c, { t: "gandengan", daftar: this.daftarGandengan(s) });
  }
  /** Kabar tentang seseorang, hanya untuk yang bisa melihatnya. */
  private keSeruang(s: Pid, msg: ServerMsg, diriJuga = false) { for (const p of SEMUA_PID) { const c = this.slots[p]?.conn; if (c && (p !== s || diriJuga) && this.seruang(s, p)) this.kirim(c, msg); } }
  private keSemua(msg: ServerMsg) {
    for (const slot of this.slots) if (slot?.conn) this.kirim(slot.conn, msg);
  }
  private kirim(conn: Conn, msg: ServerMsg) {
    // Socket bisa mati di tengah jalan. Event close yang akan membereskannya.
    try { conn.send(JSON.stringify(msg)); } catch { /* sudah putus */ }
  }
  private tegur(conn: Conn, info: Info, kode: "pesan-tidak-sah" | "terlalu-cepat") {
    if (++info.pelanggaran > BATAS.pelanggaran) return this.putuskan(conn, TUTUP.bandel, "terlalu banyak pesan bermasalah");
    if (kode === "pesan-tidak-sah" || info.pelanggaran % 10 === 1) this.kirim(conn, { t: "error", kode });
  }
  private tolak(conn: Conn, alasan: AlasanTolak, kode: number) {
    this.kirim(conn, { t: "tolak", alasan });
    this.putuskan(conn, kode, alasan);
  }
  private putuskan(conn: Conn, kode: number, alasan: string) {
    this.tutup(conn);
    try { conn.close(kode, alasan); } catch { /* sudah tertutup */ }
  }
}
