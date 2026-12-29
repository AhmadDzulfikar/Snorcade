/** Kata yang muncul sebagai wujud aslinya saat menyerang. Tambah kata baru cukup di sini. */
export type Kelompok = "api" | "air" | "es" | "batu" | "angin" | "petir" | "hewan" | "makanan" | "musik" | "cinta";
export const KATA_HIDUP: Record<Kelompok, string> = {
  api: "fire flame burn heat blaze torch spark ember lava candle volcano smoke",
  air: "water rain wave ocean river flood splash lake sea stream shower tide",
  es: "ice snow cold frozen freeze frost icicle winter blizzard chill",
  batu: "rock stone heavy brick boulder mountain pebble cliff anchor hammer",
  angin: "wind storm breeze tornado hurricane gust blow typhoon spin",
  petir: "thunder shock electric lightning bolt power energy battery",
  hewan: "cat dog tiger bird whale kitten puppy lion eagle duck fish shark horse cow frog snake bear rabbit monkey elephant owl",
  makanan: "bread apple cake noodle banana pizza cookie cheese orange burger rice candy tomato potato donut",
  musik: "song drum loud guitar music piano dance melody sing violin trumpet radio bell",
  cinta: "love heart kiss sweet hug darling honey romance lovely cute adore",
};
/** Gambar hewan yang dipakai tiap kata. Yang mirip boleh berbagi. */
export type GambarHewan = "kucing" | "anjing" | "harimau" | "burung" | "paus" | "ikan" | "kuda" | "katak" | "ular" | "kelinci" | "gajah" | "beruang";
export const HEWAN_KATA: Record<string, GambarHewan> = {
  cat: "kucing", kitten: "kucing", dog: "anjing", puppy: "anjing", tiger: "harimau", lion: "harimau", bird: "burung", eagle: "burung", duck: "burung", owl: "burung", whale: "paus", shark: "paus", fish: "ikan",
  horse: "kuda", cow: "kuda", frog: "katak", snake: "ular", bear: "beruang", rabbit: "kelinci", monkey: "beruang", elephant: "gajah",
};
const PETA = new Map<string, Kelompok>(Object.entries(KATA_HIDUP).flatMap(([g, k]) => k.split(" ").map((x) => [x, g as Kelompok] as const)));
/** Bentuk jamaknya ikut hidup: CATS sama dengan CAT. */
const tunggal = (k: string) => (PETA.has(k) ? k : k.endsWith("es") && PETA.has(k.slice(0, -2)) ? k.slice(0, -2) : k.endsWith("ies") && PETA.has(`${k.slice(0, -3)}y`) ? `${k.slice(0, -3)}y` : k.endsWith("s") && PETA.has(k.slice(0, -1)) ? k.slice(0, -1) : null);
export const kataHidup = (k: string): { kelompok: Kelompok; kata: string } | null => { const t = tunggal(k); return t ? { kelompok: PETA.get(t)!, kata: t } : null; };
export const JUMLAH_HIDUP = PETA.size;
