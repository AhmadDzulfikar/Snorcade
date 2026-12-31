import { C, type Gambar, lin } from "../../art/svg";
import { b, bintang, g, hati, kotakBulat, o } from "./alat";

/** Tangan kartun. Jari berupa ujungnya, atau null kalau dilipat. Pangkal jari sudah tetap. */
export interface BentukTangan { jari: (readonly [number, number] | null)[]; jempol: readonly [number, number] | null; putar?: number }
const PANGKAL: readonly [number, number][] = [[-31, -22], [-10, -29], [12, -28], [32, -19]];
const JEMPOL: readonly [number, number] = [-36, 14];
export const KULIT = "#F2C29B";
const LENGAN = "#2F6B7E";
/** Titik (0, 0) di tengah telapak. Jari menghadap ke atas. */
export function gambarTangan(t: BentukTangan, kulit = KULIT, lengan = LENGAN): string {
  const G = 24;
  const tua = "#D79A70";
  const lurus = t.jari.map((u, i) => (u ? `M${PANGKAL[i]![0]} ${PANGKAL[i]![1] + 8}L${u[0]} ${u[1]}` : null));
  const jp = t.jempol ? `M${JEMPOL[0]} ${JEMPOL[1]}L${t.jempol[0]} ${t.jempol[1]}` : null;
  const telapak = "M-44 -14Q-46 -34 -30 -36H30Q46 -36 46 -16V22Q46 48 20 50H-18Q-44 48 -44 22z";
  return b("M-27 40H29L34 104H-32z", lengan, C.tinta, 5) + kotakBulat(-36, 42, 74, 20, 8, C.krem, 5) +
    lurus.map((d) => (d ? lin(d, G + 9) : "")).join("") + (jp ? lin(jp, G + 10) : "") + b(telapak, kulit, C.tinta, 5) +
    lurus.map((d) => (d ? lin(d, G, kulit) : "")).join("") + (jp ? lin(jp, G + 1, kulit) : "") +
    // Jari yang dilipat terlihat sebagai buku jari di depan telapak.
    t.jari.map((u, i) => (u ? "" : g(b("M-11 -6Q-11 -17 0 -17T11 -6V12Q11 20 0 20T-11 12z", kulit, C.tinta, 4), PANGKAL[i]![0] + (i === 0 ? 1 : i === 3 ? -1 : 0), PANGKAL[i]![1] + 12))).join("") +
    (t.jempol ? "" : g(b("M-26 -9H14Q26 -9 26 1T14 11H-26Q-34 8 -34 1T-26 -9z", kulit, C.tinta, 4), 0, 24, -10)) + lin("M-24 34q10 6 20 4", 3, tua);
}
export const BENTUK = {
  batu: { jari: [null, null, null, null], jempol: null },
  gunting: { jari: [[-34, -92], [16, -96], null, null], jempol: null },
  kertas: { jari: [[-46, -86], [-16, -100], [16, -98], [46, -82]], jempol: [-78, -22] },
  tunjuk: { jari: [[-30, -98], null, null, null], jempol: null },
  pistol: { jari: [[-30, -98], [-8, -102], null, null], jempol: [-84, -8] },
  peace: { jari: [[-46, -92], [14, -98], null, null], jempol: null },
  telapak: { jari: [[-46, -86], [-16, -100], [16, -98], [46, -82]], jempol: [-78, -22] },
  jempol: { jari: [null, null, null, null], jempol: [-44, -78] },
} satisfies Record<string, BentukTangan>;

export const gambarSuit = (t: 0 | 1 | 2, kulit?: string, lengan?: string): Gambar => ({ w: 220, h: 230, isi: g(gambarTangan(BENTUK[(["batu", "gunting", "kertas"] as const)[t]], kulit, lengan), 112, 118) });

const campur = (a: string, b: string, k: number) => `#${[1, 3, 5].map((i) => Math.round(Number.parseInt(a.slice(i, i + 2), 16) * (1 - k) + Number.parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
/**
 * Dua sisi tangan untuk hompimpa. Bedanya bukan cuma warna: telapak punya garis tangan dan bantalan, punggung punya kuku dan buku jari.
 */
export function gambarSisi(sisi: 0 | 1, kulit = KULIT, lengan = LENGAN): Gambar {
  const w = sisi ? campur(kulit, "#3A2418", 0.2) : campur(kulit, "#FFFFFF", 0.42);
  const jari = BENTUK.kertas.jari;
  const isi = sisi
    ? jari.map((u, i) => (u ? g(b("M-7 7V-3Q-7 -10 0 -10T7 -3V7Q0 10 -7 7z", campur(w, "#FFE7E0", 0.75), C.tinta, 3), u[0], u[1] - 1, Math.atan2(u[0] - PANGKAL[i]![0], -(u[1] - PANGKAL[i]![1])) * 57.3) : "")).join("") +
      g(b("M-6 6V-3Q-6 -9 0 -9T6 -3V6Q0 9 -6 6z", campur(w, "#FFE7E0", 0.75), C.tinta, 3), -80, -23, -50) + PANGKAL.map(([x, y]) => lin(`M${x - 7} ${y + 5}q7 -7 14 0`, 3.5, campur(w, "#3A2418", 0.45))).join("")
    : lin("M-32 -4Q-8 8 30 -10", 4, "#D98A78") + lin("M-34 10Q-2 20 26 6", 4, "#D98A78") + lin("M-30 -14Q-26 22 -10 42", 4, "#D98A78") + PANGKAL.map(([x, y]) => o(x * 0.92, y + 8, 7, 5, "#F6B8AE", "", 0)).join("") + o(-24, 30, 11, 9, "#F6B8AE", "", 0);
  return { w: 220, h: 230, isi: g(gambarTangan(BENTUK.kertas, w, lengan) + isi, 112, 118) };
}
/** Kepalan yang bergoyang sebelum dibuka. */
export const gambarKepal = (kulit = KULIT, lengan = LENGAN): Gambar => ({ w: 220, h: 230, isi: g(gambarTangan(BENTUK.batu, kulit, lengan), 112, 118) });

const zap = (x: number, y: number, s: number, d = 0) => g(b("M8 -34L-18 4H-2L-10 34L20 -8H4z", C.kunyit, C.tinta, 5), x, y, d, s);
const kepala = (x: number, y: number, bibir: "kerucut" | "senyum") => g(o(0, 0, 44, 46, KULIT, C.tinta, 5) + b("M-46 -6C-50 -62 50 -62 46 -6Q30 -34 0 -34T-46 -6z", "#4B2E2B", C.tinta, 5) + o(-15, 2, 4, 6, C.tinta, "", 0) + o(15, 2, 4, 6, C.tinta, "", 0) + o(-27, 16, 8, 5, C.permen, "", 0) + o(27, 16, 8, 5, C.permen, "", 0) + (bibir === "kerucut" ? o(0, 24, 7, 8, "#D9485F", C.tinta, 4) : lin("M-10 20q10 10 20 0", 4)), x, y);
/** Gambar gestur di kartu efek. */
export const GESTUR: Record<string, () => string> = {
  petir: () => g(gambarTangan(BENTUK.tunjuk), 104, 132, 0, 0.94) + zap(76, 22, 0.62, -8) + zap(116, 30, 0.42, 18),
  pistol: () => g(gambarTangan(BENTUK.pistol), 92, 118, 72, 0.86) + bintang(196, 88, 14, C.kunyit, 10, 4) + bintang(176, 128, 9, C.permen, -12, 3),
  love: () => kepala(110, 122, "senyum") + hati(46, 60, 0.9, C.tomat, -14) + hati(168, 48, 0.7, C.permen, 12) + hati(186, 104, 0.5, C.tomat, 20) + hati(110, 32, 0.55, C.permen),
  cium: () => kepala(84, 118, "kerucut") + hati(150, 128, 0.55, C.permen, 8) + hati(178, 104, 0.8, C.tomat, 14) + lin("M124 140q8 4 14 2", 4),
  konfeti: () => g(gambarTangan(BENTUK.peace), 112, 134, 0, 0.92) + ([[40, 40, C.tomat], [78, 20, C.mint], [150, 18, C.kunyit], [186, 48, C.permen], [30, 88, C.kunyit], [196, 92, C.mint]] as const).map(([x, y, f], i) => g(`<rect x="-7" y="-5" width="14" height="10" rx="2" fill="${f}" stroke="${C.tinta}" stroke-width="3"/>`, x, y, i * 37)).join(""),
  gelembung: () => g(gambarTangan(BENTUK.telapak), 116, 142, 0, 0.84) + ([[46, 42, 18], [92, 24, 11], [168, 34, 20], [30, 92, 9], [200, 82, 11]] as const).map(([x, y, q]) => o(x, y, q, q, "#D5EEF2", C.tinta, 4) + o(x - q * 0.35, y - q * 0.35, q * 0.22, q * 0.22, "#fff", "", 0)).join(""),
  bintang: () => g(gambarTangan(BENTUK.jempol), 122, 134, 0, 0.96) + bintang(48, 40, 18, C.kunyit, -8, 4) + bintang(172, 42, 13, C.kunyit, 14, 4) + bintang(196, 96, 9, C.permen, 0, 3),
  saranghae: () => g(b("M-27 40H29L34 104H-32z", LENGAN, C.tinta, 5) + kotakBulat(-36, 42, 74, 20, 8, C.krem, 5) + b("M-44 -14Q-46 -34 -30 -36H30Q46 -36 46 -16V22Q46 48 20 50H-18Q-44 48 -44 22z", KULIT, C.tinta, 5) + [1, 2, 3].map((i) => g(b("M-11 -6Q-11 -17 0 -17T11 -6V12Q11 20 0 20T-11 12z", KULIT, C.tinta, 4), PANGKAL[i]![0], PANGKAL[i]![1] + 14)).join("") + lin("M-28 -14L-2 -66", 33) + lin("M-28 -14L-2 -66", 24, KULIT) + lin("M-30 14L-32 -60", 34) + lin("M-30 14L-32 -60", 25, KULIT), 118, 128, 0, 0.94) + hati(104, 30, 0.8, C.tomat, 6),
  berdua: () => g(gambarTangan({ jari: [[-6, -78], [12, -76], [30, -70], [44, -58]], jempol: [-18, 66] }, KULIT), 62, 128, 32, 0.68) + g(gambarTangan({ jari: [[-6, -78], [12, -76], [30, -70], [44, -58]], jempol: [-18, 66] }, "#C98B62", C.tomat), 0, 0, 0, 1, `transform="translate(158 128) scale(-0.68 0.68) rotate(32)"`).replace('transform="translate(0 0)" transform=', "transform=") + hati(110, 38, 0.85, C.tomat),
};
export const gambarGestur = (n: string): Gambar => ({ w: 220, h: 220, isi: GESTUR[n]?.() ?? "" });
