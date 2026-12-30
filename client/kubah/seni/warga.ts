import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../art/svg";
import { W } from "./laut";

const g = (x: number, y: number, isi: string, putar = 0, skala: number | string = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const mata = (x: number, y: number, r: number, m: "buka" | "merem" | "kantuk" | "bangga") => m === "merem" ? lin(`M${x - r} ${y}q${r} ${r * 0.9} ${r * 2} 0`, 4) : m === "bangga" ? lin(`M${x - r} ${y + 2}q${r} ${-r * 1.300} ${r * 2} 0`, 4)
  : oval(x, y, r, r * 1.080, C.susu) + oval(x, y + 1, r * 0.5, r * 0.62, C.tinta, false) + `<circle cx="${x - r * 0.2}" cy="${y - r * 0.2}" r="${r * 0.2}" fill="#fff"/>` + (m === "kantuk" ? `<path d="M${x - r - 1} ${y + 1}A${r + 1} ${r + 1} 0 0 1 ${x + r + 1} ${y + 1}z" fill="#7F96A8" ${garis.replace('"4"', '"3"')}/>` : "");
const pipi = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#F2708A" opacity=".55"/>`;

/** Satu pemain musik: badan yang diam, dan satu bagian yang digerakkan mengikuti nada. */
export interface Musisi { badan: (gaya: "main" | "merem" | "bangga") => Gambar & { kaki: number }; /** Penggesek, tentakel, atau pemukul. */ gerak: Gambar; /** Titik gerak itu menempel di badan, dan pusat putarnya di gambar gerak. */ tempel: { x: number; y: number }; pusat: { x: number; y: number } }

/** Kepiting memainkan biola. Penggeseknya dipegang capit. */
const kepiting: Musisi = {
  tempel: { x: 96, y: 92 }, pusat: { x: 78, y: 16 },
  gerak: { w: 150, h: 34, isi: lin("M6 20L142 12", 8) + lin("M6 20L142 12", 3, "#8A5A33") + lin("M8 25L140 17", 2, "#fff") + kotak(4, 13, 12, 15, 4, C.tinta, false) + bentuk("M66 12C60 -2 78 -8 88 4L80 10L92 10C92 24 74 28 66 12z", "#E5533D") },
  badan: (m) => ({ w: 170, h: 170, kaki: 158, isi: bayangan(85, 158, 62, 9) + [[24, 134, -1], [34, 146, -1], [146, 134, 1], [136, 146, 1]].map(([x, y, s]) => lin(`M${85 + 38 * s!} 122L${x! + 6 * s!} ${y! - 14}L${x} ${y! + 10}`, 11) + lin(`M${85 + 38 * s!} 122L${x! + 6 * s!} ${y! - 14}L${x} ${y! + 10}`, 5, "#C93A24")).join("") +
    lin("M66 70V42M104 70V42", 9) + lin("M66 70V42M104 70V42", 4, "#E5533D") + oval(66, 36, 15, 16, "#E5533D") + oval(104, 36, 15, 16, "#E5533D") + mata(66, 36, 9, m === "main" ? "buka" : m) + mata(104, 36, 9, m === "main" ? "buka" : m) +
    bentuk("M22 104C22 66 54 62 85 62S148 66 148 104C148 134 118 142 85 142S22 134 22 104z", "#E5533D") + `<path d="M40 88Q60 72 85 72" fill="none" stroke="#FF9A7D" stroke-width="6" stroke-linecap="round"/>` + pipi(44, 104) + pipi(124, 104) + (m === "bangga" ? bentuk("M70 106q15 5 30 0q-2 14 -15 14t-15 -14z", "#7A2B2B") : lin("M74 108q11 8 22 0", 4)) + bentuk("M76 124L64 118V132zM76 124L88 118V132z", C.tinta) +
    // Biola di bahu kiri
    g(40, 92, bentuk("M0 -22C14 -26 18 -10 12 -2C22 6 18 26 0 26S-22 6 -12 -2C-18 -10 -14 -26 0 -22z", "#A5552A") + lin("M0 -20V-56", 9) + lin("M0 -20V-56", 4, "#5C2E1A") + lin("M0 18V-46", 2, "#F3D9A8") + oval(0, -58, 5, 6, "#5C2E1A"), -38) + bentuk("M20 116C4 114 2 96 16 92L18 102L28 96C34 108 30 118 20 116z", "#E5533D") }),
};
/** Anjing laut memainkan cello sambil mengantuk. */
const anjingLaut: Musisi = {
  tempel: { x: 122, y: 130 }, pusat: { x: 84, y: 16 },
  gerak: { w: 150, h: 34, isi: lin("M4 18L140 14", 8) + lin("M4 18L140 14", 3, "#8A5A33") + lin("M6 23L138 19", 2, "#fff") + bentuk("M72 6Q92 -2 100 12Q94 26 78 22Q68 18 72 6z", "#8FA9BC") },
  badan: (m) => ({ w: 170, h: 200, kaki: 188, isi: bayangan(85, 188, 62, 9) + bentuk("M120 176Q158 166 160 184Q150 194 120 190z", "#7F96A8") + bentuk("M34 184C22 120 44 34 84 32C124 34 142 120 132 184Q84 198 34 184z", "#8FA9BC") + `<path d="M60 184C54 132 64 104 84 100C104 104 112 132 106 184Q84 190 60 184z" fill="#C9D9E2"/>` +
    mata(66, 66, 9, m === "main" ? "kantuk" : m) + mata(104, 66, 9, m === "main" ? "kantuk" : m) + oval(76, 86, 13, 10, "#C9D9E2") + oval(94, 86, 13, 10, "#C9D9E2") + oval(85, 78, 7, 5.500, C.tinta, false) + lin("M62 86L44 82M62 91L46 93M108 86L126 82M108 91L124 93", 2.500) + pipi(54, 82) + pipi(116, 82) + (m === "main" ? "" : lin("M78 96q7 6 14 0", 3.500)) +
    // Cello
    g(114, 142, bentuk("M0 -36C22 -40 28 -18 18 -6C34 6 30 42 0 42S-34 6 -18 -6C-28 -18 -22 -40 0 -36z", "#8A4A24") + lin("M0 -34V-96", 11) + lin("M0 -34V-96", 5, "#4A2516") + lin("M-3 26V-84M3 26V-84", 1.800, "#F3D9A8") + lin("M-14 0q-4 8 2 14M14 0q4 8 -2 14", 3) + oval(0, -100, 7, 8, "#4A2516") + lin("M0 42V50", 4), 13) + bentuk("M40 116Q20 104 30 90Q52 96 66 96Q70 108 60 116Q50 122 40 116z", "#7F96A8") }),
};
/** Ubur-ubur yang menjadi harpanya sendiri: senarnya tentakelnya. */
const uburHarpa: Musisi = {
  tempel: { x: 124, y: 118 }, pusat: { x: 40, y: 8 },
  gerak: { w: 50, h: 46, isi: lin("M40 8Q18 10 10 32", 13) + lin("M40 8Q18 10 10 32", 7, "#C9A7E8") + oval(10, 34, 6, 6, "#E3CDF6") },
  badan: (m) => ({ w: 180, h: 200, kaki: 186, isi: bayangan(88, 187, 50, 8) + `<radialGradient id="uh"><stop offset="0" stop-color="#C9A7E8" stop-opacity=".55"/><stop offset="1" stop-color="#C9A7E8" stop-opacity="0"/></radialGradient><circle cx="88" cy="62" r="84" fill="url(#uh)"/>` +
    // Kaki harpa dari tentakel yang melengkung
    lin("M124 84Q158 118 132 176", 17) + lin("M124 84Q158 118 132 176", 9, "#B48AD9") + lin("M34 180H140", 15) + lin("M34 180H140", 8, "#B48AD9") + [46, 60, 74, 88, 102, 116].map((x, i) => lin(`M${x} ${78 + i}L${x + 6} 174`, 5) + lin(`M${x} ${78 + i}L${x + 6} 174`, 2.200, i % 2 ? "#FFFDF6" : W.biolum)).join("") +
    bentuk("M24 84C18 28 56 12 88 12S156 28 150 84q-10 12 -21 0t-21 0t-21 0t-21 0t-21 0t-21 0z", "#C9A7E8") + `<path d="M44 46Q56 26 78 24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>` + mata(66, 56, 8, m === "main" ? "buka" : m) + mata(106, 56, 8, m === "main" ? "buka" : m) + pipi(52, 66) + pipi(120, 66) + lin("M80 66q6 5 12 0", 3.500) }),
};
/** Ikan badut dengan triangle. Hanya memukul sekali tiap beberapa bar, dan bangga sekali. */
const ikanBadut: Musisi = {
  tempel: { x: 128, y: 98 }, pusat: { x: 14, y: 40 },
  gerak: { w: 64, h: 54, isi: lin("M14 40L54 10", 8) + lin("M14 40L54 10", 3, "#D9E3E6") + oval(14, 40, 9, 8, "#F08A3C") },
  badan: (m) => ({ w: 170, h: 160, kaki: 148, isi: bayangan(76, 148, 44, 8) + bentuk("M20 92L0 74Q8 92 0 112z", "#F08A3C") + bentuk("M60 42Q80 14 104 44z", "#F08A3C") + bentuk("M16 92C16 52 48 38 80 38S136 60 136 92S108 140 80 140S16 132 16 92z", "#F08A3C") + `<path d="M46 46Q36 92 48 134L64 138Q54 92 64 40z" fill="${C.susu}" ${garis.replace('"4"', '"3"')}/><path d="M94 40Q86 92 96 138L108 134Q100 92 108 46z" fill="${C.susu}" ${garis.replace('"4"', '"3"')}/>` +
    mata(118, 78, 9, m === "main" ? "buka" : m) + pipi(116, 94) + (m === "bangga" ? bentuk("M116 102q9 4 16 -3q0 13 -9 12z", "#7A2B2B") : lin("M118 104q7 3 12 -3", 4)) + bentuk("M70 94Q88 84 92 100Q84 114 68 108z", "#D96F26") + lin("M52 142V150M96 142V150", 8) +
    // Triangle tergantung di depan
    lin("M150 50V66", 3) + `<path d="M150 66L168 98H134z" fill="none" stroke="${C.tinta}" stroke-width="9" stroke-linejoin="round"/><path d="M150 66L168 98H134z" fill="none" stroke="#E9F3EF" stroke-width="4" stroke-linejoin="round"/>` }),
};
export const MUSISI: readonly Musisi[] = [kepiting, anjingLaut, uburHarpa, ikanBadut];

/** Pelayan ikan buntal. Kembung saat kaget atau bangga. */
export function buntal(gaya: "biasa" | "menu" | "saji"): Gambar & { kaki: number } {
  const duri = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1.080 + (i / 12) * 0.84); return g(85 + Math.cos(a) * 52, 86 + Math.sin(a) * 50, bentuk("M-5 0L0 -13L5 0z", "#E9B34E"), (a * 180) / Math.PI + 90); }).join("");
  return { w: 190, h: 170, kaki: 156, isi: bayangan(85, 157, 42, 8) + duri + bentuk("M28 88L8 72Q14 90 8 106z", "#E9B34E") + oval(85, 88, 56, 50, "#F6CE6B") + `<path d="M32 100C38 128 62 138 85 138S132 128 138 100Q85 118 32 100z" fill="${C.susu}"/>` + `<ellipse cx="85" cy="88" rx="56" ry="50" fill="none" ${garis}/>` +
    mata(66, 74, 11, gaya === "saji" ? "bangga" : "buka") + mata(108, 74, 11, gaya === "saji" ? "bangga" : "buka") + pipi(50, 90) + pipi(124, 90) + oval(87, 94, 7, 5, "#C9713A") + bentuk("M85 116L70 108V124zM85 116L100 108V124z", C.tomat) + oval(85, 116, 4, 5, C.kunyit) + lin("M70 138V152M100 138V152", 8) +
    (gaya === "menu" ? bentuk("M130 96Q152 92 156 104Q150 114 130 110z", "#E9B34E") + g(164, 92, kotak(-19, -26, 38, 52, 6, C.tomat) + kotak(-12, -18, 24, 14, 3, C.krem, false) + lin("M-10 6H10M-10 14H4", 3, C.krem), 8) : gaya === "saji" ? bentuk("M130 90Q152 80 160 84Q156 100 132 106z", "#E9B34E") + oval(162, 80, 28, 6, "#D9E3E6") : bentuk("M130 100Q148 104 146 116Q134 120 126 110z", "#E9B34E")) };
}
