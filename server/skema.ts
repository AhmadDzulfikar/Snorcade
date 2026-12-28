import { z } from "zod";
import { JUMLAH, NAMA_MAKS } from "../shared/look";
import { type ClientMsg, JUMLAH_EMOTE } from "../shared/protocol";
import { DUNIA } from "../shared/world";

const pilih = (n: number) => z.int().min(0).max(n - 1);
const look = z.strictObject({
  kulit: pilih(JUMLAH.kulit), penutup: z.enum(["rambut", "hijab"]), rambut: pilih(JUMLAH.rambut), hijab: pilih(JUMLAH.hijab),
  warnaRambut: pilih(JUMLAH.warnaRambut), warnaHijab: pilih(JUMLAH.warnaHijab), mata: pilih(JUMLAH.mata), mulut: pilih(JUMLAH.mulut),
  baju: pilih(JUMLAH.baju), bawahan: pilih(JUMLAH.bawahan), sepatu: pilih(JUMLAH.sepatu),
  kacamata: z.boolean(), topi: z.boolean(), tas: z.boolean(), bando: z.boolean(),
});
const nama = z.string().trim().min(1).max(NAMA_MAKS * 8)
  .refine((s) => [...s].length <= NAMA_MAKS && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s));
const profile = z.strictObject({ name: nama, look });
const waktu = z.number().min(0).max(1e15);

/** strictObject menolak field asing, termasuk "dari" untuk mengaku sebagai pemain lain. */
export const skemaClient: z.ZodType<ClientMsg> = z.discriminatedUnion("t", [
  z.strictObject({ t: z.literal("hello"), v: z.int(), id: z.string().regex(/^[0-9a-f]{32}$/), profile }),
  z.strictObject({ t: z.literal("profil"), profile }),
  z.strictObject({
    t: z.literal("gerak"), x: z.number().min(0).max(DUNIA.w), y: z.number().min(0).max(DUNIA.h),
    arah: z.enum(["bawah", "atas", "kiri", "kanan"]), jalan: z.boolean(), at: waktu,
  }),
  z.strictObject({ t: z.literal("ping"), c: waktu }),
  z.strictObject({ t: z.literal("emote"), n: pilih(JUMLAH_EMOTE) }),
  z.strictObject({ t: z.literal("gandeng"), aksi: z.enum(["ajak", "mau", "nanti", "lepas"]) }),
  z.strictObject({ t: z.literal("duduk"), kursi: z.union([z.literal(0), z.literal(1), z.null()]) }),
  z.strictObject({ t: z.literal("minum") }),
  z.strictObject({ t: z.literal("keluar") }),
]);
