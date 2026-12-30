import { type Kelompok, keMeja, kemajuan, NAMPAN_MAKS, ringkas } from "../../shared/puzzle/aturan";
import type { StatusPuzzle } from "../../shared/puzzle/jaringan";
import { pusatKeping } from "../../shared/puzzle/potong";
import { jamPuzzle } from "../../shared/puzzle/rekor";
import { type Pid, WARNA_PEMAIN } from "../../shared/protocol";
import { koin } from "../art/karakter";
import { ikonEmote } from "../art/perabot";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "../ui/dom";
import { tombolIkon } from "../ui/ikon";
import { type Atlas, panggangAtlas } from "./atlas";
import { kecilkan, rataWarna } from "./bahan";
import type { BahanPuzzle, Puzzle } from "./index";
import { kainTerbaik, mulaiMeja, MejaPuzzle } from "./meja";
import { KAIN, tangan } from "./seni";
import { simpanan } from "./simpanan";

const WARNA_NAMPAN = ["#7FB6E8", "#8FD3B6", "#F6B73C", "#F7A6B8", "#C9A7E8", "#E8674F"] as const;
const KURSOR = (["buka", "jepit"] as const).map((j) => (w: string) => `url("${dataUrl({ ...tangan(j, w), w: 100, h: 112 }, 0.46)}") 11 8, ${j === "buka" ? "grab" : "grabbing"}`);
type Orang = ReturnType<Puzzle["orang"]>[number];

/** Layar bermain: meja, bar atas dan bawah, nampan, contekan, peta kecil, dan semua tombol. */
export class LayarMain {
  readonly el = h("div", { class: "mainPuzzle" });
  meja!: MejaPuzzle;
  private kanvas = h("div", { class: "kanvasPuzzle" });
  private phaser: { hancur: () => void } | null = null;
  private atlas: Atlas | null = null;
  private jam = h("b", { class: "jamPuzzle" }, "0:00:00");
  private persen = h("b", {}, "0%");
  private jumlah = h("span", { class: "orangPuzzle" });
  private alat = new Map<string, HTMLButtonElement>();
  private rakNampan = h("div", { class: "rakNampan", hidden: true });
  private isiNampan = h("div", { class: "isiNampan", hidden: true });
  private nampanBuka = -1;
  private contekan: HTMLElement;
  private intip: HTMLElement;
  private peta = h("canvas", { class: "petaPuzzle", width: 176, height: 118, "aria-label": "Peta meja" });
  private petaVersi = -1;
  private warnaKeping: string[] = [];
  private kabar = h("div", { class: "kabarPuzzle", role: "status", hidden: true });
  private kabarJam = 0;
  private batal = new AbortController();
  private detak = 0;
  private kain = 0;
  private bayangan: boolean;
  private status: StatusPuzzle;
  private simpanAkhir = performance.now();
  private kotor = false;
  private penuh = false;
  private kecil = "";
  private usai = false;
  private mati = false;
  private waktuMain = 0;

  constructor(private z: Puzzle, private b: BahanPuzzle, s: StatusPuzzle, tumpah: boolean, lapor: (v: number) => void) {
    this.status = s;
    const info = s.info!;
    this.bayangan = info.bayangan;
    const alat = (id: string, nama: string, tombol: string, f: () => void) => { const b = h("button", { class: "alatPuzzle", "data-alat": id, "aria-pressed": "false", onclick: () => { audio.emit("ui.tekan"); f(); b.blur(); } }, h("i", { class: `ikonAlat ikon-${id}` }), h("span", {}, nama), tombol ? h("kbd", {}, tombol) : null); this.alat.set(id, b); return b; };
    this.contekan = h("div", { class: "contekan" }, h("div", { class: "judulContekan" }, "Contekan", h("button", { "aria-label": "Tutup contekan", onclick: () => this.aturContekan(false) }, "×")), h("div", { class: "gambarContekan" }), h("i", { class: "tarikContekan" }));
    this.intip = h("div", { class: "intipPuzzle", hidden: true });
    this.el.append(this.kanvas,
      h("header", { class: "barPuzzle atasPuzzle" }, tombolIkon("kembali", "Berhenti dulu", () => this.istirahat()), h("div", { class: "judulPuzzle" }, h("b", {}, info.judul), h("span", {}, `${info.n.toLocaleString("id-ID")} keping`)),
        h("button", { class: "waktuPuzzle", "aria-label": "Sembunyikan waktu", onclick: (e) => { const t = e.currentTarget as HTMLElement; t.classList.toggle("tutupWaktu"); t.blur(); } }, h("i", {}), this.jam), h("div", { class: "persenPuzzle" }, this.persen), this.jumlah),
      this.rakNampan, this.isiNampan, this.contekan, this.intip, this.peta, this.kabar,
      h("footer", { class: "barPuzzle bawahPuzzle" }, alat("pinggiran", "Pinggiran", "P", () => this.aturPinggiran(!this.meja.hanyaPinggir)), alat("ratakan", "Ratakan", "", () => this.ratakan()), alat("nampan", "Nampan", "", () => { this.rakNampan.hidden = !this.rakNampan.hidden; this.tekanAlat("nampan", !this.rakNampan.hidden); this.gambarNampan(); }),
        alat("contekan", "Contekan", "Q", () => this.aturContekan(this.contekan.hidden === true)), info.mode === "garis" ? alat("bayangan", "Bayangan", "", () => { this.bayangan = !this.bayangan; this.meja.aturBayangan(this.bayangan); this.tekanAlat("bayangan", this.bayangan); }) : null, alat("petunjuk", "Petunjuk", "", () => this.mintaPetunjuk()), alat("meja", "Meja", "", () => { this.kain = (this.kain + 1) % KAIN.length; this.meja.pasangKain(this.kain); this.beritahu(KAIN[this.kain]!.nama); })));
    this.aturContekan(true);
    void this.siapkan(tumpah, lapor);
  }
  private async siapkan(tumpah: boolean, lapor: (v: number) => void) {
    const { b, z } = this;
    const kecil = kecilkan(b.gambar, b.gambar.width, b.gambar.height, 900);
    this.kecil = kecilkan(b.gambar, b.gambar.width, b.gambar.height, 260).toDataURL("image/jpeg", 0.75);
    this.contekan.style.setProperty("--rasio", String(b.gambar.width / b.gambar.height));
    this.contekan.querySelector(".gambarContekan")!.append(kecil);
    this.warnaKeping = this.hitungWarna(kecil);
    this.kain = kainTerbaik(rataWarna(kecil));
    try { this.atlas = await panggangAtlas(b.potongan, b.gambar, { lapor: (v) => lapor(v * 0.96), batal: this.batal.signal }); } catch { return; }
    if (this.mati) return;
    this.meja = new MejaPuzzle({
      pemain: z.pemain, potongan: b.potongan, atlas: this.atlas, gambar: b.gambar, tenang: z.o.tenang, warnaSendiri: z.o.warga.kamu, kain: this.kain, bayangan: this.bayangan,
      onGerak: (x, y, d) => { if (!z.o.net.sesak()) z.kirim("gerak", { x, y, ...(d ? { d } : {}) }); }, onKamera: () => { this.petaVersi = -1; }, onSeret: (v) => this.seret(v),
      onPilih: (n) => { if (n) this.beritahu(`${n} keping dipilih. Tarik ke meja atau ke nampan`); }, onPasang: () => this.berubah(), onTerakhir: (v) => { if (!this.usai) audio.mintaMusik(v ? null : "musik.puzzle", 2.5); },
    });
    const p = mulaiMeja(this.meja, this.kanvas);
    this.phaser = p;
    await new Promise<void>((ok) => p.game.events.once("ready", () => ok()));
    if (this.mati) return;
    this.ukurKanan();
    await this.meja.muat();
    // Kanvasnya sudah di GPU, jadi salinan di memori biasa tidak perlu lagi kecuali untuk isi nampan.
    if (this.mati) return;
    this.tekanAlat("bayangan", this.bayangan);
    this.pasangKendali();
    this.aturOrang(z.orang());
    this.detak = window.setInterval(() => this.tik(), 250);
    if (tumpah) { this.meja.tumpahkan(); this.kotor = true; }
    lapor(1);
    this.aturStatus(this.status);
    if (this.status.info!.n >= 480 && this.status.waktu.lama === 0) this.beritahu("Yang ini lama. Tenang, otomatis tersimpan", 5_000);
    this.gambarNampan();
  }
  /** Warna di tengah tiap keping, untuk peta kecil. Dibaca sebelum kepingnya dipanggang, supaya tidak menunggu antrean gambar yang panjang. */
  private hitungWarna(g: HTMLCanvasElement) {
    const k = kecilkan(g, g.width, g.height, 320);
    const d = k.getContext("2d")!.getImageData(0, 0, k.width, k.height).data;
    const s = k.width / this.b.potongan.w;
    return pusatKeping(this.b.potongan).map(([x, y]) => { const o = (Math.min(k.height - 1, Math.round(y * s)) * k.width + Math.min(k.width - 1, Math.round(x * s))) * 4; return `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`; });
  }

  // ---- Mouse, trackpad, dan keyboard ----
  private pasangKendali() {
    const o = { signal: this.batal.signal };
    const k = this.kanvas;
    const m = this.meja;
    const warna = WARNA_PEMAIN[this.z.o.warga.kamu]!;
    k.style.cursor = KURSOR[0]!(warna);
    this.kursor = (jepit) => { k.style.cursor = KURSOR[jepit ? 1 : 0]!(warna); };
    k.addEventListener("pointerdown", (e) => { if (e.button === 2) return; k.setPointerCapture(e.pointerId); m.tekan(e.clientX, e.clientY, e.button, e.shiftKey); if (!this.isiNampan.hidden && e.button === 0 && !m.sedangSeret) this.tutupNampan(); }, o);
    // Didengar di jendela, supaya keping yang menempel di kursor tetap ikut walau melewati bar.
    addEventListener("pointermove", (e) => { m.gerak(e.clientX, e.clientY); this.sorotNampan(e); this.pudarkan(e); }, o);
    k.addEventListener("pointerup", (e) => { if (e.button === 2) return; const n = this.nampanDi(e.clientX, e.clientY); if (n !== null && m.sedangSeret) this.keNampan(n); else m.lepas(e.clientX, e.clientY); }, o);
    k.addEventListener("pointercancel", () => m.jatuhkan(), o);
    addEventListener("blur", () => { m.jatuhkan(); m.spasi = false; this.intip.hidden = true; }, o);
    k.addEventListener("contextmenu", (e) => { e.preventDefault(); if (m.sedangSeret || m.cari(e.clientX, e.clientY)) { if (!m.putar(e.clientX, e.clientY) && !this.status.info!.putar) return; } else { const [x, y] = m.titik(e.clientX, e.clientY); this.z.kirim("tunjuk", { x, y }); } }, o);
    let mouse = false;
    k.addEventListener("wheel", (e) => {
      e.preventDefault();
      // Cubitan trackpad datang sebagai roda dengan Ctrl. Dua jari menggeser, dan roda mouse melompat dalam langkah besar.
      if (e.ctrlKey) return m.zoom(Math.exp(-e.deltaY * 0.011), e.clientX, e.clientY);
      const roda = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
      if (e.deltaMode !== 0 || (e.deltaX === 0 && Math.abs(roda) >= 120 && roda % 120 === 0)) mouse = true; else if (e.deltaX !== 0 || Math.abs(e.deltaY) < 40) mouse = false;
      if (mouse) m.zoom(Math.exp(-Math.sign(e.deltaY) * Math.min(1.2, Math.abs(e.deltaY) / (e.deltaMode ? 3 : 100)) * 0.19), e.clientX, e.clientY); else m.geserLayar(e.deltaX, e.deltaY);
    }, { ...o, passive: false });
    // Safari di MacBook mengirim cubitan sebagai "gesture", bukan sebagai roda dengan Ctrl.
    let skala = 1;
    const cubit = (nama: string, f: (e: Event & { scale: number; clientX: number; clientY: number }) => void) => k.addEventListener(nama, ((e: Event) => { e.preventDefault(); f(e as Event & { scale: number; clientX: number; clientY: number }); }) as EventListener, { ...o, passive: false });
    cubit("gesturestart", () => { skala = 1; });
    cubit("gesturechange", (e) => { m.zoom(e.scale / skala, e.clientX, e.clientY); skala = e.scale; });
    cubit("gestureend", () => {});
    addEventListener("keydown", (e) => this.tombol(e), o);
    addEventListener("keyup", (e) => { if (e.code === "Space") { m.spasi = false; k.classList.remove("geserMeja"); } if (e.code === "KeyQ") this.intip.hidden = true; }, o);
    this.peta.addEventListener("pointerdown", (e) => { this.peta.setPointerCapture(e.pointerId); this.klikPeta(e); }, o);
    this.peta.addEventListener("pointermove", (e) => { if (e.buttons) this.klikPeta(e); }, o);
    this.tarikContekan(o);
  }
  private kursor: (jepit: boolean) => void = () => {};
  private tombol(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || this.usai) return;
    const m = this.meja;
    if (e.code === "Space") { e.preventDefault(); m.spasi = true; this.kanvas.classList.add("geserMeja"); return; }
    if (e.code === "KeyQ") { if (!e.repeat) { this.intip.replaceChildren(h("img", { src: this.gambarBesar(), alt: "" })); this.intip.hidden = false; } return; }
    if (e.key === "+" || e.key === "=") return m.zoom(1.25);
    if (e.key === "-" || e.key === "_") return m.zoom(0.8);
    if (e.repeat) return;
    if (e.key === "0") { this.ukurKanan(); return m.semuaMeja(); }
    if (e.code === "KeyR") { if (this.status.info!.putar) m.putar(); return; }
    if (e.code === "KeyP") return this.aturPinggiran(!m.hanyaPinggir);
    if (e.key === "Escape") { if (m.sedangSeret) m.jatuhkan(); else if (!this.isiNampan.hidden) this.tutupNampan(); else m.bersihkanPilihan(); return; }
    const n = "123456".indexOf(e.key);
    if (e.key.length === 1 && n >= 0) { this.z.o.net.kirim({ t: "emote", n }); this.emote(this.z.kursi, n); }
  }
  private gambarUrl = "";
  private gambarBesar() { return (this.gambarUrl ||= kecilkan(this.b.gambar, this.b.gambar.width, this.b.gambar.height, 1600).toDataURL("image/jpeg", 0.86)); }
  private seret(v: boolean) { this.kursor(v); this.el.classList.toggle("menyeret", v); if (!v) for (const n of this.rakNampan.children) n.classList.remove("dituju"); }

  // ---- Alat ----
  private tekanAlat(id: string, v: boolean) { this.alat.get(id)?.setAttribute("aria-pressed", String(v)); }
  private aturPinggiran(v: boolean) { this.meja.aturPinggiran(v); this.tekanAlat("pinggiran", v); }
  private ratakan() { const t = this.meja.ratakan(); if (!t.length) return this.beritahu("Tidak ada keping lepas di layar"); for (let i = 0; i < t.length; i += 300) this.z.kirim("ratakan", { t: t.slice(i, i + 300) }); audio.emit("puzzle.ambil"); }
  private mintaPetunjuk() { if (this.status.petunjuk >= 3) return this.beritahu("Petunjuknya sudah habis"); this.z.kirim("petunjuk", {}); this.beritahu(`Petunjuk ${this.status.petunjuk + 1} dari 3. Tercatat di rekor`); }
  private aturContekan(v: boolean) { this.contekan.hidden = !v; this.tekanAlat("contekan", v); this.ukurKanan(); }
  /** Contekan yang masih di tempat awalnya mendapat ruang sendiri di kanan. */
  private ukurKanan() { if (this.meja) this.meja.ruangKanan = this.contekan.hidden || this.contekan.style.left ? 0 : this.contekan.offsetWidth + 24; }
  private tarikContekan(o: { signal: AbortSignal }) {
    const c = this.contekan;
    let t: { j: "geser" | "besar"; x: number; y: number; l: number; a: number; w: number } | null = null;
    c.addEventListener("pointerdown", (e) => { if (e.target instanceof HTMLButtonElement) return; const r = c.getBoundingClientRect(); t = { j: (e.target as HTMLElement).classList.contains("tarikContekan") ? "besar" : "geser", x: e.clientX, y: e.clientY, l: r.left, a: r.top, w: r.width }; c.setPointerCapture(e.pointerId); }, o);
    c.addEventListener("pointermove", (e) => {
      if (!t) return;
      const [dx, dy] = [e.clientX - t.x, e.clientY - t.y];
      if (t.j === "besar") c.style.width = `${Math.min(innerWidth * 0.7, Math.max(130, t.w + dx))}px`;
      else { c.style.right = "auto"; c.style.left = `${Math.min(innerWidth - 60, Math.max(-t.w + 60, t.l + dx))}px`; c.style.top = `${Math.min(innerHeight - 50, Math.max(4, t.a + dy))}px`; }
    }, o);
    for (const n of ["pointerup", "pointercancel"] as const) c.addEventListener(n, () => { t = null; }, o);
  }

  // ---- Nampan bersama ----
  private gambarNampan() {
    const m = this.z.pemain.meja;
    if (!m) return;
    const hitung = (n: number) => { let x = 0; for (const g of m.kelompok.values()) if (g.nampan === n) x += g.isi.length; return x; };
    const isi: HTMLElement[] = [];
    m.nampan.forEach((t, n) => {
      if (!t) return;
      const nama = h("input", { value: t.nama, maxlength: 16, "aria-label": "Nama nampan", spellcheck: "false" });
      nama.addEventListener("change", () => { const v = nama.value.trim(); if (v) this.z.kirim("nampan", { n, isi: { nama: v, warna: t.warna } }); });
      nama.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") nama.blur(); });
      const jumlah = hitung(n);
      const el = h("div", { class: `nampan ${this.nampanBuka === n ? "dibuka" : ""}`, "data-nampan": String(n) }, nama, h("button", { class: "bukaNampan", "aria-label": `Buka nampan ${t.nama}`, onclick: () => this.bukaNampan(n) }, jumlah ? `${jumlah} keping` : "Tarik ke sini"), jumlah ? null : h("button", { class: "hapusNampan", "aria-label": `Hapus nampan ${t.nama}`, onclick: () => this.z.kirim("nampan", { n, isi: null }) }, "×"));
      el.style.setProperty("--w", WARNA_NAMPAN[t.warna]!);
      isi.push(el);
    });
    const kosong = m.nampan.indexOf(null);
    if (kosong >= 0 && kosong < NAMPAN_MAKS) isi.push(h("button", { class: "tambahNampan", onclick: () => { audio.emit("ui.tekan"); this.z.kirim("nampan", { n: kosong, isi: { nama: ["langit", "pinggiran", "gelap", "terang", "muka", "lain-lain"][kosong]!, warna: kosong } }); } }, "+ Nampan"));
    this.rakNampan.replaceChildren(...isi);
    this.nampanVersi = JSON.stringify([m.nampan, m.nampan.map((_, n) => hitung(n))]);
    if (this.nampanBuka >= 0) this.isikanNampan();
  }
  private nampanVersi = "";
  private nampanDi(x: number, y: number): number | null { for (const e of this.rakNampan.querySelectorAll<HTMLElement>(".nampan")) { const r = e.getBoundingClientRect(); if (r.width && x > r.left - 6 && x < r.right + 6 && y > r.top - 6 && y < r.bottom + 6) return Number(e.dataset.nampan); } return null; }
  private sorotNampan(e: PointerEvent) { if (!this.meja.sedangSeret) return; const n = this.nampanDi(e.clientX, e.clientY); for (const x of this.rakNampan.querySelectorAll<HTMLElement>(".nampan")) x.classList.toggle("dituju", Number(x.dataset.nampan) === n); }
  private keNampan(n: number) {
    const m = this.z.pemain.meja!;
    const id = this.meja.lepasKe().filter((i) => m.kelompok.get(i)!.isi.length === 1);
    if (!id.length) return this.beritahu("Yang sudah menyatu tetap di meja");
    this.z.pemain.masuk(id, n);
    this.meja.segarkanKelompok(id);
    this.berubah();
    audio.emit("puzzle.taruh");
  }
  /** Yang menghalangi keping di tangan memudar selama didekati. */
  private pudarkan(e: PointerEvent) {
    if (!this.meja.sedangSeret) return;
    this.penghalang ??= [...this.el.querySelectorAll<HTMLElement>(".barPuzzle"), this.contekan, this.peta];
    for (const p of this.penghalang) { const r = p.getBoundingClientRect(); p.classList.toggle("didekati", e.clientX > r.left - 40 && e.clientX < r.right + 40 && e.clientY > r.top - 46 && e.clientY < r.bottom + 46); }
  }
  private penghalang: HTMLElement[] | null = null;
  private bukaNampan(n: number) { if (this.nampanBuka === n) return this.tutupNampan(); this.nampanBuka = n; this.gambarNampan(); }
  private tutupNampan() { this.nampanBuka = -1; this.isiNampan.hidden = true; this.gambarNampan(); }
  /** Klik satu keping di nampan: dia keluar ke tengah layar. */
  private isikanNampan() {
    const m = this.z.pemain.meja!;
    const g = [...m.kelompok.values()].filter((x) => x.nampan === this.nampanBuka);
    this.isiNampan.hidden = false;
    this.isiNampan.replaceChildren(h("h3", {}, m.nampan[this.nampanBuka]?.nama ?? ""), g.length ? h("div", { class: "petakNampan" }, ...g.map((x) => { const b = h("button", { "aria-label": "Keluarkan keping", onclick: () => this.keluarkan(x) }, this.gambarKeping(x.isi[0]!, 62)); return b; })) : h("p", {}, "Masih kosong. Tarik kepingnya ke nampan ini."));
  }
  private keluarkan(g: Kelompok) {
    const v = this.meja.pandangan();
    const [cx, cy] = this.meja.titik(this.meja.layar().w / 2 + (Math.random() - 0.5) * 160, this.meja.layar().h / 2 + (Math.random() - 0.5) * 120);
    void v;
    const p = this.atlas!.petak[g.isi[0]!]!;
    const s = this.atlas!.skala;
    const [x, y] = keMeja({ k: g.k, x: 0, y: 0 }, p.ax + p.w / s / 2, p.ay + p.h / s / 2);
    this.z.pemain.masuk([g.id], -1);
    this.z.kirim("ratakan", { t: [[g.id, Math.round(cx - x), Math.round(cy - y)]] });
    audio.emit("puzzle.ambil");
  }
  gambarKeping(i: number, sisi: number): HTMLCanvasElement { const q = this.atlas!.petak[i]!; const c = document.createElement("canvas"); const s = Math.min(1, (sisi * 2) / Math.max(q.w, q.h)); c.width = Math.max(1, Math.round(q.w * s)); c.height = Math.max(1, Math.round(q.h * s)); const k = c.getContext("2d")!; k.imageSmoothingQuality = "high"; k.drawImage(this.atlas!.halaman[q.hal]!, q.x, q.y, q.w, q.h, 0, 0, c.width, c.height); return c; }

  // ---- Peta kecil ----
  private batasPeta() { const m = this.z.pemain.meja!; const s = Math.sqrt(m.w * m.h) * 0.98; const [x0, y0, w, t] = [-s, -s * 0.8, m.w + 2 * s, m.h + 1.6 * s]; const k = Math.min(this.peta.width / w, this.peta.height / t); return { x0: x0 - (this.peta.width / k - w) / 2, y0: y0 - (this.peta.height / k - t) / 2, k }; }
  private klikPeta(e: PointerEvent) { const r = this.peta.getBoundingClientRect(); const { x0, y0, k } = this.batasPeta(); this.meja.keTitik(((e.clientX - r.left) / r.width) * (this.peta.width / k) + x0, ((e.clientY - r.top) / r.height) * (this.peta.height / k) + y0); }
  private gambarPeta() {
    const m = this.z.pemain.meja!;
    const c = this.peta.getContext("2d")!;
    const { x0, y0, k } = this.batasPeta();
    c.fillStyle = "#4a2e1a"; c.fillRect(0, 0, this.peta.width, this.peta.height);
    c.fillStyle = KAIN[this.kain]!.warna; c.fillRect(-x0 * k, -y0 * k, m.w * k, m.h * k);
    const u = Math.max(1.6, Math.sqrt((m.w * m.h) / m.n) * k * 0.95);
    for (const g of m.kelompok.values()) { if (g.nampan >= 0) continue; for (const i of g.isi) { const q = this.atlas!.petak[i]!; const s = this.atlas!.skala; const [x, y] = keMeja(g, q.ax + q.w / s / 2, q.ay + q.h / s / 2); c.fillStyle = this.warnaKeping[i]!; c.fillRect((x - x0) * k - u / 2, (y - y0) * k - u / 2, u, u); } }
    for (const o of this.meja.daftarOrang()) if (o.c.visible) { c.fillStyle = `#${o.warna.toString(16).padStart(6, "0")}`; c.beginPath(); c.arc((o.x - x0) * k, (o.y - y0) * k, 4, 0, 7); c.fill(); c.strokeStyle = "#fffdf6"; c.lineWidth = 1.5; c.stroke(); }
    const v = this.meja.pandangan();
    c.strokeStyle = "#ffd58a"; c.lineWidth = 2;
    c.strokeRect((v.x0 - x0) * k, (v.y0 - y0) * k, (v.x1 - v.x0) * k, (v.y1 - v.y0) * k);
  }

  // ---- Kabar ----
  aturOrang(o: Orang[]) {
    this.gambarMuka(o);
    if (!this.meja?.siap) return;
    const ada = new Set(o.filter((x) => !x.aku).map((x) => x.s));
    for (const x of this.meja.daftarOrang()) if (!ada.has(x.s)) this.meja.hapusOrang(x.s);
    for (const x of o) { const lama = this.meja.daftarOrang().find((y) => y.s === x.s); if (!x.aku && (!lama || lama.nama !== x.nama || lama.sejak !== x.pid)) this.meja.tambahOrang(x.s, x.nama, x.pid as Pid); }
  }
  private mukaLama = "";
  /** Muka semua pemain, dengan persen selama gambarnya masih dikirim ke mereka. */
  private gambarMuka(o = this.z.orang()) {
    const isi = o.map((x) => ({ ...x, v: x.aku ? 100 : (this.status.punya[x.s] ?? 100) }));
    const kunci = JSON.stringify(isi.map((x) => [x.pid, x.nama, x.look, x.online, x.v]));
    if (kunci === this.mukaLama) return;
    this.mukaLama = kunci;
    this.jumlah.replaceChildren(...isi.map((x) => { const e = h("span", { class: `mukaPemain ${x.online ? "" : "hilang"}`, title: x.online ? x.nama : `${x.nama} lagi hilang` }, h("img", { src: dataUrl(koin(x.look), 1.2), alt: x.nama }), x.v < 100 && x.online ? h("b", {}, `${x.v}%`) : null); e.style.setProperty("--p", WARNA_PEMAIN[x.pid]!); return e; }), h("span", {}, o.length > 1 ? `${o.length} pemain` : "Sendirian"));
  }
  tunjuk(s: number, x: number, y: number) { if (!this.meja?.siap) return; const o = this.z.orang().find((k) => k.s === s); if (o) this.meja.tunjuk(x, y, WARNA_PEMAIN[o.pid]!, o.aku ? "Kamu" : o.nama); }
  /** Emote muncul di samping tangannya. */
  emote(s: number, n: number) {
    if (!this.meja?.siap) return;
    const o = this.meja.daftarOrang().find((x) => x.s === s);
    if (!o && s !== this.z.kursi) return;
    const [x, y] = o ? this.meja.keLayar(o.x, o.y) : this.meja.posisiKursor;
    const e = h("div", { class: "emotePuzzle" }, n < 4 ? h("img", { src: dataUrl(ikonEmote(n)), alt: "" }) : ["Sini dong!", "Main ini yuk!"][n - 4] ?? "");
    e.style.left = `${Math.min(innerWidth - 90, Math.max(20, x + 34))}px`; e.style.top = `${Math.min(innerHeight - 90, Math.max(66, y - 50))}px`;
    this.el.append(e);
    audio.emit(`emote.${n + 1}` as "emote.1");
    setTimeout(() => e.remove(), 2_400);
  }
  beritahu(t: string, lama = 2_600) { this.kabar.textContent = t; this.kabar.hidden = false; clearTimeout(this.kabarJam); this.kabarJam = window.setTimeout(() => (this.kabar.hidden = true), lama); }
  aturStatus(s: StatusPuzzle) {
    const lama = this.status;
    this.status = s;
    const sisa = this.alat.get("petunjuk");
    if (sisa) sisa.querySelector("span")!.textContent = s.petunjuk ? `Petunjuk ${3 - s.petunjuk}` : "Petunjuk";
    if (lama.waktu.sejak !== null && s.waktu.sejak === null && s.tahap === "main") { this.beritahu("Masih di sana? Waktunya berhenti dulu", 6_000); void this.simpan(); }
    this.tampilWaktu();
    this.gambarMuka();
  }
  get lama() { const { lama, sejak } = this.status.waktu; return lama + (sejak === null ? 0 : Math.max(0, this.z.o.net.serverNow() - sejak)); }
  private tampilWaktu() { const t = jamPuzzle(this.lama); if (t !== this.jam.textContent) this.jam.textContent = t; }
  /** Ada yang berubah di meja, dari siapa pun. */
  berubah() { this.kotor = true; }
  /** Meja disamakan ulang dengan server. */
  samakan() { if (this.meja?.siap) { this.meja.segarkan(); this.gambarNampan(); this.kotor = true; } }

  private tik() {
    if (this.mati || !this.z.pemain.meja) return;
    this.tampilWaktu();
    const p = Math.floor(kemajuan(this.z.pemain.meja) * 100);
    if (this.persen.textContent !== `${p}%`) this.persen.textContent = `${p}%`;
    if (this.petaVersi !== this.meja.versi || this.meja.daftarOrang().some((o) => o.diam < 0.5)) { this.petaVersi = this.meja.versi; this.gambarPeta(); }
    const m = this.z.pemain.meja;
    const v = JSON.stringify([m.nampan, m.nampan.map((_, n) => { let x = 0; for (const g of m.kelompok.values()) if (g.nampan === n) x += g.isi.length; return x; })]);
    if (v !== this.nampanVersi && !(document.activeElement instanceof HTMLInputElement)) { if (m.nampan.some(Boolean) && this.rakNampan.hidden && !this.waktuMain) { this.rakNampan.hidden = false; this.tekanAlat("nampan", true); } this.gambarNampan(); }
    this.waktuMain++;
    if (this.kotor && performance.now() - this.simpanAkhir > 10_000) void this.simpan();
  }

  // ---- Simpan ----
  /** Simpan ke browser ini. Dipanggil tiap 10 detik kalau ada perubahan, dan saat keluar. */
  async simpan(): Promise<void> {
    const m = this.z.pemain.meja;
    const { info } = this.status;
    if (!m || !info || this.usai || !this.kotor || this.penuh || info.kunci !== this.b.kunci) return;
    this.kotor = false;
    this.simpanAkhir = performance.now();
    const isi = { kunci: info.kunci, info, meja: { ...ringkas(m), pegang: [] }, lama: Math.round(this.lama), persen: Math.floor(kemajuan(m) * 100), diubah: Date.now(), potongan: this.b.paket, gambar: this.b.berkas, kecil: this.kecil };
    if (!(await this.z.sediakanTempat(info.kunci, (tua) => this.tanyaHapus(tua.info.judul, tua.persen)))) { this.penuh = true; return this.beritahu("Puzzle ini tidak disimpan, karena raknya penuh", 4_000); }
    if (!(await simpanan.tulis(isi)) && !this.mati) this.beritahu("Browser ini menolak menyimpan. Jangan tutup tabnya dulu", 5_000);
  }
  private tanyaHapus(judul: string, persen: number): Promise<boolean> {
    return new Promise((ok) => {
      const jawab = (v: boolean) => { el.remove(); ok(v); };
      const el = h("div", { class: "tanyaPuzzle", role: "alertdialog", "aria-label": "Rak penuh" }, h("p", {}, `Rak simpananmu sudah berisi 8. Hapus yang paling lama, "${judul}" (${persen}%)?`), h("div", { class: "baris" }, h("button", { class: "tombol", onclick: () => jawab(false) }, "Jangan"), h("button", { class: "tombol utama", onclick: () => jawab(true) }, "Hapus yang itu")));
      this.el.append(el);
    });
  }
  /** Berhenti dulu: pulang ke lobby, atau ganti puzzle untuk pemegang kotak. Dua-duanya aman, karena progresnya tersimpan. */
  private istirahat() {
    if (this.el.querySelector(".tanyaPuzzle")) return;
    this.meja?.jatuhkan();
    const tutup = () => { document.removeEventListener("keydown", tombol, true); el.remove(); };
    const tombol = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); tutup(); } };
    const lakukan = (f: () => void) => () => { audio.emit("ui.tekan"); tutup(); f(); };
    const el = h("div", { class: "tanyaPuzzle istirahatPuzzle", role: "dialog", "aria-label": "Berhenti dulu" }, h("h3", {}, "Istirahat dulu?"), h("p", {}, "Progresnya tersimpan di rak \"Belum selesai\", jadi bisa dilanjutkan kapan saja."),
      h("button", { class: "tombol utama", onclick: lakukan(() => {}) }, "Lanjut main"), this.z.pemegang ? h("button", { class: "tombol", onclick: lakukan(() => { void this.simpan().finally(() => this.z.lagi()); }) }, "Ganti puzzle") : null, h("button", { class: "tombol", onclick: lakukan(() => this.keluar()) }, "Balik ke lobby"));
    document.addEventListener("keydown", tombol, true);
    this.el.append(el);
  }
  private keluar() { this.meja?.jatuhkan(); void this.simpan().finally(() => this.z.tutup()); }
  /** Semua keping sudah terpasang. */
  selesai(lanjut: () => void) {
    this.usai = true;
    this.kotor = false;
    this.persen.textContent = "100%";
    this.tampilWaktu();
    this.tutupNampan();
    this.el.classList.add("usaiPuzzle");
    this.kursor(false);
    audio.mintaMusik(null, 0.8);
    if (!this.meja?.siap) return lanjut();
    this.meja.rayakan(() => { audio.mintaMusik("musik.puzzle"); lanjut(); });
  }
  tutup() {
    if (this.mati) return;
    this.mati = true;
    this.batal.abort();
    clearInterval(this.detak);
    clearTimeout(this.kabarJam);
    this.phaser?.hancur();
    for (const c of this.atlas?.halaman ?? []) c.width = c.height = 1;
    this.atlas = null;
    this.el.remove();
  }
}
