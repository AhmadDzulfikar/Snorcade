import { bentuk, C, type Gambar, garis, lin, oval } from "../../art/svg";

/** Warna Kubah Laut. Hanya dua sumber cahaya: `lilin` yang hangat dari meja, dan `biolum` yang dingin dari luar. */
export const W = { palung: "#0D2440", laut: "#17496B", biolum: "#7FE3E0", koral: "#FF8C7A", lilin: "#FFD58A" } as const;
export const LATAR = { x: -280, y: -230, w: 2060, h: 1360 };
/** Garis lantai: di atasnya kaca, di bawahnya lantai. */
export const LANTAI = 300;
const benih = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const g = (x: number, y: number, isi: string, putar = 0, skala: number | string = 1) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const cahaya = (id: string, warna: string, stop: [number, number][]) => `<radialGradient id="${id}">${stop.map(([o, a]) => `<stop offset="${o}" stop-color="${warna}" stop-opacity="${a}"/>`).join("")}</radialGradient>`;

/** Karang bercabang yang ujungnya menyala. */
const cabang = (x: number, y: number, s: number, warna: string, nyala: string) => g(x, y, lin("M0 0V-34M0 -14L-18 -34V-52M0 -20L20 -40V-60M-18 -40L-30 -52M20 -46L34 -56M0 -34V-66", 13, C.tinta) + lin("M0 0V-34M0 -14L-18 -34V-52M0 -20L20 -40V-60M-18 -40L-30 -52M20 -46L34 -56M0 -34V-66", 7, warna) + [[-18, -53], [20, -61], [-31, -53], [35, -57], [0, -67]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="${nyala}"/>`).join(""), 0, s);
const tabung = (x: number, y: number, s: number, warna: string) => g(x, y, [[-16, 44], [2, 62], [20, 38]].map(([a, h]) => bentuk(`M${a! - 9} 0V${-h!}H${a! + 9}V0z`, warna) + oval(a!, -h!, 9, 4.500, W.palung) + `<ellipse cx="${a}" cy="${-h!}" rx="5" ry="2.200" fill="${W.biolum}"/>`).join(""), 0, s);
const otak = (x: number, y: number, s: number, warna: string) => g(x, y, bentuk("M-34 0C-36 -34 36 -34 34 0z", warna) + samar(lin("M-22 -4q4 -14 12 -8t10 -8t12 6t10 8M-14 -18q8 -4 12 0M10 -20q6 2 8 8", 3, W.biolum), 0.75), 0, s);
const lamun = (x: number, y: number, s: number) => g(x, y, [-20, -8, 4, 16].map((a, i) => lin(`M${a} 0q${i % 2 ? 9 : -9} -22 0 -44t0 -${22 + i * 6}`, 6, i % 2 ? "#1F6E70" : "#2A8A86")).join(""), 0, s);

/** Laut malam di luar kaca: bulan di permukaan, tiga lapis bukit, dan taman karang di kakinya. */
export function lautMalam(): Gambar {
  const a = benih(20261230);
  const { x, y, w } = LATAR;
  const bawah = LANTAI + 40;
  const bulan = { x: 1060, y: -96 };
  let isi = `<linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C6E93"/><stop offset=".34" stop-color="#1B527A"/><stop offset=".72" stop-color="#123556"/><stop offset="1" stop-color="${W.palung}"/></linearGradient>` + cahaya("bln", "#F4FBE8", [[0, 1], [0.16, 0.8], [0.4, 0.26], [1, 0]]) + `<linearGradient id="srt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDEFEA"/><stop offset=".55" stop-color="#CDEFEA" stop-opacity=".45"/><stop offset=".86" stop-color="#CDEFEA" stop-opacity="0"/></linearGradient>` + cahaya("dgn", W.biolum, [[0, 0.5], [0.5, 0.16], [1, 0]]) +
    `<rect x="${x}" y="${y}" width="${w}" height="${bawah - y}" fill="url(#air)"/>`;
  // Permukaan air dilihat dari bawah, dengan pantulan bulan yang pecah-pecah.
  isi += `<ellipse cx="${bulan.x}" cy="${bulan.y}" rx="420" ry="230" fill="url(#bln)" opacity=".75"/>` + oval(bulan.x, bulan.y, 58, 40, "#FBF6DC", false);
  for (let i = 0; i < 30; i++) { const px = bulan.x + (a() - 0.5) * 720; const py = y + 10 + a() * 130; isi += `<path d="M${px.toFixed(0)} ${py.toFixed(0)}q${(14 + a() * 22).toFixed(0)} -7 ${(34 + a() * 40).toFixed(0)} 0" fill="none" stroke="#CDEFEA" stroke-width="${(2 + a() * 3).toFixed(1)}" stroke-linecap="round" opacity="${(0.14 + a() * 0.3).toFixed(2)}"/>`; }
  // Berkas cahaya bulan yang turun miring.
  for (const [dx, l, o] of [[-300, 90, 0.09], [-150, 130, 0.12], [0, 110, 0.14], [160, 120, 0.1], [330, 80, 0.07]] as const) isi += `<path d="M${bulan.x + dx * 0.5} ${y}h${l * 0.7}L${bulan.x + dx * 1.7 + l * 1.900} ${bawah}h${-l * 2.300}z" fill="url(#srt)" opacity="${o * 1.500}"/>`;
  const bukit = (dasar: number, t: number, warna: string, n: number) => { let d = `M${x} ${bawah}V${dasar}`; const l = w / n; for (let i = 0; i < n; i++) d += `q${(l / 2).toFixed(0)} ${(-t * (0.4 + a() * 0.9)).toFixed(0)} ${l.toFixed(0)} ${((a() - 0.5) * 20).toFixed(0)}`; return `<path d="${d}V${bawah}z" fill="${warna}"/>`; };
  isi += bukit(196, 96, "#173F62", 6) + bukit(232, 70, "#133552", 9);
  // Lampu-lampu kecil jauh, seperti kota ubur-ubur.
  for (let i = 0; i < 70; i++) isi += `<circle cx="${(x + a() * w).toFixed(0)}" cy="${(120 + a() * 110).toFixed(0)}" r="${(1.200 + a() * 1.800).toFixed(1)}" fill="${a() < 0.3 ? W.koral : W.biolum}" opacity="${(0.25 + a() * 0.5).toFixed(2)}"/>`;
  isi += bukit(272, 46, "#0F2B47", 12);
  for (let i = 0; i < 16; i++) isi += `<ellipse cx="${(x + (i + a()) * (w / 16)).toFixed(0)}" cy="262" rx="${(70 + a() * 60).toFixed(0)}" ry="${(40 + a() * 26).toFixed(0)}" fill="url(#dgn)"/>`;
  // Taman karang. Yang menyala hanya ujung-ujungnya.
  for (let i = 0; i < 34; i++) {
    const px = x + 20 + ((i + a() * 0.7) * (w - 40)) / 34;
    const s = 1.050 + a() * 0.75;
    const j = Math.floor(a() * 5);
    isi += j === 0 ? cabang(px, bawah - 70, s, "#C9596B", "#FFD9CF") : j === 1 ? tabung(px, bawah - 70, s, "#3E7E9B") : j === 2 ? otak(px, bawah - 70, s, "#8A5C8E") : j === 3 ? cabang(px, bawah - 70, s, "#2F8E93", W.biolum) : lamun(px, bawah - 68, s);
  }
  return { w: LATAR.w, h: bawah - y, isi: `<g transform="translate(${-x} ${-y})">${isi}</g>` };
}

/** Pemandangan kedua: bukit di atas lampu kota, dengan langit penuh bintang. */
export function puncakMalam(): Gambar {
  const a = benih(71);
  const { x, y, w } = LATAR;
  const bawah = LANTAI + 40;
  let isi = `<linearGradient id="lgt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1A33"/><stop offset=".6" stop-color="#1D3A63"/><stop offset=".86" stop-color="#4A5A86"/><stop offset="1" stop-color="#A9788A"/></linearGradient>` + cahaya("bs", "#CFE0FF", [[0, 0.35], [1, 0]]) + cahaya("kt", W.lilin, [[0, 0.55], [1, 0]]) + `<rect x="${x}" y="${y}" width="${w}" height="${bawah - y}" fill="url(#lgt)"/>`;
  // Bima sakti, lalu bintang dari yang paling redup.
  for (let i = 0; i < 14; i++) isi += `<ellipse cx="${80 + i * 118}" cy="${130 - i * 24}" rx="${110 + a() * 60}" ry="${44 + a() * 22}" transform="rotate(-12 ${80 + i * 118} ${130 - i * 24})" fill="url(#bs)"/>`;
  for (let i = 0; i < 330; i++) { const py = y + a() ** 1.300 * 430; isi += `<circle cx="${(x + a() * w).toFixed(0)}" cy="${py.toFixed(0)}" r="${(0.8 + a() ** 3 * 2.600).toFixed(1)}" fill="${a() < 0.15 ? "#FFE3B0" : "#EAF2FF"}" opacity="${(0.35 + a() * 0.65).toFixed(2)}"/>`; }
  isi += oval(330, -40, 46, 46, "#FBF3D6", false) + oval(350, -52, 38, 38, "#101F3B", false);
  const garisBukit = (d: string, f: string) => `<path d="${d}V${bawah}H${x}z" fill="${f}"/>`;
  isi += garisBukit(`M${x} 214Q0 150 260 196T760 176T1240 200T${x + w} 160`, "#22345A") + `<ellipse cx="760" cy="250" rx="820" ry="70" fill="url(#kt)"/>`;
  for (let i = 0; i < 420; i++) { const px = x + a() * w; const py = 210 + a() * 78 + Math.abs(px - 760) * 0.012; isi += `<rect x="${px.toFixed(0)}" y="${py.toFixed(0)}" width="${(2 + a() * 3).toFixed(1)}" height="${(2 + a() * 3).toFixed(1)}" rx="1" fill="${a() < 0.7 ? W.lilin : a() < 0.5 ? "#FFF4DC" : W.koral}" opacity="${(0.45 + a() * 0.55).toFixed(2)}"/>`; }
  isi += garisBukit(`M${x} 292Q120 250 420 282T980 276T${x + w} 262`, "#0E1D33");
  for (let i = 0; i < 46; i++) { const px = x + i * 46 + a() * 24; const s = 0.7 + a() * 0.9; isi += g(px, 306, `<path d="M0 0L-15 0L-5 -16H-11L-2 -32H-7L0 -48L7 -32H2L11 -16H5L15 0z" fill="#0A1626"/>`, 0, s); }
  return { w: LATAR.w, h: bawah - y, isi: `<g transform="translate(${-x} ${-y})">${isi}</g>` };
}

// ---- Yang bergerak di luar kaca ----
export function ikan(warna: string, belang: string): Gambar {
  return { w: 72, h: 46, isi: bentuk("M50 23L68 9Q62 23 68 37z", belang) + oval(32, 23, 25, 15, warna) + `<path d="M34 9Q28 23 34 37L42 34Q37 23 42 12z" fill="${belang}"/>` + bentuk("M26 9Q34 0 42 10z", belang) + oval(17, 20, 3.600, 4, C.susu, false) + oval(16.500, 20.500, 2, 2.400, C.tinta, false) };
}
/** Ubur-ubur yang melayang seperti lampion. `kuncup` untuk gerak mengembang dan menguncup. */
export function uburUbur(warna: string, kuncup: boolean): Gambar {
  const l = kuncup ? 27 : 34;
  const t = kuncup ? 40 : 34;
  const ekor = [-18, -7, 5, 16].map((x, i) => `<path d="M${60 + x * (l / 34)} ${28 + t}q${i % 2 ? 7 : -7} 13 0 26t${i % 2 ? -4 : 4} 26" fill="none" stroke="${warna}" stroke-width="4" stroke-linecap="round" opacity=".8"/>`).join("");
  return { w: 120, h: 140, isi: cahaya("u", warna, [[0, 0.6], [0.45, 0.24], [1, 0]]) + `<circle cx="60" cy="52" r="56" fill="url(#u)"/>` + ekor + `<path d="M${60 - l} ${26 + t}C${60 - l - 4} 14 ${60 + l + 4} 14 ${60 + l} ${26 + t}q${-l / 4} 9 ${-l / 2} 0t${-l / 2} 0t${-l / 2} 0t${-l / 2} 0z" fill="${warna}" fill-opacity=".78" ${garis}/>` + `<ellipse cx="${60 - l * 0.35}" cy="${t}" rx="${l * 0.26}" ry="7" fill="#fff" opacity=".65"/>` + oval(51, 48, 2.600, 3.400, C.tinta, false) + oval(69, 48, 2.600, 3.400, C.tinta, false) + lin("M57 54q3 3 6 0", 2.500) };
}
export const penyu = (): Gambar => ({ w: 190, h: 120, isi: bentuk("M58 40Q40 6 16 14Q30 36 50 58z", "#6FA889") + bentuk("M128 74Q140 104 160 108Q156 86 144 66z", "#6FA889") + bentuk("M56 78Q42 96 26 98Q34 80 50 68z", "#6FA889") + oval(96, 58, 54, 32, "#4E8F74") + `<g opacity=".7">${lin("M70 40L84 56L74 76M84 56H110M110 56L122 40M110 56L120 76", 4, "#2F6650")}</g>` + bentuk("M146 52Q160 34 178 44Q186 54 176 64Q160 70 146 64z", "#8FC7A6") + oval(171, 50, 2.800, 3.400, C.tinta, false) + lin("M172 60q4 0 7 -3", 3) });
export const pari = (): Gambar => ({ w: 260, h: 130, isi: bentuk("M130 28C96 18 46 34 10 74C52 66 78 84 104 96H156C182 84 208 66 250 74C214 34 164 18 130 28z", "#2C5577") + `<path d="M130 40C110 36 80 44 58 58C88 58 100 74 112 84H148C160 74 172 58 202 58C180 44 150 36 130 40z" fill="#4E7FA0" opacity=".7"/>` + bentuk("M112 26Q104 10 96 14Q100 26 108 32zM148 26Q156 10 164 14Q160 26 152 32z", "#2C5577") + lin("M130 96Q134 112 126 126", 5) + oval(116, 40, 3, 3.600, C.susu, false) + oval(144, 40, 3, 3.600, C.susu, false) });
export const paus = (): Gambar => ({ w: 620, h: 240, isi: bentuk("M20 126C20 60 130 26 270 34C400 40 480 84 548 96Q560 60 604 52Q600 84 584 100Q606 116 612 146Q570 146 548 118C470 150 400 196 260 204C120 210 20 190 20 126z", "#2F5F86") + `<path d="M26 142C60 196 160 206 260 202C350 198 410 172 462 148C380 158 150 176 26 142z" fill="#BFD9E2" opacity=".85"/>` + `<g opacity=".5">${lin("M70 170Q150 186 240 184M100 184Q180 198 270 192", 4, "#7FA5B8")}</g>` + bentuk("M190 176Q176 222 226 232Q248 206 244 174z", "#2F5F86") + oval(98, 118, 7, 9, C.tinta, false) + oval(95, 115, 2.500, 2.800, C.susu, false) + lin("M36 148Q80 152 116 138", 5) + `<ellipse cx="120" cy="138" rx="13" ry="7" fill="${W.koral}" opacity=".55"/>` + `<path d="M180 58Q270 44 360 66" fill="none" stroke="#5F94B4" stroke-width="7" stroke-linecap="round" opacity=".6"/>` });
export const gelembung = (): Gambar => ({ w: 40, h: 40, isi: `<circle cx="20" cy="20" r="15" fill="${W.biolum}" fill-opacity=".18" stroke="#CDEFEA" stroke-width="3"/><path d="M11 17A10 10 0 0 1 18 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` });
export const gelembungBesar = (): Gambar => ({ w: 240, h: 240, isi: `<circle cx="120" cy="120" r="110" fill="${W.biolum}" fill-opacity=".14" stroke="#CDEFEA" stroke-width="6"/><path d="M42 96A84 84 0 0 1 92 44" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".85"/><circle cx="176" cy="172" r="9" fill="#fff" opacity=".6"/>` });
