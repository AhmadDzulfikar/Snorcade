import { z } from "zod";
import { BINER_GAMBAR, FOTO_MAKS, KURSI_FOTO, LAMA_BUKA_SUIT, menangSuit, type PilihanFoto, type StatusFoto, type Tangan, WAKTU_FOTO } from "../../shared/foto";
import type { SlotId } from "../../shared/protocol";
import { banyakPilihan, type Bukaan, bukaUndian, tinggalkanUndian, type Undian, undianBaru } from "../../shared/undian";
import type { BikinGame } from "./kontrak";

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
  memuat: z.strictObject({}),
  pilih: pilih,
  terserah: z.strictObject({}),
  tangan: z.strictObject({ t: z.union([z.literal(0), z.literal(1), z.literal(2)]) }),
  jepret: z.strictObject({ ke, detik: z.union([z.literal(3), z.literal(5), z.literal(10)]), jumlah: z.int().min(1).max(FOTO_MAKS) }),
  tunggu: z.strictObject({}),
  gagal: z.strictObject({ id: z.int().min(1) }),
  ulang: z.strictObject({ ke: z.array(ke).min(1).max(FOTO_MAKS) }),
  depan: z.strictObject({ s: z.int().min(-1).max(KURSI_FOTO - 1) }),
  acak: z.strictObject({}),
  selesai: z.strictObject({}),
  siapCetak: z.strictObject({}),
  ganti: pilih,
  baru: z.strictObject({}),
  pajang: z.strictObject({ v }),
  gantian: z.strictObject({}),
};
/** Boleh dari siapa pun di booth. Sisanya hanya dari yang ikut di sesi ini. */
const UMUM = new Set(["minta", "nama", "siap", "memuat"]);
/** Diteruskan apa adanya: pertemuan WebRTC, posisi, dan potongan foto cadangan. Server tidak membuka, menyimpan, atau mencatatnya. */
const TERUS = new Set(["sdp", "ice", "rt", "berkas"]);
const SEMUA = Array.from({ length: KURSI_FOTO }, (_, i) => i);
const BAWAAN: PilihanFoto = { frame: "lidah", latar: "mulut", warna: "#8fd3b6" };

/** Photobooth langsung hidup begitu mesinnya dibuka, tanpa koin dan tanpa hitung mundur. */
export const foto: BikinGame<number> = (k) => {
  const tiap = <T>(x: T) => SEMUA.map(() => x);
  const status = (): StatusFoto => ({
    sesi, langkah, nama: [...namaKita], siap: [...siap], peserta: [...peserta], ramai, tenggat, pilihan, milik,
    suit: suit && { ronde: suit.ronde, sudah: [suit.t[0] !== null, suit.t[1] !== null], lalu: suit.lalu },
    undian: undian && { untuk: undian.untuk, cara: undian.u.cara, ronde: undian.u.ronde, pemain: [...undian.u.pemain], sudah: [...undian.pilihan.keys()], tenggat: undian.tenggat, lalu: undian.lalu },
    jepret, foto: [...isi], isi: isiFoto.map((x) => [...x]), depan, cetakAt, pajang: [...pajang],
  });
  const sesi = 1 + Math.floor(Math.random() * 2 ** 31);
  let langkah: StatusFoto["langkah"] = "kamera";
  const namaKita: string[] = SEMUA.map((s) => k.nama(s));
  /** Nama orang yang duduk selagi sesi orang lain berjalan. Baru dipakai di sesi berikutnya. */
  const namaBaru = new Map<number, string>();
  let siap = tiap(false);
  let peserta: number[] = [];
  let ramai = false;
  let tenggat: number | null = null;
  let mau: (PilihanFoto | "terserah" | null)[] = tiap(null);
  let pilihan: PilihanFoto | null = null;
  let milik: StatusFoto["milik"] = { frame: null, latar: null };
  let suit: { ronde: number; t: [Tangan | null, Tangan | null]; lalu: NonNullable<StatusFoto["suit"]>["lalu"]; bukaAt: number } | null = null;
  let undian: { untuk: "frame" | "latar"; u: Undian; pilihan: Map<number, number>; tenggat: number; lalu: (Bukaan & { untuk: "frame" | "latar" }) | null; /** Hasilnya sedang diperlihatkan sampai jam ini. */ bukaAt: number; kemudian: (() => void) | null } | null = null;
  let jepret: StatusFoto["jepret"] = null;
  let isi: number[] = [];
  let isiFoto: number[][] = [];
  let nomor = 0;
  let depan = 0;
  let cetakAt: number | null = null;
  let cetakSiap = tiap(false);
  let pajang = tiap(false);
  /** Kursi yang sengaja diberikan ke orang lain lewat "Gantian". */
  const dilepas = new Set<number>();
  const ada = tiap(false);
  const online = tiap(false);

  const kabari = () => { const s = status(); for (const x of SEMUA) k.kirim(x, "status", s, null); };
  const hadir = () => SEMUA.filter((s) => ada[s]);
  const terkunci = () => langkah === "studio" || langkah === "hasil";
  const keStudio = (p: PilihanFoto, m: StatusFoto["milik"]) => { pilihan = p; milik = m; langkah = "studio"; suit = undian = null; tenggat = null; siap = tiap(false); isi = []; isiFoto = []; depan = ramai ? -1 : peserta[0]!; };
  const kePilih = () => { langkah = "pilih"; dilepas.clear(); siap = tiap(false); mau = tiap(null); suit = undian = null; jepret = null; isi = []; isiFoto = []; pilihan = null; cetakAt = null; pajang = tiap(false); tenggat = ramai ? k.now() + WAKTU_FOTO.pilih : null; };
  /** Kapan laptop di tiap kursi terakhir mengabarkan masih memuat. */
  const memuat = tiap(-Infinity);
  let mulaiTunggu = 0;
  /** Semua kamera siap, atau batas waktunya habis dan minimal dua orang siap. */
  const cekKamera = () => {
    if (langkah !== "kamera") return;
    // Yang sambungannya putus sebentar tetap dihitung: halaman bisa beku belasan detik selagi AI-nya memanas. Batas waktunya yang menentukan.
    const orang = hadir();
    const jadi = orang.filter((s) => online[s] && siap[s]);
    if (jadi.length < 2) { tenggat = null; return; }
    if (jadi.length < orang.length) {
      const now = k.now();
      if (tenggat === null) { mulaiTunggu = now; tenggat = now + WAKTU_FOTO.kamera; return; }
      if (now < tenggat) return;
      const akhir = mulaiTunggu + WAKTU_FOTO.kameraMaks;
      if (now < akhir && orang.some((s) => !siap[s] && now - memuat[s]! < WAKTU_FOTO.memuat)) { tenggat = Math.min(now + WAKTU_FOTO.memuat, akhir); return; }
    }
    peserta = jadi;
    ramai = jadi.length > 2;
    for (const [s, n] of namaBaru) namaKita[s] = n;
    namaBaru.clear();
    kePilih();
  };

  // ---- Memilih frame: berdua ----
  const cekSuit = () => {
    const [a, b] = [mau[peserta[0]!], mau[peserta[1]!]];
    if (!a || !b) return;
    // Dua-duanya "terserah": pakai bawaan.
    if (a === "terserah" && b === "terserah") return keStudio(BAWAAN, { frame: null, latar: null });
    if (a === "terserah") return keStudio(b as PilihanFoto, { frame: peserta[1]!, latar: peserta[1]! });
    if (b === "terserah") return keStudio(a, { frame: peserta[0]!, latar: peserta[0]! });
    if (a.frame === b.frame && latarSama(a, b)) return keStudio(a, { frame: null, latar: null });
    langkah = "suit";
    suit = { ronde: 1, t: [null, null], lalu: null, bukaAt: 0 };
  };
  /** "Punya kita" dari dua laptop selalu dua foto yang berbeda. */
  const latarSama = (a: PilihanFoto, b: PilihanFoto) => a.latar === b.latar && a.latar !== "kita" && (a.latar !== "polos-bebas" || a.warna.toLowerCase() === b.warna.toLowerCase());
  const tetapkan = (menang: SlotId) => {
    const [w, l] = [peserta[menang]!, peserta[menang === 0 ? 1 : 0]!];
    const [m, q] = [mau[w] as PilihanFoto, mau[l] as PilihanFoto];
    // Pemenang mendapat frame-nya, yang kalah mendapat latarnya. Kalau cuma satu yang beda, pemenang mendapat yang beda itu.
    const pemilikLatar = m.frame === q.frame ? w : l;
    const p = mau[pemilikLatar] as PilihanFoto;
    const latarBeda = m.latar !== q.latar || m.latar === "kita" || (m.latar === "polos-bebas" && m.warna !== q.warna);
    keStudio({ frame: m.frame, latar: p.latar, warna: p.warna }, { frame: m.frame === q.frame ? null : w, latar: latarBeda ? pemilikLatar : null });
  };
  const bukaTangan = () => {
    if (!suit || suit.t[0] === null || suit.t[1] === null) return;
    const tangan: [Tangan, Tangan] = [suit.t[0], suit.t[1]];
    const menang = menangSuit(...tangan);
    suit = { ronde: suit.ronde + 1, t: [null, null], lalu: { ronde: suit.ronde, tangan, menang }, bukaAt: menang === null ? 0 : k.now() + LAMA_BUKA_SUIT };
  };

  // ---- Memilih frame: tiga orang ke atas ----
  const punyaMau = () => peserta.filter((s) => mau[s] && mau[s] !== "terserah");
  const mauDi = (s: number) => mau[s] as PilihanFoto;
  const cekUndian = () => {
    if (peserta.some((s) => mau[s] === null)) return;
    const orang = punyaMau();
    if (!orang.length) return keStudio(BAWAAN, { frame: null, latar: null });
    const a = mauDi(orang[0]!);
    // Frame-nya sama semua: langsung lanjut, dengan latar yang paling banyak dipilih.
    if (orang.every((s) => mauDi(s).frame === a.frame)) {
      const suara = orang.map((s) => orang.filter((x) => latarSama(mauDi(s), mauDi(x))).length);
      const l = orang[suara.indexOf(Math.max(...suara))]!;
      return keStudio({ frame: a.frame, latar: mauDi(l).latar, warna: mauDi(l).warna }, { frame: null, latar: orang.length === 1 || mauDi(l).latar === "kita" ? l : null });
    }
    langkah = "undian";
    siap = tiap(false);
    tenggat = null;
    mulaiUndian("frame", undianBaru(orang));
  };
  const mulaiUndian = (untuk: "frame" | "latar", u: Undian) => { undian = { untuk, u, pilihan: new Map(), tenggat: k.now() + WAKTU_FOTO.tangan, lalu: undian?.lalu ?? null, bukaAt: 0, kemudian: null }; };
  const beres = (frame: number, latar: number) => keStudio({ frame: mauDi(frame).frame, latar: mauDi(latar).latar, warna: mauDi(latar).warna }, { frame, latar });
  /** Frame-nya sudah ada yang punya. Latarnya milik yang kalah suit, atau ditentukan sisanya. */
  const lanjutLatar = (frame: number, kedua: number | null) => {
    const sisa = punyaMau().filter((s) => s !== frame);
    if (kedua !== null && sisa.includes(kedua)) return beres(frame, kedua);
    if (!sisa.length) return beres(frame, frame);
    if (sisa.every((s) => latarSama(mauDi(s), mauDi(sisa[0]!))) || sisa.length === 1) return beres(frame, sisa[0]!);
    pemenangFrame = frame;
    mulaiUndian("latar", undianBaru(sisa, (undian?.u.ronde ?? 0) + 1));
  };
  let pemenangFrame = -1;
  const bukaSemua = () => {
    if (!undian || undian.bukaAt) return;
    const { untuk, u, pilihan } = undian;
    const h = bukaUndian(u, pilihan, Math.random);
    undian.lalu = { ...h.bukaan, untuk };
    const { menang, kedua } = h.bukaan;
    undian.bukaAt = k.now() + (menang === null ? WAKTU_FOTO.buka : WAKTU_FOTO.menang);
    undian.kemudian = menang === null ? () => mulaiUndian(untuk, h.lanjut!) : untuk === "frame" ? () => lanjutLatar(menang, kedua) : () => beres(pemenangFrame, menang);
  };
  const cekTangan = () => { if (undian && !undian.bukaAt && undian.u.pemain.every((s) => undian!.pilihan.has(s))) bukaSemua(); };
  /** "Terserah kalian", atau keluar dari booth. */
  const tinggalkan = (s: number) => {
    mau[s] = "terserah";
    if (!undian || undian.bukaAt || !undian.u.pemain.includes(s)) return;
    const u = tinggalkanUndian(undian.u, s);
    undian.pilihan.delete(s);
    if (u) { if (u.cara !== undian.u.cara) mulaiUndian(undian.untuk, u); else undian.u = u; return cekTangan(); }
    const akhir = undian.u.pemain.find((x) => x !== s)!;
    if (undian.untuk === "frame") lanjutLatar(akhir, null); else beres(pemenangFrame, akhir);
  };
  const cekPilih = () => (ramai ? cekUndian() : cekSuit());
  const cekCetak = () => {
    if (langkah !== "hasil" || cetakAt !== null || !cetakSiap.some(Boolean)) return;
    if (peserta.every((x) => cetakSiap[x] || !ada[x] || (ramai && !online[x])) || (tenggat !== null && k.now() >= tenggat)) { cetakAt = k.now() + 700; tenggat = null; }
  };

  return {
    pesan(s, tipe, mentah) {
      if (TERUS.has(tipe)) {
        const tuju = (mentah as { tuju?: unknown } | null)?.tuju;
        for (const x of SEMUA) if (x !== s && ada[x] && (typeof tuju !== "number" || tuju === x)) k.kirim(x, tipe, mentah, s);
        return true;
      }
      const skema = SKEMA[tipe as keyof typeof SKEMA];
      const hasil = skema?.safeParse(mentah);
      if (!hasil?.success) return false;
      if (!UMUM.has(tipe) && !peserta.includes(s)) return true;
      const d = hasil.data as never;
      const now = k.now();
      switch (tipe as keyof typeof SKEMA) {
        case "minta": k.kirim(s, "status", status(), null); return true;
        case "nama": { const n = (d as { nama: string }).nama; if (langkah !== "kamera" && !peserta.includes(s)) { namaBaru.set(s, n); return true; } namaKita[s] = n; break; }
        // Tidak mengubah apa pun yang terlihat, jadi tidak perlu dikabarkan ke siapa pun.
        case "memuat": memuat[s] = k.now(); return true;
        case "siap":
          if (langkah !== "kamera") return true;
          siap[s] = (d as { v: boolean }).v;
          cekKamera();
          break;
        case "pilih":
        case "terserah": {
          if (langkah === "undian" && tipe === "terserah") { tinggalkan(s); break; }
          if (langkah === "suit" && tipe === "terserah" && suit && !suit.bukaAt) { mau[s] = "terserah"; suit = null; siap = SEMUA.map((x) => peserta.includes(x)); cekPilih(); break; }
          if (langkah !== "pilih") return true;
          mau[s] = tipe === "terserah" ? "terserah" : (d as PilihanFoto);
          siap[s] = true;
          cekPilih();
          break;
        }
        case "tangan": {
          const { t } = d as { t: Tangan };
          if (langkah === "undian") {
            if (!undian || undian.bukaAt || !undian.u.pemain.includes(s) || undian.pilihan.has(s) || t >= banyakPilihan(undian.u.cara)) return true;
            undian.pilihan.set(s, t);
            cekTangan();
            break;
          }
          // Pilihan yang sudah masuk tidak bisa diganti, dan tidak dikabarkan isinya sampai dua-duanya memilih.
          const i = peserta.indexOf(s);
          if (langkah !== "suit" || !suit || suit.bukaAt || (i !== 0 && i !== 1) || suit.t[i] !== null) return true;
          suit.t[i] = t;
          bukaTangan();
          break;
        }
        case "jepret": {
          const x = d as { ke: number; detik: number; jumlah: number };
          if (langkah !== "studio" || jepret) return true;
          while (isi.length < x.jumlah) { isi.push(0); isiFoto.push([]); }
          isi.length = isiFoto.length = x.jumlah;
          if (x.ke >= x.jumlah) return true;
          // Sedikit lebih lama daripada angkanya, supaya kabarnya sempat sampai di semua laptop.
          jepret = { ke: x.ke, id: ++nomor, mulai: now, saat: now + x.detik * 1000 + 250, oleh: s };
          break;
        }
        case "tunggu": if (!jepret || now >= jepret.saat - 80) return true; jepret = null; break;
        case "gagal": { const i = isi.indexOf((d as { id: number }).id); if (i < 0) return true; isi[i] = 0; if (langkah === "hasil") { langkah = "studio"; cetakAt = null; } break; }
        case "ulang": if (langkah !== "studio" && langkah !== "hasil") return true; for (const i of (d as { ke: number[] }).ke) if (i < isi.length) isi[i] = 0; langkah = "studio"; cetakAt = null; pajang = tiap(false); break;
        case "depan": { const x = (d as { s: number }).s; if (x !== -1 && !peserta.includes(x)) return true; depan = x; break; }
        case "acak": {
          if (!ramai || langkah !== "studio" || jepret) return true;
          const tadi = peserta.join();
          for (let n = 0; n < 6 && peserta.join() === tadi; n++) peserta = peserta.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
          break;
        }
        case "selesai": if (langkah !== "studio" || jepret || !isi.length || isi.includes(0)) return true; langkah = "hasil"; cetakAt = null; cetakSiap = tiap(false); pajang = tiap(false); break;
        case "siapCetak":
          if (langkah !== "hasil" || cetakAt !== null) return true;
          cetakSiap[s] = true;
          if (ramai) tenggat ??= now + WAKTU_FOTO.cetak;
          cekCetak();
          break;
        case "ganti": if (langkah !== "hasil" && langkah !== "studio") return true; pilihan = d as PilihanFoto; milik = { frame: null, latar: pilihan.latar === "kita" ? s : null }; pajang = tiap(false); break;
        case "baru": {
          // Ada yang menunggu giliran: dia menyiapkan kameranya dulu, yang lain sudah siap dari tadi.
          const baruan = hadir().filter((x) => !peserta.includes(x));
          kePilih();
          if (!baruan.length) { peserta = ramai ? peserta.filter((x) => ada[x]) : peserta; break; }
          langkah = "kamera";
          siap = SEMUA.map((x) => ada[x]! && peserta.includes(x));
          peserta = [];
          tenggat = null;
          cekKamera();
          break;
        }
        case "pajang": if (langkah !== "hasil") return true; pajang[s] = (d as { v: boolean }).v; break;
        case "gantian": if (!terkunci()) return true; peserta = peserta.filter((x) => x !== s); if (depan === s) depan = -1; dilepas.add(s); k.lepasKursi(s); return true;
      }
      kabari();
      return true;
    },
    /** Gambar bergerak cadangan. Hanya lewat: tidak dibuka, tidak disimpan. */
    biner(s, d) {
      if (d[1] !== BINER_GAMBAR) return false;
      const tuju = d[0]!;
      d[0] = s;
      for (const x of SEMUA) if (x !== s && ada[x] && tuju & (1 << x)) k.kirimBiner(x, d);
      return true;
    },
    siap: () => true,
    terkunci,
    // Setelah ada foto, orang lain tidak bisa menduduki kursi yang ditinggal, supaya fotonya tidak ikut terkirim ke dia.
    simpanKursi: (s) => terkunci() && !dilepas.has(s) && (peserta.includes(s) || isiFoto.some((x) => x.includes(s))),
    masuk(s) {
      ada[s] = online[s] = true;
      // Berdua, dan pasangannya digantikan orang lain sebelum sempat berfoto.
      if (!ramai && (langkah === "pilih" || langkah === "suit") && !peserta.includes(s)) { const i = peserta.findIndex((x) => !ada[x]); if (i >= 0) { mau[peserta[i]!] = null; peserta[i] = s; } }
      if (langkah !== "kamera" && !peserta.includes(s)) namaBaru.set(s, k.nama(s)); else if (!namaKita[s]) namaKita[s] = k.nama(s);
      kabari();
    },
    sambung(s) { online[s] = true; kabari(); },
    putus(s) { online[s] = false; cekKamera(); cekCetak(); kabari(); },
    pergi(s) {
      ada[s] = online[s] = false;
      siap[s] = false;
      namaBaru.delete(s);
      if (ramai) {
        // Foto yang sudah diambil tetap memuat dia. Foto berikutnya menyesuaikan susunannya.
        if (langkah === "undian") tinggalkan(s);
        peserta = peserta.filter((x) => x !== s);
        if (depan === s) depan = -1;
        if (langkah === "pilih") cekPilih();
      }
      if (!terkunci() && !peserta.includes(s)) namaKita[s] = "";
      if (langkah === "kamera") { namaKita[s] = ""; cekKamera(); }
      cekCetak();
      kabari();
    },
    detak() {
      const now = k.now();
      let ubah = false;
      if (jepret && now >= jepret.saat) { isi[jepret.ke] = jepret.id; isiFoto[jepret.ke] = ramai ? peserta.filter((s) => ada[s] && online[s]) : [...peserta]; jepret = null; ubah = true; }
      if (suit?.bukaAt && now >= suit.bukaAt) { tetapkan(suit.lalu!.menang!); ubah = true; }
      if (undian?.bukaAt && now >= undian.bukaAt) { undian.kemudian!(); ubah = true; } else if (undian && !undian.bukaAt && now >= undian.tenggat) { bukaSemua(); ubah = true; }
      if (tenggat !== null && now >= tenggat) {
        ubah = true;
        if (langkah === "kamera") cekKamera();
        else if (langkah === "pilih") { for (const s of peserta) mau[s] ??= "terserah"; tenggat = null; cekPilih(); }
        else if (langkah === "hasil") cekCetak();
        else tenggat = null;
      }
      if (ubah) kabari();
    },
    berikutnya: () => { const t = Math.min(jepret?.saat ?? Infinity, suit?.bukaAt || Infinity, undian ? undian.bukaAt || undian.tenggat : Infinity, tenggat ?? Infinity); return t === Infinity ? null : t; },
  };
};
foto.langsung = true;
