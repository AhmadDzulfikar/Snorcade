import type { OrangDuduk, OrangTunggu } from "../shared/machines";
import { type PemainPublik, type Pid, SEMUA_PID, type Sesi } from "../shared/protocol";
import { MESIN } from "../shared/mesin";
import type { Net } from "./net/net";

export type Lawan = OrangTunggu & { mesin: string | null };

/** Siapa saja yang ada di room, dan siapa duduk di mesin mana. Selalu mengikuti kabar server. */
export class Warga {
  kamu: Pid = 0;
  private orang: (PemainPublik | null)[] = SEMUA_PID.map(() => null);
  readonly sesi = new Map<string, Sesi>();
  private lepas: (() => void)[];

  /** Harus dibuat sebelum pendengar lain dipasang, supaya isinya selalu lebih dulu benar. */
  constructor(net: Net) {
    this.lepas = [
      net.on("halo", (m) => { this.kamu = m.kamu; this.orang = [...m.pemain]; this.sesi.clear(); for (const s of m.sesi) this.sesi.set(s.mesin, s); }),
      net.on("pemain", (m) => { this.orang[m.slot] = m.p; }),
      net.on("mesin", (m) => { const p = this.orang[m.slot]; if (p) this.orang[m.slot] = { ...p, mesin: m.id, solo: m.solo }; }),
      net.on("sesi", (m) => { if (m.sesi.pemain.some((p) => p !== null)) this.sesi.set(m.sesi.mesin, m.sesi); else this.sesi.delete(m.sesi.mesin); }),
    ];
  }
  di(p: Pid) { return this.orang[p] ?? null; }
  nama(p: Pid) { return this.orang[p]?.profile.name ?? "Dia"; }
  /** Semua orang selain kita. */
  lain() { return SEMUA_PID.filter((p) => p !== this.kamu && this.orang[p]).map((pid) => ({ pid, ...this.orang[pid]! })); }
  /** Kursi kita di sebuah mesin. Sebelum server menjawab, tebakannya sama dengan aturan server untuk mesin kosong. */
  kursi(mesin: string): number {
    const k = this.sesi.get(mesin)?.pemain.indexOf(this.kamu) ?? -1;
    return k >= 0 ? k : this.kamu < (MESIN[mesin]?.kapasitas ?? SEMUA_PID.length) ? this.kamu : 0;
  }
  /** Orang lain yang benar-benar ada di mesin ini, urut kursi. */
  diMesin(mesin: string): OrangDuduk[] {
    return (this.sesi.get(mesin)?.pemain ?? []).flatMap((pid, kursi) => {
      const p = pid === null || pid === this.kamu ? null : this.di(pid);
      return p?.mesin === mesin ? [{ kursi, nama: p.profile.name, look: p.profile.look, online: p.online, solo: p.solo, hp: p.hp }] : [];
    });
  }
  /** Siapa pun yang punya kursi ini, walau dia sedang keluar sebentar. */
  diKursi(mesin: string, kursi: number) { const pid = this.sesi.get(mesin)?.pemain[kursi] ?? null; return pid === null ? null : this.di(pid); }
  /** Lawan main berdua: yang duduk di kursi sebelah. Kalau kosong dan cuma ada satu orang lain di room, dia yang ditunggu. */
  lawan(mesin: string): Lawan | null {
    const duduk = this.sesi.get(mesin)?.pemain.find((p) => p !== null && p !== this.kamu);
    const lain = this.lain();
    const p = duduk !== undefined && duduk !== null ? this.di(duduk) : lain.length === 1 ? lain[0]! : null;
    return p && { nama: p.profile.name, look: p.profile.look, online: p.online, solo: p.solo, mesin: p.mesin, hp: p.hp };
  }
  /** Yang sedang memakai mesin ini, kalau kursinya sudah habis untuk kita. */
  dipakai(mesin: string): string[] | null {
    const s = this.sesi.get(mesin);
    return s && !s.pemain.includes(this.kamu) && !s.pemain.includes(null) ? s.pemain.map((p) => p!).sort((a, b) => a - b).map((p) => this.nama(p)) : null;
  }
  tutup() { for (const f of this.lepas) f(); }
}
const SEBUTAN = ["", "sendirian", "berdua", "bertiga", "berempat", "berlima", "berenam", "bertujuh", "berdelapan"];
/** Dua orang jadi "berdua", enam jadi "berenam". */
export const sebutJumlah = (n: number) => SEBUTAN[n] ?? `ber-${n}`;
/** "Delf", "Delf dan Dia", atau "Delf, Dia, dan Kirana". */
export const sebutkan = (n: readonly string[]) => (n.length < 2 ? (n[0] ?? "") : n.length === 2 ? `${n[0]} dan ${n[1]}` : `${n.slice(0, -1).join(", ")}, dan ${n.at(-1)}`);
