import { type Conn, RoomCore } from "../../server/core";
import { lookAcak } from "../../shared/look";
import { PROTOCOL_VERSION, type ServerMsg } from "../../shared/protocol";

export const look = lookAcak("cewek", () => 0.5);
export const ID = ["a", "b", "c", "d", "e", "f", "0"].map((x) => x.repeat(32));

/** Room dengan jam buatan, dan orang-orang yang tersambung ke sana. */
export class RuangPalsu {
  now = 1_000_000;
  /** Isi penyimpanan room, seperti Durable Object. */ readonly simpanan = new Map<string, string>();
  core = new RoomCore(() => this.now, (m, isi) => this.simpanan.set(m, JSON.stringify(isi)));
  /** Server dimulai ulang: semua yang di memori hilang, yang tersisa hanya penyimpanannya. */
  tidurkan() {
    this.core = new RoomCore(() => this.now, (m, isi) => this.simpanan.set(m, JSON.stringify(isi)));
    for (const [m, isi] of this.simpanan) this.core.pulihkan(m, JSON.parse(isi) as Record<string, unknown>);
    this.semua.length = 0;
  }
  readonly semua: Orang[] = [];
  orang(i: number, nama = ["Ayam", "Bebek", "Cicak", "Domba", "Elang", "Flamingo", "Gajah"][i]!) {
    const o = new Orang(this);
    this.semua.push(o);
    return o.kirim({ t: "hello", v: PROTOCOL_VERSION, id: ID[i], profile: { name: nama, look } });
  }
  /** Waktu berjalan, dan semua yang tersambung tetap mengirim ping. */
  jalan(ms: number, langkah = 1000) {
    for (let i = 0; i < ms; i += langkah) {
      this.now += Math.min(langkah, ms - i);
      for (const o of this.semua) if (o.kode === null && !o.lepas) o.kirim({ t: "ping", c: 1 });
      this.core.detak();
    }
  }
}
export class Orang implements Conn {
  masuk: ServerMsg[] = [];
  kode: number | null = null;
  lepas = false;
  constructor(readonly r: RuangPalsu) { r.core.buka(this); }
  readonly biner: Uint8Array[] = [];
  /** Dipanggil untuk tiap pesan yang datang. */ dengar: (m: ServerMsg) => void = () => {};
  send(d: string | ArrayBuffer | ArrayBufferView) { if (typeof d !== "string") { this.biner.push(d instanceof ArrayBuffer ? new Uint8Array(d.slice(0)) : new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer)); return; } const m = JSON.parse(d) as ServerMsg; this.masuk.push(m); this.dengar(m); }
  kirimBiner(d: Uint8Array) { this.r.core.pesan(this, d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); return this; }
  close(kode: number) { this.kode = kode; }
  kirim(m: unknown) { this.r.core.pesan(this, JSON.stringify(m)); return this; }
  putus() { this.lepas = true; this.r.core.tutup(this); return this; }
  dapat<T extends ServerMsg["t"]>(t: T) { return this.masuk.filter((m): m is Extract<ServerMsg, { t: T }> => m.t === t); }
  akhir<T extends ServerMsg["t"]>(t: T) { return this.dapat(t).at(-1); }
  bersih() { this.masuk = []; return this; }
}
