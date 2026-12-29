import { URUT_LAWAN } from "../../../shared/adu-kata/pertarungan";

/** Buku Kata dan progres Petualangan. Semuanya di browser ini saja. */
export interface CatatanKata { arti: string; bintang: boolean; /** Kapan pertama kali dilihat. */ waktu: number }
const BUKU = "kd.kata.buku";
const JALAN = "kd.kata.petualangan";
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
/** Berapa lawan yang sudah dikalahkan di Petualangan, 0 sampai 6. */
export const petualangan = {
  sampai: () => Math.min(URUT_LAWAN.length, Math.max(0, Math.floor(Number(baca<number>(JALAN, 0)) || 0))),
  menang(i: number) { if (i + 1 > this.sampai()) tulis(JALAN, i + 1); },
};
