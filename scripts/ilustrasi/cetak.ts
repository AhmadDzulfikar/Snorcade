import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";

const huruf = (nama: string, berkas: string) => `@font-face{font-family:"${nama}";src:url(data:font/woff2;base64,${readFileSync(`client/fonts/${berkas}.woff2`).toString("base64")}) format("woff2")}`;
/** SVG menjadi PNG lewat browser, supaya font dan bentuknya sama dengan di dalam app. */
export async function cetak(isi: string, w: number, h: number): Promise<Buffer> {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(`<style>${huruf("Lilita One", "lilita-one")}${huruf("Nunito", "nunito")}body{margin:0;background:#274C5E}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${isi}</svg>`);
    await p.evaluate(() => document.fonts.ready.then(() => 1));
    return await p.screenshot({ type: "png" });
  } finally { await b.close(); }
}
