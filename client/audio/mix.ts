/**
 * Semua angka suara ada di file ini. Volume dalam dB: 0 berarti apa adanya, -6 kira-kira setengah.
 * Bisa disetel sambil didengar di /dev/suara, lalu salin hasilnya ke sini.
 */
export type Jalur = "musik" | "mesin" | "efek" | "karakter" | "suasana" | "info";
export type Tingkat = 1 | 2 | 3 | 4 | 5;

/** Volume dasar tiap jalur, sebelum slider pemain. */
export const JALUR: Record<Jalur, number> = {
  musik: -12,
  mesin: -13,
  efek: -3,
  karakter: -4,
  suasana: -9,
  info: -4,
};

/** Suara bersamaan, termasuk loop mesin dan musik. */
export const BATAS = { laptop: 24, hp: 14 };
export const ATURAN = {
  /** Suara yang sama tidak diulang dalam jeda ini, dalam detik. */
  gabung: 0.08,
  /** Perubahan nada acak tiap kali diputar. */
  acak: 0.04,
  /** Tingkat 4 menunggu sebanyak ini, lalu batal kalau masih ramai. */
  tunda: 0.25,
  /** Kalau suara tingkat 1 sampai 3 yang berbunyi sudah sebanyak ini, sisanya mengalah. */
  menonjol: 3,
  mengalah: -5,
  /** Lama fade saat suara dipotong, dimatikan, dan disembunyikan. */
  potong: 0.012, bisu: 0.1, sembunyi: 0.2, kembali: 0.5,
};
/** Jalur yang mengecil saat suara tingkat 1 atau 2 muncul. Turun, tahan selama suaranya, lalu balik. */
export const DUCK = {
  penting: { musik: -6, mesin: -4 } as Partial<Record<Jalur, number>>,
  /** Celetukan NPC. */
  bicara: { musik: -4 } as Partial<Record<Jalur, number>>,
  /** Ledakan nitro di awal. */
  nitro: { musik: -8 } as Partial<Record<Jalur, number>>,
  /** Musik finish tidak mengecilkan dirinya sendiri. */
  tanpa: {} as Partial<Record<Jalur, number>>,
  turun: 0.04, balik: 0.3, tahanMaks: 0.7,
};
export const LIMITER = { ambang: -7, rasio: 20, lutut: 2, serang: 0.002, lepas: 0.16, /** Gain sesudah limiter. */ keluar: -1 };
/** Suara berposisi: penuh di dalam `dekat`, lalu mengecil. Lebih jauh dari `jauh` tidak dimainkan. */
export const JARAK = { dekat: 7, jauh: 70, geser: 0.85 };

/** Mesin. `gigi` adalah kecepatan pindah gigi, 1 berarti kecepatan penuh. */
export const MESIN = {
  gigi: [0.24, 0.48, 0.7, 0.87],
  /** Putaran: langsam, sesudah pindah gigi, sebelum pindah gigi, dan di kecepatan penuh gigi terakhir. */
  langsam: 0.24, bawah: 0.55, atas: 0.95, jelajah: 0.8, boost: 0.24,
  pindah: 0.13, pindahVol: -5,
  /** Nada dasar loop rendah dan tinggi pada putaran 1. */
  rendah: 1, tinggi: 1,
  volRendah: 0, volTinggi: -5, lepasGas: -4, udara: -5,
  /** Potongan frekuensi tajam supaya tidak melelahkan. */
  tajam: { f: 3200, q: 0.7, db: -9 },
  tutup: [650, 3400] as [number, number],
  letup: 0.45,
  lawan: { jumlah: 2, jauh: 42, vol: -3, doppler: 95 },
  angin: -9, anginUdara: -3, ban: -11, kayu: -7, decit: -8, api: -3, kibar: -9,
  goa: -7,
};
/** Saat gambar item berganti selama undian, dalam bagian dari lama undian. Bunyi "tik" memakai angka yang sama. */
export const GACHA_TIK = [0, 0.055, 0.115, 0.18, 0.255, 0.345, 0.45, 0.58, 0.74];
/** Peringatan dikejar: jeda antar bunyi saat jauh dan saat dekat, dalam detik. */
export const DIKEJAR = { jauh: 0.55, dekat: 0.13, jarak: 32 };

export interface Aturan {
  jalur: Jalur;
  tingkat: Tingkat;
  vol: number;
  /** Jumlah variasi. Yang sama tidak diputar dua kali berturut-turut. */ variasi?: number;
  acak?: number;
  /** Hanya satu yang berbunyi, yang baru menggantikan yang lama. */ tunggal?: boolean;
  duck?: "penting" | "bicara" | "nitro" | "tanpa";
  loop?: boolean;
  /** Nanti diganti rekaman atau versi yang lebih bagus. */ sementara?: boolean;
  kelompok: string;
}
const a = (kelompok: string, jalur: Jalur, tingkat: Tingkat, vol: number, lain: Partial<Aturan> = {}): Aturan => ({ kelompok, jalur, tingkat, vol, ...lain });
const s = { sementara: true };

export const SUARA = {
  // Lobby, waiting room, dan UI. Sebagian besar masih versi lama, giliran Tahap 5.
  "ui.tekan": a("Lobby dan UI", "info", 3, -6, { ...s, variasi: 3 }),
  "ui.simpan": a("Lobby dan UI", "info", 3, -6, s),
  "lobby.langkah": a("Lobby dan UI", "efek", 5, -20, { ...s, variasi: 5 }),
  "lobby.boing": a("Lobby dan UI", "efek", 3, -4, { ...s, variasi: 3 }),
  "lobby.duduk": a("Lobby dan UI", "efek", 3, -5, { ...s, variasi: 3 }),
  "lobby.minum": a("Lobby dan UI", "efek", 3, -6, s),
  "lobby.gandeng": a("Lobby dan UI", "info", 3, -7, s),
  "lobby.lepas": a("Lobby dan UI", "info", 3, -9, s),
  "barang.terima": a("Lobby dan UI", "info", 3, -8),
  "barang.buket": a("Lobby dan UI", "info", 3, -6),
  "barang.simpan": a("Lobby dan UI", "efek", 3, -9),
  "hewan.lebah": a("Lobby dan UI", "karakter", 4, -13, { variasi: 3 }),
  "kubah.guri": a("Kubah Laut", "karakter", 3, -10),
  "kubah.sst": a("Kubah Laut", "karakter", 3, -10),
  "kubah.palka": a("Kubah Laut", "efek", 3, -7),
  "kubah.laut": a("Kubah Laut", "suasana", 5, -9, { loop: true }),
  "kubah.gelembung": a("Kubah Laut", "efek", 4, -12, { variasi: 3 }),
  "kubah.turun": a("Kubah Laut", "efek", 3, -10),
  "kubah.tudung": a("Kubah Laut", "efek", 3, -9),
  "kubah.suap": a("Kubah Laut", "efek", 3, -10, { variasi: 3 }),
  "kubah.gelas": a("Kubah Laut", "efek", 3, -12),
  "kubah.cheers": a("Kubah Laut", "info", 2, -8),
  "kubah.kertas": a("Kubah Laut", "efek", 3, -11),
  "kubah.cemplung": a("Kubah Laut", "efek", 3, -9),
  "kubah.harapan": a("Kubah Laut", "info", 3, -9),
  "kubah.mekar": a("Kubah Laut", "info", 2, -8),
  "kubah.kamera": a("Kubah Laut", "efek", 2, -7),
  "kubah.langkah": a("Kubah Laut", "efek", 4, -15),
  "kubah.terinjak": a("Kubah Laut", "karakter", 3, -10),
  "kubah.putar": a("Kubah Laut", "info", 2, -8),
  "kubah.gumam": a("Kubah Laut", "karakter", 4, -15, { variasi: 4, acak: 0.03 }),
  "kubah.paus": a("Kubah Laut", "karakter", 2, -8),
  "kubah.periskop": a("Kubah Laut", "efek", 3, -9),
  "kubah.buntal": a("Kubah Laut", "karakter", 3, -11),
  // Puzzle. "klik" adalah suara yang paling sering terdengar, jadi pendek dan tidak tajam.
  "puzzle.klik": a("Puzzle", "efek", 2, -5, { variasi: 4, acak: 0.015 }),
  "puzzle.satu": a("Puzzle", "efek", 2, -6),
  "puzzle.ambil": a("Puzzle", "efek", 4, -17, { variasi: 3 }),
  "puzzle.taruh": a("Puzzle", "efek", 4, -12, { variasi: 4 }),
  "puzzle.putar": a("Puzzle", "efek", 4, -14, { variasi: 3 }),
  "puzzle.tumpah": a("Puzzle", "efek", 2, -6),
  "puzzle.pinggir": a("Puzzle", "info", 2, -8),
  "puzzle.petunjuk": a("Puzzle", "info", 3, -12),
  "puzzle.tunjuk": a("Puzzle", "info", 3, -12),
  "puzzle.gunting": a("Puzzle", "efek", 4, -12, { variasi: 3 }),
  "puzzle.selesai": a("Puzzle", "info", 1, -5, { duck: "penting" }),
  "puzzle.hujan": a("Puzzle", "suasana", 5, -10, { loop: true }),
  "musik.puzzle": a("Musik", "musik", 5, -9, { loop: true }),
  "hewan.gajah": a("Lobby dan UI", "karakter", 3, -8),
  "tunggu.koin": a("Lobby dan UI", "efek", 3, -4, s),
  "tunggu.nyala": a("Lobby dan UI", "info", 3, -4, s),
  "hewan.katak": a("Lobby dan UI", "karakter", 3, -6, s),
  "hewan.kudanil": a("Lobby dan UI", "karakter", 3, -6, s),
  "hewan.kura": a("Lobby dan UI", "karakter", 3, -8, s),
  "hewan.dengkur": a("Lobby dan UI", "suasana", 5, -8, s),
  "musik.lobby": a("Musik", "musik", 5, -7, { ...s, loop: true }),
  "emote.1": a("Emote", "karakter", 4, -7, s),
  "emote.2": a("Emote", "karakter", 4, -7, s),
  "emote.3": a("Emote", "karakter", 4, -7, s),
  "emote.4": a("Emote", "karakter", 4, -8, s),
  "emote.5": a("Emote", "karakter", 4, -7, s),
  "emote.6": a("Emote", "karakter", 4, -7, s),
  "emote.joget": a("Emote", "karakter", 4, -7),
  "emote.kejar": a("Emote", "karakter", 4, -7),
  "emote.kembar": a("Emote", "info", 3, -6),

  // 4.1 Mulai
  "mulai.musik": a("Mulai", "musik", 3, 3, { acak: 0 }),
  "mulai.hitung": a("Mulai", "info", 1, 0, { acak: 0 }),
  "mulai.go": a("Mulai", "info", 1, 3, { acak: 0 }),
  "mulai.klakson": a("Mulai", "efek", 3, -1),
  "muat.pecah": a("Mulai", "efek", 3, -6),
  "mulai.sempurna": a("Mulai", "efek", 3, 2),
  "mulai.terlaluCepat": a("Mulai", "efek", 3, 0),
  "mulai.ombak": a("Mulai", "suasana", 5, -1),
  "penonton.ramai": a("Mulai", "suasana", 5, -3),
  "penonton.sorak": a("Mulai", "suasana", 5, 3, { variasi: 3 }),
  "musik.balap": a("Musik", "musik", 5, 0, { loop: true }),

  // 4.2 Mesin
  "mesin.nyala": a("Mesin", "mesin", 4, 5, { variasi: 4, acak: 0.1 }),
  "mesin.rendah": a("Mesin", "mesin", 3, 0, { loop: true }),
  "mesin.tinggi": a("Mesin", "mesin", 3, 0, { loop: true }),
  "mesin.lawan": a("Mesin", "mesin", 5, 0, { loop: true }),
  "mesin.letup": a("Mesin", "mesin", 5, 2, { variasi: 5 }),
  "jalan.angin": a("Mesin", "mesin", 5, 0, { loop: true }),
  "jalan.ban": a("Mesin", "mesin", 5, 0, { loop: true }),
  "jalan.kayu": a("Mesin", "mesin", 5, 0, { loop: true }),

  // 4.3 Nitro
  "nitro.kecil": a("Nitro", "efek", 3, 0, { variasi: 4, duck: "nitro" }),
  "nitro.sedang": a("Nitro", "efek", 3, 2, { variasi: 3, duck: "nitro" }),
  "nitro.besar": a("Nitro", "efek", 3, 4, { variasi: 3, duck: "nitro" }),
  "nitro.api": a("Nitro", "efek", 3, 0, { loop: true }),
  "nitro.akhir": a("Nitro", "efek", 5, -5, { variasi: 3 }),

  // 4.4 Drift, loncat, mendarat
  "drift.decit": a("Drift dan loncat", "mesin", 5, 0, { loop: true }),
  "drift.ting": a("Drift dan loncat", "efek", 3, -4, { acak: 0 }),
  "loncat.whoop": a("Drift dan loncat", "efek", 3, -2, { variasi: 4 }),
  "loncat.jamur": a("Drift dan loncat", "efek", 3, 0, { variasi: 3 }),
  "loncat.kibar": a("Drift dan loncat", "mesin", 5, 0, { loop: true }),
  "loncat.gaya": a("Drift dan loncat", "efek", 3, -3, { variasi: 3 }),
  "mendarat.pasir": a("Mendarat", "efek", 3, -2, { variasi: 4 }),
  "mendarat.tanah": a("Mendarat", "efek", 3, -2, { variasi: 4 }),
  "mendarat.kayu": a("Mendarat", "efek", 3, -2, { variasi: 4 }),
  "mendarat.batu": a("Mendarat", "efek", 3, -2, { variasi: 4 }),
  "mendarat.air": a("Mendarat", "efek", 3, -2, { variasi: 4 }),
  "mendarat.mantap": a("Mendarat", "info", 3, 1, { acak: 0 }),
  "mendarat.miring": a("Mendarat", "efek", 3, -2, { variasi: 3 }),
  "cebur": a("Mendarat", "efek", 3, 2),
  "makhluk.camar": a("Mendarat", "suasana", 5, 2),
  "bentur": a("Mendarat", "efek", 5, -3, { variasi: 5 }),

  // Ghost tidak bersuara, kecuali desir halus saat bersalipan.
  "ghost.desir": a("Mendarat", "suasana", 4, -12, { variasi: 2 }),

  // 4.5 Gacha
  "gacha.buka": a("Gacha", "info", 3, -4, { variasi: 4 }),
  "gacha.kocok": a("Gacha", "info", 3, -9, { variasi: 3, tunggal: true, acak: 0 }),
  "gacha.ngebut": a("Gacha", "info", 2, -2, { acak: 0 }),
  "gacha.bertahan": a("Gacha", "info", 2, -2, { acak: 0 }),
  "gacha.nakal": a("Gacha", "info", 2, -2, { acak: 0 }),
  "gacha.kilau": a("Gacha", "info", 3, -7, { variasi: 2, acak: 0 }),
  "gacha.kosong": a("Gacha", "info", 3, -15, { variasi: 3 }),

  // 4.6 sampai 4.9 giliran Tahap 3. Ini penggantinya dulu.
  "item.pakai": a("Pengganti Tahap 3", "efek", 3, -4, { ...s, variasi: 3 }),
  "makhluk.ayam": a("Pengganti Tahap 3", "suasana", 5, 2, { ...s, variasi: 3 }),
  "makhluk.geiser": a("Pengganti Tahap 3", "efek", 3, -2, { ...s, variasi: 2 }),
  "lap.baru": a("Pengganti Tahap 3", "info", 3, -4, { ...s, acak: 0 }),
  "contoh.bicara": a("Pengganti Tahap 3", "karakter", 4, 0, { ...s, variasi: 3, duck: "bicara" }),

  // 4.10 Finish
  "finish.jepret": a("Finish", "info", 1, -2),
  "finish.juara": a("Finish", "musik", 1, 6, { acak: 0, duck: "tanpa" }),
  "finish.podium": a("Finish", "musik", 1, 6, { acak: 0, duck: "tanpa" }),
  "finish.santai": a("Finish", "musik", 1, 5, { acak: 0, duck: "tanpa" }),
  "finish.kembangApi": a("Finish", "suasana", 3, 1, { variasi: 4, acak: 0.1 }),
  "hasil.tik": a("Finish", "info", 3, -8, { acak: 0 }),
  "hasil.ding": a("Finish", "info", 3, -4, { acak: 0 }),

  // Photobooth. Resepnya ada di resep/foto.ts dan hanya dimuat saat mesinnya dibuka.
  "foto.hitung": a("Photobooth", "info", 2, -5, { acak: 0 }),
  "foto.jepret": a("Photobooth", "info", 1, -1),
  "foto.kunyah": a("Photobooth", "karakter", 3, -3, { variasi: 3 }),
  "foto.motor": a("Photobooth", "efek", 3, -7, { variasi: 3 }),
  "foto.sendawa": a("Photobooth", "karakter", 3, -1),
  "foto.sobek": a("Photobooth", "efek", 3, -3),
  "foto.petir": a("Photobooth", "efek", 3, -3, { variasi: 3 }),
  "foto.pew": a("Photobooth", "efek", 3, -4, { variasi: 3 }),
  "foto.pantul": a("Photobooth", "efek", 3, -7, { variasi: 3 }),
  "foto.cium": a("Photobooth", "karakter", 3, -1, { variasi: 2 }),
  "foto.love": a("Photobooth", "efek", 4, -9, { variasi: 4 }),
  "foto.letus": a("Photobooth", "efek", 3, -4, { variasi: 2 }),
  "foto.gelembung": a("Photobooth", "efek", 4, -9, { variasi: 4 }),
  "foto.kilau": a("Photobooth", "efek", 4, -8, { variasi: 2 }),
  "foto.hati": a("Photobooth", "info", 2, 0, { acak: 0 }),
  "foto.suit": a("Photobooth", "info", 3, -3, { variasi: 3, acak: 0 }),
  "foto.menang": a("Photobooth", "info", 2, 0, { acak: 0 }),

  // Adu Kata. Resepnya ada di resep/kata.ts dan hanya dimuat saat mesinnya dibuka.
  "kata.ketuk": a("Adu Kata", "info", 3, -6, { variasi: 2, acak: 0 }),
  "kata.sah": a("Adu Kata", "info", 3, -9, { acak: 0 }),
  "kata.sahKaya": a("Adu Kata", "info", 3, -7, { acak: 0 }),
  "kata.salah": a("Adu Kata", "info", 3, -9),
  "kata.hap": a("Adu Kata", "karakter", 3, -4),
  "kata.lidah": a("Adu Kata", "karakter", 3, -4),
  "kata.lempar": a("Adu Kata", "efek", 4, -11, { variasi: 3 }),
  "kata.hantam": a("Adu Kata", "efek", 3, -5, { variasi: 3 }),
  "kata.hantamBesar": a("Adu Kata", "efek", 3, -3, { variasi: 2 }),
  "kata.ledak": a("Adu Kata", "efek", 2, -3),
  "kata.sembuh": a("Adu Kata", "efek", 3, -7),
  "kata.kocok": a("Adu Kata", "efek", 3, -5, { variasi: 2 }),
  "kata.jatuh": a("Adu Kata", "efek", 5, -14, { variasi: 3 }),
  "kata.detak": a("Adu Kata", "info", 3, -14, { acak: 0 }),
  "kata.api": a("Adu Kata", "efek", 3, -5), "kata.air": a("Adu Kata", "efek", 3, -5), "kata.es": a("Adu Kata", "efek", 3, -8), "kata.batu": a("Adu Kata", "efek", 3, -4), "kata.angin": a("Adu Kata", "efek", 3, -6),
  "kata.petir": a("Adu Kata", "efek", 3, -6), "kata.hewan": a("Adu Kata", "karakter", 3, -6, { variasi: 3 }), "kata.makanan": a("Adu Kata", "efek", 3, -5), "kata.musik": a("Adu Kata", "efek", 3, -7), "kata.cinta": a("Adu Kata", "efek", 3, -7),
  "kata.celoteh": a("Adu Kata", "karakter", 4, -8, { variasi: 4, duck: "bicara" }),
  "kata.menang": a("Adu Kata", "musik", 1, 3, { acak: 0, duck: "tanpa" }),
  "kata.kalah": a("Adu Kata", "musik", 1, 1, { acak: 0, duck: "tanpa" }),
  "musik.kata": a("Musik", "musik", 5, -2, { loop: true }),
  "musik.kataRamai": a("Musik", "musik", 5, -1, { loop: true }),

  // 5 Notifikasi
  "notif.mengenai": a("Notifikasi", "info", 2, 1, { acak: 0 }),
  "notif.kena": a("Notifikasi", "info", 2, 3, { variasi: 3 }),
  "notif.tangkis": a("Notifikasi", "info", 2, 0, { variasi: 3 }),
  "notif.dikejar": a("Notifikasi", "info", 1, -5, { acak: 0 }),
} satisfies Record<string, Aturan>;
export type NamaSuara = keyof typeof SUARA;
export const aturanSuara = (n: NamaSuara): Aturan => SUARA[n];
export const dariDb = (db: number) => 10 ** (db / 20);
