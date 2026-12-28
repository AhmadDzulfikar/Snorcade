export type MasalahKamera = "ditolak" | "dipakai" | "tidak-ada" | "dicabut" | "tidak-didukung" | "lain";
export class GagalKamera extends Error { constructor(readonly jenis: MasalahKamera) { super(jenis); } }

const jenisGagal = (e: unknown): MasalahKamera => {
  const n = e instanceof DOMException ? e.name : "";
  if (n === "NotAllowedError" || n === "SecurityError") return "ditolak";
  if (n === "NotReadableError" || n === "AbortError") return "dipakai";
  if (n === "NotFoundError" || n === "OverconstrainedError") return "tidak-ada";
  return "lain";
};

/** Satu kamera. Mati sampai `buka` dipanggil, dan benar-benar berhenti saat `tutup`. */
export class Kamera {
  readonly video = document.createElement("video");
  private aliran: MediaStream | null = null;
  private giliran = 0;
  id: string | null = null;
  onHilang: ((m: MasalahKamera) => void) | null = null;
  onDaftar: (() => void) | null = null;
  constructor() {
    this.video.muted = true;
    this.video.playsInline = true;
    navigator.mediaDevices?.addEventListener?.("devicechange", this.berubah);
  }
  private berubah = () => this.onDaftar?.();
  get hidup() { return this.aliran?.getVideoTracks()[0]?.readyState === "live"; }
  get lebar() { return this.video.videoWidth; }
  get tinggi() { return this.video.videoHeight; }

  async buka(id: string | null = this.id) {
    if (!navigator.mediaDevices?.getUserMedia) throw new GagalKamera("tidak-didukung");
    const g = ++this.giliran;
    this.matikan();
    const minta = (video: MediaTrackConstraints) => navigator.mediaDevices.getUserMedia({ video, audio: false });
    const ukuran = { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } };
    let a: MediaStream;
    try {
      a = await minta(id ? { ...ukuran, deviceId: { exact: id } } : { ...ukuran, facingMode: "user" });
    } catch (e) {
      const j = jenisGagal(e);
      // Kamera yang diingat sudah tidak ada: pakai kamera lain yang tersedia.
      if (!id || j !== "tidak-ada") throw new GagalKamera(j);
      try { a = await minta(ukuran); } catch (x) { throw new GagalKamera(jenisGagal(x)); }
    }
    if (g !== this.giliran) { for (const t of a.getTracks()) t.stop(); return; }
    const jalur = a.getVideoTracks()[0]!;
    this.aliran = a;
    this.id = jalur.getSettings().deviceId ?? id;
    jalur.addEventListener("ended", () => { if (this.aliran === a) { this.matikan(); this.onHilang?.("dicabut"); } });
    this.video.srcObject = a;
    await this.video.play().catch(() => {});
    if (!this.video.videoWidth) await new Promise<void>((ok) => { const f = () => { this.video.removeEventListener("loadeddata", f); ok(); }; this.video.addEventListener("loadeddata", f); setTimeout(f, 4000); });
  }
  async daftar(): Promise<{ id: string; nama: string }[]> {
    try { return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "videoinput" && d.deviceId).map((d, i) => ({ id: d.deviceId, nama: d.label.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)$/i, "") || `Kamera ${i + 1}` })); } catch { return []; }
  }
  /** Matikan kamera sepenuhnya. Lampu kameranya ikut mati. */
  matikan() {
    for (const t of this.aliran?.getTracks() ?? []) t.stop();
    this.aliran = null;
    this.video.srcObject = null;
  }
  tutup() {
    this.giliran++;
    this.matikan();
    this.onHilang = this.onDaftar = null;
    navigator.mediaDevices?.removeEventListener?.("devicechange", this.berubah);
  }
}

/** Cara memperbaiki tiap masalah, untuk Chrome dan Safari. */
export function bantuan(m: MasalahKamera): { judul: string; langkah: string[]; tombol: string } {
  const ua = navigator.userAgent;
  const safari = /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
  const mac = /Mac/.test(ua);
  switch (m) {
    case "ditolak": return {
      judul: "Kameranya belum diizinkan", tombol: "Coba lagi",
      langkah: safari
        ? ["Di menu atas, buka Safari, lalu Settings for This Website", "Di bagian Camera, pilih Allow", "Balik ke sini dan tekan Coba lagi"]
        : ["Klik ikon di sebelah kiri alamat website", "Nyalakan Kamera", ...(mac ? ["Masih gagal? Buka System Settings, Privacy & Security, Camera, lalu nyalakan Chrome"] : ["Masih gagal? Buka Settings Windows, Privacy & security, Camera, lalu nyalakan akses kamera"])],
    };
    case "dipakai": return { judul: "Kameranya lagi dipakai app lain", tombol: "Coba lagi", langkah: ["Tutup Zoom, Meet, Teams, OBS, atau tab lain yang memakai kamera", "Kalau masih sama, cabut lalu colok lagi kameranya, atau restart browser"] };
    case "tidak-ada": return { judul: "Kameranya tidak ketemu", tombol: "Cari lagi", langkah: ["Colok webcam, atau buka penutup kamera laptop", ...(mac ? ["Pastikan laptopnya tidak tertutup"] : ["Cek tombol atau saklar kamera di keyboard laptop"])] };
    case "dicabut": return { judul: "Kameranya kecabut", tombol: "Sambung lagi", langkah: ["Colok lagi kameranya, atau pilih kamera lain", "Foto yang sudah jadi tetap aman"] };
    case "tidak-didukung": return { judul: "Browser ini belum bisa", tombol: "Coba lagi", langkah: ["Pakai Chrome atau Safari versi terbaru", "Pastikan alamatnya diawali https"] };
    default: return { judul: "Kameranya gagal nyala", tombol: "Coba lagi", langkah: ["Tutup app lain yang memakai kamera", "Muat ulang halaman ini"] };
  }
}
