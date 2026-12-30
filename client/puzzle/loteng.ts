import { bentuk, C, type Gambar, garis, kotak, lin, oval } from "../art/svg";

/** Loteng Gajah: malam hujan, jendela besar, rak, dan satu meja kayu dengan lampu hangat. */
const KAYU = "#8A5A33";
const g = (x: number, y: number, isi: string, putar = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${s})">${isi}</g>`;
/** Papan dinding, bisa diulang ke samping dan ke bawah. */
export const papanDinding = (): Gambar => {
  let isi = `<rect width="320" height="256" fill="#6E4530"/>`;
  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    isi += `<rect y="${y}" width="320" height="64" fill="${["#74492F", "#6A422B", "#704630", "#663F2A"][i]}"/><rect y="${y}" width="320" height="4" fill="#3F2517"/><rect y="${y + 4}" width="320" height="3" fill="#8C5C3E" opacity=".6"/><rect x="${[70, 230, 150, 300][i]}" y="${y}" width="4" height="64" fill="#3F2517"/>` +
      `<path d="M0 ${y + 26}q80 -9 160 0t160 0M0 ${y + 46}q80 7 160 0t160 0" fill="none" stroke="#4E2F1D" stroke-width="2" opacity=".55"/>` + [[70, -10], [70, 14], [230, -10], [230, 14]].map(([x, d]) => `<circle cx="${(x! + d! + i * 80) % 320}" cy="${y + 34}" r="2.500" fill="#3F2517"/>`).join("");
  }
  return { w: 320, h: 256, isi };
};
/** Pemandangan di balik jendela: kota kecil di malam hujan. */
export const langitHujan = (): Gambar => ({ w: 300, h: 460, isi: `<defs><linearGradient id="lh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2C4A"/><stop offset=".6" stop-color="#35557A"/><stop offset="1" stop-color="#4F7A92"/></linearGradient></defs><rect width="300" height="460" fill="url(#lh)"/><circle cx="214" cy="96" r="54" fill="#FFE9B0" opacity=".16"/><circle cx="214" cy="96" r="34" fill="#FFE9B0" opacity=".85"/><path d="M120 120q10 -34 44 -26q18 -30 50 -12q36 -12 46 18q26 4 22 24q-80 14 -162 -4z" fill="#2B4262" opacity=".92"/><path d="M-20 196q12 -30 46 -22q22 -26 52 -6q30 -8 38 16q22 6 14 22q-80 12 -150 -10z" fill="#28405F"/>` +
  `<path d="M0 470V372q40 -34 92 -20t96 -16t112 14V470z" fill="#24415A"/>` + [[24, 330, 44, 70], [84, 312, 40, 90], [142, 336, 52, 70], [212, 318, 46, 90]].map(([x, y, w, h], i) => `<path d="M${x! - 7} ${y}L${x! + w! / 2} ${y! - 30}L${x! + w! + 7} ${y}z" fill="#1B2F45"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#20364E"/>` + [[8, 14], [w! - 20, 14], [8, 40], [w! - 20, 40]].map(([a, b], k) => ((k + i) % 3 ? `<rect x="${x! + a!}" y="${y! + b!}" width="12" height="15" rx="2" fill="#FFD58A"/>` : `<rect x="${x! + a!}" y="${y! + b!}" width="12" height="15" rx="2" fill="#15263A"/>`)).join("")).join("") + `<path d="M0 470V404q70 -22 150 -8t150 -10V470z" fill="#17293B"/>` });
/** Bingkai jendela dengan puncak melengkung. Kacanya kosong, diisi pemandangan dan hujan di belakangnya. */
export const bingkaiJendela = (): Gambar => ({ w: 300, h: 460, isi: `<path d="M14 410V150A136 136 0 0 1 286 150V410z M34 398V150A116 116 0 0 1 266 150V398z" fill="${KAYU}" fill-rule="evenodd" ${garis}/>` + lin("M150 36V398M34 152H266M34 276H266", 13) + lin("M150 36V398M34 152H266M34 276H266", 6, KAYU) + kotak(2, 400, 296, 26, 7, "#A9713F") +
  // Pot kecil dan cangkir di ambang jendela.
  g(70, 400, bentuk("M0 -28C-18 -44 -22 -66 -8 -82C6 -66 8 -44 0 -28z", "#5FA98A") + bentuk("M4 -28C8 -52 22 -62 36 -60C34 -42 22 -30 4 -28z", "#6FBE9B") + bentuk("M-20 -30H24L18 0H-14z", C.tomat)) + g(226, 400, kotak(-17, -30, 34, 30, 6, C.mint) + `<path d="M17 -23q16 0 16 10t-16 9" fill="none" ${garis}/>`) });
/** Meja bundar dilihat dari depan, tepi atasnya melengkung. */
export const mejaBundar = (): Gambar => ({ w: 760, h: 130, isi: `<ellipse cx="380" cy="118" rx="376" ry="92" fill="#4A2E1A" ${garis}/><ellipse cx="380" cy="104" rx="374" ry="90" fill="#8A5A33" ${garis}/><ellipse cx="380" cy="108" rx="330" ry="72" fill="none" stroke="#6B4429" stroke-width="4" opacity=".8"/><path d="M60 92q150 -34 310 -30M420 62q160 2 270 44M160 122q200 -22 420 -4" fill="none" stroke="#6B4429" stroke-width="3" opacity=".7"/>` });
/** Lampu gantung di atas meja. */
export const lampuLoteng = (): Gambar => ({ w: 150, h: 160, isi: lin("M75 0V60", 7) + bentuk("M56 58H94L132 118H18z", C.tomat) + `<path d="M62 66L36 110" fill="none" stroke="#FFFDF6" stroke-width="5" opacity=".4" stroke-linecap="round"/><ellipse cx="75" cy="118" rx="57" ry="11" fill="#FFE3A1" ${garis}/>` + kotak(62, 46, 26, 16, 5, C.kunyit) });
export const kursiKosong = (): Gambar => ({ w: 90, h: 100, isi: bentuk("M16 100V34Q16 12 45 12T74 34V100z", KAYU) + lin("M32 34V92M45 30V92M58 34V92", 5, "#5B3820") + oval(45, 14, 6, 6, C.kunyit) });
/** Kotak misteri: gambar yang masih rahasia sampai puzzlenya dimulai. */
export const kotakMisteri = (): Gambar => ({ w: 240, h: 180, isi: `<rect width="240" height="180" fill="#7A4E9E"/>` + Array.from({ length: 12 }, (_, i) => g(20 + (i % 4) * 66, 24 + Math.floor(i / 4) * 66, `<path d="M-17 -17H-6C-11 -28 11 -28 6 -17H17V-6C28 -11 28 11 17 6V17H-17z" fill="#8F62B5"/>`, i * 37)).join("") + lin("M92 66Q94 34 122 34Q152 36 150 64Q148 84 122 94V110", 26) + lin("M92 66Q94 34 122 34Q152 36 150 64Q148 84 122 94V110", 15, C.kunyit) + oval(122, 140, 12, 12, C.kunyit) });
/** Contoh satu keping untuk tiap gaya, dipakai di tombolnya. */
export const DADU = (): Gambar => ({ w: 48, h: 48, isi: `<g transform="rotate(-10 24 24)">` + kotak(8, 8, 32, 32, 8, C.susu) + [[17, 17], [31, 17], [24, 24], [17, 31], [31, 31]].map(([x, y]) => oval(x!, y!, 3, 3, C.tomat, false)).join("") + "</g>" });
/** Bingkai kayu yang dibawa gajah saat puzzlenya selesai. */
export const pakuBingkai = (): Gambar => ({ w: 60, h: 40, isi: lin("M30 8L6 36M30 8L54 36", 4) + oval(30, 8, 6, 6, C.kunyit) });
