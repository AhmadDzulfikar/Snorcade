import { POTONG_RTC, POTONG_WS } from "../../../shared/foto";
import type { Net } from "../../net/net";
import { idRahasia } from "../../simpanan";
import { dari64, type Jalur, type Kabar, ke64 } from "./kirim";
import type { Pengemas } from "./pengemas";

export type Mutu = "bagus" | "kurang" | "putus" | "tanpa-video" | "menyambung";
export const TEKS_MUTU: Record<Mutu, string> = { bagus: "Bagus", kurang: "Kurang stabil", putus: "Terputus", "tanpa-video": "Tanpa video", menyambung: "Menyambung..." };
const TUNGGU_SAMBUNG = 9_000;
const COBA_MAKS = 3;
/** Ramai-ramai: coba, ulangi satu kali, lalu pasangan ini saja yang memakai jalur cadangan. */
const COBA_RAMAI = 2;
/** Mulai dari tiga laptop, tiap orang mengirim ke semua orang, jadi tiap kirimannya harus kecil. */
const LAJU_RAMAI = 400_000;
const COBA_DIAM = 15_000;
/** Kalau tersendat, ukurannya turun dulu, baru jumlah gambarnya. */
const TINGKAT_KIRIM = [{ kecil: 1, fps: 24 }, { kecil: 1.5, fps: 24 }, { kecil: 2, fps: 24 }, { kecil: 2, fps: 15 }, { kecil: 2, fps: 10 }] as const;
/** Gambar cadangan yang lebih tua dari ini dianggap berhenti. */
const GAMBAR_BASI = 5_000;
const STUN: RTCIceServer[] = [{ urls: "stun:stun.cloudflare.com:3478" }];

export interface OpsiSambungan {
  net: Net;
  room: string;
  kamu: () => number;
  /** Kursi laptop di seberang. */ kursi: number;
  pengemas: Pengemas;
  /** Ada tiga laptop atau lebih. */ ramai: () => boolean;
  /** Menunggu giliran mengirim lewat server, dipakai bersama semua sambungan supaya tidak melebihi jatah pesan. */ gerbang: () => Promise<void>;
  onMutu: (m: Mutu) => void;
  /** Pesan cepat: posisi, muka, dan efek. */ onRt: (isi: unknown) => void;
  onKabar: (k: Kabar) => void;
  onBagian: (id: number, n: number, d: Uint8Array) => void;
  onJalur: () => void;
}
/** Alat tes: `?rtc=mati` meniru jaringan yang memblokir WebRTC, dan `?rtc=tanpa-2` hanya ke kursi itu. */
const diblokir = (kursi: number) => { if (!import.meta.env.DEV && import.meta.env.MODE !== "uji") return false; const x = new URLSearchParams(location.search).get("rtc"); return x === "mati" || x === `tanpa-${kursi}`; };

/** Video langsung antar laptop. WebSocket hanya untuk mempertemukan, dan jadi cadangan kalau jalur langsungnya gagal. */
export class Sambungan {
  readonly video = document.createElement("video");
  /** Gambar pelan lewat WebSocket, saat video langsung tidak bisa. */ gambarPelan: ImageBitmap | null = null;
  mutu: Mutu = "menyambung";
  tanpaVideo = false;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private suara: MediaStream | null = null;
  private pengirimSuara: RTCRtpSender | null = null;
  private percobaan = 0;
  private jam: ReturnType<typeof setTimeout> | null = null;
  private pantau: ReturnType<typeof setInterval>;
  private lepas: (() => void)[] = [];
  private antreIce: RTCIceCandidateInit[] = [];
  private pelanTerakhir = 0;
  private statTadi = { hilang: 0, diterima: 0 };
  private mati = false;
  private dengar = new Audio();
  private turn: RTCIceServer[] | null = null;
  private terakhirWs = 0;
  private gambarAt = -Infinity;
  /** Kotak hitam putih karakternya, kalau tidak ada gambar yang bisa lewat. */ siluet: HTMLCanvasElement | null = null;
  /** Foto lewat server walau jalur langsungnya ada, karena terlalu lama tidak sampai. */ lewatServer = false;
  private pengirimVideo: RTCRtpSender | null = null;
  private tingkat = 0;
  private lancar = 0;
  /** Bentuk sambungan yang sedang dipakai. Berubah begitu orang ketiga datang. */ private untukRamai = false;

  constructor(private o: OpsiSambungan) {
    this.video.muted = true;
    this.video.playsInline = true;
    this.lepas.push(o.net.on("game", (m) => { if (m.dari !== o.kursi) return; if (m.tipe === "sdp") void this.sdp(m.isi as { d?: RTCSessionDescriptionInit; u?: number; mulai?: boolean }); else if (m.tipe === "ice") void this.ice(m.isi as RTCIceCandidateInit); else if (m.tipe === "rt") this.rt(m.isi as Record<string, unknown>); else if (m.tipe === "berkas") this.berkas(m.isi as { k?: Kabar; id?: number; n?: number; d?: string }); }));
    this.pantau = setInterval(() => void this.ukur(), 2000);
  }
  /** Kursi yang lebih depan selalu yang memanggil, jadi tidak pernah bertabrakan. */
  private get pemanggil() { return this.o.kamu() < this.o.kursi; }
  /** Berdua, pesannya persis seperti dulu. Lebih dari itu, tiap pesan menyebut kursi tujuannya. */
  private kirim(tipe: string, isi: object) { this.o.net.kirim({ t: "game", tipe, isi: this.o.ramai() ? { ...isi, tuju: this.o.kursi } : isi }); }
  /** Orang ketiga datang atau pergi: videonya disambung ulang dengan ukuran yang cocok. */
  sesuaikan() { if (this.untukRamai !== this.o.ramai() && !this.tanpaVideo && this.pc) this.mulai(); }

  /** Dipanggil saat dua-duanya sudah di photobooth, dan lagi setiap kali pasangan baru tersambung. */
  mulai() {
    if (this.mati) return;
    this.percobaan = 0;
    this.tanpaVideo = this.lewatServer = false;
    if (this.pemanggil) void this.panggil(); else this.kirim("sdp", { mulai: true });
    this.jagaWaktu();
  }
  private atur(m: Mutu) { if (this.mutu !== m) { this.mutu = m; this.o.onMutu(m); } }
  private jagaWaktu() {
    if (this.jam) clearTimeout(this.jam);
    this.jam = setTimeout(() => {
      if (this.mati || this.pc?.connectionState === "connected") return;
      if (++this.percobaan < (this.o.ramai() ? COBA_RAMAI : COBA_MAKS)) { if (this.pemanggil) void this.panggil(); this.jagaWaktu(); return; }
      this.cadangan();
    }, this.percobaan === 0 ? TUNGGU_SAMBUNG : 6_000);
  }
  /** Jalur langsung tidak bisa: countdown tetap sama, dan foto lewat WebSocket. */
  private cadangan() { this.tanpaVideo = true; this.bongkar(); this.atur("tanpa-video"); this.o.onJalur(); this.cobaDiam(); }
  private diam: ReturnType<typeof setTimeout> | null = null;
  /** Ramai-ramai: gagalnya sering karena laptopnya sedang sibuk. Dicoba lagi di belakang, tanpa mengganggu gambar cadangannya. */
  private cobaDiam() {
    if (!this.o.ramai()) return;
    if (this.diam) clearTimeout(this.diam);
    this.diam = setTimeout(() => { if (this.mati || !this.tanpaVideo || !this.o.ramai()) return; if (this.pemanggil) void this.panggil(); this.cobaDiam(); }, COBA_DIAM);
  }

  private async server(): Promise<RTCIceServer[]> {
    // TURN mati secara default, dan servernya menjawab daftar kosong. Baru diminta kalau jalur langsung pernah gagal.
    if (this.percobaan === 0) return STUN;
    if (!this.turn) try { const r = await fetch(`/turn?room=${this.o.room}`, { headers: { "X-Kd-Id": idRahasia() } }); this.turn = r.ok ? ((await r.json()) as { iceServers: RTCIceServer[] }).iceServers : []; } catch { this.turn = []; }
    return [...STUN, ...(this.turn ?? [])];
  }
  /** Nomor panggilan yang sedang berlaku. Jawaban dan kandidat dari panggilan lama diabaikan. */
  private nomor = 0;
  private async buat(nomor: number) {
    this.bongkar();
    this.nomor = nomor;
    this.untukRamai = this.o.ramai();
    this.tingkat = this.lancar = 0;
    // Dikosongkan sebelum menunggu, supaya kandidat yang datang selagi menunggu tidak ikut terbuang.
    this.antreIce = [];
    const iceServers = await this.server();
    if (this.mati || this.nomor !== nomor) return null;
    const pc = new RTCPeerConnection({ iceServers, bundlePolicy: "max-bundle" });
    this.pc = pc;
    pc.onicecandidate = (e) => { if (e.candidate && !diblokir(this.o.kursi)) this.kirim("ice", { ...e.candidate.toJSON(), u: nomor }); };
    pc.ontrack = (e) => {
      if (e.track.kind === "video") { this.video.srcObject = new MediaStream([e.track]); void this.video.play().catch(() => {}); } else { this.dengar.srcObject = new MediaStream([e.track]); void this.dengar.play().catch(() => {}); }
    };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const s = pc.connectionState;
      if (this.tanpaVideo && s !== "connected") return;
      if (s === "connected") { if (this.jam) clearTimeout(this.jam); this.percobaan = 0; this.tanpaVideo = false; this.atur("bagus"); this.o.onJalur(); } else if (s === "failed" || s === "disconnected") {
        this.atur("putus");
        // Beri waktu untuk pulih sendiri, lalu sambung dari awal.
        if (this.jam) clearTimeout(this.jam);
        this.jam = setTimeout(() => { if (this.pc === pc && pc.connectionState !== "connected") { this.percobaan = 1; if (this.pemanggil) void this.panggil(); else this.kirim("sdp", { mulai: true }); this.jagaWaktu(); } }, s === "failed" ? 300 : 3500);
      }
    };
    return pc;
  }
  private pasangJalur(pc: RTCPeerConnection) {
    const { v, aliran } = this.o.pengemas.video();
    return { v, aliran, suara: this.suara?.getAudioTracks()[0] ?? null, pc };
  }
  private async batasi(s: RTCRtpSender) {
    this.pengirimVideo = s;
    try {
      const p = s.getParameters();
      const e = p.encodings[0];
      if (e && this.untukRamai) { const t = TINGKAT_KIRIM[this.tingkat]!; Object.assign(e, { maxBitrate: LAJU_RAMAI, maxFramerate: t.fps, scaleResolutionDownBy: t.kecil }); } else if (e) { e.maxBitrate = 2_200_000; e.maxFramerate = 24; }
      await s.setParameters(p);
    } catch { /* memakai bawaan browser */ }
  }
  /** Encoder H.264 di banyak laptop hanya kuat tiga atau empat kiriman sekaligus. VP8 dihitung prosesor, jadi tidak ada batas itu. */
  private pakaiVp8(t: RTCRtpTransceiver) {
    if (!this.untukRamai) return;
    try { const c = RTCRtpSender.getCapabilities("video")?.codecs ?? []; const vp8 = (x: { mimeType: string }) => x.mimeType.toLowerCase() === "video/vp8"; if (c.some(vp8)) t.setCodecPreferences([...c.filter(vp8), ...c.filter((x) => !vp8(x))]); } catch { /* Safari lama: memakai urutan bawaannya */ }
  }
  private async panggil() {
    if (!this.mutu.startsWith("putus") && !this.tanpaVideo) this.atur("menyambung");
    const nomor = 1 + Math.floor(Math.random() * 1e9);
    const pc = await this.buat(nomor);
    if (!pc) return;
    const { v, suara, aliran } = this.pasangJalur(pc);
    const t = pc.addTransceiver(v, { direction: "sendrecv", streams: [aliran] });
    this.pakaiVp8(t);
    const a = pc.addTransceiver(suara ?? "audio", { direction: "sendrecv" });
    this.pengirimSuara = a.sender;
    this.pasangKanal(pc.createDataChannel("kd", { ordered: true }));
    await pc.setLocalDescription(await pc.createOffer());
    if (this.pc !== pc) return;
    void this.batasi(t.sender);
    this.kirim("sdp", { d: pc.localDescription!.toJSON() as object, u: nomor });
  }
  private async sdp(m: { d?: RTCSessionDescriptionInit; u?: number; mulai?: boolean }) {
    if (m.mulai) { if (this.pemanggil) { this.percobaan = 0; this.tanpaVideo = false; void this.panggil(); this.jagaWaktu(); } return; }
    if (!m.d) return;
    try {
      if (m.d.type === "offer") {
        const nomor = m.u ?? 0;
        const pc = await this.buat(nomor);
        if (!pc) return;
        pc.ondatachannel = (e) => this.pasangKanal(e.channel);
        await pc.setRemoteDescription(m.d);
        const { v, suara } = this.pasangJalur(pc);
        for (const t of pc.getTransceivers()) {
          t.direction = "sendrecv";
          if (t.receiver.track.kind === "video") { this.pakaiVp8(t); await t.sender.replaceTrack(v); void this.batasi(t.sender); } else { this.pengirimSuara = t.sender; if (suara) await t.sender.replaceTrack(suara); }
        }
        await pc.setLocalDescription(await pc.createAnswer());
        if (this.pc !== pc) return;
        this.kirim("sdp", { d: pc.localDescription!.toJSON() as object, u: nomor });
      } else if (m.u !== undefined && m.u !== this.nomor) return;
      else if (this.pc?.signalingState === "have-local-offer") await this.pc.setRemoteDescription(m.d);
      for (const c of this.antreIce.splice(0)) await this.pc?.addIceCandidate(c).catch(() => {});
    } catch { /* percobaan berikutnya mulai dari awal */ }
  }
  private async ice(c: RTCIceCandidateInit & { u?: number }) {
    if (c.u !== undefined && c.u !== this.nomor) return;
    if (diblokir(this.o.kursi)) return;
    if (!this.pc?.remoteDescription) { this.antreIce.push(c); return; }
    await this.pc.addIceCandidate(c).catch(() => {});
  }
  private pasangKanal(dc: RTCDataChannel) {
    dc.binaryType = "arraybuffer";
    dc.bufferedAmountLowThreshold = 256_000;
    dc.onopen = () => { this.dc = dc; this.o.onJalur(); };
    dc.onclose = () => { if (this.dc === dc) this.dc = null; };
    dc.onmessage = (e: MessageEvent<ArrayBuffer | string>) => {
      if (typeof e.data === "string") { const m = JSON.parse(e.data) as { k?: Kabar; rt?: unknown }; if (m.k) this.o.onKabar(m.k); else if (m.rt) this.o.onRt(m.rt); return; }
      const v = new DataView(e.data);
      this.o.onBagian(v.getUint32(0), v.getUint16(4), new Uint8Array(e.data, 6));
    };
    if (dc.readyState === "open") dc.onopen(new Event("open"));
  }

  // ---- Pesan dan berkas ----
  get langsung() { return this.dc?.readyState === "open"; }
  /** Pesan cepat yang boleh hilang. Lewat WebSocket dibatasi 12 kali per detik. */
  kirimRt(isi: unknown, penting = false) {
    if (this.langsung) { if (this.dc!.bufferedAmount < 400_000 || penting) this.dc!.send(JSON.stringify({ rt: isi })); return true; }
    const t = performance.now();
    if (!penting && t - this.terakhirWs < 80) return false;
    this.terakhirWs = t;
    this.kirim("rt", isi as object);
    return true;
  }
  private rt(m: Record<string, unknown>) {
    if (typeof m.gambar === "string") return this.terimaGambar(dari64(m.gambar));
    this.o.onRt(m);
  }
  /** Gambar bergerak cadangan dari server. */
  terimaGambar(d: Uint8Array<ArrayBuffer>) { void createImageBitmap(new Blob([d], { type: "image/jpeg" })).then((b) => { if (this.mati) return b.close(); this.gambarPelan?.close(); this.gambarPelan = b; this.gambarAt = performance.now(); }, () => {}); }
  private berkas(m: { k?: Kabar; id?: number; n?: number; d?: string }) { if (m.k) this.o.onKabar(m.k); else if (m.id !== undefined && m.n !== undefined && m.d) this.o.onBagian(m.id, m.n, dari64(m.d)); }
  /** Jalur untuk foto: data channel kalau ada, kalau tidak WebSocket. */
  jalur(): Jalur | null {
    const dc = this.dc;
    if (dc && dc.readyState === "open" && !this.lewatServer) return {
      ukuran: POTONG_RTC,
      kabar: (k) => { if (dc.readyState === "open") dc.send(JSON.stringify({ k })); },
      bagian: async (id, n, d) => {
        if (dc.readyState !== "open") throw new Error("putus");
        const b = new Uint8Array(6 + d.length);
        const v = new DataView(b.buffer);
        v.setUint32(0, id); v.setUint16(4, n); b.set(d, 6);
        dc.send(b);
        if (dc.bufferedAmount > 1_000_000) await new Promise<void>((ok) => { const j = setTimeout(ok, 1500); dc.addEventListener("bufferedamountlow", () => { clearTimeout(j); ok(); }, { once: true }); });
      },
    };
    // Selama masih mencoba jalur langsung, fotonya ditahan dulu supaya tidak lewat jalan yang lambat.
    if (this.o.net.status !== "tersambung" || (!this.tanpaVideo && !this.lewatServer && this.mutu === "menyambung")) return null;
    return {
      ukuran: POTONG_WS,
      kabar: (k) => this.kirim("berkas", { k }),
      // Server menerima 40 pesan per detik. Sisakan ruang untuk posisi dan ping.
      bagian: async (id, n, d) => { if (this.o.net.status !== "tersambung") throw new Error("putus"); this.kirim("berkas", { id, n, d: ke64(d) }); await this.o.gerbang(); },
    };
  }

  // ---- Gambar cadangan ----
  /** Berdua tanpa video langsung: gambar diam yang berganti tiap detik, lewat pesan biasa. */
  pelan() {
    const t = performance.now();
    if (!this.tanpaVideo || this.o.ramai() || t - this.pelanTerakhir < 1100 || this.o.net.status !== "tersambung" || this.o.net.sesak()) return;
    this.pelanTerakhir = t;
    const k = document.createElement("canvas");
    k.width = 256; k.height = 288;
    k.getContext("2d")!.drawImage(this.o.pengemas.kanvas, 0, 0, 256, 288);
    k.toBlob((b) => { if (b && b.size < 11_000 && !this.mati) void b.arrayBuffer().then((a) => this.kirim("rt", { gambar: ke64(new Uint8Array(a)) })); }, "image/jpeg", 0.6);
  }
  /** Gambar orangnya yang siap dilukis, atau null. Ramai-ramai tanpa gambar sama sekali: siluetnya. */
  sumber(): { g: TexImageSource; w: number; h: number; siluet?: boolean } | null {
    const v = this.video;
    if (!this.tanpaVideo && v.readyState >= 2 && v.videoWidth) return { g: v, w: v.videoWidth, h: v.videoHeight / 2 };
    const g = this.tanpaVideo ? this.gambarPelan : null;
    if (g && (!this.o.ramai() || performance.now() - this.gambarAt < GAMBAR_BASI)) return { g, w: g.width, h: g.height / 2 };
    return this.o.ramai() && this.tanpaVideo && this.siluet ? { g: this.siluet, w: this.siluet.width, h: this.siluet.height / 2, siluet: true } : null;
  }

  // ---- Mic ----
  get mic() { return this.suara !== null; }
  async aturMic(nyala: boolean) {
    if (!nyala) { for (const t of this.suara?.getTracks() ?? []) t.stop(); this.suara = null; await this.pengirimSuara?.replaceTrack(null).catch(() => {}); return; }
    if (this.suara) return;
    const a = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    if (this.mati) { for (const t of a.getTracks()) t.stop(); return; }
    this.suara = a;
    await this.pengirimSuara?.replaceTrack(a.getAudioTracks()[0]!).catch(() => {});
  }
  private async ukur() {
    const pc = this.pc;
    if (!pc || pc.connectionState !== "connected") return;
    let rtt = 0;
    let hilang = 0;
    let diterima = 0;
    let fps = -1;
    let kirim = { fps: -1, sempit: false };
    try {
      (await pc.getStats()).forEach((r: Record<string, unknown>) => {
        if (r.type === "candidate-pair" && r.nominated && typeof r.currentRoundTripTime === "number") rtt = r.currentRoundTripTime;
        if (r.type === "inbound-rtp" && r.kind === "video") { hilang = Number(r.packetsLost) || 0; diterima = Number(r.packetsReceived) || 0; if (typeof r.framesPerSecond === "number") fps = r.framesPerSecond; }
        if (r.type === "outbound-rtp" && r.kind === "video") kirim = { fps: typeof r.framesPerSecond === "number" ? r.framesPerSecond : -1, sempit: r.qualityLimitationReason === "bandwidth" || r.qualityLimitationReason === "cpu" };
      });
    } catch { return; }
    const d = Math.max(0, hilang - this.statTadi.hilang);
    const n = Math.max(1, diterima - this.statTadi.diterima);
    this.statTadi = { hilang, diterima };
    if (this.pc === pc && pc.connectionState === "connected") this.atur(rtt > 0.4 || d / (d + n) > 0.06 || (fps >= 0 && fps < 6) ? "kurang" : "bagus");
    if (this.untukRamai && this.pc === pc) this.sesuaikanKiriman(kirim);
  }
  /** Turun satu tingkat begitu tersendat, dan baru naik lagi setelah lancar dua puluh detik. */
  private sesuaikanKiriman(k: { fps: number; sempit: boolean }) {
    const target = TINGKAT_KIRIM[this.tingkat]!.fps;
    const tersendat = k.sempit || (k.fps >= 0 && k.fps < Math.min(20, target * 0.84));
    this.lancar = tersendat ? 0 : this.lancar + 1;
    const baru = tersendat ? Math.min(TINGKAT_KIRIM.length - 1, this.tingkat + 1) : this.lancar >= 10 ? Math.max(0, this.tingkat - 1) : this.tingkat;
    if (baru === this.tingkat) return;
    this.tingkat = baru;
    this.lancar = 0;
    if (this.pengirimVideo) void this.batasi(this.pengirimVideo);
  }

  private bongkar() {
    const pc = this.pc;
    this.pc = null;
    this.dc = null;
    this.pengirimSuara = this.pengirimVideo = null;
    if (pc) { pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = pc.ondatachannel = null; pc.close(); }
  }
  /** Tes: putuskan jalur langsung seolah jaringannya hilang. */
  putuskan() { this.pc?.close(); this.pc?.onconnectionstatechange?.(new Event("x")); }
  tutup() {
    this.mati = true;
    if (this.jam) clearTimeout(this.jam);
    if (this.diam) clearTimeout(this.diam);
    clearInterval(this.pantau);
    for (const f of this.lepas) f();
    this.bongkar();
    for (const t of this.suara?.getTracks() ?? []) t.stop();
    this.suara = null;
    this.video.srcObject = this.dengar.srcObject = null;
    this.gambarPelan?.close();
    this.gambarPelan = null;
  }
}
