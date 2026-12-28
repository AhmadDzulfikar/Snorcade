import { describe, expect, it } from "vitest";
import { HEWAN, hewanUtuh, kain } from "../../client/art/hewan";
import { lembarKarakter } from "../../client/art/karakter";
import * as P from "../../client/art/perabot";
import { svg } from "../../client/art/svg";
import { JUMLAH, lookAcak } from "../../shared/look";

/** SVG yang jadi texture diparse sebagai XML, jadi atribut ganda atau NaN membuatnya gagal total. */
function periksa(s: string) {
  expect(s).not.toMatch(/NaN|undefined|null/);
  for (const [, isi] of s.matchAll(/<[a-zA-Z]+([^>]*)>/g)) {
    const nama = [...isi!.matchAll(/([\w:-]+)="/g)].map((m) => m[1]);
    expect(new Set(nama).size, isi).toBe(nama.length);
  }
  const buka = [...s.matchAll(/<([a-zA-Z]+)[^>]*[^/]>/g)].length;
  expect([...s.matchAll(/<\/[a-zA-Z]+>/g)].length).toBe(buka);
}
describe("SVG", () => {
  it("semua pilihan karakter menghasilkan XML yang sah", () => {
    for (const [k, n] of Object.entries(JUMLAH)) for (let i = 0; i < n; i++) for (const penutup of ["rambut", "hijab"] as const)
      periksa(svg(lembarKarakter({ ...lookAcak(() => 0), penutup, [k]: i, topi: i % 2 === 0, bando: i % 2 === 1, tas: true, kacamata: true })));
  });
  it("semua hewan menghasilkan XML yang sah", () => {
    for (const x of Object.values(HEWAN)) for (const m of ["tidur", "bangun", "senang"] as const) periksa(svg(hewanUtuh(x, m)));
  });
  it("semua perabot dan kain menghasilkan XML yang sah", () => {
    for (const g of [P.sofa(), P.minuman(), P.cermin(), P.papanSkor(), P.dindingFoto(), P.keset(), P.pintu(), P.karpet(), P.dinding(), P.gelas(), P.papanNama(true), P.balon(96),
      ...[0, 1, 2, 3].map(P.ikonEmote), kain("gurita"), kain("gajah"), kain("penguin")]) periksa(svg(g));
  });
});
