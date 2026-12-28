import { POTONG_RTC, POTONG_WS } from "../../../shared/foto";
import type { SlotId } from "../../../shared/protocol";
import type { Net } from "../../net/net";
import { idRahasia } from "../../simpanan";
import { dari64, type Jalur, type Kabar, ke64 } from "./kirim";

export type Mutu = "bagus" | "kurang" | "putus" | "tanpa-video" | "menyambung";
export const TEKS_MUTU: Record<Mutu, string> = { bagus: "Bagus", kurang: "Kurang stabil", putus: "Terputus", "tanpa-video": "Tanpa video", menyambung: "Menyambung..." };
/** Lebar gambar yang dikirim. Tingginya dua kali: gambar di atas, mask di bawah. */
const W = 640;
const H = 360;
const TUNGGU_SAMBUNG = 9_000;
const COBA_MAKS = 3;
const STUN: RTCIceServer[] = [{ urls: "stun:stun.cloudflare.com:3478" }];

export interface OpsiSambungan {
  net: Net;
  room: string;
  kamu: () => SlotId;
  onMutu: (m: Mutu) => void;
  /** Pesan cepat: posisi, muka, dan efek. */ onRt: (isi: unknown) => void;
  onKabar: (k: Kabar) => void;
  onBagian: (id: number, n: number, d: Uint8Array) => void;
  onJalur: () => void;
}
/** Alat tes: `?rtc=mati` meniru jaringan yang memblokir WebRTC. */
const diblokir = () => (import.meta.env.DEV || import.meta.env.MODE === "uji") && new URLSearchParams(location.search).get("rtc") === "mati";

/** Video langsung antar laptop. WebSocket hanya untuk mempertemukan, dan jadi cadangan kalau jalur langsungnya gagal. */
export class Sambungan {
  readonly video = document.createElement("video");
  /** Gambar pelan lewat WebSocket, saat video langsung tidak bisa. */ gambarPelan: ImageBitmap | null = null;
  mutu: Mutu = "menyambung";
  tanpaVideo = false;
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private kemas = document.createElement("canvas");
  private kc = this.kemas.getContext("2d")!;
  private mask = document.createElement("canvas");
  private mc = this.mask.getContext("2d")!;
  private masker = document.createElement("canvas");
  private aliran: MediaStream | null = null;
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

  constructor(private o: OpsiSambungan) {
    this.video.muted = true;
    this.video.playsInline = true;
    this.kemas.width = W;
    this.kemas.height = H * 2;
    this.mask.width = this.mask.height = 256;
    this.masker.width = W;
    this.masker.height = H;
    this.kc.fillStyle = "#777";
    this.kc.fillRect(0, 0, W, H * 2);
    this.lepas.push(o.net.on("game", (m) => { if (m.dari === null || m.dari === o.kamu()) return; if (m.tipe === "sdp") void this.sdp(m.isi as { d?: RTCSessionDescriptionInit; mulai?: boolean }); else if (m.tipe === "ice") void this.ice(m.isi as RTCIceCandidateInit); else if (m.tipe === "rt") this.rt(m.isi as Record<string, unknown>); else if (m.tipe === "berkas") this.berkas(m.isi as { k?: Kabar; id?: number; n?: number; d?: string }); }));
    this.pantau = setInterval(() => void this.ukur(), 2000);
  }
  /** Slot pertama selalu yang memanggil, jadi tidak pernah bertabrakan. */
  private get pemanggil() { return this.o.kamu() === 0; }

  /** Dipanggil saat dua-duanya sudah di photobooth, dan lagi setiap kali pasangan baru tersambung. */
  mulai() {
    if (this.mati) return;
    this.percobaan = 0;
    this.tanpaVideo = false;
    if (this.pemanggil) void this.panggil(); else this.o.net.kirim({ t: "game", tipe: "sdp", isi: { mulai: true } });
    this.jagaWaktu();
  }
  private atur(m: Mutu) { if (this.mutu !== m) { this.mutu = m; this.o.onMutu(m); } }
  private jagaWaktu() {
    if (this.jam) clearTimeout(this.jam);
    this.jam = setTimeout(() => {
      if (this.mati || this.pc?.connectionState === "connected") return;
      if (++this.percobaan < COBA_MAKS) { if (this.pemanggil) void this.panggil(); this.jagaWaktu(); return; }
      this.cadangan();
    }, this.percobaan === 0 ? TUNGGU_SAMBUNG : 6_000);
  }
  /** Jalur langsung tidak bisa: countdown tetap sama, dan foto lewat WebSocket. */
  private cadangan() { this.tanpaVideo = true; this.bongkar(); this.atur("tanpa-video"); this.o.onJalur(); }

  private async server(): Promise<RTCIceServer[]> {
    // TURN mati secara default, dan servernya menjawab daftar kosong. Baru diminta kalau jalur langsung pernah gagal.
    if (this.percobaan === 0) return STUN;
    if (!this.turn) try { const r = await fetch(`/turn?room=${this.o.room}`, { headers: { "X-Kd-Id": idRahasia() } }); this.turn = r.ok ? ((await r.json()) as { iceServers: RTCIceServer[] }).iceServers : []; } catch { this.turn = []; }
    return [...STUN, ...(this.turn ?? [])];
  }
  private async buat() {
    this.bongkar();
    const pc = new RTCPeerConnection({ iceServers: await this.server(), bundlePolicy: "max-bundle" });
    if (this.mati) { pc.close(); return null; }
    this.pc = pc;
    this.antreIce = [];
    pc.onicecandidate = (e) => { if (e.candidate && !diblokir()) this.o.net.kirim({ t: "game", tipe: "ice", isi: e.candidate.toJSON() }); };
    pc.ontrack = (e) => {
      if (e.track.kind === "video") { this.video.srcObject = new MediaStream([e.track]); void this.video.play().catch(() => {}); } else { this.dengar.srcObject = new MediaStream([e.track]); void this.dengar.play().catch(() => {}); }
    };
    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      const s = pc.connectionState;
      if (s === "connected") { if (this.jam) clearTimeout(this.jam); this.percobaan = 0; this.tanpaVideo = false; this.atur("bagus"); this.o.onJalur(); } else if (s === "failed" || s === "disconnected") {
        this.atur("putus");
        // Beri waktu untuk pulih sendiri, lalu sambung dari awal.
        if (this.jam) clearTimeout(this.jam);
        this.jam = setTimeout(() => { if (this.pc === pc && pc.connectionState !== "connected") { this.percobaan = 1; if (this.pemanggil) void this.panggil(); else this.o.net.kirim({ t: "game", tipe: "sdp", isi: { mulai: true } }); this.jagaWaktu(); } }, s === "failed" ? 300 : 3500);
      }
    };
    return pc;
  }
  private pasangJalur(pc: RTCPeerConnection) {
    this.aliran ??= this.kemas.captureStream(24);
    const v = this.aliran.getVideoTracks()[0]!;
    if ("contentHint" in v) v.contentHint = "motion";
    return { v, suara: this.suara?.getAudioTracks()[0] ?? null, pc };
  }
  private async batasi(s: RTCRtpSender) { try { const p = s.getParameters(); if (p.encodings[0]) { p.encodings[0].maxBitrate = 2_200_000; p.encodings[0].maxFramerate = 24; } await s.setParameters(p); } catch { /* memakai bawaan browser */ } }
  private async panggil() {
    if (!this.mutu.startsWith("putus")) this.atur("menyambung");
    const pc = await this.buat();
    if (!pc) return;
    const { v, suara } = this.pasangJalur(pc);
    const t = pc.addTransceiver(v, { direction: "sendrecv", streams: [this.aliran!] });
    const a = pc.addTransceiver(suara ?? "audio", { direction: "sendrecv" });
    this.pengirimSuara = a.sender;
    this.pasangKanal(pc.createDataChannel("kd", { ordered: true }));
    await pc.setLocalDescription(await pc.createOffer());
    void this.batasi(t.sender);
    this.o.net.kirim({ t: "game", tipe: "sdp", isi: { d: pc.localDescription!.toJSON() } });
  }
  private async sdp(m: { d?: RTCSessionDescriptionInit; mulai?: boolean }) {
    if (m.mulai) { if (this.pemanggil) { this.percobaan = 0; this.tanpaVideo = false; void this.panggil(); this.jagaWaktu(); } return; }
    if (!m.d) return;
    try {
      if (m.d.type === "offer") {
        const pc = await this.buat();
        if (!pc) return;
        pc.ondatachannel = (e) => this.pasangKanal(e.channel);
        await pc.setRemoteDescription(m.d);
        const { v, suara } = this.pasangJalur(pc);
        for (const t of pc.getTransceivers()) {
          t.direction = "sendrecv";
          if (t.receiver.track.kind === "video") { await t.sender.replaceTrack(v); void this.batasi(t.sender); } else { this.pengirimSuara = t.sender; if (suara) await t.sender.replaceTrack(suara); }
        }
        await pc.setLocalDescription(await pc.createAnswer());
        this.o.net.kirim({ t: "game", tipe: "sdp", isi: { d: pc.localDescription!.toJSON() } });
      } else if (this.pc?.signalingState === "have-local-offer") await this.pc.setRemoteDescription(m.d);
      for (const c of this.antreIce.splice(0)) await this.pc?.addIceCandidate(c).catch(() => {});
    } catch { /* percobaan berikutnya mulai dari awal */ }
  }
  private async ice(c: RTCIceCandidateInit) {
    if (diblokir()) return;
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
    this.o.net.kirim({ t: "game", tipe: "rt", isi });
    return true;
  }
  private rt(m: Record<string, unknown>) {
    if (typeof m.gambar === "string") { void createImageBitmap(new Blob([dari64(m.gambar)], { type: "image/jpeg" })).then((b) => { this.gambarPelan?.close(); this.gambarPelan = b; }, () => {}); return; }
    this.o.onRt(m);
  }
  private berkas(m: { k?: Kabar; id?: number; n?: number; d?: string }) { if (m.k) this.o.onKabar(m.k); else if (m.id !== undefined && m.n !== undefined && m.d) this.o.onBagian(m.id, m.n, dari64(m.d)); }
  /** Jalur untuk foto: data channel kalau ada, kalau tidak WebSocket. */
  jalur(): Jalur | null {
    const dc = this.dc;
    if (dc && dc.readyState === "open") return {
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
    if (this.o.net.status !== "tersambung" || (!this.tanpaVideo && this.mutu === "menyambung")) return null;
    return {
      ukuran: POTONG_WS,
      kabar: (k) => this.o.net.kirim({ t: "game", tipe: "berkas", isi: { k } }),
      // Server menerima 40 pesan per detik. Sisakan ruang untuk posisi dan ping.
      bagian: async (id, n, d) => { if (this.o.net.status !== "tersambung") throw new Error("putus"); this.o.net.kirim({ t: "game", tipe: "berkas", isi: { id, n, d: ke64(d) } }); await new Promise((ok) => setTimeout(ok, 45)); },
    };
  }

  // ---- Gambar yang dikirim ----
  /** Kemas satu frame: orangnya di atas, mask-nya di bawah. Latar kamar tidak ikut terkirim. */
  frame(bm: ImageBitmap, m: Uint8Array | null) {
    const c = this.kc;
    if (!m) return;
    const px = this.mc.createImageData(256, 256);
    for (let i = 0; i < m.length; i++) { const p = i * 4; const a = m[i]!; px.data[p] = px.data[p + 1] = px.data[p + 2] = a; px.data[p + 3] = 255; }
    this.mc.putImageData(px, 0, 0);
    c.globalCompositeOperation = "source-over";
    // Bagian yang jelas bukan orang ditutup abu-abu: lebih hemat, dan kamarnya tidak kelihatan pasangan.
    const k = this.masker.getContext("2d")!;
    for (let i = 0; i < m.length; i++) px.data[i * 4 + 3] = Math.min(255, m[i]! * 6);
    this.mc.putImageData(px, 0, 0);
    k.globalCompositeOperation = "copy";
    k.drawImage(this.mask, 0, 0, W, H);
    k.globalCompositeOperation = "source-in";
    k.drawImage(bm, 0, 0, W, H);
    c.fillStyle = "#777";
    c.fillRect(0, 0, W, H);
    c.drawImage(this.masker, 0, 0);
    for (let i = 0; i < m.length; i++) px.data[i * 4 + 3] = 255;
    this.mc.putImageData(px, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(this.mask, 0, H, W, H);
    if (this.tanpaVideo) this.pelan();
  }
  /** Tanpa video langsung, pasangan tetap melihat gambar diam yang berganti tiap detik. */
  private pelan() {
    const t = performance.now();
    if (t - this.pelanTerakhir < 1100 || this.o.net.status !== "tersambung" || this.o.net.sesak()) return;
    this.pelanTerakhir = t;
    const k = document.createElement("canvas");
    k.width = 256; k.height = 288;
    k.getContext("2d")!.drawImage(this.kemas, 0, 0, 256, 288);
    k.toBlob((b) => { if (b && b.size < 11_000 && !this.mati) void b.arrayBuffer().then((a) => this.o.net.kirim({ t: "game", tipe: "rt", isi: { gambar: ke64(new Uint8Array(a)) } })); }, "image/jpeg", 0.6);
  }
  /** Gambar pasangan yang siap dilukis, atau null. */
  sumber(): { g: TexImageSource; w: number; h: number } | null {
    if (this.tanpaVideo) return this.gambarPelan && { g: this.gambarPelan, w: this.gambarPelan.width, h: this.gambarPelan.height / 2 };
    const v = this.video;
    return v.readyState >= 2 && v.videoWidth ? { g: v, w: v.videoWidth, h: v.videoHeight / 2 } : null;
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
    try {
      (await pc.getStats()).forEach((r: Record<string, unknown>) => {
        if (r.type === "candidate-pair" && r.nominated && typeof r.currentRoundTripTime === "number") rtt = r.currentRoundTripTime;
        if (r.type === "inbound-rtp" && r.kind === "video") { hilang = Number(r.packetsLost) || 0; diterima = Number(r.packetsReceived) || 0; if (typeof r.framesPerSecond === "number") fps = r.framesPerSecond; }
      });
    } catch { return; }
    const d = Math.max(0, hilang - this.statTadi.hilang);
    const n = Math.max(1, diterima - this.statTadi.diterima);
    this.statTadi = { hilang, diterima };
    if (this.pc === pc && pc.connectionState === "connected") this.atur(rtt > 0.4 || d / (d + n) > 0.06 || (fps >= 0 && fps < 6) ? "kurang" : "bagus");
  }

  private bongkar() {
    const pc = this.pc;
    this.pc = null;
    this.dc = null;
    this.pengirimSuara = null;
    if (pc) { pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = pc.ondatachannel = null; pc.close(); }
  }
  /** Tes: putuskan jalur langsung seolah jaringannya hilang. */
  putuskan() { this.pc?.close(); this.pc?.onconnectionstatechange?.(new Event("x")); }
  tutup() {
    this.mati = true;
    if (this.jam) clearTimeout(this.jam);
    clearInterval(this.pantau);
    for (const f of this.lepas) f();
    this.bongkar();
    for (const t of [...(this.aliran?.getTracks() ?? []), ...(this.suara?.getTracks() ?? [])]) t.stop();
    this.aliran = this.suara = null;
    this.video.srcObject = this.dengar.srcObject = null;
    this.gambarPelan?.close();
    this.gambarPelan = null;
    this.kemas.width = this.mask.width = this.masker.width = 1;
  }
}
