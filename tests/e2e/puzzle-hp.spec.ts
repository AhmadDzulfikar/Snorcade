import { expect, test } from "@playwright/test";
import { lookAcak } from "../../shared/look";
import { berdiriDi, kodeAcak } from "./bantu";

test("di HP gajahnya menggeleng dan menjelaskan kenapa", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "Hanya untuk layar sentuh");
  await page.addInitScript((v) => { try { localStorage.setItem("kd.profil", v); } catch { /* about:blank */ } }, JSON.stringify({ name: "Delf", look: lookAcak("cowok", () => 0.3) }));
  await page.goto(`/?room=${kodeAcak()}`);
  await page.waitForFunction(() => Boolean(window.__kd?.lobby?.aku));
  await berdiriDi(page, "puzzle");
  await page.getByRole("button", { name: /^Main/ }).tap();
  await expect(page.getByText("Puzzle khusus laptop, soalnya kepingnya kecil-kecil.")).toBeVisible();
  await expect(page.locator(".puzzle")).toHaveCount(0);
});
