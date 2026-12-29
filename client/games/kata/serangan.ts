import { type GambarHewan, HEWAN_KATA, kataHidup, type Kelompok } from "../../../content/kata-hidup";
import { bentuk, C, dataUrl, garis, kotak, lin, oval } from "../../art/svg";
import { h } from "../../ui/dom";
import type { Gerak } from "./gerak";
import { suaraKata } from "./suara";

/** Pertunjukan serangan: huruf yang terbang, atau wujud asli dari Kata Hidup. */
const kecil = (isi: string, w = 100, t = 100) => dataUrl({ w, h: t, isi });
const g = (x: number, y: number, isi: string, d = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})">${isi}</g>`;
const muka = (x: number, y: number, j = 12) => oval(x - j, y, 3.500, 4.500, C.tinta, false) + oval(x + j, y, 3.500, 4.500, C.tinta, false) + lin(`M${x - 6} ${y + 8}q6 6 12 0`, 3.500);
/** Hewan yang melompat menghadap ke kanan. */
const HEWAN: Record<GambarHewan, () => string> = {
  kucing: () => lin("M14 74Q-4 60 6 40", 15) + lin("M14 74Q-4 60 6 40", 8, "#F08A3C") + oval(46, 74, 34, 20, "#F08A3C") + lin("M28 90v10M64 90l8 9", 13) + lin("M28 90v10M64 90l8 9", 6, "#F08A3C") + bentuk("M58 32L60 10L76 24zM88 24L104 10L104 34z", "#F08A3C") + oval(82, 46, 27, 23, "#F08A3C") + muka(86, 44) + lin("M36 60v10M48 58v10", 4, "#C96A22"),
  anjing: () => lin("M14 66Q2 50 8 38", 14) + lin("M14 66Q2 50 8 38", 7, "#B98A5E") + oval(46, 72, 34, 20, "#D9B48A") + lin("M28 88v12M64 88l8 11", 13) + lin("M28 88v12M64 88l8 11", 6, "#D9B48A") + oval(84, 44, 26, 24, "#D9B48A") + bentuk("M60 30Q46 34 54 60Q66 62 68 40z", "#8A5A33") + oval(104, 52, 11, 8, C.susu) + oval(110, 48, 4, 3.500, C.tinta, false) + oval(80, 40, 3.500, 4.500, C.tinta, false) + oval(94, 38, 3.500, 4.500, C.tinta, false),
  harimau: () => lin("M14 66Q-2 48 10 30", 16) + lin("M14 66Q-2 48 10 30", 9, "#F6A43C") + oval(48, 72, 37, 22, "#F6A43C") + lin("M28 90v11M68 90l9 10", 15) + lin("M28 90v11M68 90l9 10", 8, "#F6A43C") + oval(64, 22, 9, 9, "#F6A43C") + oval(104, 22, 9, 9, "#F6A43C") + oval(84, 44, 30, 27, "#F6A43C") + oval(86, 56, 14, 10, C.susu) + lin("M84 20v9M74 23l3 7M94 23l-3 7M34 56l3 13M48 52l2 14M60 58l1 10", 5) + muka(86, 42, 13),
  burung: () => bentuk("M20 60L-4 50L2 76z", "#5A9FC0") + oval(54, 58, 38, 27, "#7CC4E0") + bentuk("M36 52Q18 10 60 14Q74 34 62 56z", "#5A9FC0") + bentuk("M88 46L114 52L90 62z", C.kunyit) + oval(76, 48, 5, 6, C.tinta, false) + oval(74, 46, 2, 2, C.susu, false),
  paus: () => bentuk("M16 58Q-14 50 -12 28Q8 26 14 42Q22 24 38 32Q36 52 28 60z", "#4E7F9B") + bentuk("M16 62Q20 26 66 24Q114 24 116 60Q114 92 66 92Q26 92 16 62z", "#6FA3BE") + `<path d="M40 82Q80 92 114 66Q110 92 66 92Q50 92 40 82z" fill="${C.susu}"/>` + oval(94, 54, 4, 5, C.tinta, false) + lin("M92 70q10 4 18 -4", 4) + lin("M70 20q-2 -14 -14 -16M72 20q2 -14 14 -16", 5, "#7CC4E0"),
  ikan: () => bentuk("M30 54L2 32L6 78z", C.tomat) + oval(62, 54, 40, 26, "#F08A3C") + `<path d="M52 30q-10 24 0 48M70 28q-9 26 0 52" fill="none" stroke="${C.susu}" stroke-width="8"/>` + oval(62, 54, 40, 26, "none") + oval(86, 48, 4, 5, C.tinta, false) + bentuk("M52 28Q62 8 78 30z", C.tomat),
  kuda: () => lin("M12 62Q-6 66 0 90", 13) + lin("M12 62Q-6 66 0 90", 6, "#5A3C2A") + oval(46, 66, 36, 20, "#A9744A") + lin("M22 82l-6 18M34 84l2 16M62 84l10 15M72 80l16 12", 12) + lin("M22 82l-6 18M34 84l2 16M62 84l10 15M72 80l16 12", 5, "#A9744A") + bentuk("M64 58L80 18Q96 8 104 22L116 44Q112 54 100 48L90 72z", "#A9744A") + bentuk("M80 14Q62 24 58 54L70 56Q74 34 90 20z", "#5A3C2A") + oval(96, 28, 3.500, 4, C.tinta, false),
  katak: () => lin("M20 84Q-8 92 0 70Q16 62 30 74", 14) + lin("M20 84Q-8 92 0 70Q16 62 30 74", 7, "#68B795") + oval(56, 66, 42, 27, C.mint) + oval(46, 34, 14, 14, C.mint) + oval(80, 34, 14, 14, C.mint) + oval(48, 34, 5, 6, C.tinta, false) + oval(82, 34, 5, 6, C.tinta, false) + lin("M42 60q22 16 46 0", 5),
  ular: () => lin("M2 84Q20 60 38 80T74 78Q88 72 84 50", 26) + lin("M2 84Q20 60 38 80T74 78Q88 72 84 50", 17, "#7FB465") + oval(90, 38, 23, 17, "#7FB465") + lin("M112 40l14 -3M118 39l8 5", 4, C.tomat) + muka(92, 34, 9),
  kelinci: () => oval(16, 70, 10, 10, C.susu) + oval(46, 72, 32, 21, C.susu) + lin("M26 90h12M60 88l12 8", 13) + lin("M26 90h12M60 88l12 8", 6, C.susu) + g(74, 24, oval(0, 0, 8, 23, C.susu) + oval(0, 2, 3, 15, C.permen, false), -14) + g(92, 24, oval(0, 0, 8, 23, C.susu) + oval(0, 2, 3, 15, C.permen, false), 12) + oval(82, 54, 24, 21, C.susu) + muka(86, 52, 10),
  gajah: () => oval(44, 62, 42, 30, "#9FB4C0") + lin("M20 86v14M40 90v11M64 88v12", 18) + lin("M20 86v14M40 90v11M64 88v12", 11, "#9FB4C0") + lin("M100 56Q122 60 118 88Q114 98 104 92", 20) + lin("M100 56Q122 60 118 88Q114 98 104 92", 12, "#9FB4C0") + oval(84, 44, 27, 26, "#9FB4C0") + bentuk("M70 24Q44 20 46 50Q58 70 76 56z", "#B9C9D3") + oval(94, 40, 3.500, 4.500, C.tinta, false),
  beruang: () => oval(46, 68, 38, 25, "#8A5A33") + lin("M24 88v11M66 88l8 10", 16) + lin("M24 88v11M66 88l8 10", 9, "#8A5A33") + oval(64, 22, 10, 10, "#8A5A33") + oval(102, 22, 10, 10, "#8A5A33") + oval(83, 44, 29, 26, "#8A5A33") + oval(88, 54, 13, 10, "#D9B48A") + oval(90, 50, 4, 3, C.tinta, false) + oval(74, 40, 3.500, 4.500, C.tinta, false) + oval(96, 40, 3.500, 4.500, C.tinta, false),
};
const BENDA: Record<Exclude<Kelompok, "hewan">, (k: string) => string> = {
  api: () => bentuk("M8 54Q-12 30 -30 40Q-14 46 -18 56Q-40 54 -44 66Q-20 74 0 78z", "#F08A3C") + oval(48, 54, 40, 38, C.tomat) + oval(52, 56, 29, 27, "#F08A3C", false) + oval(56, 58, 18, 17, C.kunyit, false) + muka(56, 54, 11),
  air: () => bentuk("M-60 100Q-40 40 10 26Q56 14 84 44Q96 62 78 70Q74 50 50 54Q24 62 34 100z", "#5A9FC0") + bentuk("M-40 100Q-14 58 22 52Q4 74 16 100z", "#8CCBE2") + lin("M44 30q18 -2 30 14M20 36q-24 8 -38 30", 5, C.susu) + oval(98, 26, 7, 7, "#8CCBE2") + oval(110, 48, 5, 5, "#8CCBE2"),
  es: () => oval(50, 52, 44, 42, "#EAF6FA") + `<path d="M12 64Q46 104 90 68Q76 94 50 94T12 64z" fill="${"#CBE7F0"}"/>` + muka(54, 48, 13) + lin("M20 30l8 6M30 20l6 8", 5, "#A9D3E2"),
  batu: () => bentuk("M8 66L16 28L46 8L82 18L98 54L84 88L36 94z", "#8FA1A9") + `<path d="M8 66L36 94L84 88L98 54L70 70L36 70z" fill="#76858D"/>` + lin("M46 10L40 40L70 48M40 40L16 34", 4, "#5E6E76") + muka(56, 58, 12),
  angin: () => `<g fill="none" stroke="${C.tinta}" stroke-width="20" stroke-linecap="round"><path d="M6 18Q50 34 96 16M18 44Q50 58 84 42M30 68Q50 78 70 66M42 90q8 4 16 0"/></g><g fill="none" stroke="#DDEFF2" stroke-width="12" stroke-linecap="round"><path d="M6 18Q50 34 96 16M18 44Q50 58 84 42M30 68Q50 78 70 66M42 90q8 4 16 0"/></g>`,
  petir: () => bentuk("M58 -6L18 52H46L30 106L86 38H56L78 -6z", C.kunyit),
  makanan: (k) => (/apple|orange|tomato|potato/.test(k) ? oval(50, 56, 36, 34, k.startsWith("orange") ? "#F08A3C" : k.startsWith("potato") ? "#D9B48A" : C.tomat) + lin("M50 24Q50 12 58 6", 6, "#8A5A33") + bentuk("M54 18Q70 4 82 14Q72 28 54 18z", "#5FA98A") : /cake|bread|cheese/.test(k) ? bentuk("M6 74V44Q6 26 26 28Q46 8 74 24Q96 26 94 46V74z", "#D98F2B") + bentuk("M12 72V46Q14 34 28 36Q46 18 72 32Q88 34 88 48V72z", "#F6D9A0") : /pizza/.test(k) ? bentuk("M6 22Q50 2 96 22L52 98z", C.kunyit) + `<path d="M6 22Q50 2 96 22L92 32Q50 14 10 32z" fill="#C98A4B" ${garis}/>` + oval(40, 44, 7, 7, C.tomat) + oval(62, 48, 7, 7, C.tomat) + oval(52, 70, 6, 6, C.tomat) : /noodle|rice/.test(k) ? bentuk("M4 46H96Q92 92 50 92T4 46z", C.tomat) + lin("M16 44q8 -20 18 0q8 -22 18 0q8 -20 18 0q6 -16 14 0", 8) + lin("M16 44q8 -20 18 0q8 -22 18 0q8 -20 18 0q6 -16 14 0", 4, "#F6E3A8") + lin("M60 36L88 0M70 38L98 6", 5, "#8A5A33") : /banana/.test(k) ? bentuk("M10 20Q14 84 84 84Q96 82 92 72Q40 68 26 16z", "#FBD25A") : oval(50, 52, 40, 38, "#C98A4B") + oval(50, 52, 13, 12, "#8A5A33") + [[30, 36], [70, 34], [28, 64], [72, 68], [50, 80]].map(([x, y]) => oval(x!, y!, 5, 5, C.permen, false)).join("")),
  musik: () => lin("M34 78V18L84 8V68", 14) + lin("M34 78V18L84 8V68", 6, "#8C6BA8") + oval(24, 80, 17, 13, "#8C6BA8") + oval(74, 70, 17, 13, "#8C6BA8") + lin("M34 30L84 20", 8, "#8C6BA8"),
  cinta: () => bentuk("M50 94C-14 50 6 4 34 10Q48 14 50 30Q52 14 66 10C94 4 114 50 50 94z", "#F2708A") + lin("M22 32q2 -10 12 -12", 6, C.susu) + muka(52, 44, 13),
};
const gambarHidup = (kel: Kelompok, k: string) => (kel === "hewan" ? kecil(`<g transform="translate(10 4)">${HEWAN[HEWAN_KATA[k] ?? "kucing"]()}</g>`, 134, 112) : kecil(`<g transform="translate(${kel === "air" ? 64 : kel === "api" ? 48 : 6} 10)">${BENDA[kel](k)}</g>`, kel === "air" ? 190 : kel === "api" ? 146 : 112, 122));

export interface Sasaran { x: number; y: number }
export interface OpsiSerangan {
  lapis: HTMLElement;
  gerak: Gerak;
  dari: Sasaran;
  ke: Sasaran;
  kata: string;
  /** Tingkat pertunjukan menurut panjang katanya, 1 sampai 4. */ tingkat: 1 | 2 | 3 | 4;
  /** Dipanggil saat pukulannya mengenai lawan. `akhir` untuk pukulan yang terakhir. */ kena: (akhir: boolean) => void;
}
export const tingkatSerangan = (n: number): 1 | 2 | 3 | 4 => (n >= 9 ? 4 : n >= 7 ? 3 : n >= 5 ? 2 : 1);
/** Lama satu pertunjukan, dalam milidetik. */
export const LAMA_SERANG = { 1: 600, 2: 900, 3: 1300, 4: 2000 } as const;

export async function mainkanSerangan(o: OpsiSerangan): Promise<void> {
  const { gerak, lapis } = o;
  const hidup = kataHidup(o.kata);
  const lama = LAMA_SERANG[o.tingkat];
  const kanan = o.ke.x > o.dari.x;
  const taruh = (el: HTMLElement, x: number, y: number) => { el.style.left = `${x}px`; el.style.top = `${y}px`; lapis.append(el); return el; };
  const lebar = Math.abs(o.ke.x - o.dari.x);
  if (hidup) {
    const kel = hidup.kelompok;
    const besar = 1.1 + o.tingkat * 0.16;
    const img = h("img", { class: `hidup hidup-${kel}`, src: gambarHidup(kel, hidup.kata), alt: "" });
    img.style.setProperty("--besar", String(besar));
    const b = kanan ? 1 : -1;
    const balik = `scaleX(${b})`;
    const dx = o.ke.x - o.dari.x;
    const dy = o.ke.y - o.dari.y;
    suaraKata.hidup(kel);
    const pukul = async (el: HTMLElement, k: Keyframe[], ms: number) => { await gerak.main(el, k, ms, { easing: "linear", fill: "forwards" }); };
    const saat = lama * 0.62;
    if (kel === "batu" || kel === "petir") {
      // Jatuh dari atas kepala lawan.
      taruh(img, o.ke.x, o.ke.y);
      const tinggi = Math.max(240, o.ke.y + 80);
      await pukul(img, kel === "batu" ? [{ transform: `translateY(${-tinggi}px) rotate(-30deg)` }, { transform: "translateY(0) rotate(20deg)" }] : [{ transform: `translateY(${-tinggi}px) scaleY(1.8)`, opacity: 0.4 }, { transform: "translateY(-20px) scaleY(1.3)", opacity: 1 }], kel === "petir" ? saat * 0.5 : saat);
    } else if (kel === "air" || kel === "angin") {
      // Menyapu sepanjang panggung.
      taruh(img, o.dari.x, o.ke.y + 20);
      await pukul(img, [{ transform: `${balik} scale(0.4)`, opacity: 0.6 }, { transform: `translateX(${dx * 0.5}px) ${balik} scale(1.15) ${kel === "angin" ? "skewX(12deg)" : ""}`, opacity: 1 }, { transform: `translateX(${dx}px) ${balik} scale(1.35) ${kel === "angin" ? "skewX(-12deg)" : ""}` }], saat);
    } else if (kel === "hewan" || kel === "cinta") {
      // Melompat-lompat ke arah lawan.
      taruh(img, o.dari.x, o.dari.y + 20);
      const n = 3;
      const k: Keyframe[] = [{ transform: `${balik} scale(0.3)` }];
      for (let i = 1; i <= n; i++) k.push({ transform: `translate(${(dx * (i - 0.5)) / n}px, ${(dy * (i - 0.5)) / n - 78}px) ${balik} rotate(${-8}deg)` }, { transform: `translate(${(dx * i) / n}px, ${(dy * i) / n}px) ${balik} scale(1.1, 0.88)` });
      await pukul(img, k, saat);
    } else {
      // Dilempar melengkung.
      taruh(img, o.dari.x, o.dari.y);
      await pukul(img, [{ transform: `${balik} scale(0.4)` }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 96}px) ${balik} rotate(${kel === "api" ? 0 : 200}deg) scale(1.1)` }, { transform: `translate(${dx}px, ${dy}px) ${balik} rotate(${kel === "api" ? 0 : 360}deg)` }], saat);
    }
    o.kena(true);
    void gerak.main(img, [{ opacity: 1, filter: "brightness(1.6)" }, { opacity: 0, transform: `translate(${kel === "batu" || kel === "petir" ? 0 : dx}px, ${kel === "batu" || kel === "petir" || kel === "air" || kel === "angin" ? 0 : dy}px) scale(1.7)` }], 260, { fill: "forwards" }).then(() => img.remove());
    percik(o, o.tingkat * 3 + 4);
    await gerak.tunggu(lama - saat);
    return;
  }
  // Huruf-hurufnya terbang satu per satu.
  const huruf = o.kata.toUpperCase().match(/QU|./g) ?? [];
  const n = huruf.length;
  const jeda = (lama * 0.62) / n;
  await Promise.all(huruf.map(async (x, i) => {
    const el = taruh(h("b", { class: `peluru t${o.tingkat}` }, x), o.dari.x, o.dari.y);
    // Lengkungannya tidak pernah sampai ke bar darah dan nomor ronde.
    const naik = Math.min(40 + lebar * 0.12 + (i % 2) * 34, (o.dari.y + o.ke.y) / 2 - 78);
    const terbang = lama * 0.38;
    suaraKata.lempar(i);
    await gerak.main(el, [{ transform: "scale(0.2)", opacity: 0 }, { transform: `translate(${(o.ke.x - o.dari.x) * 0.45}px, ${(o.ke.y - o.dari.y) * 0.45 - naik}px) rotate(${kanan ? 140 : -140}deg) scale(1.1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${o.ke.x - o.dari.x}px, ${o.ke.y - o.dari.y + ((i % 3) - 1) * 20}px) rotate(${kanan ? 340 : -340}deg)`, opacity: 1 }], terbang, { delay: i * jeda, easing: "linear" });
    el.remove();
    o.kena(i === n - 1);
    if (o.tingkat >= 2) percik(o, o.tingkat, i);
  }));
  if (o.tingkat === 4) ledakan(o);
}
function percik(o: OpsiSerangan, n: number, benih = 0) {
  if (o.gerak.tenang) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + benih;
    const el = h("i", { class: `percik p${(i + benih) % 3}` });
    el.style.left = `${o.ke.x}px`;
    el.style.top = `${o.ke.y}px`;
    o.lapis.append(el);
    void o.gerak.main(el, [{ transform: "scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * (56 + o.tingkat * 18)}px, ${Math.sin(a) * (44 + o.tingkat * 16)}px) scale(0.2)`, opacity: 0 }], 420).then(() => el.remove());
  }
}
function ledakan(o: OpsiSerangan) {
  if (o.gerak.tenang) return;
  const el = h("img", { class: "ledakan", src: dataUrl({ w: 200, h: 200, isi: bentuk(`M${Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 58 : 94; const a = (i / 24) * Math.PI * 2; return `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`; }).join("L")}z`, C.kunyit) + oval(100, 100, 40, 40, C.susu) + kotak(0, 0, 0, 0, 0, "none", false) }), alt: "" });
  el.style.left = `${o.ke.x}px`;
  el.style.top = `${o.ke.y}px`;
  o.lapis.append(el);
  suaraKata.ledak();
  void o.gerak.main(el, [{ transform: "scale(0.2) rotate(-20deg)", opacity: 1 }, { transform: "scale(1.5) rotate(8deg)", opacity: 1, offset: 0.55 }, { transform: "scale(1.8) rotate(14deg)", opacity: 0 }], 440, { fill: "forwards" }).then(() => el.remove());
}
export const PRATINJAU_HIDUP = (kel: Kelompok, k: string) => gambarHidup(kel, k);
