import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import { idBot, nomorKalimat, type Omongan, PengaturCeletuk, PengaturSeruan } from "../../../shared/balap/celetuk";
import { GANDENG } from "../../../shared/balap/jurus";
import { DT, laju } from "../../../shared/balap/kart";
import { type Seruan, SERUAN } from "../../../content/player-lines";
import type { IdBot, Situasi } from "../../../content/voice-lines";
import { audio } from "../../audio";
import { LETAK_BICARA } from "../../audio/bicara";
import type { NamaSuara } from "../../audio/mix";
import type { Tetap } from "../../audio/sistem";
import type { AksiSupir } from "./kart3d";

export type SuaraOrang = "cowok" | "cewek";
export interface BahanArena {
  r: Balapan;
  aku: Peserta;
  suara: SuaraOrang;
  /** Pemain lain di balapan ini. */ orang: readonly { p: Peserta; suara: SuaraOrang }[];
  seed: number;
  /** Balon dan subtitle di atas kepala. */ bicara: (o: Omongan, lama: number) => void;
  gerak: (id: string, a: AksiSupir, lama: number) => void;
  /** Getaran layar yang sangat tipis. */ getar: (kuat: number) => void;
}
/** Seruan yang selalu diikuti gerakan. */
const GERAK: Partial<Record<Seruan, AksiSupir>> = { mantap: "kepal", mengenai: "tunjuk", nyalip: "lambai", disalip: "toleh", dikejar: "toleh", menang: "sorak", kalah: "lemas" };
const GERAK_BOT: Partial<Record<Situasi, AksiSupir>> = { nyalip: "lambai", mengenai: "ngakak", kena: "kepal", menang: "sorak", kalah: "ngambek" };
const URUT_SERUAN = Object.keys(SERUAN) as Seruan[];
/** Letak satu seruan di file suara pemain. */
export const nomorSeruan = (s: Seruan, v: number) => { let n = 0; for (const x of URUT_SERUAN) { if (x === s) return n + v; n += SERUAN[x].length; } return 0; };
const SUASANA = { pantai: "suasana.pantai", hutan: "suasana.hutan", goa: "suasana.goa", kampung: "suasana.kampung" } as const satisfies Record<string, NamaSuara>;
/** Bagian lintasan mana memakai suasana yang mana. */
const BAGIAN: Record<string, keyof typeof SUASANA> = { pantai: "pantai", dermaga: "pantai", sirip: "pantai", pasirBasah: "pantai", tebing: "pantai", hutan: "hutan", akar: "hutan", goa: "goa", kampung: "kampung", gang: "kampung", becek: "kampung" };
export const LOOP_ARENA = [...Object.values(SUASANA), "item.awan.hujan", "item.tudung.dengung"] as const satisfies NamaSuara[];
/** Titik terdekat jalan ke kepala kura-kura raksasa, dalam meter dari start. */
const KEPALA = 702;

/** Item, jurus, lingkungan, posisi, dan omongan. Membaca simulasi, tidak pernah mengubahnya. */
export class SuaraArena {
  readonly celetuk: PengaturCeletuk;
  private seru = new PengaturSeruan();
  private seruDia = new PengaturSeruan();
  /** Kapan sesuatu boleh bunyi lagi, dalam waktu balapan. */
  private lagi = new Map<string, number>();
  private pantul = new Map<number, number>();
  private geiser: string[] = [];
  private kelapa: boolean[] = [];
  private posisi = 0;
  private depan: Set<string> | null = null;
  private sambal = false;
  private esteh = 0;
  private tali = 0;
  private hujan = false;
  private dikejar = false;
  private sudah = new Set<string>();
  private diaTadi = new Map<string, { boost: boolean; udara: boolean }>();
  private loop: Partial<Record<(typeof LOOP_ARENA)[number], Tetap>> | null = null;
  /** Podiumnya sudah tampil: yang masih balapan di belakang tidak terdengar lagi. */
  private tutup = false;

  constructor(private o: BahanArena) { this.celetuk = new PengaturCeletuk(o.seed, (x) => this.lama(x)); }

  private lama(o: Omongan) { return o.n < 0 ? 0.8 : LETAK_BICARA[o.siapa]?.[nomorKalimat(o)]?.[1] ?? 1.6; }
  /** true paling cepat sekali tiap `jeda` detik. */
  private jeda(kunci: string, jeda: number) { const w = this.o.r.waktu; if (w < (this.lagi.get(kunci) ?? -Infinity)) return false; this.lagi.set(kunci, w + jeda); return true; }
  private sekali(kunci: string) { if (this.sudah.has(kunci)) return false; this.sudah.add(kunci); return true; }

  private temanDari(id: string) { return this.o.orang.find((x) => x.p.id === id) ?? null; }
  /** Seruan pemain. Gerakannya selalu ada, suaranya kadang-kadang. */
  seruan(siapa: "aku" | { p: Peserta; suara: SuaraOrang }, s: Seruan, pasti = false) {
    const { aku, suara, r } = this.o;
    const p = siapa === "aku" ? aku : siapa.p;
    const jenis = siapa === "aku" ? suara : siapa.suara;
    const g = GERAK[s];
    if (g && (pasti || this.jeda(`gerak.${p.id}`, 1.4))) this.o.gerak(p.id, g, 1.1);
    if (r.waktu < this.celetuk.bicara && !pasti) return;
    const v = (siapa === "aku" ? this.seru : this.seruDia).boleh(r.waktu, pasti);
    if (v !== null) audio.emit(`pemain.${jenis}`, { variasi: nomorSeruan(s, v), pelaku: p.id, ...(siapa === "aku" ? {} : { posisi: p.kart }) });
  }
  /** Seruan yang menyertai emote. */
  emote(id: string, n: number) { const siapa = id === this.o.aku.id ? "aku" : this.temanDari(id); if (!siapa) return; const [j, p] = siapa === "aku" ? [this.o.suara, this.o.aku] : [siapa.suara, siapa.p]; audio.emit(`pemain.${j}`, { variasi: nomorSeruan("emote", n), pelaku: p.id, tunda: 0.12, ...(siapa === "aku" ? {} : { posisi: p.kart }) }); }

  /** Dipanggil setelah tiap langkah simulasi. */
  langkah() {
    if (this.tutup) return;
    const { r, aku } = this.o;
    const w = r.waktu;
    if (r.barang) this.item();
    if (w < 0 || aku.total !== null) { if (w >= 0) this.ucap(); return; }
    this.salip();
    this.sekitar();
    if (r.barang) { this.rintangan(); this.pulau(); }
    this.pasangan();
    if (w > 0.9 && this.sekali("mulai")) { const q = this.terdekat(); if (q) this.celetuk.picu(q, "mulai", w, 0.5); }
    this.ucap();
  }
  private terdekat(): string | null {
    const { r, aku } = this.o;
    return r.peserta.filter((p) => idBot(p.id)).map((p) => [Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z), p.id] as const).sort((a, b) => a[0] - b[0])[0]?.[1] ?? null;
  }
  private ucap() {
    const { r, aku } = this.o;
    const x = this.celetuk.langkah({ waktu: r.waktu, dikejar: this.dikejar, jarak: (id) => { const p = r.peserta.find((q) => q.id === id); return p ? Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z) : Infinity; } });
    if (x) this.mainkan(x, r.peserta.find((p) => p.id === x.siapa)!.kart);
  }
  private mainkan(x: Omongan, posisi?: { x: number; y: number; z: number }) {
    if (x.n < 0) audio.emit(`bot.${x.siapa}`, { posisi, pelaku: x.siapa });
    else audio.emit(`bicara.${x.siapa}`, { variasi: nomorKalimat(x), posisi, pelaku: x.siapa });
    const g = GERAK_BOT[x.situasi];
    if (g) this.o.gerak(x.siapa, g, 1.4);
    this.o.bicara(x, this.lama(x));
  }

  private item() {
    const { r, aku } = this.o;
    const b = r.barang!;
    const w = r.waktu;
    for (const e of b.kejadian) {
      const punyaku = e.siapa === aku.id;
      // Milik lawan terdengar dari tempatnya, dan mengalah kalau sedang ramai.
      const lain = punyaku ? {} : { posisi: { x: e.x, y: e.y, z: e.z }, pelaku: e.siapa, tingkat: 4 as const };
      switch (e.jenis) {
        case "pakai":
          audio.emit(`item.${e.item}`, lain);
          if (punyaku && e.item === "esteh") this.esteh = 1.7;
          if (e.item === "layangan" && b.tali.some((t) => t.dari === e.siapa && (t.dari === aku.id || t.ke === aku.id))) audio.emit("item.layangan.tegang", { tunda: 0.25 });
          break;
        case "kena": {
          const n = e.oleh === "kelapa" ? "makhluk.kelapa" : e.oleh === "klepon" || e.oleh === "cilok" || e.oleh === "boba" || e.oleh === "kerupuk" ? (`item.${e.oleh}.kena` as const) : null;
          if (n) audio.emit(n, punyaku ? { tunda: 0.03 } : lain);
          if (punyaku) { this.celetuk.kena(w); this.seruan("aku", "kena"); if (e.dari) this.celetuk.picu(e.dari, "mengenai", w, 2.05); }
          else if (e.dari === aku.id) { this.seruan("aku", "mengenai"); this.celetuk.picu(e.siapa, "kena", w, 0.5); }
          const teman = this.temanDari(e.siapa);
          if (teman) this.seruan(teman, "kena");
          break;
        }
        case "pecah": audio.emit(`item.${e.oleh}.kena`, { posisi: { x: e.x, y: e.y, z: e.z }, pelaku: "pecah", tingkat: 4 }); break;
        case "jurus": audio.emit(`jurus.${e.jurus}`, punyaku ? {} : { ...lain, tingkat: 3 }); break;
        case "dorong": audio.emit("bentur", { ...lain, vol: -2 }); if (punyaku) { this.celetuk.kena(w); this.celetuk.picu(e.dari, "mengenai", w, 2.05); } break;
        case "gandeng": if (punyaku) audio.emit("gandeng.jadi"); break;
        case "ayam": audio.emit("makhluk.ayam", punyaku ? { tingkat: 3 } : lain); break;
        case "geiser": if (punyaku) { audio.emit("makhluk.geiser", { tingkat: 3 }); audio.emit("loncat.whoop", { tunda: 0.08 }); } break;
      }
    }
    // Klepon yang memantul di pagar.
    const kini = new Map<number, number>();
    for (const o of b.benda) if (o.jenis === "klepon") { if ((this.pantul.get(o.id) ?? o.pantul) > o.pantul) audio.emit("item.klepon.pantul", { posisi: o, pelaku: String(o.id) }); kini.set(o.id, o.pantul); }
    this.pantul = kini;
    // Kepedasan selama sambalnya menyala, lalu padam.
    if (aku.sambal > 0) { if (this.jeda("huh", 1.15)) audio.emit("item.sambal.huh", { nada: this.o.suara === "cewek" ? 1.25 : 1, tunda: this.sambal ? 0 : 0.7 }); } else if (this.sambal) audio.emit("item.sambal.padam");
    this.sambal = aku.sambal > 0;
    if (this.esteh > 0 && (this.esteh -= DT) <= 0 && aku.kart.pusing <= 0) audio.emit("item.esteh.lega", { nada: this.o.suara === "cewek" ? 1.3 : 1 });
    const tali = b.tali.filter((t) => t.dari === aku.id || t.ke === aku.id).length;
    if (tali < this.tali) audio.emit("item.layangan.putus");
    this.tali = tali;
    const hujan = b.awan?.target === aku.id;
    if (this.hujan && !hujan && aku.total === null) audio.emit("item.awan.cerah");
    this.hujan = hujan;
    const kejar = aku.total === null && b.pengancam(aku) !== null;
    if (kejar && !this.dikejar) this.seruan("aku", "dikejar");
    this.dikejar = kejar;
    // Pita gandengan mulai terbentuk.
    if (b.jurus.gandeng.isi > GANDENG.lama * 0.22 && this.jeda("gandeng", 2.4)) audio.emit("gandeng.isi");
  }

  private salip() {
    const { r, aku } = this.o;
    const w = r.waktu;
    const kini = new Set(r.peserta.filter((p) => p !== aku && p.posisi < aku.posisi).map((p) => p.id));
    if (this.depan && w > 3) for (const p of r.peserta) {
      if (p === aku) continue;
      if (kini.has(p.id) && !this.depan.has(p.id)) { this.celetuk.picu(p.id, "nyalip", w, 0.6); this.seruan("aku", "disalip"); }
      else if (!kini.has(p.id) && this.depan.has(p.id)) { this.celetuk.picu(p.id, "disalip", w, 0.6); this.seruan("aku", "nyalip"); const teman = this.temanDari(p.id); if (teman) this.seruan(teman, "disalip"); }
    }
    this.depan = kini;
    if (this.posisi && this.posisi !== aku.posisi && w > 3 && this.jeda("posisi", 0.7)) {
      const naik = aku.posisi < this.posisi;
      if (naik && aku.posisi === 1) audio.emit("posisi.satu"); else audio.emit(naik ? "posisi.naik" : "posisi.turun");
      if (naik && this.ramai() && this.jeda("sorak", 7)) audio.emit("penonton.sorak", { vol: -5 });
    }
    if (this.posisi !== aku.posisi && w >= (this.lagi.get("posisi") ?? 0) - 0.7) this.posisi = aku.posisi;
  }
  /** Bagian yang banyak penontonnya. */
  private ramai() { const s = this.o.aku.kart.di.maju; return s < 145 || (s > 755 && s < 970) || s > 1090; }

  private sekitar() {
    const { r, aku } = this.o;
    const k = aku.kart;
    if (aku.terbalik > 1 && this.jeda("arah", 2)) audio.emit("arah.salah");
    // Nyaris bersenggolan, cepat, dan tidak jadi kena.
    for (const p of r.peserta) {
      if (p === aku) continue;
      const q = p.kart;
      const d = Math.hypot(q.x - k.x, q.z - k.z);
      if (d > 1.9 && d < 2.9 && Math.hypot(q.vx - k.vx, q.vz - k.vz) > 7 && Math.abs(q.y - k.y) < 1.5 && this.jeda("nyaris", 2.5)) audio.emit("nyaris", { posisi: q, pelaku: p.id });
    }
    for (const e of aku.kejadian) {
      if (e.jenis === "boost" && r.waktu > 1.5) this.seruan("aku", "boost");
      else if (e.jenis === "raksasa") this.seruan("aku", "loncat", true);
      else if (e.jenis === "lepas") this.seruan("aku", "loncat");
      else if (e.jenis === "mendarat" && e.gaya) this.seruan("aku", "mantap");
    }
  }

  private rintangan() {
    const { r, aku } = this.o;
    const b = r.barang!;
    const j = r.jalur;
    const k = aku.kart;
    const u = r.data.unsur;
    const jauh = (p: { x: number; z: number }) => Math.hypot(p.x - k.x, p.z - k.z);
    u.geiser.forEach((g, n) => {
      const s = b.geiser(n);
      if (s === this.geiser[n]) return;
      const p = j.titik(g.di, g.geser);
      if (this.geiser[n] !== undefined && jauh(p) < 60) { if (s === "gelembung") audio.emit("makhluk.geiserAwas", { posisi: p, pelaku: `g${n}` }); if (s === "sembur") audio.emit("makhluk.geiser", { posisi: p, pelaku: `g${n}`, tingkat: 4 }); }
      this.geiser[n] = s;
    });
    u.kelapa.forEach((g, n) => {
      const ada = b.kelapa(n) !== null;
      if (ada === this.kelapa[n]) return;
      const p = j.titik(g.di, g.geser);
      if (this.kelapa[n] !== undefined && jauh(p) < 42) audio.emit(ada ? "makhluk.kelapaAwas" : "makhluk.kelapa", { posisi: p, pelaku: `k${n}`, vol: ada ? 0 : -5 });
      this.kelapa[n] = ada;
    });
    u.ayam.forEach((g, n) => {
      const a = b.ayam(n);
      if (!a || b.kabur.get(n)?.ke === a.ke) return;
      const p = j.titik(g.di, a.f * 7.5);
      // Hanya kalau ayamnya ada di depan mata.
      if (jauh(p) < 35 && (p.x - k.x) * Math.cos(k.arah) + (p.z - k.z) * Math.sin(k.arah) > -4 && this.jeda("ayam", 0.55 + Math.random() * 0.8)) audio.emit("makhluk.ayamSantai", { posisi: p, pelaku: `a${Math.floor(Math.random() * 3)}` });
    });
  }

  /** Kura-kura raksasa dan pulaunya: tidur, mengigau, lalu bangun. */
  private pulau() {
    const { r, aku } = this.o;
    if (!r.data.babak) return;
    const b = r.barang!;
    const tanda = b.tanda();
    if (tanda && this.sekali(`tanda${tanda.ke}`)) audio.emit("pulau.tanda");
    if (tanda?.ke === 3 && tanda.sisa < 1.5 && this.sekali("bangun")) audio.emit("kura.bangun");
    if (b.air() > 0 && this.sekali("air")) audio.emit("pulau.air");
    if (b.sirip() > 0 && this.sekali("sirip")) audio.emit("pulau.sirip");
    const d = aku.kart.di.r === 0 ? Math.abs(aku.kart.di.s - KEPALA) : 999;
    if (d < 40) { if (this.jeda("napas", 3.4)) audio.emit("kura.napas", { vol: d < 20 ? 0 : -5 }); if (d < 15 && this.jeda("geram", 25)) { audio.emit("kura.geram"); this.o.getar(0.22); } }
    else if (b.fase === 1 && !tanda && this.jeda("dengkur", 9)) audio.emit("kura.dengkur");
    else if (b.fase === 2 && !tanda && this.jeda("igau", 11)) audio.emit("kura.igau");
  }

  /** Suara pemain lain, dilihat dari kart-nya di layar ini. */
  private pasangan() {
    for (const x of this.o.orang) {
      const { kart, total, id } = x.p;
      if (total !== null) continue;
      const tadi = this.diaTadi.get(id) ?? { boost: false, udara: false };
      const kini = { boost: kart.boost > 0, udara: kart.udara && laju(kart) > 8 };
      if (kini.boost && !tadi.boost) this.seruan(x, "boost");
      if (kini.udara && !tadi.udara) this.seruan(x, "loncat");
      this.diaTadi.set(id, kini);
    }
  }

  /** Suasana tiap bagian, hujan, dan dengung tudung. Dipanggil tiap frame. */
  gambar(diam: boolean) {
    if (!this.loop) {
      if (!this.o.r.barang || !audio.siap(...LOOP_ARENA)) return;
      this.loop = {};
      for (const n of LOOP_ARENA) { const l = audio.loop(n); if (l) this.loop[n] = l; }
    }
    const { r, aku } = this.o;
    const k = aku.kart;
    const kini = SUASANA[BAGIAN[r.jalur.semua[k.di.r]!.bagian[k.di.i]!.id] ?? "pantai"];
    // Berpindah halus selama kira-kira satu detik.
    for (const n of Object.values(SUASANA)) this.loop[n]?.atur(diam || n !== kini ? -99 : 0, 1, 0, 0.33);
    this.loop["item.awan.hujan"]?.atur(!diam && this.hujan ? 0 : -99, 1, 0, 0.12);
    this.loop["item.tudung.dengung"]?.atur(!diam && aku.tudung > 0 ? 0 : -99, 1, 0, 0.1);
  }

  /** Di podium: yang menang membual, yang lain mencari alasan. Pemainnya ikut bereaksi. */
  podium(urutan: readonly string[]) {
    this.tutup = true;
    const { aku } = this.o;
    const ke = urutan.indexOf(aku.id);
    this.seruan("aku", ke === 0 ? "menang" : ke > 2 ? "kalah" : "mantap", true);
    const teman = this.temanDari(urutan[0] ?? "");
    if (teman) this.seruan(teman, "menang", true);
    const bot = (urutan[0] && idBot(urutan[0]) ? urutan[0] : urutan.find((id) => idBot(id))) as IdBot | undefined;
    return bot ? () => this.mainkan(this.celetuk.pilih(bot, urutan[0] === bot ? "menang" : "kalah")) : null;
  }
}
