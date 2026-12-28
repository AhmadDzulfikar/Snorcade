import type { Look } from "../../shared/look";
import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

export const WARNA = {
  kulit: ["#FFE0C7", "#F8CBA6", "#E8AE80", "#CC8A5B", "#A2653D", "#74452B"],
  rambut: ["#2B2430", "#4A2F27", "#7A4A2C", "#B5652D", "#E3B04B", "#C93A24", "#4F6470", "#F7A6B8"],
  hijab: ["#FFF4DC", "#F7A6B8", "#8FD3B6", "#F6B73C", "#C93A24", "#4F6470", "#8C6BA8", "#35495E"],
  bawahan: ["#35607A", "#4A3B52", "#F6B73C", "#C93A24", "#8FD3B6", "#8A5A44"],
  sepatu: ["#FFFDF6", "#C93A24", "#4A3B52", "#F6B73C"],
} as const;

const HATI = (x: number, y: number, s: number, f: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-10 -1 -7 -9 -2.5 -8Q-.5 -7.600 0 -5Q.5 -7.600 2.500 -8C7 -9 10 -1 0 6z" fill="${f}"/>`;
const BINTANG = (x: number, y: number, f: string) => `<path transform="translate(${x} ${y})" d="M0 -8l2.400 5l5.600.700l-4.100 3.800l1.100 5.500l-5 -2.700l-5 2.700l1.100 -5.500l-4.100 -3.800l5.600 -.700z" fill="${f}"/>`;
const pita = (y: number, f: string) => `<path d="M36 ${y}h48" stroke="${f}" stroke-width="6"/>`;

/** Baju: warna dasar dan hiasan di dada. */
const BAJU: { warna: string; hias: (depan: boolean) => string }[] = [
  { warna: "#C93A24", hias: () => "" },
  { warna: "#FFFDF6", hias: () => pita(102, "#8FD3B6") + pita(114, "#8FD3B6") },
  { warna: "#F6B73C", hias: (d) => (d ? lin("M54 95v10M66 95v10", 3, C.susu) + lin("M50 115h20", 3) : "") },
  { warna: "#F7A6B8", hias: (d) => (d ? HATI(60, 109, 1.100, C.tomat) : "") },
  { warna: "#FFF4DC", hias: (d) => `<path d="M44 90L60 ${d ? 108 : 100}L76 90z" fill="#35607A"/>` + pita(120, "#35607A") },
  { warna: "#35607A", hias: (d) => (d ? BINTANG(60, 109, C.kunyit) : "") },
  { warna: "#8FD3B6", hias: () => lin("M48 90v18M72 90v18", 6, "#4F6470") + `<path d="M46 106h28v22h-28z" fill="#4F6470"/>` },
  { warna: "#8C6BA8", hias: () => [[48, 100], [60, 108], [72, 100], [50, 118], [70, 118]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${C.susu}"/>`).join("") },
];

export type Pandang = "depan" | "belakang" | "samping";
export interface Pose {
  /** Angkat kaki kiri dan kanan. */ kaki?: [number, number];
  /** Posisi tangan relatif ke bahu. */ tangan?: [[number, number], [number, number]];
  naik?: number;
  merem?: boolean;
  senang?: boolean;
  duduk?: boolean;
}
const DIAM: [[number, number], [number, number]] = [[-9, 25], [9, 25]];

function kepalaRambut(look: Look, v: Pandang) {
  const w = WARNA.rambut[look.warnaRambut]!;
  const g = look.rambut;
  const s = v === "samping";
  let belakang = "";
  let depan = "";
  const bul = (x: number, y: number, r: number) => oval(x, y, r, r, w);

  if (g === 2) belakang = bentuk("M20 54C18 16 102 16 100 54L104 112Q60 128 16 112z", w);
  if (g === 1) belakang = bentuk("M20 54C18 18 102 18 100 54L101 88Q60 98 19 88z", w);
  if (g === 3) belakang = [[24, 40], [20, 58], [26, 76], [96, 40], [100, 58], [94, 76]].map(([x, y]) => bul(x!, y!, 14)).join("");
  if (g === 4) belakang = s ? bentuk("M26 40C-4 34 -4 78 10 92Q24 80 28 56z", w) : v === "depan" ? bentuk("M88 26C116 14 122 52 108 74Q96 64 92 44z", w) : "";
  if (g === 5) belakang = bul(30, 22, 15) + bul(90, 22, 15);
  if (g === 7 && v !== "belakang") belakang = kepang(w, s);

  if (v === "belakang") {
    depan = bentuk("M23 60C18 12 102 12 97 60Q96 88 60 90Q24 88 23 60z", w);
    if (g === 2) depan = bentuk("M20 58C16 12 104 12 100 58L104 112Q60 128 16 112z", w);
    if (g === 1) depan = bentuk("M20 58C16 12 104 12 100 58L101 90Q60 100 19 90z", w);
    if (g === 4) depan += bentuk("M50 34Q60 26 70 34Q82 74 60 104Q38 74 50 34z", w) + lin("M50 38h20", 6, C.tomat);
    if (g === 5) depan += lin("M60 24v60", 3);
    if (g === 7) depan += kepang(w, false);
    return { belakang, depan };
  }
  // Rambut depan: tutup kepala dengan garis poni yang berbeda.
  const poni = [
    "Q92 42 78 40Q56 54 23 60",
    "L93 54Q60 46 27 54L23 60",
    "Q94 44 62 36Q28 42 23 60",
    "Q94 46 82 48Q74 38 64 48Q54 38 44 48Q34 42 23 60",
    "Q92 40 72 38Q44 46 23 60",
    "Q94 44 60 38Q26 44 23 60",
    "L88 44L78 54L68 42L56 55L46 42L34 54L23 60",
    "Q94 42 60 34Q26 42 23 60",
  ][g]!;
  depan = bentuk(`M23 60C18 12 102 12 97 60${poni}z`, w);
  if (s) depan = bentuk("M23 58C18 12 100 10 98 54Q90 42 70 42Q58 44 54 58Q52 78 38 84Q22 78 23 58z", w);
  if (g === 6) depan = bentuk(`M23 ${s ? 70 : 60}L14 44L26 40L20 22L38 26L42 8L56 20L70 6L76 22L94 16L92 34L108 38L97 58${s ? "Q88 44 72 44L62 56L50 46L46 74z" : poni + "z"}`, w);
  if (g === 3) depan += [[34, 30], [50, 22], [68, 21], [86, 30]].map(([x, y]) => bul(x!, y!, 12)).join("") + `<path d="M34 34Q60 20 88 34L84 42Q60 32 38 42z" fill="${w}"/>`;
  if (g === 1 && s) depan += bentuk("M24 56Q20 80 26 90Q44 94 48 84Q52 66 50 54z", w);
  if (g === 4 && s) depan += oval(27, 46, 5, 7, C.tomat);
  return { belakang, depan };
}
const kepang = (w: string, s: boolean) => (s ? [26] : [20, 100]).map((x) =>
  oval(x, 78, 9, 9, w) + oval(x, 92, 8, 8, w) + oval(x, 105, 7, 7, w) + oval(x, 99, 5, 3, C.tomat)).join("");

function kepalaHijab(look: Look, v: Pandang) {
  const w = WARNA.hijab[look.warnaHijab]!;
  const g = look.hijab;
  const tudung = "M17 60C12 8 108 8 103 60Q104 86 88 94H32Q16 86 17 60z";
  const lipat = `<g opacity=".45">`;
  // Bagian yang menutup dada, digambar di atas baju.
  const kain = [
    v === "belakang" ? "M28 84Q24 108 60 122Q96 108 92 84z" : "M28 84Q22 104 40 110Q60 122 80 110Q98 104 92 84z",
    "M26 84Q22 108 44 112L42 134H62L64 114Q100 110 94 84z",
    "M22 82Q14 122 60 124Q106 122 98 82z",
    "M36 86Q36 100 60 101Q84 100 84 86z",
  ][g]!;
  const dada = bentuk(kain, w);
  let detail = "";
  if (g === 0 && v !== "belakang") detail = lipat + lin("M40 92Q60 108 80 92", 3) + "</g>" + oval(60, 101, 3, 3, C.kunyit);
  if (g === 1 && v !== "belakang") detail = lipat + lin("M40 98Q62 108 84 96M52 114v16", 3) + "</g>";
  let kepala = bentuk(tudung, w);
  if (g === 1) kepala += lipat + lin("M26 40Q56 14 92 34", 3) + "</g>";
  if (g === 2) kepala += lipat + lin("M22 62Q26 22 60 21T98 62", 3) + "</g>";
  if (g === 3) kepala += bentuk("M44 14Q60 0 76 14Q72 26 60 26T44 14z", w) + lipat + lin("M24 44Q60 24 60 24T96 44", 3) + "</g>";
  // Hapus garis di antara tudung dan kain, supaya jadi satu lembar.
  kepala += `<path d="${g === 3 ? "M39 86H81V97H39z" : "M31 84H89L88 99H32z"}" fill="${w}"/>${detail}`;
  return { dada, kepala };
}

function wajah(look: Look, v: Pandang, p: Pose) {
  if (v === "belakang") return "";
  const [xa, xb] = v === "samping" ? [66, 89] : [45, 75];
  const y = 63;
  const mata = (x: number, sisi: number) => {
    if (p.senang) return lin(`M${x - 6} ${y + 3}q6 -9 12 0`, 4);
    if (p.merem) return lin(`M${x - 6} ${y}q6 5 12 0`, 4);
    switch (look.mata) {
      case 0: return oval(x, y, 4.500, 6, C.tinta, false);
      case 1: return oval(x, y, 6.500, 8, C.tinta, false) + oval(x - 2, y - 3, 2.400, 2.800, C.susu, false) + oval(x + 2, y + 3, 1.200, 1.200, C.susu, false);
      case 2: return oval(x, y, 5, 6.500, C.tinta, false) + oval(x - 1.500, y - 2, 1.800, 1.800, C.susu, false) + lin(`M${x + 4 * sisi} ${y - 5}l${5 * sisi} -4M${x + 5 * sisi} ${y - 1}l${5 * sisi} -1`, 2.500);
      case 3: return `<path d="M${x - 6} ${y - 1}h12q0 8 -6 8t-6 -8z" fill="${C.tinta}"/>` + lin(`M${x - 8} ${y - 2}h16`, 3.500);
      default: return lin(`M${x - 6} ${y + 2}q6 -8 12 0`, 4);
    }
  };
  const mx = v === "samping" ? 79 : 60;
  const mulut = p.senang ? bentuk(`M${mx - 8} 73q8 3 16 0q-1 11 -8 11t-8 -11z`, "#7A2B2B") : [
    lin(`M${mx - 6} 75q6 6 12 0`, 3.500),
    `<path d="M${mx - 7} 74q7 2 14 0q-1 8 -7 8t-7 -8z" fill="#7A2B2B" ${garis}/>`,
    lin(`M${mx - 8} 75q4 5 8 0q4 5 8 0`, 3.500),
    oval(mx, 77, 3, 3.500, "#7A2B2B", false),
  ][look.mulut]!;
  const pipi = (x: number) => oval(x, 74, 6.500, 4.500, "#F58FA0", false).replace("/>", ` opacity=".75"/>`);
  const kaca = look.kacamata
    ? [xa, xb].map((x) => `<circle cx="${x}" cy="${y}" r="11.500" fill="${C.susu}" fill-opacity=".35" stroke="${C.tinta}" stroke-width="3.500"/>`).join("") + lin(`M${xa + 11} ${y}h${xb - xa - 22}`, 3.500) + (v === "samping" ? lin("M54 62l-16 -2", 3.500) : "")
    : "";
  return pipi(xa - 10 + (v === "samping" ? 2 : 0)) + (v === "samping" ? "" : pipi(xb + 10)) + mata(xa, -1) + mata(xb, 1) + mulut + kaca;
}

/** Satu karakter 120x160, telapak kaki di (60, 150). Lapisannya ditumpuk dari belakang ke depan. */
export function lapisKarakter(look: Look, v: Pandang = "depan", p: Pose = {}): string {
  const kulit = WARNA.kulit[look.kulit]!;
  const celana = WARNA.bawahan[look.bawahan]!;
  const sepatu = WARNA.sepatu[look.sepatu]!;
  const baju = BAJU[look.baju]!;
  const rok = look.bawahan >= 3;
  const panjang = look.bawahan === 0 || look.bawahan === 1;
  const naik = p.naik ?? 0;
  const [ka, kb] = p.kaki ?? [0, 0];
  const s = v === "samping";

  const kaki = (x: number, angkat: number, maju: number) => {
    const bawah = 145 - angkat;
    const x2 = x + maju;
    if (p.duduk) return lin(`M${x} 126L${x} 138`, 17) + lin(`M${x} 126L${x} 138`, 9, panjang ? celana : kulit) + oval(x, 143, 10, 8, sepatu);
    return lin(`M${x} 122L${x2} ${bawah - 5}`, 17) + lin(`M${x} 122L${x2} ${bawah - 5}`, 9, panjang ? celana : kulit) +
      `<path d="M${x2 - 9} ${bawah + 4}q-1 -11 ${s ? 9 : 9} -11q${s ? 13 : 9} 1 ${s ? 14 : 9} 11z" fill="${sepatu}" ${garis}/>`;
  };
  const kakiKaki = s ? kaki(63, kb, kb ? 9 : ka ? -8 : 3) + kaki(57, ka, ka ? 9 : kb ? -8 : -3) : kaki(50, ka, 0) + kaki(70, kb, 0);
  const bawahan = rok
    ? bentuk(look.bawahan === 5 ? "M42 114H78L87 140Q60 147 33 140z" : "M42 114H78L88 131Q60 139 32 131z", celana)
    : panjang ? "" : bentuk("M39 114H81L80 131H63L60 125L57 131H40z", celana);
  const klip = `b${v[0]}`;
  const badan = `<clipPath id="${klip}"><path d="M44 88H76Q84 98 83 124Q60 131 37 124Q36 98 44 88z"/></clipPath>` +
    `<path d="M44 88H76Q84 98 83 124Q60 131 37 124Q36 98 44 88z" fill="${baju.warna}"/><g clip-path="url(#${klip})">${baju.hias(v !== "belakang")}</g>` +
    `<path d="M44 88H76Q84 98 83 124Q60 131 37 124Q36 98 44 88z" fill="none" ${garis}/>`;
  const tgn = p.tangan ?? DIAM;
  const lengan = (bx: number, [dx, dy]: [number, number]) => {
    const d = `M${bx} 98L${bx + dx * 0.75} ${98 + dy * 0.75}`;
    return `<circle cx="${bx + dx}" cy="${98 + dy}" r="7" fill="${kulit}" ${garis}/>` + lin(d, 17) + lin(d, 9, baju.warna);
  };
  const lenganKiri = lengan(s ? 60 : 40, tgn[0]);
  const lenganKanan = lengan(s ? 60 : 80, tgn[1]);
  const tas = look.tas ? (v === "belakang" ? lin("M78 92L44 116", 5, "#8A5A44") : lin("M42 92L76 116", 5, "#8A5A44") + kotak(68, 110, 22, 18, 6, "#D98F2B") + lin("M72 117h14", 3)) : "";

  const kepalaDasar = (s ? oval(40, 66, 7, 8, kulit) : oval(23, 64, 7, 8, kulit) + oval(97, 64, 7, 8, kulit)) + oval(60, 58, 37, 34, kulit);
  let belakang = "";
  let kepala: string;
  let dada = "";
  if (look.penutup === "hijab") {
    const hj = kepalaHijab(look, v);
    dada = hj.dada;
    kepala = hj.kepala + (v === "belakang" ? lin("M40 34Q60 26 80 34", 3).replace("/>", ' opacity=".45"/>') : oval(s ? 74 : 60, 63, s ? 25 : 30, 25, kulit)) + wajah(look, v, p);
  } else {
    const r = kepalaRambut(look, v);
    belakang = r.belakang;
    const telinga = s ? oval(44, 66, 6, 7, kulit) : "";
    kepala = kepalaDasar + wajah(look, v, p) + r.depan + telinga;
  }
  const topi = look.topi ? bentuk("M22 42C22 0 98 0 98 42Q60 30 22 42z", C.tomat) + oval(60, 11, 5, 4, C.kunyit) +
    (v === "belakang" ? "" : bentuk(s ? "M60 36Q100 26 118 44Q92 48 62 44z" : "M28 40Q60 24 92 40Q98 52 60 45T28 40z", "#A92D1A")) : "";
  const bando = look.bando ? bentuk("M24 30L20 -2L48 12z", C.permen) + bentuk("M96 30L100 -2L72 12z", C.permen) + lin("M22 40Q60 4 98 40", 9) + lin("M22 40Q60 4 98 40", 3, C.permen) : "";

  const atas = `<g transform="translate(0 ${-naik})">`;
  const isiAtas = v === "belakang"
    ? lenganKiri + lenganKanan + badan + dada + tas + belakang + kepala
    : belakang + (s ? lenganKanan : "") + badan + (s ? lenganKiri : lenganKiri + lenganKanan) + tas + dada + kepala;
  return `${kakiKaki}${atas}${bawahan}${isiAtas}${topi}${bando}</g>`;
}

export const SEL = { w: 132, h: 176, kakiX: 66, kakiY: 166 };
const L: [number, number] = [-9, 25];
const FRAME: Record<string, [Pandang, Pose]> = {
  "bawah-diam": ["depan", {}],
  "bawah-a": ["depan", { kaki: [7, 0], tangan: [[-12, 20], [7, 26]], naik: 3 }],
  "bawah-b": ["depan", { kaki: [0, 7], tangan: [[-7, 26], [12, 20]], naik: 3 }],
  "atas-diam": ["belakang", {}],
  "atas-a": ["belakang", { kaki: [7, 0], tangan: [[-12, 20], [7, 26]], naik: 3 }],
  "atas-b": ["belakang", { kaki: [0, 7], tangan: [[-7, 26], [12, 20]], naik: 3 }],
  "samping-diam": ["samping", { tangan: [[-2, 26], [4, 26]] }],
  "samping-a": ["samping", { kaki: [5, 0], tangan: [[-14, 20], [15, 20]], naik: 3 }],
  "samping-b": ["samping", { kaki: [0, 5], tangan: [[15, 20], [-14, 20]], naik: 3 }],
  kedip: ["depan", { merem: true }],
  duduk: ["depan", { duduk: true, tangan: [[-4, 27], [4, 27]], naik: -5 }],
  lompat: ["depan", { senang: true, kaki: [5, 5], tangan: [[-19, -19], [19, -19]] }],
  "lambai-a": ["depan", { senang: true, tangan: [L, [18, -22]] }],
  "lambai-b": ["depan", { senang: true, tangan: [L, [26, -10]] }],
};
export type NamaFrame = keyof typeof FRAME & string;
export const NAMA_FRAME = Object.keys(FRAME);
export const KOLOM = 5;
/** Semua frame dalam satu gambar, supaya cukup sekali raster tiap kali karakter diubah. */
export function lembarKarakter(look: Look): Gambar {
  const baris = Math.ceil(NAMA_FRAME.length / KOLOM);
  const isi = NAMA_FRAME.map((n, i) => {
    const [v, p] = FRAME[n]!;
    const x = (i % KOLOM) * SEL.w + 6;
    const y = Math.floor(i / KOLOM) * SEL.h + 16;
    return `<g transform="translate(${x} ${y})">${lapisKarakter(look, v, p)}</g>`;
  }).join("");
  return { w: SEL.w * KOLOM, h: SEL.h * baris, isi };
}
export function potret(look: Look, frame: NamaFrame = "bawah-diam"): Gambar {
  const [v, p] = FRAME[frame]!;
  return { w: SEL.w, h: SEL.h, isi: `<ellipse cx="66" cy="166" rx="32" ry="8" fill="${C.tinta}" opacity=".28"/><g transform="translate(6 16)">${lapisKarakter(look, v, p)}</g>` };
}
