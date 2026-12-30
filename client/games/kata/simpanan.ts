import { type CatatanBelajar, catatLihat, riwayatDari } from "../../../shared/adu-kata/belajar";
import { URUT_LAWAN } from "../../../shared/adu-kata/pertarungan";

/** Buku Kata dan progres Petualangan. Semuanya di browser ini saja. */
export interface CatatanKata { arti: string; bintang: boolean; /** Kapan pertama kali dilihat. */ waktu: number }
const BUKU = "kd.kata.buku";
const JALAN = "kd.kata.petualangan";
const BELAJAR = "kd.kata.belajar";
const MAKS = 4_000;
const baca = <T,>(k: string, awal: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T | null) ?? awal; } catch { return awal; } };
const tulis = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat atau penuh */ } };

export const buku = {
  semua: () => baca<Record<string, CatatanKata>>(BUKU, {}),
  /** Catat kata yang muncul. Mengembalikan kata yang baru pertama kali kita lihat. */
  catat(kata: readonly { kata: string; arti: string }[]): Set<string> {
    const b = this.semua();
    const baru = new Set<string>();
    for (const { kata: k, arti } of kata) if (!b[k]) { b[k] = { arti, bintang: false, waktu: Date.now() }; baru.add(k); }
    const isi = Object.entries(b);
    // Yang berbintang tidak pernah dibuang.
    if (isi.length > MAKS) for (const [k] of isi.filter(([, x]) => !x.bintang).sort((x, y) => x[1].waktu - y[1].waktu).slice(0, isi.length - MAKS)) delete b[k];
    tulis(BUKU, b);
    return baru;
  },
  bintang(k: string, v: boolean) { const b = this.semua(); if (b[k]) { b[k].bintang = v; tulis(BUKU, b); } },
};
interface IsiBelajar { /** Pertarungan ke berapa sekarang. */ ke: number; kata: Record<string, CatatanBelajar> }
/** Kata yang pernah dipakai bot Naik Kelas melawan kita. Dari sini pengulangan dan Kata Curian dihitung. */
export const belajar = {
  isi: (): IsiBelajar => { const x = baca<Partial<IsiBelajar>>(BELAJAR, {}); return { ke: Number(x.ke) || 0, kata: x.kata ?? {} }; },
  /** Pertarungan baru. Mengembalikan bahan untuk botnya. */
  mulai() { const b = this.isi(); b.ke++; tulis(BELAJAR, b); return { curian: Object.keys(b.kata), riwayat: riwayatDari(b.kata, b.ke) }; },
  /** Bot memakai kata ini. Benar kalau katanya pernah muncul di pertarungan sebelumnya. */
  catat(k: string): boolean {
    const b = this.isi();
    const lama = b.kata[k];
    if (lama?.di.at(-1) === b.ke) return lama.lihat > 1;
    b.kata[k] = catatLihat(lama, b.ke, Date.now());
    tulis(BELAJAR, b);
    return lama !== undefined;
  },
};
/** Berapa lawan yang sudah dikalahkan di Petualangan, 0 sampai 6. */
export const petualangan = {
  sampai: () => Math.min(URUT_LAWAN.length, Math.max(0, Math.floor(Number(baca<number>(JALAN, 0)) || 0))),
  menang(i: number) { if (i + 1 > this.sampai()) tulis(JALAN, i + 1); },
};
