import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../client/art/svg";
import { lapisKarakter, type Pose } from "../../client/art/karakter";
import { type Jenis, lookAcak } from "../../shared/look";

/** Alat gambar untuk ilustrasi puzzle. Titik nol tiap benda ada di tengah alasnya. */
export type R = () => number;
export const acak = (n: number): R => () => (n = (n * 16807) % 2147483647) / 2147483647;
export const g = (x: number, y: number, isi: string, putar = 0, s = 1, sy = s) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${putar ? ` rotate(${putar.toFixed(1)})` : ""}${s !== 1 || sy !== 1 ? ` scale(${s.toFixed(3)} ${sy.toFixed(3)})` : ""}">${isi}</g>`;
export const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
export const ambil = <T>(r: R, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
export const antara = (r: R, a: number, b: number) => a + r() * (b - a);
export const teks = (x: number, y: number, isi: string, besar: number, warna: string = C.tinta, tepi: string | null = null, putar = 0) => `<text x="${x}" y="${y}" font-family="Lilita One" font-size="${besar}" text-anchor="middle" fill="${warna}"${tepi ? ` stroke="${tepi}" stroke-width="${besar * 0.16}" paint-order="stroke" stroke-linejoin="round"` : ""}${putar ? ` transform="rotate(${putar} ${x} ${y})"` : ""}>${isi}</text>`;
let nomor = 0;
/** Taruh gambar yang sudah ada. `kaki` adalah garis alasnya. ID di dalamnya dibuat unik. */
export function taruh(x: number, y: number, b: Gambar, kaki: number, s = 1, balik = false, putar = 0): string {
  const a = `i${nomor++}-`;
  const isi = b.isi.replaceAll('id="', `id="${a}`).replaceAll("url(#", `url(#${a}`);
  return g(x, y, `<g transform="${balik ? "scale(-1 1) " : ""}translate(${-b.w / 2} ${-kaki})">${isi}</g>`, putar, s);
}
const POSE: Pose[] = [{}, { senang: true, kaki: [5, 5], tangan: [[-19, -19], [19, -19]] }, { senang: true, tangan: [[-9, 25], [18, -22]] }, { senang: true, tangan: [[-18, -22], [9, 25]] }, { kaki: [7, 0], tangan: [[-12, 20], [7, 26]] }, { senang: true, tangan: [[-22, 4], [22, 4]] }];
/** Orang acak. Kakinya di titik nol, tingginya sekitar 150. */
export function orang(r: R, pose = Math.floor(r() * POSE.length), belakang = false, jenis: Jenis = r() < 0.5 ? "cowok" : "cewek"): string {
  const look = lookAcak(jenis, r);
  if (jenis === "cewek" && r() < 0.45) look.kepala = "kerudung";
  return `<ellipse cx="0" cy="0" rx="32" ry="8" fill="${C.tinta}" opacity=".28"/><g transform="translate(-60 -150)">${lapisKarakter(look, belakang ? "belakang" : "depan", POSE[pose])}</g>`;
}
export const W = [C.tomat, C.kunyit, C.mint, C.permen, "#7CC4E0", "#35607A", "#8C6BA8", "#F08A3C", "#5FB597", "#D9607F", "#FFE3A1", "#B9CF6E"] as const;
export const bintang = (n: number, a: number, b: number, warna: string, tepi = true) => { let d = ""; for (let i = 0; i < n * 2; i++) { const s = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const k = i % 2 ? b : a; d += `${i ? "L" : "M"}${(Math.cos(s) * k).toFixed(1)} ${(Math.sin(s) * k).toFixed(1)}`; } return tepi ? bentuk(`${d}z`, warna) : `<path d="${d}z" fill="${warna}"/>`; };
const mata = (x: number, y: number, r = 3.5) => oval(x, y, r, r * 1.15, C.tinta, false);
const senyum = (x: number, y: number, l = 7) => lin(`M${x - l} ${y}q${l} ${l * 0.8} ${l * 2} 0`, 3);
const pipi = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4" fill="#E98BA0" opacity=".8"/>`;
const roda = (x: number, y: number, r: number, w: string = C.kunyit) => oval(x, y, r, r, "#33414A") + oval(x, y, r * 0.45, r * 0.45, w);
const ulang = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");

type Mainan = (a: string, b: string, c: string, r: R) => string;
const boneka = (badan: string, muka: string, telinga: string) => telinga + bentuk("M-34 0Q-46 -44 0 -50Q46 -44 34 0Q0 8 -34 0z", badan) + oval(-32, -28, 10, 15, badan) + oval(32, -28, 10, 15, badan) + oval(0, -74, 32, 28, badan) + oval(0, -18, 18, 15, muka) + oval(0, -66, 13, 10, muka) + mata(-12, -80) + mata(12, -80) + oval(0, -70, 4, 3, C.tinta, false) + oval(-20, -1, 13, 8, badan) + oval(20, -1, 13, 8, badan);
export const MAINAN: Mainan[] = [
  // Boneka
  (a, _b, c) => boneka(a, C.krem, oval(-26, -96, 12, 12, a) + oval(26, -96, 12, 12, a)) + bentuk("M-14 -48L0 -42L14 -48V-34L0 -40L-14 -34z", c),
  (a, _b, c) => boneka(a, C.susu, oval(-13, -118, 9, 26, a) + oval(13, -118, 9, 26, a) + oval(-13, -116, 4, 17, C.permen, false) + oval(13, -116, 4, 17, C.permen, false)) + oval(0, -44, 7, 7, c),
  (a, b) => boneka(a, C.krem, bentuk("M-32 -84L-28 -116L-6 -98z", a) + bentuk("M32 -84L28 -116L6 -98z", a)) + lin("M-18 -66L-34 -70M-18 -62L-34 -60M18 -66L34 -70M18 -62L34 -60", 2.5) + lin("M-18 -46H18", 7, b),
  (a) => bentuk("M-32 0Q-44 -90 0 -96Q44 -90 32 0Q0 9 -32 0z", "#33414A") + bentuk("M-20 0Q-28 -70 0 -72Q28 -70 20 0Q0 6 -20 0z", C.susu) + mata(-10, -72) + mata(10, -72) + bentuk("M-7 -62H7L0 -52z", C.kunyit) + bentuk("M-34 -44Q0 -34 34 -44V-32Q0 -22 -34 -32z", a) + oval(-14, 1, 12, 6, C.kunyit) + oval(14, 1, 12, 6, C.kunyit),
  (a, _b, c) => bentuk("M-50 -20Q-52 -62 -6 -62Q36 -60 40 -26L56 -44Q64 -34 52 -20L40 -8Q20 4 -20 2Q-48 0 -50 -20z", a) + bentuk("M-50 -20Q-20 -8 36 -14Q18 4 -20 2Q-46 0 -50 -20z", C.susu) + mata(-28, -34) + lin("M-10 -66q-10 -18 -20 -12M-10 -66q8 -18 20 -12", 4, "#7CC4E0") + oval(-10, -66, 3, 3, c),
  (a, _b, c) => bentuk("M-20 0V-30Q-46 -34 -52 -6Q-60 -50 -20 -56L-6 -84Q-4 -108 22 -106Q48 -104 46 -84Q44 -72 22 -74L24 -40L20 0H8V-20H-8V0z", a) + mata(22, -94) + lin("M34 -84q6 2 10 -2", 3) + [[-14, -62], [-22, -50], [-4, -78], [-34, -46]].map(([x, y]) => g(x!, y!, bentuk("M-6 4L0 -8L6 4z", c), -40)).join(""),
  (a, b, c) => kotak(-26, -92, 52, 40, 8, a) + kotak(-20, -84, 40, 18, 5, "#10242E") + oval(-9, -75, 5, 5, c, false) + oval(9, -75, 5, 5, c, false) + lin("M0 -92V-106", 4) + oval(0, -108, 5, 5, C.tomat) + kotak(-30, -50, 60, 38, 6, b) + kotak(-14, -42, 28, 16, 3, C.krem) + lin("M-32 -42L-48 -24M32 -42L48 -58", 8) + kotak(-24, -12, 16, 12, 3, a) + kotak(8, -12, 16, 12, 3, a) + lin("M-12 -60h4M-2 -60h4M8 -60h4", 3),
  (a, b) => bentuk("M-18 -20L-36 0V-34z", b) + bentuk("M18 -20L36 0V-34z", b) + bentuk("M-20 -8Q-26 -88 0 -122Q26 -88 20 -8z", C.susu) + bentuk("M-14 -90Q-8 -110 0 -122Q8 -110 14 -90z", a) + oval(0, -64, 11, 11, "#7CC4E0") + kotak(-15, -12, 30, 9, 3, a) + bentuk("M-9 -3Q0 16 9 -3z", C.kunyit),
  // Kendaraan
  (a, _b, c) => bentuk("M-54 -12V-34Q-52 -40 -36 -42L-22 -62H18L34 -42Q54 -40 54 -28V-12z", a) + bentuk("M-28 -42L-18 -56H-2V-42z", C.krem) + bentuk("M4 -42V-56H15L26 -42z", C.krem) + roda(-30, -10, 14, c) + roda(30, -10, 14, c) + oval(50, -26, 4, 5, C.kunyit),
  (a, b, c) => kotak(-56, -62, 70, 48, 5, b) + lin("M-42 -56V-22M-22 -56V-22M-2 -56V-22", 3) + bentuk("M18 -14V-50H40L54 -32V-14z", a) + bentuk("M26 -32V-44H38L46 -32z", "#7CC4E0") + roda(-38, -8, 12, c) + roda(-10, -8, 12, c) + roda(36, -8, 12, c),
  (a, b, c) => kotak(-58, -56, 34, 40, 4, a) + kotak(-52, -50, 22, 16, 3, "#7CC4E0") + kotak(-24, -44, 62, 28, 8, b) + kotak(16, -64, 14, 22, 3, a) + bentuk("M10 -64H36L30 -74H16z", c) + bentuk("M38 -16L58 -10V-4H38z", c) + roda(-44, -10, 12) + roda(-8, -8, 10) + roda(18, -8, 10) + lin("M-44 -10H18", 4, C.susu),
  (a, b) => bentuk("M-60 -34Q-20 -56 40 -46Q62 -40 58 -30Q40 -16 -20 -18Q-52 -20 -60 -34z", a) + bentuk("M-10 -34L-26 0H-4L20 -32z", b) + bentuk("M-54 -36L-66 -64H-50L-36 -42z", b) + ulang(3, (i) => oval(6 + i * 14, -36, 4, 4, "#CDEBF2")) + lin("M62 -52V-14", 5, C.kunyit),
  (a, b, c) => bentuk("M-52 -30H54L36 -2H-36z", a) + kotak(-26, -52, 40, 22, 4, C.susu) + oval(-14, -41, 5, 5, "#7CC4E0") + oval(3, -41, 5, 5, "#7CC4E0") + kotak(-14, -74, 15, 22, 3, b) + oval(-4, -88, 9, 7, C.krem) + lin("M34 -30V-66", 4) + bentuk("M34 -66L54 -57L34 -48z", c),
  (a, b) => bentuk("M-40 -86A40 42 0 0 1 40 -86Q36 -52 12 -36H-12Q-36 -52 -40 -86z", a) + bentuk("M-14 -126Q-24 -80 -6 -36H6Q24 -80 14 -126Q0 -130 -14 -126z", b) + lin("M-12 -36L-10 -20M12 -36L10 -20", 3) + kotak(-13, -20, 26, 20, 4, "#C98A4B"),
  // Musik dan bunyi
  (a, b) => bentuk("M-40 -46V-10Q0 10 40 -10V-46z", a) + oval(0, -46, 40, 13, C.krem) + lin("M-38 -36L-20 -4L0 -30L20 -4L38 -36", 4, b) + lin("M-30 -86L6 -50M34 -82L-4 -52", 6) + lin("M-30 -86L6 -50M34 -82L-4 -52", 2.5, "#C98A4B") + oval(-31, -87, 5, 5, C.susu) + oval(35, -83, 5, 5, C.susu),
  (a, b) => g(0, -4, oval(-4, -26, 30, 26, a) + oval(6, -62, 21, 19, a) + oval(0, -36, 10, 10, "#5B3820") + kotak(4, -128, 10, 76, 3, "#8A5A33") + kotak(-1, -144, 20, 22, 5, b) + lin("M6 -122V-24M11 -122V-24", 1.6, C.susu), 14),
  (a, b, c) => kotak(-56, -12, 112, 12, 4, "#C98A4B") + [a, b, c, C.kunyit, C.mint, C.permen].map((w, i) => kotak(-52 + i * 17.5, -44 + i * 2.4, 14, 34 - i * 2.4, 3, w)).join("") + lin("M-20 -76L34 -34", 6) + lin("M-20 -76L34 -34", 2, C.krem) + oval(-22, -77, 7, 7, a),
  (a, b) => bentuk("M-58 -48L30 -36V-26L-58 -14z", a) + bentuk("M26 -40H44V-22H26z", b) + ulang(3, (i) => kotak(-16 + i * 13, -54, 8, 16, 2, C.krem)) + oval(-58, -31, 8, 18, b),
  // Permainan
  (a, b, c) => oval(0, -38, 38, 38, a) + `<path d="M-37 -46Q0 -20 37 -46M-30 -14Q0 -36 30 -14" fill="none" ${garis}/><path d="M-36 -42Q0 -16 36 -42L37 -34Q0 -6 -37 -34z" fill="${b}"/>` + bintang(5, 13, 6, c).replace(/^/, `<g transform="translate(0 -56)">`) + "</g>",
  (a, b, c) => bentuk("M-36 -58H36Q30 -22 0 -2Q-30 -22 -36 -58z", a) + bentuk("M-32 -44H32Q28 -34 22 -26H-22Q-28 -34 -32 -44z", b) + oval(0, -58, 36, 9, c) + lin("M0 -58V-86", 9) + lin("M0 -58V-84", 3, C.krem) + oval(0, -88, 7, 6, C.tomat),
  (a, b, c, r) => ulang(3, (i) => kotak(-46 + i * 31, -30, 30, 30, 4, [a, b, c][i]!)) + kotak(-31, -60, 30, 30, 4, c) + kotak(1, -60, 30, 30, 4, a) + bentuk("M-18 -60L0 -92L18 -60z", b) + ulang(3, (i) => oval(-31 + i * 31, -15, 6, 6, C.susu, false)) + (r() < 0.5 ? oval(-16, -45, 6, 6, C.susu, false) : bintang(5, 9, 4, C.susu, false).replace(/^/, '<g transform="translate(16 -45)">') + "</g>"),
  (a, b, c) => ulang(5, (i) => oval(0, -8 - i * 15, 44 - i * 7, 10, [a, b, c, C.kunyit, C.permen][i]!)) + oval(0, -86, 10, 10, C.tomat),
  (_a, _b, c, r) => bentuk("M-30 -8V-60Q-30 -70 -20 -72H20Q30 -70 30 -60V-8Q30 0 20 0H-20Q-30 0 -30 -8z", "#DDF2F0") + ulang(15, (i) => oval(-20 + (i % 5) * 10, -9 - Math.floor(i / 5) * 12, 6, 6, ambil(r, W))) + kotak(-24, -84, 48, 14, 4, c),
  (a, b, c) => kotak(-38, -48, 76, 48, 5, a) + ulang(3, (i) => g(-22 + i * 22, -24, bintang(5, 9, 4, b, false))) + lin("M0 -48q-14 -8 0 -14q14 -6 0 -14q-14 -8 0 -14", 5) + oval(0, -104, 20, 18, C.krem) + mata(-7, -106) + mata(7, -106) + senyum(0, -98, 6) + bentuk("M-20 -112Q-4 -146 24 -132Q10 -124 20 -110z", c) + oval(25, -132, 5, 5, C.kunyit) + bentuk("M38 -48L56 -78L62 -72L42 -40z", a),
  (_a, b, c) => kotak(-32, -20, 64, 20, 6, "#8A5A33") + oval(0, -52, 38, 38, "#CDEBF2") + `<path d="M-34 -40Q0 -26 34 -40A38 38 0 0 1 -34 -40z" fill="${C.susu}"/>` + bentuk("M-14 -36V-54L0 -68L14 -54V-36z", b) + bentuk("M16 -36L24 -60L32 -36z", c) + ulang(8, (i) => oval(-24 + ((i * 17) % 50), -80 + ((i * 11) % 34), 2.4, 2.4, C.susu, false)) + `<path d="M-26 -66Q-20 -80 -8 -84" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  (a, b, c) => bentuk("M-60 -8Q0 18 60 -8L54 -16Q0 6 -54 -16z", "#C98A4B") + lin("M-24 -8L-20 -36M24 -8L20 -36", 9) + bentuk("M-34 -30Q-30 -58 4 -54L22 -92Q48 -96 54 -76L40 -70L28 -34Q0 -22 -34 -30z", a) + bentuk("M14 -96Q0 -86 4 -56L16 -60L28 -92z", b) + mata(36, -82) + kotak(-14, -60, 26, 12, 4, c) + bentuk("M-34 -40Q-54 -40 -52 -14Q-42 -18 -32 -30z", b),
  (a, b, c) => oval(0, -26, 27, 26, a) + oval(0, -70, 21, 21, a) + oval(0, -68, 14, 14, C.krem) + mata(-5, -70, 2.6) + mata(5, -70, 2.6) + senyum(0, -63, 4) + oval(0, -26, 15, 14, b) + g(0, -26, [0, 72, 144, 216, 288].map((d) => `<ellipse cx="0" cy="-6" rx="4" ry="6" fill="${c}" transform="rotate(${d})"/>`).join("")),
  (a, b, c, r) => ulang(4, (i) => { const w = [a, b, c, C.kunyit][i]!; return kotak(-46 + (i % 2) * 3, -18 - i * 20, 88, 19, 3, w) + kotak(-40 + (i % 2) * 3, -14 - i * 20, 30, 11, 2, C.krem) + g(20, -8.5 - i * 20, bentuk("M-7 -5H-2C-4 -10 4 -10 2 -5H7V0C12 -2 12 6 7 4V7H-7z", ambil(r, W)), 0, 0.7); }),
  (a, b) => lin("M0 0V-86", 7) + lin("M0 0V-86", 2.5, "#C98A4B") + [0, 90, 180, 270].map((d, i) => `<g transform="translate(0 -88) rotate(${d + 12})">${bentuk("M0 0L0 -38Q24 -40 22 -18z", i % 2 ? a : b)}</g>`).join("") + oval(0, -88, 6, 6, C.kunyit),
  (a, b, c) => g(0, -62, bentuk("M0 -52L36 0L0 46L-36 0z", a) + `<path d="M0 -52L36 0H0z" fill="${b}"/><path d="M0 46L-36 0H0z" fill="${c}"/>` + lin("M0 -52V46M-36 0H36", 3) + lin("M0 46q-10 16 4 26", 3), 16),
  (a, b) => bentuk("M-42 -28Q-44 -62 -4 -62Q38 -62 40 -30Q38 -6 0 -4Q-40 -6 -42 -28z", a) + bentuk("M-6 -62Q-14 -78 -2 -84Q4 -74 10 -82Q18 -74 12 -62z", C.tomat) + bentuk("M40 -40L56 -34L40 -26z", C.kunyit) + mata(24, -44) + bentuk("M-30 -36Q-10 -58 6 -34Q-8 -18 -30 -36z", b) + lin("M-4 -63h16", 5) + kotak(-20, -6, 10, 8, 3, a) + kotak(10, -6, 10, 8, 3, a),
  (a, b) => kotak(-38, -66, 76, 66, 5, a) + bentuk("M-48 -62L0 -104L48 -62z", b) + kotak(-10, -30, 20, 30, 3, "#8A5A33") + kotak(-31, -52, 16, 16, 2, "#FFE3A1") + kotak(15, -52, 16, 16, 2, "#FFE3A1") + lin("M-23 -52v16M-31 -44h16M23 -52v16M15 -44h16", 2) + oval(5, -15, 2, 2, C.kunyit, false),
  (a, b, c) => ulang(3, (i) => kotak(-48 + i * 34, i === 1 ? -80 : -64, 28, i === 1 ? 80 : 64, 2, a)) + ulang(3, (i) => bentuk(`M${-52 + i * 34} ${i === 1 ? -80 : -64}L${-34 + i * 34} ${i === 1 ? -116 : -94}L${-16 + i * 34} ${i === 1 ? -80 : -64}z`, b)) + kotak(-34, -40, 68, 40, 2, a) + bentuk("M-12 0V-18Q0 -32 12 -18V0z", "#5B3820") + lin("M0 -116V-130", 3) + bentuk("M0 -130L16 -124L0 -118z", c) + ulang(3, (i) => kotak(-38 + i * 34, i === 1 ? -66 : -52, 8, 12, 3, "#10242E")),
  (a, _b, c) => oval(0, -56, 30, 30, "#7CC4E0") + `<path d="M-22 -72q14 -12 22 2t-10 16t-16 2zM8 -52q14 -8 18 6t-14 18q-12 -8 -4 -24z" fill="${C.mint}"/><path d="M-32 -84A44 44 0 0 0 12 -14" fill="none" stroke="${C.tinta}" stroke-width="10"/><path d="M-32 -84A44 44 0 0 0 12 -14" fill="none" stroke="${c}" stroke-width="4"/>` + kotak(-5, -20, 10, 14, 2, c) + oval(0, -4, 26, 7, a),
  (a, b, c) => kotak(-42, -56, 84, 50, 8, a) + oval(0, -32, 19, 19, C.krem) + oval(0, -32, 11, 11, "#10242E") + kotak(-30, -66, 24, 12, 3, b) + oval(28, -46, 5, 5, c) + oval(-5, -37, 3, 3, C.susu, false) + kotak(-42, -26, 84, 7, 0, b, false),
  (a, b) => bentuk("M-22 0H22L30 -62H-30z", "#33414A") + oval(0, -62, 46, 10, "#33414A") + kotak(-28, -22, 55, 12, 2, a) + oval(-9, -84, 7, 20, C.susu) + oval(9, -84, 7, 20, C.susu) + oval(0, -68, 17, 14, C.susu) + mata(-6, -70, 2.5) + mata(6, -70, 2.5) + oval(0, -65, 2.5, 2, b, false),
  (a, b, c) => bentuk("M-52 0L0 -94L52 0z", a) + bentuk("M-20 0L0 -94L20 0z", b) + bentuk("M-12 0L0 -50L12 0z", "#5B3820") + lin("M0 -94V-112", 4) + bentuk("M0 -112L20 -105L0 -98z", c),
  (a, _b, c) => bentuk("M-46 -16H46V-6Q0 2 -46 -6z", "#C98A4B") + bentuk("M-38 -44Q-36 -72 -8 -70Q0 -96 26 -92Q50 -86 44 -66Q36 -54 26 -56Q34 -26 0 -22Q-34 -22 -38 -44z", a) + bentuk("M46 -78L64 -72L46 -66z", C.kunyit) + mata(30, -78) + bentuk("M-24 -48Q-6 -62 8 -44Q-4 -30 -24 -48z", c) + roda(-28, -6, 9) + roda(28, -6, 9),
  (a, b, c) => kotak(-32, -58, 64, 58, 4, a) + kotak(-36, -68, 72, 15, 4, a) + `<rect x="-7" y="-68" width="14" height="68" fill="${b}"/>` + lin("M-7 -68V0M7 -68V0", 2.5) + bentuk("M0 -68Q-34 -100 -30 -74Q-24 -64 0 -68Q34 -100 30 -74Q24 -64 0 -68z", b) + oval(0, -70, 6, 6, c),
  (a, b, c) => oval(0, -14, 38, 15, a) + lin("M0 -28V-60", 7) + lin("M0 -28V-60", 2.5, b) + [[-34, -76, b], [0, -96, c], [34, -76, a]].map(([x, y, w]) => lin(`M0 -60L${x} ${y}`, 4) + oval(x as number, y as number, 13, 13, w as string)).join(""),
  (a, b, _c, r) => bentuk("M-62 -26Q-66 -44 -46 -44H46Q66 -44 62 -26Q56 -8 38 -8H-38Q-56 -8 -62 -26z", "#8A5A33") + ulang(2, (y) => ulang(5, (x) => oval(-34 + x * 17, -34 + y * 15, 6.5, 5, "#4A2E1A", false) + oval(-36 + x * 17, -34 + y * 15, 2.6, 2.6, ambil(r, W), false) + oval(-32 + x * 17, -33 + y * 15, 2.6, 2.6, a, false))) + oval(-52, -27, 7, 9, "#4A2E1A", false) + oval(52, -27, 7, 9, "#4A2E1A", false) + kotak(-34, -8, 14, 8, 2, b) + kotak(20, -8, 14, 8, 2, b),
  (a, b) => bentuk("M-14 0L-20 -46H20L14 0z", "#B8683A") + kotak(-24, -54, 48, 12, 4, "#B8683A") + oval(0, -86, 24, 34, "#5FA98A") + oval(-28, -76, 9, 18, "#5FA98A") + oval(28, -84, 9, 18, "#5FA98A") + mata(-8, -84) + mata(8, -84) + senyum(0, -76, 5) + pipi(-15, -78) + pipi(15, -78) + g(0, -120, [0, 60, 120, 180, 240, 300].map((d) => `<ellipse cx="0" cy="-7" rx="5" ry="7" fill="${a}" transform="rotate(${d})"/>`).join("") + oval(0, 0, 5, 5, b, false)),
];
/** Balon dengan talinya. Titik nol di ujung tali. */
export const balon = (w: string, tali = 120, s = 1) => lin(`M0 0q${10 * s} ${-tali * 0.5} 0 ${-tali}`, 3) + oval(0, -tali - 38 * s, 31 * s, 38 * s, w) + bentuk(`M-7 ${-tali + 6}L0 ${-tali - 4}L7 ${-tali + 6}z`, w) + `<path d="M${-14 * s} ${-tali - 52 * s}q4 ${-12 * s} ${14 * s} ${-14 * s}" fill="none" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"/>`;
export const lampion = (w: string, s = 1) => g(0, 0, lin("M0 -46V-34", 4) + kotak(-13, -36, 26, 9, 3, "#5B3820") + oval(0, 0, 38, 30, w) + `<path d="M-18 -26Q-30 0 -18 26M0 -30V30M18 -26Q30 0 18 26" fill="none" stroke="${C.tinta}" stroke-width="2.5" opacity=".45"/><ellipse cx="0" cy="0" rx="20" ry="16" fill="#FFF3C4" opacity=".55"/>` + kotak(-13, 27, 26, 9, 3, "#5B3820") + lin("M-6 36v14M0 36v20M6 36v14", 3, C.kunyit), 0, s);
/** Untaian bendera segitiga di antara dua titik. */
export function umbul(x0: number, y0: number, x1: number, y1: number, turun: number, n: number, r: R, besar = 1): string {
  const p = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + turun * 4 * t * (1 - t)];
  const m = p(0.5);
  return lin(`M${x0} ${y0}Q${m[0]} ${m[1] + turun} ${x1} ${y1}`, 4) + ulang(n, (i) => { const [x, y] = p((i + 0.5) / n); return g(x, y, bentuk("M-17 0H17L0 34z", W[(i + Math.floor(r() * 2)) % 8]!), ((0.5 - (i + 0.5) / n) * 30), besar); });
}
export const pohonKelapa = (r: R, s = 1) => { const b = antara(r, -18, 18); return g(0, 0, `<ellipse cx="14" cy="4" rx="46" ry="12" fill="#1d3b2c" opacity=".28"/>` + lin(`M0 0Q${b} -46 ${b * 0.6} -92`, 17) + lin(`M0 0Q${b} -46 ${b * 0.6} -92`, 9, "#B98A5A") + g(b * 0.6, -94, [-160, -110, -65, -20, 25, 200].map((d) => `<g transform="rotate(${d})">${bentuk("M0 0Q30 -20 64 -4Q34 10 0 0z", d % 2 ? "#5FA98A" : "#4B8F74")}</g>`).join("") + oval(-7, 5, 7, 7, "#8A5A33") + oval(7, 7, 7, 7, "#8A5A33")), 0, s); };
export const semak = (w: string, s = 1) => g(0, 0, bentuk("M-40 0Q-52 -26 -28 -34Q-22 -58 0 -50Q22 -60 30 -36Q52 -28 40 0z", w) + lin("M-16 -20q8 8 16 0M8 -28q7 7 14 0", 3), 0, s);
export const awan = (s = 1, w: string = C.susu, o = 1) => samar(g(0, 0, `<path d="M-70 20q-30 -34 14 -42q10 -40 50 -26q34 -22 52 12q40 0 28 38q-10 20 -40 18h-80q-16 2 -24 0z" fill="${w}"/>`, 0, s), o);
export { ulang };
