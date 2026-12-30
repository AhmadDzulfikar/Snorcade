import { HEWAN, hewanUtuh } from "../../client/art/hewan";
import { bentuk, C, garis, kotak, lin, oval } from "../../client/art/svg";
import { gambarLawan } from "../../client/games/kata/seni/lawan";
import { ikan, paus, pari, penyu, uburUbur } from "../../client/kubah/seni/laut";
import { PULAU } from "../../shared/balap/lintasan";
import { acak, ambil, antara, awan, bintang, g, MAINAN, orang, pohonKelapa, samar, semak, taruh, teks, ulang, W } from "./alat";

type T = [number, number];
/** Garis halus lewat semua titik, tertutup. */
const halus = (p: readonly T[]) => { const n = p.length; let d = `M${p[0]!.map((v) => v.toFixed(0)).join(" ")}`; for (let i = 0; i < n; i++) { const [a, b, c, e] = [p[(i + n - 1) % n]!, p[i]!, p[(i + 1) % n]!, p[(i + 2) % n]!]; d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(0)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(0)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(0)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(0)} ${c[0].toFixed(0)} ${c[1].toFixed(0)}`; } return `${d}z`; };
const dalam = (p: readonly T[], x: number, y: number) => { let v = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = [p[i]!, p[j]!]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) v = !v; } return v; };
/** Peta Pulau Tempurung: seluruh pulau dari atas, lengkap dengan makhluk dan treknya. */
export function pulauTempurung(): string {
  const r = acak(777);
  // Trek yang sama persis dengan balapan, dipas ke tengah pulau.
  const t = PULAU.titik.map(([x, z]): T => [x, z]);
  const [x0, x1, y0, y1] = [Math.min(...t.map((p) => p[0])), Math.max(...t.map((p) => p[0])), Math.min(...t.map((p) => p[1])), Math.max(...t.map((p) => p[1]))];
  const s = Math.min(1880 / (x1 - x0), 1080 / (y1 - y0));
  const trek = t.map(([x, y]): T => [1500 + (x - (x0 + x1) / 2) * s, 950 + (y - (y0 + y1) / 2) * s]);
  const jauhTrek = (x: number, y: number) => { let d = Infinity; trek.forEach((a, i) => { const b = trek[(i + 1) % trek.length]!; const [ux, uy] = [b[0] - a[0], b[1] - a[1]]; const k = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy))); d = Math.min(d, Math.hypot(x - a[0] - k * ux, y - a[1] - k * uy)); }); return d; };

  // Bentuk pulaunya kura-kura dilihat dari atas: tempurung, kepala di kanan, empat kaki, dan ekor.
  const tepi: T[] = [];
  const N = 72;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const dekat = (m: number, l: number) => { const d = Math.atan2(Math.sin(a - m), Math.cos(a - m)); return Math.exp(-((d / l) ** 2)); };
    const k = 1 + dekat(0, 0.2) * 0.17 + (dekat(0.78, 0.15) + dekat(-0.78, 0.15)) * 0.17 + (dekat(2.42, 0.15) + dekat(-2.42, 0.15)) * 0.16 + dekat(Math.PI, 0.09) * 0.1 + Math.sin(i * 2.3) * 0.012;
    tepi.push([1500 + Math.cos(a) * 1190 * k, 960 + Math.sin(a) * 748 * k]);
  }
  const perbesar = (f: number) => tepi.map(([x, y]): T => [1500 + (x - 1500) * f, 960 + (y - 960) * (f + (f - 1) * 0.45)]);
  let isi = `<rect width="3000" height="2000" fill="#2B7A9B"/>`;
  for (const [f, w] of [[1.24, "#3189A8"], [1.17, "#3D9BB4"], [1.1, "#57B4C1"], [1.045, "#86D3CF"]] as const) isi += `<path d="${halus(perbesar(f))}" fill="${w}"/>`;
  isi += samar(ulang(900, (i) => { const [x, y] = [(i * 377 + (i % 7) * 13) % 3000, (i * 211) % 2000]; return dalam(perbesar(1.05), x, y) ? "" : lin(`M${x - 24} ${y}q12 -12 24 0t24 0`, 5, ["#CDEBF2", "#1D6384", "#7CC4E0"][i % 3]); }), 0.55);
  isi += `<path d="${halus(tepi)}" fill="#F3D9A4" stroke="${C.tinta}" stroke-width="9"/><path d="${halus(perbesar(0.985))}" fill="none" stroke="#FFF4DC" stroke-width="9" stroke-dasharray="3 24" stroke-linecap="round"/>`;
  isi += `<path d="${halus(tepi.map(([x, y]): T => [1500 + (x - 1500) * 0.9, 960 + (y - 960) * 0.86]))}" fill="#8CC285" stroke="#5F9A5C" stroke-width="8"/>`;

  // Corak tempurung: petak-petak daerah dengan warna tanah yang berbeda.
  const daerah: [number, number, number, number, string, string][] = [[1480, 540, 470, 210, "#5FA070", "Hutan Rindang"], [760, 690, 360, 230, "#C9A46A", "Tebing Loncat"], [1500, 970, 360, 190, "#B3D489", "Padang Kelapa"], [2240, 770, 330, 230, "#7FC8A9", "Kebun Klepon"], [790, 1220, 360, 210, "#8E86B8", "Goa Kristal"], [2200, 1220, 350, 200, "#F0C987", "Kampung Pantai"], [1500, 1410, 470, 160, "#A9CF7E", "Rawa Teratai"]];
  for (const [x, y, a, b, w] of daerah) isi += `<path d="${halus(Array.from({ length: 14 }, (_, i): T => { const k = 1 + Math.sin(i * 2.7 + x) * 0.07; return [x + Math.cos((i / 14) * 6.283) * a * k, y + Math.sin((i / 14) * 6.283) * b * k]; }))}" fill="${w}" stroke="#4E7F57" stroke-width="6" stroke-dasharray="22 14" stroke-opacity=".5"/>`;
  isi += samar(ulang(700, (i) => { const [x, y] = [420 + ((i * 257) % 2160), 400 + ((i * 131) % 1220)]; return dalam(perbesar(0.88), x, y) ? lin(`M${x} ${y}l-5 -13M${x + 5} ${y}l2 -16M${x + 11} ${y}l7 -11`, 3, "#3C7657") : ""; }), 0.45);
  // Rawa, sungai, dan air terjun.
  isi += lin("M1500 420C1450 560 1600 640 1540 760S1330 900 1420 1010S1640 1180 1560 1300S1450 1380 1500 1440", 50) + lin("M1500 420C1450 560 1600 640 1540 760S1330 900 1420 1010S1640 1180 1560 1300S1450 1380 1500 1440", 40, "#57B4C1") + samar(lin("M1500 440C1456 560 1604 650 1544 750M1420 1010C1500 1100 1600 1160 1560 1280", 6, "#DDF2F0"), 0.8) + oval(1500, 1450, 250, 78, "#57B4C1") + ulang(14, (i) => g(1310 + ((i * 131) % 380), 1410 + ((i * 47) % 84), `<path d="M0 0L30 -5A32 14 0 1 1 24 -9z" fill="#4B8F74" ${garis}/>` + (i % 3 ? "" : g(-6, -8, ulang(5, (k) => `<ellipse cx="0" cy="-8" rx="6" ry="9" fill="${C.permen}" stroke="${C.tinta}" stroke-width="2.5" transform="rotate(${k * 72})"/>`) + oval(0, 0, 5, 5, C.kunyit)))));

  // Trek balapan.
  const j = halus(trek);
  isi += `<path d="${j}" fill="none" stroke="${C.tinta}" stroke-width="86"/><path d="${j}" fill="none" stroke="${C.susu}" stroke-width="76"/><path d="${j}" fill="none" stroke="${C.tomat}" stroke-width="76" stroke-dasharray="32 32"/><path d="${j}" fill="none" stroke="#5E7079" stroke-width="58"/><path d="${j}" fill="none" stroke="${C.krem}" stroke-width="5" stroke-dasharray="26 22"/>`;
  const start = trek[0]!;
  isi += ulang(4, (y) => ulang(4, (x) => `<rect x="${start[0] - 16 + x * 9}" y="${start[1] - 29 + y * 14.5}" width="9" height="14.5" fill="${(x + y) % 2 ? C.tinta : C.susu}"/>`));

  const benda: [number, string][] = [];
  const di = (x: number, y: number, b: string) => benda.push([y, g(x, y, b)]);
  // Kart di trek: semua lawan balapan, dan beberapa teman.
  const lawan = ["oyen", "bebi", "joni", "tapi", "cici", "uhu"] as const;
  const kart = (w: string, atas: string) => oval(0, 6, 58, 16, "#1d3b2c", false).replace("/>", ' opacity=".3"/>') + atas + bentuk("M-52 0V-24Q-50 -34 -34 -34H34Q52 -32 54 -18V0z", w) + oval(-32, 0, 15, 15, "#33414A") + oval(32, 0, 15, 15, "#33414A") + oval(-32, 0, 6, 6, C.kunyit) + oval(32, 0, 6, 6, C.kunyit) + oval(46, -20, 5, 6, C.kunyit);
  lawan.forEach((n, i) => { const p = trek[(i * 5 + 3) % trek.length]!; di(p[0], p[1] + 14, `<g transform="scale(1.1)">${kart(W[i]!, `<g transform="translate(0 -14)">${taruh(0, 0, gambarLawan(n, "senang"), 176, 0.46)}</g>`)}</g>`); });
  for (let i = 0; i < 4; i++) { const p = trek[(i * 8 + 7) % trek.length]!; di(p[0], p[1] + 14, `<g transform="scale(1.1)">${kart(W[i + 6]!, `<g transform="translate(0 6) scale(.72)">${orang(r, 1)}</g>`)}</g>`); }
  // Penduduk pulau.
  for (const [x, y, n, m, k, z] of [[1500, 1470, "katak", "senang", 222, 0.86], [2380, 960, "kudanil", "senang", 240, 0.9], [1400, 1080, "kura", "senang", 226, 1], [560, 960, "gajah", "bangun", 244, 0.9]] as const) benda.push([y, taruh(x, y, hewanUtuh(HEWAN[n], m), k, z)]);
  // Goa kristal dan tebing.
  di(800, 1340, bentuk("M-150 0Q-160 -120 -60 -150Q0 -186 70 -146Q160 -116 150 0z", "#6E6796") + bentuk("M-70 0Q-70 -90 0 -96Q70 -90 70 0z", "#2B2545") + ulang(7, (i) => g(-120 + i * 40, i % 2 ? -8 : 0, bentuk("M-12 0L-8 -46L2 -62L12 -40L10 0z", ["#7FE3E0", "#C9A7E8", "#F7A6B8"][i % 3]!), (i - 3) * 7)));
  di(700, 700, bentuk("M-190 0L-150 -120L-60 -100L-20 -190L60 -150L110 -80L180 0z", "#A98356") + bentuk("M-20 -190L60 -150L20 -120L-40 -130z", C.susu) + lin("M-120 -70l30 30M-20 -110l20 50M80 -90l20 40", 5, "#7A5B36"));
  // Kampung, menara, dan dermaga.
  for (const [x, y, w] of [[2010, 1210, C.tomat], [2130, 1180, C.kunyit], [2250, 1220, "#35607A"], [2060, 1330, C.mint], [2200, 1340, C.permen], [2330, 1310, "#8C6BA8"]] as const) di(x, y, kotak(-44, -56, 88, 56, 4, C.krem) + bentuk("M-60 -50L0 -104L60 -50z", w) + kotak(-12, -34, 24, 34, 3, "#8A5A33") + kotak(-36, -42, 16, 18, 2, "#7CC4E0") + kotak(20, -42, 16, 18, 2, "#7CC4E0"));
  di(2720, 900, bentuk("M-34 0L-22 -190H22L34 0z", C.susu) + ulang(3, (i) => bentuk(`M${-32 + i * 3.5} ${-26 - i * 58}H${32 - i * 3.5}L${30 - i * 3.5} ${-54 - i * 58}H${-30 + i * 3.5}z`, C.tomat)) + kotak(-30, -226, 60, 40, 5, "#FFE3A1") + bentuk("M-38 -226L0 -266L38 -226z", C.tomat));
  di(1500, 262, kotak(-120, -8, 240, 24, 4, "#A9713F") + ulang(6, (i) => lin(`M${-100 + i * 40} 14V46`, 9)) + ulang(2, (i) => lin(`M${-112 + i * 224} -8V-52`, 9)));
  di(2250, 850, ulang(9, (i) => g(-160 + (i % 5) * 80, -60 + Math.floor(i / 5) * 90, oval(0, -16, 24, 22, "#8DBB5A") + ulang(6, (k) => oval(-14 + (k % 3) * 14, -24 + Math.floor(k / 3) * 14, 2, 2, C.susu, false)))));
  // Pohon, semak, bunga, dan orang yang piknik di tempat kosong.
  /** Tempat nama daerah. Pohon dan orang tidak ditaruh di sekitarnya. */
  const label: [number, number, string][] = [[1300, 470, "Hutan Rindang"], [980, 830, "Tebing Loncat"], [1660, 850, "Padang Kelapa"], [2170, 690, "Kebun Klepon"], [1060, 1130, "Goa Kristal"], [2130, 1090, "Kampung Pantai"], [1500, 1560, "Rawa Teratai"]];
  let n = 0;
  for (let i = 0; i < 5200 && n < 260; i++) {
    const [x, y] = [antara(r, 250, 2750), antara(r, 270, 1700)];
    if (!dalam(perbesar(0.93), x, y) || jauhTrek(x, y) < 74 || label.some(([a, b]) => Math.abs(a - x) < 230 && y > b - 60 && y < b + 150) || benda.some(([b, q]) => { const m = /translate\((-?[\d.]+) /.exec(q)!; return Math.abs(b - y) < 74 && Math.abs(Number(m[1]) - x) < 74; })) continue;
    n++;
    const k = r();
    di(x, y, k < 0.42 ? pohonKelapa(r, antara(r, 0.85, 1.15)) : k < 0.62 ? semak(ambil(r, ["#5FA98A", "#4B8F74", "#6FBE9B"]), antara(r, 0.7, 1.1)) : k < 0.76 ? `<g transform="scale(.8)">${orang(r)}</g>` : k < 0.9 ? ulang(4, (q) => g(-30 + q * 20, (q % 2) * 10, lin("M0 0V-16", 4, "#3C7657") + ulang(5, (z) => `<ellipse cx="0" cy="-25" rx="5" ry="7" fill="${W[(n + q) % 6]}" stroke="${C.tinta}" stroke-width="2" transform="rotate(${z * 72} 0 -18)"/>`) + oval(0, -18, 4, 4, C.kunyit, false))) : `<g transform="scale(.85)">${ambil(r, [MAINAN[34]!, MAINAN[27]!, MAINAN[36]!])(ambil(r, W), ambil(r, W), ambil(r, W), r)}</g>`);
  }
  isi += benda.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
  for (const [x, y, nama] of label) isi += teks(x, y, nama, 54, C.susu, C.tinta);

  // Laut penuh teman: paus, penyu, pari, ubur-ubur, ikan, dan kapal.
  isi += taruh(330, 230, paus(), 120, 0.86) + taruh(2620, 1830, paus(), 120, 0.86, true) + taruh(2700, 220, pari(), 65, 1.25, false, -14) + taruh(270, 1650, pari(), 65, 1.2, true, 12);
  for (const [x, y, z, b] of [[760, 150, 1, false], [2300, 130, 0.9, true], [130, 620, 0.9, false], [2880, 1250, 0.9, true], [700, 1850, 1, false], [2260, 1700, 0.9, true]] as const) isi += taruh(x, y, penyu(), 60, z, b, b ? 8 : -8);
  for (let i = 0; i < 190; i++) { const [x, y] = [antara(r, 60, 2940), antara(r, 60, 1940)]; if (!dalam(perbesar(1.07), x, y)) isi += i % 5 === 0 ? taruh(x, y, uburUbur(ambil(r, W), i % 2 === 0), 40, 0.85) : taruh(x, y, ikan(ambil(r, W), ambil(r, W)), 20, antara(r, 0.8, 1.2), r() < 0.5); }
  for (const [x, y, w] of [[1120, 150, C.tomat], [1960, 150, "#35607A"], [150, 1240, C.kunyit], [2870, 700, C.mint]] as const) isi += g(x, y, bentuk("M-90 0H90L62 46H-58z", "#8A5A33") + lin("M0 0V-116", 9) + bentuk("M6 -112Q74 -70 70 -14H6z", w) + bentuk("M-6 -96Q-58 -60 -58 -14H-6z", C.susu) + g(34, -50, bintang(5, 15, 7, C.susu)) + `<g transform="translate(-34 4) scale(.5)">${orang(r, 2)}</g>`);
  // Pulau-pulau kecil, terumbu, dan peti harta di sekelilingnya.
  for (const [x, y, k] of [[180, 470, 0], [2850, 460, 1], [2800, 1560, 2], [430, 1800, 3], [1010, 1890, 0], [2060, 1900, 1]] as const) isi += g(x, y, oval(0, 0, 104, 40, "#86D3CF", false) + oval(0, -4, 78, 27, "#F3D9A4") + g(-26, -6, pohonKelapa(r, 0.8)) + (k === 0 ? g(28, 0, kotak(-26, -28, 52, 28, 5, "#8A5A33") + bentuk("M-28 -28Q0 -56 28 -28z", "#A9713F") + kotak(-6, -34, 12, 14, 3, C.kunyit)) : k === 1 ? g(30, 2, `<g transform="scale(.55)">${orang(r, 1)}</g>`) : k === 2 ? g(30, 2, MAINAN[29]!(C.permen, C.tomat, C.mint, r), 0, 0.6) : g(30, 0, semak("#5FA98A", 0.6))));
  isi += ulang(34, (i) => { const a = (i / 34) * 6.283; const [x, y] = [1500 + Math.cos(a) * 1385, 960 + Math.sin(a) * 905]; return x < 70 || x > 2930 || y < 80 || y > 1920 ? "" : g(x, y, lin("M0 0V-34M0 -14L-16 -34M0 -18L15 -38", 11) + lin("M0 0V-34M0 -14L-16 -34M0 -18L15 -38", 5, [C.permen, "#F08A3C", "#C9A7E8"][i % 3]) + g(24, 2, bintang(5, 13, 6, W[i % 4]!)));  });
  isi += g(560, 1560, MAINAN[13]!(C.tomat, C.kunyit, C.mint, r), 0, 1.7) + awan(1.6).replace(/^/, `<g transform="translate(620 330)">`) + "</g>" + g(2430, 330, awan(1.4)) + g(1750, 300, awan(1.1, C.susu, 0.92));
  // Judul di gulungan kertas, dan penunjuk arah.
  isi += g(1500, 1860, bentuk("M-560 -66L-660 -40L-630 10L-660 60L-540 50z", "#D9B97E") + bentuk("M560 -66L660 -40L630 10L660 60L540 50z", "#D9B97E") + bentuk("M-570 -82Q0 -118 570 -82V58Q0 22 -570 58z", C.krem) + teks(0, 26, "Pulau Tempurung", 118, C.tomat, C.susu));
  isi += g(2650, 1500, oval(0, 0, 128, 128, C.krem) + `<circle r="104" fill="none" stroke="#B98A5A" stroke-width="5" stroke-dasharray="5 15"/>` + g(0, 0, bintang(4, 100, 25, "#7CC4E0"), 45, 0.72) + bintang(4, 100, 25, C.tomat) + oval(0, 0, 15, 15, C.kunyit) + teks(0, -108, "U", 48, C.tinta, C.krem) + teks(0, 142, "S", 48, C.tinta, C.krem) + teks(124, 16, "T", 48, C.tinta, C.krem) + teks(-124, 16, "B", 48, C.tinta, C.krem));
  // Bingkai peta.
  return isi + `<rect x="14" y="14" width="2972" height="1972" fill="none" stroke="${C.tinta}" stroke-width="28"/><rect x="20" y="20" width="2960" height="1960" fill="none" stroke="${C.kunyit}" stroke-width="14"/><rect x="42" y="42" width="2916" height="1916" fill="none" stroke="${C.krem}" stroke-width="8" stroke-dasharray="60 60"/>`;
}
