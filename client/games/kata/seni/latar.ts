import type { JenisUbin } from "../../../../shared/adu-kata/papan";
import type { Jimat } from "../../../../shared/adu-kata/pertarungan";
import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../../art/svg";

/** Warna rawa, tambahan untuk token yang sudah ada. */
export const RAWA = { rawa: "#1E4638", lumut: "#3C7657", kayu: "#C98B4F", kayuTua: "#8A5A2E", embun: "#CBE7F0", lumpur: "#6E5340" } as const;
export type Tema = "rawa" | "dapur" | "menara";
/** Ukuran semua lapisan latar. Garis airnya di AIR. */
export const LW = 1600;
export const LT = 640;
const AIR = 470;
const g = (x: number, y: number, isi: string, d = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})">${isi}</g>`;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const T = RAWA.rawa;
const garisHalus = `stroke="${T}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const benih = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;
/** Punggung buku berjajar di atas sebuah papan rak. */
function jajarBuku(x: number, y: number, w: number, t: number, n: number, warna: readonly string[]): string {
  const a = benih(n * 7919 + 3);
  let isi = "";
  let p = x;
  while (p < x + w - 8) { const l = Math.min(x + w - p, 12 + a() * 15); const h = t * (0.66 + a() * 0.32); isi += `<rect x="${p.toFixed(1)}" y="${(y - h).toFixed(1)}" width="${(l - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${warna[Math.floor(a() * warna.length)]}"/>`; if (a() > 0.6) isi += `<rect x="${(p + 2).toFixed(1)}" y="${(y - h * 0.75).toFixed(1)}" width="${(l - 6).toFixed(1)}" height="4" fill="#E9D9AE" opacity=".6"/>`; p += l; }
  return isi;
}
const BUKU = ["#7A3E33", "#8C6A35", "#3E6B7C", "#5B7A4A", "#6B4A5E"] as const;
/** Pohon yang batangnya rak buku. */
function pohon(x: number, s: number, n: number): string {
  const rak = [0, 1, 2].map((i) => { const y = 330 - i * 92; return `<rect x="-52" y="${y - 78}" width="104" height="80" rx="6" fill="#23382C"/>` + jajarBuku(-48, y, 96, 72, n + i, BUKU) + `<path d="M-58 ${y + 3}H58" ${garisHalus.replace('"5"', '"9"')}/><path d="M-58 ${y + 3}H58" stroke="${RAWA.kayu}" stroke-width="4"/>`; }).join("");
  return g(x, AIR - 336 * s, `<path d="M-66 372Q-78 200 -62 40H62Q78 200 66 372Q0 392 -66 372z" fill="${RAWA.kayuTua}" ${garisHalus}/>` + rak + `<path d="M-66 372q-34 6 -46 20h224q-12 -14 -46 -20z" fill="${RAWA.kayuTua}" ${garisHalus}/>` +
    [[-92, 40, 74], [92, 34, 78], [0, -14, 96], [-46, 66, 56], [54, 70, 58]].map(([cx, cy, r], i) => `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r! * 0.72}" fill="${i === 2 ? "#4B8A66" : RAWA.lumut}" ${garisHalus}/>`).join("") + samar(lin("M-30 -30q24 -22 52 -8M-110 34q14 -18 34 -14M78 22q16 -16 34 -8", 5, "#6FAE86"), 0.7), 0, s);
}
const ubinApung = (x: number, y: number, d: number, huruf: string, s = 1) => g(x, y, `<ellipse cx="2" cy="22" rx="30" ry="7" fill="${T}" opacity=".35"/>` + kotak(-20, -18, 40, 40, 9, RAWA.kayu) + kotak(-20, -22, 40, 38, 9, C.susu) + HURUF[huruf]!, d, s);
/** Huruf dari garis, karena SVG yang dijadikan gambar tidak bisa memakai font halaman. */
export const HURUF: Record<string, string> = { A: lin("M-8 6L0 -14L8 6M-5 -1H5", 5), K: lin("M-6 -14V6M7 -14L-5 -3L8 6", 5), T: lin("M-8 -13H8M0 -13V6", 5), R: lin("M-6 6V-14H2Q8 -12 7 -7Q6 -3 -5 -3M1 -3L8 6", 5), S: lin("M7 -11Q-6 -18 -7 -9Q-5 -4 3 -3Q9 1 3 6Q-4 8 -8 3", 5), O: lin("M0 -14C-10 -14 -10 6 0 6S10 -14 0 -14z", 5), E: lin("M7 -14H-6V6H7M-6 -4H4", 5), W: lin("M-10 -14L-5 6L0 -8L5 6L10 -14", 5) };
const riak = (x: number, y: number, w: number) => `<path d="M${x} ${y}q${w / 4} -7 ${w / 2} 0t${w / 2} 0" fill="none" stroke="#5F8FA0" stroke-width="4" stroke-linecap="round"/>`;
const air = (warna: string, tepi: string, isi: string) => `<path d="M0 ${AIR}Q200 ${AIR - 10} 400 ${AIR}T800 ${AIR}T1200 ${AIR}T1600 ${AIR}V${LT}H0z" fill="${warna}" stroke="${tepi}" stroke-width="5"/>` + isi;
const alang = (x: number, s: number, balik = 1) => g(x, LT + 6, lin("M0 0Q-8 -110 -26 -178M18 0Q20 -130 10 -214M36 0Q46 -100 66 -150", 13, T) + lin("M0 0Q-8 -110 -26 -178M18 0Q20 -130 10 -214M36 0Q46 -100 66 -150", 5, "#2F6249") + `<rect x="1" y="-236" width="18" height="52" rx="9" fill="#5B3A22" ${garisHalus}/><rect x="-36" y="-196" width="17" height="44" rx="8" transform="rotate(-8 -28 -174)" fill="#5B3A22" ${garisHalus}/>` + `<path d="M-10 0Q-70 -60 -96 -140Q-40 -90 14 0zM30 0Q80 -70 130 -110Q96 -40 60 0z" fill="#2A5943" ${garisHalus}/>`, 0, s * 1).replace("scale(", `scale(${balik} 1) scale(`);

export interface Lapis { jauh: Gambar; tengah: Gambar; dekat: Gambar; depan: Gambar }
const lembar = (isi: string): Gambar => ({ w: LW, h: LT, isi });
const LATAR: Record<Tema, () => Lapis> = {
  rawa: () => ({
    jauh: lembar(`<rect width="${LW}" height="${LT}" fill="#2B5E49"/><ellipse cx="800" cy="450" rx="980" ry="330" fill="#386F52"/><ellipse cx="800" cy="460" rx="720" ry="246" fill="#4E845A"/><ellipse cx="800" cy="466" rx="480" ry="168" fill="#7E9C5B"/><ellipse cx="800" cy="470" rx="290" ry="112" fill="#C2AE5D"/><circle cx="800" cy="398" r="62" fill="#F5D68A"/>` +
      // Bukit dari buku raksasa yang terbuka.
      samar(`<path d="M120 480Q240 330 400 392Q560 330 690 480z" fill="#2C6049" ${garisHalus}/><path d="M400 392V480M180 440Q290 372 392 414M230 462Q310 410 392 440M620 440Q520 372 408 414" fill="none" stroke="#214D3B" stroke-width="6" stroke-linecap="round"/><path d="M930 480Q1060 350 1210 404Q1370 344 1500 480z" fill="#2C6049" ${garisHalus}/><path d="M1210 404V480M990 446Q1100 386 1200 424M1430 446Q1320 386 1220 424" fill="none" stroke="#214D3B" stroke-width="6" stroke-linecap="round"/>`, 0.95)),
    tengah: lembar(pohon(170, 1.080, 1) + pohon(1440, 1.120, 5) + pohon(420, 0.72, 9) + pohon(1190, 0.76, 13)),
    dekat: lembar(air("#274C5E", T, [[60, 510, 90], [300, 560, 120], [640, 520, 80], [900, 590, 130], [1180, 530, 90], [1400, 580, 120]].map(([x, y, w]) => riak(x!, y!, w!)).join("") + ubinApung(484, 592, -9, "W", 0.84) + ubinApung(1144, 590, 8, "O", 0.8) + ubinApung(720, 602, 5, "R", 0.8) + ubinApung(900, 530, -6, "E", 0.7) + `<ellipse cx="800" cy="492" rx="150" ry="9" fill="#F5D68A" opacity=".28"/>`)),
    depan: lembar(alang(26, 0.86) + alang(1574, 0.9, -1)),
  }),
  dapur: () => ({
    jauh: lembar(`<rect width="${LW}" height="${LT}" fill="#5E4632"/>` + Array.from({ length: 70 }, (_, i) => `<rect x="${(i % 14) * 118 - 20 + (Math.floor(i / 14) % 2) * 59}" y="${Math.floor(i / 14) * 98 - 6}" width="110" height="90" rx="10" fill="${i % 3 ? "#6B5039" : "#664B36"}"/>`).join("") +
      `<rect x="640" y="52" width="320" height="226" rx="26" fill="#3B2A1E" ${garisHalus}/><rect x="658" y="70" width="284" height="190" rx="16" fill="#C2AE5D"/><path d="M668 260Q690 160 800 158T932 260z" fill="#E9C873"/><circle cx="800" cy="214" r="38" fill="#FBE7B2"/><path d="M658 232Q730 190 800 236T942 222V260H658z" fill="#4E6B44"/><path d="M800 70V260M658 165H942" stroke="#3B2A1E" stroke-width="12"/>`),
    tengah: lembar([[60, 250, 470], [1070, 250, 470], [90, 400, 380], [1130, 400, 380]].map(([x, y, w], i) => `<rect x="${x}" y="${y}" width="${w}" height="16" rx="6" fill="${RAWA.kayu}" ${garisHalus}/>` + Array.from({ length: Math.floor(w! / 92) }, (_, j) => { const cx = x! + 48 + j * 92; const m = (i + j) % 3; return m === 0 ? `<g>${bentuk(`M${cx - 26} ${y}V${y! - 56}Q${cx} ${y! - 72} ${cx + 26} ${y! - 56}V${y}z`, "#8FB7A4")}${kotak(cx - 22, y! - 76, 44, 14, 6, "#8A5A2E")}${g(cx, y! - 26, Object.values(HURUF)[(i * 3 + j) % 8]!, 0, 1)}</g>` : m === 1 ? kotak(cx - 24, y! - 48, 48, 48, 9, "#B8683A") + lin(`M${cx - 12} ${y! - 30}h24M${cx - 12} ${y! - 18}h16`, 4, "#E9D9AE") : bentuk(`M${cx - 30} ${y! - 40}H${cx + 30}Q${cx + 28} ${y} ${cx} ${y}T${cx - 30} ${y! - 40}z`, "#E9DDBF") + lin(`M${cx - 20} ${y! - 28}h40`, 4, "#B8683A"); }).join("")).join("") +
      // Panci dan sendok menggantung.
      `<path d="M560 0V40H1040V0" fill="none" ${garisHalus.replace('"5"', '"10"')}/>` + [[600, 1], [690, 0], [910, 0], [1000, 1]].map(([x, p]) => (p ? lin(`M${x} 40v24`, 5) + bentuk(`M${x! - 34} 64H${x! + 34}L${x! + 28} 112Q${x} 122 ${x! - 28} 112z`, "#76858D") : lin(`M${x} 40v66`, 9) + lin(`M${x} 40v66`, 4, RAWA.kayu) + oval(x!, 118, 15, 19, RAWA.kayu))).join("")),
    // Lantainya kuah sup huruf.
    dekat: lembar(air("#B9763A", "#4A2E1A", [[80, 520, 110], [420, 580, 130], [760, 530, 90], [1040, 590, 120], [1330, 530, 100]].map(([x, y, w]) => riak(x!, y!, w!).replace("#5F8FA0", "#DDA160")).join("") + ["S", "O", "T", "E", "A", "K"].map((h, i) => g([210, 486, 660, 960, 1146, 1450][i]!, [560, 590, 600, 556, 588, 566][i]!, HURUF[h]!.replaceAll(C.tinta, "#F3D79A"), i * 23 - 50, 1.700)).join("") + [[330, 540, "#C93A24"], [860, 590, "#7FAE5A"], [1230, 556, "#C93A24"], [70, 600, "#7FAE5A"]].map(([x, y, w]) => oval(x as number, y as number, 24, 11, w as string)).join(""))),
    depan: lembar(g(6, 640, bentuk("M-90 0V-120Q-86 -150 -40 -150H40Q86 -150 90 -120V0z", "#76858D") + lin("M-90 -104Q0 -84 90 -104", 5) + samar(lin("M-40 -176q14 -18 0 -34M10 -180q14 -18 0 -36", 8, C.susu), 0.4)) + g(1586, 640, bentuk("M-70 0V-170H70V0z", "#B8683A") + bentuk("M-78 -170H78V-196H-78z", RAWA.kayu) + g(0, -96, HURUF.K!.replaceAll('"5"', '"6"').replaceAll(C.tinta, "#F3D79A"), 0, 2.200))),
  }),
  menara: () => ({
    jauh: lembar(`<rect width="${LW}" height="${LT}" fill="#22404A"/>` + Array.from({ length: 84 }, (_, i) => `<rect x="${(i % 12) * 140 - 30 + (Math.floor(i / 12) % 2) * 70}" y="${Math.floor(i / 12) * 72 - 4}" width="132" height="64" rx="12" fill="${(i * 5) % 7 < 2 ? "#2A4C57" : "#264650"}"/>`).join("") +
      `<circle cx="800" cy="214" r="166" fill="#152B34"/><circle cx="800" cy="214" r="146" fill="#35607A"/><circle cx="800" cy="214" r="104" fill="#4C7C93"/><circle cx="800" cy="206" r="62" fill="#FBE7B2"/><circle cx="780" cy="190" r="9" fill="#EBD195"/><circle cx="820" cy="222" r="13" fill="#EBD195"/><path d="M800 68V360M654 214H946M697 111L903 317M903 111L697 317" stroke="#152B34" stroke-width="10"/>`),
    tengah: lembar([0, 1].map((s) => `<g transform="${s ? `translate(${LW} 0) scale(-1 1)` : ""}">` + [0, 1, 2, 3].map((i) => { const y = 124 + i * 108; const w = 430 - i * 26; return jajarBuku(18, y, w - 26, 82, i + 20 + s * 9, BUKU) + `<path d="M-10 ${y + 6}H${w}" ${garisHalus.replace('"5"', '"18"')}/><path d="M-10 ${y + 6}H${w}" stroke="${RAWA.kayuTua}" stroke-width="10"/>`; }).join("") +
      // Lilin di ujung rak.
      [[398, 118], [346, 334]].map(([x, y]) => kotak(x! - 9, y! - 42, 18, 42, 5, C.krem) + `<circle cx="${x}" cy="${y! - 56}" r="30" fill="#FFE3A1" opacity=".22"/>` + bentuk(`M${x} ${y! - 72}q13 16 0 26q-13 -10 0 -26z`, C.kunyit)).join("") + "</g>").join("")),
    dekat: lembar(air("#1D3C4A", "#10242E", [[90, 520, 100], [380, 570, 120], [700, 520, 90], [980, 590, 130], [1290, 540, 100]].map(([x, y, w]) => riak(x!, y!, w!)).join("") + `<ellipse cx="800" cy="500" rx="180" ry="12" fill="#FBE7B2" opacity=".22"/>` + ubinApung(484, 596, -8, "A", 0.8) + ubinApung(1144, 592, 9, "S", 0.76) + ubinApung(800, 604, 4, "K", 0.76))),
    depan: lembar(g(64, 640, [0, 1, 2, 3].map((i) => kotak(-96 + i * 5, -44 - i * 40, 190 - i * 14, 40, 7, BUKU[i]!) + `<rect x="${60 - i * 6}" y="${-37 - i * 40}" width="22" height="26" rx="3" fill="#E9DDBF"/>`).join("")) + g(1542, 640, [0, 1, 2].map((i) => kotak(-100 + i * 8, -44 - i * 40, 196 - i * 12, 40, 7, BUKU[4 - i]!)).join("") + kotak(-24, -166, 34, 44, 7, C.krem) + bentuk("M-7 -204q17 20 0 34q-17 -14 0 -34z", C.kunyit))),
  }),
};
export const latar = (t: Tema): Lapis => LATAR[t]();

/** Benda di dua ujung meja, supaya meja yang lebar tidak kosong. Tumpukan buku dan kacamata di kiri, toples kunang-kunang di kanan. */
export const hiasMeja = (kanan: boolean): Gambar => ({ w: 230, h: 190, isi: `<ellipse cx="115" cy="176" rx="104" ry="11" fill="${C.tinta}" opacity=".28"/>` + (kanan
  ? bentuk("M62 70Q50 78 50 96V156Q50 174 70 174H140Q160 174 160 156V96Q160 78 148 70z", "#8FB7A4") + `<path d="M62 106Q104 92 150 106V152Q150 164 138 164H72Q60 164 60 152z" fill="#5E9A83" opacity=".7"/>` + [[82, 120, 7], [126, 104, 6], [108, 146, 8], [136, 140, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r! * 2.2}" fill="#FFE9A8" opacity=".32"/><circle cx="${x}" cy="${y}" r="${r}" fill="${C.kunyit}"/>`).join("") + kotak(56, 48, 98, 24, 8, RAWA.kayu) + samar(lin("M66 90V146", 7, C.susu), 0.55) + g(196, 150, kotak(-20, -22, 40, 44, 9, RAWA.kayu) + kotak(-20, -26, 40, 40, 9, C.susu) + HURUF.A!, 11)
  : kotak(18, 132, 190, 42, 8, BUKU[0]) + kotak(150, 140, 58, 26, 4, "#E9DDBF") + kotak(36, 94, 162, 38, 8, BUKU[2]) + kotak(36, 101, 46, 24, 4, "#E9DDBF") + kotak(26, 60, 158, 34, 8, BUKU[1]) + samar(lin("M52 77h84", 5, C.krem), 0.7) + bentuk("M150 60V104L160 96L170 104V60z", C.permen) + g(98, 42, oval(-22, 0, 17, 15, "#DDF0F4") + oval(22, 0, 17, 15, "#DDF0F4") + lin("M-5 -2q5 -5 10 0M-39 -2l-8 -8M39 -2l8 -8", 5))) });

/** Daun teratai tempat berdiri. */
export const teratai = (warna: string = RAWA.lumut): Gambar => ({ w: 320, h: 96, isi: `<ellipse cx="160" cy="58" rx="156" ry="34" fill="${T}" opacity=".45"/>` + bentuk("M8 44C8 16 80 8 160 8S312 16 312 44S240 82 160 82S8 72 8 44z", "#2F6148") + bentuk("M8 38C8 12 80 4 160 4S312 12 312 38S240 72 160 72S8 64 8 38z", warna) + samar(lin("M160 38L60 18M160 38L30 40M160 38L74 60M160 38L160 68M160 38L246 60M160 38L290 40M160 38L258 17", 4, T), 0.4) });

// ---- Ikon ----
/** Ikon kecil di pojok ubin, supaya tiap jenis dikenali tanpa warnanya. */
export const IKON_UBIN: Partial<Record<JenisUbin, string>> = {
  madu: bentuk("M14 3Q24 17 22 21Q19 28 14 28T6 21Q4 17 14 3z", C.susu), cabai: bentuk("M8 9Q4 26 24 27Q14 20 19 8Q14 4 8 9z", "#F3A08E") + lin("M13 7Q13 2 19 2", 4, "#3E7A4B"), es: lin("M14 3V27M3 9L25 21M25 9L3 21", 4) + lin("M14 3V27M3 9L25 21M25 9L3 21", 1.500, C.susu), tempurung: bentuk("M14 2L25 7Q26 21 14 28Q2 21 3 7z", C.susu) + lin("M14 8v13M8 13h12", 3), emas: bentuk("M14 2l3.500 8l8.500 .800l-6.500 5.700l2 8.500L14 20.500L6.500 25l2 -8.500L2 10.800L10.500 10z", C.susu), pelangi: bentuk("M14 2l3.500 8l8.500 .800l-6.500 5.700l2 8.500L14 20.500L6.500 25l2 -8.500L2 10.800L10.500 10z", C.kunyit),
};
export const ikonUbin = (j: JenisUbin): Gambar => ({ w: 28, h: 30, isi: IKON_UBIN[j] ?? "" });
export const ikonEfek: Record<"bakar" | "dingin" | "lindung", Gambar> = {
  bakar: { w: 28, h: 30, isi: bentuk("M14 2Q25 13 23 20Q21 28 14 28T5 20Q5 15 9 12Q10 16 13 16Q15 10 14 2z", "#F08A3C") + `<path d="M14 18q5 5 3 8q-3 2 -6 0q-2 -4 3 -8z" fill="${C.kunyit}"/>` },
  dingin: { w: 28, h: 30, isi: oval(14, 15, 12, 12, RAWA.embun) + lin("M14 6V24M6 10.500L22 19.500M22 10.500L6 19.500", 3) }, lindung: { w: 28, h: 30, isi: bentuk("M14 2L25 7Q26 21 14 28Q2 21 3 7z", C.mint) },
};
export const gembok: Gambar = { w: 28, h: 30, isi: lin("M8 14V9Q8 3 14 3T20 9V14", 5) + kotak(4, 13, 20, 15, 4, C.kunyit) + oval(14, 20, 2, 3, C.tinta, false) };
export const lilin = (sisa: number): Gambar => { const t = 8 + 44 * Math.max(0, Math.min(1, sisa)); return { w: 30, h: 80, isi: oval(15, 72, 13, 5, RAWA.kayuTua) + kotak(8, 70 - t, 14, t, 4, C.krem) + (sisa > 0 ? lin(`M15 ${70 - t}v-5`, 3) + bentuk(`M15 ${46 - t}q8 10 0 17q-8 -7 0 -17z`, C.kunyit) : lin(`M15 ${70 - t}v-6`, 3) + samar(lin(`M15 ${58 - t}q6 -6 0 -12`, 3, C.abu), 0.7)) }; };
export const JIMAT_GAMBAR: Record<Jimat, Gambar> = {
  kacamata: { w: 80, h: 64, isi: oval(22, 36, 17, 17, "#DDF0F4") + oval(58, 36, 17, 17, "#DDF0F4") + lin("M39 33q1 -5 2 0M5 33L2 20M75 33L78 20", 5) + lin("M15 30l8 -7M51 30l8 -7", 4, C.susu) },
  pulpen: { w: 80, h: 64, isi: g(40, 32, kotak(-30, -8, 44, 16, 5, C.tomat) + bentuk("M14 -8L32 0L14 8z", C.krem) + lin("M32 0h3", 5) + kotak(-34, -8, 9, 16, 4, "#7A1F14") + lin("M-18 -13H6", 4), -32) },
  pembatas: { w: 80, h: 64, isi: bentuk("M8 18Q24 8 40 18Q56 8 72 18V54Q56 44 40 54Q24 44 8 54z", C.susu) + lin("M40 18V54", 4) + bentuk("M50 12H62V48L56 41L50 48z", C.permen) + lin("M16 26q9 -5 17 0M16 35q9 -5 17 0", 3, C.abu) },
  teh: { w: 80, h: 64, isi: `<ellipse cx="38" cy="56" rx="32" ry="6" fill="${RAWA.kayu}" ${garis}/>` + bentuk("M14 24H60Q60 54 37 54T14 24z", C.mint) + `<path d="M60 28q15 0 13 11t-18 9" fill="none" ${garis}/>` + `<ellipse cx="37" cy="24" rx="23" ry="6" fill="#B8683A" ${garis}/>` + lin("M28 14q5 -5 0 -11M42 14q5 -5 0 -11", 4, C.abu) },
  tipex: { w: 80, h: 64, isi: kotak(16, 20, 34, 38, 8, C.susu) + kotak(22, 6, 22, 16, 5, C.karpet) + kotak(16, 32, 34, 14, 0, "#7CC4E0") + bentuk("M54 50q10 -8 20 0q-2 8 -10 8t-10 -8z", C.susu) },
};
/** Empat buku mode: punggungnya di rak, atau sampulnya saat dipilih. */
export const BUKU_MODE = { bot: { warna: "#3E7F8C", isi: `<g>${oval(0, 0, 21, 19, "#A9D18E")}${oval(-8, -14, 8, 8, "#A9D18E")}${oval(8, -14, 8, 8, "#A9D18E")}${oval(-8, -14, 2.500, 3, C.tinta, false)}${oval(8, -14, 2.500, 3, C.tinta, false)}${lin("M-9 3q9 7 18 0", 4)}</g>` }, petualangan: { warna: "#B8683A", isi: lin("M-22 14Q-10 -4 0 6T22 -14", 5, C.krem) + oval(-22, 14, 6, 6, C.mint) + oval(0, 6, 6, 6, C.mint) + bentuk("M14 -14l8 -12l8 12z", C.kunyit) }, pasangan: { warna: "#C93A24", isi: g(-9, 0, `<path d="M0 12C-20 -2 -14 -18 -5 -16Q-1 -15 0 -10Q1 -15 5 -16C14 -18 20 -2 0 12z" fill="${C.permen}" ${garis}/>`, -12, 1.050) + g(13, 4, `<path d="M0 12C-20 -2 -14 -18 -5 -16Q-1 -15 0 -10Q1 -15 5 -16C14 -18 20 -2 0 12z" fill="${C.kunyit}" ${garis}/>`, 14, 0.85) }, bos: { warna: "#6B4A7E", isi: bentuk("M-18 -8L-22 -22L-8 -14H8L22 -22L18 -8Q24 14 12 20H-12Q-24 14 -18 -8z", "#A9744A") + oval(-8, -2, 8, 8, C.krem) + oval(8, -2, 8, 8, C.krem) + oval(-8, -2, 2.500, 3, C.tinta, false) + oval(8, -2, 2.500, 3, C.tinta, false) + bentuk("M-3 6H3L0 12z", C.kunyit) } } as const;
export const sampulBuku = (m: keyof typeof BUKU_MODE, terbuka: boolean): Gambar => { const { warna, isi } = BUKU_MODE[m]; return terbuka
  ? { w: 116, h: 132, isi: `<ellipse cx="58" cy="124" rx="50" ry="7" fill="${C.tinta}" opacity=".3"/>` + kotak(14, 10, 96, 112, 8, C.susu) + lin("M104 18V114", 3, "#D9CDB2") + kotak(6, 6, 94, 114, 9, warna) + samar(lin("M18 8V118", 4), 0.45) + kotak(28, 22, 60, 62, 8, C.susu) + g(58, 54, isi, 0, 1.050) + samar(lin("M34 98h48", 5, C.krem), 0.8) }
  : { w: 116, h: 132, isi: `<ellipse cx="58" cy="124" rx="38" ry="6" fill="${C.tinta}" opacity=".3"/>` + kotak(26, 14, 64, 108, 9, warna) + samar(lin("M36 30H80M36 106H80", 5, C.krem), 0.8) + g(58, 68, isi, 0, 0.8) }; };
