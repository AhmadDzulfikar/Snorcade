/** Render semua hewan dan perabot ke PNG untuk dicek mata. Pakai: npm run lembar -- <folder output> */
import { chromium } from "@playwright/test";
import { HEWAN, hewanUtuh, kain, type Mood } from "../client/art/hewan";
import * as P from "../client/art/perabot";
import { type Gambar, svg } from "../client/art/svg";

async function utama() {
  const folder = process.argv[2] ?? "docs/gambar";
  const mood: Mood[] = ["tidur", "bangun", "senang"];
  const kotak = (g: Gambar, s: number, teks = "") => `<figure>${svg(g, s)}<figcaption>${teks}</figcaption></figure>`;
  const lembar: Record<string, string> = {
    hewan: [...Object.entries(HEWAN).map(([n, x]) => `<div>${mood.map((m) => kotak(hewanUtuh(x, m), 1.2, `${n}, ${m}`)).join("")}</div>`),
      `<div>${(["gurita", "gajah", "penguin"] as const).map((k) => kotak(kain(k), 1.2, `${k}, tertutup kain`)).join("")}</div>`].join(""),
    perabot: `<div>${[P.sofa(), P.minuman(), P.cermin(), P.papanSkor(), P.dindingFoto()].map((g) => kotak(g, 0.9)).join("")}</div>
      <div>${[P.keset(), P.gelas(), P.papanNama(true), P.papanNama(false), ...[0, 1, 2, 3].map(P.ikonEmote), P.balon(120)].map((g) => kotak(g, 1)).join("")}</div>
      <div>${kotak(P.karpet(), 0.9)}${kotak(P.dinding(), 1)}</div>`,
  };
  const b = await chromium.launch();
  await Promise.all(Object.entries(lembar).map(async ([nama, isi]) => {
    const p = await b.newPage({ viewport: { width: 1400, height: 800 } });
    await p.setContent(`<body style="margin:0;background:#274C5E;color:#FFF4DC;font:18px Nunito,sans-serif;padding:16px;width:max-content"><style>div{display:flex;align-items:end}figure{margin:6px 14px;text-align:center}</style>${isi}</body>`);
    await p.locator("body").screenshot({ path: `${folder}/${nama}.png` });
  }));
  await b.close();
}
void utama();
