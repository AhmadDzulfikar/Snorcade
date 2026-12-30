import { HEWAN, hewanUtuh } from "../../client/art/hewan";
import { bentuk, C, kotak, lin, oval } from "../../client/art/svg";
import { lebah } from "../../client/art/barang";
import { jendelaGuri } from "../../client/art/palka";
import { gambarLawan } from "../../client/games/kata/seni/lawan";
import { buntal, MUSISI } from "../../client/kubah/seni/warga";
import { acak, ambil, antara, balon, bintang, g, MAINAN, orang, samar, taruh, teks, ulang, umbul, W } from "./alat";

const KAYU = "#A9713F";
const KAYU_TUA = "#6B4429";
/** Toko Mainan Gajah: rak penuh mainan, dan semua karakter bersembunyi di dalamnya. */
export function tokoMainan(): string {
  const r = acak(4242);
  const mainan = (s: number) => ambil(r, MAINAN)(ambil(r, W), ambil(r, W), ambil(r, W), r).replace(/^/, `<g transform="scale(${s.toFixed(3)})">`) + "</g>";
  let isi = `<rect width="3000" height="2000" fill="#7A3E4E"/>`;
  for (let x = 0; x < 3000; x += 90) isi += `<rect x="${x}" width="45" height="1500" fill="#8A4A58"/>`;
  isi += ulang(120, (i) => g((i * 271) % 3000, ((i * 137) % 1400) + 20, bintang(5, 9, 4, "#A9606C", false)));

  // Rak dinding: tujuh kolom, enam tingkat, tiap petak punya warna sendiri.
  const LATAR = ["#F3D9A4", "#BFE3D4", "#F7C9D2", "#BFE0EE", "#E6D3F0", "#FBE3B0", "#CFE6B4", "#F6C7A8"];
  const kolom = [20, 445, 870, 1240, 1760, 2130, 2555, 2980];
  const baris = [190, 400, 610, 820, 1030, 1240, 1460];
  const sembunyi: Record<string, (x: number, y: number) => string> = {
    "0-1": (x, y) => taruh(x + 300, y, gambarLawan("oyen", "tidur"), 226, 0.66),
    "5-0": (x, y) => taruh(x + 70, y, gambarLawan("uhu", "siaga"), 226, 0.72),
    "2-3": (x, y) => taruh(x + 190, y, buntal("biasa"), buntal("biasa").kaki, 0.6),
    "6-4": (x, y) => taruh(x + 300, y, gambarLawan("bebi", "senang"), 226, 0.66),
    "1-4": (x, y) => taruh(x + 90, y, gambarLawan("cici", "senang"), 226, 0.66),
    "4-2": (x, y) => { const m = MUSISI[3]!.badan("main"); return taruh(x + 200, y - 10, m, m.kaki, 0.9); },
    "6-2": (x, y) => { const m = MUSISI[1]!.badan("bangga"); return taruh(x + 90, y, m, m.kaki, 0.8); },
    "0-4": (x, y) => { const m = MUSISI[0]!.badan("main"); return taruh(x + 120, y, m, m.kaki, 0.85); },
  };
  for (let b = 0; b < 6; b++) for (let k = 0; k < 7; k++) {
    if (k === 3 && b > 0) continue;
    const [x0, x1, y0, y1] = [kolom[k]!, kolom[k + 1]!, baris[b]!, baris[b + 1]!];
    if (k === 3) continue;
    isi += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${LATAR[(k * 3 + b * 5) % 8]}"/>`;
    const pola = (k + b) % 3;
    isi += samar(ulang(14, (i) => { const x = x0 + 24 + ((i * 97) % (x1 - x0 - 40)); const y = y0 + 20 + ((i * 53) % (y1 - y0 - 40)); return pola === 0 ? `<circle cx="${x}" cy="${y}" r="8" fill="#fff"/>` : pola === 1 ? lin(`M${x - 10} ${y}h20`, 6, "#fff") : g(x, y, bintang(4, 12, 5, "#fff", false)); }), 0.5);
    isi += `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="30" fill="#3A1D12" opacity=".22"/>`;
    // Baris belakang lebih kecil dan sedikit lebih tinggi, baris depan memenuhi raknya.
    for (let x = x0 + 40; x < x1 - 30; x += antara(r, 62, 84)) isi += g(x, y1 - 26, mainan(antara(r, 0.86, 1.02)), 0, 1);
    for (let x = x0 + 58; x < x1 - 44; x += antara(r, 92, 122)) isi += g(x, y1 - 10, mainan(antara(r, 1.02, 1.24)), antara(r, -4, 4), 1);
    isi += sembunyi[`${k}-${b}`]?.(x0, y1 - 8) ?? "";
  }
  // Papan dan tiang raknya.
  for (const y of baris) isi += kotak(0, y - 12, 1254, 24, 4, KAYU) + kotak(1746, y - 12, 1254, 24, 4, KAYU) + `<path d="M10 ${y - 5}H1244M1756 ${y - 5}H2990" stroke="#D9A268" stroke-width="4" opacity=".7"/>`;
  for (const x of [6, 445, 870, 1240, 1760, 2130, 2555, 2994]) isi += kotak(x - 13, 176, 26, 1300, 4, KAYU) + ulang(3, (i) => oval(x, 300 + i * 430, 6, 6, C.kunyit));
  for (const [x, l] of [[8, 1236], [1756, 1236]] as const) isi += bentuk(`M${x} 180Q${x + l / 2} 96 ${x + l} 180z`, KAYU_TUA) + ulang(9, (i) => g(x + 120 + i * 124, 164 - Math.sin(((i + 1) / 10) * Math.PI) * 26, bintang(5, 15, 7, W[i % 6]!)));

  // Lorong tengah: jendela malam, teater boneka, dan tangga ke gudang.
  isi += `<rect x="1253" y="150" width="494" height="1330" fill="#5B2F3E"/>` + bentuk("M1290 860V440Q1290 240 1500 240T1710 440V860z", "#2B4562") + samar(ulang(46, (i) => `<circle cx="${1310 + ((i * 83) % 380)}" cy="${290 + ((i * 59) % 400)}" r="${2 + (i % 3)}" fill="#FFF4DC"/>`), 0.9) + oval(1600, 380, 54, 54, "#FFE9B0") + `<circle cx="1622" cy="366" r="46" fill="#2B4562"/>` + ulang(6, (i) => kotak(1302 + i * 68, 700 - ((i * 37) % 90), 62, 200, 3, ["#20364E", "#28465F"][i % 2]!) + ulang(6, (k) => `<rect x="${1312 + i * 68 + (k % 2) * 26}" y="${724 - ((i * 37) % 90) + Math.floor(k / 2) * 40}" width="16" height="22" rx="2" fill="${(i + k) % 3 ? "#FFD58A" : "#15263A"}"/>`)) + lin("M1500 240V860M1290 540H1710", 18) + lin("M1500 240V860M1290 540H1710", 9, KAYU) + `<path d="M1290 860V440Q1290 240 1500 240T1710 440V860z" fill="none" stroke="${C.tinta}" stroke-width="26"/><path d="M1290 860V440Q1290 240 1500 240T1710 440V860z" fill="none" stroke="${KAYU}" stroke-width="15"/>`;
  isi += kotak(1262, 850, 476, 34, 6, KAYU) + ulang(6, (i) => g(1310 + i * 76, 852, mainan(0.86)));
  isi += taruh(1500, 480, { w: 80, h: 80, isi: jendelaGuri("intip").isi }, 40, 1.5);
  // Panggung boneka
  isi += kotak(1270, 930, 460, 420, 10, "#C93A24") + `<rect x="1300" y="990" width="400" height="250" fill="#FBE3B0"/>` + ulang(5, (i) => oval(1330 + i * 86, 1060 + (i % 2) * 34, 24, 24, ["#F7C9D2", "#BFE0EE"][i % 2]!, false)) + g(1390, 1240, MAINAN[1]!(C.permen, "", C.kunyit, r), 0, 1.25) + g(1510, 1240, MAINAN[5]!(C.mint, "", C.tomat, r), 0, 1.35) + g(1624, 1240, MAINAN[0]!("#C98A4B", "", C.tomat, r), 0, 1.25) + bentuk("M1290 980Q1330 1130 1296 1250H1340Q1390 1100 1360 980z", "#D9485F") + bentuk("M1710 980Q1670 1130 1704 1250H1660Q1610 1100 1640 980z", "#D9485F") + bentuk("M1284 976H1716V1010Q1680 1044 1644 1010Q1608 1044 1572 1010Q1536 1044 1500 1010Q1464 1044 1428 1010Q1392 1044 1356 1010Q1320 1044 1284 1010z", C.kunyit) + kotak(1284, 1240, 432, 96, 6, "#A92D45") + teks(1500, 1308, "TEATER", 56, C.krem);

  // Papan nama dan gantungan dari langit-langit.
  isi += umbul(0, 26, 900, 26, 54, 22, r) + umbul(2100, 26, 3000, 26, 54, 22, r);
  isi += lin("M1060 0V60M1940 0V60", 8) + kotak(940, 40, 1120, 156, 34, C.kunyit) + kotak(964, 62, 1072, 112, 22, C.krem) + teks(1500, 148, "Toko Mainan Gajah", 92, C.tomat, C.susu) + ulang(18, (i) => oval(966 + i * 63, 52, 7, 7, i % 2 ? "#FFF3C4" : C.tomat)) + ulang(18, (i) => oval(966 + i * 63, 184, 7, 7, i % 2 ? C.tomat : "#FFF3C4"));
  for (const [x, t, n, s] of [[180, 230, 11, 1.2], [560, 300, 13, 1.25], [760, 210, 29, 1.1], [2260, 250, 13, 1.2], [2460, 330, 11, 1.25], [2800, 230, 29, 1.2], [1330, 330, 12, 0.9], [1660, 420, 7, 0.8]] as const) isi += lin(`M${x} 0V${t - 100 * s}`, 3) + g(x, t, MAINAN[n]!(ambil(r, W), ambil(r, W), ambil(r, W), r), 0, s);

  // Lantai papan catur hangat dengan karpet rel kereta.
  isi += `<rect y="1476" width="3000" height="524" fill="#C98A4B"/>`;
  for (let y = 0; y < 6; y++) for (let x = -2; x < 24; x++) if ((x + y) % 2) { const f = (v: number, u: number) => `${1500 + (u * 140 - 1500) * (0.86 + v * 0.05)} ${1476 + v * 88}`; isi += `<path d="M${f(y, x)}L${f(y, x + 1)}L${f(y + 1, x + 1)}L${f(y + 1, x)}z" fill="#B4763A"/>`; }
  isi += `<rect y="1470" width="3000" height="26" fill="${KAYU_TUA}" stroke="${C.tinta}" stroke-width="4"/>`;
  isi += oval(760, 1800, 640, 168, "#3E7F74") + `<ellipse cx="760" cy="1800" rx="604" ry="148" fill="none" stroke="#FFF4DC" stroke-width="7" stroke-dasharray="26 18"/>` + `<ellipse cx="760" cy="1796" rx="480" ry="106" fill="none" stroke="${C.tinta}" stroke-width="46"/><ellipse cx="760" cy="1796" rx="480" ry="106" fill="none" stroke="#8A5A33" stroke-width="38" stroke-dasharray="14 16"/><ellipse cx="760" cy="1796" rx="492" ry="114" fill="none" stroke="#D9E3E6" stroke-width="6"/><ellipse cx="760" cy="1796" rx="466" ry="96" fill="none" stroke="#D9E3E6" stroke-width="6"/>`;
  const dekat: [number, string][] = [];
  const di = (x: number, y: number, s: string) => dekat.push([y, g(x, y, s)]);
  for (const [a, w] of [[2.5, 0], [2.78, 1], [3.06, 2], [3.34, 3]] as const) di(760 + Math.cos(a) * 480, 1804 + Math.sin(a) * 106, w ? `<g transform="scale(1.15)">${kotak(-44, -60, 88, 44, 6, W[w + 3]!)}${ulang(3, (i) => oval(-26 + i * 26, -64, 13, 13, W[(w * 3 + i) % 12]!))}${oval(-24, -10, 11, 11, "#33414A")}${oval(24, -10, 11, 11, "#33414A")}</g>` : `<g transform="scale(-1.25 1.25)">${MAINAN[10]!(C.tomat, C.kunyit, C.mint, r)}</g>`);
  for (const [x, y, n, s] of [[620, 1800, 20, 1.6], [900, 1810, 32, 1.7], [760, 1770, 31, 1.4], [1010, 1870, 3, 1.3], [500, 1850, 4, 1.3]] as const) di(x, y, `<g transform="scale(${s})">${MAINAN[n]!(ambil(r, W), ambil(r, W), ambil(r, W), r)}</g>`);

  // Gajah di meja kasir.
  dekat.push([1640, taruh(1500, 1660, hewanUtuh(HEWAN.gajah, "senang"), 244, 2.05)]);
  dekat.push([1700, bentuk("M1120 1560H1880L1916 1810H1084z", "#A9713F") + bentuk("M1096 1520H1904V1574H1096z", "#C98A4B") + ulang(5, (i) => kotak(1140 + i * 148, 1604, 122, 170, 8, ["#D9485F", "#3E7F74"][i % 2]!) + g(1201 + i * 148, 1692, bintang(5, 40, 18, C.kunyit))) + `<path d="M1120 1536H1880" stroke="#E6B47C" stroke-width="7" opacity=".8"/>`]);
  dekat.push([1702, g(1230, 1524, kotak(-76, -96, 152, 96, 10, C.mint) + kotak(-58, -150, 116, 56, 8, "#10242E") + teks(0, -108, "500", 40, "#8FE3B6") + ulang(8, (i) => kotak(-58 + (i % 4) * 30, -78 + Math.floor(i / 4) * 26, 22, 18, 4, W[i]!)) + kotak(-70, -20, 140, 16, 4, "#5FB597")) + g(1790, 1524, MAINAN[22]!(C.tomat, C.mint, C.kunyit, r), 0, 1.2) + g(1690, 1524, MAINAN[25]!(C.tomat, C.kunyit, C.susu, r), 0, 1) + g(1380, 1524, MAINAN[26]!(C.permen, "#35607A", C.mint, r), 0, 0.9)]);

  // Teman-teman yang mengintip dan bermain.
  const h = (x: number, y: number, n: keyof typeof HEWAN, m: "tidur" | "bangun" | "senang", kaki: number, s: number) => dekat.push([y, taruh(x, y, hewanUtuh(HEWAN[n], m), kaki, s)]);
  h(150, 1690, "katak", "senang", 222, 1.05);
  h(2790, 1700, "kudanil", "bangun", 240, 1.15);
  h(2270, 1660, "kura", "senang", 226, 1);
  dekat.push([1880, taruh(2560, 1890, gambarLawan("joni", "senang"), 226, 1.05)], [1960, taruh(300, 1985, gambarLawan("tapi", "senang"), 226, 1.05)]);
  for (const [x, y, p] of [[400, 1640, 2], [1010, 1650, 1], [2060, 1690, 3], [2480, 1660, 5], [1960, 1950, 1], [1180, 1960, 0], [1500, 1980, 2], [2900, 1960, 3], [60, 1960, 4]] as const) di(x, y, `<g transform="scale(1.2)">${orang(r, p)}</g>`);
  // Kolam bola dan keranjang penuh boneka.
  dekat.push([1930, ulang(70, (i) => oval(2020 + ((i * 71) % 420), 1800 + ((i * 29) % 90), 25, 25, W[(i * 5) % 12]!)) + g(2240, 1830, `<g transform="scale(1.1)">${MAINAN[29]!(C.kunyit, C.tomat, C.permen, r)}</g>`) + bentuk("M1980 1850Q2230 1930 2480 1850L2450 1960Q2230 2020 2010 1960z", "#7CC4E0") + ulang(6, (i) => g(2050 + i * 74, 1930 - Math.abs(i - 2.5) * 5, bintang(5, 20, 9, C.susu)))]);
  dekat.push([1996, ulang(5, (i) => g(690 + i * 62, 1950, `<g transform="scale(1.05)">${MAINAN[i % 3]!(W[i * 2]!, C.krem, W[i + 3]!, r)}</g>`, (i - 2) * 9)) + bentuk("M620 1910H1000L970 2010H650z", "#C98A4B") + lin("M630 1936H992M640 1966H984M700 1912L690 2004M780 1912V2004M860 1912V2004M940 1912L950 2004", 4, KAYU_TUA)]);
  for (let i = 0; i < 26; i++) di(antara(r, 40, 2960), antara(r, 1720, 1990), `<g transform="scale(${antara(r, 0.6, 0.95).toFixed(2)})">${MAINAN[18 + Math.floor(r() * 6)]!(ambil(r, W), ambil(r, W), ambil(r, W), r)}</g>`);
  isi += dekat.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
  // Balon dan lebah yang membawa balon paling besar.
  isi += ulang(5, (i) => g(2700 + (i - 2) * 8, 1480, balon(W[i]!, 190 + (i % 3) * 46, 1.1), (i - 2) * 13)) + g(1950, 1200, balon(C.kunyit, 150, 1.4)) + taruh(1950, 1262, lebah("kerja"), 50, 1.3);
  return isi;
}
