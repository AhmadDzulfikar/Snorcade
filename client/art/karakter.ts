import type { Jenis, Look } from "../../shared/look";
import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "./svg";

export const WARNA = {
  kulit: ["#FFE0C7", "#F8CBA6", "#E8AE80", "#CC8A5B", "#A2653D", "#74452B"],
  rambut: ["#2B2430", "#4A2F27", "#7A4A2C", "#B5652D", "#E3B04B", "#C93A24", "#4F6470", "#F7A6B8"],
  kerudung: ["#FFF4DC", "#F7A6B8", "#8FD3B6", "#F6B73C", "#C93A24", "#4F6470", "#8C6BA8", "#35495E"],
  baju: ["#C93A24", "#FFFDF6", "#F6B73C", "#F7A6B8", "#FFF4DC", "#35607A", "#8FD3B6", "#8C6BA8"],
  bawahan: ["#35607A", "#4A3B52", "#F6B73C", "#C93A24", "#8FD3B6", "#8A5A44"],
  sepatu: ["#FFFDF6", "#C93A24", "#4A3B52", "#F6B73C"],
} as const;

const HATI = (x: number, y: number, s: number, f: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-10 -1 -7 -9 -2.500 -8Q-.5 -7.600 0 -5Q.5 -7.600 2.500 -8C7 -9 10 -1 0 6z" fill="${f}"/>`;
const BINTANG = (x: number, y: number, f: string) => `<path transform="translate(${x} ${y})" d="M0 -8l2.400 5l5.600.700l-4.100 3.800l1.100 5.500l-5 -2.700l-5 2.700l1.100 -5.500l-4.100 -3.800l5.600 -.700z" fill="${f}"/>`;
const samar = (isi: string, o = 0.35) => `<g opacity="${o}">${isi}</g>`;
/** Hiasan harus tetap kelihatan di baju terang maupun gelap. */
const kontras = (warna: string) => (["#FFFDF6", "#FFF4DC", "#F6B73C", "#F7A6B8", "#8FD3B6"].includes(warna) ? C.tomat : C.krem);

type Hias = (w: string, v: Pandang) => string;
const kawung: Hias = (w) => {
  const k = w === "#C93A24" || w === "#35607A" || w === "#8C6BA8" ? C.krem : "#8A5A33";
  let isi = "";
  for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
    const cx = 36 + x * 13 + (y % 2) * 6.5;
    const cy = 91 + y * 12;
    isi += [45, 135].map((d) => `<ellipse cx="${cx}" cy="${cy}" rx="6.500" ry="2.600" transform="rotate(${d} ${cx} ${cy})" fill="${k}"/>`).join("") + `<circle cx="${cx}" cy="${cy}" r="1.300" fill="${C.tinta}"/>`;
  }
  return isi;
};
const kancing = (x: number, warna: string) => [103, 112, 121].map((y) => `<circle cx="${x}" cy="${y}" r="2" fill="${warna}"/>`).join("");
const hoodie: Hias = (_w, v) => (v === "belakang" ? `<path d="M42 86Q60 112 78 86z" fill="${C.tinta}" opacity=".22"/>` + samar(lin("M42 88Q60 112 78 88", 3), 0.8)
  : lin("M54 94v11M66 94v11", 3, C.susu) + samar(`<path d="M46 113H74L78 128H42z" fill="${C.tinta}"/>`, 0.2) + samar(lin("M46 113H74", 3), 0.7));
const terbuka = (dalam: string): Hias => (_w, v) => (v === "belakang" ? samar(lin("M36 119H84", 3), 0.7)
  : v === "samping" ? `<path d="M74 86H90V130H78z" fill="${dalam}"/>` + lin("M74 88L78 128", 3) : `<path d="M50 86H70L67 130H53z" fill="${dalam}"/>` + lin("M50 88L53 128M70 88L67 128", 3));

const BAJU: Record<Jenis, Hias[]> = {
  cowok: [
    (w, v) => samar(lin("M50 90Q60 97 70 90", 3), 0.6) + (v === "depan" ? BINTANG(60, 109, kontras(w)) : ""),
    (w, v) => (v === "belakang" ? samar(lin("M38 96H82", 3), 0.6)
      : `<path d="M46 86L60 101L52 105L42 92zM74 86L60 101L68 105L78 92z" fill="${C.susu}"/>` + samar(lin("M46 90L53 105L60 100L67 105L74 90M60 101V128", 2.500), 0.9) + kancing(v === "samping" ? 72 : 64, w === "#FFFDF6" ? C.tinta : C.susu)),
    hoodie,
    (w, v) => terbuka(C.susu)(w, v) + `<path d="M34 119H${v === "depan" ? 53 : 86}V132H34zM67 119H86V132H67z" fill="${C.tinta}" opacity=".3"/>`,
    kawung,
  ],
  cewek: [
    (w, v) => samar(lin("M50 90Q60 97 70 90", 3), 0.6) + (v === "depan" ? HATI(60, 110, 1.100, kontras(w)) : ""),
    (_w, v) => (v === "belakang" ? kancing(60, C.susu) : `<path d="M44 86Q46 102 60 98Q74 102 76 86z" fill="${C.susu}"/>` + samar(lin("M44 90Q48 103 60 98Q72 103 76 90", 2.500), 0.9) + `<path d="M60 100L50 95V107zM60 100L70 95V107z" fill="${C.tomat}"/>`),
    hoodie,
    (w, v) => terbuka(C.krem)(w, v) + (v === "depan" ? kancing(74, C.kunyit) : ""),
    (w, v) => (v === "depan" ? [[46, 97], [60, 95], [74, 97]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.200" fill="${kontras(w)}"/>`).join("") : "") + `<path d="M34 109H86V116H34z" fill="${kontras(w)}"/>`,
    kawung,
  ],
};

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

/** Rambut cowok. Tiap gaya punya siluet berbeda dari depan, samping, dan belakang. */
function rambutCowok(look: Look, v: Pandang) {
  const w = WARNA.rambut[look.warnaRambut]!;
  const i = v === "depan" ? 0 : v === "samping" ? 1 : 2;
  const bul = (titik: number[][], r: number) => titik.map(([x, y]) => oval(x!, y!, r, r, w)).join("");
  const polos = (d: string) => `<path d="${d}" fill="${w}"/>`;
  const cukur = (d: string) => `<path d="${d}" fill="${w}" opacity=".5"/>` + lin(d, 3);
  let belakang = "";
  let depan = "";
  switch (look.rambut) {
    case 0: // cepak
      depan = bentuk(["M25 54C22 18 98 18 95 54Q90 43 60 41Q30 43 25 54z", "M25 60C20 18 96 16 96 48Q80 39 64 43Q54 48 51 62Q38 70 28 69Q24 66 25 60z", "M25 58C20 16 100 16 95 58Q92 69 60 71Q28 69 25 58z"][i]!, w) +
        samar(lin(["M42 30v3M54 27v3M66 27v3M78 30v3M48 36v2M60 34v2M72 36v2", "M40 34v3M52 29v3M66 27v3M36 48v3M46 42v3", "M42 30v3M60 26v3M78 30v3M36 46v3M52 42v3M68 42v3M84 46v3M44 59v3M60 58v3M76 59v3"][i]!, 2.500, C.susu), 0.35);
      break;
    case 1: // belah tengah
      depan = bentuk(["M60 21C28 8 10 34 20 70Q32 66 35 52Q50 46 60 27Q70 46 85 52Q88 66 100 70C110 34 92 8 60 21z", "M21 64C12 12 98 4 100 58Q90 64 86 56Q82 42 68 34Q66 58 54 64Q52 80 34 84Q19 80 21 64z", "M21 62C12 8 108 8 99 62Q102 84 86 88Q72 78 60 90Q48 78 34 88Q18 84 21 62z"][i]!, w) + (i === 1 ? "" : lin("M60 18V" + (i === 2 ? 52 : 27), 3));
      break;
    case 2: // keriting
      belakang = i === 2 ? "" : bul(i === 0 ? [[24, 40], [20, 54], [96, 40], [100, 54]] : [[26, 34], [18, 48], [20, 62], [30, 72]], 12);
      depan = i === 2
        ? bul([[24, 40], [18, 54], [96, 40], [102, 54], [26, 68], [94, 68], [40, 76], [60, 79], [80, 76], [38, 24], [60, 18], [82, 24]], 12) + polos("M30 22H90L98 40V70H24V40z") + samar(lin("M36 40q6 -7 12 0M66 34q6 -7 12 0M48 56q6 -7 12 0M74 56q6 -7 12 0", 3), 0.6)
        : bul(i === 0 ? [[32, 32], [44, 23], [60, 19], [76, 23], [88, 32]] : [[34, 28], [48, 21], [64, 18], [80, 22], [92, 32]], 13) + polos(i === 0 ? "M30 34Q60 14 90 34L88 42Q60 32 32 42z" : "M26 44Q44 14 92 30L90 40Q68 34 54 46Q50 66 34 72Q24 66 26 44z") + samar(lin("M42 28q6 -7 12 0M66 28q6 -7 12 0", 3), 0.6);
      break;
    case 3: // gondrong
      if (i !== 2) belakang = bentuk(i === 0 ? "M18 54C12 12 108 12 102 54L107 104Q99 100 94 109Q60 118 26 109Q21 100 13 104z" : "M20 54C14 14 80 10 70 54L62 104Q44 116 12 104Q18 80 20 54z", w);
      depan = i === 2 ? bentuk("M20 58C12 8 108 8 100 58L107 104Q99 100 94 109Q60 120 26 109Q21 100 13 104z", w) + samar(lin("M42 40Q38 74 40 104M60 34V108M78 40Q82 74 80 104", 3), 0.55)
        : bentuk(i === 0 ? "M22 64C14 12 106 12 98 64Q96 46 84 38Q66 52 40 44Q27 50 22 64z" : "M22 58C16 10 100 8 98 52Q88 42 72 41Q58 46 56 62Q56 80 46 88Q26 86 22 58z", w);
      break;
    case 4: // undercut
      depan = (i === 0 ? cukur("M23 60C22 42 28 32 38 28L37 46Q28 50 23 60z") + cukur("M97 60C98 42 92 32 82 28L83 46Q92 50 97 60z") : i === 1 ? cukur("M24 62C20 32 44 24 66 28L58 46Q50 52 50 64Q38 73 28 71z") : cukur("M24 56C22 34 98 34 96 56Q94 74 60 76Q26 74 24 56z")) +
        bentuk(["M29 43C18 12 62 -2 76 9Q98 4 100 24Q100 36 91 43L83 35L75 43L66 35L57 44L48 36L39 45z", "M30 40C22 10 78 -6 88 8Q108 8 110 28Q108 40 97 42L88 34L78 42L68 33L56 42L44 34z", "M29 44C22 4 98 4 91 44Q60 56 29 44z"][i]!, w) + samar(lin(["M46 34Q62 16 86 20", "M46 28Q70 10 96 22", "M46 42V26M60 46V22M74 42V26"][i]!, 3), 0.55);
      break;
    case 5: // poni
      depan = bentuk(["M19 68C8 6 112 6 101 68Q95 68 93 56L78 52L74 57L60 53L46 57L42 52L27 56Q25 68 19 68z", "M19 72C8 6 106 2 101 56L88 52L82 57L66 54Q62 72 54 76Q36 84 21 78z", "M19 64C8 6 112 6 101 64Q103 80 97 84L84 79L72 85L60 80L48 85L36 79L23 84Q17 80 19 64z"][i]!, w);
      break;
    case 6: // jabrik
      depan = bentuk(["M23 60L14 44L26 40L20 22L38 26L42 8L56 20L70 6L76 22L94 16L92 34L108 38L97 60L88 44L78 54L68 42L56 55L46 42L34 54z", "M23 70L12 52L24 46L12 30L32 30L34 10L50 20L64 4L72 20L92 12L92 30L108 34L97 56Q88 44 72 44L62 56L50 46L46 74z",
        "M25 62L12 48L25 42L17 22L37 27L42 7L56 21L70 5L77 23L97 15L93 36L109 42L95 62L93 80L82 72L74 88L64 75L53 89L45 74L34 84L32 70z"][i]!, w);
      break;
    default: // ikal pendek
      depan = bentuk(["M21 60C12 12 108 12 99 60Q95 48 87 52Q80 40 73 51Q62 40 53 51Q44 40 36 52Q27 47 21 60z", "M21 62C12 10 104 6 99 52Q90 42 82 50Q72 40 64 50Q56 52 55 64Q52 76 44 74Q38 86 28 78Q18 74 21 62z",
        "M21 58C12 8 108 8 99 58Q106 74 93 77Q86 89 76 80Q68 91 60 80Q52 91 44 80Q34 89 27 77Q14 74 21 58z"][i]!, w) +
        samar(lin(i === 2 ? "M34 38q8 -11 15 0q-1 9 -9 5M64 32q9 -11 16 0q-1 9 -9 5M46 60q8 -11 15 0q-1 9 -9 5M74 58q8 -9 13 0" : "M34 38q8 -11 15 0q-1 9 -9 5M62 35q9 -11 16 0q-1 9 -9 5", 3), 0.65);
  }
  return { belakang, depan };
}

/** Rambut cewek. */
function rambutCewek(look: Look, v: Pandang) {
  const w = WARNA.rambut[look.warnaRambut]!;
  const g = look.rambut;
  const s = v === "samping";
  let belakang = "";
  let depan = "";
  const bul = (x: number, y: number, r: number) => oval(x, y, r, r, w);

  if (g === 1) belakang = bentuk("M20 54C18 16 102 16 100 54L104 112Q60 128 16 112z", w);
  if (g === 0) belakang = bentuk("M20 54C18 18 102 18 100 54L101 88Q60 98 19 88z", w);
  if (g === 2) belakang = [[24, 40], [20, 58], [26, 76], [96, 40], [100, 58], [94, 76]].map(([x, y]) => bul(x!, y!, 14)).join("");
  if (g === 3) belakang = s ? bentuk("M26 40C-4 34 -4 78 10 92Q24 80 28 56z", w) : v === "depan" ? bentuk("M88 26C116 14 122 52 108 74Q96 64 92 44z", w) : "";
  if (g === 4) belakang = bul(30, 22, 15) + bul(90, 22, 15);
  if (g === 5 && v !== "belakang") belakang = kepang(w, s);

  const ombak = "M20 54C12 8 108 8 100 54Q113 68 102 80Q115 93 103 104Q105 121 86 116Q60 125 34 116Q15 121 17 104Q5 93 18 80Q7 68 20 54z";
  if (g === 6) belakang = bentuk(s ? "M20 54C12 12 84 10 74 54Q82 74 72 84Q80 98 66 108Q50 122 26 114Q6 116 12 98Q2 88 14 76Q6 64 20 54z" : ombak, w);
  if (g === 7) belakang = oval(s ? 44 : 60, 9, 19, 16, w) + oval(s ? 48 : 60, 22, 10, 4, C.permen);

  if (v === "belakang") {
    depan = bentuk("M23 60C18 12 102 12 97 60Q96 88 60 90Q24 88 23 60z", w);
    if (g === 1) depan = bentuk("M20 58C16 12 104 12 100 58L104 112Q60 128 16 112z", w);
    if (g === 0) depan = bentuk("M20 58C16 12 104 12 100 58L101 90Q60 100 19 90z", w);
    if (g === 3) depan += bentuk("M50 34Q60 26 70 34Q82 74 60 104Q38 74 50 34z", w) + lin("M50 38h20", 6, C.tomat);
    if (g === 4) depan += lin("M60 24v60", 3);
    if (g === 5) depan += kepang(w, false);
    if (g === 6) depan = bentuk(ombak, w) + samar(lin("M44 42Q34 62 44 78T42 106M60 36Q52 60 62 78T60 110M78 42Q88 62 78 78T80 106", 3), 0.55);
    if (g === 7) depan += samar(lin("M36 74Q46 40 60 26M84 74Q74 40 60 26", 3), 0.55);
    return { belakang, depan };
  }
  // Rambut depan: tutup kepala dengan garis poni yang berbeda.
  const poni = [
    "L93 54Q60 46 27 54L23 60",
    "Q94 44 62 36Q28 42 23 60",
    "Q94 46 82 48Q74 38 64 48Q54 38 44 48Q34 42 23 60",
    "Q92 40 72 38Q44 46 23 60",
    "Q94 44 60 38Q26 44 23 60",
    "Q94 42 60 34Q26 42 23 60",
    "Q95 44 76 34Q66 48 23 60",
    "Q94 40 60 33Q26 40 23 60",
  ][g]!;
  depan = bentuk(`M23 60C18 12 102 12 97 60${poni}z`, w);
  if (s) depan = bentuk("M23 58C18 12 100 10 98 54Q90 42 70 42Q58 44 54 58Q52 78 38 84Q22 78 23 58z", w);
  if (g === 2) depan += [[34, 30], [50, 22], [68, 21], [86, 30]].map(([x, y]) => bul(x!, y!, 12)).join("") + `<path d="M34 34Q60 20 88 34L84 42Q60 32 38 42z" fill="${w}"/>`;
  if (g === 0 && s) depan += bentuk("M24 56Q20 80 26 90Q44 94 48 84Q52 66 50 54z", w);
  if (g === 3 && s) depan += oval(27, 46, 5, 7, C.tomat);
  return { belakang, depan };
}
const kepang = (w: string, s: boolean) => (s ? [26] : [20, 100]).map((x) =>
  oval(x, 78, 9, 9, w) + oval(x, 92, 8, 8, w) + oval(x, 105, 7, 7, w) + oval(x, 99, 5, 3, C.tomat)).join("");

function kepalaKerudung(look: Look, v: Pandang) {
  const w = WARNA.kerudung[look.warnaKerudung]!;
  const g = look.kerudung;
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
  const cowok = look.jenis === "cowok";
  const blush = !cowok && look.aksen;
  const pipi = (x: number) => oval(x, 74, blush ? 9 : 6.500, blush ? 6 : 4.500, blush ? "#F2708A" : "#F58FA0", false).replace("/>", ` opacity="${cowok ? 0.45 : 0.8}"/>`);
  const alis = cowok ? lin(`M${xa - 7} 50q7 -4 14 0M${xb - 7} 50q7 -4 14 0`, 5) : "";
  const bulu = cowok || p.senang || look.mata === 2 ? "" : [[xa, -1], [xb, 1]].map(([x, d]) => lin(`M${x! + 5 * d!} ${p.merem ? 62 : 57}l${5 * d!} ${p.merem ? 3 : -3}`, 2.500)).join("");
  const kumis = cowok && look.aksen ? lin(`M${mx - 9} 71q5 -4 9 -1q4 -3 9 1`, 3.500, "#3A2A26") : "";
  const kaca = look.kacamata
    ? [xa, xb].map((x) => `<circle cx="${x}" cy="${y}" r="11.500" fill="${C.susu}" fill-opacity=".35" stroke="${C.tinta}" stroke-width="3.500"/>`).join("") + lin(`M${xa + 11} ${y}h${xb - xa - 22}`, 3.500) + (v === "samping" ? lin("M54 62l-16 -2", 3.500) : "")
    : "";
  return pipi(xa - 10 + (v === "samping" ? 2 : 0)) + (v === "samping" ? "" : pipi(xb + 10)) + mata(xa, -1) + mata(xb, 1) + bulu + alis + mulut + kumis + kaca;
}

/** Satu karakter 120x160, telapak kaki di (60, 150). Lapisannya ditumpuk dari belakang ke depan. */
export function lapisKarakter(look: Look, v: Pandang = "depan", p: Pose = {}): string {
  const kulit = WARNA.kulit[look.kulit]!;
  const celana = WARNA.bawahan[look.warnaBawahan]!;
  const sepatu = WARNA.sepatu[look.sepatu]!;
  const warnaBaju = WARNA.baju[look.warnaBaju]!;
  const cowok = look.jenis === "cowok";
  const dress = !cowok && look.baju === 4;
  const rok = dress || (!cowok && look.bawahan >= 1);
  const panjang = !dress && look.bawahan === 0;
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
    ? dress ? bentuk("M42 112H78L90 136Q60 145 30 136z", warnaBaju) : bentuk(look.bawahan === 1 ? "M42 114H78L87 141Q60 148 33 141z" : "M42 114H78L88 130Q60 138 32 130z", celana)
    : panjang ? "" : bentuk("M39 114H81L80 131H63L60 125L57 131H40z", celana);
  const klip = `b${v[0]}`;
  // Bahu cowok sedikit lebih lebar, pinggang cewek sedikit lebih ramping.
  const torso = cowok ? "M42 88H78Q87 97 86 125Q60 132 34 125Q33 97 42 88z" : "M45 88H75Q83 97 80 109Q85 118 84 125Q60 131 36 125Q35 118 40 109Q37 97 45 88z";
  const badan = `<clipPath id="${klip}"><path d="${torso}"/></clipPath><path d="${torso}" fill="${warnaBaju}"/>` +
    `<g clip-path="url(#${klip})">${BAJU[look.jenis][look.baju]!(warnaBaju, v)}</g><path d="${torso}" fill="none" ${garis}/>`;
  const tgn = p.tangan ?? DIAM;
  const lengan = (bx: number, [dx, dy]: [number, number]) => {
    const d = `M${bx} 98L${bx + dx * 0.75} ${98 + dy * 0.75}`;
    return `<circle cx="${bx + dx}" cy="${98 + dy}" r="7" fill="${kulit}" ${garis}/>` + lin(d, 17) + lin(d, 9, warnaBaju);
  };
  const lenganKiri = lengan(s ? 60 : cowok ? 38 : 41, tgn[0]);
  const lenganKanan = lengan(s ? 60 : cowok ? 82 : 79, tgn[1]);
  const tas = look.tas ? (v === "belakang" ? lin("M78 92L44 116", 5, "#8A5A44") : lin("M42 92L76 116", 5, "#8A5A44") + kotak(68, 110, 22, 18, 6, "#D98F2B") + lin("M72 117h14", 3)) : "";

  const kepalaDasar = (s ? oval(40, 66, 7, 8, kulit) : oval(23, 64, 7, 8, kulit) + oval(97, 64, 7, 8, kulit)) + oval(60, 58, 37, 34, kulit);
  let belakang = "";
  let kepala: string;
  let dada = "";
  if (look.kepala === "kerudung" && !cowok) {
    const hj = kepalaKerudung(look, v);
    dada = hj.dada;
    kepala = hj.kepala + (v === "belakang" ? lin("M40 34Q60 26 80 34", 3).replace("/>", ' opacity=".45"/>') : oval(s ? 74 : 60, 63, s ? 25 : 30, 25, kulit)) + wajah(look, v, p);
  } else {
    const r = (cowok ? rambutCowok : rambutCewek)(look, v);
    belakang = r.belakang;
    const telinga = s ? oval(44, 66, 6, 7, kulit) : "";
    kepala = kepalaDasar + wajah(look, v, p) + r.depan + telinga;
  }
  const topi = look.topi ? bentuk("M22 42C22 0 98 0 98 42Q60 30 22 42z", C.tomat) + oval(60, 11, 5, 4, C.kunyit) +
    (v === "belakang" ? "" : bentuk(s ? "M60 36Q100 26 118 44Q92 48 62 44z" : "M28 40Q60 24 92 40Q98 52 60 45T28 40z", "#A92D1A")) : "";
  const bando = look.bando ? bentuk("M24 30L20 -2L48 12z", C.permen) + bentuk("M96 30L100 -2L72 12z", C.permen) + lin("M22 40Q60 4 98 40", 9) + lin("M22 40Q60 4 98 40", 3, C.permen) : "";

  const peci = look.peci ? bentuk("M26 38Q28 10 35 7Q60 0 85 7Q92 10 94 38Q60 26 26 38z", "#222B38") + samar(lin("M36 14Q60 7 84 14", 3, C.susu), 0.4) : "";
  const cup = (x: number) => kotak(x - 8, 50, 16, 26, 8, C.kunyit) + samar(lin(`M${x} 57v12`, 3), 0.6);
  const headphone = look.headphone ? lin("M22 56C16 4 104 4 98 56", 12) + lin("M22 56C16 4 104 4 98 56", 5, C.tomat) + (s ? cup(46) : cup(20) + cup(100)) : "";
  const pita = look.pita ? `<g transform="translate(${s ? 44 : v === "belakang" ? 34 : 86} 20) rotate(${v === "belakang" ? -14 : 14})">${bentuk("M0 0L-17 -11Q-21 0 -17 11zM0 0L17 -11Q21 0 17 11z", C.tomat)}${oval(0, 0, 5, 6, C.kunyit)}</g>` : "";
  const atas = `<g transform="translate(0 ${-naik})">`;
  const isiAtas = v === "belakang"
    ? lenganKiri + lenganKanan + badan + dada + tas + belakang + kepala
    : belakang + (s ? lenganKanan : "") + badan + (s ? lenganKiri : lenganKiri + lenganKanan) + tas + dada + kepala;
  return `${kakiKaki}${atas}${bawahan}${isiAtas}${topi}${peci}${headphone}${bando}${pita}</g>`;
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
/** Koin bergambar muka karakter. */
export function koin(look: Look): Gambar {
  return { w: 100, h: 100, isi: `<circle cx="50" cy="50" r="46" fill="${C.kunyit}" ${garis}/><clipPath id="koin"><circle cx="50" cy="50" r="36"/></clipPath><circle cx="50" cy="50" r="37" fill="${C.krem}" stroke="#C98A1E" stroke-width="3"/>` +
    `<g clip-path="url(#koin)"><g transform="translate(7 5) scale(.72)">${lapisKarakter(look)}</g></g>` };
}
