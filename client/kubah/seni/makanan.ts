import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../art/svg";

/** Semua makanan digambar di kotak yang sama, di atas piring yang sama. Urutannya mengikuti MAKANAN di shared/kubah/menu.ts. */
const g = (x: number, y: number, isi: string, putar = 0, skala = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const tipis = garis.replace('"4"', '"3"');
const o3 = (x: number, y: number, rx: number, ry: number, f: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${tipis}/>`;
const b3 = (d: string, f: string) => `<path d="${d}" fill="${f}" ${tipis}/>`;
const titik = (n: [number, number][], r: number, f: string) => n.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join("");
const piring = oval(60, 66, 54, 17, C.susu) + `<ellipse cx="60" cy="64" rx="40" ry="11" fill="none" stroke="#CFE0E2" stroke-width="3"/>`;
/** Isi piring dan mangkuk mengecil ke tengah saat dimakan, jadi garis tepinya tetap utuh. */
let sisaKini = 1;
const susut = (isi: string, y: number) => (sisaKini >= 1 ? isi : `<g transform="translate(60 ${y}) scale(${(0.3 + 0.7 * sisaKini).toFixed(3)}) translate(-60 ${-y})">${isi}</g>`);
const atas = (isi: string) => (sisaKini <= 0 ? titik([[44, 66], [70, 70], [58, 62], [84, 64]], 2.500, "#C98A4B") : susut(isi, 66));
const mangkuk = (f: string, isi: string) => o3(60, 46, 46, 14, "#C3D5D8") + (sisaKini > 0 ? susut(o3(60, 46, 46, 14, f) + isi, 50) : "") + bentuk("M12 46C14 74 38 82 60 82S106 74 108 46C108 58 86 62 60 62S12 58 12 46z", C.susu) + lin("M22 66Q60 80 98 66", 3, C.tomat);
const telur = (x: number, y: number, s = 1) => g(x, y, b3("M-17 2C-20 -8 -8 -13 0 -11C10 -14 20 -6 17 3C16 11 6 10 0 10C-8 12 -16 10 -17 2z", C.susu) + o3(1, -1, 7, 6, "#F6A623"), 0, s);
const GAMBAR: (() => string)[] = [
  // Nasi goreng, telur, dan kerupuk
  () => piring + atas(bentuk("M20 62C22 34 46 26 62 28S100 40 98 62Q60 74 20 62z", "#D98A3D") + titik([[36, 52], [50, 44], [70, 58], [86, 52], [44, 62], [60, 52]], 3, "#8A4A1E") + titik([[42, 46], [78, 48], [56, 60], [88, 60]], 3, "#4B9F5F") + telur(62, 36, 1.150) + o3(94, 40, 15, 13, "#F9E3B5") + lin("M88 36q6 -4 10 2M88 44q8 -2 12 1", 2.500, "#D9A85C")),
  // Sate
  () => piring + atas([[-1, 44], [6, 54], [13, 64]].map(([d, y]) => g(56 + d! * 0.6, y!, lin("M-48 6L52 -6", 6) + lin("M-48 6L52 -6", 2.500, "#E9C79B") + [-28, -10, 8, 26].map((x) => `<rect x="${x - 8}" y="${(-x * 0.12 - 8).toFixed(1)}" width="17" height="15" rx="5" fill="#8A4A24" ${tipis}/>`).join("") + lin("M-30 0L30 -7", 3, "#C98A4B"))).join("") + b3("M78 70q12 -9 26 0q-6 8 -14 7t-12 -7z", "#A5672F")),
  // Bakso
  () => mangkuk("#C98A4B", o3(42, 42, 14, 12, "#B98A6A") + o3(68, 38, 16, 14, "#A9785A") + o3(88, 44, 11, 9, "#B98A6A") + lin("M26 48q8 -6 14 0t14 0t14 0", 3.500, "#F6D77A") + titik([[56, 48], [78, 50], [34, 40]], 2.500, "#4B9F5F")),
  // Indomie telur
  () => mangkuk("#E9A84B", lin("M20 44q8 -9 16 0t16 0t16 0t16 0t14 0M24 50q8 -8 16 0t16 0t16 0t16 0M28 38q8 -7 16 0t16 0t16 0t12 0", 4, "#F9D978") + telur(62, 40, 1.050) + b3("M28 34q-8 -12 4 -18q10 6 4 18z", "#4B9F5F") + titik([[84, 40], [36, 46], [88, 48]], 3, C.tomat)),
  // Steak
  () => piring + atas(bentuk("M20 54C18 36 44 30 62 34S96 34 92 52S66 70 46 68S22 66 20 54z", "#7A3B2A") + b3("M26 46C32 36 54 38 66 40S88 42 86 50", "none") + lin("M36 44l8 18M52 42l8 20M68 44l7 16", 4, "#4A2119") + o3(80, 48, 6, 5, "#F3D9C8") + [96, 100, 92].map((x, i) => lin(`M${x} ${62 - i * 3}l8 -16`, 7) + lin(`M${x} ${62 - i * 3}l8 -16`, 3, "#F6C65B")).join("") + b3("M12 60q-2 -14 8 -14q6 -8 12 0q8 4 2 14z", "#4B9F5F")),
  // Sushi
  () => piring + atas([[36, 58], [84, 58]].map(([x, y], i) => o3(x!, y!, 22, 11, C.susu) + b3(`M${x! - 22} ${y! - 6}Q${x!} ${y! - 26} ${x! + 22} ${y! - 6}Q${x!} ${y! + 4} ${x! - 22} ${y! - 6}z`, i ? "#F9B24A" : "#FF8C6A") + lin(`M${x! - 10} ${y! - 12}l5 8M${x!} ${y! - 14}l4 9M${x! + 10} ${y! - 12}l3 7`, 2.500, "#fff")).join("") + kotak(48, 24, 26, 22, 6, "#2C3B35") + o3(61, 25, 13, 7, C.susu) + o3(61, 25, 6, 3.500, C.tomat) + b3("M98 40q8 -6 12 2q-2 8 -10 6z", "#8FD36A")),
  // Pasta
  () => piring + atas(bentuk("M20 60C16 40 38 28 60 30S104 42 100 60Q60 74 20 60z", "#F6CE6B") + lin("M28 56q8 -16 20 -8t20 -4t22 8M34 62q12 -12 26 -4t30 -2M36 44q14 -12 28 -2t24 2", 3, "#C98A2E") + b3("M36 42C40 24 80 24 84 42Q76 54 60 50T36 42z", C.tomat) + o3(52, 36, 8, 7, "#7A3B2A") + o3(68, 38, 8, 7, "#7A3B2A") + b3("M58 28q-4 -14 8 -16q4 10 -2 16z", "#4B9F5F")),
  // Pizza
  () => piring + atas(bentuk("M14 34Q60 10 106 34L62 76z", "#E9A84B") + b3("M24 38Q60 22 96 38L62 68z", "#F9D27A") + o3(50, 42, 8, 6.500, C.tomat) + o3(74, 42, 8, 6.500, C.tomat) + o3(62, 56, 7, 5.500, C.tomat) + titik([[62, 34], [40, 38], [86, 40], [56, 50]], 3, "#4B9F5F") + b3("M46 66q-2 12 4 12t3 -9z", "#F9D27A")),
  // Martabak manis
  () => piring + atas([[34, 60], [60, 64], [86, 60], [47, 42], [73, 42]].map(([x, y]) => `<g>${kotak(x! - 15, y! - 14, 30, 22, 5, "#D9963F").replaceAll('"4"', '"3"')}<rect x="${x! - 12}" y="${y! - 5}" width="24" height="6" fill="#5C2E1A"/><rect x="${x! - 12}" y="${y! - 10}" width="24" height="5" fill="#F9D27A"/></g>`).join("") + titik([[36, 48], [60, 52], [84, 48], [50, 30], [74, 30]], 2.500, C.susu)),
  // Es krim
  () => (sisaKini > 0 ? susut(o3(44, 34, 19, 18, C.permen) + o3(76, 34, 19, 18, "#A9743F") + o3(60, 22, 19, 18, C.susu) + o3(60, 2, 6, 6, C.tomat) + lin("M60 -3q4 -6 9 -5", 3) + b3("M84 16L100 -2L104 2L92 22z", "#D9963F") + titik([[52, 16], [66, 14], [40, 28], [82, 28]], 2, C.tomat), 48) : "") + bentuk("M22 42H98Q94 66 70 70V76H84V82H36V76H50V70Q26 66 22 42z", "#CFEAEE") + `<path d="M32 50Q36 62 48 65" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  // Soto ayam
  () => mangkuk("#F3C64E", b3("M34 44q10 -14 24 -4q-4 10 -24 4z", "#F9E3B5") + b3("M64 42q10 -12 24 -2q-6 10 -24 2z", "#F9E3B5") + telur(50, 48, 0.700) + titik([[74, 50], [40, 38], [86, 48], [60, 38]], 3, "#4B9F5F") + b3("M86 30a9 9 0 0 1 14 8z", "#B9D94E")),
  // Gado-gado
  () => piring + atas(b3("M18 60q4 -20 22 -16q-2 16 -22 16z", "#4B9F5F") + b3("M36 50q8 -22 26 -14q-2 18 -26 14z", "#7FBF5A") + kotak(62, 34, 20, 15, 4, "#E9C27A") + kotak(78, 46, 20, 15, 4, "#E9C27A") + telur(44, 58, 0.850) + b3("M30 52C44 40 78 48 92 60Q72 74 52 66T30 52z", "#A5672F") + titik([[48, 56], [62, 60], [74, 60]], 2.500, "#E9C79B") + o3(96, 38, 13, 11, "#F9E3B5")),
];
/** Satu porsi. `sisa` 1 berarti utuh, 0 berarti tinggal piringnya. */
export function makanan(n: number, sisa = 1): Gambar {
  sisaKini = sisa;
  const isi = GAMBAR[n]!();
  sisaKini = 1;
  return { w: 120, h: 96, isi: g(0, 8, isi) };
}
export const MINUM_WARNA = ["#C9772E", "#F9A93A", "#6B3E26", "#4FB3E8", "#8DBB5A"] as const;
export function minuman(n: number, sisa = 1): Gambar {
  const cangkir = n === 2;
  const w = MINUM_WARNA[n]!;
  const t = 24 + 40 * (1 - sisa);
  if (cangkir) return { w: 70, h: 90, isi: `<path d="M48 40q18 0 16 14t-20 14" fill="none" ${garis}/>` + bentuk("M10 34H52V62Q52 80 31 80T10 62z", C.permen) + o3(31, 35, 20, 6, sisa > 0.05 ? w : "#F3D9DF") + (sisa > 0.5 ? `<g opacity=".7">${lin("M24 24q6 -6 0 -14M36 24q6 -6 0 -14", 3, C.susu)}</g>` : "") };
  return { w: 70, h: 90, isi: lin("M44 20L54 2", 7) + lin("M44 20L54 2", 3, C.tomat) + `<path d="M12 16H54L48 82H18z" fill="#EAFBFA" fill-opacity=".55" ${garis}/>` + (sisa > 0.05 ? `<path d="M${(13 + (t - 16) * 0.090).toFixed(1)} ${t}H${(53 - (t - 16) * 0.090).toFixed(1)}L47 79H19z" fill="${w}"/>` : "") + (sisa > 0.3 ? kotak(20, t + 4, 12, 12, 3, "#F4FEFF", false).replace("/>", ' opacity=".75"/>') + kotak(33, t + 12, 11, 11, 3, "#F4FEFF", false).replace("/>", ' opacity=".75"/>') : "") + (n === 1 ? b3("M46 12a10 10 0 0 1 14 12z", "#F6B73C") : n === 3 ? titik([[26, 60], [38, 66], [32, 50]], 2.500, "#fff") : "") };
}
export const sendok = (): Gambar => ({ w: 60, h: 26, isi: lin("M22 13H56", 8) + lin("M22 13H56", 3, "#D9E3E6") + oval(14, 13, 11, 8, "#D9E3E6") });
