import { bukaPotongan } from "../shared/puzzle/paket";
import { bongkar, type StatusPuzzle } from "../shared/puzzle/jaringan";
import { langkahBenar } from "../shared/puzzle/otomatis";
import { MejaPemain } from "../shared/puzzle/pemain";
import { type Potongan, pusatKeping, tetanggaSemua } from "../shared/puzzle/potong";
import { keMeja, selesai } from "../shared/puzzle/aturan";
import { acakDari } from "../shared/balap/supir";
import { lookAcak } from "../shared/look";
import { type ClientMsg, type Pid, PROTOCOL_VERSION, type ServerMsg } from "../shared/protocol";
import { idRahasiaBaru } from "../shared/room";

const tidur = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Bot yang ikut menyusun puzzle: menggeser tangannya pelan seperti orang, dan ikut meneruskan gambar ke yang baru datang. */
export class BotPuzzle {
  readonly m: MejaPemain;
  private status: StatusPuzzle | null = null;
  private potongan: Potongan | null = null;
  private bagian = new Map<number, (ArrayBuffer | null)[]>();
  private punya = "";
  private pusat: [number, number][] = [];
  /** Dimatikan oleh tes kalau botnya hanya perlu duduk. */ rajin = true;
  private mati = false;

  constructor(private kirim: (tipe: string, isi: unknown) => void, private kirimBiner: (d: Uint8Array<ArrayBuffer>) => void, private tempo = 1) {
    this.m = new MejaPemain(kirim);
    void this.main();
  }
  mulai(kursi: number) { this.m.kursi = kursi; this.kirim("minta", {}); }
  terima(tipe: string, isi: unknown) {
    this.m.terima(tipe, isi);
    if (tipe === "status") { const s = isi as StatusPuzzle; if (s.info?.kunci !== this.punya) { this.potongan = null; this.bagian.clear(); this.punya = s.info?.kunci ?? ""; } this.status = s; }
    if (tipe === "kirimKe") for (const b of this.bagian.values()) for (const d of b) { const x = new Uint8Array(d!.slice(0)); x[0] = (isi as { ke: number }).ke; this.kirimBiner(x); }
  }
  biner(d: ArrayBuffer) {
    const b = bongkar(d);
    if (!b || !this.status?.info || this.potongan) return;
    const l = this.bagian.get(b.jenis) ?? Array.from({ length: b.jumlah }, () => null);
    l[b.nomor] = d;
    this.bagian.set(b.jenis, l);
    const perlu = this.status.info.bawaan ? [1] : [1, 2];
    if (!perlu.every((j) => this.bagian.get(j)?.every(Boolean))) return;
    const isi = this.bagian.get(1)!.map((x) => new Uint8Array(x!).slice(8));
    const paket = new Uint8Array(isi.reduce((n, x) => n + x.length, 0));
    let i = 0;
    for (const x of isi) { paket.set(x, i); i += x.length; }
    void bukaPotongan(paket.slice(32)).then((p) => { this.potongan = p; this.pusat = pusatKeping(p); this.m.tetangga = tetanggaSemua(p); this.kirim("punya", { v: 100 }); });
  }
  /** Ambil, geser pelan ke tempatnya, lalu taruh. */
  private async main() {
    while (!this.mati) {
      await tidur((500 + Math.random() * 1400) * this.tempo);
      const { m } = this;
      if (!this.rajin || !m.meja || !this.potongan || this.status?.tahap !== "main" || selesai(m.meja)) continue;
      const l = langkahBenar(m.meja, m.tetangga);
      if (!l) continue;
      const g = m.meja.kelompok.get(l.id)!;
      const keping = g.isi[0]!;
      const [x0, y0] = keMeja(g, ...this.pusat[keping]!);
      this.kirim("gerak", { x: Math.round(x0), y: Math.round(y0) });
      await tidur(250 * this.tempo);
      if (!m.meja || !m.ambil([m.meja.di[keping]!]).length) continue;
      const kini = m.meja.kelompok.get(m.meja.di[keping]!)!;
      for (let i = 0; i < 4 && kini.k !== l.ke.k; i++) m.putar(kini.id, x0, y0);
      const [ax, ay] = [kini.x, kini.y];
      const N = Math.max(2, Math.round((8 + Math.random() * 8) * this.tempo));
      for (let i = 1; i <= N && m.pegang(keping); i++) {
        const f = i / N; const e = f * f * (3 - 2 * f);
        const [dx, dy] = [Math.round((l.ke.x - ax) * e), Math.round((l.ke.y - ay) * e)];
        m.geser(keping, { k: l.ke.k, x: ax + dx, y: ay + dy });
        this.kirim("gerak", { x: Math.round(x0 + dx), y: Math.round(y0 + dy), d: [dx, dy] });
        await tidur(85);
      }
      if (m.pegang(keping)) m.taruh([keping], 0);
    }
  }
  tutup() { this.mati = true; }
}
/** Satu orang tanpa browser yang duduk di puzzle. Dipakai skrip potret dan tes, supaya lima orang tidak butuh lima browser. */
export class TamuPuzzle {
  bot: BotPuzzle | null = null;
  private ws: WebSocket;
  private pid: Pid | null = null;
  private ping: ReturnType<typeof setInterval>;
  readonly duduk: Promise<void>;
  constructor(room: string, nama: string, tempo = 1, asal = "http://localhost:4173") {
    const Ctor = WebSocket as unknown as new (u: string, o: { headers: Record<string, string> }) => WebSocket;
    this.ws = new Ctor(`${asal.replace(/^http/, "ws")}/ws?room=${room}`, { headers: { Origin: asal } });
    this.ws.binaryType = "arraybuffer";
    const kirim = (m: ClientMsg) => { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); };
    this.ping = setInterval(() => kirim({ t: "ping", c: Date.now() }), 3000);
    this.duduk = new Promise((ok) => {
      this.ws.onopen = () => kirim({ t: "hello", v: PROTOCOL_VERSION, id: idRahasiaBaru(), profile: { name: nama, look: lookAcak(nama.length % 2 ? "cewek" : "cowok", acakDari(nama.length * 97 + nama.charCodeAt(0))) } });
      this.ws.onmessage = (e) => {
        if (typeof e.data !== "string") return void this.bot?.biner(e.data as ArrayBuffer);
        const m = JSON.parse(e.data) as ServerMsg;
        if (m.t === "halo") { this.pid = m.kamu; kirim({ t: "mesin", id: "puzzle" }); }
        else if (m.t === "sesi" && m.sesi.mesin === "puzzle") { const k = m.sesi.pemain.indexOf(this.pid); if (k < 0) return; if (!this.bot) { this.bot = new BotPuzzle((tipe, isi) => kirim({ t: "game", tipe, isi }), (d) => this.ws.send(d), tempo); this.bot.mulai(k); ok(); } this.bot.m.kursi = k; }
        else if (m.t === "game") this.bot?.terima(m.tipe, m.isi);
      };
    });
  }
  mau(gambar: string) { this.ws.send(JSON.stringify({ t: "game", tipe: "mau", isi: { gambar } } satisfies ClientMsg)); }
  tutup() { clearInterval(this.ping); this.bot?.tutup(); this.ws.close(); }
}
