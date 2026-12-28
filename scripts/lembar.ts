/** Render SVG ke satu lembar PNG untuk dicek mata. Pakai: tsx scripts/lembar.ts <output.png> */
import { chromium } from "@playwright/test";
import { HEWAN, hewanUtuh, type Mood } from "../client/art/hewan";
import { svg } from "../client/art/svg";

const keluar = process.argv[2] ?? "docs/hewan.png";
const mood: Mood[] = ["tidur", "bangun", "senang"];
const isi = Object.values(HEWAN).map((x) => `<div>${mood.map((m) => svg(hewanUtuh(x, m), 1.3)).join("")}</div>`).join("");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1000, height: 400 } });
await p.setContent(`<body style="margin:0;background:#274C5E;padding:16px;width:max-content">${isi}</body>`);
await p.locator("body").screenshot({ path: keluar });
await b.close();
