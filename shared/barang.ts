import { type Pid, SEMUA_PID } from "./protocol";

/** Barang yang bisa dibawa. Satu orang satu barang, dan server yang tahu siapa pemegangnya. */
export const BUNGA = ["mawar", "tulip", "matahari", "lavender", "daisy", "melati", "buket"] as const;
export type Bunga = (typeof BUNGA)[number];
export const BARANG = [...BUNGA, "minuman"] as const;
export type Barang = (typeof BARANG)[number];
export const NAMA_BARANG: Record<Barang, string> = { mawar: "Mawar merah", tulip: "Tulip merah muda", matahari: "Bunga matahari", lavender: "Lavender", daisy: "Daisy", melati: "Melati", buket: "Buket campur", minuman: "Minuman" };
/** Kalimat kecil di gerobak. */
export const KATA_BUNGA: Record<Bunga, string> = { mawar: "Yang ini klasik", tulip: "Buat yang lagi kangen", matahari: "Buat yang bikin hari cerah", lavender: "Buat yang capek hari ini", daisy: "Buat yang bikin ketawa", melati: "Wangi, kayak yang dikasih", buket: "Kalau satu nggak cukup" };
export const bunga = (b: Barang): b is Bunga => b !== "minuman";

/** Lama penerima berpikir. */
export const LAMA_TAWARAN = 8_000;
/** Jarak untuk memberi: satu setengah badan. */
export const JARAK_KASIH = 128;

export interface Tawaran { dari: Pid; ke: Pid; sampai: number }
export interface KeadaanBarang { /** Urut nomor pemain. */ pegang: (Barang | null)[]; tawaran: Tawaran[] }
export interface Pemberian { dari: Pid; ke: Pid; barang: Barang; /** Barang yang ikut bertukar. */ tukar: Barang | null }

export const barangKosong = (): KeadaanBarang => ({ pegang: SEMUA_PID.map(() => null), tawaran: [] });
const ganti = (k: KeadaanBarang, isi: Partial<Record<Pid, Barang | null>>): (Barang | null)[] => k.pegang.map((b, i) => (i in isi ? isi[i as Pid]! : b));
const tanpa = (k: KeadaanBarang, buang: (t: Tawaran) => boolean) => (k.tawaran.some(buang) ? k.tawaran.filter((t) => !buang(t)) : k.tawaran);

/** Mengambil yang baru otomatis menyimpan yang lama. */
export const ambil = (k: KeadaanBarang, p: Pid, b: Barang): KeadaanBarang => ({ pegang: ganti(k, { [p]: b }), tawaran: tanpa(k, (t) => t.dari === p) });
export const simpan = (k: KeadaanBarang, p: Pid): KeadaanBarang => (k.pegang[p] === null ? k : { pegang: ganti(k, { [p]: null }), tawaran: tanpa(k, (t) => t.dari === p) });
/** Satu orang hanya menawari satu orang pada satu waktu. */
export const kasih = (k: KeadaanBarang, dari: Pid, ke: Pid, now: number): KeadaanBarang =>
  dari === ke || k.pegang[dari] === null ? k : { ...k, tawaran: [...tanpa(k, (t) => t.dari === dari), { dari, ke, sampai: now + LAMA_TAWARAN }] };
/** Menerima tawaran yang paling dulu datang. Kalau penerima juga membawa barang, keduanya bertukar. */
export function terima(k: KeadaanBarang, ke: Pid, now: number): { k: KeadaanBarang; beri: Pemberian } | null {
  const t = k.tawaran.find((x) => x.ke === ke && x.sampai > now);
  const barang = t && k.pegang[t.dari];
  if (!t || !barang) return null;
  const tukar = k.pegang[ke] ?? null;
  return { k: { pegang: ganti(k, { [t.dari]: tukar, [ke]: barang }), tawaran: tanpa(k, (x) => x.dari === t.dari || x.dari === ke) }, beri: { dari: t.dari, ke, barang, tukar } };
}
/** Penawar atau penerima menjauh, duduk di tempat lain, atau terputus. */
export const batalkan = (k: KeadaanBarang, buang: (t: Tawaran) => boolean): KeadaanBarang => { const tawaran = tanpa(k, buang); return tawaran === k.tawaran ? k : { ...k, tawaran }; };
export const basi = (k: KeadaanBarang, now: number) => batalkan(k, (t) => t.sampai <= now);
/** Orangnya keluar dari room. */
export const lepas = (k: KeadaanBarang, p: Pid): KeadaanBarang => ({ pegang: ganti(k, { [p]: null }), tawaran: tanpa(k, (t) => t.dari === p || t.ke === p) });
