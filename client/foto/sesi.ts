import type { SlotId } from "../../shared/protocol";
import { type Orang, sesuaikanAspek } from "./adegan";
import { cariFrame, SKALA } from "./data/frame";
import type { AdeganGL, OrangGL } from "./gambar/perender";
import { type IsiTeks, tanggalKini } from "./gambar/susun";
import type { Panggung, Potongan } from "./panggung";

/** Satu foto: potongan orang yang masih terpisah dari latarnya, jadi frame dan latar bisa diganti tanpa foto ulang. */
export interface Jepretan {
  /** Urut slot. Satu laptop hanya mengisi yang pertama. */ orang: { potongan: Potongan; orang: Orang }[];
  /** Yang digambar paling depan. */ depan: SlotId;
  /** Keadaan efek persis saat dijepret. */ efek: unknown;
}
export type LukisEfek = (a: AdeganGL, j: Jepretan, w: number, h: number) => void;

/** Isi sesi foto yang sedang berjalan. */
export class Sesi {
  mode: "satu" | "dua" = "satu";
  nama: [string, string] = ["", ""];
  frame = "lidah";
  tanggal: string | null = tanggalKini();
  merek = true;
  foto: (Jepretan | null)[] = [];
  /** Foto yang masih dipotong di belakang layar. */ antre = new Map<number, Promise<void>>();
  diunduh = false;
  /** Diisi modul efek, supaya mesin ini tidak perlu tahu isinya. */ lukisEfek: LukisEfek | null = null;

  get data() { return cariFrame(this.frame); }
  get jumlah() { return this.data.foto.length; }
  get teks(): IsiTeks { return { nama: this.nama, tanggal: this.tanggal, merek: this.merek }; }
  get kosong() { for (let i = 0; i < this.jumlah; i++) if (!this.foto[i]) return i; return -1; }
  get lengkap() { return this.kosong < 0; }
  aspek(i: number) { const k = this.data.foto[Math.min(i, this.jumlah - 1)]!; return k.w / k.h; }
  gantiFrame(id: string) { this.frame = id; }
}

/** Lukis satu foto dari potongannya. Ukuran cetak dan ukuran kecil lewat jalan yang sama. */
export async function lukisSel(p: Panggung, s: Sesi, i: number, skala = SKALA): Promise<HTMLCanvasElement | null> {
  const j = s.foto[i];
  const k = s.data.foto[i];
  if (!j || !k) return null;
  const w = Math.round(k.w * skala);
  const h = Math.round(k.h * skala);
  const sumber = await Promise.all(j.orang.map((o) => p.sumberDari(o.potongan)));
  try {
    const orang: OrangGL[] = j.orang.map((o, n) => ({ sumber: sumber[n]!, orang: sesuaikanAspek(o.orang, o.potongan.aspek, k.w / k.h) }));
    if (orang.length > 1 && j.depan === 0) orang.reverse();
    const a = p.adegan(orang);
    s.lukisEfek?.(a, j, w, h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d", { willReadFrequently: true })!.putImageData(p.perender.cetak(w, h, a), 0, 0);
    return c;
  } finally { for (const x of sumber) p.perender.buangSumber(x); }
}
