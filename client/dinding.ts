/**
 * Foto yang dipajang di lobby. Disimpan di browser ini saja (IndexedDB), tidak pernah dikirim ke server.
 * Kalau browser menolak menyimpan, misalnya di mode privat, fotonya tetap tampil sampai halamannya ditutup.
 */
export interface FotoDinding { id: string; gambar: HTMLCanvasElement; waktu: number }
export const JUMLAH_PIGURA = 4;
export const FOTO_MAKS = 8;
const SISI_MAKS = 1000;
const DB = "kd-dinding";
/** Isinya data mentah, bukan Blob, karena Safari mode privat menolak menyimpan Blob. */
interface Baris { id: string; data: ArrayBuffer; waktu: number }

let daftar: FotoDinding[] = [];
let isiPigura: (string | null)[] = Array.from({ length: JUMLAH_PIGURA }, () => null);
let dimuat: Promise<void> | null = null;
const pendengar = new Set<() => void>();
const kabari = () => { for (const f of pendengar) f(); };

let janji: Promise<IDBDatabase | null> | null = null;
const buka = () => (janji ??= new Promise((ok) => {
  try {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("foto", { keyPath: "id" }); r.result.createObjectStore("atur"); };
    r.onsuccess = () => ok(r.result);
    r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
}));
async function kerja<T>(toko: "foto" | "atur", mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await buka();
  if (!db) return null;
  return new Promise((ok) => {
    try {
      const t = db.transaction(toko, mode);
      const r = f(t.objectStore(toko));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => ok(null);
    } catch { ok(null); }
  });
}
const simpanPigura = () => kerja("atur", "readwrite", (s) => s.put(isiPigura, "pigura"));
const lupakan = (id: string) => kerja("foto", "readwrite", (s) => s.delete(id));
const salin = (k: CanvasImageSource, w: number, h: number) => {
  const s = Math.min(1, SISI_MAKS / Math.max(w, h));
  const g = document.createElement("canvas");
  g.width = Math.round(w * s);
  g.height = Math.round(h * s);
  const c = g.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.drawImage(k, 0, 0, g.width, g.height);
  return g;
};
const bacaGambar = (b: Blob) => new Promise<HTMLCanvasElement | null>((ok) => {
  const u = URL.createObjectURL(b);
  const i = new Image();
  i.onload = () => { ok(salin(i, i.naturalWidth, i.naturalHeight)); URL.revokeObjectURL(u); };
  i.onerror = () => { ok(null); URL.revokeObjectURL(u); };
  i.src = u;
});

export const dinding = {
  /** Terbaru di depan. */ get daftar(): readonly FotoDinding[] { return daftar; },
  get pigura(): (FotoDinding | null)[] { return isiPigura.map((id) => daftar.find((x) => x.id === id) ?? null); },
  /** Ambil foto yang tersimpan. Aman dipanggil berkali-kali. */
  muat() {
    return (dimuat ??= (async () => {
      const [baris, p] = [await kerja<Baris[]>("foto", "readonly", (s) => s.getAll()), await kerja<(string | null)[]>("atur", "readonly", (s) => s.get("pigura"))];
      const lama = (await Promise.all((baris ?? []).map(async (b) => { const g = await bacaGambar(new Blob([b.data], { type: "image/png" })); return g && { id: b.id, gambar: g, waktu: b.waktu }; }))).filter((x): x is FotoDinding => x !== null && !daftar.some((y) => y.id === x.id));
      if (!lama.length) return;
      daftar = [...daftar, ...lama].sort((a, b) => b.waktu - a.waktu);
      // Foto yang dipajang selagi ini memuat tetap di tempatnya.
      if (Array.isArray(p)) isiPigura = isiPigura.map((id, i) => id ?? (typeof p[i] === "string" && !isiPigura.includes(p[i]!) ? p[i]! : null));
      kabari();
    })());
  },
  pajang(id: string, k: HTMLCanvasElement) {
    const f: FotoDinding = { id, gambar: salin(k, k.width, k.height), waktu: Date.now() };
    daftar = [f, ...daftar.filter((x) => x.id !== id)];
    if (!isiPigura.includes(id)) {
      // Pigura kosong dulu. Kalau penuh, yang fotonya paling lama yang diganti.
      const p = this.pigura;
      const kosong = p.indexOf(null);
      const tua = p.reduce((n, x, i) => ((x?.waktu ?? 0) < (p[n]?.waktu ?? 0) ? i : n), 0);
      isiPigura[kosong >= 0 ? kosong : tua] = id;
    }
    while (daftar.length > FOTO_MAKS) {
      const buang = [...daftar].reverse().find((x) => !isiPigura.includes(x.id)) ?? daftar.at(-1)!;
      daftar = daftar.filter((x) => x !== buang);
      void lupakan(buang.id);
    }
    f.gambar.toBlob((blob) => { void blob?.arrayBuffer().then((data) => { if (daftar.includes(f)) void kerja("foto", "readwrite", (s) => s.put({ id, data, waktu: f.waktu } satisfies Baris)); }); }, "image/png");
    void simpanPigura();
    kabari();
  },
  /** Taruh foto di pigura ke-i. Kalau sedang di pigura lain, keduanya bertukar. */
  pasang(i: number, id: string) {
    const j = isiPigura.indexOf(id);
    if (j >= 0) isiPigura[j] = isiPigura[i] ?? null;
    isiPigura[i] = id;
    void simpanPigura();
    kabari();
  },
  turunkan(id: string) {
    void lupakan(id);
    if (!daftar.some((x) => x.id === id)) return;
    daftar = daftar.filter((x) => x.id !== id);
    isiPigura = isiPigura.map((x) => (x === id ? null : x));
    void simpanPigura();
    kabari();
  },
  pantau(f: () => void) { pendengar.add(f); return () => { pendengar.delete(f); }; },
};
