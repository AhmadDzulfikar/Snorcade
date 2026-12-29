import { cariArti, type HasilArti, type Kelas, type Lema } from "./arti";

/** Kamus di memori: kata yang sah, urutan umumnya, dan artinya. */
export class Kamus {
  private sah = new Set<string>();
  private arti = new Map<string, Lema>();
  /** Kata umum, urut dari yang paling sering dipakai. */ readonly umum: string[] = [];
  private ingat = new Map<string, HasilArti | null>();

  constructor(padat: string, arti: string) {
    let lalu = "";
    for (const b of padat.split("\n")) { lalu = lalu.slice(0, Number.parseInt(b[0]!, 36)) + b.slice(1); this.sah.add(lalu); }
    let umum = true;
    for (const b of arti.split("\n")) {
      if (b === "#") { umum = false; continue; }
      const t = b.indexOf("\t");
      const k = t < 0 ? b : b.slice(0, t);
      if (umum) this.umum.push(k);
      if (t > 0) this.arti.set(k, b.slice(t + 1).split("|").map((x) => [x[0] as Kelas, x.slice(1)] as const));
    }
  }
  get jumlah() { return this.sah.size; }
  ada(k: string) { return this.sah.has(k); }
  cari(k: string): HasilArti | null {
    let h = this.ingat.get(k);
    if (h === undefined) { h = cariArti(k, (x) => this.arti.get(x)); this.ingat.set(k, h); }
    return h;
  }
}
