import { menangSuit, type Tangan } from "./foto";

/**
 * Hompimpa dan suit untuk tiga orang ke atas. Tanpa jam dan tanpa jaringan, jadi bisa dicoba puluhan ribu kali.
 * Hompimpa: kelompok tangan yang paling sedikit lolos. Tinggal berdua: suit. Seri terus: dipilihkan acak.
 */
export type Sisi = 0 | 1;
export const NAMA_SISI = ["Telapak", "Punggung"] as const;
export type CaraUndi = "hompimpa" | "suit";
/** Setelah seri sebanyak ini, kuda nil yang memilih. */
export const SERI_MAKS = 5;
export interface Undian { cara: CaraUndi; ronde: number; seri: number; /** Kursi yang masih ikut. */ pemain: readonly number[] }
export interface Bukaan {
  ronde: number;
  cara: CaraUndi;
  /** Kursi dan pilihannya. */ tangan: [kursi: number, pilihan: number][];
  /** Yang lanjut. Kosong berarti seri. */ lolos: number[];
  menang: number | null;
  /** Yang kalah di suit penentuan. */ kedua: number | null;
  /** Kuda nil yang memilih, karena serinya sudah terlalu lama. */ acak: boolean;
}
export const undianBaru = (pemain: readonly number[], ronde = 1): Undian => ({ cara: pemain.length === 2 ? "suit" : "hompimpa", ronde, seri: 0, pemain: [...pemain] });
/** Banyaknya pilihan tangan: telapak dan punggung, atau batu, gunting, kertas. */
export const banyakPilihan = (c: CaraUndi) => (c === "suit" ? 3 : 2);

/** Kelompok yang paling sedikit, atau null kalau sama banyak atau semuanya sama. */
export function lolosHompimpa(tangan: readonly (readonly [number, number])[]): number[] | null {
  const [a, b] = [0, 1].map((s) => tangan.filter(([, x]) => x === s).map(([k]) => k)) as [number[], number[]];
  return !a.length || !b.length || a.length === b.length ? null : a.length < b.length ? a : b;
}
/** Semua tangan dibuka bersamaan. */
export function bukaUndian(u: Undian, pilihan: ReadonlyMap<number, number>, acak: () => number): { bukaan: Bukaan; lanjut: Undian | null } {
  const tangan = u.pemain.map((k): [number, number] => [k, pilihan.get(k) ?? Math.floor(acak() * banyakPilihan(u.cara))]);
  const dasar = { ronde: u.ronde, cara: u.cara, tangan };
  let lolos: number[] | null;
  if (u.cara === "suit") {
    const m = menangSuit(tangan[0]![1] as Tangan, tangan[1]![1] as Tangan);
    lolos = m === null ? null : [u.pemain[m]!];
  } else lolos = lolosHompimpa(tangan);
  if (!lolos) {
    if (u.seri + 1 < SERI_MAKS) return { bukaan: { ...dasar, lolos: [], menang: null, kedua: null, acak: false }, lanjut: { ...u, ronde: u.ronde + 1, seri: u.seri + 1 } };
    const menang = u.pemain[Math.floor(acak() * u.pemain.length)]!;
    return { bukaan: { ...dasar, lolos: [menang], menang, kedua: u.cara === "suit" ? u.pemain.find((k) => k !== menang)! : null, acak: true }, lanjut: null };
  }
  if (lolos.length === 1) return { bukaan: { ...dasar, lolos, menang: lolos[0]!, kedua: u.cara === "suit" ? u.pemain.find((k) => k !== lolos[0])! : null, acak: false }, lanjut: null };
  return { bukaan: { ...dasar, lolos, menang: null, kedua: null, acak: false }, lanjut: undianBaru(lolos, u.ronde + 1) };
}
/** Ada yang keluar atau bilang "Terserah kalian". Null kalau yang tersisa tinggal satu orang. */
export function tinggalkanUndian(u: Undian, kursi: number): Undian | null {
  const pemain = u.pemain.filter((k) => k !== kursi);
  return pemain.length === u.pemain.length ? u : pemain.length < 2 ? null : { ...u, pemain, cara: pemain.length === 2 ? "suit" : "hompimpa" };
}
