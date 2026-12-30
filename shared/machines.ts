import type { Look } from "./look";
import type { Sesi, SlotId } from "./protocol";

/** Info mesin yang boleh diketahui lobby. Isi gamenya ditambahkan lewat MachineDefinition di Fase 3. */
export interface InfoMesin { id: string; name: string; tagline: string; animal: string; siap: boolean }

export const MESIN: Record<string, InfoMesin> = {
  kata: { id: "kata", name: "Adu Kata", tagline: "Susun huruf jadi kata Inggris", animal: "katak", siap: true },
  foto: { id: "foto", name: "Photobooth", tagline: "Foto berdua walau jauh", animal: "kudanil", siap: true },
  balap: { id: "balap", name: "Balapan", tagline: "Go-kart tiga lap di dalam tempurung", animal: "kura", siap: true },
  puzzle: { id: "puzzle", name: "Puzzle", tagline: "Susun bareng sampai jadi", animal: "gajah", siap: true },
};

export interface Player { slot: SlotId; name: string; look: Look }

/** Kontrak game. Lobby dan ruang tunggu hanya kenal bentuk ini, tidak pernah isi gamenya. */
export interface MachineDefinition extends InfoMesin {
  supportsSolo: boolean;
  orientation: "any" | "landscape";
  /** Petunjuknya mengikuti perangkat: keyboard di laptop, gerakan jari di HP. */
  howTo: { image: string; laptop: string; hp: string }[];
  /** Teks tombol di waiting room. */
  label: { berdua: string; sendiri: string };
  /** Pilihan bersama, misalnya peta dan tingkat bot. Digabung jadi satu nomor saat dikirim ke server. */
  opsi: KelompokOpsi[];
  /** Pilihan masing-masing, misalnya warna kart. */
  bawaan: { judul: string; warna: readonly string[]; /** Banyaknya nomor kalau isinya lebih dari warna. */ banyak?: number } | null;
  load: () => Promise<{ mount: (ctx: GameContext) => GameInstance }>;
  /** Isi ruang tunggunya. Tata letak dan tombolnya sama untuk semua mesin. */
  panggung: (o: BahanPanggung) => PanggungTunggu;
  /** Dipanggil saat permainan selesai, misalnya untuk mencatat rekor di browser ini. */
  catat?: (hasil: unknown, o: { opsi: number; nama: (id: string) => string | null }) => void;
}
export interface OrangTunggu { nama: string; look: Look; online: boolean; solo: boolean; /** Sedang memakai HP. */ hp?: boolean }
export type AksiUtama = "koin" | "sendiri" | "ajak";
export interface KeadaanTunggu {
  kamu: SlotId;
  /** Kita selalu di kiri, pasangan di kanan. */ aku: OrangTunggu;
  dia: OrangTunggu | null;
  sesi: Sesi;
  opsi: number;
  bawaan: number;
}
export interface AksiPanggung { onOpsi: (n: number) => void; onBawaan: (n: number) => void }
export interface BahanPanggung { tenang: boolean; aksi: AksiPanggung }
export interface PanggungTunggu {
  /** Dindingnya sampai ke tepi layar, di belakang panel dan tombol. */ latar: HTMLElement;
  el: HTMLElement;
  /** Panel buatan sendiri, menggantikan daftar pilihan biasa. */ panel?: HTMLElement;
  tampil(s: KeadaanTunggu): void;
  /** Tombol yang berbeda dari biasanya. `kedua` null berarti tidak ada tombol kedua. */ tombol?(s: KeadaanTunggu, ada: boolean): { utama: { teks: string; aksi: AksiUtama; mati?: boolean }; kedua: "sendiri" | "ajak" | null };
  /** Yang berdiri di kanan kalau bukan pasangan. */ lawan?(s: KeadaanTunggu): { nama: string; status: string } | null;
  tutup(): void;
}
export interface KelompokOpsi { judul: string; awal: number; pilihan: readonly { nama: string; gambar?: string; ket?: string; mati?: boolean }[] }
/** Gabungkan pilihan tiap kelompok menjadi satu nomor, dan sebaliknya. */
export const gabungOpsi = (k: readonly KelompokOpsi[], pilih: readonly number[]) => k.reduceRight((n, g, i) => n * g.pilihan.length + (pilih[i] ?? g.awal), 0);
export const pisahOpsi = (k: readonly KelompokOpsi[], n: number) => k.map((g) => { const i = n % g.pilihan.length; n = Math.floor(n / g.pilihan.length); return i; });
export interface GameContext {
  container: HTMLElement;
  mode: "berdua" | "sendiri";
  me: Player;
  partner: Player | null;
  opsi: number;
  /** Pilihan masing-masing, urut slot. */
  bawaan: readonly [number, number];
  /** Sama untuk dua pemain. */
  seed: number;
  /** Waktu server. */
  startAt: number;
  serverNow: () => number;
  send: (type: string, payload: unknown) => void;
  /** Pesan dari pasangan atau server. Hasil akhir dari server datang sebagai "hasil". */
  on: (type: string, fn: (payload: unknown, from: SlotId | null) => void) => () => void;
  /** Dipanggil saat layar hasil sudah tampil. Tombol "Main lagi" dan "Balik ke lobby" muncul setelah ini. */
  finish: (result: unknown, lain?: { /** Teks pengganti "Main lagi". */ lagi?: string }) => void;
  /** Main sendiri: ganti pilihan untuk putaran berikutnya. */ aturOpsi?: (n: number) => void;
  settings: { reducedMotion: boolean; quality: "low" | "high" };
}
export interface GameInstance {
  pause(): void;
  resume(): void;
  /** Wajib membersihkan listener, audio, kamera, dan WebGL. */
  destroy(): void;
}
