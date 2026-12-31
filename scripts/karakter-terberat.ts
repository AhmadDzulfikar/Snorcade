import { pemain3D } from "../client/games/balap/kart3d";
import { Rakit } from "../client/games/balap/rakit";
import { AKSESORI, DI_KEPALA, KERUDUNG, type Look, lookAcak, PILIHAN } from "../shared/look";

/** Mencari karakter yang segitiganya paling banyak, supaya pengukuran balapan memakai keadaan terburuk. */
const segitiga = (l: Look) => { const g = pemain3D(l); const n = (g.index ? g.index.count : g.attributes.position!.count) / 3; g.dispose(); return n; };
export function karakterTerberat(banyak: number): Look[] {
  Rakit.kasar = 0;
  const kosong = Object.fromEntries(AKSESORI.map((a) => [a, false]));
  const semua: { l: Look; n: number }[] = [];
  for (const jenis of ["cowok", "cewek"] as const) {
    const dasar: Look = { ...lookAcak(jenis, () => 0.4), ...kosong, jenis, kacamata: true, aksen: true, kepala: "rambut" } as Look;
    const atas = [...PILIHAN[jenis].rambut.map((_, rambut) => ({ kepala: "rambut" as const, rambut })), ...(jenis === "cewek" ? KERUDUNG.map((_, kerudung) => ({ kepala: "kerudung" as const, kerudung })) : [])];
    for (const a of atas) for (const k of [null, ...PILIHAN[jenis].aksesori.filter((x) => (DI_KEPALA as readonly string[]).includes(x))]) {
      const l = { ...dasar, ...a, tas: true, ...(k ? { [k]: true } : {}) } as Look;
      const baju = PILIHAN[jenis].baju.map((_, i) => ({ i, n: segitiga({ ...l, baju: i }) })).sort((p, q) => q.n - p.n)[0]!;
      semua.push({ l: { ...l, baju: baju.i }, n: baju.n });
    }
  }
  semua.sort((a, b) => b.n - a.n);
  return semua.slice(0, banyak).map((x) => x.l);
}
if (process.argv[1]?.endsWith("karakter-terberat.ts")) {
  for (const l of karakterTerberat(6)) console.log(segitiga(l), JSON.stringify(l));
  console.log("biasa", segitiga({ ...lookAcak("cowok", () => 0.2), rambut: 1 }));
}
