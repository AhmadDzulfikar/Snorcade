/** Foto yang dipajang di dinding lobby. Hanya ada di memori browser ini, dan hilang saat halamannya ditutup. */
export interface FotoDinding { id: string; gambar: HTMLCanvasElement }
/** Empat bingkai di dinding, jadi foto kelima menggantikan yang paling lama. */
export const BINGKAI_DINDING = 4;
const SISI_MAKS = 1000;
let daftar: FotoDinding[] = [];
const pendengar = new Set<() => void>();
const kabari = () => { for (const f of pendengar) f(); };

export const dinding = {
  get daftar(): readonly FotoDinding[] { return daftar; },
  pajang(id: string, k: HTMLCanvasElement) {
    const s = Math.min(1, SISI_MAKS / Math.max(k.width, k.height));
    const g = document.createElement("canvas");
    g.width = Math.round(k.width * s);
    g.height = Math.round(k.height * s);
    const c = g.getContext("2d")!;
    c.imageSmoothingQuality = "high";
    c.drawImage(k, 0, 0, g.width, g.height);
    daftar = [{ id, gambar: g }, ...daftar.filter((x) => x.id !== id)].slice(0, BINGKAI_DINDING);
    kabari();
  },
  turunkan(id: string) { const n = daftar.length; daftar = daftar.filter((x) => x.id !== id); if (daftar.length !== n) kabari(); },
  pantau(f: () => void) { pendengar.add(f); return () => { pendengar.delete(f); }; },
};
