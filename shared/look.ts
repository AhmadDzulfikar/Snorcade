export type Jenis = "cowok" | "cewek";
/** Tampilan karakter. Semua berupa index atau saklar, jadi gampang divalidasi dan kecil di jaringan. */
export interface Look {
  jenis: Jenis;
  kulit: number;
  kepala: "rambut" | "kerudung";
  rambut: number;
  warnaRambut: number;
  kerudung: number;
  warnaKerudung: number;
  mata: number;
  mulut: number;
  /** Kumis tipis untuk cowok, blush untuk cewek. */
  aksen: boolean;
  kacamata: boolean;
  baju: number;
  warnaBaju: number;
  bawahan: number;
  warnaBawahan: number;
  sepatu: number;
  topi: boolean;
  tas: boolean;
  peci: boolean;
  headphone: boolean;
  bando: boolean;
  pita: boolean;
}
export const PILIHAN = {
  cowok: {
    rambut: ["Cepak", "Belah tengah", "Keriting", "Gondrong", "Undercut", "Poni", "Jabrik", "Ikal pendek"],
    baju: ["Kaos", "Kemeja", "Hoodie", "Jaket", "Batik"],
    bawahan: ["Celana panjang", "Celana pendek"],
    aksesori: ["topi", "peci", "headphone", "tas"],
    aksen: "Kumis tipis",
  },
  cewek: {
    rambut: ["Bob", "Panjang lurus", "Keriting", "Kuncir kuda", "Cepol dua", "Kepang dua", "Ikal panjang", "Cepol tinggi"],
    baju: ["Kaos", "Blouse", "Hoodie", "Cardigan", "Dress", "Batik"],
    bawahan: ["Celana panjang", "Rok panjang", "Rok pendek"],
    aksesori: ["bando", "pita", "topi", "tas"],
    aksen: "Blush",
  },
} as const;
export const KERUDUNG = ["Segi empat", "Pashmina", "Bergo", "Turban"] as const;
export const AKSESORI = ["topi", "tas", "peci", "headphone", "bando", "pita"] as const;
export type Aksesori = (typeof AKSESORI)[number];
/** Dipakai di kepala, jadi cuma satu yang boleh dipilih. */
export const DI_KEPALA: readonly Aksesori[] = ["topi", "peci", "headphone", "bando", "pita"];
/** Jumlah pilihan yang sama untuk cowok dan cewek. */
export const JUMLAH = { kulit: 6, warnaRambut: 8, kerudung: 4, warnaKerudung: 8, mata: 5, mulut: 4, warnaBaju: 8, warnaBawahan: 6, sepatu: 4 } as const;
const SAKLAR = ["aksen", "kacamata", ...AKSESORI] as const;
const KUNCI = ["jenis", "kepala", "rambut", "baju", "bawahan", ...Object.keys(JUMLAH), ...SAKLAR];

export interface Profile { name: string; look: Look }
export const NAMA_MAKS = 12;

/** Rapikan nama: buang karakter kontrol, rapatkan spasi, maksimal 12 karakter. */
export function rapikanNama(s: string): string {
  const bersih = s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, "").replace(/\s+/g, " ").trimStart();
  return [...bersih].slice(0, NAMA_MAKS).join("");
}

/** Cek lengkap, termasuk pilihan yang cuma ada di salah satu jenis. Dipakai client dan server. */
export function lookSah(v: unknown): v is Look {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  if (o.jenis !== "cowok" && o.jenis !== "cewek") return false;
  const p = PILIHAN[o.jenis];
  const angka = (k: string, n: number) => Number.isInteger(o[k]) && (o[k] as number) >= 0 && (o[k] as number) < n;
  return Object.keys(o).length === KUNCI.length && KUNCI.every((k) => k in o) &&
    (o.kepala === "rambut" || (o.kepala === "kerudung" && o.jenis === "cewek")) &&
    angka("rambut", p.rambut.length) && angka("baju", p.baju.length) && angka("bawahan", p.bawahan.length) &&
    Object.entries(JUMLAH).every(([k, n]) => angka(k, n)) && SAKLAR.every((k) => typeof o[k] === "boolean") &&
    AKSESORI.every((a) => !o[a] || (p.aksesori as readonly string[]).includes(a));
}

/** Karakter acak. Kerudung sengaja tidak pernah dipilihkan. */
export function lookAcak(jenis: Jenis, rnd: () => number = Math.random): Look {
  const p = PILIHAN[jenis];
  const n = (k: number) => Math.floor(rnd() * k);
  const kepala = rnd() < 0.35 ? p.aksesori[n(3)] : null;
  return {
    jenis, kulit: n(JUMLAH.kulit), kepala: "rambut", rambut: n(p.rambut.length), warnaRambut: n(JUMLAH.warnaRambut),
    kerudung: n(JUMLAH.kerudung), warnaKerudung: n(JUMLAH.warnaKerudung), mata: n(JUMLAH.mata), mulut: n(JUMLAH.mulut),
    aksen: rnd() < 0.3, kacamata: rnd() < 0.2, baju: n(p.baju.length), warnaBaju: n(JUMLAH.warnaBaju),
    bawahan: n(p.bawahan.length), warnaBawahan: n(JUMLAH.warnaBawahan), sepatu: n(JUMLAH.sepatu),
    topi: kepala === "topi", peci: kepala === "peci", headphone: kepala === "headphone", bando: kepala === "bando", pita: kepala === "pita", tas: rnd() < 0.25,
  };
}

/** Yang masih bisa dibawa dari karakter versi lama (sebelum ada pilihan cowok dan cewek). */
export function dariLama(v: unknown): Pick<Look, "kulit" | "warnaBaju"> | null {
  if (typeof v !== "object" || v === null || !("penutup" in v)) return null;
  const o = v as Record<string, unknown>;
  const angka = (x: unknown, n: number) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < n ? (x as number) : 0);
  // Urutan warna baju baru sengaja sama dengan urutan baju lama.
  return { kulit: angka(o.kulit, JUMLAH.kulit), warnaBaju: angka(o.baju, JUMLAH.warnaBaju) };
}
