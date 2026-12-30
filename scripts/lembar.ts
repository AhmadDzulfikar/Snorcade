/** Render semua hewan dan perabot ke PNG untuk dicek mata. Pakai: npm run lembar -- <folder output> */
import { chromium } from "@playwright/test";
import { HEWAN, hewanUtuh, kain, type Mood } from "../client/art/hewan";
import * as P from "../client/art/perabot";
import { type Gambar, svg } from "../client/art/svg";
import { BUNGA } from "../shared/barang";
import { MAKANAN, MINUMAN } from "../shared/kubah/menu";
import { gambarBunga, gerobak, lebah } from "../client/art/barang";
import * as L from "../client/kubah/seni/laut";
import * as K from "../client/kubah/seni/ruangan";
import { makanan, minuman } from "../client/kubah/seni/makanan";
import { buntal, MUSISI } from "../client/kubah/seni/warga";

/** Beberapa gambar memakai id yang sama, jadi tiap gambar diberi awalan sendiri. */
let nomor = 0;
const unik = (g: Gambar): Gambar => { const a = `n${nomor++}-`; return { ...g, isi: g.isi.replaceAll('id="', `id="${a}`).replaceAll("url(#", `url(#${a}`) }; };

async function utama() {
  const folder = process.argv[2] ?? "docs/gambar";
  const mood: Mood[] = ["tidur", "bangun", "senang"];
  const kotak = (g: Gambar, s: number, teks = "") => `<figure>${svg(unik(g), s)}<figcaption>${teks}</figcaption></figure>`;
  const lembar: Record<string, string> = {
    hewan: [...Object.entries(HEWAN).map(([n, x]) => `<div>${mood.map((m) => kotak(hewanUtuh(x, m), 1.2, `${n}, ${m}`)).join("")}</div>`),
      `<div>${(["gurita", "gajah", "penguin"] as const).map((k) => kotak(kain(k), 1.2, `${k}, tertutup kain`)).join("")}</div>`].join(""),
    perabot: `<div>${[P.sofa(), P.minuman(), P.cermin(), P.papanSkor(), P.dindingFoto()].map((g) => kotak(g, 0.9)).join("")}</div>
      <div>${[P.keset(), P.gelas(), P.papanNama(true), P.papanNama(false), ...[0, 1, 2, 3].map(P.ikonEmote), P.balon(120)].map((g) => kotak(g, 1)).join("")}</div>
      <div>${kotak(P.karpet(), 0.9)}${kotak(P.dinding(), 1)}</div>`,
  };
  const pemain = (i: number) => { const m = MUSISI[i]!; const x = m.badan("main"); return { ...x, isi: x.isi + `<g transform="translate(${m.tempel.x - m.pusat.x} ${m.tempel.y - m.pusat.y})">${m.gerak.isi}</g>` }; };
  Object.assign(lembar, {
    barang: `<div>${BUNGA.map((b) => kotak(gambarBunga(b), 1.6, b)).join("")}${kotak(gerobak(), 1)}${(["tidur", "bangun", "kerja"] as const).map((m) => kotak(lebah(m), 1.4)).join("")}</div>`,
    makanan: `<div>${MAKANAN.slice(0, 6).map((n, i) => kotak(makanan(i), 1.5, n)).join("")}</div><div>${MAKANAN.slice(6).map((n, i) => kotak(makanan(i + 6), 1.5, n)).join("")}</div><div>${[0, 2, 4, 7, 9].map((i) => kotak(makanan(i, 0.45), 1.3, "separuh")).join("")}${MINUMAN.map((n, i) => kotak(minuman(i), 1.3, n)).join("")}</div>`,
    kubah: `<div>${[0, 1, 2, 3].map((i) => kotak(pemain(i), 1.3)).join("")}${(["biasa", "menu", "saji"] as const).map((m) => kotak(buntal(m), 1)).join("")}</div><div>${[K.mejaMakan(), K.kursi(), K.bangkuKaca(), K.tongBotol(), K.baskomUbur(), K.periskop(), K.kameraTua(), K.cangkang(), K.lantaiPanggung()].map((g) => kotak(g, 0.8)).join("")}</div><div>${[L.ikan("#FF8C7A", "#FFFDF6"), L.uburUbur("#7FE3E0", false), L.uburUbur("#FF8C7A", true), L.penyu(), L.pari(), K.piguraKami(118, 210), K.piguraLukisan(150, 116, "#8A5A44"), K.tudung(), K.vas(), K.lilin(true), K.gelasPiala("#C9772E")].map((g) => kotak(g, 0.9)).join("")}</div><div>${kotak(L.paus(), 1)}</div>`,
    laut: `<div>${kotak(L.lautMalam(), 0.65)}</div><div>${kotak(L.puncakMalam(), 0.65)}</div>`,
    ruang: `<div style="position:relative;width:1340px;height:884px"><div style="position:absolute;left:0;top:0">${svg(unik(L.lautMalam()), 0.65)}</div><div style="position:absolute;left:0;top:0">${svg(unik(K.rangka()), 0.65)}</div></div>`,
  });
  const hanya = process.argv[3];
  for (const k of Object.keys(lembar)) if (hanya && !hanya.split(",").includes(k)) delete lembar[k];
  const b = await chromium.launch();
  await Promise.all(Object.entries(lembar).map(async ([nama, isi]) => {
    const p = await b.newPage({ viewport: { width: 1400, height: 800 } });
    await p.setContent(`<body style="margin:0;background:#274C5E;color:#FFF4DC;font:18px Nunito,sans-serif;padding:16px;width:max-content"><style>div{display:flex;align-items:end}figure{margin:6px 14px;text-align:center}</style>${isi}</body>`);
    await p.locator("body").screenshot({ path: `${folder}/${nama}.png` });
  }));
  await b.close();
}
void utama();
