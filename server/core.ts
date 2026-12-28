import { type AlasanTolak, type ClientMsg, type Gandengan, JARAK_GANDENG, LAMA_MINUM, MAX_PESAN, type PemainPublik, type Posisi, PROTOCOL_VERSION, type ServerMsg, type Skor, type SlotId, TUTUP } from "../shared/protocol";
import type { Profile } from "../shared/look";
import { MUNCUL } from "../shared/world";
import { skemaClient } from "./skema";

/** Koneksi, tanpa bergantung ke Cloudflare supaya gampang dites. */
export interface Conn { send(data: string): void; close(kode: number, alasan: string): void }

interface Slot { id: string; profile: Profile; pos: Posisi; conn: Conn | null; hilangSejak: number; kursi: SlotId | null; minumSampai: number }
interface Info { slot: SlotId | null; terakhir: number; token: number; diisi: number; pelanggaran: number }

export const BATAS = {
  /** Belum memperkenalkan diri. */ kenalan: 5_000,
  /** Tidak ada pesan sama sekali, anggap putus. */ basi: 15_000,
  /** Setelah ini tempatnya dikosongkan. */ kosongkan: 120_000,
  /** Ajakan gandeng yang tidak dijawab. */ ajakan: 12_000,
  pesanPerDetik: 40, tumpukan: 80, pelanggaran: 60,
};

const lawan = (s: SlotId): SlotId => (s === 0 ? 1 : 0);

/** Aturan satu room. Semua state di memori, dan memang hilang saat room kosong. */
export class RoomCore {
  private slots: [Slot | null, Slot | null] = [null, null];
  private conns = new Map<Conn, Info>();
  private skor: Skor = { menang: [0, 0], main: 0 };
  private gandengan: Gandengan = { ajakan: null, penuntun: null };
  private ajakanSejak = 0;

  constructor(private now: () => number = Date.now) {}

  buka(conn: Conn) {
    const now = this.now();
    this.conns.set(conn, { slot: null, terakhir: now, token: BATAS.tumpukan, diisi: now, pelanggaran: 0 });
  }

  pesan(conn: Conn, data: unknown) {
    const info = this.conns.get(conn);
    if (!info) return;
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

  tutup(conn: Conn) {
    const info = this.conns.get(conn);
    this.conns.delete(conn);
    if (!info || info.slot === null) return;
    const slot = this.slots[info.slot];
    if (!slot || slot.conn !== conn) return;
    slot.conn = null;
    slot.hilangSejak = this.now();
    slot.kursi = null;
    this.aturGandengan(null, null);
    this.kabari(info.slot);
  }

  /** Jalankan semua batas waktu yang sudah lewat. */
  detak() {
    const now = this.now();
    for (const [conn, info] of [...this.conns]) {
      if (now - info.terakhir >= (info.slot === null ? BATAS.kenalan : BATAS.basi)) this.putuskan(conn, TUTUP.basi, "tidak ada kabar");
    }
    if (this.gandengan.ajakan !== null && now - this.ajakanSejak >= BATAS.ajakan) this.aturGandengan(null, null);
    for (const s of [0, 1] as const) {
      const slot = this.slots[s];
      if (slot && !slot.conn && now - slot.hilangSejak >= BATAS.kosongkan) this.kosongkan(s);
    }
  }

  private aturGandengan(ajakan: SlotId | null, penuntun: SlotId | null) {
    if (this.gandengan.ajakan === ajakan && this.gandengan.penuntun === penuntun) return;
    this.gandengan = { ajakan, penuntun };
    this.ajakanSejak = this.now();
    this.keSemua({ t: "gandengan", ajakan, penuntun });
  }

  /** Kapan detak() perlu dipanggil lagi. null berarti room benar-benar sepi. */
  berikutnya(): number | null {
    let t = Infinity;
    for (const info of this.conns.values()) t = Math.min(t, info.terakhir + (info.slot === null ? BATAS.kenalan : BATAS.basi));
    for (const slot of this.slots) if (slot && !slot.conn) t = Math.min(t, slot.hilangSejak + BATAS.kosongkan);
    if (this.gandengan.ajakan !== null) t = Math.min(t, this.ajakanSejak + BATAS.ajakan);
    return t === Infinity ? null : t;
  }

  private masuk(conn: Conn, info: Info, msg: Extract<ClientMsg, { t: "hello" }>) {
    if (msg.v !== PROTOCOL_VERSION) return this.tolak(conn, "versi", TUTUP.versi);
    this.detak();
    let s = ([0, 1] as const).find((i) => this.slots[i]?.id === msg.id);
    if (s !== undefined) {
      const slot = this.slots[s]!;
      const lama = slot.conn;
      slot.conn = conn;
      slot.profile = msg.profile;
      if (lama) this.tolak(lama, "tab-lain", TUTUP.tabLain);
    } else {
      s = ([0, 1] as const).find((i) => this.slots[i] === null);
      if (s === undefined) return this.tolak(conn, "penuh", TUTUP.penuh);
      this.slots[s] = { id: msg.id, profile: msg.profile, pos: { ...MUNCUL[s], arah: "bawah" }, conn, hilangSejak: 0, kursi: null, minumSampai: 0 };
    }
    info.slot = s;
    this.kirim(conn, { t: "halo", v: PROTOCOL_VERSION, kamu: s, now: this.now(), pemain: [this.publik(0), this.publik(1)], skor: this.skor, gandengan: this.gandengan });
    this.kabari(s);
  }

  private dariPemain(conn: Conn, s: SlotId, msg: ClientMsg) {
    const slot = this.slots[s]!;
    switch (msg.t) {
      case "ping":
        return this.kirim(conn, { t: "pong", c: msg.c, s: this.now() });
      case "gerak": {
        const { x, y, arah, jalan, at } = msg;
        slot.pos = { x, y, arah };
        return this.kePasangan(s, { t: "gerak", dari: s, x, y, arah, jalan, at });
      }
      case "profil":
        slot.profile = msg.profile;
        return this.kabari(s);
      case "emote":
        return this.kePasangan(s, { t: "emote", dari: s, n: msg.n });
      case "minum":
        slot.minumSampai = this.now() + LAMA_MINUM;
        return this.keSemua({ t: "minum", slot: s, sampai: slot.minumSampai });
      case "duduk": {
        // Kursi yang sudah diduduki pasangan tidak bisa direbut. Balasannya tetap dikirim supaya layar pengirim ikut benar.
        if (msg.kursi === null || this.slots[lawan(s)]?.kursi !== msg.kursi) slot.kursi = msg.kursi;
        if (slot.kursi !== null) this.aturGandengan(null, null);
        return this.keSemua({ t: "duduk", slot: s, kursi: slot.kursi });
      }
      case "gandeng":
        return this.gandeng(s, slot, msg.aksi);
      case "keluar":
        this.kosongkan(s);
        return this.putuskan(conn, TUTUP.keluar, "keluar room");
      case "hello":
        return;
    }
  }

  private gandeng(s: SlotId, slot: Slot, aksi: "ajak" | "mau" | "nanti" | "lepas") {
    const { ajakan, penuntun } = this.gandengan;
    const dia = this.slots[lawan(s)];
    if (aksi === "lepas") return this.aturGandengan(null, null);
    if (penuntun !== null || !dia?.conn) return;
    if (aksi === "ajak") {
      const dekat = Math.hypot(slot.pos.x - dia.pos.x, slot.pos.y - dia.pos.y) <= JARAK_GANDENG * 1.6;
      // Dua-duanya mengajak bersamaan: anggap saja setuju.
      if (ajakan === lawan(s)) return this.aturGandengan(null, ajakan);
      if (dekat && slot.kursi === null && dia.kursi === null) this.aturGandengan(s, null);
    } else if (ajakan === lawan(s)) this.aturGandengan(null, aksi === "mau" ? ajakan : null);
  }

  private publik(s: SlotId): PemainPublik | null {
    const slot = this.slots[s];
    return slot && { ...slot.pos, profile: slot.profile, online: slot.conn !== null, kursi: slot.kursi, minumSampai: slot.minumSampai };
  }
  private kabari(s: SlotId) { this.kePasangan(s, { t: "pemain", slot: s, p: this.publik(s) }); }
  private kosongkan(s: SlotId) {
    this.aturGandengan(null, null);
    this.slots[s] = null;
    if (this.slots[lawan(s)] === null) this.skor = { menang: [0, 0], main: 0 };
    this.kabari(s);
  }
  private kePasangan(s: SlotId, msg: ServerMsg) {
    const conn = this.slots[lawan(s)]?.conn;
    if (conn) this.kirim(conn, msg);
  }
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
