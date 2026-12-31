import type { Balapan, Peserta } from "../../../shared/balap/balapan";
import { ITEM_TABLE, type Item } from "../../../shared/balap/itemTable";
import { selisihSudut } from "../../../shared/balap/jalur";
import { DT, laju, tingkatDrift } from "../../../shared/balap/kart";
import type { Medan } from "../../../shared/balap/lintasan";
import { audio } from "../../audio";
import { Gigi, gigiDari, putaranDari } from "../../audio/gigi";
import { DIKEJAR, dariDb, MESIN, type NamaSuara } from "../../audio/mix";
import { acakSuara, Kanvas, SR } from "../../audio/olah";
import { RESEP_BALAP } from "../../audio/resep/balap";
import type { Tetap, Titik } from "../../audio/sistem";
import { type BahanArena, SuaraArena, type SuaraOrang } from "./suaraArena";

audio.daftarkan("balap", RESEP_BALAP);
/** Yang dibutuhkan lebih dulu, dipanggang lebih dulu. */
const URUTAN: NamaSuara[] = (() => {
  const dulu: NamaSuara[] = ["mulai.musik", "mulai.ombak", "penonton.ramai", "mesin.nyala", "mesin.rendah", "mesin.tinggi", "mesin.lawan", "jalan.angin", "jalan.ban", "jalan.kayu", "nitro.api", "drift.decit", "loncat.kibar", "mulai.hitung", "mulai.go", "mulai.klakson", "mulai.sempurna", "mulai.terlaluCepat", "penonton.sorak", "bentur", "nitro.kecil", "mendarat.pasir", "gacha.buka", "gacha.kocok", "musik.balap"];
  const semua = Object.keys(RESEP_BALAP) as NamaSuara[];
  return [...dulu, ...semua.filter((n) => !dulu.includes(n) && !/^(bicara|pemain)\./.test(n))];
})();
const LOOP = ["mesin.rendah", "mesin.tinggi", "mesin.lawan", "jalan.angin", "jalan.ban", "jalan.kayu", "nitro.api", "drift.decit", "loncat.kibar"] as const satisfies NamaSuara[];

const JENIS: Record<Item, "ngebut" | "bertahan" | "nakal"> = { esteh: "ngebut", sambal: "ngebut", layangan: "ngebut", tudung: "bertahan", klepon: "nakal", cilok: "nakal", boba: "nakal", kerupuk: "nakal", awan: "nakal" };
/** Dua item yang peluangnya paling kecil di tabel item. Bunyinya dapat kilauan. */
const LANGKA = new Set((Object.entries(ITEM_TABLE) as [Item, readonly number[]][]).map(([n, b]) => [n, b.reduce((x, y) => x + y, 0)] as const).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([n]) => n));
const PIJAKAN: Record<Medan, "pasir" | "tanah" | "kayu" | "batu" | "air"> = { aspal: "batu", batu: "batu", pasir: "pasir", gembur: "pasir", kayu: "kayu", tanah: "tanah", rumput: "tanah", lumpur: "air", air: "air" };
/** Volume dan nada gemuruh ban di tiap permukaan. */
const BAN: Record<Medan, [number, number]> = { aspal: [-8, 1.25], batu: [-4, 1.35], pasir: [0, 0.95], gembur: [4, 0.8], kayu: [-9, 0.8], tanah: [0, 0.85], rumput: [2, 0.9], lumpur: [4, 0.6], air: [5, 1.5] };
type Kecil = "kecil" | "sedang" | "besar";
const API: Record<Kecil, number> = { kecil: -8, sedang: -4, besar: 0 };

/** Suara satu balapan. Membaca keadaan simulasi, tidak pernah mengubahnya. */
export class SuaraBalap {
  /** Mendarat mantap berturut-turut. */
  mantap = 0;
  private loop: Partial<Record<(typeof LOOP)[number], Tetap>> | null = null;
  private lawan: { s: Tetap; id: string | null; sepi: number }[] = [];
  private gigi = new Gigi();
  private saring: BiquadFilterNode | null = null;
  private tajam: BiquadFilterNode | null = null;
  private gema: ConvolverNode | null = null;
  private kirimGema: GainNode | null = null;
  private buang: () => void;
  private gas = 0;
  private gasTadi = 0;
  private getar = 0;
  private tingkatTadi = 0;
  private boostTadi = 0;
  private ukuran: Kecil = "kecil";
  private lamaBoost = 0;
  private sejakAwas = 9;
  private sejakFinish = -1;
  private sudah = new Set<string>();
  private akhir = false;
  /** Waktu audio terakhir di goa, atau -1 kalau gemanya sedang dilepas. */
  private sejakGoa = -1;
  private rusak = false;

  /** Item, jurus, lingkungan, dan omongan. */
  readonly arena: SuaraArena;
  private bentuk: (typeof MESIN.bentuk)[number];

  constructor(private r: Balapan, private aku: Peserta, private latihan: boolean, o: Omit<BahanArena, "r" | "aku"> & { bentuk: number }) {
    const bank = audio.siapkanBank("balap", URUTAN);
    const orang = [...new Set([o.suara.aku, o.suara.dia])].filter((x): x is SuaraOrang => x !== null).map((x) => [x, `pemain.${x}`] as const);
    const bot = r.peserta.filter((p) => p.sifat).map((p) => [p.id, `bicara.${p.id}` as NamaSuara] as const);
    const bicara = latihan ? () => {} : audio.siapkanBicara([...orang, ...bot]);
    this.buang = () => { bicara(); bank(); };
    this.bentuk = MESIN.bentuk[o.bentuk] ?? MESIN.bentuk[0]!;
    this.arena = new SuaraArena({ ...o, r, aku });
  }

  /** Suara yang rusak tidak boleh menghentikan balapan. Dilaporkan sekali, lalu suaranya diam. */
  private aman(f: () => void) {
    if (this.rusak) return;
    try { f(); } catch (e) { this.rusak = true; reportError(e); }
  }
  langkah(gas: number, tekanItem: boolean) { this.aman(() => { this.kejadian(gas, tekanItem); if (!this.latihan) this.arena.langkah(); }); }
  gambar(dt: number, kamera: Titik, kanan: Titik, berhenti: boolean) { this.aman(() => this.aturLoop(dt, kamera, kanan, berhenti)); }

  // ---- Kejadian, dipanggil sekali tiap langkah simulasi ----
  private kejadian(gas: number, tekanItem: boolean) {
    const { aku, r } = this;
    const k = aku.kart;
    this.gas = gas;
    this.mulai();
    // Selip dan boost di detik pertama berarti hasil dari tombol gas saat start.
    const baruStart = r.waktu >= 0 && r.waktu < 0.7 && aku.sudahStart;
    if (baruStart && !this.sudah.has("start")) {
      this.sudah.add("start");
      if (k.selip > 0) audio.emit("mulai.terlaluCepat");
    }
    for (const e of aku.kejadian) {
      if (e.jenis === "bentur") audio.emit("bentur", { vol: -8 + e.kuat * 9, tingkat: e.kuat > 0.45 ? 3 : 5 });
      else if (e.jenis === "boost") { if (baruStart) { audio.emit("mulai.sempurna"); this.ukuran = "kecil"; this.sudah.add("start"); } else this.nitro("kecil", e.tingkat === 2 ? 0.92 : 1, e.tingkat === 2 ? 2 : 0); }
      else if (e.jenis === "lepas") audio.emit("loncat.whoop");
      else if (e.jenis === "pantul") audio.emit("loncat.jamur");
      else if (e.jenis === "gaya") audio.emit("loncat.gaya", { tunda: 0.06 });
      else if (e.jenis === "cemplung") { this.mantap = 0; audio.emit("cebur"); audio.emit("makhluk.camar", { tunda: 1.1 }); }
      else if (e.jenis === "mendarat") this.mendarat(e.kuat, e.gaya);
    }
    for (const p of r.peserta) if (p !== aku) for (const e of p.kejadian) if (e.jenis === "bentur") audio.emit("bentur", { posisi: p.kart, pelaku: p.id, vol: -6 });

    // Tiap naik tingkat drift, "ting" yang makin tinggi.
    const tingkat = tingkatDrift(k, r.jalur);
    if (tingkat > this.tingkatTadi) audio.emit("drift.ting", { nada: tingkat === 2 ? 1.335 : 1 });
    this.tingkatTadi = tingkat;

    if (gas < 0.1 && this.gasTadi > 0.5 && !k.udara && laju(k) > r.jalur.T.kecepatanMaks * MESIN.letup) audio.emit("mesin.letup");
    this.gasTadi = gas;
    if (k.boost > 0) { this.lamaBoost += DT; if (aku.sambal > 0) this.ukuran = "besar"; }
    else if (this.boostTadi > 0) { if (this.lamaBoost > 0.35 && k.pusing <= 0) audio.emit("nitro.akhir", { vol: this.ukuran === "besar" ? 4 : this.ukuran === "sedang" ? 2 : 0 }); this.lamaBoost = 0; this.ukuran = "kecil"; }
    this.boostTadi = k.boost;
    if (r.barang) this.item(tekanItem);
  }
  private item(tekan: boolean) {
    const { aku, r } = this;
    for (const e of r.barang!.kejadian) {
      if (e.siapa !== aku.id) continue;
      if (e.jenis === "ambil") { audio.emit("gacha.buka"); audio.emit("gacha.kocok"); }
      else if (e.jenis === "dapat") { audio.emit(`gacha.${JENIS[e.item]}`); if (LANGKA.has(e.item)) audio.emit("gacha.kilau", { tunda: 0.06 }); }
      else if (e.jenis === "pakai") {
        if (e.item === "esteh") this.nitro("sedang"); else if (e.item === "sambal") this.nitro("besar");
        tekan = false;
      } else if (e.jenis === "kena") this.mantap = 0;
      else if (e.jenis === "gandeng") this.nitro("sedang");
    }
    if (tekan && !aku.slot.length && aku.total === null) audio.emit("gacha.kosong");
    // Dikejar: bunyinya makin rapat saat bendanya makin dekat.
    this.sejakAwas += DT;
    const o = aku.total === null ? r.barang!.pengancam(aku) : null;
    if (!o) return;
    const f = Math.min(1, Math.hypot(o.x - aku.kart.x, o.z - aku.kart.z) / DIKEJAR.jarak);
    if (this.sejakAwas > DIKEJAR.dekat + (DIKEJAR.jauh - DIKEJAR.dekat) * f) { this.sejakAwas = 0; audio.emit("notif.dikejar", { nada: 1 + (1 - f) * 0.12 }); }
  }
  private nitro(u: Kecil, nada = 1, vol = 0) {
    const urut: Kecil[] = ["kecil", "sedang", "besar"];
    audio.emit(`nitro.${u}`, { nada, vol });
    if (urut.indexOf(u) > urut.indexOf(this.ukuran) || this.boostTadi <= 0) this.ukuran = u;
  }
  private mendarat(kuat: number, gaya: boolean) {
    const k = this.aku.kart;
    const miring = Math.hypot(k.vx, k.vz) > 4 && Math.abs(selisihSudut(Math.atan2(k.vz, k.vx), k.arah)) > 0.5;
    audio.emit(`mendarat.${PIJAKAN[k.medan]}`, { vol: -9 + kuat * 11, nada: 1.08 - kuat * 0.12 });
    if (miring) audio.emit("mendarat.miring", { tunda: 0.05 });
    if (gaya) {
      this.mantap++;
      audio.emit("mendarat.mantap", { tunda: 0.03, nada: 2 ** ((Math.min(5, this.mantap - 1) * 2) / 12) });
      audio.emit("nitro.kecil", { tunda: 0.2 });
    } else if (kuat > 0.25) this.mantap = 0;
  }

  /** Urutan sebelum lampu start. Yang belum siap dipanggang menyusul, asal belum terlambat. */
  private mulai() {
    if (this.latihan) return;
    const w = this.r.waktu;
    if (w > 0.6) { if (!this.sudah.has("lagu") && !this.akhir && this.sejakFinish < 0 && audio.siap("musik.balap")) { this.sudah.add("lagu"); audio.mintaMusik("musik.balap", 0.2); } return; }
    const sekali = (kunci: string, sampai: number, nama: NamaSuara, o?: Parameters<typeof audio.emit>[1]) => { if (this.sudah.has(kunci) || w > sampai || !audio.siap(nama)) return; this.sudah.add(kunci); audio.emit(nama, o); };
    if (w < 0) {
      sekali("pembuka", -3, "mulai.musik");
      sekali("ombak", -2.5, "mulai.ombak");
      sekali("ramai", -2, "penonton.ramai");
      // Mesin menyala bergantian dari depan ke belakang, kart sendiri terakhir.
      const lain = this.r.peserta.filter((p) => p !== this.aku);
      lain.forEach((p, i) => { if (w > -4 + i * 0.14) sekali(`nyala${p.id}`, -1, "mesin.nyala", { posisi: p.kart, pelaku: p.id, nada: 0.9 + i * 0.05, vol: -4 }); });
      if (w > -4 + lain.length * 0.14) sekali("nyala", -0.5, "mesin.nyala", { tingkat: 3 });
    }
  }
  lampu(n: number) {
    if (n >= 1 && n <= 3) { audio.emit("mulai.hitung"); this.getar = 1; }
    if (n === 4) { audio.emit("mulai.go"); audio.emit("mulai.klakson", { tunda: 0.09 }); audio.emit("penonton.sorak", { tunda: 0.12, tingkat: 3 }); }
  }

  /** Garis lap. Lap terakhir: fanfare pendek, lalu lagunya lebih cepat dengan lapisan drum. */
  lap(o: { terakhir: boolean; tercepat: boolean }) {
    if (!o.terakhir) return void audio.emit(o.tercepat ? "lap.tercepat" : "lap.baru");
    audio.emit("lap.terakhir");
    if (audio.siap("musik.balapAkhir")) audio.mintaMusik("musik.balapAkhir", 0.5);
    audio.emit("penonton.sorak", { tunda: 0.5, vol: -3 });
  }
  /** Panggung penutup: mendarat di tempurung, tos, dan kembang api. */
  podium(m: "naik" | "tos" | "kembangApi", posisi: number) {
    if (m === "naik") audio.emit("podium.naik", { nada: [1, 1.335, 1.19, 1][posisi] ?? 1 });
    else audio.emit(m === "tos" ? "podium.tos" : "finish.kembangApi", m === "tos" ? {} : { vol: -7 });
  }
  /** Bersalipan dengan Ghost. */
  desir() { audio.emit("ghost.desir"); }
  finish(posisi: number) {
    this.sejakFinish = 0;
    audio.mintaMusik(null, 0.25);
    audio.emit("finish.jepret");
    audio.emit("penonton.sorak", { tunda: 0.1, tingkat: 3, vol: posisi === 1 ? 3 : posisi <= 3 ? 0 : -4 });
    audio.emit(posisi === 1 ? "finish.juara" : posisi <= 3 ? "finish.podium" : "finish.santai", { tunda: 0.35 });
    if (posisi === 1) { audio.emit("penonton.sorak", { tunda: 1.6, tingkat: 3 }); for (const [i, t] of [0.9, 1.7, 2.3, 3.4].entries()) audio.emit("finish.kembangApi", { tunda: t, vol: -i }); }
  }
  /** Tabel hasil: tiap baris "tik" yang makin tinggi, tiap penghargaan "ding". Jedanya sama dengan animasi di layar. */
  hasil(baris: number, hadiah: number, jeda: number) {
    this.akhir = true;
    const NADA = [0, 2, 4, 7, 9, 12];
    for (let i = 0; i < baris; i++) audio.emit("hasil.tik", { tunda: 0.05 + i * jeda, nada: 2 ** (NADA[Math.min(5, i)]! / 12) });
    for (let i = 0; i < hadiah; i++) audio.emit("hasil.ding", { tunda: 0.15 + (baris + i * 1.6) * jeda, nada: 2 ** ((i * 4) / 12) });
  }

  // ---- Loop, dipanggil tiap frame ----
  private aturLoop(dt: number, kamera: Titik, kanan: Titik, berhenti: boolean) {
    audio.dengarDari(kamera, kanan);
    if (!audio.jalan || (!this.loop && !this.siapkanLoop())) return;
    const { aku, r } = this;
    const L = this.loop!;
    const k = aku.kart;
    const maks = r.jalur.T.kecepatanMaks;
    const v = Math.max(0, laju(k)) / maks;
    const boost = k.boost > 0;
    const terbang = k.udara || k.camar > 0;
    if (this.sejakFinish >= 0) this.sejakFinish += dt;
    this.getar *= Math.exp(-dt * 5);
    const g = this.gigi.langkah(dt, { v, gas: Math.max(this.gas, r.waktu < 0 ? this.getar * 0.7 : 0), udara: terbang, boost, diam: r.waktu < 0 });
    // Setelah finish mesin menjauh, lalu diam saat tabel hasil muncul.
    const jauh = this.sejakFinish < 0 ? 0 : -this.sejakFinish * 9;
    const tutup = berhenti || jauh < -40 || (!this.latihan && r.waktu < 0 && !this.sudah.has("nyala"));
    const M = MESIN;
    const vol = (terbang ? M.udara : 0) + (g.pindah > 0 ? M.pindahVol : 0) + (1 - g.beban) * M.lepasGas + (k.pusing > 0 ? -5 : 0) + jauh;
    const kencang = Math.max(0, Math.min(1, (g.rpm - 0.38) / 0.5));
    const PENUH = 104;
    L["mesin.rendah"]!.atur(tutup ? -99 : M.volRendah + vol - kencang * 3, (g.rpm * PENUH * M.rendah * this.bentuk.rendah) / 46, 0, 0.03);
    L["mesin.tinggi"]!.atur(tutup || kencang <= 0.02 ? -99 : M.volTinggi + vol + 20 * Math.log10(kencang) + (boost ? 2 : 0), g.rpm * M.tinggi * this.bentuk.tinggi, 0, 0.03);
    const t = audio.ctx!.currentTime;
    const buka = M.tutup[0] + (M.tutup[1] - M.tutup[0]) * kencang * (0.35 + 0.65 * g.beban);
    this.saring!.frequency.setTargetAtTime(buka * this.bentuk.buka, t, 0.04);
    const goa = r.jalur.semua[k.di.r]!.bagian[k.di.i]!.id === "goa";
    // Gema hanya disambung selama di goa, karena paling berat dihitung.
    if (goa) { if (this.sejakGoa < 0) this.kirimGema!.connect(this.gema!); this.sejakGoa = t; }
    else if (this.sejakGoa >= 0 && t - this.sejakGoa > 2) { this.kirimGema!.disconnect(); this.sejakGoa = -1; }
    this.kirimGema!.gain.setTargetAtTime(goa ? dariDb(M.goa) : 0, t, 0.25);

    const jalan = tutup || v < 0.04;
    L["jalan.angin"]!.atur(tutup || (v < 0.25 && !terbang) ? -99 : (terbang ? M.anginUdara : M.angin) + 34 * Math.log10(Math.max(0.2, Math.min(1.3, v))) + (boost ? 4 : 0) + jauh, 0.75 + v * 0.45 + (terbang ? 0.15 : 0), 0, 0.12);
    const [bv, bn] = BAN[k.medan];
    L["jalan.ban"]!.atur(jalan || terbang ? -99 : M.ban + bv + 24 * Math.log10(Math.max(0.1, Math.min(1, v))) + jauh, bn * (0.6 + v * 0.5), 0, 0.05);
    L["jalan.kayu"]!.atur(jalan || terbang || k.medan !== "kayu" ? -99 : M.kayu + 14 * Math.log10(Math.max(0.1, v)) + jauh, 0.5 + v * 1.1, 0, 0.04);
    L["drift.decit"]!.atur(jalan || terbang || (k.drift === 0 && k.selip <= 0) ? -99 : M.decit + this.tingkatTadi, 0.88 + this.tingkatTadi * 0.09 + Math.abs(k.setir) * 0.06, 0, 0.06);
    L["nitro.api"]!.atur(tutup || !boost ? -99 : M.api + API[this.ukuran] + jauh, this.ukuran === "besar" ? 0.88 : 1.05, 0, boost ? 0.05 : 0.12);
    L["loncat.kibar"]!.atur(tutup || !k.udara || k.lamaUdara < 0.22 ? -99 : M.kibar, 0.9 + v * 0.4, 0, 0.1);
    this.kartLawan(dt, tutup && this.sejakFinish < 0, maks);
    if (!this.latihan) this.arena.gambar(berhenti || this.sejakFinish > 1.5);
    audio.tik();
  }

  /** Dua kart terdekat saja. Nadanya naik saat mendekat dan turun setelah lewat. */
  private kartLawan(dt: number, diam: boolean, maks: number) {
    const a = this.aku.kart;
    const dekat = this.r.peserta.filter((p) => p !== this.aku && (this.r.waktu >= 0 || this.latihan || this.sudah.has(`nyala${p.id}`)))
      .map((p) => ({ p, d: Math.hypot(p.kart.x - a.x, p.kart.z - a.z) })).filter((x) => x.d < MESIN.lawan.jauh).sort((x, y) => x.d - y.d).slice(0, MESIN.lawan.jumlah);
    for (const s of this.lawan) if (s.id !== null && !dekat.some((x) => x.p.id === s.id)) { s.s.atur(-99, undefined, 0, 0.05); s.sepi += dt; if (s.sepi > 0.2) { s.id = null; s.sepi = 0; } }
    for (const { p, d } of dekat) {
      const s = this.lawan.find((x) => x.id === p.id) ?? this.lawan.find((x) => x.id === null);
      if (!s) continue;
      s.id = p.id;
      s.sepi = 0;
      const q = p.kart;
      const n = Math.max(1, d);
      const menjauh = ((q.vx - a.vx) * (q.x - a.x) + (q.vz - a.vz) * (q.z - a.z)) / n;
      const doppler = Math.max(0.78, Math.min(1.28, 1 - menjauh / MESIN.lawan.doppler));
      const { db, pan } = audio.ruang(q, MESIN.lawan.jauh * 1.2);
      // Tiap lawan punya nada sedikit berbeda, supaya tidak menyatu jadi satu dengungan.
      const nada = 0.9 + ((p.id.charCodeAt(0) * 7) % 10) * 0.022;
      s.s.atur(diam ? -99 : MESIN.lawan.vol + db, ((putaranDari(Math.max(0, laju(q)) / maks) * 104) / 74) * nada * doppler, pan, 0.06);
    }
  }
  private siapkanLoop(): boolean {
    if (!audio.siap(...LOOP)) return false;
    const c = audio.ctx!;
    const M = MESIN.tajam;
    this.saring = new BiquadFilterNode(c, { type: "lowpass", frequency: MESIN.tutup[0], Q: 0.5 });
    this.tajam = new BiquadFilterNode(c, { type: "peaking", frequency: M.f, Q: M.q, gain: M.db });
    this.saring.connect(this.tajam).connect(audio.tujuan("mesin"));
    // Gema goa: ekor desis 0,9 detik yang meredup, dibuat sekali.
    const ekor = new Kanvas(0.9, acakSuara(5)).desis({ f: 1100, lama: 0.9, vol: 0.5, q: 0.5, serang: 0.002, luruh: 6 });
    // Convolver menolak sample rate yang berbeda dari context, jadi disesuaikan dulu.
    const b = new AudioBuffer({ length: Math.floor((ekor.d.length * c.sampleRate) / SR), sampleRate: c.sampleRate });
    const isi = b.getChannelData(0);
    for (let i = 0; i < isi.length; i++) isi[i] = ekor.d[Math.floor((i * SR) / c.sampleRate)]!;
    this.gema = new ConvolverNode(c, { buffer: b });
    this.kirimGema = new GainNode(c, { gain: 0 });
    this.tajam.connect(this.kirimGema);
    this.gema.connect(audio.tujuan("mesin"));
    this.loop = {};
    for (const n of LOOP) if (n !== "mesin.lawan") this.loop[n] = audio.loop(n, { ke: n.startsWith("mesin") ? this.saring : undefined })!;
    this.lawan = Array.from({ length: MESIN.lawan.jumlah }, () => ({ s: audio.loop("mesin.lawan", { posisi: true })!, id: null, sepi: 0 }));
    return true;
  }
  /** Untuk tes. */
  keadaan() { return { rpm: this.gigi.rpm, gigi: this.gigi.gigi, gigiSeharusnya: gigiDari(Math.max(0, laju(this.aku.kart)) / this.r.jalur.T.kecepatanMaks) }; }

  hancur() {
    audio.hentikanSemua();
    this.buang();
    const simpul = [this.saring, this.tajam, this.kirimGema, this.gema];
    setTimeout(() => { for (const s of simpul) s?.disconnect(); }, 200);
    this.loop = null;
    this.lawan = [];
  }
}
