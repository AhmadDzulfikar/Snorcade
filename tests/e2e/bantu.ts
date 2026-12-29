import type { Page } from "@playwright/test";
import { OBJEK } from "../../shared/world";

export const kodeAcak = () => Array.from({ length: 10 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");
/** Berdiri tepat di depan sebuah benda di lobby. */
export async function berdiriDi(page: Page, id: string) {
  const o = OBJEK.find((x) => x.id === id)!;
  await page.evaluate(([x, y]) => window.__kd.lobby.aku.pindah(x!, y!, "atas", false), [o.x + o.berdiri.x, o.y + o.berdiri.y]);
}
/** Petunjuk cara main muncul penuh pertama kali. Tes yang tidak memeriksanya melewatinya. */
export const lewatiCara = (page: Page) => page.addInitScript(() => { try { for (const id of ["balap", "kata"]) localStorage.setItem(`kd.cara.${id}`, "1"); } catch { /* about:blank tidak punya localStorage */ } });
