import type { Balapan, Peserta } from "./balapan";
import { EFEK_ITEM as E, INFO_ITEM, type Item, undiItem } from "./itemTable";
import { type Jurus, type PesanJurus, UrusJurus } from "./jurus";
import { beriBoost, DT, laju, lontarkan, perlambat, tinggiSirip } from "./kart";
import type { Medan } from "./lintasan";
import { acakDari } from "./supir";

export interface Kotak { r: number; s: number; d: number; x: number; y: number; z: number; /** Muncul lagi pada waktu ini. */ lagi: number }
/** Benda di jalan. Klepon dan cilok bergerak, boba dan kerupuk diam. */
export interface Benda {
  id: number;
  jenis: "klepon" | "cilok" | "boba" | "kerupuk";
  pemilik: string;
  target: string | null;
  r: number;
  s: number;
  d: number;
  vs: number;
  vd: number;
  pantul: number;
  lahir: number;
  mati: number;
  x: number;
  y: number;
  z: number;
}
export type Serangan = Item | "kelapa";
export type KejadianItem = { x: number; y: number; z: number; siapa: string } & (
  | { jenis: "ambil" } | { jenis: "dapat"; item: Item } | { jenis: "pakai"; item: Item } | { jenis: "kena"; oleh: Serangan; dari: string | null } | { jenis: "tangkis"; oleh: Serangan; dari: string | null } | { jenis: "pecah"; oleh: "kerupuk" | "klepon" | "cilok" } | { jenis: "ayam" } | { jenis: "geiser" } | KejadianJurus);
export type KejadianJurus = { jenis: "jurus"; jurus: Jurus } | { jenis: "dorong"; oleh: Jurus; dari: string } | { jenis: "gandeng" };

/** Benda yang dilempar, dalam angka saja: id, ruas, s, d, vs, vd, sisa pantul, dan waktu habisnya. */
export type BendaKirim = [number, number, number, number, number, number, number, number];
/**
 * Kabar item antar perangkat. Yang mengirim selalu perangkat yang menghitung `siapa`:
 * pelempar mengabarkan lemparannya, korban mengabarkan kena atau tidaknya.
 */
export type PesanItem =
  | { j: "ambil"; siapa: string; n: number; w: number }
  | { j: "pakai"; siapa: string; item: Item; w: number; ke: string | null; b: BendaKirim | null }
  | { j: "kena"; siapa: string; oleh: Serangan; dari: string | null; tahan: boolean }
  | { j: "habis"; siapa: string; id: number }
  | { j: "ayam"; siapa: string; n: number; ke: number; w: number }
  | PesanJurus;
/** Perubahan pulau: tandanya muncul sekian detik sebelumnya, lalu air dan siripnya naik selama ini. */
export const BABAK = { tanda: 3, air: 4, sirip: 1.8 } as const;
const bulat = (n: number) => Math.round(n * 1000) / 1000;

/** Item, jebakan, dan rintangan yang mengikuti waktu balapan. Semua keacakan berasal dari seed. */
export class Barang {
  readonly kotak: Kotak[];
  readonly benda: Benda[] = [];
  awan: { target: string; sisa: number } | null = null;
  readonly tali: { dari: string; ke: string; sisa: number }[] = [];
  readonly kejadian: KejadianItem[] = [];
  /** Detik mulainya perubahan lap 2 dan lap 3, null selama belum ada yang sampai di sana. */
  readonly jadwal: [number | null, number | null] = [null, null];
  /** Mode berdua: jadwalnya datang dari server, supaya berubah bersamaan di dua layar. */
  jadwalLuar = false;
  readonly jurus: UrusJurus;
  /** Bit ruas yang bisa terendam. */
  private bitRendam: number;
  private rnd: () => number;
  /** Nomor benda. Di mode berdua tiap perangkat memakai nomor ganjil atau genap, supaya tidak bertabrakan. */
  nomor = 0;
  lompatNomor = 1;
  private antre: KejadianItem[] = [];
  private seranganBot = 0;
  private kePemain = 0;
  private terakhirKePemain = new Map<string, number>();
  private kenaKelapa = new Map<number, number>();
  /** Nomor rombongan ayam yang sudah kabur di tiap tempat. */
  readonly kabur = new Map<number, { ke: number; saat: number }>();

  constructor(private b: Balapan, seed: number) {
    this.rnd = acakDari(seed ^ 0x9e3779b9);
    const j = b.jalur;
    const rendam = j.cabang.find((c) => c.id === b.data.babak?.rendam);
    this.bitRendam = rendam ? 1 << rendam.ruas.nomor : 0;
    this.jurus = new UrusJurus(b, this, seed);
    this.kotak = b.data.kotak.flatMap((k) => {
      const ruas = k.ruas ? j.cabang.find((c) => c.id === k.ruas)!.ruas : j;
      return k.geser.map((d) => { const p = ruas.titik(k.di, d); return { r: ruas.nomor, s: k.di, d, x: p.x, y: p.y, z: p.z, lagi: 0 }; });
    });
  }

  /** Dipanggil di awal langkah balapan, sebelum ada yang memakai item, supaya kejadiannya tidak ikut terhapus. */
  mulaiLangkah() {
    this.kejadian.length = 0;
    this.kejadian.push(...this.antre.splice(0));
  }
  langkah() {
    const { b } = this;
    if (b.waktu < 0) return;
    this.babak();
    for (const p of b.peserta) {
      if (!p.lokal || p.total !== null) continue;
      if (!p.pasif) this.ambil(p);
      if (p.undian > 0) {
        p.undian -= DT;
        if (p.undian <= 0 && p.undianItem) { p.slot.push(p.undianItem); this.catat(p, { jenis: "dapat", item: p.undianItem }); p.undianItem = null; p.sejakItem = 0; }
      }
      if (p.slot.length) p.sejakItem += DT;
      if (p.tudung > 0) p.tudung -= DT;
      if (!p.pasif) this.unsur(p);
    }
    this.gerak();
    this.pengaruh();
    this.jurus.langkah();
  }

  // ---- Pulau yang berubah ----

  /** 1 laut surut, 2 air naik dan geiser menyembur, 3 kura-kura bangun dan siripnya terangkat. */
  get fase(): 1 | 2 | 3 { const { waktu } = this.b; return waktu >= (this.jadwal[1] ?? Infinity) ? 3 : waktu >= (this.jadwal[0] ?? Infinity) ? 2 : 1; }
  /** Perubahan yang sebentar lagi terjadi, selama tandanya tampil. */
  tanda(): { ke: 2 | 3; sisa: number } | null {
    for (const n of [1, 0] as const) { const s = (this.jadwal[n] ?? Infinity) - this.b.waktu; if (s > 0 && s <= BABAK.tanda + 1e-6) return { ke: (n + 2) as 2 | 3, sisa: s }; }
    return null;
  }
  /** 0 surut sampai 1 pasang. */
  air() { return Math.min(1, Math.max(0, (this.b.waktu - (this.jadwal[0] ?? Infinity)) / BABAK.air)); }
  /** 0 rebah sampai 1 terangkat. */
  sirip() { const f = Math.min(1, Math.max(0, (this.b.waktu - (this.jadwal[1] ?? Infinity)) / BABAK.sirip)); return f * f * (3 - 2 * f); }
  /** Cabang yang tertutup. Bot sudah berhenti memilihnya sejak tandanya muncul. */
  tertutup(id: string, bot = false) { return this.b.data.babak?.rendam === id && this.b.waktu >= (this.jadwal[0] ?? Infinity) - (bot ? BABAK.tanda : 0); }
  private babak() {
    const { b } = this;
    if (!b.data.babak) return;
    if (!this.jadwalLuar) {
      const lap = Math.max(...b.peserta.map((p) => b.lapKe(p)));
      for (const n of [0, 1] as const) if (lap >= n + 2) this.jadwal[n] ??= b.waktu + BABAK.tanda;
    }
    const larang = this.fase >= 2 ? this.bitRendam : 0;
    const sirip = this.sirip();
    for (const p of b.peserta) { p.kart.larang = larang; p.kart.sirip = sirip; }
  }

  catatJurus(p: Peserta, e: KejadianJurus) { this.kejadian.push({ ...e, siapa: p.id, x: p.kart.x, y: p.kart.y, z: p.kart.z }); }

  private catat(p: Peserta, e: { jenis: "ambil" } | { jenis: "dapat"; item: Item } | { jenis: "pakai"; item: Item } | { jenis: "kena"; oleh: Serangan; dari: string | null } | { jenis: "tangkis"; oleh: Serangan; dari: string | null } | { jenis: "ayam" } | { jenis: "geiser" }) {
    this.kejadian.push({ ...e, siapa: p.id, x: p.kart.x, y: p.kart.y, z: p.kart.z });
  }
  private cari(id: string | null) { return this.b.peserta.find((p) => p.id === id) ?? null; }

  private ambil(p: Peserta) {
    const k = p.kart;
    if (p.slot.length + (p.undianItem ? 1 : 0) >= 2 || k.camar > 0) return;
    for (const [n, o] of this.kotak.entries()) {
      if (o.r !== k.di.r || this.b.waktu < o.lagi || Math.abs(o.s - k.di.s) > 1.6 || Math.abs(o.d - k.di.d) > 1.35 || k.y - o.y > 2.6) continue;
      o.lagi = this.b.waktu + E.kotakMuncul;
      p.undian = E.undian;
      p.undianItem = undiItem(p.posisi, this.rnd());
      this.catat(p, { jenis: "ambil" });
      this.b.siar?.({ j: "ambil", siapa: p.id, n, w: bulat(this.b.waktu) });
      return;
    }
  }

  /** Pakai item di slot pertama. `belakang` melempar klepon ke belakang. */
  pakai(p: Peserta, belakang = false): boolean {
    const k = p.kart;
    const { b } = this;
    if (!p.slot.length || b.waktu < E.mulaiBoleh || k.pusing > 0 || k.camar > 0 || p.total !== null) return false;
    const item = p.slot.shift()!;
    p.sejakItem = 0;
    const depan = this.yangDepan(p);
    let ke: string | null = null;
    let kirim: BendaKirim | null = null;
    const taruh = (jenis: Benda["jenis"], ds: number, o: Partial<Benda> = {}) => {
      const s = k.di.s + ds;
      this.benda.push({ id: (this.nomor += this.lompatNomor), jenis, pemilik: p.id, target: null, r: k.di.r, s, d: k.di.d, vs: 0, vd: 0, pantul: 0, lahir: b.waktu, mati: b.waktu + 20, x: k.x, y: k.y, z: k.z, ...o });
      const baru = this.benda.at(-1)!;
      this.letakkan(baru);
      ke = baru.target;
      kirim = [baru.id, baru.r, bulat(baru.s), bulat(baru.d), bulat(baru.vs), bulat(baru.vd), baru.pantul, bulat(baru.mati)];
    };
    switch (item) {
      case "esteh": beriBoost(k, E.esteh.kali, E.esteh.lama); break;
      case "sambal": beriBoost(k, E.sambal.kali, E.sambal.lama); k.kaku = E.sambal.lama; p.sambal = E.sambal.lama; break;
      case "tudung": p.tudung = E.tudung; break;
      case "klepon": {
        const u = b.jalur.semua[k.di.r]!;
        const beda = Math.atan2(u.tz[k.di.i]!, u.tx[k.di.i]!) - k.arah;
        const v = belakang ? -26 : Math.max(E.klepon.laju, laju(k) + 9);
        taruh("klepon", belakang ? -2.4 : 2.6, { vs: v * Math.cos(beda), vd: -v * Math.sin(beda), pantul: E.klepon.pantul, mati: b.waktu + E.klepon.umur });
        break;
      }
      case "cilok": taruh("cilok", 2.4, { vs: E.cilok.laju, target: depan?.id ?? null, mati: b.waktu + E.cilok.umur }); break;
      case "boba": taruh("boba", -2.9, { mati: b.waktu + E.boba.umur }); break;
      case "kerupuk": taruh("kerupuk", -3.6, { mati: b.waktu + E.kerupuk.umur }); break;
      case "awan": { const t = b.peserta.find((q) => q.posisi === (p.posisi === 1 ? 2 : 1) && q.total === null); if (t) { ke = t.id; if (!t.lokal || this.boleh(t, "awan", p.id)) this.awan = { target: t.id, sisa: E.awan }; } break; }
      case "layangan": if (depan && this.jarak(p, depan) < E.layangan.jauh) { ke = depan.id; this.tali.push({ dari: p.id, ke: depan.id, sisa: E.layangan.lama }); } else beriBoost(k, 1.15, 1); break;
    }
    this.catat(p, { jenis: "pakai", item });
    b.siar?.({ j: "pakai", siapa: p.id, item, w: bulat(b.waktu), ke, b: kirim });
    return true;
  }

  /** Kabar item dari perangkat lain. Kejadiannya lewat antrean, supaya tampil di langkah berikutnya. */
  terima(e: PesanItem) {
    const awal = this.kejadian.length;
    this.terapkanKabar(e);
    // Yang langsung kena saat kabarnya datang juga harus tampil, jadi ikut antrean.
    this.antre.push(...this.kejadian.splice(awal));
  }
  private terapkanKabar(e: PesanItem) {
    const p = this.cari(e.siapa);
    if (!p) return;
    if (e.j === "jurus" || e.j === "gandeng") return this.jurus.terima(e);
    const di = { siapa: p.id, x: p.kart.x, y: p.kart.y, z: p.kart.z };
    switch (e.j) {
      case "ambil": {
        const o = this.kotak[e.n];
        if (!o) return;
        o.lagi = Math.max(o.lagi, e.w + E.kotakMuncul);
        this.antre.push({ jenis: "ambil", siapa: p.id, x: o.x, y: o.y, z: o.z });
        break;
      }
      case "pakai": {
        this.antre.push({ jenis: "pakai", item: e.item, ...di });
        if (e.item === "awan") { const t = this.cari(e.ke); if (t && (!t.lokal || (!t.pasif && this.boleh(t, "awan", p.id)))) this.awan = { target: t.id, sisa: E.awan }; }
        if (e.item === "layangan" && this.cari(e.ke)) this.tali.push({ dari: p.id, ke: e.ke!, sisa: E.layangan.lama });
        if (!e.b || (e.item !== "klepon" && e.item !== "cilok" && e.item !== "boba" && e.item !== "kerupuk")) return;
        const [id, r, s, d, vs, vd, pantul, mati] = e.b;
        if (!this.b.jalur.semua[r] || this.benda.some((x) => x.id === id)) return;
        const o: Benda = { id, jenis: e.item, pemilik: p.id, target: e.ke, r, s, d, vs, vd, pantul, lahir: e.w, mati, x: 0, y: p.kart.y, z: 0 };
        this.letakkan(o);
        this.benda.push(o);
        // Kabarnya butuh waktu di jalan, jadi bendanya dimajukan ke tempatnya yang sekarang.
        const telat = o.vs === 0 ? 0 : Math.min(180, Math.round((this.b.waktu - e.w) / DT));
        for (let i = 0; i < telat; i++) if (this.langkahBenda(o)) { this.benda.splice(this.benda.indexOf(o), 1); break; }
        break;
      }
      case "kena":
        this.antre.push({ jenis: e.tahan ? "tangkis" : "kena", oleh: e.oleh, dari: e.dari, ...di });
        if (e.tahan) p.bebek = 0;
        if (e.tahan && e.oleh === "awan" && this.awan?.target === p.id) this.awan = null;
        break;
      case "habis": {
        const n = this.benda.findIndex((x) => x.id === e.id);
        const o = this.benda[n];
        if (!o) return;
        this.benda.splice(n, 1);
        if (o.jenis !== "boba") this.antre.push({ jenis: "pecah", oleh: o.jenis, siapa: p.id, x: o.x, y: o.y, z: o.z });
        break;
      }
      case "ayam":
        this.kabur.set(e.n, { ke: e.ke, saat: e.w });
        this.antre.push({ jenis: "ayam", ...di });
    }
  }
  /** Server bilang kotaknya sudah diambil orang lain. Benar kalau undiannya sempat dibatalkan. */
  tolakAmbil(n: number, siapa: string, lagi: number): boolean {
    const o = this.kotak[n];
    if (o) o.lagi = lagi;
    const p = this.cari(siapa);
    if (!p?.undianItem) return false;
    p.undianItem = null;
    p.undian = 0;
    return true;
  }

  yangDepan(p: Peserta) { return this.b.peserta.find((q) => q.posisi === p.posisi - 1 && q.total === null) ?? null; }
  yangBelakang(p: Peserta) { return this.b.peserta.find((q) => q.posisi === p.posisi + 1 && q.total === null) ?? null; }
  jarak(a: Peserta, b: Peserta) { return Math.abs(this.b.tempuh(a) - this.b.tempuh(b)); }
  /** Ada yang sedang mengejar peserta ini? Dipakai untuk peringatan di layar dan keputusan bot. */
  ancaman(p: Peserta): "klepon" | "cilok" | null { return this.pengancam(p)?.jenis as "klepon" | "cilok" | undefined ?? null; }
  /** Benda yang mengejar, untuk arah dan jaraknya. */
  pengancam(p: Peserta): Benda | null {
    const L = this.b.jalur.panjang;
    for (const o of this.benda) {
      if (o.pemilik === p.id && o.jenis !== "klepon") continue;
      if (o.jenis === "cilok" && o.target === p.id) return o;
      if (o.jenis === "klepon" && o.r === p.kart.di.r && this.b.waktu - o.lahir > 0.25) { const di = (((p.kart.di.s - o.s) % L) + L) % L; if (o.vs > 0 && di < 38 && Math.abs(o.d - p.kart.di.d) < 3.5) return o; }
    }
    return null;
  }

  /** Cek perlindungan dan kekebalan. Mengembalikan true kalau serangan boleh mengenai. */
  private boleh(p: Peserta, oleh: Serangan, dari: string | null): boolean {
    const k = p.kart;
    if (k.kebal > 0 || k.camar > 0 || p.total !== null) return false;
    this.b.siar?.({ j: "kena", siapa: p.id, oleh, dari, tahan: p.tudung > 0 || p.bebek > 0 });
    if (p.tudung > 0 || p.bebek > 0) { if (p.tudung > 0) p.tudung = 0; else p.bebek = 0; k.kebal = 0.6; this.catat(p, { jenis: "tangkis", oleh, dari }); return false; }
    this.catat(p, { jenis: "kena", oleh, dari });
    p.kena++;
    // Kekebalan diberikan di satu tempat ini, jadi tidak ada serangan yang bisa beruntun.
    k.kebal = E.kebal + 0.05;
    return true;
  }
  private serang(p: Peserta, oleh: Serangan, dari: string | null, pusing: number = E.pusing) {
    if (!this.boleh(p, oleh, dari)) return;
    const k = p.kart;
    k.pusing = pusing;
    k.kebal = pusing + E.kebal;
    k.drift = k.isiDrift = k.boost = k.kaku = 0;
    p.sambal = 0;
    k.vx *= 0.62;
    k.vz *= 0.62;
  }

  private letakkan(o: Benda) {
    const j = this.b.jalur;
    const u = j.semua[o.r]!;
    if (u.tutup) o.s = ((o.s % u.panjang) + u.panjang) % u.panjang;
    const p = u.titik(o.s, o.d);
    o.x = p.x;
    o.z = p.z;
    // Di atas celah, benda melompat mengikuti jalan.
    o.y = u.lubang[u.indeks(o.s)] ? o.y : p.y + tinggiSirip(j, { r: o.r, i: 0, s: o.s, d: o.d, maju: o.s }, this.sirip());
  }

  private gerak() {
    for (let n = this.benda.length - 1; n >= 0; n--) if (this.langkahBenda(this.benda[n]!)) this.benda.splice(n, 1);
  }
  /** Majukan satu benda 1/60 detik dan cek siapa yang kena. Benar kalau bendanya habis. */
  private langkahBenda(o: Benda): boolean {
    const { b } = this;
    const j = b.jalur;
    let habis = b.waktu > o.mati;
    /** Yang memutuskan bendanya habis. Pasangan perlu diberi tahu, karena posisinya sedikit berbeda di layarnya. */
    let olehSiapa: string | null = null;
    if (o.jenis === "klepon") {
      const q = o.vs >= 0 ? j.susur(o, o.vs * DT, new Set(o.r ? [o.r] : [])) : { ruas: j.semua[o.r]!, s: o.s + o.vs * DT };
      o.r = q.ruas.nomor;
      o.s = q.s;
      o.d += o.vd * DT;
      const batas = q.ruas.tembok[q.ruas.indeks(o.s)]! - 0.5;
      if (Math.abs(o.d) > batas) {
        o.d = Math.sign(o.d) * batas;
        o.vd = -o.vd;
        if (--o.pantul < 0) { habis = true; this.kejadian.push({ jenis: "pecah", oleh: "klepon", siapa: o.pemilik, x: o.x, y: o.y, z: o.z }); }
      }
      if (!q.ruas.tutup && (o.s <= 0.5 && o.vs < 0)) habis = true;
      this.letakkan(o);
    } else if (o.jenis === "cilok") {
      const t = this.cari(o.target);
      const rute = new Set(t && t.kart.di.r ? [t.kart.di.r] : []);
      const q = j.susur(o, o.vs * DT, rute);
      o.r = q.ruas.nomor;
      o.s = q.s;
      // Belokannya terbatas, jadi drift tajam di saat terakhir bisa menghindarinya.
      const tuju = t && t.kart.di.r === o.r && Math.abs(t.kart.di.s - o.s) < 45 ? t.kart.di.d : q.ruas.garis[q.ruas.indeks(o.s)]!;
      const maks = E.cilok.samping * DT;
      o.d += Math.min(maks, Math.max(-maks, tuju - o.d));
      if (t && t.kart.di.r === o.r) {
        const lewat = (((o.s - t.kart.di.s) % j.panjang) + j.panjang) % j.panjang;
        if (t.lokal) { if (lewat > 3 && lewat < 30) { habis = true; olehSiapa = t.id; this.kejadian.push({ jenis: "pecah", oleh: "cilok", siapa: o.pemilik, x: o.x, y: o.y, z: o.z }); } }
        // Targetnya dihitung di HP lain: tempel saja di belakangnya sampai ada kabar kena atau lolos.
        else if (lewat < 30) o.s = t.kart.di.s;
      }
      this.letakkan(o);
    }
    if (!habis) for (const p of b.peserta) {
      const k = p.kart;
      if (!p.lokal || p.pasif || k.di.r !== o.r || (p.id === o.pemilik && b.waktu - o.lahir < (o.jenis === "klepon" ? 0.5 : 1.4))) continue;
      const ds = Math.abs(k.di.s - o.s);
      const dd = Math.abs(k.di.d - o.d);
      const dekat = o.jenis === "kerupuk" ? ds < 1.1 && dd < E.kerupuk.lebar : o.jenis === "boba" ? ds < E.boba.jari && dd < E.boba.jari : ds < 1.7 && dd < (o.jenis === "cilok" ? 1.2 : 1.45);
      if (!dekat || Math.abs(k.y - o.y) > 1.7 || (k.melayang > 0 && (o.jenis === "boba" || o.jenis === "kerupuk"))) continue;
      if (o.jenis === "boba") { if (k.licin <= 0 && !k.udara && this.boleh(p, "boba", o.pemilik)) { k.licin = E.boba.licin; perlambat(k, 0.82, 1); } continue; }
      habis = true;
      olehSiapa = p.id;
      if (o.jenis === "kerupuk") {
        if (this.boleh(p, "kerupuk", o.pemilik)) { k.vx *= 0.55; k.vz *= 0.55; perlambat(k, E.kerupuk.lambat, E.kerupuk.lama); }
        this.kejadian.push({ jenis: "pecah", oleh: "kerupuk", siapa: p.id, x: o.x, y: o.y, z: o.z });
      } else this.serang(p, o.jenis, o.pemilik);
      break;
    }
    if (olehSiapa !== null) b.siar?.({ j: "habis", siapa: olehSiapa, id: o.id });
    return habis;
  }

  private pengaruh() {
    if (this.awan) {
      this.awan.sisa -= DT;
      const t = this.cari(this.awan.target);
      if (t && t.lokal && t.tudung <= 0) { t.kart.licin = Math.max(t.kart.licin, 0.1); perlambat(t.kart, E.awanLambat, 0.1); }
      if (this.awan.sisa <= 0 || !t || t.total !== null) this.awan = null;
    }
    for (let n = this.tali.length - 1; n >= 0; n--) {
      const t = this.tali[n]!;
      const [a, c] = [this.cari(t.dari), this.cari(t.ke)];
      t.sisa -= DT;
      if (!a || !c || t.sisa <= 0 || a.kart.pusing > 0 || a.kart.camar > 0 || c.total !== null || this.b.tempuh(c) - this.b.tempuh(a) < 3.5) { this.tali.splice(n, 1); continue; }
      if (a.lokal) beriBoost(a.kart, E.layangan.kali, 0.12);
      if (c.lokal) perlambat(c.kart, 0.95, 0.1);
    }
    for (const p of this.b.peserta) if (p.sambal > 0) p.sambal -= DT;
  }

  // ---- Rintangan yang mengikuti jam balapan ----

  /** Geiser: gelembung 1 detik, lalu menyembur. Aktif mulai lap 2. */
  geiser(n: number): "diam" | "gelembung" | "sembur" {
    if (this.fase < 2) return "diam";
    const f = (this.b.waktu + n * 2.3) % 6;
    return f < 1 ? "gelembung" : f < 2.1 ? "sembur" : "diam";
  }
  /** Kelapa: 0 sampai 1 selama jatuh, atau null. Bayangannya muncul sejak awal jatuh. */
  kelapa(n: number): number | null {
    const f = (this.b.waktu + n * 1.9) % 5.2;
    // Pohonnya di pinggir sirip. Begitu siripnya naik, tidak ada lagi yang jatuh di situ.
    const s = this.b.data.babak?.sirip;
    const di = this.b.data.unsur.kelapa[n]!.di;
    if (s && this.fase === 3 && di > s.dari && di <= s.bibir) return null;
    return this.b.waktu > 4 && f < 1.4 ? f / 1.4 : null;
  }
  /** Rombongan ayam: posisi menyeberang, dari -1 sampai 1. */
  ayam(n: number): { ke: number; f: number } | null {
    const u = this.b.data.unsur.ayam[n]!;
    const t = this.b.waktu - 12 - n * 7;
    if (t < 0) return null;
    const ke = Math.floor(t / u.tiap);
    const f = (t % u.tiap) / 5.5;
    return f < 1 ? { ke, f: (ke % 2 ? -1 : 1) * (f * 2 - 1) } : null;
  }
  /** Ombak menyapu sisi laut di pantai. Hasilnya batas geser yang terendam, atau null. */
  ombak(s: number): number | null {
    const o = this.b.data.unsur.ombak;
    if (!o || s < o.dari || s > o.sampai) return null;
    const f = Math.sin(((this.b.waktu % o.tiap) / o.tiap) * Math.PI * 2);
    if (f < 0) return null;
    const tepi = Math.sin(((s - o.dari) / (o.sampai - o.dari)) * Math.PI);
    return -9 + f * tepi * o.jauh;
  }
  /** Permukaan khusus di posisi kart, menimpa jenis jalan. */
  medan(p: Peserta): Medan | null {
    // Jalan pasir yang mulai terendam masih bisa dilewati sampai ujung, cuma lebih berat.
    if (p.kart.di.r !== 0) return this.bitRendam & (1 << p.kart.di.r) && this.air() > 0.35 ? "air" : null;
    const o = this.ombak(p.kart.di.s);
    return o !== null && p.kart.di.d < o ? "air" : null;
  }

  private unsur(p: Peserta) {
    const k = p.kart;
    const u = this.b.data.unsur;
    if (k.di.r !== 0 || k.camar > 0 || k.melayang > 0) return;
    u.geiser.forEach((g, n) => {
      if (!k.udara && Math.abs(k.di.s - g.di) < 2 && Math.abs(k.di.d - g.geser) < 2 && this.geiser(n) === "sembur") { lontarkan(k, 9); this.catat(p, { jenis: "geiser" }); }
    });
    u.kelapa.forEach((g, n) => {
      const f = this.kelapa(n);
      if (f === null || f < 0.93 || Math.abs(k.di.s - g.di) > 1.7 || Math.abs(k.di.d - g.geser) > 1.5) return;
      const saat = Math.floor((this.b.waktu + n * 1.9) / 5.2);
      if (this.kenaKelapa.get(n) === saat) return;
      this.kenaKelapa.set(n, saat);
      this.serang(p, "kelapa", null, 0.6);
    });
    u.ayam.forEach((g, n) => {
      const a = this.ayam(n);
      if (!a || this.kabur.get(n)?.ke === a.ke || Math.abs(k.di.s - g.di) > 2.4 || Math.abs(k.di.d - a.f * 7.5) > 2.6 || k.udara) return;
      this.kabur.set(n, { ke: a.ke, saat: this.b.waktu });
      perlambat(k, 0.78, 0.7);
      this.catat(p, { jenis: "ayam" });
      this.b.siar?.({ j: "ayam", siapa: p.id, n, ke: a.ke, w: bulat(this.b.waktu) });
    });
  }

  // ---- Keputusan bot ----

  /** Boleh menyerang pemain? Paling banyak 40% serangan bot, dan ada jeda 5 detik per pemain. */
  bolehKe(t: Peserta | null, catat: boolean): boolean {
    if (!t) return false;
    const pemain = t.manusia;
    if (pemain && ((this.kePemain + 1) / (this.seranganBot + 1) > 0.4 || this.b.waktu - (this.terakhirKePemain.get(t.id) ?? -9) < 5)) return false;
    if (catat) { this.seranganBot++; if (pemain) { this.kePemain++; this.terakhirKePemain.set(t.id, this.b.waktu); } }
    return true;
  }
  bagianKePemain() { return this.seranganBot ? this.kePemain / this.seranganBot : 0; }

  /** Dipanggil beberapa kali per detik untuk tiap bot yang punya item. */
  putuskanBot(p: Peserta, tingkat: number) {
    const item = p.slot[0];
    if (!item) return;
    const k = p.kart;
    const [depan, belakang] = [this.yangDepan(p), this.yangBelakang(p)];
    const jd = depan ? this.jarak(p, depan) : Infinity;
    const jb = belakang ? this.jarak(p, belakang) : Infinity;
    const ancam = this.ancaman(p);
    const lurus = this.b.jalur.semua[k.di.r]!.aman[k.di.i]! > this.b.jalur.T.kecepatanMaks * 0.95 && !k.udara;
    const lama = p.sejakItem;
    const serang = (t: Peserta | null, syarat: boolean) => { if (syarat && this.bolehKe(t, false)) { this.bolehKe(t, true); this.pakai(p); } };
    if (tingkat === 0) {
      // Santai: dipakai asal setelah beberapa saat.
      if (lama < 1.5 + (p.kart.x * 7.3 % 1 + 1) % 1 * 3) return;
      if (INFO_ITEM[item].serang) { const t = item === "boba" || item === "kerupuk" ? belakang : depan ?? belakang; if (t) serang(t, true); else this.pakai(p); } else this.pakai(p);
      return;
    }
    switch (item) {
      case "esteh": if (lurus && k.boost <= 0) this.pakai(p); break;
      case "sambal": if (lurus && k.boost <= 0) this.pakai(p); break;
      // Ngebut menyimpan tudung saat memimpin, dan membukanya tepat waktu.
      case "tudung": if (ancam || (tingkat === 1 && lama > (p.posisi === 1 ? 7 : 4)) || (tingkat === 2 && p.posisi !== 1 && lama > 9)) this.pakai(p); break;
      case "klepon": serang(depan, jd > 5 && jd < 42 && depan!.kart.di.r === k.di.r && Math.abs(depan!.kart.di.d - k.di.d) < 2.6 && lurus); if (p.posisi === 1 && belakang && jb < 16 && lama > 4 && this.bolehKe(belakang, false)) { this.bolehKe(belakang, true); this.pakai(p, true); } break;
      case "cilok": serang(depan, jd > 6 && jd < 120); break;
      case "boba": case "kerupuk": serang(belakang, jb > 3 && jb < 24); if (!belakang && p.slot.length === 2) this.pakai(p); break;
      case "awan": { const t = this.b.peserta.find((q) => q.posisi === 1) ?? null; serang(t, p.posisi > 1); break; }
      case "layangan": serang(depan, jd > 9 && jd < 85); break;
    }
    // Jangan menyimpan item sampai basi, supaya slotnya bisa diisi lagi.
    if (p.slot[0] === item && lama > 14 && !(item === "tudung" && tingkat === 2 && p.posisi === 1)) { p.slot.shift(); p.sejakItem = 0; }
  }
}
