import { HEWAN, hewanUtuh } from "../../client/art/hewan";
import { bentuk, C, garis, kotak, lin, oval } from "../../client/art/svg";
import { gambarLawan, mukaLawan } from "../../client/games/kata/seni/lawan";
import { acak, ambil, antara, balon, bintang, g, lampion, MAINAN, orang, samar, taruh, teks, ulang, W } from "./alat";

/** Jajanan. Titik nolnya di tengah alas. */
const JAJAN: Record<string, (r: () => number) => string> = {
  "Sate": () => ulang(5, (i) => g(-40 + i * 20, 0, lin("M0 0V-62", 4, "#C98A4B") + ulang(4, (k) => oval(0, -24 - k * 11, 8, 6, "#8A4B2A")))),
  "Jagung Bakar": () => ulang(4, (i) => g(-36 + i * 24, 0, lin("M0 0V-20", 6, "#C98A4B") + oval(0, -40, 10, 24, C.kunyit) + ulang(6, (k) => oval(-4 + (k % 2) * 8, -56 + Math.floor(k / 2) * 14, 2.6, 2.6, "#8A5512", false)))),
  "Es Campur": () => ulang(3, (i) => g(-42 + i * 42, 0, bentuk("M-18 -34H18L12 0H-12z", "#CDEBF2") + oval(0, -38, 18, 13, C.susu) + oval(-6, -44, 6, 6, [C.tomat, C.mint, C.permen][i]!) + oval(7, -42, 5, 5, C.kunyit) + lin("M8 -40L20 -66", 4, C.tomat))),
  "Martabak": () => ulang(3, (i) => g(-38 + i * 38, 0, bentuk("M-18 0L-18 -14L0 -26L18 -14V0z", "#E0A14A") + lin("M-14 -8H14", 4, "#8A4B2A"))) + g(0, -28, oval(0, 0, 34, 11, "#E0A14A") + ulang(7, (i) => oval(-22 + i * 7.5, -2 + (i % 2) * 4, 2.4, 2.4, "#5B3820", false))),
  "Permen Kapas": () => ulang(3, (i) => g(-40 + i * 40, 0, lin("M0 0V-30", 6, C.susu) + `<path d="M-20 -40q-12 -22 8 -26q4 -20 22 -12q22 0 14 20q6 20 -14 20q-18 10 -30 -2z" fill="${[C.permen, "#7CC4E0", "#C9A7E8"][i]}" ${garis}/>`)),
  "Bakso": () => ulang(2, (i) => g(-28 + i * 56, 0, bentuk("M-26 -26H26Q22 0 0 0T-26 -26z", C.susu) + lin("M-20 -14H20", 4, C.tomat) + oval(-10, -30, 9, 9, "#B98A6A") + oval(9, -31, 9, 9, "#B98A6A") + oval(0, -36, 8, 8, "#A97A5A") + `<path d="M-8 -52q6 -8 0 -16M8 -52q6 -8 0 -16" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>`)),
  "Cilok": () => ulang(4, (i) => g(-36 + i * 24, 0, lin("M0 0V-58", 4, "#C98A4B") + ulang(3, (k) => oval(0, -26 - k * 14, 9, 8, "#EAD9B8")) + `<path d="M-6 -60Q0 -50 6 -60" stroke="${C.tomat}" stroke-width="5" fill="none"/>`)),
  "Tahu Gejrot": (r) => ulang(9, (i) => kotak(-44 + (i % 5) * 18, -16 - Math.floor(i / 5) * 15, 16, 15, 3, "#E0B060")) + ulang(5, (i) => oval(-30 + i * 14, -38 - r() * 6, 3, 3, C.tomat, false)),
};
const LEBAR = 330;
function warung(nama: string, w: string, r: () => number, penjual: string): string {
  const n = 7;
  const l = LEBAR / n;
  return kotak(-LEBAR / 2 + 12, -250, 14, 250, 3, "#8A5A33") + kotak(LEBAR / 2 - 26, -250, 14, 250, 3, "#8A5A33") + `<rect x="${-LEBAR / 2 + 26}" y="-236" width="${LEBAR - 52}" height="140" fill="#5B3820"/><ellipse cx="0" cy="-190" rx="110" ry="60" fill="#FFE3A1" opacity=".5"/>` + ulang(3, (i) => g(-90 + i * 90, -206, oval(0, 0, 11, 14, "#FFF3C4"))) + g(0, -64, penjual) +
    kotak(-LEBAR / 2, -104, LEBAR, 104, 8, w) + ulang(5, (i) => g(-LEBAR / 2 + 40 + i * 62, -46, bintang(5, 20, 9, C.krem))) + kotak(-LEBAR / 2 - 10, -122, LEBAR + 20, 26, 6, "#C98A4B") + g(-86, -122, JAJAN[nama]!(r)) + g(74, -122, JAJAN[nama]!(r)) +
    ulang(n, (i) => bentuk(`M${-LEBAR / 2 - 12 + i * (l + 3.4)} -250L${-LEBAR / 2 + 20 + i * (l - 5.7)} -330H${-LEBAR / 2 + 20 + (i + 1) * (l - 5.7)}L${-LEBAR / 2 - 12 + (i + 1) * (l + 3.4)} -250q${-(l + 3.4) / 2} 34 ${-(l + 3.4)} 0z`, i % 2 ? C.susu : w)) + kotak(-118, -390, 236, 62, 12, C.krem) + teks(0, -344, nama, nama.length > 10 ? 36 : 44, C.tomat);
}
/** Pasar Malam Sepermainan: lampion, jajanan, dan wahana. */
export function pasarMalam(): string {
  const r = acak(31337);
  let isi = `<defs><linearGradient id="ls" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#152342"/><stop offset=".55" stop-color="#33426E"/><stop offset="1" stop-color="#8A5A7E"/></linearGradient><radialGradient id="cp"><stop offset="0" stop-color="#FFE3A1" stop-opacity=".75"/><stop offset="1" stop-color="#FFE3A1" stop-opacity="0"/></radialGradient></defs><rect width="3000" height="2000" fill="url(#ls)"/>`;
  isi += ulang(330, (i) => { const [x, y] = [(i * 373) % 3000, (i * 151) % 900]; return i % 6 ? `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}" fill="#FFF4DC" opacity="${0.5 + (i % 5) * 0.1}"/>` : g(x, y, bintang(4, 13, 4, "#FFF4DC", false)); });
  isi += oval(520, 260, 128, 128, "#FFE9B0") + samar(oval(480, 230, 24, 24, "#E9C97E", false) + oval(560, 300, 34, 34, "#E9C97E", false) + oval(550, 200, 14, 14, "#E9C97E", false), 0.7);
  // Awan bertumpuk dengan garis lengkung.
  for (const [x, y, s] of [[180, 470, 1.6], [980, 180, 1.3], [1620, 120, 1.1], [2750, 640, 1.7], [820, 640, 1.2]] as const) isi += g(x, y, `<path d="M-160 40q-40 -50 26 -62q12 -58 82 -40q48 -46 96 6q66 -14 60 40q50 24 6 56z" fill="#4A5688" stroke="#28365E" stroke-width="6"/><path d="M-120 24q20 -34 54 -14M-30 10q22 -44 66 -16M50 24q24 -30 54 -6" fill="none" stroke="#6E7AAE" stroke-width="8" stroke-linecap="round"/>`, 0, s);
  // Kembang api.
  for (const [x, y, k, w] of [[1240, 330, 150, C.tomat], [880, 420, 96, C.mint], [1500, 520, 110, C.kunyit], [2660, 260, 150, C.permen], [2870, 480, 84, "#7CC4E0"], [230, 720, 90, C.kunyit]] as const) isi += g(x, y, ulang(18, (i) => { const a = (i / 18) * 6.283; const p = (f: number) => `${(Math.cos(a) * k * f).toFixed(0)} ${(Math.sin(a) * k * f).toFixed(0)}`; return lin(`M${p(0.25)}L${p(0.78)}`, 8, i % 2 ? w : "#FFF3C4") + `<circle cx="${p(1).split(" ")[0]}" cy="${p(1).split(" ")[1]}" r="8" fill="${i % 2 ? "#FFF3C4" : w}"/>`; }) + bintang(8, k * 0.2, k * 0.08, "#FFF9E0", false));
  // Perbukitan dan kota.
  isi += bentuk("M-10 1010Q300 800 640 940T1300 900T2000 960T2600 880T3010 980V1300H-10z", "#3C3F6B") + ulang(44, (i) => { const [x, t] = [i * 70 - 10, 70 + ((i * 53) % 130)]; return kotak(x, 1090 - t, 60, t + 60, 3, ["#28365E", "#313F6B", "#223054"][i % 3]!) + ulang(6, (k) => `<rect x="${x + 11 + (k % 2) * 24}" y="${1104 - t + Math.floor(k / 2) * 30}" width="14" height="18" rx="2" fill="${(i * 3 + k) % 4 ? "#FFD58A" : "#182344"}"/>`); });

  // Bianglala.
  const [bx, by, br] = [2130, 640, 500];
  isi += lin(`M${bx} ${by}L${bx - 250} 1290M${bx} ${by}L${bx + 250} 1290M${bx - 150} 1030H${bx + 150}`, 40) + lin(`M${bx} ${by}L${bx - 250} 1290M${bx} ${by}L${bx + 250} 1290M${bx - 150} 1030H${bx + 150}`, 28, "#D9485F");
  for (const [k, t, w] of [[1, 24, C.kunyit], [0.86, 14, C.susu], [0.42, 14, C.kunyit]] as const) isi += `<circle cx="${bx}" cy="${by}" r="${br * k}" fill="none" stroke="${C.tinta}" stroke-width="${t + 10}"/><circle cx="${bx}" cy="${by}" r="${br * k}" fill="none" stroke="${w}" stroke-width="${t}"/>`;
  isi += ulang(16, (i) => { const a = (i / 16) * 6.283; return lin(`M${bx} ${by}L${(bx + Math.cos(a) * br).toFixed(0)} ${(by + Math.sin(a) * br).toFixed(0)}`, 14) + lin(`M${bx} ${by}L${(bx + Math.cos(a) * br).toFixed(0)} ${(by + Math.sin(a) * br).toFixed(0)}`, 6, i % 2 ? C.susu : C.permen); }) + ulang(64, (i) => { const a = (i / 64) * 6.283; return oval(bx + Math.cos(a) * br * 0.93, by + Math.sin(a) * br * 0.93, 10, 10, ["#FFF3C4", C.kunyit, C.permen, C.mint][i % 4]!); });
  isi += oval(bx, by, 96, 96, C.tomat) + g(bx, by, bintang(5, 72, 32, C.kunyit));
  const muka = ["oyen", "bebi", "cici", "joni", "tapi", "uhu"] as const;
  isi += ulang(16, (i) => { const a = (i / 16) * 6.283 + 0.196; const [x, y] = [bx + Math.cos(a) * br, by + Math.sin(a) * br]; const w = W[(i * 5) % 9]!; const m = i % 3 === 0 ? mukaLawan(muka[(i / 3) % 6 | 0]!, "senang") : null; return g(x, y, lin("M0 0V30", 8) + bentuk("M-66 34Q0 -10 66 34z", w) + `<rect x="-52" y="34" width="104" height="56" fill="#2B3F6B"/>` + (m ? taruh(0, 92, m, m.h, 84 / m.w) : `<g transform="translate(-22 126) scale(.62)">${orang(r, 1)}</g><g transform="translate(24 126) scale(.62)">${orang(r, 2)}</g>`) + bentuk("M-62 84H62L50 140Q0 154 -50 140z", w) + lin("M-60 34V88M60 34V88", 8) + g(0, 114, bintang(5, 17, 8, C.susu))); });

  // Komidi putar dengan hewan-hewan mesin.
  const kx = 700;
  isi += bentuk(`M${kx - 470} 860Q${kx} 560 ${kx + 470} 860z`, C.tomat) + ulang(6, (i) => bentuk(`M${kx} 640L${kx - 470 + i * 157} 860H${kx - 392 + i * 157}z`, i % 2 ? C.kunyit : C.susu)) + bentuk(`M${kx - 490} 850H${kx + 490}V900` + ulang(14, () => "q-35 44 -70 0") + "z", C.kunyit) + ulang(15, (i) => oval(kx - 462 + i * 66, 874, 11, 11, i % 2 ? "#FFF3C4" : C.tomat)) + lin(`M${kx} 640V570`, 10) + bentuk(`M${kx} 572L${kx + 74} 598L${kx} 624z`, C.mint) + `<rect x="${kx - 440}" y="920" width="880" height="340" fill="#4B3560"/>` + samar(ulang(40, (i) => g(kx - 420 + ((i * 97) % 840), 940 + ((i * 61) % 300), bintang(4, 14, 5, "#FFE3A1", false))), 0.6) + kotak(kx - 90, 900, 180, 370, 10, C.permen) + ulang(4, (i) => oval(kx, 950 + i * 82, 34, 28, i % 2 ? "#CDEBF2" : C.kunyit));
  for (const [i, n, k] of [[0, "katak", 222], [1, "kudanil", 240], [2, "kura", 226], [3, "gajah", 244]] as const) { const x = kx - 360 + i * 240; isi += lin(`M${x} 890V1290`, 16) + lin(`M${x} 890V1290`, 7, C.kunyit) + taruh(x, 1220 + (i % 2) * 36, hewanUtuh(HEWAN[n], "senang"), k, 0.82); }
  isi += bentuk(`M${kx - 500} 1270H${kx + 500}L${kx + 540} 1350H${kx - 540}z`, C.mint) + ulang(13, (i) => oval(kx - 456 + i * 76, 1310, 13, 13, W[i % 6]!));
  // Perosotan spiral di kanan.
  isi += bentuk("M2760 1290L2790 760H2900L2930 1290z", C.kunyit) + ulang(4, (i) => bentuk(`M${2720 - i * 2} ${900 + i * 100}Q2845 ${960 + i * 100} ${2970 + i * 2} ${880 + i * 100}L${2974 + i * 2} ${918 + i * 100}Q2845 ${1004 + i * 100} ${2714 - i * 2} ${940 + i * 100}z`, [C.tomat, "#7CC4E0"][i % 2]!)) + bentuk("M2766 764L2845 640L2924 764z", C.tomat) + kotak(2806, 780, 78, 74, 8, "#5B3820") + `<g transform="translate(2845 868) scale(.6)">${orang(r, 1)}</g>` + lin("M2845 640V590", 7) + bentuk("M2845 590L2900 610L2845 630z", C.mint);

  // Jalan berbatu yang memantulkan cahaya.
  isi += `<rect y="1270" width="3000" height="730" fill="#5A4A6E"/>`;
  for (let y = 0; y < 13; y++) { const t = 34 + y * 5; const y0 = 1276 + y * 34 + y * y * 2.1; for (let x = -1; x < 34; x++) { const l = 84 + y * 7; const x0 = 1500 + (x - 17) * l + (y % 2 ? l / 2 : 0); if (x0 > -l && x0 < 3000) isi += `<rect x="${x0.toFixed(0)}" y="${y0.toFixed(0)}" width="${l - 7}" height="${t}" rx="14" fill="${["#75638C", "#6A587F", "#816E97", "#8B7490"][(x * 7 + y * 3 + 40) % 4]}" stroke="#47395A" stroke-width="4"/>`; } }
  const depan: [number, string][] = [];
  const nama = Object.keys(JAJAN);
  // Dua baris warung.
  nama.forEach((n, i) => { const atas = i < 4; const x = atas ? [1330, 1690, 2060, 2470][i]! : [220, 780, 1960, 2600][i - 4]!; const y = atas ? 1480 : 1800; const s = atas ? 0.94 : 1.16; const m = muka[i % 6]!; const p = i % 2 ? `<g transform="translate(0 0) scale(1.05)">${orang(r, 3)}</g>` : taruh(0, 24, gambarLawan(m, "senang"), 226, 0.8); depan.push([y - 60, `<ellipse cx="${x}" cy="${y - 100}" rx="380" ry="300" fill="url(#cp)"/>`], [y, `<ellipse cx="${x}" cy="${y}" rx="${190 * s}" ry="20" fill="#2B2140" opacity=".5"/>` + g(x, y, warung(n, [C.tomat, "#35607A", "#3E7F74", "#8C6BA8", "#D9607F", "#C98A1E"][i % 6]!, r, p), 0, s)]); });
  // Lempar gelang, balon, dan mainan hadiah.
  depan.push([1700, g(1370, 1740, kotak(-190, -90, 380, 90, 8, "#8A5A33") + ulang(9, (i) => g(-160 + i * 40, -90, MAINAN[[21, 0, 25, 1, 11, 2, 27, 3, 20][i]!]!(ambil(r, W), ambil(r, W), ambil(r, W), r), 0, 0.72)) + ulang(5, (i) => g(-150 + i * 75, -40, bintang(5, 24, 11, W[i]!))))]);
  depan.push([1880, g(1180, 1900, ulang(11, (i) => g((i - 5) * 5, -130, balon(W[i]!, 150 + ((i * 53) % 130), 1.05), (i - 5) * 9)) + orang(r, 2), 0, 1.15)]);
  // Pengunjung.
  for (let b = 0; b < 5; b++) { const y0 = [1400, 1560, 1690, 1860, 1975][b]!; const s = 0.86 + b * 0.11; for (let x = 20 + b * 30; x < 2990; x += antara(r, 128, 200) * s) { const y = y0 + antara(r, -20, 20); if (depan.some(([q, t]) => { const m = /translate\((-?[\d.]+) /.exec(t); return m && Math.abs(q - y) < 110 && q >= y - 40 && Math.abs(Number(m[1]) - x) < 210; })) continue; const bawa = r(); depan.push([y, g(x, y, orang(r, undefined, r() < 0.22) + (bawa < 0.12 ? g(34, -70, balon(ambil(r, W), 90, 0.8)) : bawa < 0.26 ? g(32, -58, lin("M0 0V-28", 5, C.susu) + `<path d="M-16 -34q-10 -18 8 -22q6 -16 20 -6q16 4 8 20q0 14 -16 14z" fill="${ambil(r, [C.permen, "#7CC4E0", "#C9A7E8"])}" ${garis}/>`) : ""), 0, s)]); } }
  isi += depan.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
  // Untaian lampion di atas semuanya, dan gapura.
  const untai = (x0: number, y0: number, x1: number, y1: number, turun: number, n: number, s: number, k: number) => { const p = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + turun * 4 * t * (1 - t)]; isi += lin(`M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + turun * 2} ${x1} ${y1}`, 5) + ulang(n, (i) => { const [x, y] = p((i + 0.5) / n); return `<circle cx="${x.toFixed(0)}" cy="${(y + 44 * s).toFixed(0)}" r="${84 * s}" fill="url(#cp)"/>` + g(x, y + 46 * s, lampion([C.tomat, C.kunyit, C.permen, C.mint, "#F08A3C", "#7CC4E0"][(i + k) % 6]!, s)); }); };
  untai(0, 60, 1500, 20, 90, 14, 1, 0);
  untai(1500, 20, 3000, 70, 80, 13, 1, 2);
  isi += g(1500, 830, kotak(-300, -92, 600, 176, 40, C.tomat) + kotak(-274, -66, 548, 124, 26, C.krem) + teks(0, 8, "Pasar Malam", 88, C.tomat, C.susu) + teks(0, 46, "Sepermainan", 36, "#35607A") + ulang(17, (i) => oval(-272 + i * 34, -79, 7, 7, i % 2 ? "#FFF3C4" : C.kunyit) + oval(-272 + i * 34, 71, 7, 7, i % 2 ? C.kunyit : "#FFF3C4")) + lin("M-250 84V300M250 84V300", 26) + lin("M-250 84V300M250 84V300", 15, "#8A5A33"));
  return isi;
}
