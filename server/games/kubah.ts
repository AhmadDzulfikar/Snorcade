import { z } from "zod";
import type { Bunga } from "../../shared/barang";
import { type AksiKubah, aksiKubah, type Bantuan, type Hasil, gerakKubah, keluarKubah, type Kubah, kubahBaru, LANGKAH_DANSA, masukKubah, putusKubah, WAKTU_KUBAH } from "../../shared/kubah/aturan";
import type { TempatDuduk } from "../../shared/kubah/denah";
import { HARAPAN_MAKS, LAGU, MAKANAN, MINUMAN, PESAN_MAKS, TUMPUKAN } from "../../shared/kubah/menu";
import type { SlotId } from "../../shared/protocol";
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
  z.strictObject({ j: z.literal("ajakDansa"), santai: z.boolean() }),
  z.strictObject({ j: z.literal("jawabDansa"), v: z.boolean() }),
  z.strictObject({ j: z.literal("langkah"), n: pilih(LANGKAH_DANSA), tepat: z.boolean() }),
  z.strictObject({ j: z.literal("kartu"), tumpukan: pilih(TUMPUKAN.length) }),
  z.strictObject({ j: z.literal("botol"), teks: teks(PESAN_MAKS) }),
  z.strictObject({ j: z.literal("harapan"), teks: teks(HARAPAN_MAKS) }),
  z.strictObject({ j: z.literal("pandang"), n: pilih(2) }),
  z.strictObject({ j: z.literal("ucap"), f: pilih(3) }),
]) as z.ZodType<AksiKubah>;
const DUA = [0, 1] as const;

/** Ruang rahasia. Pesannya hanya diterima dari, dan dikirim ke, dua orang yang sedang di dalam. */
export const kubah: BikinGame = (g) => {
  let k: Kubah = kubahBaru((g.ingat.vas as Bunga[] | undefined) ?? []);
  /** Kapan gelas terakhir diangkat. */
  const gelas: [number, number] = [-Infinity, -Infinity];
  /** Kapan masing-masing mulai mengucapkan doa di depan foto. */
  const ucap: [number, number] = [-Infinity, -Infinity];
  const putusSejak: [number | null, number | null] = [null, null];
  const kabari = () => { g.ingat.vas = k.vas; for (const s of DUA) if (k.orang[s]) g.kirim(s, "keadaan", k, null); };
  const jalankan = (h: Hasil) => {
    // Kejadiannya dulu, baru keadaannya, supaya layar tahu kenapa keadaannya berubah.
    for (const x of h.jadi) for (const s of DUA) if (k.orang[s] && (x.untuk === undefined || x.untuk === s)) g.kirim(s, "jadi", x.k, null);
    if (h.k !== k) { k = h.k; kabari(); }
  };
  const bantu = (): Bantuan => ({ now: g.now(), acak: Math.random, ambilBunga: (s) => { const b = g.lihatBarang(s); if (!b || b === "minuman") return null; g.habiskanBarang(s); return b; } });
  const pergi = (s: SlotId) => { putusSejak[s] = null; if (k.orang[s]) { k = keluarKubah(k, s); kabari(); } };
  return {
    pesan(s, tipe, isi) {
      if (tipe === "minta") { g.kirim(s, "keadaan", k, null); return true; }
      if (tipe === "tiket") { g.kirim(s, "tiket", { tiket: g.buatTiket() }, null); return true; }
      if (tipe !== "aksi") return false;
      const a = skema.safeParse(isi);
      if (!a.success) return false;
      const h = aksiKubah(k, s, a.data, bantu(), gelas);
      if (a.data.j === "cheers" && h) { const sama = h.jadi.some((x) => x.k.j === "cheers"); gelas[0] = sama ? -Infinity : gelas[0]; gelas[1] = sama ? -Infinity : gelas[1]; if (!sama) gelas[s] = g.now(); }
      if (h && a.data.j === "ucap" && a.data.f === 0) {
        ucap[s] = g.now();
        // Dua orang dalam dua detik: hatinya menyatu.
        if (Math.abs(ucap[0] - ucap[1]) <= 2_000) { h.jadi.push({ k: { j: "ucapBareng" } }); ucap[0] = ucap[1] = -Infinity; }
      }
      if (h) jalankan(h);
      return true;
    },
    gerak(s, p) { k = gerakKubah(k, s, p); },
    siap: () => true,
    masuk(s) { putusSejak[s] = null; k = masukKubah(k, s); g.kirim(s, "tiket", { tiket: g.buatTiket() }, null); kabari(); },
    sambung(s) { putusSejak[s] = null; k = masukKubah(k, s); g.kirim(s, "tiket", { tiket: g.buatTiket() }, null); kabari(); },
    putus(s) { putusSejak[s] = g.now(); k = putusKubah(k, s); kabari(); },
    pergi,
    detak() {
      const now = g.now();
      for (const s of DUA) { const t = putusSejak[s]; if (t !== null && now - t >= WAKTU_KUBAH.tahan) { putusSejak[s] = null; g.usir(s); } }
      if (k.ajakDansa && now >= k.ajakDansa.sampai) { k = { ...k, ajakDansa: null }; kabari(); }
    },
    berikutnya() {
      const t = Math.min(k.ajakDansa?.sampai ?? Infinity, ...putusSejak.map((x) => (x === null ? Infinity : x + WAKTU_KUBAH.tahan)));
      return t === Infinity ? null : t;
    },
  };
};
kubah.langsung = true;
kubah.kapasitas = 2;
