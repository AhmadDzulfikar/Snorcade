import { C, lin } from "../../../art/svg";
import { awan, b, bintang, g, o, r, samar, ulang } from "../../seni/alat";
import type { DataLatar } from "../latar";

/** Outline lapis jauh lebih muda, supaya orangnya tetap paling tegas. */
const J = "#2C4453";
const langit = (id: string, ...w: [number, string][]) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${w.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join("")}</linearGradient></defs><rect width="1280" height="720" fill="url(#${id})"/>`;
const pendar = (id: string, x: number, y: number, R: number, warna: string, a = 0.8) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${warna}" stop-opacity="${a}"/><stop offset=".4" stop-color="${warna}" stop-opacity="${a * 0.4}"/><stop offset="1" stop-color="${warna}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id})"/>`;

const kebun: DataLatar = {
  id: "kebun", nama: "Kebun Teh", kategori: "ilustrasi", urut: 21,
  cahaya: { arah: [-0.5, -0.85], warna: [0.86, 0.96, 1], terang: 0.86 },
  belakang: () => langit("kt", [0, "#BFE0E8"], [0.6, "#E6F3EC"], [1, "#F4F7E4"]) + o(250, 150, 62, 62, "#FFFBE6", "", 0) + samar(o(250, 150, 108, 108, "#FFFBE6", "", 0), 0.45) +
    b("M-20 420Q150 210 330 318T640 230T960 300T1300 200V720H-20z", "#A9CFC6", "", 0) + b("M-20 460Q200 310 420 390T860 330T1300 360V720H-20z", "#8FC2A9", "", 0) +
    // Kabut pagi.
    samar(ulang(5, (i) => o(120 + i * 270, 402 + (i % 2) * 26, 230, 26, "#F6FBF6", "", 0)), 0.72),
  tengah: () => // Bukit bertingkat dengan barisan semak teh.
    [[430, "#7DBB82", 60], [506, "#68AC72", 74], [590, "#579D65", 92]].map(([y, f, l], k) => { const Y = y as number; const L = l as number; return b(`M-20 ${Y + 20}Q300 ${Y - 58 + k * 26} 640 ${Y + 4}T1300 ${Y - 24 + k * 14}V740H-20z`, f as string, J, 4) + ulang(Math.ceil(1340 / L) + 1, (i) => { const x = -20 + i * L + (k % 2) * (L / 2); const yy = Y + 34 + Math.sin((x / 1280) * 6.3 + k) * 12 + k * 4; return b(`M${x - L * 0.52} ${yy + 22}Q${x - L * 0.56} ${yy - 14} ${x} ${yy - 18}T${x + L * 0.52} ${yy + 22}z`, k === 2 ? "#6DB573" : k ? "#7CC07F" : "#93CC94", J, 3.500) + samar(lin(`M${x - L * 0.2} ${yy - 2}q${L * 0.2} -10 ${L * 0.4} 0`, 3, J), 0.35); }); }).join("") +
    // Gubuk kecil di kejauhan.
    g(r(-26, -20, 52, 34, 3, "#E9D3A8", J, 4) + b("M-38 -18L0 -48L38 -18z", "#C8573F", J, 4) + r(-8, -8, 16, 22, 2, "#8A5A33", J, 3), 1010, 404),
  depan: () => ulang(9, (i) => { const x = [-10, 84, 176, 262, 340, 950, 1040, 1140, 1240][i]!; const s = [1.35, 1.2, 1.05, 0.9, 0.7, 0.72, 0.95, 1.15, 1.35][i]!; return g(b("M-62 60Q-70 4 -34 -4Q-26 -34 4 -30Q36 -36 40 -4Q72 2 64 60z", i % 2 ? "#4C9159" : "#57A064", C.tinta, 5) + samar(lin("M-34 20q10 -14 22 -4M6 6q12 -14 24 -2M-6 34q10 -12 22 -2", 4, "#8FD08F"), 0.95), x, 700, 0, s); }),
};
const angkringan: DataLatar = {
  id: "angkringan", nama: "Angkringan Malam", kategori: "ilustrasi", urut: 22,
  cahaya: { arah: [0.85, -0.35], warna: [1, 0.66, 0.34], terang: 0.42 },
  belakang: () => langit("am", [0, "#1B2444"], [0.65, "#3A3558"], [1, "#6B4A55"]) + samar(ulang(44, (i) => o((i * 211) % 1280, 14 + ((i * 97) % 230), i % 5 ? 2 : 3.500, i % 5 ? 2 : 3.500, "#FFF3D0", "", 0)), 0.8) + b("M980 66a44 44 0 1 0 44 58a36 36 0 1 1 -44 -58z", "#FFF0C2", "", 0) +
    // Atap kota tua dan tembok.
    b("M-20 420V276H70V238H190V300H300V214L372 168L444 214V300H560V260H700V310H810V224H930V290H1040V250L1100 206L1160 250V300H1300V420z", "#262C4A", "", 0) + samar([[104, 268], [148, 268], [350, 244], [384, 244], [610, 288], [850, 254], [886, 254], [1088, 268]].map(([x, y]) => r(x!, y!, 18, 24, 3, "#FFC86B", "", 0)).join(""), 0.85) +
    r(-10, 404, 1300, 216, 0, "#4A3D52", "", 0) + samar(ulang(5, (j) => ulang(15, (i) => r(-30 + i * 92 + (j % 2) * 46, 410 + j * 42, 86, 36, 4, "#574861", "", 0))), 0.9),
  tengah: () => pendar("ak", 948, 300, 420, "#FFB04A", 0.75) +
    // Gerobak dengan terpal.
    g(r(-206, 22, 412, 176, 10, "#A8653C", J, 6) + samar(ulang(7, (i) => lin(`M${-180 + i * 60} 30V190`, 3, "#7E4727")), 0.8) + r(-222, 2, 444, 28, 8, "#C98A4B", J, 5) + lin("M-196 0V-150M196 0V-150", 12, J) + lin("M-196 0V-150M196 0V-150", 6, "#C98A4B") +
      b("M-250 -130Q0 -212 250 -130L238 -96q-24 22 -48 0q-24 22 -48 0q-24 22 -47 0q-24 22 -48 0q-24 22 -47 0q-24 22 -48 0q-24 22 -47 0q-24 22 -48 0q-24 22 -47 0q-24 22 -48 0z", "#D0603F", J, 6) + samar(b("M-160 -161Q-80 -182 -40 -184L-44 -94q-24 18 -48 0zM60 -183Q130 -174 170 -160L142 -96q-24 18 -47 0z", "#F3E3C6", "", 0), 0.9) +
      // Ceret, gelas, dan bungkusan.
      g(b("M-28 22Q-34 -14 0 -16T28 22z", "#8A9AA0", J, 5) + lin("M26 0q18 -4 20 -20M-14 -16q14 -22 28 0", 6, J) + o(0, -18, 5, 4, J, "", 0), -134, -20) + [-56, -20, 16].map((x) => b(`M${x} -34h28l-4 34h-20z`, "#E5A24A", J, 4)).join("") + [76, 118, 160].map((x) => b(`M${x - 18} 0L${x} -30L${x + 18} 0z`, "#5FA07A", J, 4)).join("") + o(-120, 208, 34, 34, "#46515C", J, 6) + o(120, 208, 34, 34, "#46515C", J, 6) + o(-120, 208, 8, 8, C.kunyit, J, 4) + o(120, 208, 8, 8, C.kunyit, J, 4), 948, 396) +
    // Lampu minyak menggantung.
    lin("M948 212V256", 4, J) + b("M930 262H966L972 304H924z", "#FFE9A6", J, 5) + b("M948 270q-12 16 0 28q12 -12 0 -28z", "#FF9A3C", "", 0) + r(926, 302, 44, 12, 4, "#6B4A35", J, 4) +
    // Trotoar dan tikar.
    b("M-20 604H1300V740H-20z", "#6A5560", J, 5) + b("M150 624H870L960 740H60z", "#C8573F", J, 5) + samar(ulang(7, (i) => lin(`M${120 + i * 14 - i * 26} ${636 + i * 15}H${890 + i * 12}`, 5, i % 2 ? "#F3E3C6" : "#F6B73C")), 0.85),
  depan: () => // Cobek arang di kiri, dan gelas wedang di kanan.
    g(pendar("ar", 116, 660, 130, "#FF7A2E", 0.6) + b("M36 668H196L178 726H54z", "#8E4A32", C.tinta, 6) + b("M46 668q10 -22 26 -8q8 -24 28 -8q14 -20 30 0q18 -14 26 4q18 -10 28 12z", "#FF8A3C", C.tinta, 5) + samar(lin("M84 640q-10 -14 0 -26t0 -26M148 640q-10 -14 0 -26t0 -26", 5, "#FFFFFF"), 0.4), 128) +
    g(r(1060, 668, 236, 24, 9, "#8A5A33", C.tinta, 6) + [1112, 1200].map((x) => b(`M${x - 25} 614H${x + 25}L${x + 19} 668H${x - 19}z`, "#D98A3A", C.tinta, 5) + samar(lin(`M${x - 7} 602q-9 -12 0 -22M${x + 9} 602q-9 -12 0 -22`, 4, "#FFFFFF"), 0.6)).join(""), -112),
};
const gerbong: DataLatar = {
  id: "gerbong", nama: "Gerbong Kereta", kategori: "ilustrasi", urut: 23,
  cahaya: { arah: [0, -0.7], warna: [1, 0.95, 0.8], terang: 0.8 },
  belakang: () => langit("gk", [0, "#8FCBE0"], [0.55, "#D3ECE6"], [1, "#E9F2D2"]) + samar(awan(330, 150, 1.2, C.susu, "", 0) + awan(820, 120, 1.5, C.susu, "", 0), 0.95) + b("M-20 330Q220 214 420 300T820 262T1300 310V420H-20z", "#8DBFB0", "", 0) + b("M380 316L520 190L660 316z", "#7FA9B8", "", 0) +
    // Sawah yang lewat.
    ulang(5, (i) => b(`M-20 ${336 + i * 40}Q400 ${322 + i * 42} 1300 ${338 + i * 40}V${380 + i * 40}H-20z`, ["#C9DE8A", "#A9CF7C", "#C2DB82", "#9CC876", "#B7D67E"][i]!, "", 0)) + samar(ulang(40, (i) => lin(`M${(i * 97) % 1280} ${352 + ((i * 41) % 150)}h${40 + (i % 3) * 26}`, 5, "#7FAE62")), 0.7) + [180, 900].map((x) => lin(`M${x} 236V350`, 9, "#6B5A48") + lin(`M${x - 34} 254h68`, 7, "#6B5A48")).join("") + samar(lin("M-10 246Q180 276 260 250T900 250T1290 262", 3, "#5B6B75"), 0.8),
  tengah: () => { // Dinding gerbong dengan jendela besar di tengah.
    const w = "M-20 -20H1300V740H-20zM214 96H1066Q1096 96 1096 126V430Q1096 460 1066 460H214Q184 460 184 430V126Q184 96 214 96z";
    return `<path fill-rule="evenodd" d="${w}" fill="#E9D8B4"/>` + b("M214 96H1066Q1096 96 1096 126V430Q1096 460 1066 460H214Q184 460 184 430V126Q184 96 214 96z", "none", J, 7) + b("M206 82H1074Q1110 82 1110 118V440Q1110 474 1074 474H206Q170 474 170 440V118Q170 82 206 82z", "none", "#B98A54", 9) + lin("M640 98V458", 12, J) + lin("M640 98V458", 5, "#D9C49A") +
      r(-20, 474, 1320, 30, 0, "#B98A54", J, 5) + r(-20, 504, 1320, 240, 0, "#2F6B7E", J, 5) +
      // Rak bagasi dan koper.
      lin("M-10 44H1290", 13, J) + lin("M-10 44H1290", 5, "#C9B07A") + g(r(-70, -44, 140, 74, 12, "#A8653C", J, 6) + lin("M-34 -40V26M34 -40V26", 6, "#7E4727") + lin("M-16 -46q16 -16 32 0", 7, J), 330, 6) + g(r(-50, -34, 100, 62, 26, "#5FA07A", J, 6), 900, 10) +
      // Tirai jendela.
      b("M186 100H300Q286 210 226 300Q198 330 186 330z", C.tomat, J, 5) + b("M1094 100H980Q994 210 1054 300Q1082 330 1094 330z", C.tomat, J, 5);
  },
  depan: () => // Dua sandaran bangku yang berhadapan.
    g(b("M-30 740V486Q-26 430 40 430H92Q148 430 158 486L196 740z", "#C8573F", C.tinta, 7) + samar(lin("M30 470L58 730M86 462L124 730", 5, "#8E2F1E"), 0.8) + r(-34, 420, 184, 34, 16, C.krem, C.tinta, 6), 78) + g(b("M1310 740V486Q1306 430 1240 430H1188Q1132 430 1122 486L1084 740z", "#C8573F", C.tinta, 7) + samar(lin("M1250 470L1222 730M1194 462L1156 730", 5, "#8E2F1E"), 0.8) + r(1130, 420, 184, 34, 16, C.krem, C.tinta, 6), -78) + r(-10, 470, 70, 280, 0, "#C8573F", "", 0) + r(1222, 470, 70, 280, 0, "#C8573F", "", 0),
};
const lampion = (x: number, y: number, s: number, f: string, garis: string) => g(lin("M0 -64V-44", 5, garis) + r(-17, -48, 34, 11, 4, "#8A5A33", garis, 4) + o(0, 0, 43, 39, f, garis, 5) + samar(b("M-15 -36Q-28 0 -15 36M15 -36Q28 0 15 36M0 -39V39", "none", garis, 3), 0.5) + samar(o(0, 6, 22, 22, "#FFF6C9", "", 0), 0.75) + r(-17, 37, 34, 11, 4, "#8A5A33", garis, 4) + lin("M-7 48v18M0 48v25M7 48v18", 4, C.tomat), x, y, 0, s);
const festival: DataLatar = {
  id: "festival", nama: "Festival Lampion", kategori: "ilustrasi", urut: 24,
  cahaya: { arah: [0.1, -1], warna: [1, 0.72, 0.42], terang: 0.46 },
  belakang: () => langit("fl", [0, "#141D42"], [0.7, "#2E3E73"], [1, "#54568A"]) + samar(ulang(60, (i) => o((i * 199) % 1280, 10 + ((i * 83) % 380), i % 6 ? 1.800 : 3, i % 6 ? 1.800 : 3, "#FFF3D0", "", 0)), 0.75) +
    // Lampion jauh, kecil dan pudar.
    samar(ulang(22, (i) => lampion(40 + ((i * 263) % 1210), 50 + ((i * 127) % 330), 0.3 + (i % 4) * 0.05, ["#F6A24A", "#F0813E", "#FFC45E"][i % 3]!, "#3A2E4F")), 0.72) + b("M-20 560Q160 470 330 520T680 486T1010 520T1300 470V740H-20z", "#202A52", "", 0),
  tengah: () => pendar("f1", 250, 190, 230, "#FFAA4A", 0.6) + pendar("f2", 1020, 170, 250, "#FFAA4A", 0.6) + pendar("f3", 640, 90, 210, "#FFAA4A", 0.45) +
    lampion(250, 190, 1.35, "#F0813E", J) + lampion(420, 104, 0.95, "#FFC45E", J) + lampion(110, 330, 0.95, "#FFC45E", J) + lampion(1020, 170, 1.4, "#E8674F", J) + lampion(858, 92, 0.95, "#F6A24A", J) + lampion(1176, 318, 1, "#FFC45E", J) + lampion(640, 78, 0.8, "#E8674F", J) +
    // Danau yang memantulkan cahaya.
    b("M-20 604Q640 574 1300 604V740H-20z", "#25356A", J, 5) + samar(ulang(20, (i) => lin(`M${(i * 137) % 1240 + 10} ${620 + ((i * 31) % 96)}h${30 + (i % 4) * 16}`, 6, "#FFB65E")), 0.7),
  depan: () => pendar("f4", 206, 570, 200, "#FFB65E", 0.5) + lampion(196, 584, 1.75, "#F6A24A", C.tinta) + pendar("f5", 1096, 560, 200, "#FFB65E", 0.5) + lampion(1096, 572, 1.85, "#E8674F", C.tinta) + ulang(8, (i) => g(lin("M0 0q-6 -40 4 -78", 6, "#16203F"), [190, 214, 240, 1010, 1036, 1064, 1092, 330][i]!, 740, (i % 3) * 7 - 7)),
};
const kasur: DataLatar = {
  id: "kasur", nama: "Kasur di Awan", kategori: "ilustrasi", urut: 25,
  cahaya: { arah: [-0.4, -0.9], warna: [0.9, 0.84, 1], terang: 0.72 },
  belakang: () => langit("ka", [0, "#5B5AA8"], [0.5, "#A48FD0"], [1, "#F3C3D6"]) + samar(ulang(34, (i) => (i % 4 ? o((i * 233) % 1280, 16 + ((i * 71) % 330), 2.500, 2.500, "#FFF9E0", "", 0) : bintang((i * 233) % 1280, 20 + ((i * 71) % 300), 12, "#FFF3B8", i * 13, 0))), 0.92) + b("M1050 62a62 62 0 1 0 62 82a50 50 0 1 1 -62 -82z", "#FFF3C4", "", 0) +
    samar(awan(180, 330, 2.1, "#E9D8F0", "", 0) + awan(1120, 360, 2.3, "#E9D8F0", "", 0) + awan(640, 300, 1.8, "#DCCBEA", "", 0), 0.85),
  tengah: () => // Kepala kasur dari kayu, lalu kasur empuk di atas awan.
    awan(120, 590, 3.1, "#FBEFF6", "#8A7CB5", 5) + awan(1160, 596, 3.2, "#FBEFF6", "#8A7CB5", 5) + awan(640, 640, 4.2, "#FFFDFB", "#8A7CB5", 5) + b("M236 560V350Q240 250 340 262Q420 176 640 176T940 262Q1040 250 1044 350V560z", "#C98A4B", J, 7) + b("M284 540V366Q290 306 356 310Q440 232 640 232T924 310Q990 306 996 366V540z", "#E0A868", J, 5) + bintang(640, 292, 34, C.kunyit, 0, 5) +
    // Bantal hewan: katak dan kuda nil.
    g(r(-104, -60, 208, 124, 50, C.mint, J, 6) + o(-46, -58, 25, 25, C.mint, J, 6) + o(46, -58, 25, 25, C.mint, J, 6) + lin("M-58 -56q12 9 24 0M34 -56q12 9 24 0", 5, J) + lin("M-20 12q20 14 40 0", 5, J) + o(-68, 8, 14, 9, C.permen, "", 0) + o(68, 8, 14, 9, C.permen, "", 0), 380, 460, -7) + g(r(-104, -56, 208, 120, 50, C.permen, J, 6) + o(-66, -58, 16, 19, "#E98BA0", J, 6) + o(66, -58, 16, 19, "#E98BA0", J, 6) + lin("M-54 -18q12 9 24 0M30 -18q12 9 24 0", 5, J) + o(-16, 16, 6, 8, "#B8546B", "", 0) + o(16, 16, 6, 8, "#B8546B", "", 0) + lin("M-16 38q16 10 32 0", 5, J), 900, 462, 7) +
    b("M176 760V584Q176 530 236 530H1044Q1104 530 1104 584V760z", "#FFFDF6", J, 7),
  depan: () => // Selimut bergelombang menutupi bagian bawah.
    b("M130 760V676Q220 626 330 664T560 660T780 664T990 656T1150 676V760z", "#6C7FC4", C.tinta, 6) + samar([[230, 712], [420, 698], [640, 716], [850, 700], [1050, 712]].map(([x, y], i) => bintang(x!, y!, 15, "#FFF3B8", i * 17, 0)).join(""), 0.95) + b("M130 690Q220 640 330 678T560 674T780 678T990 670T1150 690", "none", "#A9B6E6", 9) + awan(40, 712, 1.9, "#FFFDFB", C.tinta, 6) + awan(1244, 712, 1.9, "#FFFDFB", C.tinta, 6),
};
export default [kebun, angkringan, gerbong, festival, kasur];
