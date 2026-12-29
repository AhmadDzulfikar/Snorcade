import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { orangBaru } from "../../client/foto/adegan";
import { bacaTangan, type Gestur, Tahan } from "../../client/foto/efek/gestur";
import { type AdeganEfek, hatiBertemu, kenaTokoh, type Kepala, kunciOrang, LAMA_JEJAK, LAMA_TERBANG, Pelacak, Pengamat, tokohDari } from "../../client/foto/efek/keadaan";
import type { Titik } from "../../client/foto/otak/pesan";

/** Titik tangan yang dibaca MediaPipe dari foto tangan sungguhan. */
const FOTO = JSON.parse(readFileSync("tests/bahan/tangan.json", "utf8")) as Record<string, { w: number; h: number; t: { nama: string; skor: number; titik: [number, number, number][] }[] }>;
type Tgn = { titik: Titik[]; nama: string; skor: number; aspek: number };
const ambil = (f: string, k = 0): Tgn => { const r = FOTO[f]!; const t = r.t[k]!; return { nama: t.nama, skor: t.skor, aspek: r.w / r.h, titik: t.titik.map(([x, y, z]) => ({ x, y, z })) }; };
/** Putar, cerminkan, dan goyangkan sedikit, seperti tangan yang bergerak di depan kamera. */
function ubah(t: Tgn, sudut: number, cermin: boolean, goyang: number, rnd: () => number): Tgn {
  const [c, s] = [Math.cos(sudut), Math.sin(sudut)];
  const besar = Math.hypot((t.titik[9]!.x - t.titik[0]!.x) * t.aspek, t.titik[9]!.y - t.titik[0]!.y);
  return { ...t, nama: "None", skor: 0, titik: t.titik.map((p) => { let x = (p.x - 0.5) * t.aspek; const y = p.y - 0.5; if (cermin) x = -x; const g = () => (rnd() - 0.5) * 2 * goyang * besar; return { x: (x * c - y * s + g()) / t.aspek + 0.5, y: x * s + y * c + g() + 0.5, z: p.z }; }) };
}
const acak = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
/** Dua jari rapat dengan jempol terbuka: jari tengah dari foto peace diputar menempel ke telunjuk, jempolnya dari foto jempol. */
function pistol(): Tgn {
  const v = ambil("victory.jpg");
  const p = v.titik.map((q) => ({ ...q }));
  const a = Math.atan2(p[8]!.y - p[5]!.y, (p[8]!.x - p[5]!.x) * v.aspek);
  const b = Math.atan2(p[12]!.y - p[9]!.y, (p[12]!.x - p[9]!.x) * v.aspek);
  const besar = Math.hypot((p[9]!.x - p[0]!.x) * v.aspek, p[9]!.y - p[0]!.y);
  for (const i of [10, 11, 12]) { const [x, y] = [(p[i]!.x - p[9]!.x) * v.aspek, p[i]!.y - p[9]!.y]; const d = a - b; p[i] = { x: p[9]!.x + (x * Math.cos(d) - y * Math.sin(d)) / v.aspek, y: p[9]!.y + x * Math.sin(d) + y * Math.cos(d), z: 0 }; }
  // Jempol menjauh tegak lurus dari jari.
  const luar = Math.sign((p[5]!.x - p[17]!.x) * v.aspek) || 1;
  [2, 3, 4].forEach((i, k) => { const j = besar * (0.35 + k * 0.32); p[i] = { x: p[1]!.x + (luar * j) / v.aspek, y: p[1]!.y - j * 0.35, z: 0 }; });
  return { ...v, titik: p, nama: "None", skor: 0 };
}

describe("membaca gestur dari foto tangan", () => {
  const CONTOH: [string, Tgn, Gestur][] = [["satu jari", ambil("pointing_up.jpg"), "tunjuk"], ["satu jari, jempol terbuka", ambil("pistol.jpg"), "tunjuk"], ["satu jari ke samping", ambil("pistol2.jpg"), "tunjuk"], ["dua jari terbuka", ambil("victory.jpg"), "peace"], ["dua jari rapat dan jempol", pistol(), "pistol"], ["telapak", ambil("left_hands.jpg", 1), "telapak"], ["telapak kebalik", ambil("right_hands.jpg", 0), "telapak"], ["jempol", ambil("thumb_up.jpg"), "jempol"]];
  test.each(CONTOH)("%s", (_n, t, mau) => { expect(bacaTangan(t, t.aspek).gestur).toBe(mau); });
  test("kepalan dan tanda oke tidak memicu apa pun", () => { for (const f of ["fist.jpg", "oke.jpg"]) { const t = ambil(f); expect(bacaTangan(t, t.aspek).gestur, f).toBeNull(); } });
  test("satu jari, dua jari rapat, dan dua jari terbuka tidak tertukar walau diputar, dicermin, dan bergetar", () => {
    const r = acak(7);
    let salah = 0;
    let kenal = 0;
    let n = 0;
    for (const [, t, mau] of CONTOH.slice(0, 5)) for (let i = 0; i < 240; i++) {
      const g = bacaTangan(ubah(t, (i / 240) * Math.PI * 2, i % 2 === 1, 0.035, r), t.aspek).gestur;
      n++;
      if (g === mau) kenal++; else if (g !== null) salah++;
    }
    expect(salah).toBe(0);
    expect(kenal / n).toBeGreaterThan(0.93);
  });
  test("arah tunjukan mengikuti jari", () => {
    const t = ambil("pointing_up.jpg");
    const g = bacaTangan(t, t.aspek);
    expect(g.arah[1]).toBeLessThan(-0.9);
    const k = bacaTangan(ubah(t, Math.PI / 2, false, 0, () => 0.5), t.aspek);
    expect(k.arah[0]).toBeGreaterThan(0.9);
  });
  test("harus ditahan 0,3 detik, dan tidak putus karena satu bacaan hilang", () => {
    const h = new Tahan();
    expect(h.perbarui("petir", 0)).toBeNull();
    expect(h.perbarui("petir", 200)).toBeNull();
    expect(h.perbarui("petir", 310)).toBe("petir");
    expect(h.perbarui(null, 420)).toBe("petir");
    expect(h.perbarui("petir", 500)).toBe("petir");
    expect(h.perbarui(null, 900)).toBeNull();
    // Gestur lain yang lewat sekejap tidak memicu.
    expect(h.perbarui("pistol", 1000)).toBeNull();
    expect(h.perbarui("petir", 1100)).toBeNull();
  });
});

const kepala = (x: number, y = 0.4): Kepala => ({ x, y, r: 0.14, miring: 0, mulut: [x, y + 0.07] });
function dunia(kiri: number, kanan: number) {
  const orang = { ...orangBaru(), mirror: false };
  const p = new Pengamat(0, { hidup: { petir: true, pistol: true, cium: true, love: true }, gaya: {}, aks: [null, null], ag: "k" });
  const adegan = (): AdeganEfek => ({ orang, sumber: 16 / 9, aspek: 4 / 3, tokoh: p.paket.kepala.flatMap((k, o) => (k ? [tokohDari(k, kunciOrang(0, o), orang, 16 / 9, 4 / 3)] : [])) });
  p.lihatKepala([kepala(kiri), kepala(kanan)], [null, null], 0);
  return { p, adegan };
}
/** Tangan contoh dipindah ke satu titik di gambar kamera 16:9 dan diperkecil. */
function taruh(t: Tgn, x: number, y: number, tinggi: number, sudut = 0) {
  const u = ubah(t, sudut, false, 0, () => 0.5);
  const o = u.titik[0]!;
  const besar = Math.hypot((u.titik[9]!.x - o.x) * u.aspek, u.titik[9]!.y - o.y);
  const k = tinggi / besar;
  return { nama: "None", skor: 0, kanan: true, titik: u.titik.map((q) => ({ x: x + ((q.x - o.x) * u.aspek * k) / (16 / 9), y: y + (q.y - o.y) * k, z: 0 })) };
}

describe("efek mengenai pasangan", () => {
  test("petir keluar searah tunjukan dan berhenti di badan pasangan", () => {
    const { p, adegan } = dunia(0.3, 0.7);
    const t = taruh(ambil("pointing_up.jpg"), 0.4, 0.45, 0.09, Math.PI / 2);
    for (let ms = 0; ms <= 600; ms += 80) p.lihatTangan([t], 16 / 9, ms, adegan());
    const e = p.paket.aktif.find((x) => x.j === "petir")!;
    expect(e.o).toBe(0);
    expect(e.kena).toBe(kunciOrang(0, 1));
    expect(e.p!).toBeLessThan(0.5);
    // Dilepas: memudar, lalu hilang.
    for (let ms = 700; ms <= 1500; ms += 80) { p.lihatTangan([], 16 / 9, ms, adegan()); p.rapikan(ms); }
    expect(e.t1).not.toBeNull();
    p.rapikan(e.t1! + 450);
    expect(p.paket.aktif.some((x) => x.j === "petir")).toBe(false);
  });
  test("menunjuk ke arah lain tidak mengenai siapa pun", () => {
    const { p, adegan } = dunia(0.3, 0.7);
    const t = taruh(ambil("pointing_up.jpg"), 0.4, 0.5, 0.09);
    for (let ms = 0; ms <= 600; ms += 80) p.lihatTangan([t], 16 / 9, ms, adegan());
    expect(p.paket.aktif.find((x) => x.j === "petir")).toMatchObject({ kena: null });
  });
  test("pistol menembak berulang, dan bintangnya memantul dari badan", () => {
    const { p, adegan } = dunia(0.3, 0.7);
    const t = taruh(pistol(), 0.4, 0.45, 0.09, Math.PI / 2);
    for (let ms = 0; ms <= 1400; ms += 60) { p.lihatTangan([t], 16 / 9, ms, adegan()); p.rapikan(ms); }
    expect(p.paket.tembak.length).toBeGreaterThanOrEqual(3);
    for (const s of p.paket.tembak) { expect(s.kena).not.toBeNull(); expect(s.dx * s.kena![1] + s.dy * s.kena![2]).toBeLessThan(0); }
  });
  test("ciuman mendarat di pipi pasangan dan bekasnya bertahan 3 detik", () => {
    const { p, adegan } = dunia(0.3, 0.7);
    const wajah = (x: number, monyong: boolean) => { const titik = Array.from({ length: 478 }, () => ({ x, y: 0.4, z: 0 })); titik[10] = { x, y: 0.27, z: 0 }; titik[152] = { x, y: 0.53, z: 0 }; titik[33] = { x: x - 0.03, y: 0.36, z: 0 }; titik[263] = { x: x + 0.03, y: 0.36, z: 0 }; titik[13] = titik[14] = { x, y: 0.47, z: 0 }; return { titik, kerucut: monyong ? 0.9 : 0, corong: 0, buka: 0, senyum: 0 }; };
    for (let ms = 100; ms <= 700; ms += 90) p.lihatWajah([wajah(0.3, true), wajah(0.7, false)], 16 / 9, [null, null], ms, adegan());
    expect(p.paket.cium).toHaveLength(1);
    const c = p.paket.cium[0]!;
    expect(c).toMatchObject({ o: 0, ke: kunciOrang(0, 1), sisi: -1 });
    p.rapikan(c.t + LAMA_TERBANG + LAMA_JEJAK - 50);
    expect(p.paket.cium).toHaveLength(1);
    p.rapikan(c.t + LAMA_TERBANG + LAMA_JEJAK + 300);
    expect(p.paket.cium).toHaveLength(0);
  });
  test("sinar hanya mengenai badan yang ada di depannya", () => {
    const t = { kunci: 1, x: 0.4, y: 0.4, r: 0.12, miring: 0 };
    expect(kenaTokoh(0, 0.4, 1, 0, t, 2)!.d).toBeCloseTo(0.4 - 0.12 * 0.95, 1);
    expect(kenaTokoh(0, 0.4, -1, 0, t, 2)).toBeNull();
    expect(kenaTokoh(0, 0.4, 0, -1, t, 2)).toBeNull();
    expect(kenaTokoh(0, 0.4, 1, 0, t, 0.1)).toBeNull();
  });
});

describe("hati berdua", () => {
  /** Setengah hati: empat jari melengkung ke tengah, jempol turun ke tengah. `s` 1 untuk tangan kiri, -1 untuk kanan. */
  const setengah = (x: number, y: number, s: number, k = 0.11): Titik[] => {
    const p: [number, number][] = [[-1.5, 0.95], [-1.15, 0.75], [-0.85, 0.72], [-0.45, 0.82], [0, 1.0]];
    for (const g of [0, 0.16, 0.3, 0.42]) p.push([-1.05 + g * 0.2, -0.05 + g], [-0.78 + g * 0.2, -0.52 + g], [-0.4 + g * 0.2, -0.66 + g], [-0.02, -0.5 + g * 0.8]);
    return p.map(([a, b]) => ({ x: x + (a * s * k) / (16 / 9), y: y + b * k, z: 0 }));
  };
  test("dua orang yang mempertemukan setengah hati membuat satu hati besar", () => {
    expect(bacaTangan({ titik: setengah(0.5, 0.5, 1), nama: "None", skor: 0 }, 16 / 9).gestur).toBe("setengahHati");
    const orang = { ...orangBaru(), mirror: false };
    const p = new Pengamat(0, { hidup: { berdua: true }, gaya: {}, aks: [null, null], ag: "k" });
    const adegan = (): AdeganEfek => ({ orang, sumber: 16 / 9, aspek: 4 / 3, tokoh: [] });
    p.lihatKepala([kepala(0.3), kepala(0.7)], [null, null], 0);
    for (let ms = 0; ms <= 600; ms += 80) p.lihatTangan([setengah(0.495, 0.6, 1), setengah(0.505, 0.6, -1)].map((titik) => ({ titik, nama: "None", skor: 0, kanan: true })), 16 / 9, ms, adegan());
    const e = p.paket.aktif.filter((x) => x.j === "berdua");
    expect(e.map((x) => x.o).sort()).toEqual([0, 1]);
    const ke = (q: (typeof e)[number]) => ({ x: q.a[0] * (16 / 9), y: q.a[1], jx: q.a[2] * (16 / 9), jy: q.a[3], s: q.a[4], kunci: q.o, e: q });
    expect(hatiBertemu(ke(e[0]!), ke(e[1]!))).not.toBeNull();
    expect(hatiBertemu(ke(e[0]!), { ...ke(e[1]!), x: ke(e[1]!).x + 0.4 })).toBeNull();
  });
});

describe("dua orang di satu kamera", () => {
  test("tidak ada muka sama sekali, lalu muncul lagi, tidak membuat apa pun rusak", () => {
    const p = new Pengamat(0, { hidup: {}, gaya: {}, aks: ["nil", null], ag: "k" });
    for (const [k, t] of [[[], 0], [[kepala(0.4)], 100], [[], 200], [[], 900], [[kepala(0.6)], 1000], [[kepala(0.3), kepala(0.7)], 1100], [[], 5000]] as [Kepala[], number][]) { p.lihatKepala(k, k.map(() => null), t); p.rapikan(t); }
    expect(p.paket.kepala).toEqual([null, null]);
  });
  const A = [0.8, 0.2, 0.2, 0.1, 0.1, 0.1] as const;
  const B = [0.2, 0.3, 0.8, 0.5, 0.3, 0.2] as const;
  test("aksesori tetap ikut pemiliknya saat bertukar tempat, walau sempat saling menutupi", () => {
    const p = new Pelacak();
    expect(p.kenali([{ x: 0.3, y: 0.4, ciri: [...A] }, { x: 0.7, y: 0.4, ciri: [...B] }], 0)).toEqual([0, 1]);
    let t = 0;
    for (let i = 0; i <= 30; i++) {
      t += 100;
      const [xa, xb] = [0.3 + (i / 30) * 0.4, 0.7 - (i / 30) * 0.4];
      // Di tengah jalan salah satunya tertutup.
      const tutup = i > 11 && i < 19;
      const m = [{ x: xa, y: 0.4, ciri: [...A] as [number, number, number, number, number, number] }, ...(tutup ? [] : [{ x: xb, y: 0.4, ciri: [...B] as [number, number, number, number, number, number] }])].sort((q, w) => q.x - w.x);
      p.kenali(m, t);
    }
    // Sekarang yang baju merah ada di kanan, tapi nomornya tetap 0.
    expect(p.kenali([{ x: 0.3, y: 0.4, ciri: [...B] }, { x: 0.7, y: 0.4, ciri: [...A] }], t + 100)).toEqual([1, 0]);
  });
});
