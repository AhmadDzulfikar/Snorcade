import { HEWAN, hewanUtuh } from "../../../art/hewan";
import { dinding, dindingFoto, karpet } from "../../../art/perabot";
import { C, lin } from "../../../art/svg";
import { awan, b, benih, F, g, koinHewan, o, r, samar, ulang } from "../../seni/alat";
import type { DataLatar } from "../latar";

const zzz = (x: number, y: number) => ulang(3, (i) => g(lin("M-6 -7H6L-6 7H6", 4, C.krem), x + i * 20, y - i * 24, -8, 0.8 + i * 0.35));
/** Lobby kita dilihat dari depan: dinding, karpet, dan dua mesin yang tidur di kejauhan. */
const lobby: DataLatar = {
  id: "lobby", nama: "Lobby", kategori: "snorcade", urut: 1,
  cahaya: { arah: [-0.3, -0.95], warna: [1, 0.93, 0.78], terang: 0.74 },
  belakang: () => {
    const d = dinding();
    const k = karpet();
    return `<rect width="1280" height="720" fill="${C.krem}"/>` + ulang(4, (i) => g(d.isi, i * 358 - 40, -6, 0, 1.4)) + g(dindingFoto().isi, 380, 34, 0, 1.18) +
      // Karpet dibuat miring menjauh.
      `<rect y="292" width="1280" height="430" fill="${C.karpet}"/><g transform="translate(0 292) scale(1.250 .62)">${ulang(3, (i) => g(k.isi, i * 512, 0))}${ulang(3, (i) => g(k.isi, i * 512, 512))}</g>` + samar(r(0, 292, 1280, 40, 0, C.tinta, "", 0), 0.18) + r(0, 286, 1280, 8, 0, C.tinta, "", 0);
  },
  tengah: () => g(hewanUtuh(HEWAN.katak, "tidur").isi, 116, 236, 0, 1.12) + zzz(368, 266) + g(hewanUtuh(HEWAN.kura, "tidur").isi, 900, 226, 0, 1.12) + zzz(1168, 262) +
    // Lampu gantung hangat.
    `<defs><radialGradient id="lb"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".75"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></radialGradient></defs>` + [250, 1030].map((x) => `<circle cx="${x}" cy="120" r="210" fill="url(#lb)"/>` + lin(`M${x} -10V72`, 5) + b(`M${x - 46} 112Q${x - 42} 70 ${x} 70T${x + 46} 112z`, C.tomat, C.tinta, 5) + o(x, 116, 17, 13, "#FFF6D8", C.tinta, 4)).join(""),
  depan: () => // Sandaran sofa dan tanaman di pinggir.
    b("M-30 740V668Q-26 612 60 612H270Q322 612 322 668V740z", "#E8674F", C.tinta, 6) + lin("M172 630V740", 5, "#A92D1A") + o(110, 664, 6, 6, C.kunyit) + o(244, 664, 6, 6, C.kunyit) +
    g(ulang(7, (i) => g(b("M0 0Q-26 -54 0 -122Q26 -54 0 0z", i % 2 ? "#6BAE86" : "#5FA07A", C.tinta, 5), 0, 0, -78 + i * 26)), 1112, 690, 0, 1.1) + b("M1044 676H1180L1164 740H1060z", C.kunyit, C.tinta, 6),
};
/** Pulau di atas punggung kura-kura raksasa. Matahari sore dari kanan. */
const pulau: DataLatar = {
  id: "pulau", nama: "Pulau Tempurung", kategori: "snorcade", urut: 3,
  cahaya: { arah: [0.85, -0.5], warna: [1, 0.74, 0.5], terang: 0.68 },
  belakang: () => `<defs><linearGradient id="sr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2895F"/><stop offset=".55" stop-color="#FFC28A"/><stop offset="1" stop-color="#FFE4B4"/></linearGradient></defs><rect width="1280" height="720" fill="url(#sr)"/>` +
    o(1010, 300, 104, 104, "#FFF0C6", "", 0) + samar(o(1010, 300, 168, 168, "#FFF0C6", "", 0), 0.3) + samar(awan(240, 110, 1.6, "#FFE9CF", "", 0) + awan(700, 70, 1.15, "#FFE9CF", "", 0) + awan(1160, 130, 1, "#FFE9CF", "", 0), 0.85) +
    r(0, 392, 1280, 340, 0, "#3F9AA8", "", 0) + samar(ulang(9, (i) => lin(`M${900 + ((i * 53) % 220) - 60} ${404 + i * 13}h${70 - i * 4}`, 6, "#FFE4B4")), 0.85) + samar(ulang(26, (i) => lin(`M${(i * 173) % 1280} ${410 + ((i * 37) % 150)}h34`, 4, "#8FD0D2")), 0.7),
  tengah: () => // Tempurung raksasa dengan hutan kecil, dan kepalanya menengok ke kita.
    b("M330 470C340 300 470 190 660 190S980 300 992 470z", "#5F9E57", "#2C4453", 6) + samar(lin("M420 440Q520 350 640 372T900 430M480 330Q600 262 760 312", 9, "#4A8347"), 0.8) + b("M330 470C350 420 470 442 560 430T760 436T992 470L1000 492H322z", "#D98F2B", "#2C4453", 6) +
    [[520, 250, 0.9], [650, 206, 1.1], [796, 250, 0.95]].map(([x, y, s]) => g(lin("M0 0Q8 -44 -2 -84", 15, "#2C4453") + lin("M0 0Q8 -44 -2 -84", 8, "#A5713F") + ulang(6, (i) => g(b("M0 0Q34 -26 70 2Q36 -4 0 0z", "#4E9455", "#2C4453", 4), -2, -84, -190 + i * 40)), x!, y!, 0, s!)).join("") +
    b("M300 486Q650 454 1016 486Q1030 540 980 556H340Q288 540 300 486z", "#B9783F", "#2C4453", 6) +
    g(b("M130 30C90 60 40 56 4 66", "none", "#2C4453", 70) + b("M130 30C90 60 40 56 4 66", "none", "#B9CF6E", 58) + o(-20, 38, 92, 76, "#B9CF6E", "#2C4453", 6) + o(-52, 22, 19, 21, C.susu, "#2C4453", 5) + o(10, 20, 19, 21, C.susu, "#2C4453", 5) + o(-50, 26, 9, 11, C.tinta, "", 0) + o(12, 24, 9, 11, C.tinta, "", 0) + o(-53, 21, 3, 3, C.susu, "", 0) + o(9, 19, 3, 3, C.susu, "", 0) + lin("M-44 60q24 20 46 0", 6, "#2C4453") + o(-82, 52, 13, 9, C.permen, "", 0) + o(40, 52, 13, 9, C.permen, "", 0), 220, 430) +
    // Pasir tempat kita berdiri.
    b("M-20 740V612Q180 566 420 596T900 586T1300 602V740z", "#F2D29B", "#2C4453", 6) + samar(lin("M-10 624Q190 580 420 610T900 600T1290 616", 8, C.susu), 0.9),
  depan: () => // Daun kelapa menjuntai dan pagar tali.
    g(ulang(4, (i) => g(b("M0 0Q74 -62 166 -8Q80 -22 0 0z", i % 2 ? "#4E9455" : "#5FA960", C.tinta, 5) + lin("M10 -4Q80 -34 148 -10", 3), 0, 0, 14 + i * 24)), -26, 30, 0, 1.25) + g(ulang(3, (i) => g(b("M0 0Q-74 -62 -166 -8Q-80 -22 0 0z", i % 2 ? "#4E9455" : "#5FA960", C.tinta, 5), 0, 0, -12 - i * 26)), 1306, 6, 0, 1.15) +
    [[44, 0], [208, 1], [1086, 2], [1244, 3]].map(([x]) => r(x! - 13, 622, 26, 120, 10, "#C98A4B", C.tinta, 6) + o(x!, 624, 15, 12, C.krem, C.tinta, 5)).join("") + ["M44 652Q126 700 208 652", "M1086 652Q1166 700 1244 652"].map((d) => lin(d, 13) + lin(d, 6, C.krem)).join(""),
};
/** Ruang penyimpanan koin. Cahaya emasnya memantul dari bawah. */
const koin: DataLatar = {
  id: "koin", nama: "Ruang Koin", kategori: "snorcade", urut: 4,
  cahaya: { arah: [0, 0.9], warna: [1, 0.8, 0.42], terang: 0.6 },
  belakang: () => `<defs><linearGradient id="kn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A4D"/><stop offset=".6" stop-color="#74465A"/><stop offset="1" stop-color="#D9903A"/></linearGradient></defs><rect width="1280" height="720" fill="url(#kn)"/>` +
    // Rak brankas bulat di dinding.
    ulang(7, (i) => ulang(3, (j) => g(o(0, 0, 58, 58, "#4E3858", "#2A1E3A", 6) + o(0, 0, 40, 40, "#614566", "#2A1E3A", 4) + samar(koinHewan(0, 0, 25, (["katak", "kudanil", "kura"] as const)[(i + j) % 3]!, 0, 4), 0.72), 60 + i * 194 + (j % 2) * 92 - 40, 74 + j * 136))) + samar(o(640, 720, 700, 240, "#FFC65A", "", 0), 0.35),
  tengah: () => {
    const a = benih(21);
    const H = ["katak", "kudanil", "kura"] as const;
    // Dua gunung koin di kiri dan kanan, lembah di tengah untuk orangnya.
    const bukit = Array.from({ length: 120 }, (_, i) => { const x = a() * 1340 - 30; const t = Math.abs(x - 640) / 640; const puncak = 640 - t ** 1.5 * 330; return { x, y: puncak + a() * (760 - puncak), i }; }).sort((p, q) => p.y - q.y);
    return b(`M-20 740V300Q90 290 200 430T470 610Q640 660 810 610T1080 430T1300 300V740z`, "#C98A1E", F.gusiTua, 0) + bukit.map((k) => koinHewan(k.x, k.y, 34 + a() * 13, H[k.i % 3]!, a() * 70 - 35, 4)).join("");
  },
  depan: () => koinHewan(74, 690, 74, "kudanil", -14, 6) + koinHewan(204, 724, 58, "katak", 18, 6) + koinHewan(1206, 690, 76, "kura", 12, 6) + koinHewan(1078, 726, 56, "kudanil", -16, 6) + koinHewan(330, 742, 42, "kura", 8, 5) + koinHewan(956, 744, 42, "katak", -10, 5),
};
export default [lobby, pulau, koin];
