import { C, type Gambar, lin } from "../../art/svg";
import { b, F, g, koinHewan, o, r, samar } from "../seni/alat";
import type { Aksesori } from "./keadaan";

/** Aksesori kepala. Ukurannya mengikuti besar muka: lebar 2 berarti selebar tinggi muka. `alas` adalah bagian gambar yang menempel di titik (x, y). */
export interface DataAksesori { nama: string; w: number; h: number; lebar: number; x: number; y: number; alas: number; isi: () => string }
export const AKSESORI: Record<Aksesori, DataAksesori> = {
  // Duduk di atas kepala, cukup tinggi untuk rambut mengembang maupun kerudung.
  nil: { nama: "Telinga kuda nil", w: 300, h: 130, lebar: 2.3, x: 0, y: -0.98, alas: 0.86, isi: () => [1, -1].map((s) => g(b("M-30 62Q-54 -6 -14 -28Q26 -34 34 16Q36 44 26 64z", C.permen, C.tinta, 8) + b("M-14 44Q-28 6 -6 -8Q14 -10 18 20Q18 34 12 46z", F.pinkTua, "", 0), s > 0 ? 66 : 234, 40, s * -14)).join("") + b("M34 118Q150 58 266 118L262 128Q150 78 38 128z", F.pinkTua, C.tinta, 7) },
  kura: { nama: "Helm kura-kura", w: 300, h: 190, lebar: 2.55, x: 0, y: -0.42, alas: 1, isi: () => b("M22 176C14 66 72 12 150 12S286 66 278 176Q150 128 22 176z", C.tomat, C.tinta, 9) + b("M132 13Q150 10 168 13L176 138Q150 134 124 138z", C.susu, C.tinta, 6) + samar(lin("M58 110Q68 58 108 38", 10, "#FFFFFF"), 0.5) + b("M14 172Q150 118 286 172L282 188Q150 138 18 188z", C.kunyit, C.tinta, 7) + o(34, 170, 13, 13, C.kunyit, C.tinta, 7) + o(266, 170, 13, 13, C.kunyit, C.tinta, 7) },
  koin: { nama: "Mahkota koin", w: 280, h: 150, lebar: 1.75, x: 0, y: -0.94, alas: 0.92, isi: () => b("M24 136L14 48L76 88L140 18L204 88L266 48L256 136Q140 112 24 136z", C.kunyit, C.tinta, 9) + b("M24 136Q140 112 256 136L254 146Q140 124 26 146z", "#E09A1E", C.tinta, 5) + koinHewan(140, 88, 25, "kudanil", 0, 5) + koinHewan(62, 106, 17, "katak", -8, 5) + koinHewan(218, 106, 17, "kura", 8, 5) + o(14, 44, 11, 11, C.tomat, C.tinta, 6) + o(266, 44, 11, 11, C.mint, C.tinta, 6) + o(140, 14, 12, 12, C.permen, C.tinta, 6) },
  kacamata: { nama: "Kacamata", w: 320, h: 120, lebar: 1.72, x: 0, y: -0.2, alas: 0.5, isi: () => b("M20 28Q78 8 138 28Q148 100 84 108Q18 102 20 28z", "#2B3F63", C.tinta, 10) + b("M182 28Q242 8 300 28Q302 102 236 108Q172 100 182 28z", "#2B3F63", C.tinta, 10) + lin("M136 42Q160 26 184 42", 13) + lin("M136 42Q160 26 184 42", 5, C.tomat) + lin("M20 34L2 28M300 34L318 28", 12) + samar(lin("M44 40L78 34M44 60L62 56M206 40L240 34M206 60L224 56", 8, "#FFFFFF"), 0.75) },
  katak: { nama: "Bando katak", w: 300, h: 150, lebar: 2.1, x: 0, y: -0.96, alas: 0.9, isi: () => [82, 218].map((x) => o(x, 58, 44, 44, C.mint, C.tinta, 8) + o(x, 56, 27, 27, C.susu, C.tinta, 6) + o(x + 2, 60, 13, 15, C.tinta, "", 0) + o(x - 3, 53, 5, 5, C.susu, "", 0)).join("") + b("M34 138Q150 74 266 138L262 148Q150 94 38 148z", "#68B795", C.tinta, 7) + r(138, 86, 24, 14, 6, C.permen, C.tinta, 5) },
};
export const gambarAksesori = (id: Aksesori): Gambar => ({ w: AKSESORI[id].w, h: AKSESORI[id].h, isi: AKSESORI[id].isi() });
