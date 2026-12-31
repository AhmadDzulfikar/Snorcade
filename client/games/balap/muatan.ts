import { bentuk, C, dataUrl, type Gambar, kotak, lin, oval } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";

/** Tips singkat. `pulau`: hanya berguna di Pulau Tempurung dengan item. */
export const TIPS: readonly { teks: string; pulau?: true }[] = [
  { teks: "Tahan Drift di tikungan. Makin lama ditahan, boost-nya makin panjang." },
  { teks: "Nempel di belakang kart lain bikin kamu makin ngebut." },
  { teks: "Gas tepat sebelum lampu terakhir, start kamu langsung melesat." },
  { teks: "Ghost hijau itu pembalap tercepat dari balapan terakhir. Dia nggak bisa nabrak kamu." },
  { teks: "Tekan G buat emote. Lawan yang dekat kadang membalas." },
  { teks: "Tekan Drift pas di bibir ramp buat gaya di udara. Mendaratnya jadi boost.", pulau: true },
  { teks: "Lap 2 airnya naik dan jalan pasirnya tenggelam. Manfaatkan di lap 1.", pulau: true },
  { teks: "Lap 3 kura-kuranya bangun. Siripnya terangkat jadi ramp raksasa!", pulau: true },
  { teks: "Jurus cuma bisa sekali per balapan. Tekan F, atau ketuk foto kamu di HP.", pulau: true },
  { teks: "Berdua? Jalan berdampingan dua detik, nanti dapat Boost Gandengan.", pulau: true },
  { teks: "Tudung Saji menangkis satu serangan. Simpan buat saat genting.", pulau: true },
  { teks: "Cilok mengejar yang di depanmu. Drift mendadak bisa mengecohnya.", pulau: true },
];

/** Kura-kura tidur dengan pulau kecil di punggungnya. */
const KULIT = "#A9C96A";
const palem = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s} 1)">${lin("M0 0Q8 -34 2 -66", 11)}${lin("M0 0Q8 -34 2 -66", 5, "#B07B4C")}${["M2 -66Q-26 -88 -48 -62Q-24 -72 2 -62z", "M2 -66Q30 -90 52 -62Q28 -72 2 -62z", "M2 -66Q-22 -108 -44 -98Q-20 -88 0 -62z", "M2 -66Q22 -110 46 -98Q22 -88 4 -62z"].map((d, i) => bentuk(d, i % 2 ? "#5FAF6E" : "#7CC27F")).join("")}</g>`;
const gambarKura: Gambar = { w: 620, h: 360, isi:
  bentuk("M508 236Q560 206 584 234Q560 250 520 258z", KULIT) + bentuk("M196 292Q150 350 96 338Q92 312 150 276z", "#8DB053") + bentuk("M424 292Q470 350 526 334Q522 306 468 276z", "#8DB053") +
  bentuk("M96 262Q104 108 312 104Q520 108 528 262Q312 316 96 262z", "#D98F2B") +
  `<g opacity=".55">${lin("M176 154L214 206L196 282M448 154L410 206L428 282M214 206H410M250 112L264 204M374 112L360 204", 6, "#8A5512")}</g>` + bentuk("M90 250Q312 306 534 250L538 270Q312 330 86 270z", C.kunyit) +
  // Pulaunya: pasir, bukit, air terjun, dan rumah kecil.
  bentuk("M152 142Q170 92 312 84Q454 92 474 142Q312 170 152 142z", "#FBE6BE") + bentuk("M196 124Q214 44 300 38Q392 34 430 122Q312 146 196 124z", "#7CC27F") + `<path d="M232 108Q250 62 300 56" fill="none" stroke="#A5DB95" stroke-width="9" stroke-linecap="round"/>` +
  bentuk("M322 62Q344 92 336 132L364 131Q366 88 344 58z", "#BFF1EA") + lin("M340 78Q348 100 346 122", 4, C.susu) +
  kotak(252, 86, 46, 34, 4, C.krem) + bentuk("M242 90L275 62L308 90z", C.tomat) + kotak(268, 98, 14, 22, 3, "#8A5A33") + palem(214, 128, 1) + palem(416, 126, -1) + palem(180, 138, -0.8) +
  // Kepalanya bersandar di air, matanya merem.
  bentuk("M42 236C38 178 78 146 128 150C176 154 196 192 190 236C184 278 150 296 112 292C70 288 46 274 42 236z", KULIT) + bentuk("M74 158Q100 122 144 134Q176 142 184 176Q130 158 74 158z", C.tomat) + lin("M112 136Q132 146 138 168", 7, C.susu) +
  lin("M66 220q14 13 29 0", 6) + lin("M122 224q14 13 29 0", 6) + oval(64, 248, 13, 9, C.permen, false) + oval(152, 252, 14, 9, C.permen, false) + lin("M92 260q11 8 22 0", 5) + oval(82, 240, 3, 2.5, C.tinta, false) + oval(92, 241, 3, 2.5, C.tinta, false) };

/**
 * Layar pembuka. Gelembung di hidungnya membesar sesuai kemajuan, lalu pecah saat arenanya siap.
 * Semua geraknya lewat transform CSS, jadi tetap halus walau komputernya sedang sibuk menyusun pulau.
 */
export class LayarMuat {
  readonly el: HTMLElement;
  private gelembung = h("i", { class: "gelembungTidur" });
  private pecah = false;
  constructor(o: { pulau: boolean; tenang: boolean }) {
    const pilihan = TIPS.filter((t) => o.pulau || !t.pulau);
    const tip = pilihan[Math.floor(Math.random() * pilihan.length)]!;
    this.el = h("div", { class: `layarMuat${o.tenang ? " tenang" : ""}`, role: "status", "aria-label": "Menyiapkan balapan" },
      h("div", { class: "kuraMuat" }, h("img", { src: dataUrl(gambarKura, 1.6), alt: "" }), this.gelembung), h("div", { class: "airMuat" }), h("p", {}, h("b", {}, "Tips"), tip.teks));
    this.kemajuan(0.18);
  }
  /** 0 sampai 1. */
  kemajuan(f: number) { if (!this.pecah) this.gelembung.style.setProperty("--besar", String(0.12 + f * 0.88)); }
  selesai() {
    if (this.pecah) return;
    this.kemajuan(1);
    this.pecah = true;
    audio.emit("muat.pecah", { tunda: 0.12 });
    this.el.classList.add("pecah");
    setTimeout(() => this.el.remove(), 780);
  }
}
