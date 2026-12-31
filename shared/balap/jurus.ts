import type { Balapan, Peserta } from "./balapan";
import type { Barang } from "./barang";
import type { Item } from "./itemTable";
import { beriBoost, DT, laju } from "./kart";
import { acakDari } from "./supir";

/** Jurus: satu kali per balapan. Empat untuk pemain, lima untuk bot. Angkanya ada di sini semua. */
export const JURUS_PEMAIN = ["telolet", "bajaj", "bekal", "karpet"] as const;
export const JURUS_BOT = { oyen: "zoomies", bebi: "bebek", joni: "seruduk", tapi: "tidur", cici: "tempel" } as const;
export type Jurus = (typeof JURUS_PEMAIN)[number] | (typeof JURUS_BOT)[keyof typeof JURUS_BOT];
export const INFO_JURUS: Record<Jurus, { nama: string; ket: string }> = {
  telolet: { nama: "Klakson Telolet", ket: "Kart di sekitar terdorong menyingkir" },
  bajaj: { nama: "Mode Bajaj", ket: "Belok sangat tajam tanpa melambat, 4 detik" },
  bekal: { nama: "Bekal Ibu", ket: "Dua slot langsung terisi item yang bagus" },
  karpet: { nama: "Karpet Terbang", ket: "Melayang 3 detik, kebal jebakan dan jalan lambat" },
  zoomies: { nama: "Zoomies", ket: "Ngebut zig-zag tanpa kendali" },
  bebek: { nama: "Barisan Anak Bebek", ket: "Menangkis satu serangan" },
  seruduk: { nama: "Seruduk", ket: "Melesat dan mendorong yang di depan" },
  tidur: { nama: "Tidur Sebentar", ket: "Merem, lalu boost panjang" },
  tempel: { nama: "Tempel Tembok", ket: "Tikungan tidak melambatkannya" },
};
export const EFEK_JURUS = {
  /** Belum boleh sebelum detik ini. */ mulaiBoleh: 5,
  telolet: { jauh: 13, dorong: 9, lama: 0.9 }, bajaj: { lama: 4, kali: 2.1 }, bekal: ["esteh", "sambal", "tudung", "cilok", "layangan"] as readonly Item[], karpet: 3,
  zoomies: { lama: 2.6, kali: 1.2 }, bebek: 8, seruduk: { lama: 1.5, kali: 1.3, jauh: 20, dorong: 8, geser: 0.8 }, tidur: { merem: 1.1, boost: 3.2, kali: 1.24 }, tempel: { lama: 4.5, kali: 1.25 },
} as const;
const E = EFEK_JURUS;
/** Lama jurusnya terlihat, dalam detik. */
export const LAMA_JURUS: Record<Jurus, number> = { telolet: 1.1, bajaj: E.bajaj.lama, bekal: 1.2, karpet: E.karpet, zoomies: E.zoomies.lama, bebek: E.bebek, seruduk: E.seruduk.lama, tidur: E.tidur.merem + E.tidur.boost, tempel: E.tempel.lama };

/** Berdampingan selama ini, lalu dua kart melesat bareng. Hanya antar pemain. */
export const GANDENG = { samping: 4.6, depan: 5.5, lama: 2, jeda: 15, kali: 1.24, boost: 1.7 } as const;

/** Korban dorongan dan arahnya: -1 ke kiri jalan, 1 ke kanan. */
export type Korban = [siapa: string, arah: number];
/**
 * Satu jurus adalah satu kabar. Yang memakai menentukan korbannya, dan tiap perangkat menggerakkan kart miliknya sendiri,
 * jadi hasilnya sama di semua layar.
 */
export type PesanJurus = { j: "jurus"; siapa: string; jurus: Jurus; w: number; ke: Korban[] } | { j: "gandeng"; siapa: string; /** Pasangan gandengannya. */ ke?: string; w: number };
/** Dua pemain yang mungkin bergandengan: sudah berapa lama berdampingan, dan kapan boleh lagi. */
interface Pasangan { a: Peserta; c: Peserta; isi: number; lagi: number; sisa: number }

export class UrusJurus {
  /** Semua pasang pemain. Berdua, isinya cuma satu. */
  readonly pasangan: Pasangan[];
  private rnd: () => number;
  /** Waktu paling cepat tiap bot memakai jurusnya. */
  private sejak = new Map<string, number>();

  constructor(private b: Balapan, private barang: Barang, seed: number) {
    this.rnd = acakDari(seed ^ 0x51ed270b);
    for (const p of b.peserta) this.sejak.set(p.id, 9 + this.rnd() * 85);
    const orang = b.peserta.filter((p) => p.manusia);
    this.pasangan = orang.flatMap((a, i) => orang.slice(i + 1).map((c) => ({ a, c, isi: 0, lagi: 6, sisa: 0 })));
  }
  get gandeng() { return this.pasangan[0] ?? { isi: 0, lagi: Infinity, sisa: 0 }; }

  boleh(p: Peserta) { return p.jurus !== null && !p.jurusSudah && p.total === null && this.b.waktu >= E.mulaiBoleh && p.kart.pusing <= 0 && p.kart.camar <= 0 && !(p.jurus === "bekal" && p.slot.length >= 2); }

  pakai(p: Peserta): boolean {
    if (!p.lokal || !this.boleh(p)) return false;
    const ke: Korban[] = [];
    if (p.jurus === "telolet") for (const q of this.b.peserta) {
      if (q === p || q.total !== null || q.kart.di.r !== p.kart.di.r || this.barang.jarak(p, q) > E.telolet.jauh) continue;
      const beda = q.kart.di.d - p.kart.di.d;
      // Yang tepat di depan minggir ke sisi yang lebih kosong.
      ke.push([q.id, (Math.abs(beda) > 0.6 ? beda : -q.kart.di.d) >= 0 ? 1 : -1]);
    }
    if (p.jurus === "seruduk") { const q = this.sasaran(p); if (q) ke.push([q.id, q.kart.di.d >= p.kart.di.d ? 1 : -1]); }
    const w = Math.round(this.b.waktu * 1000) / 1000;
    this.jalankan(p, p.jurus!, ke, 0);
    this.b.siar?.({ j: "jurus", siapa: p.id, jurus: p.jurus!, w, ke });
    return true;
  }
  private sasaran(p: Peserta): Peserta | null {
    const q = this.barang.yangDepan(p);
    return q && q.kart.di.r === p.kart.di.r && this.barang.jarak(p, q) < E.seruduk.jauh ? q : null;
  }

  /** Kabar dari perangkat lain. */
  terima(e: PesanJurus) {
    const p = this.b.peserta.find((x) => x.id === e.siapa);
    if (!p) return;
    const telat = Math.max(0, this.b.waktu - e.w);
    if (e.j === "gandeng") { const g = this.pasangan.find((x) => x.a === p && (e.ke === undefined || x.c.id === e.ke)); if (g) this.sambar(g, e.w, telat); }
    else if (!p.jurusSudah) this.jalankan(p, e.jurus, e.ke, telat);
  }

  private jalankan(p: Peserta, jurus: Jurus, ke: readonly Korban[], telat: number) {
    p.jurus = jurus;
    p.jurusSudah = true;
    p.jurusSisa = Math.max(0.3, LAMA_JURUS[jurus] - telat);
    const k = p.kart;
    if (jurus === "bebek") p.bebek = p.jurusSisa;
    if (p.lokal) switch (jurus) {
      case "bajaj": k.lincah = E.bajaj.lama; k.lincahKali = E.bajaj.kali; break;
      case "tempel": k.lincah = E.tempel.lama; k.lincahKali = E.tempel.kali; break;
      case "karpet": k.melayang = E.karpet; k.licin = k.lambat = 0; break;
      case "zoomies": beriBoost(k, E.zoomies.kali, E.zoomies.lama); break;
      case "seruduk": beriBoost(k, E.seruduk.kali, E.seruduk.lama); break;
      case "bekal": {
        p.undian = 0;
        p.undianItem = null;
        while (p.slot.length < 2) p.slot.push(E.bekal.filter((x) => !p.slot.includes(x))[Math.floor(this.rnd() * (E.bekal.length - p.slot.filter((x) => E.bekal.includes(x)).length))]!);
        p.sejakItem = 0;
        break;
      }
    }
    this.barang.catatJurus(p, { jenis: "jurus", jurus });
    for (const [id, arah] of ke) {
      const q = this.b.peserta.find((x) => x.id === id);
      if (!q) continue;
      this.barang.catatJurus(q, { jenis: "dorong", oleh: jurus, dari: p.id });
      // Yang sedang melayang tidak bisa didorong.
      if (!q.lokal || q.pasif || q.kart.camar > 0 || q.kart.melayang > 0) continue;
      const kuat = jurus === "seruduk" ? E.seruduk.dorong : E.telolet.dorong;
      Object.assign(q.kart, { geser: arah * kuat, geserSisa: E.telolet.lama, geserTunda: jurus === "seruduk" ? E.seruduk.geser : 0 });
    }
  }

  /** Dua kart pemain melesat bareng. */
  private sambar(g: Pasangan, w: number, telat: number) {
    if (w < g.lagi - GANDENG.jeda + 1) return;
    // Jedanya milik orangnya, jadi tidak bisa langsung pindah menggandeng orang lain.
    for (const x of this.pasangan) if ([x.a, x.c].some((p) => p === g.a || p === g.c)) { x.lagi = w + GANDENG.jeda; x.isi = 0; }
    g.sisa = GANDENG.boost - Math.min(0.6, telat);
    for (const p of [g.a, g.c]) {
      if (p.lokal && p.total === null) beriBoost(p.kart, GANDENG.kali, GANDENG.boost);
      this.barang.catatJurus(p, { jenis: "gandeng" });
    }
  }
  private langkahGandeng() {
    for (const g of this.pasangan) this.langkahPasangan(g);
  }
  private langkahPasangan(g: Pasangan) {
    if (g.sisa > 0) g.sisa -= DT;
    const { a, c } = g;
    const [k, m] = [a.kart, c.kart];
    const dekat = this.b.waktu > g.lagi && [a, c].every((p) => p.total === null && !p.tebak && !p.pasif && p.kart.pusing <= 0 && p.kart.camar <= 0 && laju(p.kart) > 10)
      && k.di.r === m.di.r && Math.abs(k.di.d - m.di.d) < GANDENG.samping && this.barang.jarak(a, c) < GANDENG.depan;
    g.isi = Math.max(0, Math.min(GANDENG.lama, g.isi + (dekat ? DT : -2 * DT)));
    // Pemain pertama yang memutuskan, supaya boost-nya satu kejadian untuk semua layar.
    if (g.isi < GANDENG.lama - 1e-9 || !a.lokal) return;
    const w = Math.round(this.b.waktu * 1000) / 1000;
    this.sambar(g, w, 0);
    this.b.siar?.({ j: "gandeng", siapa: a.id, ke: c.id, w });
  }

  langkah() {
    for (const p of this.b.peserta) {
      if (p.bebek > 0) p.bebek -= DT;
      if (p.jurusSisa <= 0) continue;
      const tadi = p.jurusSisa;
      p.jurusSisa -= DT;
      // Bangun dari tidur langsung melesat.
      if (p.jurus === "tidur" && p.lokal && tadi > E.tidur.boost && p.jurusSisa <= E.tidur.boost) beriBoost(p.kart, E.tidur.kali, E.tidur.boost);
    }
    this.langkahGandeng();
  }

  /** Dipanggil beberapa kali per detik untuk tiap bot. */
  putuskanBot(p: Peserta, tingkat: number) {
    if (this.b.waktu < this.sejak.get(p.id)! || !this.boleh(p)) return;
    const { barang, b } = this;
    const k = p.kart;
    const u = b.jalur.semua[k.di.r]!;
    const lurus = u.aman[k.di.i]! > b.jalur.T.kecepatanMaks * 0.95 && !k.udara;
    const belakang = barang.yangBelakang(p);
    const lap = b.lapKe(p);
    // Di akhir balapan jurusnya dipakai saja, daripada mubazir.
    const mepet = lap === b.data.lap && k.di.maju > b.jalur.panjang * 0.25;
    let ya = tingkat === 0;
    switch (p.jurus) {
      case "zoomies": ya = lurus && k.boost <= 0; break;
      case "bebek": ya ||= barang.ancaman(p) !== null || p.posisi <= 2 || mepet; break;
      case "seruduk": { const q = this.sasaran(p); ya = lurus && q !== null && barang.jarak(p, q) > 5 && barang.bolehKe(q, true); break; }
      case "tidur": ya = lurus && k.boost <= 0 && (p.posisi > 1 || mepet) && (!belakang || barang.jarak(p, belakang) > 7 || mepet); break;
      case "tempel": ya = !k.udara && u.aman[u.ke(k.di.i + 24)]! < b.jalur.T.kecepatanMaks * 0.86; break;
    }
    if (ya) this.pakai(p);
  }
}
