import { type Barang, BUNGA, type Bunga } from "../../shared/barang";
import { gelas } from "./perabot";
import { bayangan, bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

const DAUN = "#5FA98A";
const DAUN_TUA = "#3C7F67";
const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";
const g = (x: number, y: number, isi: string, putar = 0, skala = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})">${isi}</g>`;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
/** Batang hijau dengan garis tepi. */
const batang = (d: string, w = 5) => lin(d, w + 6) + lin(d, w, DAUN);
const daun = (x: number, y: number, d: number, s = 1) => g(x, y, bentuk("M0 0C-11 -6 -12 -20 0 -28C12 -20 11 -6 0 0z", DAUN), d, s);
const kelopak = (n: number, rx: number, ry: number, jarak: number, warna: string, mulai = 0) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-jarak}" rx="${rx}" ry="${ry}" transform="rotate(${mulai + (i * 360) / n})" fill="${warna}" ${garis.replace('"4"', '"3.5"')}/>`).join("");

/** Kepala bunga saja, berpusat di (0, 0). Tiap jenis punya siluet sendiri, bukan cuma warna sendiri. */
const KEPALA: Record<Exclude<Bunga, "buket">, () => string> = {
  // Bulat berlapis, dengan pusaran di tengah.
  mawar: () => bentuk("M-20 -2C-24 -18 -8 -24 0 -20C10 -25 25 -16 20 -1C22 14 8 21 0 20C-10 21 -23 13 -20 -2z", C.tomat) + lin("M-8 -4C-8 -14 9 -14 9 -3C9 6 -4 7 -4 -1C-4 -6 4 -6 4 -2M-18 4Q-10 16 2 13M17 2Q14 10 8 13", 3.500, "#8E1F12"),
  // Cawan dengan tiga ujung runcing.
  tulip: () => bentuk("M-16 -16L-7 -8L0 -22L7 -8L16 -16C20 6 12 17 0 17C-12 17 -20 6 -16 -16z", C.permen) + lin("M-7 -8Q-10 4 -5 12M7 -8Q10 4 5 12", 3, "#D9607F"),
  // Paling besar: kelopak lancip rapat dan piringan cokelat.
  matahari: () => kelopak(13, 5.500, 11, 20, C.kunyit) + oval(0, 0, 14, 14, "#7A4A2C") + [[-5, -4], [4, -5], [0, 3], [-6, 4], [6, 4]].map(([x, y]) => oval(x!, y!, 1.800, 1.800, "#3A2418", false)).join(""),
  // Bulir tegak, tidak punya kelopak bulat.
  lavender: () => [[0, -26, 5], [-5, -18, 5.500], [5, -16, 5.500], [-6, -7, 6], [6, -5, 6], [-6, 4, 6], [6, 6, 6], [0, 13, 5.500], [0, -10, 5]].map(([x, y, r]) => oval(x!, y!, r!, r! * 0.9, "#8C6BA8").replace('stroke-width="4"', 'stroke-width="3"')).join(""),
  // Kelopak putih panjang dan tipis, tengahnya kuning menyembul.
  daisy: () => kelopak(9, 4.500, 10, 12, C.susu) + oval(0, 0, 8, 7.500, C.kunyit),
  // Bunga kecil lima kelopak lancip.
  melati: () => [0, 72, 144, 216, 288].map((d) => `<path d="M0 0C-8 -6 -6 -15 0 -18C6 -15 8 -6 0 0z" transform="rotate(${d})" fill="${C.susu}" ${garis.replace('"4"', '"3.5"')}/>`).join("") + oval(0, 0, 3.500, 3.500, "#EBD58A", false),
};

/** Tangan yang memegang ada di (GENGGAM.x, GENGGAM.y). */
export const GENGGAM = { x: 40, y: 82 };
const TANGKAI: Record<Bunga, () => string> = {
  mawar: () => batang("M40 104Q38 74 40 44") + daun(38, 76, -58, 0.9) + daun(41, 66, 56, 0.8) + g(40, 28, KEPALA.mawar()),
  tulip: () => bentuk("M40 100C24 84 22 60 28 44C38 58 42 78 40 100z", DAUN) + batang("M40 104V44") + g(40, 27, KEPALA.tulip(), 0, 1.120),
  matahari: () => batang("M40 104Q42 78 40 50", 6) + daun(42, 80, 62, 1) + daun(38, 72, -60, 0.9) + g(40, 32, KEPALA.matahari()),
  lavender: () => batang("M40 104L24 48M40 104L40 40M40 104L56 48", 3) + g(23, 34, KEPALA.lavender(), -14, 0.720) + g(57, 34, KEPALA.lavender(), 14, 0.720) + g(40, 27, KEPALA.lavender(), 0, 0.900) + lin("M32 82H48", 6, C.permen),
  daisy: () => batang("M40 104Q36 74 28 46M40 96Q46 74 56 56", 4) + daun(41, 82, 64, 0.700) + g(56, 48, KEPALA.daisy(), 10, 0.700) + g(28, 28, KEPALA.daisy(), 0, 1),
  melati: () => batang("M40 104Q36 78 42 46M39 78L22 60M41 66L60 50", 4) + daun(39, 88, -66, 0.700) + daun(41, 78, 66, 0.700) + daun(40, 58, -62, 0.620) + g(20, 50, KEPALA.melati(), 10, 0.850) + g(61, 42, KEPALA.melati(), 30, 0.900) + g(41, 27, KEPALA.melati(), 0, 1.120),
  buket: () => `<g transform="translate(40 92) scale(.86) translate(-40 -92)">` + daun(18, 50, -52, 1.100) + daun(62, 50, 52, 1.100) + g(20, 40, KEPALA.tulip(), -24, 0.800) + g(60, 40, KEPALA.lavender(), 26, 0.900) + g(28, 20, KEPALA.daisy(), 0, 0.850) + g(56, 20, KEPALA.matahari(), 0, 0.620) + g(41, 38, KEPALA.mawar(), 0, 0.900) +
    bentuk("M10 48Q40 66 70 48L50 98Q40 104 30 98z", "#F3D9DF") + samar(lin("M24 58L36 92M56 58L44 92", 3, "#C2476B"), 0.5) + bentuk("M40 80L22 70V92zM40 80L58 70V92z", C.tomat) + oval(40, 80, 5, 6, C.kunyit) + "</g>",
};
/** Bunga yang dipegang. Semua kotaknya sama besar. */
export const gambarBunga = (b: Bunga): Gambar => ({ w: 80, h: 108, isi: TANGKAI[b]() });
export function gambarBarang(b: Barang): Gambar {
  if (b !== "minuman") return gambarBunga(b);
  const x = gelas();
  return { w: 80, h: 108, isi: g(GENGGAM.x - 21, GENGGAM.y - 42, x.isi, 0, 1.250) };
}
export const kunciBarang = (b: Barang) => `barang-${b}`;
/** Texture yang dibutuhkan untuk barang dan semua reaksinya. */
export const teksturBarang = (): Record<string, Gambar> => ({
  ...Object.fromEntries([...BUNGA, "minuman" as const].map((b) => [kunciBarang(b), gambarBarang(b)])),
  "kelopak-0": { w: 26, h: 20, isi: bentuk("M3 10Q8 1 22 5Q23 16 10 17Q4 16 3 10z", C.permen).replaceAll('"4"', '"2.500"') },
  "kelopak-1": { w: 26, h: 20, isi: bentuk("M3 10Q8 1 22 5Q23 16 10 17Q4 16 3 10z", C.tomat).replaceAll('"4"', '"2.500"') },
  "kelopak-2": { w: 26, h: 20, isi: bentuk("M3 10Q8 1 22 5Q23 16 10 17Q4 16 3 10z", C.susu).replaceAll('"4"', '"2.500"') },
  "hati-kecil": { w: 40, h: 38, isi: bentuk("M20 34C2 22 4 6 13 6Q18 6 20 12Q22 6 27 6C36 6 38 22 20 34z", C.tomat) },
  kilau: { w: 40, h: 40, isi: `<path d="M20 2L24 16L38 20L24 24L20 38L16 24L2 20L16 16z" fill="${C.kunyit}" stroke="${C.tinta}" stroke-width="3" stroke-linejoin="round"/>` },
  merona: { w: 40, h: 28, isi: `<ellipse cx="20" cy="14" rx="17" ry="11" fill="#F2557A" opacity=".75"/>` },
});

/** Ember bunga di atas gerobak. */
const ember = (x: number, y: number, warna: string, b: Exclude<Bunga, "buket">, tinggi: number, s: number) =>
  [[-15, 0, -12], [14, 2, 12], [0, -9, 0]].map(([dx, dy, d]) => lin(`M${x} ${y - 20}L${x + dx!} ${y - tinggi + dy!}`, 8) + lin(`M${x} ${y - 20}L${x + dx!} ${y - tinggi + dy!}`, 3, DAUN_TUA) + g(x + dx!, y - tinggi + dy!, KEPALA[b](), d, s)).join("") +
  bentuk(`M${x - 21} ${y - 30}H${x + 21}L${x + 16} ${y}H${x - 16}z`, warna) + kotak(x - 24, y - 35, 48, 10, 5, warna);

/** Letak lebah di atas gambar gerobak, dan garis lantainya. */
export const GEROBAK = { w: 236, h: 240, kaki: 226, lebah: { x: 186, y: 84 }, papan: { x: 60, y: 176 } };
export const gerobak = (): Gambar => {
  const belang = Array.from({ length: 8 }, (_, i) => { const x = 14 + i * 26; return bentuk(`M${x} 26H${x + 26}V54q-13 14 -26 0z`, i % 2 ? C.susu : C.permen); }).join("");
  return { w: GEROBAK.w, h: GEROBAK.h, isi: bayangan(118, 226, 104, 12) +
    // Tiang dan atap
    lin("M26 60V150M210 60V150", 12) + lin("M26 60V150M210 60V150", 5, KAYU) +
    ember(58, 132, "#7FB6C9", "tulip", 66, 0.720) + ember(150, 128, "#9FB4C0", "lavender", 66, 0.820) + ember(104, 134, C.kunyit, "mawar", 56, 0.720) +
    lin("M186 128V96", 9) + lin("M186 128V96", 4, DAUN_TUA) + g(186, 90, KEPALA.matahari(), 0, 0.950) +
    // Bak kayu
    bentuk("M12 128H224L214 188H22z", KAYU) + samar(lin("M20 148H216M24 168H212", 3, KAYU_TUA), 0.7) +
    ember(170, 150, C.tomat, "daisy", 42, 0.560) + g(92, 158, KEPALA.melati(), 8, 0.700) + g(112, 164, KEPALA.melati(), 30, 0.600) +
    kotak(8, 122, 220, 12, 6, KAYU_TUA) +
    lin("M216 140H232", 12) + lin("M216 140H232", 5, KAYU) +
    // Papan tulis kecil. Tulisannya dibuat Phaser.
    kotak(24, 152, 72, 48, 8, KAYU_TUA) + kotak(31, 159, 58, 34, 4, "#2F5D50", false) +
    // Dua roda
    [66, 172].map((x) => oval(x, 204, 22, 22, KAYU_TUA) + oval(x, 204, 13, 13, KAYU) + lin(`M${x - 12} 204H${x + 12}M${x} 192V216`, 3) + oval(x, 204, 4, 4, C.kunyit)).join("") +
    belang + kotak(8, 16, 220, 16, 8, "#D9607F") };
};

export type MoodLebah = "tidur" | "bangun" | "kerja";
/** Melati, lebah penjaga gerobak. Gendut, bercelemek, dan tidur di atas bunga matahari. */
export function lebah(m: MoodLebah): Gambar {
  const tidur = m === "tidur";
  const sayap = (x: number, d: number) => g(x, 28, `<ellipse cx="0" cy="-12" rx="10" ry="17" fill="#DFF1F3" ${garis}/>`, d);
  const mata = (x: number) => (tidur ? lin(`M${x - 5} 45q5 5 10 0`, 3.500) : oval(x, 44, 4, 5, C.tinta, false) + oval(x - 1, 42, 1.500, 1.500, C.susu, false));
  return { w: 92, h: 88, isi: sayap(30, tidur ? -62 : -28) + sayap(62, tidur ? 62 : 28) + lin("M36 24Q32 10 24 10M56 24Q60 10 68 10", 3.500) + oval(24, 10, 3.500, 3.500, C.tinta, false) + oval(68, 10, 3.500, 3.500, C.tinta, false) +
    oval(46, 50, 33, 29, C.kunyit) + samar(`<path d="M16 38Q12 50 16 62Q22 70 27 74Q19 52 25 28Q19 32 16 38zM76 38Q80 50 76 62Q70 70 65 74Q73 52 67 28Q73 32 76 38z" fill="${C.tinta}"/>`, 0.9) +
    // Celemek
    bentuk("M31 58H61Q64 72 56 78H36Q28 72 31 58z", C.susu) + lin("M31 58Q46 50 61 58", 3) + `<path d="M46 74C38 69 40 62 44 63Q46 63 46 66Q46 63 48 63C52 62 54 69 46 74z" fill="${C.tomat}"/>` +
    mata(36) + mata(56) + oval(29, 52, 5, 3.500, C.permen, false) + oval(63, 52, 5, 3.500, C.permen, false) + (tidur ? lin("M43 51q3 2 6 0", 3) : m === "kerja" ? oval(46, 52, 3, 3, "#7A2B2B", false) : lin("M41 50q5 5 10 0", 3)) +
    (m === "kerja" ? lin("M20 60L6 50M72 60L86 50", 9) + lin("M20 60L6 50M72 60L86 50", 3, C.kunyit) + g(8, 40, KEPALA.daisy(), -10, 0.520) : "") };
}
