import type { Kelompok } from "../../../content/kata-hidup";
import type { IdLawan } from "../../../shared/adu-kata/pertarungan";
import { audio } from "../../audio";
import type { NamaSuara } from "../../audio/mix";
import { RESEP_KATA } from "../../audio/resep/kata";

audio.daftarkan("kata", RESEP_KATA);
/** Tangga nada yang selalu enak naik, berapa pun panjang katanya. */
const TANGGA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
const nada = (i: number) => 2 ** (TANGGA[Math.min(TANGGA.length - 1, Math.max(0, i))]! / 12);
const TINGGI: Record<IdLawan, number> = { bebi: 1.900, tapi: 0.75, cici: 1.600, joni: 1, oyen: 1.300, uhu: 0.62 };
const URUT = Object.keys(RESEP_KATA) as NamaSuara[];
let buang: (() => void) | null = null;
export const suaraKata = {
  siapkan() { buang ??= audio.siapkanBank("kata", URUT.filter((n) => !n.startsWith("musik."))); },
  lepas() { buang?.(); buang = null; },
  /** Nadanya naik setiap huruf, dan turun lagi saat dibatalkan. */
  huruf: (i: number) => audio.emit("kata.ketuk", { nada: nada(i) }),
  batal: (i: number) => audio.emit("kata.ketuk", { nada: nada(i) * 0.75, vol: -4 }),
  sah: (n: number) => audio.emit(n >= 7 ? "kata.sahKaya" : "kata.sah", { nada: nada(Math.max(0, n - 3)) }),
  salah: () => audio.emit("kata.salah"),
  kirim: () => audio.emit("kata.hap"),
  lempar: (i: number) => audio.emit("kata.lempar", { nada: nada(i) ** 0.4 }),
  kena: (tingkat: number) => audio.emit(tingkat >= 3 ? "kata.hantamBesar" : "kata.hantam"),
  ledak: () => audio.emit("kata.ledak"),
  sembuh: () => audio.emit("kata.sembuh"),
  kocok: () => audio.emit("kata.kocok"),
  jatuh: (i: number) => audio.emit("kata.jatuh", { nada: nada(i % 6), tunda: i * 0.04 }),
  detak: () => audio.emit("kata.detak"),
  hidup: (k: Kelompok) => audio.emit(`kata.${k}` as NamaSuara),
  celoteh: (l: IdLawan) => audio.emit("kata.celoteh", { nada: TINGGI[l] }),
  selesai: (menang: boolean) => audio.emit(menang ? "kata.menang" : "kata.kalah"),
  /** Satu lapisan musik lagi saat darah salah satunya menipis. */
  musik: (genting: boolean) => audio.mintaMusik(genting ? "musik.kataRamai" : "musik.kata", 0.8),
  diam: () => audio.mintaMusik(null),
};
