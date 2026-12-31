import { kuotaHabis } from "../../shared/kuota";
import type { Profile } from "../../shared/look";
import { type AlasanTolak, type ClientMsg, PROTOCOL_VERSION, type ServerMsg, TUTUP } from "../../shared/protocol";

export type StatusNet = "menyambung" | "tersambung" | "putus" | "berhenti" | "kuota";
type Peta = { [K in ServerMsg["t"]]: Extract<ServerMsg, { t: K }> };

const PING = 4_000;
const BASI = 11_000;

export class Net {
  status: StatusNet = "menyambung";
  ping = 0;
  /** Penghitung untuk ?debug=1 */
  hitung = { masuk: 0, keluar: 0 };
  /** Simulasi jaringan, hanya diisi saat development. */
  lag = 0;
  /** Simulasi delay yang naik turun, ditambahkan ke `lag`. Pesannya tetap berurutan, seperti WebSocket sungguhan. */
  jitter = 0;
  private tiba = { masuk: 0, keluar: 0 };

  private ws: WebSocket | null = null;
  private pendengar = new Map<string, Set<(m: never) => void>>();
  private percobaan = 0;
  private tunggu = 0;
  private detak = 0;
  private kabarTerakhir = 0;
  private offset = 0;
  private sampel: { rtt: number; offset: number }[] = [];
  private paksaPutus = 0;
  /** Gagal berturut-turut tanpa pernah disapa server. */ private gagal = 0;

  constructor(private room: string, private id: string, private profile: () => Profile, private onStatus: (s: StatusNet, alasan?: AlasanTolak) => void) {
    addEventListener("online", this.bangun);
    addEventListener("pageshow", this.bangun);
    document.addEventListener("visibilitychange", this.bangun);
    this.sambung();
  }

  /** Jam server, dalam milidetik. */
  serverNow = () => Date.now() + this.offset;

  on<K extends keyof Peta>(t: K, fn: (m: Peta[K]) => void): () => void {
    const set = this.pendengar.get(t) ?? new Set();
    this.pendengar.set(t, set);
    set.add(fn as (m: never) => void);
    return () => set.delete(fn as (m: never) => void);
  }

  /** Kiriman masih menumpuk di HP ini, jadi posisi yang cepat basi lebih baik dilewati. */
  sesak() { return (this.ws?.bufferedAmount ?? 0) > 8_000; }

  kirim(msg: ClientMsg) {
    const ws = this.ws;
    if (ws?.readyState !== WebSocket.OPEN || (this.status !== "tersambung" && msg.t !== "hello")) return;
    this.hitung.keluar++;
    const data = JSON.stringify(msg);
    this.telat(() => ws.readyState === WebSocket.OPEN && ws.send(data));
  }

  /** Pesan biner untuk gambar dan potongan puzzle. Menunggu antreannya longgar, supaya gerakan tangan tidak ikut tertahan. */
  readonly biner = new Set<(d: ArrayBuffer) => void>();
  async kirimBiner(d: Uint8Array<ArrayBuffer>): Promise<boolean> {
    const ws = this.ws;
    while (ws && ws === this.ws && ws.readyState === WebSocket.OPEN && ws.bufferedAmount > 500_000) await new Promise((ok) => setTimeout(ok, 40));
    if (!ws || ws !== this.ws || ws.readyState !== WebSocket.OPEN) return false;
    ws.send(d);
    return true;
  }

  berhenti() {
    this.kirim({ t: "keluar" });
    this.selesai();
  }

  /** Tutup koneksi tanpa keluar dari room, misalnya karena halaman lain akan menyambung lagi dengan tempat yang sama. */
  lepaskan() { this.selesai(); }

  /** Simulasi koneksi putus. */
  putusSebentar(ms: number) {
    this.paksaPutus = Date.now() + ms;
    this.ws?.close();
    this.terputus(this.ws);
  }

  private telat(fn: () => void, arah: "masuk" | "keluar" = "keluar") {
    // Separuh di pengirim, separuh di penerima. Yang belakangan tidak pernah mendahului yang di depannya.
    if (this.lag <= 0) return fn();
    const kini = performance.now();
    const t = Math.max(this.tiba[arah], kini + this.lag / 2 + Math.random() * this.jitter);
    this.tiba[arah] = t;
    setTimeout(fn, t - kini);
  }

  private sambung() {
    clearTimeout(this.tunggu);
    // Layar kuota habis tetap tampil selama dicoba lagi, tidak berkedip tiap menit.
    if (this.status !== "kuota") this.ubah("menyambung");
    if (Date.now() < this.paksaPutus) return this.cobaLagi();
    const ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/ws?room=${this.room}`);
    ws.binaryType = "arraybuffer";
    this.ws = ws;
    this.kabarTerakhir = Date.now();
    ws.onopen = () => this.kirim({ t: "hello", v: PROTOCOL_VERSION, id: this.id, profile: this.profile(), ...(matchMedia("(pointer: coarse)").matches ? { hp: true } : {}) });
    ws.onmessage = (e: MessageEvent<string | ArrayBuffer>) => this.telat(() => { if (this.ws !== ws) return; if (typeof e.data === "string") this.terima(e.data); else { this.kabarTerakhir = Date.now(); for (const f of this.biner) f(e.data); } }, "masuk");
    ws.onclose = (e) => { if (e.code === TUTUP.keluar) return; this.terputus(ws); };
    clearInterval(this.detak);
    this.detak = window.setInterval(() => {
      if (document.hidden) return;
      if (Date.now() - this.kabarTerakhir > BASI) { ws.close(); this.terputus(ws); } else this.pingSekarang();
    }, PING);
  }

  private terima(data: string) {
    this.kabarTerakhir = Date.now();
    this.hitung.masuk++;
    const msg = JSON.parse(data) as ServerMsg;
    if (msg.t === "halo") {
      this.percobaan = this.gagal = 0;
      // Selisih jam tidak berubah karena sambung ulang. Taksiran kasar hanya dipakai pertama kali.
      if (this.sampel.length === 0) this.offset = msg.now - Date.now();
      this.ubah("tersambung");
      for (let i = 0; i < 4; i++) setTimeout(() => this.pingSekarang(), i * 250);
    } else if (msg.t === "pong") {
      // Pakai sampel dengan rtt terkecil, karena paling sedikit terganggu antrean jaringan.
      const rtt = Date.now() - msg.c;
      this.ping = rtt;
      this.sampel = [...this.sampel.slice(-7), { rtt, offset: msg.s - (msg.c + rtt / 2) }];
      this.offset = this.sampel.reduce((a, b) => (b.rtt < a.rtt ? b : a)).offset;
    } else if (msg.t === "tolak") {
      this.selesai(msg.alasan);
    }
    this.pendengar.get(msg.t)?.forEach((fn) => fn(msg as never));
  }

  private pingSekarang() { this.kirim({ t: "ping", c: Date.now() }); }

  private terputus(ws: WebSocket | null) {
    if (this.ws !== ws || this.status === "berhenti") return;
    this.ws = null;
    clearInterval(this.detak);
    if (this.status !== "kuota") this.ubah("putus");
    // WebSocket tidak pernah memberi tahu alasannya, jadi setelah dua kali gagal ditanyakan lewat jalan biasa.
    if (++this.gagal >= 2 && this.gagal % 2 === 0) void this.tanyaKuota();
    this.cobaLagi();
  }
  private async tanyaKuota() {
    try {
      const r = await fetch(`/ada?room=${this.room}`, { headers: { "X-Kd-Id": this.id } });
      const isi = r.ok ? "" : await r.text();
      if (this.status !== "tersambung" && this.status !== "berhenti") { if (isi.includes('"kuota"') || kuotaHabis(isi)) this.ubah("kuota"); else if (this.status === "kuota") this.ubah("putus"); }
    } catch { /* internetnya yang mati, bukan kuotanya */ }
  }

  private cobaLagi() {
    clearTimeout(this.tunggu);
    // Kuotanya habis: tidak ada gunanya mencoba terus, cukup sekali semenit.
    const jeda = this.status === "kuota" ? 60_000 : Math.min(8_000, 400 * 2 ** this.percobaan++) * (0.7 + Math.random() * 0.6);
    this.tunggu = window.setTimeout(() => this.sambung(), jeda);
  }

  private bangun = () => {
    if (document.hidden || this.status === "berhenti") return;
    if (!this.ws) { this.percobaan = 0; this.sambung(); } else if (Date.now() - this.kabarTerakhir > PING) {
      // Baru balik dari layar terkunci: socket mungkin sudah mati tanpa kabar.
      this.pingSekarang();
      const ws = this.ws;
      const batas = Date.now();
      setTimeout(() => { if (this.ws === ws && this.kabarTerakhir < batas) { ws.close(); this.terputus(ws); } }, 2_500);
    }
  };

  private selesai(alasan?: AlasanTolak) {
    clearTimeout(this.tunggu);
    clearInterval(this.detak);
    removeEventListener("online", this.bangun);
    removeEventListener("pageshow", this.bangun);
    document.removeEventListener("visibilitychange", this.bangun);
    const ws = this.ws;
    this.ws = null;
    this.telat(() => ws?.close());
    this.ubah("berhenti", alasan);
  }

  private ubah(s: StatusNet, alasan?: AlasanTolak) {
    if (this.status === s && !alasan) return;
    this.status = s;
    this.onStatus(s, alasan);
  }
}
