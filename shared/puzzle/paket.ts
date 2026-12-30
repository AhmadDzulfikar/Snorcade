import { FIGUR } from "./figur";
import { GAYA, periksa, type Potongan, type Sisi } from "./potong";

const TANDA = 0x4b50; // "PK"
async function alirkan(b: Uint8Array<ArrayBuffer>, s: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(s as ReadableWritablePair<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>)).arrayBuffer()); }

/** Potongan dalam bentuk ringkas: selisih koordinat Int16, lalu dikompresi. Dipakai untuk dikirim dan disimpan. */
export async function tutupPotongan(p: Potongan): Promise<Uint8Array<ArrayBuffer>> {
  const isi: number[] = [TANDA, GAYA.indexOf(p.gaya), p.w, p.h, p.sisi.length, p.keping.length];
  for (const { t, a, b } of p.sisi) isi.push(a, b, t.length / 2);
  // Selisih antar titik jauh lebih mudah dikompresi daripada koordinatnya sendiri.
  for (const { t } of p.sisi) for (let k = 0; k < t.length; k++) isi.push(k < 2 ? t[k]! : t[k]! - t[k - 2]!);
  for (const k of p.keping) isi.push(k.length, ...k);
  for (const f of p.figur) isi.push(f ? FIGUR.indexOf(f) + 1 : 0);
  return alirkan(new Uint8Array(Int16Array.from(isi).buffer), new CompressionStream("deflate"));
}
/** Melempar error kalau datanya rusak. Hasilnya selalu diperiksa ulang, karena bisa datang dari laptop lain. */
export async function bukaPotongan(b: Uint8Array<ArrayBuffer>): Promise<Potongan> {
  const d = new Int16Array((await alirkan(b, new DecompressionStream("deflate"))).buffer);
  let i = 0;
  const baca = () => { if (i >= d.length) throw new Error("Data potongan terpotong"); return d[i++]!; };
  if (baca() !== TANDA) throw new Error("Bukan data potongan");
  const gaya = GAYA[baca()];
  const [w, h, ns, nk] = [baca(), baca(), baca(), baca()];
  if (!gaya || ns < 4 || nk < 2 || nk > 2600) throw new Error("Data potongan tidak masuk akal");
  const kepala = Array.from({ length: ns }, () => [baca(), baca(), baca()] as const);
  const sisi: Sisi[] = kepala.map(([a, bb, n]) => { const t = new Int16Array(n * 2); for (let k = 0; k < t.length; k++) t[k] = k < 2 ? baca() : t[k - 2]! + baca(); return { t, a, b: bb }; });
  const keping = Array.from({ length: nk }, () => Array.from({ length: baca() }, () => { const s = baca(); if (s === 0 || Math.abs(s) > ns) throw new Error("Nomor sisi salah"); return s; }));
  const p: Potongan = { gaya, w, h, sisi, keping, figur: keping.map(() => { const f = baca(); return f ? (FIGUR[f - 1] ?? null) : null; }) };
  if (!periksa(p).ok) throw new Error("Potongannya tidak pas");
  return p;
}
