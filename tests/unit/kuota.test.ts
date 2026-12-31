import { describe, expect, it } from "vitest";
import { kuotaHabis, TEKS_KUOTA } from "../../shared/kuota";

describe("kuota gratis habis", () => {
  it("mengenali pesan galat Cloudflare", () => {
    for (const t of [
      "Exceeded allowed duration in Durable Objects free tier.",
      "Exceeded allowed volume of requests in Durable Objects free tier.",
      "Exceeded allowed rows written in Durable Objects free tier.",
      "error code: 1027",
    ]) { expect(kuotaHabis(new Error(t)), t).toBe(true); expect(kuotaHabis(t), t).toBe(true); }
  });
  it("tidak menuduh kuota untuk galat lain", () => {
    for (const t of ["Network connection lost.", "The script will never generate a response.", "Durable Object reset because its code was updated.", "Exceeded CPU time limit", "", undefined, null]) expect(kuotaHabis(t), String(t)).toBe(false);
  });
  it("kalimatnya persis seperti yang diminta", () => { expect(TEKS_KUOTA).toBe("Kuota hari ini habis, balik lagi jam 7 pagi ya"); });
});
