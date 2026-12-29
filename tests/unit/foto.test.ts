import { describe, expect, test } from "vitest";
import { batasiLetak, dariAdegan, gainMuka, hangatMuka, keAdegan, kurva, melayang, orangBaru, rapikan, yTempel, Z_MAKS, Z_MIN, zoomDi } from "../../client/foto/adegan";
import { FRAME, SKALA, UKURAN } from "../../client/foto/data/frame";
import { LATAR } from "../../client/foto/data/latar";
import { gabungNama, isiTeks, namaBerkas, pngBersih, tanggalKini } from "../../client/foto/gambar/susun";
import { cukupTerang, saranMuka } from "../../client/foto/layar/cekKamera";
import { majuCetak } from "../../client/foto/layar/hasil";
import { rapikanNamaFoto } from "../../client/foto/layar/pilih";
import { buatPagar, kotakBlur, maskMasukAkal, matangkan, type MukaTerukur, pagari, redamKedip, ubahUkuran, ukurMuka } from "../../client/foto/otak/potong";

const muka = (x: number, y: number, w = 0.16, h = 0.28, terang = 0.55, puncak = 0.75): MukaTerukur => ({ x, y, w, h, terang, puncak, kulit: [0.7, 0.55, 0.45] });

describe("memotong orang", () => {
  test("blur dan perbesaran menjaga nilai rata", () => {
    const d = new Float32Array(20 * 12).fill(0.4);
    const o = new Float32Array(d.length);
    kotakBlur(d, 20, 12, 3, o, new Float32Array(d.length));
    for (const v of o) expect(v).toBeCloseTo(0.4, 5);
    for (const v of ubahUkuran(d, 20, 12, 33, 7)) expect(v).toBeCloseTo(0.4, 5);
  });
  test("kedipan kecil diredam, gerakan besar langsung diikuti", () => {
    const lalu = new Float32Array([0.5, 0]);
    redamKedip(lalu, new Float32Array([0.56, 1]));
    expect(lalu[0]!).toBeGreaterThan(0.5);
    expect(lalu[0]!).toBeLessThan(0.54);
    expect(lalu[1]!).toBe(1);
  });
  test("pagar teliti membuang benda yang salah dikira orang, dan menambal yang luput", () => {
    const [w, h] = [64, 64];
    const kotak = (x0: number, x1: number) => (_: unknown, i: number) => (i % w >= x0 && i % w < x1 ? 1 : 0);
    const teliti = Float32Array.from({ length: w * h }, kotak(20, 44));
    // Model cepat: ikut membawa bantal di kiri, bolong di tengah badan, dan tepinya geser 2 piksel karena orangnya bergerak.
    const cepat = Float32Array.from({ length: w * h }, (_, i) => { const x = i % w; return (x < 8 || (x >= 22 && x < 46)) && !(x > 30 && x < 33) ? 1 : 0; });
    pagari(cepat, buatPagar(teliti, w, h, 5));
    const b = 32 * w;
    expect(cepat[b + 3]).toBe(0);
    expect(cepat[b + 31]).toBe(1);
    expect(cepat[b + 45]!).toBeGreaterThan(0.8);
    expect(cepat[b + 21]!).toBe(0);
  });
  test("mask kacau dikenali", () => {
    const n = 64 * 64;
    expect(maskMasukAkal(Float32Array.from({ length: n }, (_, i) => (i % 64 > 20 && i % 64 < 44 ? 1 : 0)))).toBe(true);
    expect(maskMasukAkal(new Float32Array(n).fill(NaN))).toBe(false);
    expect(maskMasukAkal(new Float32Array(n).fill(1))).toBe(false);
    expect(maskMasukAkal(new Float32Array(n).fill(0.5))).toBe(false);
  });
  test("tepi mask kasar menempel ke tepi warna, dan warna latar lama tidak tersisa", () => {
    // Orang merah di atas latar hijau, dengan mask setengah ukuran yang buram dan meleset 2 piksel, seperti di foto asli.
    const [w, h, kw, kh] = [640, 90, 320, 45];
    const benar = (x: number) => Math.min(1, Math.max(0, (x - 200) / 6)) * Math.min(1, Math.max(0, (440 - x) / 6));
    const px = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = benar(x); px.set([190 * a + 30 * (1 - a), 40 * a + 200 * (1 - a), 50 * a + 60 * (1 - a), 255], (y * w + x) * 4); }
    const kasar = Float32Array.from({ length: kw * kh }, (_, i) => { const x = (i % kw) * 2; return Math.min(1, Math.max(0, (x - 194) / 14)) * Math.min(1, Math.max(0, (448 - x) / 14)); });
    const r = matangkan(px, w, h, kasar, kw, kh);
    const b = 45 * w;
    expect(r.alfa[b + 320]).toBe(255);
    expect(r.alfa[b + 100]).toBe(0);
    let beda = 0;
    let sisa = 0;
    for (let x = 190; x < 216; x++) { beda += Math.abs(r.alfa[b + x]! / 255 - benar(x)); sisa = Math.max(sisa, (r.warna[(b + x) * 4 + 1]! - 40) / 160 * (r.alfa[b + x]! / 255)); }
    // Rata-rata meleset kurang dari 10%, dan hijau yang ikut terbawa ke latar baru kurang dari sepertiga.
    expect(beda / 26).toBeLessThan(0.1);
    expect(sisa).toBeLessThan(0.33);
  });
  test("terang muka diukur dari kulit, bukan dari latar", () => {
    const [w, h] = [96, 54];
    const px = new Uint8ClampedArray(w * h * 4).fill(255);
    for (let y = 10; y < 40; y++) for (let x = 36; x < 60; x++) px.set([120, 84, 66, 255], (y * w + x) * 4);
    const m = ukurMuka(px, w, h, { x: 36 / w, y: 10 / h, w: 24 / w, h: 30 / h });
    expect(m.terang).toBeCloseTo((0.299 * 120 + 0.587 * 84 + 0.114 * 66) / 255, 2);
  });
});

describe("rapikan otomatis", () => {
  test("muka gelap diangkat, muka cukup terang dibiarkan, dan kulit gelap tidak diputihkan", () => {
    const gelap = gainMuka({ terang: 0.22, puncak: 0.32 });
    expect(kurva(gelap, 0.22)).toBeGreaterThan(0.4);
    expect(gainMuka({ terang: 0.56, puncak: 0.8 })).toBe(1);
    // Kulit gelap dengan kilau terang berarti cahayanya sudah cukup.
    const kulitGelap = gainMuka({ terang: 0.3, puncak: 0.72 });
    expect(kurva(kulitGelap, 0.3)).toBeLessThan(0.52);
    expect(gainMuka({ terang: 0.85, puncak: 0.98 })).toBeLessThan(1);
  });
  test("lampu kebiruan dihangatkan, lampu kuning didinginkan", () => {
    expect(hangatMuka([0.5, 0.5, 0.56])).toBeGreaterThan(0.2);
    expect(hangatMuka([0.8, 0.55, 0.25])).toBeLessThan(-0.05);
  });
  test("kepala tidak terpotong dan badan menyentuh bawah, di semua bentuk foto", () => {
    for (const aspek of [1.34, 1.5, 1.29, 0.98, 0.93, 0.8]) for (const m of [[muka(0.42, 0.3)], [muka(0.1, 0.1)], [muka(0.75, 0.45)], [muka(0.2, 0.3), muka(0.55, 0.32)], [muka(0.05, 0.25), muka(0.8, 0.3)]]) {
      const o = rapikan(orangBaru(), m, 16 / 9, aspek);
      expect(melayang(o)).toBeLessThan(1e-6);
      for (const x of m) {
        const [, atas] = keAdegan(o, 16 / 9, aspek, x.x, x.y - x.h * 0.3);
        expect(atas).toBeGreaterThan(-0.12);
        // Muka yang tidak kelewat jauh satu sama lain selalu masuk area cetak.
        if (m.length === 1 || Math.abs(m[0]!.x - m[1]!.x) < 0.4) { const [u] = keAdegan(o, 16 / 9, aspek, x.x + x.w / 2, x.y); expect(u, `aspek ${aspek}`).toBeGreaterThan(0); expect(u).toBeLessThan(aspek); }
      }
    }
  });
  test("titik tengah dua muka jadi pusat foto", () => {
    const o = rapikan(orangBaru(), [muka(0.3, 0.3), muka(0.5, 0.3)], 16 / 9, 4 / 3);
    const [u] = keAdegan(o, 16 / 9, 4 / 3, 0.48, 0.4);
    expect(u).toBeCloseTo(2 / 3, 2);
  });
});

describe("menggeser dan membesarkan", () => {
  test("koordinat bolak-balik sama, termasuk saat dicermin dan dijungkir", () => {
    for (const mirror of [true, false]) for (const jungkir of [true, false]) {
      const o = { ...orangBaru(), mirror, jungkir, letak: { x: 0.2, y: -0.1, z: 1.7 } };
      const [X, Y] = keAdegan(o, 16 / 9, 1.3, 0.3, 0.8);
      const [u, v] = dariAdegan(o, 16 / 9, 1.3, X, Y);
      expect(u).toBeCloseTo(0.3, 6);
      expect(v).toBeCloseTo(0.8, 6);
    }
  });
  test("zoom dibatasi 0,4 sampai 2,5 kali, dan titik di bawah kursor tidak bergerak", () => {
    const o = orangBaru();
    const t = dariAdegan(o, 16 / 9, 1.3, 0.4, 0.3);
    o.letak = zoomDi(o.letak, 1.8, 0.4, 0.3, 1.3);
    const s = dariAdegan(o, 16 / 9, 1.3, 0.4, 0.3);
    expect(s[0]).toBeCloseTo(t[0], 6);
    expect(s[1]).toBeCloseTo(t[1], 6);
    expect(zoomDi(o.letak, 9, 0, 0, 1).z).toBe(Z_MAKS);
    expect(zoomDi(o.letak, 0.01, 0, 0, 1).z).toBe(Z_MIN);
    expect(Math.abs(batasiLetak({ x: 99, y: -99, z: 1 }, 16 / 9, 1).x)).toBeLessThan(2);
  });
  test("tempel ke bawah menutup potongan badan, juga saat dijungkir", () => {
    for (const jungkir of [true, false]) {
      const o = { ...orangBaru(), jungkir, letak: { x: 0, y: jungkir ? 0.1 : -0.1, z: 0.4 } };
      expect(melayang(o)).toBeGreaterThan(0.1);
      o.letak.y = yTempel(o);
      expect(melayang(o)).toBeLessThan(1e-9);
    }
  });
});

describe("saran cek kamera", () => {
  test("semua saran sesuai jumlah nama dan muka", () => {
    expect(saranMuka([], ["Delf", ""], true)).toContain("belum kelihatan");
    expect(saranMuka([muka(0.4, 0.3)], ["Delf", "Kirana"], true)).toBe("Ajak dia masuk frame dong");
    expect(saranMuka([muka(0.4, 0.3)], ["Delf", "Kirana"], false)).toBeNull();
    expect(saranMuka([muka(0, 0.3), muka(0.5, 0.3)], ["Delf", "Kirana"], true)).toContain("Rapat dikit");
    expect(saranMuka([muka(0.3, 0.3), muka(0.55, 0.3)], ["Delf", "Kirana"], true)).toBeNull();
  });
  test("kulit gelap yang kena cahaya cukup tidak dibilang gelap", () => {
    expect(cukupTerang([muka(0.4, 0.3, 0.16, 0.28, 0.24, 0.6)])).toBe(true);
    expect(cukupTerang([muka(0.4, 0.3, 0.16, 0.28, 0.14, 0.24)])).toBe(false);
  });
});

describe("frame, nama, dan PNG", () => {
  test("hati hanya muncul kalau ada dua nama", () => {
    const i = { tanggal: "29 Des 2026", merek: true };
    expect(gabungNama(["Delf", ""])).toBe("Delf");
    expect(gabungNama(["Delf", "  "])).toBe("Delf");
    expect(gabungNama(["Delf", "Kirana"])).toBe("Delf ♥ Kirana");
    expect(isiTeks("{inisial}", { ...i, nama: ["Delf", ""] })).toBe("D");
    expect(isiTeks("{inisial}", { ...i, nama: ["Delf", "kirana"] })).toBe("D♥K");
    expect(isiTeks("{hari}, {tanggal}", { ...i, nama: ["", ""] })).toBe("Selasa, 29 Des 2026");
    expect(isiTeks("Kursi {nomor}", { ...i, tanggal: null, nama: ["", ""] })).toBe("");
  });
  test("nama maksimal 14 huruf dan nama file aman", () => {
    expect(rapikanNamaFoto("  Bartholomeus Agung")).toBe("Bartholomeus A");
    expect(rapikanNamaFoto("a\u0000b♥c")).toBe("abc");
    expect(namaBerkas(["Délf!", "Ki ra/na"], new Date(2026, 11, 29))).toBe("sepermainan-de-lf-ki-ra-na-2026-12-29.png");
    expect(namaBerkas(["", ""], new Date(2026, 0, 5))).toBe("sepermainan-kita-2026-01-05.png");
    expect(tanggalKini(new Date(2026, 11, 29))).toBe("29 Des 2026");
  });
  test("semua frame punya ukuran, jumlah foto, dan tempat nama yang benar", () => {
    const JUMLAH = { strip: 4, lebar: 3, grid: 4, tunggal: 1 };
    const PNG = { strip: [1200, 3600], lebar: [3600, 1200], grid: [2400, 2400], tunggal: [2400, 3000] };
    expect(new Set(FRAME.map((f) => f.id)).size).toBe(FRAME.length);
    for (const f of FRAME) {
      const u = UKURAN[f.bentuk];
      expect(f.foto, f.id).toHaveLength(JUMLAH[f.bentuk]);
      expect([u.w * SKALA, u.h * SKALA], f.id).toEqual(PNG[f.bentuk]);
      for (const k of f.foto) { expect(k.x, f.id).toBeGreaterThanOrEqual(0); expect(k.x + k.w, f.id).toBeLessThanOrEqual(u.w); expect(k.y + k.h, f.id).toBeLessThanOrEqual(u.h); expect(k.w / k.h, f.id).toBeGreaterThan(0.7); expect(k.w / k.h, f.id).toBeLessThan(1.75); }
      expect(f.teks.some((t) => t.isi.includes("{nama}")), f.id).toBe(true);
      // Huruf di atas 256 piksel digambar browser dengan cara lain, dan tepinya tidak lagi sama persis di dua laptop.
      for (const t of f.teks) expect(t.ukuran * SKALA, f.id).toBeLessThanOrEqual(255);
      expect(f.teks.some((t) => /\{(tanggal|hari|nomor)\}/.test(t.isi)), f.id).toBe(true);
      for (const isi of [f.bawah(), f.atas()]) { expect(isi, f.id).not.toMatch(/undefined|NaN|<text/); expect((isi.match(/<g/g) ?? []).length, f.id).toBe((isi.match(/<\/g>/g) ?? []).length); }
    }
  });
  test("semua latar punya data cahaya dan gambar", () => {
    expect(new Set(LATAR.map((l) => l.id)).size).toBe(LATAR.length);
    for (const l of LATAR) {
      expect(Boolean(l.belakang) || Boolean(l.foto) || Boolean(l.warna), l.id).toBe(true);
      expect(Math.hypot(...l.cahaya.arah), l.id).toBeGreaterThan(0.3);
      for (const v of [...l.cahaya.warna, l.cahaya.terang]) { expect(v, l.id).toBeGreaterThanOrEqual(0); expect(v, l.id).toBeLessThanOrEqual(1); }
      if (l.belakang) { expect(l.tengah, l.id).toBeDefined(); expect(l.depan, l.id).toBeDefined(); for (const isi of [l.belakang(), l.tengah!(), l.depan!()]) expect(isi, l.id).not.toMatch(/undefined|NaN/); }
    }
  });
  test("PNG akhir tidak membawa metadata", () => {
    const kotak = (jenis: string, isi: number[]) => { const b = new Uint8Array(12 + isi.length); new DataView(b.buffer).setUint32(0, isi.length); b.set([...jenis].map((c) => c.charCodeAt(0)), 4); b.set(isi, 8); return b; };
    const asli = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), kotak("IHDR", [1, 2, 3]), kotak("tEXt", [9, 9]), kotak("eXIf", [1]), kotak("tIME", [2]), kotak("IDAT", [5, 6]), kotak("iTXt", [3]), kotak("IEND", [])];
    const gabung = new Uint8Array(asli.reduce((n, x) => n + x.length, 0));
    let p = 0;
    for (const x of asli) { gabung.set(x, p); p += x.length; }
    const teks = String.fromCharCode(...pngBersih(gabung));
    expect(teks).toMatch(/IHDR.*IDAT.*IEND/s);
    expect(teks).not.toMatch(/tEXt|eXIf|tIME|iTXt/);
  });
  test("kertas keluar bertahap: maju, berhenti, maju lagi", () => {
    let tadi = 0;
    let berhenti = 0;
    for (let t = 0; t <= 1; t += 0.002) { const { maju, motor } = majuCetak(t); expect(maju).toBeGreaterThanOrEqual(tadi - 1e-9); if (!motor && t < 1) berhenti++; tadi = maju; }
    expect(majuCetak(1).maju).toBe(1);
    expect(berhenti).toBeGreaterThan(100);
  });
});
