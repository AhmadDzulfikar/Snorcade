import { NAIK_KELAS } from "./balance";
import type { Acak, Ubin } from "./papan";
import { type IdLawan, type Keadaan, type Kiriman, nilai, type Niat, niat } from "./pertarungan";
import { type Pencari, susun } from "./solver";

/** Level CEFR. Hanya untuk kata yang ada di daftar. Kata lain tidak pernah diberi level karangan. */
export type Level = "B1" | "B2" | "C1" | "C2";
export const LEVEL: readonly Level[] = ["B1", "B2", "C1", "C2"];
export interface KataSulit {
  kata: string; level: Level;
  /** Levelnya perkiraan, karena tidak ada di daftar CEFR mana pun. */ kira: boolean;
  arti: string; contoh: string; artiContoh: string;
  /** Suku kata yang ditekan ditulis huruf besar. Kosong kalau tidak ada di kamus pengucapan. */ baca: string;
  tema: IdLawan | null;
}
/** Daftar kosakata sulit di memori. Satu baris per kata, dipisah tab. Sesudah baris "#" ada kata biasa yang artinya sudah ditulis sendiri. */
export class Kosakata {
  private peta = new Map<string, KataSulit>();
  readonly jumlah: Record<Level, number> = { B1: 0, B2: 0, C1: 0, C2: 0 };
  /** Kata biasa yang artinya sudah diperiksa. Tidak punya level. */ readonly biasa: readonly string[];
  constructor(teks: string) {
    const [sulit, biasa = ""] = teks.split("\n#\n");
    this.biasa = biasa ? biasa.split(" ") : [];
    for (const b of sulit!.split("\n")) {
      const [kata, level, arti, contoh, artiContoh, baca = "", tema = ""] = b.split("\t");
      if (!kata || !level || !arti) continue;
      const lv = level.slice(0, 2) as Level;
      this.peta.set(kata, { kata, level: lv, kira: level.endsWith("?"), arti, contoh: contoh!, artiContoh: artiContoh!, baca, tema: (tema || null) as IdLawan | null });
      this.jumlah[lv]++;
    }
  }
  cari(k: string) { return this.peta.get(k) ?? null; }
  semua() { return [...this.peta.values()]; }
  /** Semua kata yang boleh dipakai bot. */
  diperiksa() { return [...this.peta.keys(), ...this.biasa]; }
}
/** Yang diketahui tentang kata yang pernah muncul, dari catatan belajar di browser. */
export interface Riwayat { /** Berapa kali muncul akhir-akhir ini. */ akhir: number; /** Sudah waktunya diulang. */ ulang: boolean }

/**
 * Pilihan kata bot "Naik Kelas". Panjang kata menentukan sakitnya, level kata menentukan pelajarannya, dan keduanya diatur terpisah.
 * Calonnya kata dari daftar sulit, ditambah kata biasa yang artinya sudah ditulis sendiri. Kata biasa dihitung setingkat B1, tapi tidak diberi label.
 */
export function kataNaikKelas(c: Pencari, kos: Kosakata, k: Keadaan, i: number, tingkat: 0 | 1 | 2, r: Acak, riwayat: ReadonlyMap<string, Riwayat> = new Map()): Kiriman | null {
  const p = k.pemain[i]!;
  const t = NAIK_KELAS.tingkat[tingkat];
  const n: Niat | null = niat(p.lawan, k.ronde);
  const kali = n === "bangun" ? NAIK_KELAS.bangun : 1;
  const [bawah, atas] = [t.rusak[0] * kali, (t.rusak[1] + (r() < t.mujur ? 3 : 0)) * kali];
  type Calon = { x: Kiriman; kata: string; rusak: number; lv: number; sulit: KataSulit | null };
  let calon: Calon[] = [];
  for (const kata of c.diperiksa(p.papan as Ubin[], p.dipakai)) {
    const x = susun(kata, p.papan);
    if (!x) continue;
    const sulit = kos.cari(kata);
    calon.push({ x, kata, rusak: nilai(k, i, x).total, lv: sulit ? LEVEL.indexOf(sulit.level) : 0, sulit });
  }
  if (!calon.length) return null;
  // Profesor Uhu hanya memakai C1 dan C2, selama ada.
  if (p.lawan === "uhu") { const pintar = calon.filter((x) => x.lv >= 2); if (pintar.length) calon = pintar; }
  const undi = r() * 100;
  let jumlah = 0;
  const mau = Math.max(0, t.jatah.findIndex((x) => (jumlah += x) > undi));
  // Kata yang bisa mengakhiri pertarungan tidak selalu diambil.
  const musuh = k.sisi[k.sisi[0].anggota.includes(i) ? 1 : 0].darah;
  const tamat = calon.filter((x) => x.rusak * (n === "bangun" ? 3 : 1) >= musuh);
  const habisi = tamat.length > 0 && r() < t.habisi;
  if (habisi) calon = tamat; else if (tamat.length && tamat.length < calon.length) calon = calon.filter((x) => !tamat.includes(x));
  let pilihan = habisi ? calon : calon.filter((x) => x.rusak >= bawah && x.rusak <= atas);
  const jarak = (x: Calon) => Math.max(bawah - x.rusak, x.rusak - atas, 0);
  if (!pilihan.length) pilihan = [...calon].sort((a, b) => jarak(a) - jarak(b) || b.lv - a.lv).slice(0, 6);
  const nilaiKata = (x: Calon) => {
    const w = riwayat.get(x.kata);
    return Math.min(1, Math.max(0, (x.rusak - bawah) / (atas - bawah))) + (0.9 * x.lv) / 3 + (x.lv === mau ? 0.8 : 0) - 0.25 * Math.abs(x.lv - mau)
      - 0.5 * Math.min(2, w?.akhir ?? 0) + (w?.ulang ? 0.7 : 0) + (x.sulit?.tema && x.sulit.tema === p.lawan ? 0.3 : 0);
  };
  // Lima teratas diundi berbobot, supaya tidak kaku dan tidak selalu sempurna.
  const atasnya = pilihan.map((x) => ({ x, n: nilaiKata(x) + r() * 1e-6 })).sort((a, b) => b.n - a.n).slice(0, 5);
  let u = r() * atasnya.reduce((a, _, j) => a + 5 - j, 0);
  return atasnya.find((_, j) => (u -= 5 - j) <= 0)!.x.x;
}
