import { dataUrl } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { UKURAN } from "../data/frame";
import { kePng, namaBerkas } from "../gambar/susun";
import type { Sesi } from "../sesi";
import { ikonFoto } from "../seni/ikon";
import { badanNil, kepalaNil, rahang, type RautNil, rongga, sendawa } from "../seni/nilBesar";
import { kepala, klik, type Layar, saklar, tombol } from "./umum";

export interface OpsiHasil {
  s: Sesi;
  /** Menyusun PNG ukuran penuh sambil melapor progres asli, 0 sampai 1. */ siapkan: (lapor: (v: number) => void) => Promise<HTMLCanvasElement>;
  /** Langsung ke hasil tanpa animasi, misalnya setelah ganti frame. */ langsung: boolean;
  tenang: boolean;
  /** Dua laptop: animasinya mulai di jam yang sama. */ tungguMulai?: () => Promise<void>;
  ulang: (i: number[]) => void;
  gantiFrame: () => void;
  baru: () => void;
  keluar: () => void;
  pajang?: () => Promise<string> | string;
  ajak?: () => Promise<boolean>;
  tambahan?: Node[];
}
const LANGKAH = 9;
const LAMA_CETAK = 7_000;
/** Kertas keluar per bagian: maju, berhenti sebentar, maju lagi. Mengembalikan kemajuan dan apakah motornya jalan. */
export function majuCetak(t: number): { maju: number; motor: boolean } {
  const f = Math.min(1, Math.max(0, t)) * LANGKAH;
  const i = Math.min(LANGKAH - 1, Math.floor(f));
  const s = Math.min(1, (f - i) / 0.66);
  return { maju: t >= 1 ? 1 : (i + s * s * (3 - 2 * s)) / LANGKAH, motor: t < 1 && f - i < 0.66 };
}

export function layarHasil(o: OpsiHasil): Layar & { kabari: (t: string) => void } {
  const { s } = o;
  let mati = false;
  let kanvas: HTMLCanvasElement | null = null;
  let png: Promise<Blob> | null = null;
  let raf = 0;
  const waktu: number[] = [];
  const nanti = (ms: number) => new Promise<void>((ok) => { waktu.push(window.setTimeout(ok, ms)); });
  const u = UKURAN[s.data.bentuk];
  const melintang = s.data.bentuk === "lebar";

  // ---- Panggung kuda nil ----
  const kepalaImg = Object.fromEntries((["lihat", "kunyah", "malu", "bangga"] as RautNil[]).map((r) => [r, dataUrl(kepalaNil(r), 2)])) as Record<RautNil, string>;
  const kepalaEl = h("img", { class: "nilKepala", src: kepalaImg.lihat, alt: "" });
  const rahangEl = h("img", { class: "nilRahang", src: dataUrl(rahang(), 2), alt: "" });
  const kertas = h("div", { class: `kertas ${s.data.bentuk}` });
  const pucat = h("canvas", { class: "pucat" });
  const lubang = h("div", { class: "lubangKertas" }, kertas);
  const uap = h("img", { class: "uapSendawa", src: dataUrl(sendawa(), 2), alt: "" });
  const nil = h("div", { class: "nilBesar" }, h("img", { class: "nilBadan", src: dataUrl(badanNil(), 2), alt: "" }), h("img", { class: "nilRongga", src: dataUrl(rongga(), 2), alt: "" }), rahangEl, lubang, kepalaEl, uap);
  const teks = h("p", { class: "teksCetak", role: "status" }, "Kuda nil lagi ngunyah foto kalian...");
  const bar = h("i", {});
  const rel = h("div", { class: "relUnduh relCetak", role: "progressbar", "aria-label": "Menyusun foto" }, bar);
  const lewati = h("button", { class: "tombol kecil lewati", onclick: () => { klik(); lompat = true; } }, "Lewati");
  const petunjuk = h("button", { class: "petunjukTarik", hidden: true, onclick: () => ambil() }, ikonFoto("panah"), h("span", {}, "Tarik fotonya"));
  const panggung = h("div", { class: "panggungCetak" }, h("i", { class: "sorotLampu" }), nil, h("div", { class: "infoCetak" }, teks, rel), lewati, petunjuk);
  const raut = (r: RautNil) => { kepalaEl.src = kepalaImg[r]; };
  const buka = (v: number) => { nil.style.setProperty("--buka", String(v)); };
  let lompat = o.tenang;

  // ---- Halaman hasil ----
  const kabar = h("p", { class: "ketFoto", role: "status" });
  const gambar = h("div", { class: `hasilGambar ${s.data.bentuk}` });
  const unduh = tombol("Download PNG", () => void simpan(), true, "tombolUnduh");
  unduh.prepend(ikonFoto("unduh"));
  const simpan = async () => {
    unduh.disabled = true;
    try {
      const b = await (png ??= kePng(kanvas!));
      const url = URL.createObjectURL(b);
      const a = h("a", { href: url, download: namaBerkas(s.nama) });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      s.diunduh = true;
      kabar.textContent = `Tersimpan di folder Download, ${kanvas!.width} x ${kanvas!.height} piksel.`;
      audio.emit("ui.simpan");
    } catch { kabar.textContent = "Gagal menyimpan. Coba sekali lagi."; }
    unduh.disabled = false;
  };
  const susunUlang = async () => { unduh.disabled = true; kabar.textContent = "Lagi disusun ulang..."; kanvas = await o.siapkan(() => {}); if (mati) return; png = null; s.diunduh = false; pasangGambar(); unduh.disabled = false; kabar.textContent = ""; };
  const pasangGambar = () => { kanvas!.setAttribute("role", "img"); kanvas!.setAttribute("aria-label", "Hasil foto"); kanvas!.style.aspectRatio = `${u.w} / ${u.h}`; gambar.replaceChildren(kanvas!); };
  const tgl = saklar("Tanggal", s.tanggal !== null, (v) => { s.tanggal = v ? tanggalTadi : null; void susunUlang(); });
  const tanggalTadi = s.tanggal ?? new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  const merek = saklar("Nama kecil Snorcade", s.merek, (v) => { s.merek = v; void susunUlang(); });

  const pilihUlang = h("div", { class: "pilihUlang", hidden: true });
  const bukaUlang = () => {
    pilihUlang.hidden = !pilihUlang.hidden;
    if (pilihUlang.hidden) return;
    const pilih = new Set<number>();
    const mulai = tombol("Foto lagi", () => o.ulang([...pilih].sort((a, b) => a - b)), true);
    mulai.disabled = true;
    pilihUlang.replaceChildren(h("p", {}, "Pilih yang mau diulang"), h("div", { class: "barisUlang" }, ...s.data.foto.map((k, i) => {
      const c = h("canvas", { width: 120, height: Math.round((120 * k.h) / k.w) });
      const m = kanvas!.width / u.w;
      c.getContext("2d")!.drawImage(kanvas!, k.x * m, k.y * m, k.w * m, k.h * m, 0, 0, c.width, c.height);
      const b = h("button", { "aria-pressed": "false", "aria-label": `Foto ${i + 1}`, onclick: () => { klik(); const v = !pilih.has(i); if (v) pilih.add(i); else pilih.delete(i); b.setAttribute("aria-pressed", String(v)); mulai.disabled = pilih.size === 0; } }, c);
      return b;
    })), h("div", { class: "barisTombol" }, mulai));
  };
  const alat = (n: Parameters<typeof ikonFoto>[0], t: string, f: () => void) => h("button", { class: "tombol kecil lebarPenuh", onclick: () => { klik(); f(); } }, ikonFoto(n), t);
  // Peringatan kalau foto belum diunduh.
  const pastikan = (f: () => void) => {
    if (s.diunduh) return f();
    const l = h("div", { class: "lapis" }, h("div", { class: "panel", role: "dialog", "aria-modal": true, "aria-label": "Foto belum diunduh" }, h("h2", {}, "Fotonya belum di-download"), h("p", { class: "rata" }, "Kalau keluar sekarang, fotonya hilang. Kami tidak menyimpannya di mana pun."),
      h("div", { class: "barisTombol" }, tombol("Download dulu", () => { l.remove(); void simpan(); }, true), tombol("Tetap keluar", () => { l.remove(); f(); }), tombol("Batal", () => l.remove()))));
    el.append(l);
    (l.querySelector(".utama") as HTMLElement).focus();
  };
  const panel = h("div", { class: "panelFoto panelHasil" }, h("h3", {}, "Ini dia fotonya!"), unduh, kabar,
    alat("ulang", "Foto ulang", bukaUlang), pilihUlang, alat("bingkai", "Ganti frame atau latar", o.gantiFrame),
    o.pajang ? alat("paku", "Pajang di dinding", () => { void Promise.resolve(o.pajang!()).then((t) => { kabar.textContent = t; }); }) : null,
    o.ajak ? alat("salin", "Salin ajakan", () => { void o.ajak!().then((ok) => { kabar.textContent = ok ? "Ajakannya tersalin. Kirim ke pasanganmu!" : "Gagal menyalin."; }); }) : null,
    tgl.el, merek.el, ...(o.tambahan ?? []),
    h("div", { class: "barisTombol duaTombol" }, tombol("Foto baru", () => pastikan(o.baru)), tombol("Balik ke lobby", () => pastikan(o.keluar))));
  const hasil = h("div", { class: "tengahFoto duaKolomHasil", hidden: true }, gambar, panel);
  const judul = kepala("Hasil", () => pastikan(o.keluar));
  const el = h("section", { class: "halamanFoto halamanHasil" }, judul, hasil, panggung);

  let terambil = false;
  const ambil = () => {
    if (terambil || mati) return;
    terambil = true;
    audio.emit("foto.sobek");
    kertas.classList.add("lepas");
    waktu.push(window.setTimeout(tampil, lompat ? 0 : 380));
  };
  const tampil = () => {
    if (mati) return;
    cancelAnimationFrame(raf);
    panggung.classList.add("selesai");
    hasil.hidden = false;
    el.classList.add("terang");
    pasangGambar();
    unduh.focus({ preventScroll: true });
    waktu.push(window.setTimeout(() => panggung.remove(), 420));
  };
  // Tarik dengan mouse untuk melepas kertas dari mulutnya.
  let y0: number | null = null;
  let x0 = 0;
  kertas.addEventListener("pointerdown", (e) => { if (petunjuk.hidden) return; y0 = e.clientY; x0 = e.clientX; kertas.setPointerCapture(e.pointerId); });
  kertas.addEventListener("pointermove", (e) => { if (y0 === null) return; const dy = e.clientY - y0; const dx = e.clientX - x0; kertas.style.setProperty("--tx", `${dx * 0.5}px`); kertas.style.setProperty("--ty", `${Math.max(0, dy) * 0.6}px`); if (Math.hypot(dx, Math.max(0, dy)) > 70) { y0 = null; ambil(); } });
  const lepas = () => { if (y0 !== null) { y0 = null; kertas.style.setProperty("--tx", "0px"); kertas.style.setProperty("--ty", "0px"); } };
  kertas.addEventListener("pointerup", lepas);
  kertas.addEventListener("pointercancel", lepas);

  const main = async () => {
    const mulai = performance.now();
    if (o.langsung) { panggung.classList.add("cepat"); lompat = true; }
    nil.classList.add("mengunyah");
    raut("kunyah");
    let gigit = 0;
    const nyam = window.setInterval(() => { if (!lompat && gigit++ % 1 === 0) audio.emit("foto.kunyah"); }, 640);
    waktu.push(nyam);
    kanvas = await o.siapkan((v) => { bar.style.width = `${v * 100}%`; });
    if (mati) { clearInterval(nyam); return; }
    png = kePng(kanvas);
    png.catch(() => { png = null; });
    // Dikunyah minimal sebentar, supaya leluconnya sempat terlihat.
    while (!lompat && performance.now() - mulai < 1900) await nanti(60);
    if (o.tungguMulai && !lompat) await o.tungguMulai();
    clearInterval(nyam);
    if (mati) return;
    if (lompat) return tampil();

    // ---- Mencetak ----
    const k = h("canvas", { width: melintang ? u.h * 1.5 : u.w * 1.5, height: melintang ? u.w * 1.5 : u.h * 1.5 });
    const c = k.getContext("2d")!;
    c.imageSmoothingQuality = "high";
    // Frame lebar keluar berdiri dulu, lalu direbahkan setelah diambil.
    if (melintang) { c.translate(k.width, 0); c.rotate(Math.PI / 2); c.drawImage(kanvas, 0, 0, u.w * 1.5, u.h * 1.5); } else c.drawImage(kanvas, 0, 0, k.width, k.height);
    kertas.style.setProperty("--rasio", String(k.width / k.height));
    // Kertas yang baru keluar masih pucat. Lapisannya mengikuti bentuk frame, bukan kotak.
    pucat.width = Math.round(k.width / 4);
    pucat.height = Math.round(k.height / 4);
    const cp = pucat.getContext("2d")!;
    cp.drawImage(k, 0, 0, pucat.width, pucat.height);
    cp.globalCompositeOperation = "source-in";
    cp.fillStyle = "#FFFDF6";
    cp.fillRect(0, 0, pucat.width, pucat.height);
    kertas.replaceChildren(k, pucat);
    nil.classList.remove("mengunyah");
    rel.hidden = true;
    teks.textContent = "Eh, keluar!";
    raut("lihat");
    buka(1);
    audio.emit("lobby.boing");
    await nanti(420);
    panggung.classList.add("mencetak");
    const t0 = performance.now();
    let motorTadi = false;
    await new Promise<void>((ok) => {
      const f = () => {
        if (mati || lompat) return ok();
        const t = (performance.now() - t0) / LAMA_CETAK;
        const { maju, motor } = majuCetak(t);
        if (motor && !motorTadi) audio.emit("foto.motor");
        motorTadi = motor;
        kertas.style.setProperty("--maju", String(maju));
        nil.style.setProperty("--getar", motor ? `${Math.sin(performance.now() * 0.09) * 1.6}px` : "0px");
        pucat.style.opacity = String(Math.max(0, 0.62 - t * 0.5));
        if (t < 1) raf = requestAnimationFrame(f); else ok();
      };
      f();
    });
    if (mati) return;
    if (lompat) return tampil();
    pucat.classList.add("hilang");
    kertas.classList.add("berayun");
    teks.textContent = "";
    await nanti(650);
    if (mati) return;
    // Sendawa kecil, lalu malu.
    raut("malu");
    nil.classList.add("sendawa");
    audio.emit("foto.sendawa");
    teks.textContent = "Eh, maaf...";
    await nanti(900);
    petunjuk.hidden = false;
    lewati.hidden = true;
  };
  lewati.addEventListener("click", () => { if (kanvas && panggung.classList.contains("mencetak")) return; });
  void main().catch((e: unknown) => { console.error(e); teks.textContent = "Fotonya gagal disusun. Coba kembali ke studio lalu cetak lagi."; rel.hidden = true; });
  return { el, kabari: (t) => { kabar.textContent = t; }, tutup: () => { mati = true; cancelAnimationFrame(raf); for (const x of waktu) { clearTimeout(x); clearInterval(x); } if (kanvas) kanvas.width = kanvas.height = 1; } };
}
