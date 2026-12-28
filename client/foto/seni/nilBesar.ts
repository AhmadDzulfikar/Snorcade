import { C, type Gambar, lin } from "../../art/svg";
import { b, F, g, o, samar } from "./alat";

/** Kuda nil besar yang mencetak foto. Digambar terpisah: badan, rongga, rahang, lalu kepala, supaya kertasnya bisa keluar di antaranya. */
export const NIL = { w: 720, h: 1180, /** Garis mulut, tempat kertas keluar. */ mulut: 300, lebarMulut: 430 };
export type RautNil = "lihat" | "kunyah" | "malu" | "bangga";
const pink = C.permen;
const tua = F.pinkTua;

export const badanNil = (): Gambar => ({ w: NIL.w, h: NIL.h, isi: b("M360 230C560 230 706 390 706 640V1200H14V640C14 390 160 230 360 230z", pink, C.tinta, 7) + b("M170 1200V700C170 540 260 460 360 460S550 540 550 700V1200z", "#FBC4D0", "", 0) +
  b("M70 560q-52 20 -40 84q8 34 44 20q26 -14 22 -70z", tua, C.tinta, 7) + b("M650 560q52 20 40 84q-8 34 -44 20q-26 -14 -22 -70z", tua, C.tinta, 7) });
export const rongga = (): Gambar => ({ w: NIL.w, h: 460, isi: b("M118 250H602V360Q600 404 540 404H180Q120 404 118 360z", "#4F1730", C.tinta, 7) + b("M176 330Q176 296 360 296T544 330V410H176z", F.lidah, C.tinta, 6) + samar(lin("M360 306V400", 7, "#8E2F4E"), 0.8) });
export const rahang = (): Gambar => ({ w: NIL.w, h: 460, isi: // Bibir bawah: tengahnya lebih rendah, jadi lidah dan kertasnya kelihatan.
  b("M96 300Q92 270 122 270Q150 272 152 306Q156 344 210 346H510Q564 344 568 306Q570 272 598 270Q628 270 624 300V352Q618 430 520 434H200Q102 430 96 352z", tua, C.tinta, 7) +
  [172, 508].map((x) => b(`M${x} 348V312q0 -10 10 -10h20q10 0 10 10v36z`, C.susu, C.tinta, 6)).join("") + samar(lin("M190 404Q360 424 530 404", 6, "#C96C86"), 0.7) });
export const kepalaNil = (r: RautNil): Gambar => {
  const merem = r === "kunyah" || r === "bangga";
  const mata = (x: number) => o(x, 108, 52, 52, pink, C.tinta, 7) + (merem ? lin(`M${x - 28} 116q28 -40 56 0`, 10) : o(x, 112, 36, 37, C.susu, C.tinta, 6) + (r === "malu" ? o(x + 14, 122, 16, 18, C.tinta, "", 0) + o(x + 9, 114, 5, 5, C.susu, "", 0) : o(x, 124, 18, 20, C.tinta, "", 0) + o(x - 6, 115, 6, 6, C.susu, "", 0)));
  return { w: NIL.w, h: 380, isi:
    b("M176 96q-22 -84 38 -82q46 12 26 88z", tua, C.tinta, 7) + b("M544 96q22 -84 -38 -82q-46 12 -26 88z", tua, C.tinta, 7) +
    b("M150 260C140 96 236 56 360 56S580 96 570 260z", pink, C.tinta, 7) + mata(268) + mata(452) + (r === "malu" ? lin("M226 52q30 -18 62 -4M494 52q-30 -18 -62 -4", 7) : "") +
    [198, 486].map((x) => b(`M${x} 292h38v30q0 14 -14 14h-10q-14 0 -14 -14z`, C.susu, C.tinta, 6)).join("") +
    b("M150 158H570Q672 164 676 246Q674 308 596 308Q360 284 124 308Q46 308 44 246Q48 164 150 158z", pink, C.tinta, 7) +
    o(296, 208, 16, 21, "#B8546B", "", 0) + o(424, 208, 16, 21, "#B8546B", "", 0) + samar(lin("M96 214q10 -26 40 -30", 9, "#FFFFFF"), 0.45) +
    o(122, 256, r === "malu" ? 44 : 34, r === "malu" ? 28 : 22, r === "malu" ? "#E86F8B" : tua, "", 0) + o(598, 256, r === "malu" ? 44 : 34, r === "malu" ? 28 : 22, r === "malu" ? "#E86F8B" : tua, "", 0) };
};
/** Uap sendawa kecil. */
export const sendawa = (): Gambar => ({ w: 180, h: 120, isi: g(b("M-34 14Q-56 12 -52 -6Q-48 -22 -30 -18Q-22 -40 2 -34Q26 -44 36 -20Q58 -20 54 0Q50 16 30 14z", "#E8F3E4", C.tinta, 5), 84, 62) + o(24, 96, 9, 8, "#E8F3E4", C.tinta, 4) + o(8, 112, 5, 4, "#E8F3E4", C.tinta, 3) });
