import { HEWAN, hewanUtuh } from "../../client/art/hewan";
import * as P from "../../client/art/perabot";
import { gerobak, lebah } from "../../client/art/barang";
import { jendelaGuri, palkaLubang } from "../../client/art/palka";
import { bentuk, C, garis, kotak, lin, oval } from "../../client/art/svg";
import { gambarLawan } from "../../client/games/kata/seni/lawan";
import { makanan, minuman } from "../../client/kubah/seni/makanan";
import { cangkang } from "../../client/kubah/seni/ruangan";
import { buntal, MUSISI } from "../../client/kubah/seni/warga";
import { acak, ambil, antara, balon, bintang, g, lampion, MAINAN, orang, samar, taruh, teks, ulang, umbul, W } from "./alat";

const topiPesta = (w: string, s = 1) => g(0, 0, bentuk("M-30 0L0 -78L30 0Q0 12 -30 0z", w) + lin("M-18 -26L14 -34M-10 -48L8 -54", 6, C.krem) + oval(0, -80, 11, 11, C.kunyit), 0, s);
const kursiSelam = (x: number, y: number) => taruh(x, y, palkaLubang(), 100, 1.5) + taruh(x, y, { w: 80, h: 80, isi: jendelaGuri("hormat").isi }, 40, 3.3);
/** Pesta di Lobby: semua hewan mesin, lawan balapan, dan warga Kubah Laut. */
export function pestaLobby(): string {
  const r = acak(9001);
  let isi = `<rect width="3000" height="900" fill="${C.krem}"/>` + ulang(48, (i) => `<rect x="${i * 64 + 20}" width="26" height="800" fill="#FBE3B0"/>`) + samar(ulang(90, (i) => g((i * 331) % 3000, ((i * 173) % 720) + 20, bintang(5, 13, 6, W[i % 8]!, false), i * 23)), 0.4);
  isi += `<rect y="790" width="3000" height="110" fill="#E9B872" stroke="${C.tinta}" stroke-width="6"/>` + ulang(24, (i) => lin(`M${60 + i * 128} 806v78`, 5, "#C98A4B"));
  // Lantai dansa menyala, lalu karpet lobby di sekelilingnya.
  isi += `<rect y="896" width="3000" height="1104" fill="${C.karpet}"/>` + samar(ulang(260, (i) => g((i * 277) % 3000, 930 + ((i * 113) % 1050), i % 3 === 0 ? `<path d="M-15 11L0 -15L15 11z" fill="${W[i % 4]}"/>` : i % 3 === 1 ? lin("M-20 4q7 -14 14 0t14 0t14 0", 7, W[i % 4]) : `<circle r="11" fill="none" stroke="${W[i % 4]}" stroke-width="7"/>`, i * 31)), 0.34);
  const petak = (u: number, v: number): [number, number] => { const k = v / 8; const l = 1500 + 620 * k; return [1500 - l / 2 + (l * u) / 14, 1040 + 830 * k ** 1.12]; };
  const titik = (u: number, v: number) => petak(u, v).map((x) => x.toFixed(0)).join(" ");
  for (let v = 0; v < 8; v++) for (let u = 0; u < 14; u++) { const w = W[(u * 5 + v * 3) % 9]!; isi += `<path d="M${titik(u, v)}L${titik(u + 1, v)}L${titik(u + 1, v + 1)}L${titik(u, v + 1)}z" fill="${w}" stroke="${C.tinta}" stroke-width="5"/>`; const [x, y] = petak(u + 0.5, v + 0.5); isi += samar(`<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${34 + v * 2}" ry="${20 + v * 2}" fill="#FFFDF6"/>`, (u + v) % 3 ? 0.16 : 0.5); }

  // Dinding: jendela malam berkembang api, foto-foto, dan pintu Kubah Laut yang terbuka.
  for (const [x, i] of [[330, 0], [2230, 1]] as const) isi += g(x, 420, kotak(-190, -230, 380, 400, 16, C.susu) + `<rect x="-166" y="-206" width="332" height="352" fill="#1B2C4A"/>` + ulang(26, (k) => `<circle cx="${-150 + ((k * 67) % 300)}" cy="${-190 + ((k * 41) % 230)}" r="${2 + (k % 3)}" fill="#FFF4DC"/>`) + ulang(3, (k) => g(-90 + k * 92, -110 + ((k + i) % 2) * 60, ulang(14, (q) => lin(`M${(Math.cos(q * 0.4488) * 14).toFixed(1)} ${(Math.sin(q * 0.4488) * 14).toFixed(1)}L${(Math.cos(q * 0.4488) * 46).toFixed(1)} ${(Math.sin(q * 0.4488) * 46).toFixed(1)}`, 5, W[(k + i * 3) % 6])))) + ulang(5, (k) => kotak(-166 + k * 67, 60 - ((k * 29) % 60), 64, 90 + ((k * 29) % 60), 2, ["#20364E", "#28465F"][k % 2]!)) + lin("M0 -206V146M-166 -30H166", 16) + lin("M0 -206V146M-166 -30H166", 8, C.susu) + kotak(-206, 158, 412, 30, 8, C.susu));
  isi += kursiSelam(2760, 520);
  isi += ulang(9, (i) => g(690 + (i % 5) * 126, 260 + Math.floor(i / 5) * 210, lin("M0 -30L-34 0M0 -30L34 0", 4) + kotak(-54, 0, 108, 128, 8, W[i]!) + `<rect x="-42" y="12" width="84" height="92" fill="#F2E6C9"/><svg x="-42" y="12" width="84" height="92" viewBox="0 0 84 92"><g transform="translate(42 116) scale(.72)">${orang(r, i % 6)}</g></svg>`, [-3, 2, -2, 3][i % 4]));
  // Papan ulang tahun lobby dan bola disko.
  isi += lin("M1320 0V80M1880 0V80", 9) + kotak(1240, 66, 720, 190, 36, C.tomat) + kotak(1264, 90, 672, 142, 24, C.krem) + teks(1600, 200, "Pesta di Lobby!", 104, C.tomat, C.susu) + ulang(20, (i) => oval(1268 + i * 35, 78, 6, 6, i % 2 ? "#FFF3C4" : C.kunyit) + oval(1268 + i * 35, 244, 6, 6, i % 2 ? C.kunyit : "#FFF3C4"));
  isi += umbul(0, 40, 620, 60, 90, 15, r, 1.3) + umbul(620, 60, 1240, 110, 80, 14, r, 1.3) + umbul(1960, 110, 2500, 50, 80, 13, r, 1.3) + umbul(2500, 50, 3000, 40, 80, 12, r, 1.3);
  isi += samar([-0.95, -0.55, -0.18, 0.2, 0.6, 1].map((a, i) => `<path d="M1600 520L${1600 + Math.sin(a) * 2100 - 130} ${520 + Math.cos(a) * 1500}L${1600 + Math.sin(a) * 2100 + 130} ${520 + Math.cos(a) * 1500}z" fill="${W[i]}"/>`).join(""), 0.16);
  isi += lin("M1600 256V400", 7) + `<circle cx="1600" cy="510" r="112" fill="#A9BCC4" ${garis}/>` + ulang(11, (y) => ulang(13, (x) => { const [a, b] = [(x - 6) / 6.6, (y - 5) / 5.6]; const l = Math.sqrt(Math.max(0, 1 - b * b)); return Math.abs(a) > 0.93 ? "" : `<rect x="${(1600 + a * l * 106 - 7).toFixed(1)}" y="${(510 + b * 106 - 7).toFixed(1)}" width="${(13 * l + 1).toFixed(1)}" height="14" rx="2" fill="${["#EAF4F4", "#CDEBF2", "#FFF3C4", "#F7C9D2", "#8FA8B2"][(x * 3 + y * 7) % 5]}"/>`; })) + `<circle cx="1600" cy="510" r="112" fill="none" stroke="${C.tinta}" stroke-width="8"/>` + ulang(5, (i) => g(1600 + Math.cos(i * 1.3) * 172, 510 + Math.sin(i * 1.3) * 140, bintang(4, 28, 7, "#FFF9E0", false)));

  const depan: [number, string][] = [];
  const di = (x: number, y: number, b: string, s = 1) => depan.push([y, g(x, y, b, 0, s)]);
  // Panggung musisi di kiri belakang: warga Kubah Laut.
  depan.push([1010, bentuk("M40 950H980L1040 1060H-20z", "#B85870") + bentuk("M-20 1060H1040V1130H-20z", "#8E2F4E") + ulang(12, (i) => oval(30 + i * 88, 1096, 16, 16, i % 2 ? "#FFF3C4" : C.kunyit)) + taruh(510, 990, cangkang(), cangkang().kaki, 1.3)]);
  MUSISI.forEach((m, i) => { const b = m.badan(i % 2 ? "merem" : "main"); depan.push([1012 + i, taruh(150 + i * 235, 1040, { ...b, isi: b.isi + `<g transform="translate(${m.tempel.x - m.pusat.x} ${m.tempel.y - m.pusat.y})">${m.gerak.isi}</g>` }, b.kaki, 1.3)]); });
  depan.push([1140, taruh(1010, 1150, buntal("saji"), buntal("saji").kaki, 1.15)]);
  // Hewan mesin di barisan belakang, semuanya memakai topi pesta.
  for (const [x, y, n, k, s, tx, ty] of [[1290, 1120, "katak", 222, 1.5, 0, -164], [1700, 1090, "kudanil", 240, 1.6, 0, -206], [2110, 1120, "kura", 226, 1.5, 0, -196], [2540, 1150, "gajah", 244, 1.55, 0, -206]] as const) depan.push([y, taruh(x, y, hewanUtuh(HEWAN[n], "senang"), k, s) + g(x + tx, y + ty * s, topiPesta(W[Math.floor(x) % 5]!), 0, 1)]);
  // Meja DJ burung hantu, kue, dan minuman.
  depan.push([1180, taruh(2860, 1080, gambarLawan("uhu", "senang"), 226, 1.2) + bentuk("M2660 1040H3010V1190H2690z", "#35607A") + kotak(2650, 1016, 370, 36, 8, "#8C6BA8") + [2750, 2930].map((x) => oval(x, 1010, 62, 18, "#33414A") + oval(x, 1010, 18, 6, C.tomat)).join("") + ulang(10, (i) => kotak(2706 + i * 29, 1150 - ((i * 37) % 60) - 10, 19, ((i * 37) % 60) + 18, 3, W[i]!))]);
  const lapisKue = (y: number, w: number, t: number, a: string, b: string) => bentuk(`M${-w} ${y}V${y - t}H${w}V${y}Q0 ${y + 24} ${-w} ${y}z`, a) + bentuk(`M${-w - 6} ${y - t}Q0 ${y - t - 26} ${w + 6} ${y - t}V${y - t + 20}` + ulang(Math.round(w / 14), () => `q-14 24 -28 0`) + "z", b);
  depan.push([1530, g(420, 1530, bentuk("M-300 0L-270 -130H270L300 0Q0 60 -300 0z", C.susu) + `<ellipse cx="0" cy="-130" rx="290" ry="44" fill="${C.permen}" ${garis}/>` + ulang(9, (i) => g(-240 + i * 60, -40, bintang(5, 18, 8, W[i]!))) + g(0, -128, lapisKue(0, 170, 96, "#C98A4B", C.krem) + lapisKue(-104, 122, 84, C.permen, C.susu) + lapisKue(-196, 76, 72, C.mint, C.krem) + ulang(9, (i) => oval(-144 + i * 36, -44, 9, 9, W[i]!)) + ulang(5, (i) => g(-52 + i * 26, -284, kotak(-6, -34, 12, 38, 3, W[i]!) + bentuk("M0 -62Q12 -46 0 -36Q-12 -46 0 -62z", C.kunyit)))) + taruh(-226, -122, makanan(0), 60, 1) + taruh(228, -122, makanan(4), 60, 1))]);
  depan.push([1500, g(2700, 1500, kotak(-260, -120, 520, 130, 10, "#A9713F") + kotak(-280, -148, 560, 36, 8, KAYU_MUDA) + ulang(6, (i) => taruh(-220 + i * 88, -146, i % 2 ? minuman(i % 5) : makanan((i * 3) % 12), i % 2 ? 84 : 66, 1.02)) + ulang(4, (i) => kotak(-236 + i * 122, -92, 104, 80, 6, W[i + 1]!) + g(-184 + i * 122, -52, bintang(5, 22, 10, C.susu))))]);
  // Lawan balapan di lantai dansa.
  for (const [x, y, n, s, m] of [[1160, 1500, "oyen", 1.05, "senang"], [1520, 1430, "bebi", 1.05, "senang"], [1860, 1480, "cici", 1.05, "senang"], [2200, 1560, "joni", 1.1, "senang"], [900, 1720, "tapi", 1.15, "senang"]] as const) depan.push([y, taruh(x, y, gambarLawan(n, m), 226, s) + g(x + (n === "oyen" ? 10 : 0), y - 196 * s, topiPesta(ambil(r, W), 0.72))]);
  // Kerumunan. Barisnya makin besar ke depan.
  for (let b = 0; b < 6; b++) { const y0 = [1290, 1400, 1580, 1690, 1830, 1970][b]!; const s = 0.92 + b * 0.09; for (let x = -10 + b * 40; x < 3030; x += antara(r, 150, 215) * s) { const y = y0 + antara(r, -26, 26); if (depan.some(([q, t]) => { const m = /translate\((-?[\d.]+) /.exec(t)!; return q > 1180 && Math.abs(q - y) < 80 && Math.abs(Number(m[1]) - x) < 120; }) || (b < 2 && (x < 740 || x > 2400))) continue; di(x, y, orang(r, r() < 0.75 ? 1 + Math.floor(r() * 3) : 5) + (r() < 0.32 ? g(0, -128, topiPesta(ambil(r, W), 0.55)) : ""), s); } }
  depan.push([1880, taruh(2830, 1900, gerobak(), 226, 1.25)], [1760, taruh(150, 1800, P.sofa(), 156, 1.3)]);
  for (let i = 0; i < 24; i++) di(antara(r, 30, 2970), antara(r, 1300, 1990), ambil(r, [MAINAN[36]!, MAINAN[18]!, MAINAN[36]!])(ambil(r, W), ambil(r, W), ambil(r, W), r), 0.7);
  isi += depan.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join("");
  // Balon, lampion, lebah, pita, dan konfeti di udara.
  isi += ulang(9, (i) => g(60 + (i % 3) * 52, 900, balon(W[i]!, 210 + (i * 47) % 160, 1.2), (i % 5) * 5 - 10)) + ulang(8, (i) => g(2050 + i * 60, 330 + (i % 2) * 66, lampion(W[(i * 2) % 8]!, 0.8)));
  isi += taruh(1130, 760, lebah("kerja"), 50, 1.5) + taruh(2420, 830, lebah("bangun"), 50, 1.5);
  isi += ulang(520, (i) => { const [x, y] = [(i * 389) % 3000, (i * 227) % 1960]; const w = W[(i * 7) % 11]!; return g(x, y, i % 4 === 0 ? `<path d="M-14 0q7 -12 14 0t14 0" fill="none" stroke="${w}" stroke-width="7" stroke-linecap="round"/>` : i % 4 === 1 ? `<circle r="7" fill="${w}"/>` : `<rect x="-8" y="-5" width="16" height="10" rx="2" fill="${w}"/>`, i * 37); });
  return isi;
}
const KAYU_MUDA = "#C98A4B";
