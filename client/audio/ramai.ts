import { aturanSuara, type NamaSuara, SUARA } from "./mix";
import { keDb, keras, puncak } from "./olah";
import { RESEP_BALAP } from "./resep/balap";
import { RESEP_UMUM } from "./resep/umum";
import { SistemAudio, type Tetap, type Titik } from "./sistem";

export const LAMA_RAMAI = 10;
/** 6 kart, 3 item, ayam, NPC bicara, dan notifikasi dalam 10 detik. Dipakai halaman tes dan pengukuran. */
export function bikinRamai(s: SistemAudio) {
  const loop: Partial<Record<NamaSuara, Tetap | null>> = {};
  for (const n of ["musik.balap", "mesin.rendah", "mesin.tinggi", "jalan.angin", "jalan.ban", "nitro.api", "drift.decit"] as NamaSuara[]) loop[n] = s.loop(n, { tingkat: n === "musik.balap" ? 1 : undefined });
  const lawan = [0, 1].map(() => s.loop("mesin.lawan", { posisi: true }));
  s.dengarDari({ x: 0, y: 3, z: 0 }, { x: 1, y: 0, z: 0 });
  const di = (i: number, t: number): Titik => ({ x: Math.sin(t * 0.9 + i * 2) * 9, y: 0, z: -14 + Math.cos(t * 0.7 + i) * 16 });
  type Acara = [saat: number, nama: NamaSuara, o?: Parameters<SistemAudio["emit"]>[1]];
  const acara: Acara[] = [
    [0.1, "mulai.go"], [0.12, "mulai.klakson"], [0.15, "penonton.sorak", { tingkat: 3 }], [0.2, "mulai.sempurna"],
    [1.2, "gacha.buka"], [1.25, "gacha.kocok"], [2.05, "gacha.ngebut"], [2.1, "gacha.kilau"], [2.3, "nitro.besar"], [2.35, "mesin.letup"], [7.6, "bicara.oyen", { posisi: di(1, 2) }],
    [3, "loncat.whoop"], [3.2, "loncat.gaya"], [3.9, "mendarat.kayu"], [3.92, "mendarat.mantap"], [3.95, "nitro.kecil"],
    [4.4, "item.klepon", { posisi: di(2, 4), tingkat: 4 }], [4.42, "item.awan", { posisi: di(1, 5), tingkat: 4 }], [5.3, "jurus.telolet"], [4.45, "makhluk.ayam", { posisi: di(3, 4) }], [4.5, "notif.dikejar"], [4.75, "notif.dikejar"], [4.95, "notif.dikejar"], [5.1, "notif.dikejar"], [5.2, "notif.kena"], [5.2, "bentur"], [5.25, "mendarat.miring"],
    [6, "notif.mengenai"], [6.02, "notif.tangkis"], [6.05, "nitro.besar"], [6.1, "bicara.joni", { posisi: di(0, 6) }], [6.1, "makhluk.ayam", { posisi: di(1, 6), pelaku: "b" }], [6.12, "mendarat.air"], [6.15, "lap.baru"], [6.2, "cebur"], [6.25, "gacha.buka"],
    [7.5, "nitro.akhir"], [8, "finish.jepret"], [8.02, "finish.juara"], [8.05, "penonton.sorak", { tingkat: 3 }], [8.3, "finish.kembangApi"], [8.8, "finish.kembangApi"], [9, "hasil.tik"], [9.2, "hasil.ding"],
  ];
  for (let i = 0; i < 24; i++) acara.push([0.4 + i * 0.4, "bentur", { posisi: di(i % 5, i * 0.4), pelaku: String(i % 5) }]);
  acara.sort((a, b) => a[0] - b[0]);
  const hasil: { nama: NamaSuara; main: boolean; tingkat: number }[] = [];
  let ke = 0;
  return {
    hasil,
    /** Dipanggil tiap frame dengan waktu simulasi. */
    langkah(t: number) {
      const v = 0.5 + 0.5 * Math.sin(t * 0.8 - 1);
      const boost = (t > 2.3 && t < 5) || (t > 6 && t < 7.5);
      loop["musik.balap"]?.atur(0);
      loop["mesin.rendah"]?.atur(0, 0.6 + v * 0.5);
      loop["mesin.tinggi"]?.atur(-14 + v * 10, 0.6 + v * 0.45);
      loop["jalan.angin"]?.atur(-24 + v * 14, 0.8 + v * 0.5);
      loop["jalan.ban"]?.atur(-12, 0.6 + v * 0.6);
      loop["nitro.api"]?.atur(boost ? -3 : -99);
      loop["drift.decit"]?.atur(t % 3 > 2 ? -8 : -99);
      lawan.forEach((l, i) => { const r = s.ruang(di(i, t)); l?.atur(r.db - 3, 0.8 + 0.2 * Math.sin(t + i), r.pan); });
      while (ke < acara.length && acara[ke]![0] <= t) { const [, nama, o] = acara[ke++]!; hasil.push({ nama, main: s.emit(nama, o), tingkat: o?.tingkat ?? aturanSuara(nama).tingkat }); }
      s.tik();
    },
    selesai() { for (const l of [...Object.values(loop), ...lawan]) s.matikan(l); s.dengarDari(null); },
  };
}

/** Render simulasi ke gelombang stereo, lebih cepat dari waktu asli. */
export async function renderRamai(o: { batas?: number; tanpaLimiter?: boolean } = {}) {
  const sr = 44100;
  const c = new OfflineAudioContext(2, sr * LAMA_RAMAI, sr);
  const s = new SistemAudio();
  if (o.batas) s.batas = o.batas;
  s.daftarkan("umum", RESEP_UMUM);
  s.daftarkan("balap", RESEP_BALAP);
  s.pasang(c, true, o.tanpaLimiter);
  const r = bikinRamai(s);
  r.langkah(0);
  // Offline tidak punya frame, jadi simulasinya dijalankan tiap 1/60 detik lewat suspend.
  for (let i = 1; i < LAMA_RAMAI * 60; i++) void c.suspend(i / 60).then(() => { r.langkah(i / 60); return c.resume(); });
  const b = await c.startRendering();
  const [kiri, kanan] = [b.getChannelData(0), b.getChannelData(1)];
  const p = Math.max(puncak(kiri), puncak(kanan));
  let mentok = 0;
  let tekuk = 0;
  for (const d of [kiri, kanan]) for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]!); if (a >= 0.999) mentok++; if (a > 0.8) tekuk++; }
  return {
    kiri, kanan, sr, hasil: r.hasil,
    ukur: { puncakDb: keDb(p), kerasDb: keras(kiri, sr), mentok, /** Bagian yang masuk ke lengkungan pengaman, dalam persen. */ tekuk: (tekuk / (kiri.length * 2)) * 100, bersamaan: s.puncakBersamaan, batas: s.batas },
  };
}
/** WAV 16 bit stereo. */
export function jadiWav(kiri: Float32Array, kanan: Float32Array, sr: number): Uint8Array<ArrayBuffer> {
  const n = kiri.length;
  const v = new DataView(new ArrayBuffer(44 + n * 4));
  const teks = (i: number, t: string) => { for (let k = 0; k < t.length; k++) v.setUint8(i + k, t.charCodeAt(k)); };
  teks(0, "RIFF"); v.setUint32(4, 36 + n * 4, true); teks(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); teks(36, "data"); v.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, kiri[i]!)) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, kanan[i]!)) * 32767, true); }
  return new Uint8Array(v.buffer);
}
export const SEMUA_SUARA = Object.keys(SUARA) as NamaSuara[];
export { keras };
