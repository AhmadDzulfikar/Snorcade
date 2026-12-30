import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

/** Pintu palka kapal selam. Semua ukurannya satuan dunia, berpusat di (100, 100). */
export const JARI = 84;
const TUA = "#C98A1E";
const UNGU = "#B66FA3";
const UNGU_TUA = "#8E4C80";
const g = (x: number, y: number, isi: string, putar = 0, skala = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const keliling = (n: number, r: number, f: (x: number, y: number) => string) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2; return f(100 + Math.cos(a) * r, 100 + Math.sin(a) * r); }).join("");

/** Bingkai di dinding dan lorong terang di baliknya. */
export const palkaLubang = (): Gambar => ({ w: 200, h: 200, isi: oval(100, 100, JARI, JARI, TUA) + oval(100, 100, JARI - 11, JARI - 11, "#0D2440") +
  `<radialGradient id="p"><stop offset="0" stop-color="#E9FFFD"/><stop offset=".35" stop-color="#7FE3E0"/><stop offset="1" stop-color="#17496B"/></radialGradient><circle cx="100" cy="100" r="${JARI - 14}" fill="url(#p)"/>` +
  [[78, 70, 7], [128, 92, 5], [92, 128, 9], [120, 60, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".55"/>`).join("") + keliling(12, JARI - 6, (x, y) => oval(x, y, 3.200, 3.200, C.kunyit, false)) });
/** Daun pintunya. Engselnya di kiri, jadi saat dibuka digepengkan ke kiri. */
export const palkaDaun = (): Gambar => ({ w: 200, h: 200, isi: kotak(8, 74, 26, 20, 6, TUA) + kotak(8, 108, 26, 20, 6, TUA) + oval(100, 100, JARI - 9, JARI - 9, C.kunyit) + `<path d="M38 82A65 65 0 0 1 128 40" fill="none" stroke="#FFE3A1" stroke-width="7" stroke-linecap="round" opacity=".9"/><path d="M160 122A64 64 0 0 1 78 160" fill="none" stroke="${TUA}" stroke-width="7" stroke-linecap="round" opacity=".7"/>` +
  keliling(10, JARI - 20, (x, y) => oval(x, y, 3.500, 3.500, TUA, false)) + oval(100, 78, 42, 42, TUA) + oval(100, 78, 34, 34, "#0D2440") });
/** Roda pemutar. Berputar di titik tengahnya. */
export const palkaRoda = (): Gambar => ({ w: 64, h: 64, isi: `<circle cx="32" cy="32" r="22" fill="none" stroke="${C.tinta}" stroke-width="13"/><circle cx="32" cy="32" r="22" fill="none" stroke="${C.tomat}" stroke-width="6"/>` + lin("M32 12V52M12 32H52", 10) + lin("M32 12V52M12 32H52", 4, C.tomat) + oval(32, 32, 7, 7, C.kunyit) });
export const palkaTangga = (): Gambar => ({ w: 170, h: 52, isi: bayangan(85, 42, 78, 9) + kotak(28, 6, 114, 18, 7, "#8FA3AD") + kotak(12, 22, 146, 20, 8, "#A9BCC4") + lin("M34 32H136M46 15H124", 3, "#6E838E") });

export type GayaGuri = "intip" | "kedip" | "tempel" | "sst" | "hormat" | "gelap";
/** Isi jendela bundar: air, gelembung, dan Guri si gurita kecil. Berpusat di (40, 40). */
export function jendelaGuri(s: GayaGuri): Gambar {
  const air = `<circle cx="40" cy="40" r="33" fill="${s === "gelap" ? "#0B1A2E" : "#17496B"}"/>` + (s === "gelap" ? "" : `<ellipse cx="30" cy="22" rx="26" ry="12" fill="#2D7DA0" opacity=".6"/>`);
  const kepala = (x: number, y: number, k: number) => g(x, y, bentuk("M-25 20C-30 -10 -18 -30 0 -30S30 -10 25 20Q18 28 12 20Q6 28 0 20Q-6 28 -12 20Q-18 28 -25 20z", UNGU), 0, k);
  const mata = (x: number, y: number, r: number, tutup = false) => (tutup ? lin(`M${x - r} ${y}q${r} ${r * 0.8} ${r * 2} 0`, 4) : oval(x, y, r, r * 1.100, C.susu) + oval(x, y + 1, r * 0.5, r * 0.6, C.tinta, false) + oval(x - r * 0.2, y - r * 0.25, r * 0.2, r * 0.2, C.susu, false));
  const isi: Record<GayaGuri, () => string> = {
    // Yang kelihatan cuma satu matanya, dari pinggir jendela.
    intip: () => kepala(74, 48, 1.250) + mata(56, 40, 12),
    kedip: () => kepala(74, 48, 1.250) + mata(56, 40, 12, true),
    // Muka menempel di kaca: pipinya gepeng dan kacanya berembun.
    tempel: () => kepala(40, 44, 1.350) + mata(28, 34, 9) + mata(54, 34, 9) + `<ellipse cx="22" cy="48" rx="8" ry="6" fill="${C.permen}"/><ellipse cx="60" cy="48" rx="8" ry="6" fill="${C.permen}"/>` + oval(41, 52, 7, 5.500, UNGU_TUA) + `<ellipse cx="41" cy="60" rx="22" ry="11" fill="#fff" opacity=".42"/>`,
    sst: () => kepala(40, 44, 1.250) + lin("M22 34q6 5 12 0M46 34q6 5 12 0", 4) + oval(40, 49, 4, 3.500, UNGU_TUA, false) + lin("M62 76Q58 58 42 52", 13) + lin("M62 76Q58 58 42 52", 6, UNGU),
    hormat: () => kepala(40, 46, 1.250) + lin("M22 38q6 -9 12 0M46 38q6 -9 12 0", 4) + `<path d="M31 47q9 11 18 0z" fill="${UNGU_TUA}" ${garis.replace('"4"', '"3"')}/>` + lin("M66 60Q72 36 56 24", 12) + lin("M66 60Q72 36 56 24", 6, UNGU),
    gelap: () => "",
  };
  return { w: 80, h: 80, isi: `<clipPath id="kaca"><circle cx="40" cy="40" r="32"/></clipPath><g clip-path="url(#kaca)">${air}${isi[s]()}</g><circle cx="40" cy="40" r="33" fill="none" stroke="${C.tinta}" stroke-width="4"/><path d="M18 30A25 25 0 0 1 34 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>` };
}
/** Delapan tangan yang keluar dari tepi pintu saat memberi hormat. */
export const tanganGuri = (): Gambar => ({ w: 300, h: 300, isi: Array.from({ length: 8 }, (_, i) => g(150, 150, lin("M0 -70C-14 -96 16 -108 2 -128Q-4 -138 -16 -132", 19) + lin("M0 -70C-14 -96 16 -108 2 -128Q-4 -138 -16 -132", 11, UNGU) + [[-4, -88], [5, -102], [6, -118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="#EBC3DF"/>`).join(""), 22 + i * 45)).join("") });
