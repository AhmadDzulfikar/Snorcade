import { DUNIA, HIASAN, type JenisHiasan, OBJEK, PINTU } from "../../shared/world";
import { GEROBAK, gerobak, lebah } from "./barang";
import { HEWAN, hewanUtuh } from "./hewan";
import { jendelaGuri, palkaDaun, palkaLubang, palkaRoda, palkaTangga } from "./palka";
import * as P from "./perabot";
import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

/** Isi ruangan lobby: dinding, lantai, sudut tiap mesin, dan hiasannya. Semuanya memakai satuan dunia. */
export const WARNA_MESIN: Record<string, string> = { kata: C.mint, foto: C.permen, balap: "#F4A24C", puzzle: "#E3A5BD" };
const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";
const HANGAT = "#FFE3A1";

/** Latar dibuat lebih luas dari ruangannya, supaya layar dengan rasio lain tetap berdinding dan berlantai. */
export const LATAR = { x: -320, y: -280, w: DUNIA.w + 640, h: 1500 };
const benih = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const geser = (x: number, y: number, isi: string, putar = 0, skala = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;

/** Konfeti karpet. Tiap keping punya tempat, arah, dan ukuran sendiri, jadi tidak ada pola yang berulang. */
function karpet(): string {
  const a = benih(20261229);
  const W = [C.kunyit, C.mint, C.permen];
  const keping = [
    (f: string) => `<path d="M-15 11L0 -15L15 11z" fill="${f}"/>`,
    (f: string) => lin("M-20 4q7 -14 14 0t14 0t14 0", 6, f),
    (f: string) => `<circle r="7" fill="${f}"/>`,
    (f: string) => `<circle r="12" fill="none" stroke="${f}" stroke-width="6"/>`,
    (f: string) => lin("M-13 0H13", 7, f),
  ];
  const titik: [number, number][] = [];
  let isi = "";
  for (let coba = 0; coba < 2600 && titik.length < 330; coba++) {
    const x = LATAR.x + a() * LATAR.w;
    const y = DUNIA.dinding + 30 + a() * (LATAR.h + LATAR.y - DUNIA.dinding - 30);
    if (titik.some(([p, q]) => Math.hypot(p - x, q - y) < 74)) continue;
    titik.push([x, y]);
    isi += geser(x, y, keping[Math.floor(a() * keping.length)]!(W[Math.floor(a() * 3)]!), Math.floor(a() * 360), 0.75 + a() * 0.5);
  }
  return samar(isi, 0.105);
}

function dinding(): string {
  const kiri = LATAR.x;
  const kanan = LATAR.x + LATAR.w;
  const D = DUNIA.dinding;
  let isi = `<rect x="${kiri}" y="${LATAR.y}" width="${LATAR.w}" height="${D - LATAR.y}" fill="${C.krem}"/>`;
  for (let x = kiri; x < kanan; x += 64) isi += `<rect x="${x + 20}" y="${LATAR.y}" width="24" height="${D - LATAR.y - 40}" fill="#FBE9C4"/>`;
  isi += `<rect x="${kiri}" y="${D - 46}" width="${LATAR.w}" height="46" fill="#E9B872"/><path d="M${kiri} ${D - 46}H${kanan}M${kiri} ${D - 2}H${kanan}" ${garis}/>`;
  for (let x = kiri + 64; x < kanan; x += 128) isi += lin(`M${x} ${D - 40}v32`, 3, KAYU);
  // Untaian bendera kecil, hanya di tengah. Pinggir atas dinding sengaja kosong untuk tombol.
  const [x0, x1] = [776, 1256];
  const atas = 14;
  for (let k = 0; k < 2; k++) {
    const p = x0 + (k * (x1 - x0)) / 2;
    const l = (x1 - x0) / 2;
    isi += `<path d="M${p} ${atas}Q${p + l / 2} ${atas + 40} ${p + l} ${atas}" fill="none" ${garis}/>`;
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5; const y = atas + 80 * t * (1 - t); isi += geser(p + l * t, y, bentuk("M-14 0H14L0 27z", [C.tomat, C.mint, C.kunyit, C.permen][(i + k) % 4]!), (0.5 - t) * 18); }
  }
  return isi + oval(x0, atas, 5, 5, C.kunyit) + oval((x0 + x1) / 2, atas, 5, 5, C.kunyit) + oval(x1, atas, 5, 5, C.kunyit);
}

/** Daun teratai pipih di lantai, dengan sobekan dan tulang daun. */
const teratai = (x: number, y: number, rx: number, ry: number, arah: number, warna: string) => {
  const t = (d: number, r = 1) => `${(Math.cos((d * Math.PI) / 180) * rx * r).toFixed(1)} ${(Math.sin((d * Math.PI) / 180) * ry * r).toFixed(1)}`;
  return `<g transform="translate(${x} ${y})">${bentuk(`M0 0L${t(arah - 8)}A${rx} ${ry} 0 1 0 ${t(arah + 8)}z`, warna)}${samar([60, 110, 160, 210, 260, 310].map((d) => lin(`M${t(arah + d, 0.16)}L${t(arah + d, 0.8)}`, 4, "#235A49")).join(""), 0.55)}</g>`;
};
/** Lantai kotak-kotak garis finis, sedikit miring seperti dilihat dari depan. */
function kotakKotak(x: number, y: number, w: number, h: number): string {
  const [kol, bar] = [10, 4];
  const p = (u: number, v: number) => { const t = v / bar; const l = w * (0.88 + 0.12 * t); return `${(x - l / 2 + (l * u) / kol).toFixed(1)} ${(y - h / 2 + h * t ** 1.12).toFixed(1)}`; };
  let isi = "";
  for (let v = 0; v < bar; v++) for (let u = 0; u < kol; u++) isi += `<path d="M${p(u, v)}L${p(u + 1, v)}L${p(u + 1, v + 1)}L${p(u, v + 1)}z" fill="${(u + v) % 2 ? "#33505E" : "#E6DBC0"}"/>`;
  return isi + `<path d="M${p(0, 0)}L${p(kol, 0)}L${p(kol, bar)}L${p(0, bar)}z" fill="none" stroke="${C.tinta}" stroke-width="12" stroke-linejoin="round"/><path d="M${p(0, 0)}L${p(kol, 0)}L${p(kol, bar)}L${p(0, bar)}z" fill="none" stroke="${C.kunyit}" stroke-width="5" stroke-linejoin="round"/>`;
}
/** Karpet gajah: empat keping besar yang tersambung. Dilihat dari atas, lalu digepengkan. */
function empatKeping(): string {
  const S = 158;
  // Tonjolan di tengah sisi dari (0,0) ke (S,0), menghadap ke luar atau ke dalam.
  const t = (d: number) => `h${S * 0.36}c${-S * 0.1} ${-S * 0.3 * d} ${S * 0.38} ${-S * 0.3 * d} ${S * 0.28} 0h${S * 0.36}`;
  const u = (d: number) => `v${S * 0.36}c${S * 0.3 * d} ${-S * 0.1} ${S * 0.3 * d} ${S * 0.38} 0 ${S * 0.28}v${S * 0.36}`;
  const garisTepi = `fill="none" stroke="${C.tinta}" stroke-width="10" stroke-linejoin="round"`;
  const jahit = `fill="none" stroke="${C.susu}" stroke-width="5" stroke-dasharray="13 11" opacity=".75"`;
  const petak = [[-S, -S, "#8E4C68"], [0, -S, "#D99A2B"], [-S, 0, "#3E7F74"], [0, 0, "#A85E7E"]] as const;
  return petak.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${S + 0.5}" height="${S + 0.5}" fill="${w}"/>`).join("") +
    `<path d="M${-S} 0${t(1)}z" fill="#3E7F74"/><path d="M0 0${t(-1)}z" fill="#D99A2B"/><path d="M0 ${-S}${u(1)}z" fill="#8E4C68"/><path d="M0 0${u(-1)}z" fill="#A85E7E"/>` +
    `<path d="M${-S} 0${t(1)}${t(-1)}M0 ${-S}${u(1)}${u(-1)}" ${garisTepi}/><rect x="${-S}" y="${-S}" width="${2 * S}" height="${2 * S}" rx="16" ${garisTepi}/><rect x="${-S + 15}" y="${-S + 15}" width="${2 * S - 30}" height="${2 * S - 30}" rx="8" ${jahit}/>`;
}
const cari = (id: string) => OBJEK.find((o) => o.id === id)!;

/** Karpet tiap sudut, dan cahaya lampu yang jatuh ke lantai. */
function sudut(): string {
  const [k, n, b, s, m, p] = [cari("kata"), cari("foto"), cari("balap"), cari("sofa"), cari("minuman"), cari("puzzle")];
  const bintang = (x: number, y: number, r: number) => geser(x, y, `<path d="M0 -10L3 -3L10 -3L5 2L7 9L0 5L-7 9L-5 2L-10 -3L-3 -3z" fill="#E98BA0"/>`, 12, r);
  return teratai(k.x - 168, k.y + 62, 78, 30, 200, "#4B8F74") + teratai(k.x + 178, k.y + 50, 70, 27, -40, "#4B8F74") + teratai(k.x, k.y + 34, 196, 74, 62, "#3C7F67") +
    geser(k.x + 196, k.y + 44, [0, 60, 120, 180, 240, 300].map((d) => `<ellipse cx="0" cy="-9" rx="6" ry="10" transform="rotate(${d})" fill="${C.permen}" ${garis.replace('"4"', '"3"')}/>`).join("") + oval(0, 0, 6, 6, C.kunyit), 0, 0.9) +
    oval(n.x, n.y + 36, 206, 78, "#8E2F4E") + `<ellipse cx="${n.x}" cy="${n.y + 36}" rx="186" ry="66" fill="none" stroke="#C2476B" stroke-width="7"/>` + [[-150, 26, 1], [-104, 76, 1.2], [104, 78, 1.1], [152, 30, 1]].map(([x, y, r]) => bintang(n.x + x!, n.y + y!, r!)).join("") +
    kotakKotak(b.x, b.y + 32, 430, 158) +
    oval(s.x + 20, s.y + 28, 316, 66, "#3E6B7C") + `<ellipse cx="${s.x + 20}" cy="${s.y + 28}" rx="292" ry="54" fill="none" stroke="${C.krem}" stroke-width="4" stroke-dasharray="14 10" opacity=".7"/>` +
    `<g transform="translate(${p.x} ${p.y + 16}) scale(1.03 .33)">${empatKeping()}</g>` +
    // Pojok jajan
    oval(m.x + 92, m.y + 20, 214, 50, "#4B8F74") + `<ellipse cx="${m.x + 92}" cy="${m.y + 20}" rx="194" ry="40" fill="none" stroke="${C.susu}" stroke-width="5" stroke-dasharray="4 16" stroke-linecap="round" opacity=".8"/>`;
}
/** Lingkaran cahaya lembut untuk ditaruh di lantai. Warnanya diatur Phaser. */
export const cahaya = (): Gambar => ({ w: 256, h: 256, isi: `<radialGradient id="c"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="#fff" stop-opacity=".74"/><stop offset=".5" stop-color="#fff" stop-opacity=".34"/><stop offset=".75" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="128" cy="128" r="128" fill="url(#c)"/>` });

/** Semua yang diam dan berada di belakang pemain, jadi satu gambar besar. Dibuat sekali saja. */
export const latarLobby = (): Gambar => ({ w: LATAR.w, h: LATAR.h, isi: `<g transform="translate(${-LATAR.x} ${-LATAR.y})"><rect x="${LATAR.x}" y="${LATAR.y}" width="${LATAR.w}" height="${LATAR.h}" fill="${C.karpet}"/>` +
  karpet() + dinding() + `<rect x="${LATAR.x}" y="${DUNIA.dinding}" width="${LATAR.w}" height="16" fill="${C.tinta}" opacity=".22"/>` + sudut() +
  `<g transform="translate(${PINTU.x - 140} ${PINTU.y - 46})">${P.keset().isi}</g></g>` });

// ---- Hiasan ----
/** Gambar yang berdiri di lantai. `kaki` adalah garis lantainya. */
export interface Berdiri extends Gambar { kaki: number }
const buku = (x: number, y: number, w: number, h: number, warna: string, d = 0) => geser(x, y, kotak(-w / 2, -h, w, h, 5, warna) + lin(`M${-w / 2 + 9} ${-h + 4}V-4`, 3) + `<rect x="${w / 2 - 14}" y="${-h + 5}" width="10" height="${h - 10}" rx="2" fill="${C.susu}"/>`, d);
const daun = (x: number, y: number, d: number, s: number, warna: string) => geser(x, y, bentuk("M0 0C-20 -14 -20 -44 0 -62C20 -44 20 -14 0 0z", warna) + samar(lin("M0 -6V-50", 3, "#235A49"), 0.7), d, s);
const pot = (x: number, y: number, w: number, h: number, warna: string) => bentuk(`M${x - w / 2} ${y - h}H${x + w / 2}L${x + w / 2 - 8} ${y}H${x - w / 2 + 8}z`, warna) + kotak(x - w / 2 - 5, y - h - 8, w + 10, 15, 6, warna);
const ban = (x: number, y: number, rx: number, ry: number, t: number) => bentuk(`M${x - rx} ${y}V${y - t}A${rx} ${ry} 0 0 1 ${x + rx} ${y - t}V${y}A${rx} ${ry} 0 0 1 ${x - rx} ${y}z`, "#33414A") + oval(x, y - t, rx, ry, "#46565F") + oval(x, y - t, rx * 0.56, ry * 0.54, "#1C2A33") +
  samar([-0.66, -0.22, 0.22, 0.66].map((k) => lin(`M${x + rx * k} ${y - t + ry * Math.sqrt(1 - k * k) + 6}v${t - 11}`, 4)).join(""), 0.8);
const benderaFinis = (x: number, y: number) => {
  const p = (u: number, v: number) => `${(x - u * 11).toFixed(1)} ${(y + v * 11 + Math.sin(u * 0.95) * 4).toFixed(1)}`;
  let isi = "";
  for (let v = 0; v < 4; v++) for (let u = 0; u < 6; u++) isi += `<path d="M${p(u, v)}L${p(u + 1, v)}L${p(u + 1, v + 1)}L${p(u, v + 1)}z" fill="${(u + v) % 2 ? C.susu : C.tinta}"/>`;
  const tepi = (v: number, balik = false) => { const t = Array.from({ length: 7 }, (_, u) => p(u, v)); return (balik ? t.reverse() : t).join("L"); };
  return isi + `<path d="M${tepi(0)}L${tepi(4, true)}z" fill="none" ${garis}/>`;
};
const softbox = (balik: boolean): Berdiri => {
  const isi = bayangan(58, 190, 40, 8) + lin("M58 96L28 188M58 96L58 184M58 96L88 188", 10) + lin("M58 96L28 188M58 96L58 184M58 96L88 188", 3, "#9FB0B8") + lin("M58 96V70", 10) +
    geser(56, 44, bentuk("M-34 -30L26 -22V22L-34 30z", "#33414A") + bentuk("M26 -26H38V26H26z", C.susu), 12);
  return { w: 116, h: 200, kaki: 188, isi: balik ? `<g transform="translate(116 0) scale(-1 1)">${isi}</g>` : isi };
};
const tirai = (balik: boolean): Berdiri => {
  const isi = bayangan(45, 238, 40, 8) + lin("M30 8V236", 12) + lin("M30 8V236", 5, C.kunyit) + bentuk("M36 14H84C82 90 88 160 76 226Q66 236 56 226Q46 236 36 226z", "#D9607F") + lin("M52 20C50 90 54 160 50 220M68 20C68 90 72 150 66 220", 3.500, "#A8405F") +
    bentuk("M36 128Q58 142 81 126L81 140Q58 156 36 142z", C.kunyit) + kotak(12, 228, 36, 12, 6, KAYU_TUA);
  return { w: 96, h: 248, kaki: 238, isi: balik ? `<g transform="translate(96 0) scale(-1 1)">${isi}</g>` : isi };
};
export const HIAS: Record<JenisHiasan, () => Berdiri> = {
  buku: () => ({ w: 116, h: 104, kaki: 94, isi: bayangan(58, 95, 50, 8) + buku(60, 94, 88, 22, C.tomat) + buku(54, 72, 78, 20, "#35607A", -2) + buku(62, 51, 70, 18, C.kunyit, 3) +
    geser(56, 32, bentuk("M0 4Q-16 -10 -34 -4V-20Q-16 -26 0 -12Q16 -26 34 -20V-4Q16 -10 0 4z", C.susu) + lin("M0 4V-12", 3) + samar(lin("M-26 -12q10 -3 19 2M26 -12q-10 -3 -19 2", 2.500), 0.5)) }),
  // Lehernya melengkung ke kiri, ke arah tumpukan buku dan perut katak.
  lampuBaca: () => ({ w: 130, h: 232, kaki: 220, isi: bayangan(92, 220, 34, 8) + oval(92, 216, 27, 8, KAYU_TUA) + lin("M92 214V74Q92 32 54 32", 12) + lin("M92 214V74Q92 32 54 32", 5, "#5FA98A") +
    bentuk("M54 18C34 18 20 34 14 58H88C84 34 74 18 54 18z", "#5FA98A") + `<ellipse cx="51" cy="58" rx="37" ry="7" fill="${HANGAT}" ${garis}/>` }),
  tiraiKiri: () => tirai(false), tiraiKanan: () => tirai(true), softboxKiri: () => softbox(false), softboxKanan: () => softbox(true),
  banTumpuk: () => ({ w: 150, h: 226, kaki: 210, isi: bayangan(84, 208, 56, 12) + ban(84, 196, 48, 15, 22) + ban(80, 172, 48, 15, 22) + lin("M82 150V10", 11) + lin("M82 150V10", 4, C.krem) + ban(86, 148, 48, 15, 22) + lin("M82 124V10", 11) + lin("M82 124V10", 4, C.krem) + oval(82, 9, 6, 6, C.kunyit) + benderaFinis(76, 18) }),
  banSatu: () => ({ w: 100, h: 104, kaki: 94, isi: bayangan(50, 94, 40, 9) + oval(50, 50, 43, 43, "#33414A") + samar([0, 45, 90, 135, 180, 225, 270, 315].map((d) => geser(50, 50, lin("M0 -40V-33", 6), d)).join(""), 0.9) + oval(50, 50, 25, 25, C.kunyit) + [0, 72, 144, 216, 288].map((d) => geser(50, 50, `<rect x="-3" y="-21" width="6" height="15" rx="3" fill="${KAYU_TUA}"/>`, d)).join("") + oval(50, 50, 7, 7, C.tomat) }),
  tanaman: () => ({ w: 120, h: 140, kaki: 130, isi: bayangan(60, 130, 38, 8) + daun(54, 92, -64, 0.95, "#4B8F74") + daun(66, 92, 64, 0.95, "#4B8F74") + daun(56, 90, -30, 1.200, "#5FA98A") + daun(66, 90, 32, 1.150, "#5FA98A") + daun(60, 90, 2, 1.350, "#6FBE9B") + pot(60, 128, 54, 40, C.krem) + lin("M44 112q8 -8 16 0t16 0", 4, C.tomat) }),
  tanamanTinggi: () => ({ w: 186, h: 214, kaki: 202, isi: `<g transform="translate(18 0)">` + bayangan(75, 202, 44, 9) + lin("M75 160V110M75 130L48 92M75 126L104 84", 9) + lin("M75 160V110M75 130L48 92M75 126L104 84", 3, "#3C7F67") + daun(50, 100, -58, 1.150, "#4B8F74") + daun(102, 92, 58, 1.150, "#4B8F74") + daun(58, 92, -24, 1.300, "#5FA98A") + daun(94, 86, 26, 1.200, "#5FA98A") + daun(75, 100, 0, 1.450, "#6FBE9B") + pot(75, 200, 66, 50, "#35607A") + [[60, 178], [75, 184], [90, 178]].map(([x, y]) => oval(x!, y!, 3.500, 3.500, C.kunyit, false)).join("") + "</g>" }),
  // Rak kotak puzzle, dengan lampu meja di atasnya.
  rakPuzzle: () => {
    const susun = (x: number, y: number, w: number, h: number, warna: string, d = 0) => geser(x, y, kotak(-w / 2, -h, w, h, 3, warna) + `<rect x="${-w / 2 + 4}" y="${-h + 6}" width="${w - 8}" height="${h * 0.3}" rx="2" fill="${C.krem}"/>`, d);
    return { w: 142, h: 238, kaki: 226, isi: bayangan(71, 226, 60, 9) + kotak(12, 84, 118, 140, 8, KAYU_TUA) + kotak(20, 92, 102, 124, 5, "#5B3820") +
      susun(33, 148, 17, 48, C.tomat) + susun(52, 148, 17, 42, "#35607A") + susun(70, 148, 15, 50, C.kunyit) + susun(92, 149, 18, 44, C.mint, 12) + kotak(18, 148, 106, 9, 3, KAYU) +
      susun(34, 210, 19, 44, "#C97B9A") + geser(80, 210, kotak(-31, -14, 62, 14, 3, C.mint) + kotak(-28, -27, 58, 13, 3, C.kunyit) + kotak(-30, -40, 56, 13, 3, "#7A4E9E")) + kotak(18, 210, 106, 9, 3, KAYU) + kotak(6, 78, 130, 13, 5, KAYU) +
      oval(56, 76, 19, 6, "#35607A") + lin("M56 74V48", 11) + lin("M56 74V48", 4, C.kunyit) + bentuk("M42 14H70L84 50H28z", C.permen) + `<ellipse cx="56" cy="50" rx="28" ry="5" fill="${HANGAT}" ${garis}/>` + geser(104, 76, `<g transform="scale(.8)">${bentuk("M-17 -17H-6C-11 -28 11 -28 6 -17H17V-6C28 -11 28 11 17 6V17H-17z", C.kunyit)}</g>`, -8) };
  },
  lampuLantai: () => ({ w: 110, h: 226, kaki: 214, isi: bayangan(55, 214, 34, 8) + oval(55, 210, 27, 8, KAYU_TUA) + lin("M55 208V66", 12) + lin("M55 208V66", 5, KAYU) + bentuk("M34 14H76L98 72H12z", C.kunyit) + samar(lin("M44 20L32 66M66 20L78 66", 3), 0.35) + `<ellipse cx="55" cy="72" rx="43" ry="7" fill="${HANGAT}" ${garis}/>` }),
  meja: () => ({ w: 140, h: 104, kaki: 92, isi: bayangan(70, 92, 58, 9) + lin("M36 60L30 90M104 60L110 90", 13) + lin("M36 60L30 90M104 60L110 90", 5, KAYU_TUA) + oval(70, 56, 60, 17, KAYU) + samar(lin("M30 58q38 14 80 0", 3), 0.3) +
    geser(48, 52, kotak(-13, -24, 25, 25, 6, C.mint) + `<path d="M12 -18q12 0 12 8t-12 8" fill="none" ${garis}/>` + samar(lin("M-5 -32q5 -6 0 -12M5 -32q5 -6 0 -12", 3, C.susu), 0.8)) + geser(92, 54, kotak(-17, -9, 36, 10, 3, C.permen) + kotak(-14, -18, 32, 10, 3, C.tomat)) }),
};
/** Batang di antara dua tirai, dan tali berisi foto yang menjuntai ke lampu studio. */
export const relTirai = (): Gambar => ({ w: 480, h: 170, isi: lin("M52 14H412", 12) + lin("M52 14H412", 5, C.kunyit) + oval(46, 14, 8, 8, C.kunyit) + oval(418, 14, 8, 8, C.kunyit) +
  lin("M46 22Q34 84 30 150", 3) + [[43, 34, 8, C.mint], [36, 72, 5, C.kunyit], [31, 110, 2, C.permen]].map(([x, y, d, w]) => geser(x as number, y as number, kotak(-14, 0, 28, 32, 3, C.susu) + `<rect x="-9" y="5" width="18" height="16" fill="${w as string}"/>` + oval(0, 13, 4, 4, C.tinta, false) + kotak(-3, -5, 6, 9, 2, C.tomat), d as number)).join("") });

// ---- Menempel di dinding ----
export type Langit = "pagi" | "sore" | "malam";
export const langitKini = (jam = new Date().getHours()): Langit => (jam >= 5 && jam < 15 ? "pagi" : jam >= 15 && jam < 19 ? "sore" : "malam");
export const JENDELA = [{ x: 262, y: 88 }, { x: 1436, y: 82 }] as const;
export function jendela(l: Langit): Gambar {
  const W = 172;
  const T = 122;
  const awan = (x: number, y: number, s: number, f: string) => geser(x, y, `<path d="M-22 8Q-30 8 -28 0Q-26 -8 -16 -6Q-12 -16 0 -14Q10 -14 13 -5Q26 -7 26 2Q26 8 18 8z" fill="${f}"/>`, 0, s);
  const isi: Record<Langit, () => string> = {
    pagi: () => `<rect width="${W}" height="${T}" fill="#BFE3EE"/><circle cx="46" cy="38" r="17" fill="#FFF1C9"/>${awan(112, 34, 1, C.susu)}${awan(74, 60, 0.7, C.susu)}<path d="M0 96Q40 66 84 88T172 78V122H0z" fill="#7FC3A0"/><path d="M0 108Q60 88 172 104V122H0z" fill="#5FA98A"/>`,
    sore: () => `<rect width="${W}" height="${T}" fill="#F8C27A"/><rect width="${W}" height="44" fill="#F2A07B"/><circle cx="118" cy="74" r="20" fill="#FFF1C9"/>${awan(50, 38, 1, "#FBD9A6")}${awan(132, 26, 0.7, "#FBD9A6")}<path d="M0 94Q40 72 84 90T172 84V122H0z" fill="#B8683A"/><path d="M0 108Q60 92 172 106V122H0z" fill="#8A4A33"/>`,
    malam: () => `<rect width="${W}" height="${T}" fill="#23405A"/><circle cx="126" cy="34" r="17" fill="#FFF1C9"/><circle cx="133" cy="29" r="14" fill="#23405A"/>${[[24, 22], [58, 40], [84, 18], [40, 62], [102, 62], [152, 58]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2 : 3}" fill="#FFF1C9"/>`).join("")}<path d="M0 122V88H26V74H52V94H78V82L94 70L110 82V96H132V80H158V92H172V122z" fill="#152B3D"/>${[[36, 84], [44, 98], [92, 90], [140, 92], [150, 104], [12, 102]].map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="7" fill="${C.kunyit}"/>`).join("")}`,
  };
  return { w: W + 24, h: T + 26, isi: `<clipPath id="j"><rect width="${W}" height="${T}" rx="8"/></clipPath><g transform="translate(12 8)"><g clip-path="url(#j)">${isi[l]()}</g>` +
    `<rect width="${W}" height="${T}" rx="8" fill="none" stroke="${C.tinta}" stroke-width="16"/><rect width="${W}" height="${T}" rx="8" fill="none" stroke="${C.susu}" stroke-width="8"/>` + lin(`M${W / 2} 6V${T - 6}M6 ${T / 2}H${W - 6}`, 13) + lin(`M${W / 2} 4V${T - 4}M4 ${T / 2}H${W - 4}`, 5, C.susu) + `</g>` + kotak(2, T + 8, W + 20, 13, 6, C.susu) };
}
/** Papan kayu bertuliskan nama dua pemain. Tulisannya dibuat Phaser. */
export const PAPAN_RUANG = { x: 896, y: 140, w: 268, h: 104 };
export const papanRuang = (): Gambar => ({ w: PAPAN_RUANG.w, h: PAPAN_RUANG.h, isi: lin("M56 9L42 24M212 9L226 24", 4) + oval(56, 8, 5, 5, C.kunyit) + oval(212, 8, 5, 5, C.kunyit) + kotak(5, 22, 258, 76, 18, KAYU) + samar(lin("M20 44q60 8 120 0t110 2M22 80q70 -8 130 0t92 -2", 3, KAYU_TUA), 0.55) + kotak(19, 34, 230, 52, 12, C.susu) +
  [[13, 30], [255, 30], [13, 90], [255, 90]].map(([x, y]) => oval(x!, y!, 2.500, 2.500, C.tinta, false)).join("") });

/** Empat pigura: x, y, lebar, tinggi, dan miringnya. */
export const PIGURA = [[8, 24, 84, 104, -3], [106, 30, 88, 90, 2], [208, 22, 80, 106, -1.5], [302, 30, 82, 94, 3]] as const;
export const DINDING_FOTO = { x: 560, atas: 84, w: 392, h: 140 };
export const TEBAL_PIGURA = 9;
export function pigura(): Gambar {
  const warna = [C.kunyit, C.mint, C.permen, C.tomat];
  const muka = [
    // Kuda nil, katak, kura-kura, dan burung hantu, masing-masing menunggu difoto.
    oval(-9, -10, 5, 5, C.permen) + oval(9, -10, 5, 5, C.permen) + oval(0, -2, 14, 11, C.permen) + oval(0, 6, 17, 9, C.permen) + oval(-5, 3, 1.600, 2.200, "#B8546B", false) + oval(5, 3, 1.600, 2.200, "#B8546B", false) + oval(-5, -6, 1.800, 2, C.tinta, false) + oval(5, -6, 1.800, 2, C.tinta, false),
    oval(-9, -8, 7, 7, C.mint) + oval(9, -8, 7, 7, C.mint) + oval(0, 3, 18, 12, C.mint) + oval(-9, -8, 2.500, 3, C.tinta, false) + oval(9, -8, 2.500, 3, C.tinta, false) + lin("M-8 5q8 7 16 0", 3),
    oval(0, 4, 15, 12, "#B9CF6E") + bentuk("M-16 2C-16 -16 16 -16 16 2Q0 -6 -16 2z", C.tomat) + oval(-5, 5, 2, 2.500, C.tinta, false) + oval(5, 5, 2, 2.500, C.tinta, false) + lin("M-4 11q4 3 8 0", 2.500),
    bentuk("M-14 -12L-17 -20L-6 -15H6L17 -20L14 -12Q19 4 12 14H-12Q-19 4 -14 -12z", "#A9744A") + oval(-6, -4, 6, 6, C.krem) + oval(6, -4, 6, 6, C.krem) + oval(-6, -4, 2, 2.500, C.tinta, false) + oval(6, -4, 2, 2.500, C.tinta, false) + `<path d="M-3 2H3L0 7z" fill="${C.kunyit}"/>`,
  ];
  return { w: DINDING_FOTO.w, h: DINDING_FOTO.h, isi: PIGURA.map(([x, y, w, h, d], i) => `<g transform="rotate(${d} ${x + w / 2} ${y})">` + lin(`M${x + w / 2} ${y - 14}L${x + 8} ${y}M${x + w / 2} ${y - 14}L${x + w - 8} ${y}`, 3) + oval(x + w / 2, y - 14, 3, 3, C.tinta, false) + kotak(x, y, w, h, 8, warna[i]!) + kotak(x + TEBAL_PIGURA, y + TEBAL_PIGURA, w - 2 * TEBAL_PIGURA, h - 2 * TEBAL_PIGURA, 4, "#F2E6C9") + geser(x + w / 2, y + h * 0.36, muka[i]!, 0, h > 100 ? 1.250 : 1.050) + "</g>").join("") };
}

/** Papan nama mesin. Menyala dengan warna mesinnya; abu-abu hanya kalau mesinnya memang belum bisa dipakai. */
export const papanMesin = (warna: string | null, terang = false): Gambar => ({ w: 222, h: 72, isi: lin("M54 4v18M168 4v18", 4) + (warna && terang ? `<rect x="2" y="16" width="218" height="54" rx="20" fill="${HANGAT}" opacity=".75"/>` : "") + kotak(10, 20, 202, 44, 15, warna ?? "#8A9AA0") +
  (warna ? kotak(17, 27, 188, 30, 9, terang ? C.susu : "#FFF9E8", false) + [24, 198].map((x) => oval(x, 42, 5, 5, terang ? HANGAT : C.kunyit)).join("") : "") });

/** Seluruh lobby dalam satu gambar, untuk latar halaman depan. */
export function lobbyUtuh(): Gambar {
  const diam: { y: number; isi: string }[] = [];
  const taruh = (x: number, y: number, g: Gambar, kaki: number) => diam.push({ y, isi: `<g transform="translate(${x - g.w / 2} ${y - kaki})">${g.isi.replaceAll('id="', `id="${diam.length}-`).replaceAll("url(#", `url(#${diam.length}-`)}</g>` });
  const KAKI: Record<string, number> = { katak: 222, kudanil: 240, kura: 226, gajah: 244 };
  const hewan = { kata: "katak", foto: "kudanil", balap: "kura", puzzle: "gajah" } as const;
  for (const o of OBJEK) {
    if (o.id in hewan) { const n = hewan[o.id as keyof typeof hewan]; taruh(o.x, o.y, hewanUtuh(HEWAN[n], "bangun"), KAKI[n]!); }
    else if (o.jenis === "sofa") taruh(o.x, o.y, P.sofa(), 156);
    else if (o.jenis === "palka") { const x = (g: Gambar, a: number, b: number) => `<g transform="translate(${a - g.w / 2} ${b - g.h / 2})">${g.isi}</g>`; taruh(o.x, o.y, { w: 200, h: 220, isi: x(palkaLubang(), 100, 100) + x(palkaDaun(), 100, 100) + x(jendelaGuri("intip"), 100, 78) + x(palkaRoda(), 100, 144) + x(palkaTangga(), 100, 190) }, 184); }
    else if (o.jenis === "minuman") taruh(o.x, o.y, P.minuman(), 208);
    else if (o.jenis === "gerobak") { const g = gerobak(); taruh(o.x, o.y, { ...g, isi: g.isi + `<g transform="translate(${GEROBAK.lebah.x - 34} ${GEROBAK.lebah.y - 58}) scale(.74)">${lebah("tidur").isi}</g>` }, GEROBAK.kaki); }
    else if (o.jenis === "cermin") taruh(o.x, o.y, P.cermin(), 178);
    else if (o.jenis === "skor") taruh(o.x, o.y, P.papanSkor(), 238);
  }
  taruh(PAPAN_RUANG.x + 8, 447, relTirai(), 236);
  for (const h of HIASAN) { const g = HIAS[h.jenis](); taruh(h.x, h.y, g, g.kaki); }
  const l = langitKini();
  const w = 2100;
  const t = 1000;
  return { w, h: t, isi: `<g transform="translate(154 60)"><g transform="translate(${LATAR.x} ${LATAR.y})">${latarLobby().isi}</g>` +
    JENDELA.map((j, i) => `<g transform="translate(${j.x - 98} ${j.y - 8})">${jendela(l).isi.replaceAll('"j"', `"j${i}"`).replaceAll("#j)", `#j${i})`)}</g>`).join("") +
    `<g transform="translate(${DINDING_FOTO.x - DINDING_FOTO.w / 2} ${DINDING_FOTO.atas})">${pigura().isi}</g><g transform="translate(${PAPAN_RUANG.x - PAPAN_RUANG.w / 2} ${PAPAN_RUANG.y - PAPAN_RUANG.h / 2})">${papanRuang().isi}</g>` +
    diam.sort((a, b) => a.y - b.y).map((d) => d.isi).join("") + "</g>" };
}
