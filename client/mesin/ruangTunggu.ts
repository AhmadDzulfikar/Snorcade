import { type AksiUtama, gabungOpsi, type KeadaanTunggu, type MachineDefinition, type PanggungTunggu, pisahOpsi } from "../../shared/machines";
import { koin } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "../ui/dom";
import { tombolIkon } from "../ui/ikon";
import "./tunggu.css";

export interface AksiTunggu {
  onKembali: () => void;
  onBaju: () => void;
  onSiap: (v: boolean) => void;
  onSendiri: () => void;
  onOpsi: (n: number) => void;
  onUsul: (n: number) => void;
  onBawaan: (n: number) => void;
  onAjak: () => Promise<boolean>;
}
/** Petunjuk tombol mengikuti cara utama perangkatnya dipakai. */
export const pakaiSentuh = () => matchMedia("(pointer: coarse)").matches;
const sudahTahu = (id: string) => { try { return localStorage.getItem(`kd.cara.${id}`) === "1"; } catch { return true; } };
const tandaiTahu = (id: string) => { try { localStorage.setItem(`kd.cara.${id}`, "1"); } catch { /* mode privat: muncul lagi lain kali */ } };

/**
 * Kerangka ruang tunggu, sama untuk semua mesin: judul, tempatnya di kiri, satu papan pilihan di kanan,
 * dan satu tombol utama di bawah. Isi tempatnya datang dari mesinnya sendiri.
 */
export class RuangTunggu {
  readonly el: HTMLElement;
  private panggung: PanggungTunggu;
  private papan = h("div", { class: "papanJepit" });
  private utama: HTMLButtonElement;
  private kedua: HTMLButtonElement;
  private podium = [0, 1].map(() => ({ el: h("div", { class: "podium" }), slot: h("div", { class: "slotKoin" }), nama: h("b", {}), status: h("span", {}) }));
  private koinTadi = [false, false];
  private kini: KeadaanTunggu | null = null;
  /** Ramai-ramai: berapa yang sudah siap, dan kapan mulainya. */
  private hitungan = h("p", { class: "hitungSiap", role: "status", hidden: true });
  private jam = window.setInterval(() => this.tulisHitungan(), 250);
  private lapisCara: HTMLElement | null = null;
  private salinSampai = 0;

  constructor(private def: MachineDefinition, private aksi: AksiTunggu, tenang: boolean) {
    this.panggung = def.panggung({ tenang, aksi });
    this.utama = h("button", { class: "tombol utama tombolKoin", onclick: () => this.tekanUtama() });
    this.kedua = h("button", { class: "tombol", onclick: () => this.tekanKedua() });
    for (const p of this.podium) p.el.append(p.slot, h("div", { class: "namaPodium" }, p.nama, p.status));
    this.panggung.el.classList.add("panggungTunggu");
    this.panggung.el.append(h("div", { class: "duaPodium" }, ...this.podium.map((p) => p.el)));
    this.el = h("div", { class: `ruangTunggu di-${def.id}` }, this.panggung.latar,
      h("header", {}, tombolIkon("kembali", "Kembali", aksi.onKembali), h("h2", {}, def.name), tombolIkon("baju", "Ganti baju", aksi.onBaju)),
      h("div", { class: "isiTunggu" }, this.panggung.el, this.panggung.panel ?? this.papan),
      h("footer", {}, h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); this.bukaCara(); } }, "Cara main"), h("div", { class: "tengahKaki" }, this.utama, this.hitungan), this.kedua));
    if (!sudahTahu(def.id)) this.bukaCara();
  }

  private ada() { return this.kini?.dia?.online === true; }
  /** Tombol biasa: sendirian langsung main, berdua butuh dua koin. Mesin boleh punya aturannya sendiri. */
  private tombol(): ReturnType<NonNullable<PanggungTunggu["tombol"]>> {
    const s = this.kini!;
    if (s.tonton) return { utama: { teks: `Balapan lagi jalan, lap ${s.tonton.lap} dari ${s.tonton.dari}`, aksi: "koin", mati: true }, kedua: s.ramai ? "ajak" : this.def.supportsSolo ? "sendiri" : null };
    if (s.ramai) return { utama: { teks: "Siap", aksi: "koin" }, kedua: "ajak" };
    const ada = this.ada();
    return this.panggung.tombol?.(this.kini!, ada) ?? { utama: ada ? { teks: this.def.label.berdua, aksi: "koin" } : { teks: this.def.label.sendiri, aksi: "sendiri" }, kedua: ada ? (this.def.supportsSolo ? "sendiri" : null) : "ajak" };
  }
  private jalankan(a: AksiUtama, b: HTMLButtonElement) {
    const s = this.kini!;
    if (a === "koin") return this.aksi.onSiap(!s.sesi.siap[s.kamu]);
    if (a === "sendiri") return this.aksi.onSendiri();
    void this.aksi.onAjak().then((ok) => { b.textContent = ok ? "Tersalin!" : "Gagal menyalin"; this.salinSampai = performance.now() + 1700; setTimeout(() => this.tulisTombol(), 1800); });
  }
  private tekanUtama() { if (this.kini) this.jalankan(this.tombol().utama.aksi, this.utama); }
  private tekanKedua() { const k = this.kini && this.tombol().kedua; if (k) this.jalankan(k, this.kedua); }
  /** Muncul penuh hanya pertama kali. Setelah itu lewat tombolnya. */
  private bukaCara() {
    if (this.lapisCara) return;
    const sentuh = pakaiSentuh();
    const tutup = () => { document.removeEventListener("keydown", tekan, true); this.lapisCara?.remove(); this.lapisCara = null; tandaiTahu(this.def.id); };
    const tekan = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); tutup(); } };
    const siap = h("button", { class: "tombol utama", onclick: () => { audio.emit("ui.tekan"); tutup(); } }, "Siap!");
    this.lapisCara = h("div", { class: "lapis lapisCara", onclick: (e) => { if (e.target === this.lapisCara) tutup(); } }, h("div", { class: "panel panelCara", role: "dialog", "aria-modal": true, "aria-label": "Cara main" }, h("h2", {}, "Cara main"),
      h("div", { class: "cara" }, ...this.def.howTo.map((c, i) => h("figure", {}, h("i", {}, String(i + 1)), h("img", { src: c.image, alt: "" }), h("figcaption", {}, sentuh ? c.hp : c.laptop)))), siap));
    document.addEventListener("keydown", tekan, true);
    this.el.append(this.lapisCara);
    siap.focus({ preventScroll: true });
  }

  tampil(s: KeadaanTunggu) {
    this.kini = s;
    const { sesi, kamu } = s;
    const slot = [kamu, s.kursiDia] as const;
    this.el.classList.toggle("menyala", sesi.status === "countdown" && !s.tonton);
    this.el.classList.toggle("ramai", s.ramai);
    [s.aku, s.dia].forEach((o, i) => {
      const p = this.podium[i]!;
      const masuk = sesi.siap[slot[i]!] === true;
      if (masuk && !this.koinTadi[i] && o) { p.slot.replaceChildren(h("img", { src: dataUrl(koin(o.look), 2), alt: `Koin ${o.nama}` })); audio.emit("tunggu.koin"); }
      if (!masuk) p.slot.replaceChildren();
      this.koinTadi[i] = masuk;
      p.slot.classList.toggle("isi", masuk);
      p.nama.textContent = o?.nama ?? "Nunggu dia";
      p.status.textContent = !o ? "Belum di sini" : !o.online ? "Lagi hilang" : o.solo ? "Main sendiri" : masuk ? "Koin masuk!" : i === 0 ? (this.ada() ? "Belum masukin koin" : "Siap berangkat") : sesi.hadir[slot[i]!] ? "Belum masukin koin" : "Masih di lobby";
      p.el.classList.toggle("siap", masuk);
      p.el.classList.toggle("redup", !o || !o.online);
      const lain = i === 1 ? this.panggung.lawan?.(s) : null;
      if (lain) { p.nama.textContent = lain.nama; p.status.textContent = lain.status; p.el.classList.remove("redup", "siap"); }
      else if (i === 0 && this.panggung.lawan?.(s)) p.status.textContent = "Siap bertarung";
    });
    this.tulisTombol();
    if (!this.panggung.panel) this.pilihan(s, sesi.status === "countdown");
    this.panggung.tampil(s);
  }
  private tulisTombol() {
    const s = this.kini;
    if (!s) return;
    const hitung = s.sesi.status === "countdown" && !s.tonton;
    const t = this.tombol();
    const siap = s.sesi.siap[s.kamu] && t.utama.aksi === "koin" && !s.tonton;
    const menyalin = performance.now() < this.salinSampai;
    this.utama.disabled = hitung || t.utama.mati === true;
    this.kedua.disabled = hitung;
    if (!(menyalin && t.utama.aksi === "ajak")) this.utama.replaceChildren(...(t.utama.aksi === "koin" && !siap && !hitung && !s.tonton ? [h("img", { src: dataUrl(koin(s.aku.look), 2), alt: "" })] : []), hitung ? "Mesinnya nyala!" : siap ? (s.ramai ? "Batal siap" : "Tarik koin") : t.utama.teks);
    this.utama.classList.toggle("utama", !siap || hitung);
    this.kedua.hidden = t.kedua === null;
    if (!(menyalin && t.kedua === "ajak")) this.kedua.textContent = t.kedua === "sendiri" ? this.def.label.sendiri : s.ramai ? "Salin link" : "Salin ajakan";
    this.tulisHitungan();
  }
  private tulisHitungan() {
    const s = this.kini;
    const tampil = s !== null && s.ramai && s.sesi.status === "waiting";
    this.hitungan.hidden = !tampil;
    if (!tampil) return;
    const semua = 1 + s.orang.filter((o) => o.online && !o.solo).length;
    const siap = s.sesi.siap.filter(Boolean).length;
    const sisa = s.sisa();
    const teks = `${siap} dari ${semua} siap${sisa === null ? "" : `, mulai ${Math.ceil(sisa)} detik lagi`}`;
    if (this.hitungan.textContent !== teks) this.hitungan.textContent = teks;
  }

  private pilihan(s: KeadaanTunggu, kunci: boolean) {
    const isi: Node[] = [];
    const { opsi, bawaan } = this.def;
    const kini = pisahOpsi(opsi, s.opsi);
    opsi.forEach((g, k) => {
      const bergambar = g.pilihan.some((p) => p.gambar);
      isi.push(h("section", {}, h("h3", {}, g.judul), h("div", { class: bergambar ? "kartuPeta" : "saklar tiga" }, ...g.pilihan.map((p, i) =>
        h("button", { "aria-label": p.nama, "aria-pressed": String(kini[k] === i), disabled: kunci || p.mati, onclick: () => { audio.emit("ui.tekan"); this.aksi.onOpsi(gabungOpsi(opsi, kini.map((x, m) => (m === k ? i : x)))); } },
          p.gambar ? h("img", { src: p.gambar, alt: "" }) : null, p.gambar ? h("b", {}, p.nama) : p.nama, p.ket ? h("span", {}, p.ket) : null)))));
    });
    if (bawaan) isi.push(h("section", {}, h("h3", {}, bawaan.judul), h("div", { class: "warna" }, ...bawaan.warna.map((w, i) => {
      const b = h("button", { "aria-label": `${bawaan.judul} ${i + 1}`, "aria-pressed": String(s.bawaan === i), disabled: kunci, onclick: () => { audio.emit("ui.tekan"); this.aksi.onBawaan(i); } });
      b.style.backgroundColor = w;
      return b;
    }))));
    this.papan.replaceChildren(h("i", { class: "jepit" }), h("div", { class: "kertasPapan" }, ...isi));
  }
  tutup() { clearInterval(this.jam); this.panggung.tutup(); }
}
