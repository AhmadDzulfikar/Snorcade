import { z } from "zod";
import { BARANG } from "../shared/barang";
import { type Look, lookSah, NAMA_MAKS } from "../shared/look";
import { type ClientMsg, JUMLAH_EMOTE, type Pid, SEMUA_PID } from "../shared/protocol";
import { DUNIA } from "../shared/world";

const pilih = (n: number) => z.int().min(0).max(n - 1);
const look = z.custom<Look>(lookSah);
const nama = z.string().trim().min(1).max(NAMA_MAKS * 8)
  .refine((s) => [...s].length <= NAMA_MAKS && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s));
const profile = z.strictObject({ name: nama, look });
const pid = z.custom<Pid>((v) => (SEMUA_PID as unknown[]).includes(v));
const waktu = z.number().min(0).max(1e15);

/** strictObject menolak field asing, termasuk "dari" untuk mengaku sebagai pemain lain. */
const gandeng = z.discriminatedUnion("aksi", [
  z.strictObject({ t: z.literal("gandeng"), aksi: z.literal("ajak"), ke: pid }),
  z.strictObject({ t: z.literal("gandeng"), aksi: z.enum(["mau", "nanti", "lepas"]) }),
]);
const barang = z.discriminatedUnion("aksi", [
  z.strictObject({ t: z.literal("barang"), aksi: z.literal("ambil"), jenis: z.enum(BARANG) }),
  z.strictObject({ t: z.literal("barang"), aksi: z.literal("kasih"), ke: pid }),
  z.strictObject({ t: z.literal("barang"), aksi: z.enum(["terima", "simpan"]) }),
]);
const lain = z.discriminatedUnion("t", [
  z.strictObject({ t: z.literal("hello"), v: z.int(), id: z.string().regex(/^[0-9a-f]{32}$/), profile, hp: z.boolean().optional() }),
  z.strictObject({ t: z.literal("profil"), profile }),
  z.strictObject({
    t: z.literal("gerak"), x: z.number().min(0).max(DUNIA.w), y: z.number().min(0).max(DUNIA.h),
    arah: z.enum(["bawah", "atas", "kiri", "kanan"]), jalan: z.boolean(), at: waktu,
  }),
  z.strictObject({ t: z.literal("ping"), c: waktu }),
  z.strictObject({ t: z.literal("emote"), n: pilih(JUMLAH_EMOTE) }),
  z.strictObject({ t: z.literal("duduk"), kursi: z.union([z.literal(0), z.literal(1), z.null()]) }),
  z.strictObject({ t: z.literal("mesin"), id: z.string().max(16).nullable() }),
  z.strictObject({ t: z.literal("solo"), v: z.boolean() }),
  z.strictObject({ t: z.literal("siap"), v: z.boolean(), bawaan: pilih(128) }),
  z.strictObject({ t: z.literal("opsi"), n: pilih(512), awal: z.boolean().optional() }),
  z.strictObject({ t: z.literal("usul"), n: pilih(512) }),
  z.strictObject({ t: z.literal("lagi") }),
  z.strictObject({ t: z.literal("game"), tipe: z.string().max(16), isi: z.unknown() }),
  z.strictObject({ t: z.literal("turun"), id: z.string().regex(/^[a-z0-9-]{1,40}$/) }),
  z.strictObject({ t: z.literal("keluar") }),
]);
export const skemaClient: z.ZodType<ClientMsg> = z.union([lain, gandeng, barang]);
