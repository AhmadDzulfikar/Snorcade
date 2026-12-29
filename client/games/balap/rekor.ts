import { bacaOpsi } from "../../../shared/balap/lintasan";

/** Putaran tercepat kita di tiap peta, disimpan di browser ini. */
export interface Rekor { nama: string; ms: number }
const KUNCI = "kd.rekor.balap";
function baca(): Record<string, Rekor> {
  try { const x = JSON.parse(localStorage.getItem(KUNCI) ?? "{}") as Record<string, Rekor>; return x && typeof x === "object" ? x : {}; } catch { return {}; }
}
export function rekor(peta: number): Rekor | null {
  const r = baca()[peta];
  return r && typeof r.nama === "string" && Number.isFinite(r.ms) ? r : null;
}
export function catatRekor(hasil: unknown, o: { opsi: number; nama: (id: string) => string | null }) {
  if (!Array.isArray(hasil)) return;
  const { peta } = bacaOpsi(o.opsi);
  let terbaik = rekor(peta);
  for (const b of hasil as { id: string; lap: number[] }[]) {
    const nama = o.nama(b.id);
    if (nama) for (const ms of b.lap) if (!terbaik || ms < terbaik.ms) terbaik = { nama, ms };
  }
  if (terbaik) try { localStorage.setItem(KUNCI, JSON.stringify({ ...baca(), [peta]: terbaik })); } catch { /* mode privat: rekornya tidak tersimpan */ }
}
export const tulisLap = (ms: number) => { const d = ms / 1000; const m = Math.floor(d / 60); return `${m}:${(d - m * 60).toFixed(2).padStart(5, "0").replace(".", ",")}`; };
