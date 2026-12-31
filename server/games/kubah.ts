import { z } from "zod";
import type { Bunga } from "../../shared/barang";
import { ROOM_MAX } from "../../shared/config";
import { type AksiKubah, aksiKubah, type Bantuan, type Hasil, gerakKubah, keluarKubah, kubahBaru, LANGKAH_DANSA, masukKubah, pandangKubah, putusKubah, type RuangKubah, WAKTU_KUBAH } from "../../shared/kubah/aturan";
import type { TempatDuduk } from "../../shared/kubah/denah";
import { HARAPAN_MAKS, LAGU, MAKANAN, MINUMAN, PESAN_MAKS, TUMPUKAN } from "../../shared/kubah/menu";
import type { BikinGame } from "./kontrak";

const pilih = (n: number) => z.int().min(0).max(n - 1);
/** Teks bebas dari pemain. Panjangnya dihitung per huruf, dan karakter kontrol selain baris baru ditolak. */
const teks = (maks: number) => z.string().trim().min(1).max(maks * 8).refine((s) => [...s].length <= maks && !/[\p{Cf}\p{Zl}\p{Zp}]|(?!\n)\p{Cc}/u.test(s.replace(/\u200d|\ufe0f/g, "")));
const duduk = z.enum(["meja0", "meja1", "bangku0", "bangku1"] satisfies TempatDuduk[]);
const polos = <const T extends string>(...n: T[]) => z.strictObject({ j: z.enum(n) });
const skema: z.ZodType<AksiKubah> = z.discriminatedUnion("j", [
  polos("suap", "suapin", "mangap", "cheers", "bunga", "bersihkan", "berhentiDansa", "giliran", "tutupKartu", "foto"),
  z.strictObject({ j: z.literal("duduk"), di: duduk.nullable() }),
  z.strictObject({ j: z.literal("pesan"), makan: pilih(MAKANAN.length), minum: pilih(MINUMAN.length) }),
  z.strictObject({ j: z.literal("lagu"), n: pilih(LAGU.length).nullable() }),
  z.strictObject({ j: z.literal("solo"), hewan: pilih(4), kali: pilih(100) }),
  z.strictObject({ j: z.literal("ajakDansa"), santai: z.boolean(), ke: pilih(ROOM_MAX).optional() }),
  z.strictObject({ j: z.literal("jawabDansa"), v: z.boolean() }),
  z.strictObject({ j: z.literal("langkah"), n: pilih(LANGKAH_DANSA), tepat: z.boolean() }),
  z.strictObject({ j: z.literal("kartu"), tumpukan: pilih(TUMPUKAN.length) }),
  z.strictObject({ j: z.literal("botol"), teks: teks(PESAN_MAKS), ke: pilih(ROOM_MAX).optional() }),
  z.strictObject({ j: z.literal("harapan"), teks: teks(HARAPAN_MAKS) }),
  z.strictObject({ j: z.literal("pandang"), n: pilih(2) }),
  z.strictObject({ j: z.literal("ucap"), f: pilih(3) }),
]) as z.ZodType<AksiKubah>;
/** Tidak punya batas orang sendiri: siapa pun yang ada di room boleh masuk. */
const SEMUA = Array.from({ length: ROOM_MAX }, (_, i) => i);

/** Ruang rahasia. Pesannya hanya diterima dari, dan dikirim ke, orang-orang yang sedang di dalam. */
export const kubah: BikinGame<number> = (g) => {
  let k: RuangKubah = kubahBaru(ROOM_MAX, (g.ingat.vas as Bunga[] | undefined) ?? []);
  /** Kapan gelas terakhir diangkat. */
  const gelas = SEMUA.map(() => -Infinity);
  /** Kapan masing-masing mulai mengucapkan doa di depan foto. */
  const ucap = SEMUA.map(() => -Infinity);
  const putusSejak: (number | null)[] = SEMUA.map(() => null);
  const keadaan = (s: number) => g.kirim(s, "keadaan", pandangKubah(k, s), null);
  const kabari = () => { g.ingat.vas = k.vas; for (const s of SEMUA) if (k.orang[s]) keadaan(s); };
  const jalankan = (h: Hasil) => {
    // Kejadiannya dulu, baru keadaannya, supaya layar tahu kenapa keadaannya berubah.
    for (const x of h.jadi) for (const s of SEMUA) if (k.orang[s] && (x.untuk === undefined || x.untuk === s) && !x.kecuali?.includes(s)) g.kirim(s, "jadi", x.k, null);
    if (h.k !== k) { k = h.k; kabari(); }
  };
  const bantu = (): Bantuan => ({ now: g.now(), acak: Math.random, ambilBunga: (s) => { const b = g.lihatBarang(s); if (!b || b === "minuman") return null; g.habiskanBarang(s); return b; } });
  const pergi = (s: number) => { putusSejak[s] = null; if (k.orang[s]) { k = keluarKubah(k, s, g.now()); kabari(); } };
  const datang = (s: number) => { putusSejak[s] = null; k = masukKubah(k, s); g.kirim(s, "tiket", { tiket: g.buatTiket() }, null); kabari(); };
  return {
    pesan(s, tipe, isi) {
      if (tipe === "minta") { keadaan(s); return true; }
      if (tipe === "tiket") { g.kirim(s, "tiket", { tiket: g.buatTiket() }, null); return true; }
      if (tipe !== "aksi") return false;
      const a = skema.safeParse(isi);
      if (!a.success) return false;
      const h = aksiKubah(k, s, a.data, bantu(), gelas);
      if (a.data.j === "cheers" && h) { if (h.jadi.some((x) => x.k.j === "cheers")) gelas.fill(-Infinity); else gelas[s] = g.now(); }
      if (h && a.data.j === "ucap" && a.data.f === 0) {
        ucap[s] = g.now();
        // Dua orang dalam dua detik: hatinya menyatu.
        if (ucap.some((t, i) => i !== s && ucap[s]! - t <= 2_000)) { h.jadi.push({ k: { j: "ucapBareng" } }); ucap.fill(-Infinity); }
      }
      if (h) jalankan(h);
      return true;
    },
    gerak(s, p) { k = gerakKubah(k, s, p); },
    siap: () => true,
    masuk: datang,
    sambung: datang,
    putus(s) { putusSejak[s] = g.now(); k = putusKubah(k, s, g.now()); kabari(); },
    pergi,
    detak() {
      const now = g.now();
      for (const s of SEMUA) { const t = putusSejak[s]; if (t != null && now - t >= WAKTU_KUBAH.tahan) { putusSejak[s] = null; g.usir(s); } }
      if (k.ajak.some((a) => now >= a.sampai)) { k = { ...k, ajak: k.ajak.filter((a) => now < a.sampai) }; kabari(); }
    },
    berikutnya() {
      const t = Math.min(...k.ajak.map((a) => a.sampai), ...putusSejak.map((x) => (x === null ? Infinity : x + WAKTU_KUBAH.tahan)));
      return t === Infinity ? null : t;
    },
  };
};
kubah.langsung = true;
