import { expect, it } from "vitest";
import { Dekat } from "../../client/lobby/dekat";
import { OBJEK } from "../../shared/world";

it("tombol tidak berkedip saat berdiri di batas jarak", () => {
  const o = OBJEK[0]!;
  const d = new Dekat(OBJEK);
  const y = o.y + o.berdiri.y;
  expect(d.perbarui(o.x, y + 200)).toBeNull();
  let ganti = 0;
  let lalu: unknown = null;
  for (let i = 0; i < 100; i++) {
    const kini = d.perbarui(o.x, y + 78 + (i % 2 ? 3 : -3));
    if (kini !== lalu) ganti++;
    lalu = kini;
  }
  expect(ganti).toBe(1);
  expect(d.perbarui(o.x, y + 130)).toBeNull();
});
it("semua objek bisa dijangkau dari titik berdirinya", () => {
  for (const o of OBJEK) expect(new Dekat(OBJEK).perbarui(o.x + o.berdiri.x, o.y + o.berdiri.y)?.id).toBe(o.id);
});
