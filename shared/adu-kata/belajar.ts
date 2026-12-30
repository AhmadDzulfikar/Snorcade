import type { Riwayat } from "./kosakata";

/** Satu kata sulit yang pernah dipakai bot melawan kita. Disimpan di browser saja, tidak pernah dikirim ke server. */
export interface CatatanBelajar {
  /** Di pertarungan ke berapa saja kata ini muncul, lima terakhir. */ di: number[];
  lihat: number;
  /** Kapan terakhir kali muncul. */ waktu: number;
  /** Sudah berapa kali diulang tepat waktu. */ tahap: number;
  /** Diulang mulai pertarungan ke sekian. Null kalau semua pengulangannya sudah lewat. */ ulang: number | null;
}
/** Jarak pengulangan, dalam pertarungan. */
export const JARAK = [2, 5, 12] as const;
/** Pertarungan yang masih dihitung "akhir-akhir ini". */
const DEKAT = 12;

/** Kata muncul di pertarungan `ke`. Pengulangan hanya maju kalau memang sudah waktunya. */
export function catatLihat(c: CatatanBelajar | undefined, ke: number, waktu: number): CatatanBelajar {
  if (!c) return { di: [ke], lihat: 1, waktu, tahap: 0, ulang: ke + JARAK[0] };
  const tepat = c.ulang !== null && ke >= c.ulang;
  const tahap = tepat ? c.tahap + 1 : c.tahap;
  return { di: [...c.di.filter((x) => x !== ke), ke].slice(-5), lihat: c.lihat + 1, waktu, tahap, ulang: tepat ? (tahap < JARAK.length ? ke + JARAK[tahap]! : null) : c.ulang };
}
/** Bahan untuk bot di pertarungan `ke`: kata mana yang baru saja muncul, dan mana yang waktunya diulang. */
export const riwayatDari = (kata: Readonly<Record<string, CatatanBelajar>>, ke: number): Map<string, Riwayat> =>
  new Map(Object.entries(kata).map(([k, c]) => [k, { akhir: Math.min(2, c.di.filter((x) => x < ke && ke - x <= DEKAT).length), ulang: c.ulang !== null && ke >= c.ulang }]));
