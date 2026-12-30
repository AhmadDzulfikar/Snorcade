import { existsSync, readFileSync } from "node:fs";
import sharp from "sharp";
import type { Plugin } from "vite";

const FOTO = "privat/GAMBARR.jpg";
const KAMI = "privat/kami.json";
const SISI = 1400;
const VIRTUAL = "virtual:rahasia";

/** Isi `privat/kami.json`. Tanggal yang kosong atau salah tulis dianggap tidak ada. */
function tanggalJadian(): string {
  try { const t = String((JSON.parse(readFileSync(KAMI, "utf8")) as { tanggalJadian?: unknown }).tanggalJadian ?? ""); return /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t)) ? t : ""; } catch { return ""; }
}
/** Diputar sesuai arah fotonya, dikecilkan, dan semua metadata termasuk lokasi tidak ikut disimpan. Gambarnya sendiri tidak diubah. */
export const olahFoto = (asal: string | Buffer) => sharp(asal).rotate().resize(SISI, SISI, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer({ resolveWithObject: true });

/**
 * Foto kami hanya ada di hasil build sebagai file di /rahasia/ dengan nama acak yang cuma diketahui server.
 * Alamat itu selalu lewat server dulu (run_worker_first), dan server hanya mengeluarkannya untuk yang punya tanda masuk.
 * Saat development filenya tidak ditulis ke mana pun, tapi langsung dititipkan ke server lokal.
 */
export function pluginRahasia(): Plugin {
  // Vite membuat plugin ini lebih dari sekali dalam satu build, jadi nama acaknya dititipkan di proses.
  const acak = (process.env.KD_NAMA_RAHASIA ??= Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join(""));
  const nama = { foto: `rahasia/${acak}.webp`, info: `rahasia/${acak}.json` };
  let serve = false;
  const info = async () => {
    const foto = existsSync(FOTO) ? await olahFoto(FOTO) : null;
    return { foto: foto?.data ?? null, info: JSON.stringify({ foto: foto ? { w: foto.info.width, h: foto.info.height } : null, tanggal: tanggalJadian() }) };
  };
  return {
    name: "sepermainan:rahasia",
    configResolved(c) { serve = c.command === "serve"; },
    resolveId: (id) => (id === VIRTUAL ? `\0${VIRTUAL}` : null),
    async load(id) {
      if (id !== `\0${VIRTUAL}`) return null;
      if (!serve) return `export default ${JSON.stringify({ alamat: nama, dev: null })}`;
      const x = await info();
      return `export default ${JSON.stringify({ alamat: nama, dev: { foto: x.foto?.toString("base64") ?? null, info: x.info } })}`;
    },
    async generateBundle() {
      if (this.environment.name !== "client") return;
      const x = await info();
      if (x.foto) this.emitFile({ type: "asset", fileName: nama.foto, source: x.foto });
      else this.warn(`${FOTO} tidak ada. Pigura di Kubah Laut akan bertuliskan "Fotonya nyusul".`);
      this.emitFile({ type: "asset", fileName: nama.info, source: x.info });
    },
  };
}
