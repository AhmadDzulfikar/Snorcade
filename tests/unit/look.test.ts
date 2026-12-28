import { expect, it } from "vitest";
import { dariLama, lookAcak, lookSah } from "../../shared/look";

it("karakter acak selalu sah dan tidak pernah berkerudung", () => {
  for (let i = 0; i < 500; i++) for (const j of ["cowok", "cewek"] as const) {
    const l = lookAcak(j);
    expect(lookSah(l)).toBe(true);
    expect(l.kepala).toBe("rambut");
  }
});
it("karakter versi lama menyumbang kulit dan warna baju, data rusak tidak bikin error", () => {
  expect(dariLama({ penutup: "hijab", kulit: 4, baju: 6 })).toEqual({ kulit: 4, warnaBaju: 6 });
  expect(dariLama({ penutup: "rambut", kulit: "x", baju: 99 })).toEqual({ kulit: 0, warnaBaju: 0 });
  for (const rusak of [null, 3, "a", {}, []]) expect(dariLama(rusak)).toBeNull();
});
