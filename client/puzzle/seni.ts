import { bentuk, C, type Gambar, lin, oval } from "../art/svg";

const g = (x: number, y: number, isi: string, putar = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${s})">${isi}</g>`;
export const KAIN = [{ nama: "Beludru hijau", warna: "#2F5D50" }, { nama: "Biru malam", warna: "#2B4562" }, { nama: "Anggur", warna: "#6B3048" }, { nama: "Pasir", warna: "#C9B48C" }] as const;
export type GayaTangan = "buka" | "jepit" | "tunjuk";
/** Tangan kecil dengan lengan baju sewarna pemainnya. Titik kerjanya di (24, 16). */
export function tangan(j: GayaTangan, warna: string): Gambar {
  const kulit = "#F8CBA6";
  const lengan = bentuk("M44 74L70 66L92 96L58 108z", warna) + bentuk("M40 70Q54 58 68 62L72 72Q58 74 46 82z", C.susu);
  const isi = j === "tunjuk" ? lin("M46 62L24 18", 19) + lin("M46 62L24 18", 11, kulit) + bentuk("M36 52Q34 38 46 38Q58 36 64 50Q70 64 60 72Q48 78 40 68z", kulit) + lin("M52 42q6 6 4 12M60 46q5 6 2 12", 3)
    : j === "jepit" ? bentuk("M20 14Q28 8 34 18L46 38Q62 38 66 52Q68 68 56 74Q42 78 36 64L22 30Q16 20 20 14z", kulit) + lin("M16 24Q22 34 34 40", 13) + lin("M16 24Q22 34 34 40", 6, kulit) + lin("M52 46q6 5 4 12", 3)
      : lin("M38 48L14 26M44 42L28 12M52 42L46 8M60 46L62 18", 16) + lin("M38 48L14 26M44 42L28 12M52 42L46 8M60 46L62 18", 8, kulit) + bentuk("M34 48Q40 36 54 38Q68 40 68 56Q68 72 54 74Q40 76 34 62z", kulit) + `<path d="M38 46Q50 38 64 46L62 60H40z" fill="${kulit}"/>`;
  return { w: 100, h: 112, isi: lengan + isi };
}
export const cangkirTeh = (): Gambar => ({ w: 190, h: 170, isi: oval(90, 92, 82, 70, "#F3E3C3") + `<ellipse cx="90" cy="92" rx="64" ry="54" fill="none" stroke="#D9C39A" stroke-width="5"/>` + `<path d="M132 84q46 -6 44 22t-50 22" fill="none" stroke="${C.tinta}" stroke-width="20"/><path d="M132 84q46 -6 44 22t-50 22" fill="none" stroke="${C.mint}" stroke-width="11"/>` + oval(88, 88, 50, 44, C.mint) + oval(88, 88, 39, 34, "#B5713A") + `<ellipse cx="78" cy="78" rx="17" ry="9" fill="#D99A5C" opacity=".8"/>` });
export const gunting = (): Gambar => ({ w: 210, h: 130, isi: lin("M88 74L196 26M88 58L196 100", 17) + lin("M88 74L196 26M88 58L196 100", 9, "#D9E3E6") + `<circle cx="44" cy="96" r="24" fill="none" stroke="${C.tinta}" stroke-width="20"/><circle cx="44" cy="96" r="24" fill="none" stroke="${C.tomat}" stroke-width="11"/><circle cx="44" cy="34" r="24" fill="none" stroke="${C.tinta}" stroke-width="20"/><circle cx="44" cy="34" r="24" fill="none" stroke="${C.tomat}" stroke-width="11"/>` + lin("M64 82L96 62M64 48L96 70", 17) + lin("M64 82L96 62M64 48L96 70", 9, C.tomat) + oval(98, 66, 7, 7, C.kunyit) });
/** Ujung belalai yang mengintip dari tepi meja, kadang menyodorkan keping. */
export const belalai = (keping: boolean): Gambar => ({ w: 240, h: 200, isi: lin("M240 150C180 160 150 150 128 110C112 80 92 74 74 84", 62) + lin("M240 150C180 160 150 150 128 110C112 80 92 74 74 84", 54, "#C97B9A") + lin("M196 128q-2 20 4 38M166 118q-8 18 -4 34M140 96q-16 12 -20 26", 4, "#A85E7E") + oval(70, 88, 19, 25, "#E3A5BD") + oval(64, 82, 4, 6, "#8E4C68", false) + oval(66, 98, 4, 6, "#8E4C68", false) +
  (keping ? g(34, 74, bentuk("M-24 -22H-7C-13 -36 13 -36 7 -22H24V-6C38 -12 38 14 24 8V24H-24z", C.kunyit), -12) : "") });
/** Serat kayu meja. Bisa diulang ke segala arah. */
export function kayuMeja(): HTMLCanvasElement {
  const N = 512;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const k = c.getContext("2d")!;
  k.fillStyle = "#6B4429";
  k.fillRect(0, 0, N, N);
  let a = 41;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  // Empat papan selebar 128, masing-masing dengan warna yang sedikit berbeda.
  for (let p = 0; p < 4; p++) {
    k.fillStyle = `rgba(${p % 2 ? "255,214,160" : "30,14,4"},${0.05 + r() * 0.06})`;
    k.fillRect(0, p * 128, N, 128);
    for (let i = 0; i < 26; i++) {
      const y = p * 128 + 5 + r() * 118;
      const [f, t] = [1 + Math.floor(r() * 2), 2 + r() * 5];
      k.strokeStyle = `rgba(${r() < 0.6 ? "48,26,12" : "190,136,88"},${0.1 + r() * 0.2})`;
      k.lineWidth = 0.8 + r() * 2;
      k.beginPath();
      const g0 = r() * 6;
      for (let x = -16; x <= N + 16; x += 16) { const v = y + Math.sin((x / N) * Math.PI * 2 * f + g0) * t; if (x >= 0) k.lineTo(x, v); else k.moveTo(x, v); }
      k.stroke();
    }
    k.fillStyle = "rgba(28,14,6,0.55)"; k.fillRect(0, p * 128, N, 3);
    k.fillStyle = "rgba(255,220,170,0.1)"; k.fillRect(0, p * 128 + 3, N, 2);
    const s = Math.floor(r() * N);
    k.fillStyle = "rgba(28,14,6,0.5)"; k.fillRect(s, p * 128, 3, 128);
  }
  return c;
}
/** Kain papan: anyaman halus. */
export function kain(warna: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const k = c.getContext("2d")!;
  k.fillStyle = warna;
  k.fillRect(0, 0, 128, 128);
  let a = 7;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { k.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; k.fillRect(Math.floor(r() * 128), Math.floor(r() * 128), 1 + r() * 2, 1); }
  return c;
}
/** Gajah menggunting, untuk layar tunggu. */
export const gajahGunting = (buka: boolean): Gambar => ({ w: 300, h: 230, isi: `<ellipse cx="118" cy="214" rx="96" ry="11" fill="${C.tinta}" opacity=".25"/>` + bentuk("M30 210C22 130 48 60 118 56C188 60 210 130 204 210q-22 8 -44 0v-26H78v26q-26 8 -48 0z", "#C97B9A") + bentuk("M54 86C8 60 -2 132 34 150C54 154 62 124 62 104z", "#E3A5BD") + bentuk("M168 84C214 58 226 130 190 148C170 152 162 124 160 104z", "#E3A5BD") + oval(92, 108, 10, 11, C.susu) + oval(134, 108, 10, 11, C.susu) + oval(94, 110, 5, 6, C.tinta, false) + oval(136, 110, 5, 6, C.tinta, false) + bentuk("M44 152Q112 184 182 152L186 172Q112 204 40 172z", C.kunyit) + [[70, 168], [112, 178], [152, 168]].map(([x, y]) => oval(x!, y!, 5, 5, C.krem, false)).join("") +
  lin("M114 126C116 158 150 166 178 146C190 138 200 136 208 142", 42) + lin("M114 126C116 158 150 166 178 146C190 138 200 136 208 142", 34, "#C97B9A") + g(212, 132, `<g transform="scale(.62)">` + g(0, 0, gunting().isi, 0, 1) + "</g>", buka ? -8 : 2) + (buka ? "" : lin("M262 122l10 -8M266 136h13", 4, C.kunyit)) });
