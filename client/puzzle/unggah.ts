import { h } from "../ui/dom";
import { audio } from "../audio";
import { bukaUnggahan, GambarDitolak, keBlob, kecilkan } from "./bahan";
import type { GambarSendiri } from "./simpanan";

export interface Bidang { x: number; y: number; w: number; h: number }
type Pegangan = "geser" | "kiriAtas" | "kananAtas" | "kiriBawah" | "kananBawah";
/** Pilihan potongan. null berarti bebas. */
export const RASIO = [["Bebas", null], ["3:2", 1.5], ["4:3", 4 / 3], ["1:1", 1], ["16:9", 16 / 9]] as const;
const MIN = 0.12;
const jepit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Bidang terbesar dengan rasio ini, tepat di tengah. Satuannya 0 sampai 1 dari gambar. */
export function bidangTengah(rasio: number | null, gambar: number): Bidang {
  if (rasio === null) return { x: 0, y: 0, w: 1, h: 1 };
  const w = Math.min(1, rasio / gambar);
  const t = (w * gambar) / rasio;
  return { x: (1 - w) / 2, y: (1 - t) / 2, w, h: t };
}
/** Geser atau tarik sudutnya, tanpa pernah keluar dari gambar. */
export function tarikBidang(b: Bidang, p: Pegangan, dx: number, dy: number, rasio: number | null, gambar: number): Bidang {
  if (p === "geser") return { ...b, x: jepit(b.x + dx, 0, 1 - b.w), y: jepit(b.y + dy, 0, 1 - b.h) };
  const kiri = p === "kiriAtas" || p === "kiriBawah";
  const atas = p === "kiriAtas" || p === "kananAtas";
  // Sudut seberangnya diam di tempat.
  const [ax, ay] = [kiri ? b.x + b.w : b.x, atas ? b.y + b.h : b.y];
  const [maksW, maksH] = [kiri ? ax : 1 - ax, atas ? ay : 1 - ay];
  let w = jepit(b.w + (kiri ? -dx : dx), MIN, maksW);
  let t = jepit(b.h + (atas ? -dy : dy), MIN, maksH);
  if (rasio !== null) { const k = rasio / gambar; w = Math.min(Math.max(w, t * k), maksW, maksH * k); t = w / k; }
  return { x: kiri ? ax - w : ax, y: atas ? ay - t : ay, w, h: t };
}

/** Jendela memotong gambar dan memberi nama kotaknya. Semuanya di laptop sendiri. */
export function potongGambar(induk: HTMLElement, g: HTMLCanvasElement, namaAwal: string, selesai: (x: GambarSendiri | null) => void): () => void {
  const asli = g.width / g.height;
  let rasio: number | null = null;
  let b = bidangTengah(null, asli);
  const lihat = kecilkan(g, g.width, g.height, 900);
  const sorot = h("div", { class: "sorotPotong" }, ...(["kiriAtas", "kananAtas", "kiriBawah", "kananBawah"] as const).map((p) => h("i", { class: `sudut ${p}`, "data-p": p })));
  const bingkai = h("div", { class: "bingkaiPotong" }, lihat, sorot);
  bingkai.style.aspectRatio = String(asli);
  bingkai.style.setProperty("--r", String(asli));
  const ukuran = h("span", { class: "ukuranPotong" });
  const nama = h("input", { value: namaAwal, maxlength: 24, spellcheck: "false", "aria-label": "Nama kotak" });
  const pilihan = RASIO.map(([n, r]) => h("button", { "aria-pressed": String(r === null), onclick: (e) => { audio.emit("ui.tekan"); rasio = r; b = bidangTengah(r, asli); for (const x of pilihan) x.setAttribute("aria-pressed", String(x === e.currentTarget)); tampil(); } }, n));
  function tampil() {
    Object.assign(sorot.style, { left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });
    ukuran.textContent = `${Math.round(b.w * g.width)} x ${Math.round(b.h * g.height)} piksel`;
  }
  let tarik: { p: Pegangan; x: number; y: number; b: Bidang } | null = null;
  sorot.addEventListener("pointerdown", (e) => { e.preventDefault(); tarik = { p: ((e.target as HTMLElement).dataset.p as Pegangan | undefined) ?? "geser", x: e.clientX, y: e.clientY, b }; sorot.setPointerCapture(e.pointerId); });
  sorot.addEventListener("pointermove", (e) => { if (!tarik) return; const r = bingkai.getBoundingClientRect(); b = tarikBidang(tarik.b, tarik.p, (e.clientX - tarik.x) / r.width, (e.clientY - tarik.y) / r.height, rasio, asli); tampil(); });
  for (const n of ["pointerup", "pointercancel"] as const) sorot.addEventListener(n, () => { tarik = null; });
  const taruh = h("button", { class: "tombol utama", onclick: () => void simpan() }, "Taruh di rak");
  async function simpan() {
    taruh.disabled = true;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(b.w * g.width)); c.height = Math.max(1, Math.round(b.h * g.height));
    c.getContext("2d")!.drawImage(g, b.x * g.width, b.y * g.height, c.width, c.height, 0, 0, c.width, c.height);
    try {
      const data = new Uint8Array(await (await keBlob(c, 0.9)).arrayBuffer());
      const id = `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      tutup({ id, judul: nama.value.trim().slice(0, 24) || "Kotak baru", data, w: c.width, h: c.height, kecil: kecilkan(c, c.width, c.height, 420).toDataURL("image/jpeg", 0.82), diubah: Date.now() });
    } catch { taruh.disabled = false; ukuran.textContent = "Gambarnya gagal disimpan. Coba lagi, ya"; }
  }
  function tutup(x: GambarSendiri | null) { document.removeEventListener("keydown", tombol, true); lapis.remove(); g.width = g.height = 1; selesai(x); }
  const tombol = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); tutup(null); } if (e.key === "Enter" && e.target === nama) void simpan(); };
  document.addEventListener("keydown", tombol, true);
  const lapis = h("div", { class: "lapis lapisPotong" }, h("div", { class: "panel panelPotong", role: "dialog", "aria-modal": true, "aria-label": "Potong gambar" },
    h("div", { class: "panggungPotong" }, bingkai),
    h("div", { class: "sisiPotong" }, h("h2", {}, "Bikin kotak baru"), h("h3", {}, "Potong"), h("div", { class: "saklar potongRasio" }, ...pilihan), ukuran, h("h3", {}, "Nama kotak"), nama, h("p", { class: "catatan" }, "Gambarnya diproses di laptop ini. Lokasi fotonya dihapus. Dikirim ke yang lain hanya saat puzzlenya dimulai bareng."),
      h("div", { class: "baris" }, h("button", { class: "tombol", onclick: () => tutup(null) }, "Batal"), taruh))));
  induk.append(lapis);
  tampil();
  nama.select();
  return () => tutup(null);
}
/** Dari file sampai siap dipotong. Pesan kesalahannya selalu bisa ditampilkan. */
export async function dariBerkas(f: File): Promise<{ g: HTMLCanvasElement; nama: string } | { salah: string }> {
  try { return { g: await bukaUnggahan(f), nama: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/[\p{Cc}\p{Cf}]/gu, "").trim().slice(0, 24) || "Kotak baru" }; } catch (e) { return { salah: e instanceof GambarDitolak ? e.message : "Gambarnya tidak bisa dibuka" }; }
}
