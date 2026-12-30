import type { StatusPuzzle } from "../../shared/puzzle/jaringan";
import { type Rekor, sebelumnya, terbaik, tulisLama, tulisSelisih } from "../../shared/puzzle/rekor";
import { NAMA_GAYA } from "../../shared/puzzle/potong";
import { HEWAN, hewanUtuh } from "../art/hewan";
import { C, dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "../ui/dom";
import { sebutkan } from "../warga";
import { kecilkan } from "./bahan";
import { bukaBuku } from "./buku";
import type { BahanPuzzle, Puzzle } from "./index";
import * as L from "./loteng";
import type { LayarMain } from "./main";
import { rekor } from "./simpanan";

/** Cerita kecil tentang siapa melakukan apa. Bukan peringkat. */
export function cerita(s: StatusPuzzle["sumbangan"], sendirian: boolean): string[] {
  const isi: string[] = [];
  const pinggir = [...s].sort((a, b) => b.pinggir - a.pinggir)[0];
  const akhir = s.find((x) => x.akhir);
  if (sendirian || s.length < 2) return [akhir ? "Semuanya disusun sendiri. Sabarnya juara" : "Selesai juga akhirnya"];
  if (pinggir && pinggir.pinggir > 0) isi.push(`${pinggir.nama} paling banyak memasang pinggiran`);
  if (akhir) isi.push(`${akhir.nama} pemegang kepingan terakhir`);
  const tengah = [...s].filter((x) => x !== pinggir).sort((a, b) => b.pasang - b.pinggir - (a.pasang - a.pinggir))[0];
  if (tengah && tengah.pasang > tengah.pinggir) isi.push(`${tengah.nama} rajin di bagian tengah`);
  return isi;
}

/** Layar hasil: gajah membawa bingkai, lalu waktu dan ceritanya. */
export class LayarHasil {
  readonly el: HTMLElement;
  private selisih = h("p", { class: "selisihHasil" });
  private buku: ReturnType<typeof bukaBuku> | null = null;
  private mati = false;

  constructor(z: Puzzle, private main: LayarMain, private b: BahanPuzzle, private s: StatusPuzzle, private r: Rekor) {
    const info = s.info!;
    const lihat = kecilkan(b.gambar, b.gambar.width, b.gambar.height, 1500);
    this.garis(lihat, 1);
    const bingkai = h("div", { class: "bingkaiHasil" }, h("img", { class: "pakuHasil", src: dataUrl(L.pakuBingkai(), 1.5), alt: "" }), lihat);
    bingkai.style.setProperty("--r", String(lihat.width / lihat.height));
    const simpan = h("button", { class: "tombol", onclick: () => void this.simpan(simpan) }, "Simpan gambar");
    const pajang = h("button", { class: "tombol", onclick: () => { z.o.onPajang(`p-${info.kunci}`.slice(0, 60), this.kartu(1400)); audio.emit("ui.tekan"); pajang.textContent = "Sudah di dinding!"; pajang.disabled = true; } }, "Pajang di lobby");
    const lagi = h("button", { class: "tombol utama", onclick: () => { audio.emit("ui.tekan"); z.lagi(); } }, z.pemegang ? "Main lagi" : `Nunggu ${z.namaKursi(s.pemegang)}`);
    lagi.disabled = !z.pemegang;
    const orang = z.orang().length;
    this.el = h("div", { class: "hasilPuzzle" }, h("div", { class: "kiriHasil" }, bingkai, h("img", { class: "gajahHasil", src: dataUrl(hewanUtuh(HEWAN.gajah, "senang"), 1.5), alt: "" })),
      h("div", { class: "kartuHasil" }, h("h2", {}, "Jadi!"), h("p", { class: "namaHasil" }, `${info.judul}, ${info.n.toLocaleString("id-ID")} keping`), h("b", { class: "waktuHasil" }, tulisLama(r.lama)), this.selisih,
        h("ul", { class: "ceritaHasil" }, ...cerita(s.sumbangan, orang < 2).map((t) => h("li", {}, t)), s.petunjuk ? h("li", {}, `Petunjuk dipakai ${s.petunjuk} kali`) : null),
        h("div", { class: "aksiHasil" }, lagi, simpan, pajang, h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); this.buku ??= bukaBuku(this.el, { ...r }, () => { this.buku = null; }); } }, "Buku rekor"), h("button", { class: "tombol", onclick: () => z.tutup() }, "Keluar"))));
    this.segarkan();
  }
  segarkan() {
    void rekor.daftar().then((d) => {
      if (this.mati) return;
      const lalu = sebelumnya(d, this.r);
      const cepat = terbaik(d, this.r);
      this.selisih.textContent = lalu ? tulisSelisih(this.r.lama - lalu.lama) + (cepat?.id === this.r.id ? ". Rekor baru!" : "") : "Yang pertama untuk puzzle ini";
      this.buku?.segarkan();
    });
  }
  /** Garis potongannya tipis di atas gambar. */
  private garis(c: HTMLCanvasElement, tebal: number) {
    const k = c.getContext("2d")!;
    const s = c.width / this.b.potongan.w;
    k.lineJoin = "round";
    for (const [warna, w, d] of [["rgba(20,26,40,0.55)", 1.7, 0], ["rgba(255,250,235,0.4)", 1, 1.2]] as const) { k.strokeStyle = warna; k.lineWidth = w * tebal; k.beginPath(); for (const { t } of this.b.potongan.sisi) for (let i = 0; i < t.length; i += 2) { if (i) k.lineTo(t[i]! * s + d * tebal, t[i + 1]! * s + d * tebal); else k.moveTo(t[i]! * s + d * tebal, t[i + 1]! * s + d * tebal); } k.stroke(); }
  }
  /** Gambar dengan garis potongan, nama, dan waktunya. */
  private kartu(sisi: number): HTMLCanvasElement {
    const g = kecilkan(this.b.gambar, this.b.gambar.width, this.b.gambar.height, sisi);
    this.garis(g, sisi / 1500);
    const t = Math.round(Math.max(g.width, g.height) * 0.028);
    const [tepi, bawah] = [Math.round(t * 1.1), Math.round(t * 4.4)];
    const c = document.createElement("canvas");
    c.width = g.width + tepi * 2; c.height = g.height + tepi + bawah;
    const k = c.getContext("2d")!;
    k.fillStyle = "#F3E3C3"; k.fillRect(0, 0, c.width, c.height);
    k.drawImage(g, tepi, tepi);
    k.strokeStyle = C.tinta; k.lineWidth = Math.max(3, t * 0.14); k.strokeRect(tepi, tepi, g.width, g.height);
    k.fillStyle = C.tinta; k.textBaseline = "middle";
    const muat = (teks: string, x: number, y: number, besar: number, huruf: string, lebar: number, rata: CanvasTextAlign = "left") => { let b = besar; k.textAlign = rata; do { k.font = huruf.replace("$", String(b)); b *= 0.94; } while (k.measureText(teks).width > lebar && b > 8); k.fillText(teks, x, y); };
    const y0 = tepi + g.height;
    muat(this.s.info!.judul, tepi, y0 + bawah * 0.34, t * 1.35, '$px "Lilita One", sans-serif', g.width * 0.62);
    muat(`${sebutkan(this.r.pemain)}. ${this.s.info!.n.toLocaleString("id-ID")} keping, ${NAMA_GAYA[this.r.gaya]}`, tepi, y0 + bawah * 0.7, t * 0.8, '700 $px "Nunito", sans-serif', g.width * 0.66);
    muat(tulisLama(this.r.lama), c.width - tepi, y0 + bawah * 0.36, t * 1.5, '$px "Lilita One", sans-serif', g.width * 0.32, "right");
    muat(new Date(this.r.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), c.width - tepi, y0 + bawah * 0.72, t * 0.75, '700 $px "Nunito", sans-serif', g.width * 0.32, "right");
    return c;
  }
  private async simpan(b: HTMLButtonElement) {
    audio.emit("ui.tekan");
    b.disabled = true;
    await Promise.resolve();
    this.kartu(2400).toBlob((x) => {
      b.disabled = false;
      if (!x) { b.textContent = "Gagal menyimpan"; return; }
      const u = URL.createObjectURL(x);
      const a = h("a", { href: u, download: `${this.s.info!.judul.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40) || "puzzle"}-${this.s.info!.n}-keping.png` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(u), 20_000);
      b.textContent = "Tersimpan!";
      setTimeout(() => (b.textContent = "Simpan gambar"), 2000);
    }, "image/png");
  }
  tutup() { if (this.mati) return; this.mati = true; this.buku?.tutup(); this.main.tutup(); this.el.remove(); }
}
