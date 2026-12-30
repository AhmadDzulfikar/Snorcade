import { z } from "zod";
import { FOTO_MAKS, LAMA_BUKA_SUIT, menangSuit, type PilihanFoto, type StatusFoto, type Tangan } from "../../shared/foto";
import type { SlotId } from "../../shared/protocol";
import type { BikinGame } from "./kontrak";

const lain = (s: SlotId): SlotId => (s === 0 ? 1 : 0);
const id = z.string().regex(/^[a-z0-9-]{1,24}$/);
const pilih = z.strictObject({ frame: id, latar: id, warna: z.string().regex(/^#[0-9a-f]{6}$/i) });
const nama = z.string().trim().max(40).refine((s) => [...s].length <= 14 && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(s));
const ke = z.int().min(0).max(FOTO_MAKS - 1);
const v = z.boolean();
/** Pesan yang mengubah status bersama. */
const SKEMA = {
  minta: z.strictObject({}),
  nama: z.strictObject({ nama }),
  siap: z.strictObject({ v }),
  pilih: pilih,
  terserah: z.strictObject({}),
  tangan: z.strictObject({ t: z.union([z.literal(0), z.literal(1), z.literal(2)]) }),
  jepret: z.strictObject({ ke, detik: z.union([z.literal(3), z.literal(5), z.literal(10)]), jumlah: z.int().min(1).max(FOTO_MAKS) }),
  tunggu: z.strictObject({}),
  gagal: z.strictObject({ id: z.int().min(1) }),
  ulang: z.strictObject({ ke: z.array(ke).min(1).max(FOTO_MAKS) }),
  depan: z.strictObject({ s: z.union([z.literal(0), z.literal(1)]) }),
  selesai: z.strictObject({}),
  siapCetak: z.strictObject({}),
  ganti: pilih,
  baru: z.strictObject({}),
  pajang: z.strictObject({ v }),
};
/** Diteruskan apa adanya ke pasangan: pertemuan WebRTC, posisi, dan potongan foto cadangan. Server tidak membuka, menyimpan, atau mencatatnya. */
const TERUS = new Set(["sdp", "ice", "rt", "berkas"]);

/** Photobooth langsung hidup begitu mesinnya dibuka, tanpa koin dan tanpa hitung mundur. */
export const foto: BikinGame = (k) => {
  const status = (): StatusFoto => ({ sesi, langkah, nama: [...namaKita], siap: [...siap], pilihan, milik, suit: suit && { ronde: suit.ronde, sudah: [suit.t[0] !== null, suit.t[1] !== null], lalu: suit.lalu }, jepret, foto: [...isi], depan, cetakAt, pajang: [...pajang] });
  const sesi = 1 + Math.floor(Math.random() * 2 ** 31);
  let langkah: StatusFoto["langkah"] = "kamera";
  const namaKita: [string, string] = [k.nama(0), k.nama(1)];
  let siap: [boolean, boolean] = [false, false];
  let mau: [PilihanFoto | "terserah" | null, PilihanFoto | "terserah" | null] = [null, null];
  let pilihan: PilihanFoto | null = null;
  let milik: StatusFoto["milik"] = { frame: null, latar: null };
  let suit: { ronde: number; t: [Tangan | null, Tangan | null]; lalu: NonNullable<StatusFoto["suit"]>["lalu"]; bukaAt: number } | null = null;
  let jepret: StatusFoto["jepret"] = null;
  let isi: number[] = [];
  let nomor = 0;
  let depan: SlotId = 0;
  let cetakAt: number | null = null;
  let cetakSiap: [boolean, boolean] = [false, false];
  let pajang: [boolean, boolean] = [false, false];
  const ada: [boolean, boolean] = [false, false];

  const kabari = () => { const s = status(); for (const x of [0, 1] as const) k.kirim(x, "status", s, null); };
  const keStudio = (p: PilihanFoto, m: StatusFoto["milik"]) => { pilihan = p; milik = m; langkah = "studio"; suit = null; siap = [false, false]; isi = []; };
  const cekPilih = () => {
    const [a, b] = mau;
    if (!a || !b) return;
    // Dua-duanya "terserah": pakai bawaan.
    if (a === "terserah" && b === "terserah") return keStudio({ frame: "lidah", latar: "mulut", warna: "#8fd3b6" }, { frame: null, latar: null });
    if (a === "terserah") return keStudio(b as PilihanFoto, { frame: 1, latar: 1 });
    if (b === "terserah") return keStudio(a, { frame: 0, latar: 0 });
    // "Punya kita" dari dua laptop selalu dua foto yang berbeda.
    const latarSama = a.latar === b.latar && a.latar !== "kita" && (a.latar !== "polos-bebas" || a.warna.toLowerCase() === b.warna.toLowerCase());
    if (a.frame === b.frame && latarSama) return keStudio(a, { frame: null, latar: null });
    langkah = "suit";
    suit = { ronde: 1, t: [null, null], lalu: null, bukaAt: 0 };
  };
  const tetapkan = (menang: SlotId) => {
    const m = mau[menang] as PilihanFoto;
    const l = mau[lain(menang)] as PilihanFoto;
    // Pemenang mendapat frame-nya, yang kalah mendapat latarnya. Kalau cuma satu yang beda, pemenang mendapat yang beda itu.
    const pemilikLatar = m.frame === l.frame ? menang : lain(menang);
    const p = mau[pemilikLatar] as PilihanFoto;
    const latarBeda = m.latar !== l.latar || m.latar === "kita" || (m.latar === "polos-bebas" && m.warna !== l.warna);
    keStudio({ frame: m.frame, latar: p.latar, warna: p.warna }, { frame: m.frame === l.frame ? null : menang, latar: latarBeda ? pemilikLatar : null });
  };
  const bukaTangan = () => {
    if (!suit || suit.t[0] === null || suit.t[1] === null) return;
    const tangan: [Tangan, Tangan] = [suit.t[0], suit.t[1]];
    const menang = menangSuit(...tangan);
    suit = { ronde: suit.ronde + 1, t: [null, null], lalu: { ronde: suit.ronde, tangan, menang }, bukaAt: menang === null ? 0 : k.now() + LAMA_BUKA_SUIT };
  };

  return {
    pesan(s, tipe, mentah) {
      if (TERUS.has(tipe)) { k.kirim(lain(s), tipe, mentah, s); return true; }
      const skema = SKEMA[tipe as keyof typeof SKEMA];
      const hasil = skema?.safeParse(mentah);
      if (!hasil?.success) return false;
      const d = hasil.data as never;
      const now = k.now();
      switch (tipe as keyof typeof SKEMA) {
        case "minta": k.kirim(s, "status", status(), null); return true;
        case "nama": namaKita[s] = (d as { nama: string }).nama; break;
        case "siap":
          if (langkah !== "kamera") return true;
          siap[s] = (d as { v: boolean }).v;
          if (siap[0] && siap[1]) { langkah = "pilih"; siap = [false, false]; mau = [null, null]; }
          break;
        case "pilih":
        case "terserah": {
          if (langkah === "suit" && tipe === "terserah" && suit && !suit.bukaAt) { mau[s] = "terserah"; suit = null; siap = [true, true]; cekPilih(); break; }
          if (langkah !== "pilih") return true;
          mau[s] = tipe === "terserah" ? "terserah" : (d as PilihanFoto);
          siap[s] = true;
          cekPilih();
          break;
        }
        case "tangan":
          // Pilihan yang sudah masuk tidak bisa diganti, dan tidak dikabarkan isinya sampai dua-duanya memilih.
          if (langkah !== "suit" || !suit || suit.bukaAt || suit.t[s] !== null) return true;
          suit.t[s] = (d as { t: Tangan }).t;
          bukaTangan();
          break;
        case "jepret": {
          const x = d as { ke: number; detik: number; jumlah: number };
          if (langkah !== "studio" || jepret) return true;
          while (isi.length < x.jumlah) isi.push(0);
          isi.length = x.jumlah;
          if (x.ke >= x.jumlah) return true;
          // Sedikit lebih lama daripada angkanya, supaya kabarnya sempat sampai di dua laptop.
          jepret = { ke: x.ke, id: ++nomor, mulai: now, saat: now + x.detik * 1000 + 250, oleh: s };
          break;
        }
        case "tunggu": if (!jepret || now >= jepret.saat - 80) return true; jepret = null; break;
        case "gagal": { const i = isi.indexOf((d as { id: number }).id); if (i < 0) return true; isi[i] = 0; if (langkah === "hasil") { langkah = "studio"; cetakAt = null; } break; }
        case "ulang": if (langkah !== "studio" && langkah !== "hasil") return true; for (const i of (d as { ke: number[] }).ke) if (i < isi.length) isi[i] = 0; langkah = "studio"; cetakAt = null; pajang = [false, false]; break;
        case "depan": depan = (d as { s: SlotId }).s; break;
        case "selesai": if (langkah !== "studio" || jepret || !isi.length || isi.includes(0)) return true; langkah = "hasil"; cetakAt = null; cetakSiap = [false, false]; pajang = [false, false]; break;
        case "siapCetak":
          if (langkah !== "hasil" || cetakAt !== null) return true;
          cetakSiap[s] = true;
          if (cetakSiap[s] && (cetakSiap[lain(s)] || !ada[lain(s)])) cetakAt = now + 700;
          break;
        case "ganti": if (langkah !== "hasil" && langkah !== "studio") return true; pilihan = d as PilihanFoto; milik = { frame: null, latar: pilihan.latar === "kita" ? s : null }; pajang = [false, false]; break;
        case "baru": langkah = "pilih"; siap = [false, false]; mau = [null, null]; suit = null; jepret = null; isi = []; pilihan = null; cetakAt = null; pajang = [false, false]; break;
        case "pajang": if (langkah !== "hasil") return true; pajang[s] = (d as { v: boolean }).v; break;
      }
      kabari();
      return true;
    },
    siap: () => true,
    // Setelah ada foto, orang lain tidak bisa menduduki kursi yang ditinggal, supaya fotonya tidak ikut terkirim ke dia.
    terkunci: () => langkah === "studio" || langkah === "hasil",
    masuk(s) { ada[s] = true; if (!namaKita[s]) namaKita[s] = k.nama(s); kabari(); },
    pergi(s) {
      ada[s] = false;
      siap[s] = false;
      if (langkah === "hasil" && cetakAt === null && cetakSiap[lain(s)]) cetakAt = k.now() + 700;
      kabari();
    },
    detak() {
      const now = k.now();
      let ubah = false;
      if (jepret && now >= jepret.saat) { isi[jepret.ke] = jepret.id; jepret = null; ubah = true; }
      if (suit?.bukaAt && now >= suit.bukaAt) { tetapkan(suit.lalu!.menang!); ubah = true; }
      if (ubah) kabari();
    },
    berikutnya: () => jepret?.saat ?? (suit?.bukaAt || null),
  };
};
foto.langsung = true;
