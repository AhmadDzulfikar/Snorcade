import { CELETUKAN, type IdBot, type Kalimat, type Situasi } from "../../content/voice-lines";
import { acakDari } from "./supir";

/** Satu celetukan. `n` nomor kalimatnya, atau -1 kalau cuma bersuara hewan. */
export interface Omongan { siapa: IdBot; situasi: Situasi; n: number }
export const ATURAN_CELETUK = {
  /** Hanya yang sedekat ini dengan pemain, dalam meter. */ jauh: 25,
  peluang: { mulai: 0.8, nyalip: 0.35, disalip: 0.25, mengenai: 0.6, kena: 0.5, menang: 1, kalah: 1 } as Record<Situasi, number>,
  /** Jeda satu bot, dan jeda semua bot, dalam detik. */ satu: 20, semua: 8,
  /** Diam selama ini setelah pemain kena serangan. */ kena: 2,
  /** Kadang cukup suara hewannya. */ hewan: 0.18,
  /** Kalimat yang batal bicara lebih dari ini tidak lucu lagi. */ basi: 4.5,
} as const;
export const idBot = (id: string): id is IdBot => id in CELETUKAN;
export const kalimat = (o: Omongan): Kalimat | null => (o.n < 0 ? null : CELETUKAN[o.siapa][o.situasi][o.n] ?? null);
/** Nomor kalimat di antara semua kalimat pembicara itu, urutannya sama dengan file suaranya. */
export function nomorKalimat(o: Omongan): number {
  let n = 0;
  for (const [s, isi] of Object.entries(CELETUKAN[o.siapa])) { if (s === o.situasi) return n + o.n; n += isi.length; }
  return 0;
}

/** Memutuskan siapa yang bicara, kapan, dan kalimat yang mana. Tanpa suara dan tanpa gambar, jadi bisa dites. */
export class PengaturCeletuk {
  private lagi = new Map<IdBot, number>();
  private semua = -Infinity;
  /** Selesainya kalimat yang sedang diucapkan. */ private sampai = -Infinity;
  private riwayat = new Map<IdBot, string[]>();
  private hitung = new Map<string, number>();
  private antre: { siapa: IdBot; situasi: Situasi; saat: number; mulai: number } | null = null;
  private kenaPada = -Infinity;

  constructor(private seed: number, private lama: (o: Omongan) => number) {}

  /** Acak dari seed balapan, jadi dua layar berdua mendengar kalimat yang sama untuk kejadian yang sama. */
  private acak(siapa: IdBot, situasi: Situasi) {
    const k = `${siapa}.${situasi}`;
    const ke = this.hitung.get(k) ?? 0;
    this.hitung.set(k, ke + 1);
    let a = this.seed ^ Math.imul(ke + 1, 0x9e3779b1);
    for (let i = 0; i < k.length; i++) a = Math.imul(a ^ k.charCodeAt(i), 16777619);
    return acakDari(a);
  }
  /** Pemain kena serangan. Semua diam sebentar. */
  kena(waktu: number) { this.kenaPada = waktu; }
  /** Ada kejadian yang bisa dikomentari. Belum tentu jadi bicara. */
  picu(siapa: string, situasi: Situasi, waktu: number, tunda = 0.25) {
    if (!idBot(siapa) || this.antre || waktu < 0) return;
    const rnd = this.acak(siapa, situasi);
    if (rnd() >= ATURAN_CELETUK.peluang[situasi]) return;
    this.antre = { siapa, situasi, saat: waktu + tunda, mulai: waktu };
  }
  /** Tiap langkah. Mengembalikan omongan yang harus dimainkan sekarang. */
  langkah(o: { waktu: number; jarak: (id: string) => number; dikejar: boolean }): Omongan | null {
    const a = this.antre;
    if (!a || o.waktu < a.saat) return null;
    if (o.waktu - a.mulai > ATURAN_CELETUK.basi) { this.antre = null; return null; }
    const S = ATURAN_CELETUK;
    // Yang ini cukup ditunggu sebentar.
    if (o.dikejar || o.waktu < this.kenaPada + S.kena || o.waktu < this.sampai) return null;
    this.antre = null;
    if (o.jarak(a.siapa) > S.jauh || o.waktu < this.semua + S.semua || o.waktu < (this.lagi.get(a.siapa) ?? -Infinity)) return null;
    const hasil = this.pilih(a.siapa, a.situasi);
    this.semua = o.waktu;
    this.lagi.set(a.siapa, o.waktu + S.satu);
    this.sampai = o.waktu + this.lama(hasil);
    return hasil;
  }
  /** Kalimat berikutnya, tidak mengulang tiga yang terakhir dari bot yang sama. */
  pilih(siapa: IdBot, situasi: Situasi): Omongan {
    const rnd = this.acak(siapa, situasi);
    const lalu = this.riwayat.get(siapa) ?? [];
    if (situasi !== "mulai" && situasi !== "menang" && situasi !== "kalah" && rnd() < ATURAN_CELETUK.hewan) return { siapa, situasi, n: -1 };
    const isi = CELETUKAN[siapa][situasi].map((_k, n) => n).filter((n) => !lalu.includes(`${situasi}.${n}`));
    const n = isi.length ? isi[Math.floor(rnd() * isi.length)]! : 0;
    this.riwayat.set(siapa, [...lalu, `${situasi}.${n}`].slice(-3));
    return { siapa, situasi, n };
  }
  get bicara() { return this.sampai; }
}

export const ATURAN_SERUAN = { peluang: 0.4, jeda: 6 } as const;
/** Seruan pemain: tidak setiap kali, dan paling cepat 6 detik sekali. Gerakannya selalu ada, itu diurus gambarnya. */
export class PengaturSeruan {
  private lagi = -Infinity;
  constructor(private rnd: () => number = Math.random) {}
  /** Nomor variasi 0 sampai 2, atau null kalau diam saja. `pasti` untuk momen besar seperti menang. */
  boleh(waktu: number, pasti = false): number | null {
    if (!pasti && (waktu < this.lagi || this.rnd() >= ATURAN_SERUAN.peluang)) return null;
    this.lagi = waktu + ATURAN_SERUAN.jeda;
    return Math.floor(this.rnd() * 3);
  }
}
