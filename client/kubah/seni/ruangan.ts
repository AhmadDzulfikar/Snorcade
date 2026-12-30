import { DANSA } from "../../../shared/kubah/denah";
import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../art/svg";
import { LANTAI, LATAR, W } from "./laut";

const EMAS = "#D9A441";
const EMAS_TUA = "#9A6B24";
const BESI = "#2B5B78";
const BESI_TUA = "#163D57";
const MUTIARA = "#E9F3EF";
const KAYU = "#8A5A44";
const g = (x: number, y: number, isi: string, putar = 0, skala: number | string = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const mutiara = (x: number, y: number, r: number) => oval(x, y, r, r, MUTIARA).replace('"4"', '"3"') + `<circle cx="${(x - r * 0.3).toFixed(1)}" cy="${(y - r * 0.35).toFixed(1)}" r="${(r * 0.3).toFixed(1)}" fill="#fff"/>`;

/** Rangka kubah, lantai, karpet, dan lantai dansa. Kacanya bening, jadi lautnya kelihatan di belakang. */
export function rangka(): Gambar {
  const { x, y, w, h } = LATAR;
  const X = x + w;
  let isi = "";
  // Rusuk kubah, memancar dari puncak yang ada di atas layar.
  const p = { x: 750, y: -330 };
  for (const a of [-1180, -820, -480, -160, 160, 480, 820, 1180]) {
    const d = `M${p.x + a * 0.12} ${p.y}Q${p.x + a * 1.020} ${p.y + 190} ${p.x + a * 1.060} ${LANTAI}`;
    isi += lin(d, 20) + lin(d, 12, BESI) + `<path d="${d}" fill="none" stroke="#6FA6C0" stroke-width="3" opacity=".55" transform="translate(-3 0)"/>`;
  }
  for (const [t, l] of [[-30, 1500], [-168, 1240]] as const) { const d = `M${p.x - l} ${t + 70}Q${p.x} ${t - 66} ${p.x + l} ${t + 70}`; isi += lin(d, 17) + lin(d, 9, BESI); }
  // Pantulan halus di kaca.
  isi += samar(`<path d="M930 -230L770 ${LANTAI}H812L986 -230z M1010 -230L856 ${LANTAI}H870L1030 -230z" fill="#fff"/>`, 0.05);
  // Dudukan kubah.
  isi += `<rect x="${x}" y="${LANTAI - 34}" width="${w}" height="40" fill="${BESI_TUA}"/>` + lin(`M${x} ${LANTAI - 34}H${X}M${x} ${LANTAI + 6}H${X}`, 4) + samar(lin(`M${x} ${LANTAI - 28}H${X}`, 3, "#6FA6C0"), 0.6);
  for (let k = x + 30; k < X; k += 62) isi += oval(k, LANTAI - 14, 4.500, 4.500, "#6FA6C0", false);
  // Lantai bersisik.
  isi += `<linearGradient id="lt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D5678"/><stop offset=".4" stop-color="#164766"/><stop offset="1" stop-color="#0F3049"/></linearGradient><rect x="${x}" y="${LANTAI + 6}" width="${w}" height="${y + h - LANTAI - 6}" fill="url(#lt)"/>`;
  let sisik = "";
  for (let b = 0, py = LANTAI + 22; py < y + h; b++) { const l = 62 + b * 5; for (let px = x - (b % 2 ? l / 2 : 0); px < X; px += l) sisik += `M${px.toFixed(0)} ${py.toFixed(0)}q${(l / 2).toFixed(0)} ${(l * 0.34).toFixed(0)} ${l.toFixed(0)} 0`; py += l * 0.3; }
  isi += `<path d="${sisik}" fill="none" stroke="#2B6C8E" stroke-width="3" opacity=".42"/><rect x="${x}" y="${LANTAI + 6}" width="${w}" height="20" fill="#071626" opacity=".35"/>`;
  // Karpet meja makan
  isi += oval(750, 520, 232, 62, "#8E3F4E") + `<ellipse cx="750" cy="520" rx="212" ry="53" fill="none" stroke="${W.lilin}" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round"/>`;
  // Lantai dansa mutiara: lingkaran keping yang memancar dari tengah.
  const D = DANSA;
  isi += oval(D.x, D.y, D.rx + 14, D.ry + 7, EMAS_TUA) + oval(D.x, D.y, D.rx, D.ry, "#5E93A6");
  for (let c = 3; c >= 0; c--) for (let i = 0; i < 20; i++) {
    const [a0, a1] = [(i / 20) * Math.PI * 2, ((i + 1) / 20) * Math.PI * 2];
    const [r0, r1] = [c / 4, (c + 1) / 4];
    const q = (r: number, a: number) => `${(D.x + Math.cos(a) * D.rx * r).toFixed(1)} ${(D.y + Math.sin(a) * D.ry * r).toFixed(1)}`;
    isi += `<path d="M${q(r0, a0)}L${q(r1, a0)}L${q(r1, a1)}L${q(r0, a1)}z" fill="${["#8DBBC4", "#74A8B5", "#A9CACD", "#BFB0C4"][(i + c) % 4]}" stroke="#4C8296" stroke-width="2" opacity=".82"/>`;
  }
  isi += `<ellipse cx="${D.x}" cy="${D.y}" rx="${D.rx}" ry="${D.ry}" fill="none" stroke="${C.tinta}" stroke-width="4"/>` + mutiara(D.x, D.y, 15).replace("<ellipse", '<ellipse transform="scale(1)"');
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; isi += `<circle cx="${(D.x + Math.cos(a) * (D.rx + 7)).toFixed(1)}" cy="${(D.y + Math.sin(a) * (D.ry + 3.500)).toFixed(1)}" r="3.600" fill="${W.biolum}"/>`; }
  return { w, h, isi: `<g transform="translate(${-x} ${-y})">${isi}</g>` };
}

/** Papan kayu di atas pintu keluar. Tulisannya ditambahkan Phaser. */
export const papanKeluar = (): Gambar => ({ w: 140, h: 62, isi: lin("M36 2V16M104 2V16", 5) + kotak(6, 14, 128, 42, 14, C.kunyit) + kotak(14, 21, 112, 28, 8, C.susu, false) });
/** Jendela pintu keluar: lobby yang terang, dan katak yang mengintip ke dalam. */
export const jendelaLobby = (): Gambar => ({ w: 80, h: 80, isi: `<clipPath id="jl"><circle cx="40" cy="40" r="32"/></clipPath><g clip-path="url(#jl)"><rect width="80" height="80" fill="#FFE3A1"/><rect y="52" width="80" height="28" fill="${C.karpet}"/>` + bentuk("M16 80C14 54 26 46 40 46S66 54 64 80z", C.mint) + oval(28, 44, 9, 9, C.mint) + oval(52, 44, 9, 9, C.mint) + oval(28, 44, 5, 5.500, C.susu, false) + oval(52, 44, 5, 5.500, C.susu, false) + oval(28, 45, 2.600, 3, C.tinta, false) + oval(52, 45, 2.600, 3, C.tinta, false) + lin("M32 62q8 6 16 0", 3.500) + `</g><circle cx="40" cy="40" r="33" fill="none" stroke="${C.tinta}" stroke-width="4"/><path d="M18 30A25 25 0 0 1 34 14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>` });

/** Benda yang berdiri di lantai. `kaki` adalah garis lantainya. */
export interface Berdiri extends Gambar { kaki: number }
export const mejaMakan = (): Berdiri => ({ w: 290, h: 160, kaki: 146, isi: bayangan(145, 147, 118, 12) + lin("M145 70V140", 24) + lin("M145 70V140", 16, EMAS_TUA) + oval(145, 142, 44, 10, EMAS_TUA) +
  bentuk("M22 46Q22 92 40 118q14 -12 26 0q14 12 28 0q12 -10 26 2q12 10 26 0q14 -14 28 -2q14 10 26 0q12 -12 28 0Q268 92 268 46z", W.koral) + samar(lin("M58 72Q54 96 62 112M104 78V116M146 80V116M188 78V116M232 72Q236 96 228 112", 4, "#C9596B"), 0.8) +
  oval(145, 46, 124, 33, "#FFF1DF") + `<ellipse cx="145" cy="46" rx="108" ry="26" fill="none" stroke="${W.koral}" stroke-width="3" stroke-dasharray="8 7" opacity=".75"/>` });
export const kursi = (): Berdiri => ({ w: 116, h: 170, kaki: 156, isi: bayangan(58, 157, 44, 8) + lin("M30 112V152M86 112V152", 13) + lin("M30 112V152M86 112V152", 6, EMAS_TUA) +
  // Sandarannya kerang.
  bentuk("M58 104C22 108 6 74 14 46C20 20 42 8 58 8S96 20 102 46C110 74 94 108 58 104z", "#D9738A") + samar(lin("M58 98V20M58 98Q40 62 34 26M58 98Q76 62 82 26M58 98Q28 76 20 52M58 98Q88 76 96 52", 4, "#A84A66"), 0.75) + oval(58, 114, 46, 14, W.koral) });
/** Panggung kerang: cangkangnya di belakang, lantainya di depan. */
export const cangkang = (): Berdiri => { const n = 9; const ujung = (i: number) => { const a = Math.PI * (1 + i / n); return [230 + Math.cos(a) * 205, 232 + Math.sin(a) * 196] as const; };
  let d = `M${ujung(0).map((v) => v.toFixed(0)).join(" ")}`; for (let i = 0; i < n; i++) { const [a, b] = ujung(i + 1); const m = Math.PI * (1 + (i + 0.5) / n); d += `Q${(230 + Math.cos(m) * 250).toFixed(0)} ${(232 + Math.sin(m) * 238).toFixed(0)} ${a.toFixed(0)} ${b.toFixed(0)}`; }
  return { w: 460, h: 272, kaki: 262, isi: bentuk(`${d}Q230 292 25 232z`, "#E58C9A") + samar(Array.from({ length: n - 1 }, (_, i) => { const [a, b] = ujung(i + 1); return lin(`M230 262L${a.toFixed(0)} ${b.toFixed(0)}`, 6, "#B85870"); }).join(""), 0.8) + samar(`<path d="M230 252C120 240 90 170 100 120C140 90 320 90 360 120C370 170 340 240 230 252z" fill="#FFD9CF"/>`, 0.35) }; };
export const lantaiPanggung = (): Berdiri => ({ w: 460, h: 110, kaki: 92, isi: bayangan(230, 94, 206, 12) + bentuk("M20 40V66Q20 92 230 92T440 66V40z", "#B85870") + oval(230, 40, 210, 32, "#F2B3B0") + `<ellipse cx="230" cy="40" rx="186" ry="25" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>` + Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.06 + (i / 10) * 0.88); return mutiara(Math.round(230 + Math.cos(a) * 212), Math.round(58 + Math.sin(a) * 25), 7); }).join("") });
export const bangkuKaca = (): Berdiri => ({ w: 250, h: 130, kaki: 118, isi: bayangan(125, 118, 108, 10) + lin("M44 78V114M206 78V114", 14) + lin("M44 78V114M206 78V114", 7, EMAS_TUA) + bentuk("M18 66V34Q18 10 44 10H206Q232 10 232 34V66z", "#3E7E9B") + samar(lin("M70 16V60M125 14V60M180 16V60", 4, "#2B5B78"), 0.9) + [[70, 36], [125, 34], [180, 36]].map(([x, y]) => oval(x!, y!, 4, 4, W.lilin, false)).join("") + kotak(10, 58, 230, 30, 14, "#6FB1C6") + samar(lin("M26 68H224", 4, "#CDEFEA"), 0.7) });
export const tongBotol = (): Berdiri => ({ w: 130, h: 150, kaki: 138, isi: bayangan(65, 138, 46, 9) + g(48, 60, botol(false), -16) + g(82, 58, botol(true), 14) + g(66, 46, botol(false), 2) + bentuk("M20 72H110L102 134Q65 144 28 134z", KAYU) + oval(65, 72, 46, 12, "#5E3B2C") + samar(lin("M40 84L44 134M65 86V138M90 84L86 134", 3, "#5E3B2C"), 0.9) + lin("M22 92Q65 106 108 92", 7, EMAS) });
export const botol = (surat: boolean) => bentuk("M-9 -46H9V-34Q22 -26 20 -6V22Q20 32 10 32H-10Q-20 32 -20 22V-6Q-22 -26 -9 -34z", "#9ED8C8") + kotak(-7, -58, 14, 16, 4, "#B98A5A") + (surat ? kotak(-9, -10, 18, 32, 5, C.krem) + lin("M-9 6H9", 4, C.tomat) : `<path d="M-12 -4V18" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>`);
export const gambarBotol = (): Gambar => ({ w: 60, h: 104, isi: g(30, 64, botol(true)) });
/** Baskom berisi bakal ubur-ubur. */
export const baskomUbur = (): Berdiri => ({ w: 130, h: 140, kaki: 126, isi: bayangan(65, 127, 44, 8) + lin("M65 86V122", 20) + lin("M65 86V122", 12, EMAS_TUA) + oval(65, 122, 32, 8, EMAS_TUA) + bentuk("M14 46C14 84 38 96 65 96S116 84 116 46z", "#2D7DA0") + oval(65, 46, 51, 14, "#8FE3E0") + `<ellipse cx="65" cy="46" rx="40" ry="9" fill="#D9FFFB" opacity=".7"/>` + [[44, 38, 9], [70, 34, 11], [90, 42, 8]].map(([x, y, r]) => `<path d="M${x! - r!} ${y}C${x! - r!} ${y! - r! * 1.700} ${x! + r!} ${y! - r! * 1.700} ${x! + r!} ${y}q${-r! / 2} 5 ${-r!} 0t${-r!} 0z" fill="${W.koral}" fill-opacity=".85" ${garis.replace('"4"', '"3"')}/>`).join("") });
export const periskop = (): Berdiri => ({ w: 120, h: 210, kaki: 196, isi: bayangan(60, 197, 40, 8) + oval(60, 192, 36, 10, EMAS_TUA) + lin("M60 40V186", 26) + lin("M60 40V186", 18, EMAS) + samar(lin("M55 60V180", 4, "#FFE9B8"), 0.8) + kotak(38, 6, 60, 40, 12, EMAS) + oval(98, 26, 10, 15, "#0D2440") + `<ellipse cx="99" cy="26" rx="5" ry="9" fill="${W.biolum}"/>` + kotak(36, 104, 48, 30, 10, EMAS_TUA) + lin("M36 119H14M84 119H106", 12) + lin("M36 119H14M84 119H106", 6, C.tomat) + kotak(26, 92, 26, 20, 7, "#33414A") });
export const kameraTua = (): Berdiri => ({ w: 110, h: 190, kaki: 178, isi: bayangan(55, 178, 40, 8) + lin("M55 84L24 174M55 84L86 174M55 84V170", 11) + lin("M55 84L24 174M55 84L86 174M55 84V170", 5, KAYU) + bentuk("M16 32H70V84H16z", KAYU) + bentuk("M70 38L88 30V86L70 78z", "#33414A") + samar(lin("M76 38V78M82 36V80", 3), 0.7) + oval(94, 58, 9, 20, EMAS) + `<ellipse cx="95" cy="58" rx="5" ry="13" fill="${W.biolum}"/>` + kotak(28, 14, 28, 18, 6, EMAS_TUA) + `<path d="M4 34Q2 74 18 84V32z" fill="#4A3B52" ${garis}/>` });
/** Vas kaca. Bunganya ditaruh di atas gambar ini. */
export const vas = (): Gambar => ({ w: 48, h: 56, isi: bentuk("M14 8H34L30 20Q42 30 38 46Q34 52 24 52T10 46Q6 30 18 20z", "#9ED8E0") + `<path d="M13 34Q12 44 18 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>` });
export const lilin = (nyala: boolean): Gambar => ({ w: 44, h: 84, isi: (nyala ? `<path d="M22 4Q34 20 22 32Q10 20 22 4z" fill="${W.lilin}" ${garis.replace('"4"', '"3"')}/><path d="M22 16Q27 24 22 30Q17 24 22 16z" fill="#FFFDF6"/>` : "") + lin("M22 36V30", 3) + kotak(14, 36, 16, 34, 4, C.susu) + bentuk("M14 40q4 10 8 0z", C.susu) + oval(22, 72, 17, 6, EMAS) });

// ---- Pigura ----
/** Pigura kerang dan mutiara untuk foto kami. Isinya kotak bening berukuran w x h di tengah. */
export function piguraKami(w: number, h: number): Gambar {
  const T = 17;
  const [W0, H0] = [w + 2 * T + 40, h + 2 * T + 62];
  const [x, y] = [20 + T, 40 + T];
  let isi = lin(`M${W0 / 2 - 46} 0V${y - T}M${W0 / 2 + 46} 0V${y - T}`, 5, EMAS_TUA) + kotak(x - T, y - T, w + 2 * T, h + 2 * T, 16, "#D9738A") + `<rect x="${x - T + 6}" y="${y - T + 6}" width="${w + 2 * T - 12}" height="${h + 2 * T - 12}" rx="11" fill="none" stroke="#FFD9CF" stroke-width="3"/>` + kotak(x - 4, y - 4, w + 8, h + 8, 5, C.krem);
  const n = Math.round((h + 2 * T) / 26);
  for (let i = 1; i < n; i++) for (const s of [x - T + 4, x + w + T - 4]) isi += mutiara(Math.round(s), Math.round(y - T + ((h + 2 * T) * i) / n), 5);
  // Kerang di empat sudut, dan lampu kecil di atasnya.
  const kerang = (a: number, b: number, d: number, s = 1) => g(a, b, bentuk("M0 14C-16 16 -22 -2 -16 -10Q-10 -20 0 -18Q10 -20 16 -10C22 -2 16 16 0 14z", W.koral) + lin("M0 12V-14M0 12L-9 -11M0 12L9 -11", 3, "#C9596B"), d, s);
  isi += kerang(x - T + 2, y - T + 2, -45) + kerang(x + w + T - 2, y - T + 2, 45) + kerang(x - T + 2, y + h + T - 2, -135) + kerang(x + w + T - 2, y + h + T - 2, 135);
  isi += lin(`M${W0 / 2} ${y - T}Q${W0 / 2} 18 ${W0 / 2} 22`, 5) + bentuk(`M${W0 / 2 - 24} 30Q${W0 / 2} 6 ${W0 / 2 + 24} 30z`, EMAS) + `<ellipse cx="${W0 / 2}" cy="30" rx="22" ry="5" fill="${W.lilin}"/>`;
  return { w: W0, h: H0, isi };
}
export function piguraLukisan(w: number, h: number, warna: string): Gambar {
  const T = 11;
  return { w: w + 2 * T + 8, h: h + 2 * T + 34, isi: lin(`M${w / 2 + T + 4} 2L${T + 16} 28M${w / 2 + T + 4} 2L${w + T - 8} 28`, 4, EMAS_TUA) + kotak(4, 26, w + 2 * T, h + 2 * T, 9, warna) + `<rect x="9" y="31" width="${w + 2 * T - 10}" height="${h + 2 * T - 10}" rx="6" fill="none" stroke="#FFE9B8" stroke-width="2.500" opacity=".8"/>` + kotak(T + 2, 24 + T, w + 4, h + 4, 3, C.tinta, false) };
}
/** Titik pojok gambar di dalam dua pigura itu. */
export const ISI_KAMI = { x: 37, y: 57 };
export const ISI_LUKISAN = { x: 15, y: 37 };
/** Buku menu, kartu, dan tudung saji. */
export const tudung = (): Gambar => ({ w: 90, h: 62, isi: oval(45, 52, 41, 8, EMAS_TUA) + bentuk("M8 50C8 14 82 14 82 50z", "#D9E3E6") + `<path d="M20 40C24 26 36 22 44 22" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` + oval(45, 14, 6, 6, EMAS) });
export const gelasPiala = (warna: string): Gambar => ({ w: 34, h: 56, isi: lin("M17 32V48", 6) + lin("M17 32V48", 2, "#DDF4F2") + oval(17, 50, 11, 4, "#DDF4F2") + bentuk("M5 6H29Q31 34 17 34T5 6z", "#EAFBFA") + `<path d="M7.500 15H26.500Q26 31 17 31T7.500 15z" fill="${warna}"/>` });
export const pinggirGelap = (): Gambar => ({ w: 256, h: 256, isi: `<radialGradient id="pg"><stop offset="0" stop-color="#061425" stop-opacity="0"/><stop offset=".36" stop-color="#061425" stop-opacity="0"/><stop offset=".72" stop-color="#061425" stop-opacity=".34"/><stop offset="1" stop-color="#061425" stop-opacity=".62"/></radialGradient><rect width="256" height="256" fill="url(#pg)"/>` });
export const jejak = (): Gambar => ({ w: 40, h: 56, isi: `<path d="M20 4C32 4 34 20 30 30Q28 38 20 38T10 30C6 20 8 4 20 4z" fill="#fff"/><path d="M20 42Q29 42 28 49T20 54T12 49T20 42z" fill="#fff"/>` });
