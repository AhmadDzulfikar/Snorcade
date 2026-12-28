import { type Gambar, svg } from "./svg";

/** SVG ke canvas. Memakai onload, karena decode() untuk SVG kadang ditolak Safari. */
export function raster(g: Gambar, skala = 2): Promise<HTMLCanvasElement> {
  return new Promise((ok, gagal) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.round(g.w * skala);
      c.height = Math.round(g.h * skala);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      ok(c);
    };
    img.onerror = () => gagal(new Error("Gambar SVG gagal dimuat"));
    img.src = `data:image/svg+xml,${encodeURIComponent(svg(g, skala))}`;
  });
}
