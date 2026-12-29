import type { IdLawan } from "../../../../shared/adu-kata/pertarungan";
import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "../../../art/svg";

/** Lawan versi 2D. Warna dan cirinya sama dengan bot di balapan, dan tiap siluetnya berbeda. Semuanya menghadap ke kiri. */
export type Gaya = "siaga" | "pikir" | "serang" | "kena" | "tahan" | "senang" | "kalah" | "tidur";
export const NAMA_LAWAN: Record<IdLawan, string> = { bebi: "Bebi", tapi: "Tapi", cici: "Cici", joni: "Kambing Joni", oyen: "Oyen", uhu: "Profesor Uhu" };
export const WARNA_LAWAN: Record<IdLawan, string> = { bebi: "#FBD25A", tapi: "#6C8794", cici: "#A9D18E", joni: "#F4EFE3", oyen: "#F08A3C", uhu: "#B98A5E" };
/** Garis kaki di semua gambar. */
export const KAKI_LAWAN = 226;
const W = 240;
const H = 240;
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const g = (x: number, y: number, isi: string, d = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})">${isi}</g>`;
const pipi = (x: number, y: number, r = 9) => oval(x, y, r, r * 0.66, C.permen, false);

/** Sepasang mata yang melirik ke kiri, ke arah kita. */
function mata(x1: number, x2: number, y: number, gaya: Gaya, r = 9, putih = false): string {
  const satu = (x: number) => {
    if (gaya === "tidur" || gaya === "kena") return gaya === "kena" ? lin(`M${x - r * 0.8} ${y - r * 0.7}L${x + r * 0.5} ${y}L${x - r * 0.8} ${y + r * 0.7}`, 4.500) : lin(`M${x - r} ${y}q${r} ${r} ${r * 2} 0`, 4.500);
    if (gaya === "senang") return lin(`M${x - r} ${y + 3}q${r} ${-r * 1.5} ${r * 2} 0`, 4.500);
    if (gaya === "kalah") return lin(`M${x - r} ${y - 2}q${r} ${r * 0.9} ${r * 2} 0`, 4.500);
    const dx = gaya === "pikir" ? 1 : -2.500;
    const dy = gaya === "pikir" ? -3 : 0;
    return (putih ? oval(x, y, r * 1.35, r * 1.4, C.susu) : "") + oval(x + dx, y + dy, r * 0.72, r * 0.92, C.tinta, false) + oval(x + dx - r * 0.24, y + dy - r * 0.32, r * 0.26, r * 0.28, C.susu, false);
  };
  const alis = gaya === "serang" ? lin(`M${x1 - r} ${y - r * 1.9}l${r * 1.7} ${r * 0.8}M${x2 + r} ${y - r * 1.9}l${-r * 1.7} ${r * 0.8}`, 5) : gaya === "pikir" ? lin(`M${x2 - r} ${y - r * 1.9}q${r} ${-r * 0.7} ${r * 2} 0`, 4) : "";
  return satu(x1) + satu(x2) + alis;
}
const mulut = (x: number, y: number, gaya: Gaya, s = 1) => gaya === "senang" || gaya === "serang" ? g(x, y, bentuk("M-13 -4q13 5 26 0q-1 17 -13 17t-13 -17z", "#7A2B2B"), 0, s) : gaya === "kena" ? oval(x, y + 2, 6 * s, 7 * s, "#7A2B2B") : gaya === "kalah" ? g(x, y, lin("M-10 5q10 -9 20 0", 4), 0, s) : gaya === "tidur" ? oval(x, y + 2, 4 * s, 3.500 * s, "#7A2B2B", false) : g(x, y, lin("M-9 0q9 8 18 0", 4), 0, s);
const tetes = (x: number, y: number) => bentuk(`M${x} ${y}q-7 11 0 15q8 -3 0 -15z`, "#7CC4E0");
/** Lengan dengan telapak bulat. */
const lengan = (x: number, y: number, dx: number, dy: number, warna: string, tebal = 20) => lin(`M${x} ${y}q${dx * 0.4} ${dy * 0.2} ${dx} ${dy}`, tebal + 8) + lin(`M${x} ${y}q${dx * 0.4} ${dy * 0.2} ${dx} ${dy}`, tebal, warna);
const arah = (gaya: Gaya, diam: [number, number]): [number, number] => ({ siaga: diam, pikir: [-26, -34], serang: [-52, -8], kena: [30, -20], tahan: [-30, -18], senang: [34, -48], kalah: [6, 34], tidur: diam } as Record<Gaya, [number, number]>)[gaya];

const GAMBAR: Record<IdLawan, (y: Gaya) => string> = {
  // Bulat, berjambul, dengan paruh besar dan syal merah.
  bebi(y) {
    const k = "#FBD25A";
    const t = "#E3B23C";
    const [dx, dy] = arah(y, [-14, 30]);
    return lin("M100 206v16M146 206v16", 14) + lin("M100 206v16M146 206v16", 6, "#F08A3C") + bentuk("M78 226q4 -14 22 -12t18 12z", "#F08A3C") + bentuk("M126 226q4 -14 22 -12t18 12z", "#F08A3C") +
      bentuk("M186 150q34 -20 40 -4q-2 26 -40 34z", t) + bentuk("M54 150C52 104 84 88 126 90C172 92 198 118 196 158C194 194 164 212 124 212C82 212 56 192 54 150z", k) + `<path d="M74 172q50 34 100 0q-8 34 -50 34t-50 -34z" fill="#FFEFB0"/>` +
      bentuk("M66 74C64 34 94 16 124 18C158 20 176 44 174 78C172 108 150 120 120 120C88 120 68 106 66 74z", k) + lin("M118 20q-6 -14 4 -18M126 19q4 -14 16 -13M122 19q0 -12 9 -17", 4.500) +
      lin("M72 112Q120 138 168 110", 22) + lin("M72 112Q120 138 168 110", 14, C.tomat) + bentuk("M150 116q22 14 16 40l-18 -4q4 -18 -10 -28z", C.tomat) +
      bentuk(y === "senang" || y === "serang" ? "M88 72Q44 60 34 74Q44 84 86 84z" : "M88 74Q46 66 36 80Q50 90 90 88z", "#F08A3C") + (y === "senang" || y === "serang" ? bentuk("M86 86Q50 88 46 98Q66 106 92 94z", "#D9772B") : lin("M40 80Q66 82 88 80", 3)) +
      pipi(134, 88, 11) + mata(92, 132, 58, y, 10) + (y === "kalah" ? tetes(150, 62) : "") + lengan(150, 146, dx * 0.9, dy, t, 24);
  },
  // Badan panjang belang putih di belakang, belalai pendek menggantung.
  tapi(y) {
    const k = "#4C5F6B";
    const p = "#E9E4DA";
    const tidur = y === "tidur";
    const kaki = (x: number) => kotak(x, 182, 30, 42, 11, k) + lin(`M${x + 9} 218v4M${x + 20} 218v4`, 3, C.susu);
    const turun = tidur || y === "kalah" ? 14 : y === "serang" ? -8 : 0;
    return kaki(92) + kaki(186) + `<clipPath id="tp"><path d="M58 154C54 108 104 92 156 94C206 96 232 122 230 158C228 192 196 204 150 204C96 204 62 194 58 154z"/></clipPath><g clip-path="url(#tp)"><rect x="40" y="80" width="200" height="140" fill="${k}"/><path d="M130 80Q116 150 132 220H222Q214 150 206 80z" fill="${p}"/></g><path d="M58 154C54 108 104 92 156 94C206 96 232 122 230 158C228 192 196 204 150 204C96 204 62 194 58 154z" fill="none" ${garis}/>` + kaki(66) + kaki(160) + bentuk("M226 146q14 2 10 16q-10 2 -12 -6z", k) +
      g(0, turun, oval(66, 62, 13, 17, k) + oval(66, 64, 6, 9, C.permen, false) + oval(112, 54, 13, 17, k) + oval(112, 56, 6, 9, C.permen, false) + bentuk("M38 104C34 68 60 54 92 56C126 58 142 80 138 110C134 140 110 150 84 148C58 146 42 134 38 104z", k) +
        bentuk("M50 104Q20 108 14 138Q12 158 26 160Q40 158 40 144Q60 140 70 128z", "#5E727E") + lin("M20 140q7 5 16 2M24 126q8 5 17 2", 3) + oval(22, 156, 3, 3, C.tinta, false) + pipi(108, 122, 10) + mata(68, 106, 96, y, 9) + (tidur ? "" : mulut(66, 134, y, 0.8)) +
        lin("M62 148Q96 162 128 138", 16) + lin("M62 148Q96 162 128 138", 8, C.kunyit) + oval(92, 158, 7, 7, C.kunyit)) +
      (tidur ? [0, 1, 2].map((i) => g(136 + i * 20, 46 - i * 17, lin("M-6 -7H6L-6 7H6", 5, C.susu), 8, 0.8 + i * 0.25)).join("") : y === "kalah" ? tetes(124, 100) : "");
  },
  // Kurus tegak, mata menonjol di atas kepala, ekor melingkar.
  cici(y) {
    const k = "#A9D18E";
    const t = "#7FB465";
    const [dx, dy] = arah(y, [-20, 26]);
    return lin("M150 196Q214 210 222 158Q224 118 192 118Q170 122 176 142Q184 154 196 146", 27) + lin("M150 196Q214 210 222 158Q224 118 192 118Q170 122 176 142Q184 154 196 146", 18, t) +
      lengan(140, 130, 26, 28, t, 15) + bentuk("M96 224q-20 2 -26 -6q10 -10 28 -8l2 -30h26l0 42q-10 6 -30 2z", t) + bentuk("M136 224q-14 2 -18 -4l8 -44h28l2 40q-4 10 -20 8z", k) +
      bentuk("M94 106C90 150 90 198 126 200C162 198 164 150 156 106z", k) + `<path d="M104 122q-4 60 22 70q18 -10 16 -70z" fill="#E4F2D6"/>` + samar(lin("M108 142q17 8 32 0M107 158q18 8 33 0M110 174q15 7 28 0", 3, t), 0.9) +
      lin("M94 110Q126 128 158 108", 15) + lin("M94 110Q126 128 158 108", 8, C.permen) +
      bentuk("M46 86C46 58 84 52 116 54C152 56 170 70 168 92C166 114 140 120 108 120C70 120 46 112 46 86z", k) + bentuk("M46 88Q100 108 160 92Q158 116 110 119Q50 118 46 88z", "#C6E3B2") + (y === "serang" ? lin("M50 96Q14 100 4 84", 13) + lin("M50 96Q14 100 4 84", 6, C.permen) : "") + lin("M52 94Q100 110 152 96", 4) + oval(56, 80, 2.500, 2.500, C.tinta, false) +
      [[96, 40], [142, 42]].map(([x, v]) => oval(x!, v!, 20, 20, k)).join("") + mata(94, 140, 40, y, 10, true) + pipi(148, 86, 9) + (y === "kalah" ? tetes(164, 48) : "") + lengan(104, 132, dx, dy, k, 15) + [0, 1, 2].map((i) => oval(104 + dx - 5 + i * 5, 132 + dy + 7, 3.500, 3.500, t)).join("");
  },
  // Tanduk melingkar besar, janggut, dan rompi hijau.
  joni(y) {
    const k = "#F4EFE3";
    const t = "#D9CDB2";
    const [dx, dy] = arah(y, [-12, 32]);
    const nunduk = y === "serang" ? 16 : 0;
    return bentuk("M92 226l4 -34h24l-2 34z", t) + bentuk("M142 226l-2 -34h24l2 34z", t) + lin("M94 222h24M143 222h22", 9, "#5A3C2A") + bentuk("M196 156q18 -10 20 4q-4 12 -20 10z", k) +
      bentuk("M74 150C70 116 96 104 130 104C166 104 192 120 192 154C192 186 164 202 130 202C96 202 78 184 74 150z", k) + bentuk("M84 122Q74 178 104 198L124 200L122 116zM140 114L142 202Q184 196 188 158Q188 130 168 116z", C.mint) + oval(112, 146, 4, 4, C.kunyit) + oval(114, 168, 4, 4, C.kunyit) +
      g(0, nunduk, `<g fill="none" stroke-linecap="round"><path d="M140 40C188 14 214 62 186 88C168 102 150 88 160 74" stroke="${C.tinta}" stroke-width="28"/><path d="M140 40C188 14 214 62 186 88C168 102 150 88 160 74" stroke="#A98A63" stroke-width="19"/></g>` + samar(lin("M164 26l-4 18M186 38l-12 14M196 62l-18 2M186 84l-10 -14", 4, "#7B6040"), 0.8) + `<path d="M92 40C70 16 40 30 46 58" fill="none" stroke="${C.tinta}" stroke-width="24" stroke-linecap="round"/><path d="M92 40C70 16 40 30 46 58" fill="none" stroke="#A98A63" stroke-width="15" stroke-linecap="round"/>` +
        bentuk("M148 70q34 -4 38 14q-16 14 -40 6z", k) + bentuk("M70 72C68 42 94 32 118 32C146 32 158 50 154 82C150 112 130 124 106 124C80 124 72 102 70 72z", k) + bentuk("M62 96C60 80 78 76 94 78C110 80 116 92 112 106C108 118 94 122 82 120C68 118 62 110 62 96z", "#E9DDC4") +
        oval(76, 92, 3, 4, C.tinta, false) + oval(92, 93, 3, 4, C.tinta, false) + bentuk("M88 120Q84 146 98 156Q108 142 106 118z", t) + mulut(88, 106, y, 0.75) + mata(94, 130, 66, y, 9) + pipi(136, 88, 9) + bentuk("M104 34q8 -18 18 -14q-2 6 2 8q8 -6 12 0q-6 10 -14 12z", t) + (y === "kalah" ? tetes(146, 62) : "")) +
      lengan(120, 142, dx, dy, k, 18);
  },
  // Kuping lancip, belang, ekor tegak seperti tanda tanya.
  oyen(y) {
    const k = "#F08A3C";
    const t = "#C96A22";
    const [dx, dy] = arah(y, [-16, 32]);
    const cakar = (x: number, v: number) => (y === "serang" ? [-7, 0, 7].map((i) => lin(`M${x - 8} ${v + i}l-13 ${i * 0.4 - 2}`, 5, C.susu)).join("") : "");
    return lin("M178 190Q226 184 214 128Q206 92 226 76", 28) + lin("M178 190Q226 184 214 128Q206 92 226 76", 19, k) + samar(lin("M206 172l14 8M206 142l20 -2M206 112l16 -6", 7, t), 0.95) +
      bentuk("M92 226q-4 -20 16 -20t20 20z", k) + bentuk("M140 226q-4 -20 16 -20t20 20z", k) + bentuk("M78 156C76 122 98 110 130 110C162 110 186 124 186 160C186 194 162 210 132 210C100 210 80 192 78 156z", k) + `<path d="M102 150q30 -12 54 0q6 44 -26 48q-34 -4 -28 -48z" fill="${C.krem}"/>` + samar(lin("M182 146l-16 4M184 164l-18 2M178 184l-15 -2", 7, t), 0.95) +
      bentuk("M66 52L58 4L100 26z", k) + `<path d="M70 38L66 18L84 28z" fill="${C.permen}"/>` + bentuk("M152 26L190 2L184 54z", k) + `<path d="M162 28L180 18L176 40z" fill="${C.permen}"/>` +
      bentuk("M54 72C54 36 88 22 122 22C160 22 192 38 192 74C192 108 160 122 122 122C84 122 54 108 54 72z", k) + samar(lin("M112 26v16M124 24v20M136 26v16M186 66h-15M188 82h-16", 7, t), 0.95) + `<path d="M74 84q-6 32 38 34q44 0 40 -30q-20 -14 -39 -4q-20 -12 -39 0z" fill="${C.krem}"/>` +
      `<path d="M104 80H120L112 89z" fill="#D9485F" ${garis.replace('"4"', '"3"')}/>` + mulut(112, 98, y, 0.85) + lin("M66 88l-26 -5M66 98l-26 4M160 90l28 -5M160 100l27 6", 3) + mata(88, 136, 64, y, 10) + (y === "kalah" ? tetes(156, 60) : "") +
      lin("M84 124Q128 142 172 122", 15) + lin("M84 124Q128 142 172 122", 8, C.karpet) + oval(126, 138, 7, 7, C.kunyit) + lengan(110, 156, dx, dy, k, 21) + cakar(110 + dx, 156 + dy);
  },
  // Lebar seperti lemari buku: topi sarjana, kacamata, dan sayap yang membuka saat menyerang.
  uhu(y) {
    const k = "#A9744A";
    const t = "#7E5433";
    const naik = y === "serang" || y === "senang";
    const sayap = (s: number) => `<g transform="translate(120 0) scale(${s} 1)">${naik ? bentuk("M64 118Q112 92 116 38Q92 48 82 40Q78 62 60 72z", t) + lin("M108 50Q98 88 74 100", 4, "#5C3B22") : y === "tahan" ? bentuk("M70 104Q34 112 -8 142Q10 176 62 170Q86 142 70 104z", t) + lin("M58 124Q28 130 6 146M62 142Q38 148 20 158", 4, "#5C3B22") : bentuk("M64 98Q102 130 88 190Q74 200 62 188z", t) + lin("M78 134q6 24 -2 46M70 128q4 26 0 50", 4, "#5C3B22")}</g>`;
    const kelopak = y === "kena" || y === "tidur" || y === "senang" || y === "kalah";
    return lin("M96 212v12M88 224h18M146 212v12M136 224h20", 8, "#F08A3C") + bentuk("M44 142C44 88 74 74 120 74C166 74 196 88 196 142C196 194 168 216 120 216C72 216 44 194 44 142z", k) + `<path d="M78 128q42 -22 84 0q8 74 -42 80q-50 -6 -42 -80z" fill="#E9C79B"/>` + samar([[98, 146], [120, 150], [142, 146], [108, 166], [131, 166], [120, 184]].map(([x, v]) => lin(`M${x! - 8} ${v}q8 9 16 0`, 4, "#B98A5E")).join(""), 0.9) + sayap(1) + sayap(-1) +
      bentuk("M52 78L40 26L86 44H154L200 26L188 78C196 112 168 122 120 122C72 122 44 112 52 78z", k) + oval(88, 80, 31, 31, C.krem) + oval(152, 80, 31, 31, C.krem) + (kelopak ? mata(88, 152, 82, y, 15) : mata(86, 150, 82, y === "serang" ? "siaga" : y, 17)) + lin("M119 80h2", 7) + (y === "serang" ? lin("M58 48L108 66M182 48L132 66", 8) : "") + `<g fill="none" stroke="${C.kunyit}" stroke-width="5"><circle cx="88" cy="80" r="31"/><circle cx="152" cy="80" r="31"/></g><g fill="none" stroke="${C.tinta}" stroke-width="2.500"><circle cx="88" cy="80" r="34.500"/><circle cx="152" cy="80" r="34.500"/></g>` +
      bentuk(naik ? "M108 98H132L120 112zM112 112h16l-8 9z" : "M108 98H132L120 118z", C.kunyit) + g(120, 32, bentuk("M-44 6Q0 -12 44 6V22Q0 6 -44 22z", "#2A3A47") + bentuk("M-76 -4L0 -28L76 -4L0 20z", "#35495A") + lin("M0 -4Q46 -2 58 10V34", 5) + lin("M0 -4Q46 -2 58 10V34", 2.500, C.kunyit) + bentuk("M52 32h12l3 16h-18z", C.kunyit)) + (y === "kalah" ? tetes(184, 86) : "");
  },
};
export const gambarLawan = (id: IdLawan, y: Gaya = "siaga"): Gambar => ({ w: W, h: H, isi: `<ellipse cx="124" cy="${KAKI_LAWAN}" rx="78" ry="10" fill="${C.tinta}" opacity=".28"/>${GAMBAR[id](y)}` });
/** Hanya kepalanya, untuk tombol pilih lawan dan peta. */
const MUKA: Record<IdLawan, readonly [number, number, number]> = { bebi: [24, 0, 158], tapi: [4, 34, 144], cici: [30, 12, 148], joni: [36, 12, 160], oyen: [40, -4, 160], uhu: [34, -4, 172] };
export function mukaLawan(id: IdLawan, y: Gaya = "siaga"): Gambar { const [x, v, s] = MUKA[id]; return { w: s, h: s, isi: `<g transform="translate(${-x} ${-v})">${GAMBAR[id](y)}</g>` }; }
/** Bayangan hitam saja, untuk lawan yang belum terbuka dan untuk memeriksa siluetnya. */
export const siluet = (g0: Gambar, warna: string): Gambar => ({ ...g0, isi: `<filter id="sl"><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/><feFlood flood-color="${warna}" result="w"/><feComposite in="w" in2="SourceAlpha" operator="in"/></filter><g filter="url(#sl)">${g0.isi}</g>` });
