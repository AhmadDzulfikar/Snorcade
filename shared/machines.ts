import { type InfoMesin, MESIN } from "./mesin";
import type { Look } from "./look";
import type { Pid, Sesi } from "./protocol";

export { type InfoMesin, MESIN };

export interface Player { /** Nomor kursi di mesinnya. */ slot: number; name: string; look: Look; /** Nomor pemain di room, untuk warnanya. */ pid?: Pid }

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
/** Seseorang yang sedang ada di mesin ini. */
export interface OrangDuduk extends OrangTunggu { kursi: number }
export interface KeadaanTunggu {
  /** Kursi kita. */ kamu: number;
  /** Kursi pasangan, atau -1 kalau dia belum di sini. */ kursiDia: number;
  /** Orang lain yang ada di mesin ini, urut kursi. */ orang: OrangDuduk[];
  /** Tiga orang atau lebih: tampilannya berubah, dan hanya orang pertama yang menentukan pilihan bersama. */ ramai: boolean;
  /** Pilihan bersama ada di tangan kita. */ penentu: boolean;
  /** Permainan sedang berjalan tanpa kita. */ tonton: { lap: number; dari: number } | null;
  /** Sisa waktu sebelum mulai tanpa yang belum siap, dalam detik. */ sisa: () => number | null;
  /** Kita selalu di kiri, pasangan di kanan. */ aku: OrangTunggu;
  dia: OrangTunggu | null;
  sesi: Sesi;
  opsi: number;
  bawaan: number;
}
export interface AksiPanggung { onOpsi: (n: number) => void; /** Mengusulkan pilihan bersama ke penentunya. */ onUsul: (n: number) => void; onBawaan: (n: number) => void }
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
  /** Berdua: pasangannya. Lebih dari itu: pemain lain yang pertama. */ partner: Player | null;
  /** Semua yang ikut bermain termasuk kita, urut kursi. */ orang: readonly Player[];
  opsi: number;
  /** Pilihan masing-masing, urut slot. */
  bawaan: readonly number[];
  /** Sama untuk dua pemain. */
  seed: number;
  /** Waktu server. */
  startAt: number;
  serverNow: () => number;
  send: (type: string, payload: unknown) => void;
  /** Pesan dari pasangan atau server. Hasil akhir dari server datang sebagai "hasil". */
  on: (type: string, fn: (payload: unknown, from: number | null) => void) => () => void;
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
