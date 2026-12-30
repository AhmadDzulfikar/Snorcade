import { C } from "../art/svg";

const HURUF = '"Lilita One", sans-serif';
/** Pecah teks jadi baris yang muat. Baris baru dari penulisnya tetap dihormati. */
export function barisTeks(k: CanvasRenderingContext2D, teks: string, lebar: number): string[] {
  return teks.split("\n").flatMap((p) => {
    const hasil: string[] = [];
    let kini = "";
    for (const kata of p.split(" ")) {
      let sisa = kata;
      if (k.measureText(kini ? `${kini} ${sisa}` : sisa).width <= lebar) { kini = kini ? `${kini} ${sisa}` : sisa; continue; }
      if (kini) hasil.push(kini);
      // Kata yang lebih panjang dari kertasnya dipotong per huruf.
      while (k.measureText(sisa).width > lebar) { const h = [...sisa]; let n = h.length; while (n > 1 && k.measureText(h.slice(0, n).join("")).width > lebar) n--; hasil.push(h.slice(0, n).join("")); sisa = h.slice(n).join(""); }
      kini = sisa;
    }
    return [...hasil, kini];
  });
}
/** Foto malam ini: potongan ruangan di dalam bingkai Polaroid, dengan nama dan tanggal. */
export async function polaroid(g: HTMLImageElement, area: { x: number; y: number; w: number; h: number }, nama: string, tanggal: Date): Promise<HTMLCanvasElement> {
  await document.fonts.load(`40px ${HURUF}`).catch(() => {});
  const [W, H] = [1200, 1340];
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const k = c.getContext("2d")!;
  k.fillStyle = "#FFFDF6";
  k.fillRect(0, 0, W, H);
  const s = 1080;
  // Potong persegi di tengah area, tanpa melebarkan gambarnya.
  const q = Math.min(area.w, area.h * 1.02);
  k.imageSmoothingQuality = "high";
  k.drawImage(g, area.x + (area.w - q) / 2, area.y + (area.h - q) / 2, q, q, 60, 60, s, s);
  k.strokeStyle = C.tinta;
  k.lineWidth = 6;
  k.strokeRect(60, 60, s, s);
  k.fillStyle = C.tinta;
  k.textAlign = "center";
  k.textBaseline = "middle";
  let u = 66;
  do k.font = `${u}px ${HURUF}`; while (k.measureText(nama).width > 1000 && (u -= 3) > 24);
  k.fillText(nama, W / 2, 1212);
  k.font = '800 36px "Nunito", sans-serif';
  k.fillStyle = C.abu;
  k.fillText(tanggal.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }), W / 2, 1280);
  return c;
}
/** Pesan dalam botol sebagai gambar, supaya penerimanya bisa menyimpannya. */
export async function kertasPesan(teks: string, dari: string): Promise<HTMLCanvasElement> {
  await document.fonts.load('700 44px "Nunito"').catch(() => {});
  const c = document.createElement("canvas");
  const k = c.getContext("2d")!;
  const huruf = '700 44px "Nunito", sans-serif';
  k.font = huruf;
  const b = barisTeks(k, teks, 860);
  c.width = 1080;
  c.height = Math.max(620, 300 + b.length * 62);
  k.fillStyle = "#F3E3C3";
  k.fillRect(0, 0, c.width, c.height);
  k.strokeStyle = "#C98A4B";
  k.lineWidth = 10;
  k.strokeRect(30, 30, c.width - 60, c.height - 60);
  k.fillStyle = C.tinta;
  k.font = huruf;
  k.textBaseline = "top";
  b.forEach((x, i) => k.fillText(x, 110, 110 + i * 62));
  k.font = `44px ${HURUF}`;
  k.textAlign = "right";
  k.fillText(`dari ${dari}`, c.width - 100, c.height - 130);
  return c;
}
export const unduhPng = (c: HTMLCanvasElement, nama: string) => new Promise<boolean>((ok) => c.toBlob((b) => {
  if (!b) return ok(false);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(b);
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  ok(true);
}, "image/png"));
