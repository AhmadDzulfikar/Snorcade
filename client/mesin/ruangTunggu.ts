import type { Look } from "../../shared/look";
import { gabungOpsi, type MachineDefinition, pisahOpsi } from "../../shared/machines";
import type { Sesi, SlotId } from "../../shared/protocol";
import { HEWAN, hewanUtuh } from "../art/hewan";
import { koin } from "../art/karakter";
import { dataUrl } from "../art/svg";
import { audio } from "../audio";
import { h } from "../ui/dom";
import { tombolIkon } from "../ui/ikon";

export interface OrangTunggu { nama: string; look: Look; online: boolean; solo: boolean }
export interface KeadaanTunggu { kamu: SlotId; aku: OrangTunggu; dia: OrangTunggu | null; sesi: Sesi; opsi: number; bawaan: number }
export interface AksiTunggu {
  onKembali: () => void;
  onBaju: () => void;
  onSiap: (v: boolean) => void;
  onSendiri: () => void;
  onOpsi: (n: number) => void;
  onBawaan: (n: number) => void;
  onAjak: () => Promise<boolean>;
}

/** Waiting room. HTML biasa, sama untuk semua mesin. */
export class RuangTunggu {
  readonly el: HTMLElement;
  private hewan = h("img", { class: "hewanBesar", alt: "" });
  private lubang = [h("div", { class: "lubang" }), h("div", { class: "lubang" })] as const;
  private kartu = [h("div", { class: "kartuPemain" }), h("div", { class: "kartuPemain" })] as const;
  private opsi = h("div", { class: "pilihanMesin" });
  private berdua: HTMLButtonElement;
  private sendiri: HTMLButtonElement;
  private ajak: HTMLButtonElement;
  private info = h("p", { class: "infoTunggu", role: "status" });
  private koinTadi = [false, false];
  private kini: KeadaanTunggu | null = null;

  constructor(private def: MachineDefinition, private aksi: AksiTunggu) {
    this.berdua = h("button", { class: "tombol utama", onclick: () => { const s = this.kini; if (s) aksi.onSiap(!s.sesi.siap[s.kamu]); } });
    this.sendiri = h("button", { class: "tombol", onclick: aksi.onSendiri }, def.label.sendiri);
    this.ajak = h("button", { class: "tombol", onclick: () => void aksi.onAjak().then((ok) => { this.ajak.textContent = ok ? "Tersalin!" : "Gagal menyalin"; setTimeout(() => (this.ajak.textContent = "Salin ajakan"), 1800); }) }, "Salin ajakan");
    this.el = h("div", { class: "ruangTunggu" },
      h("header", {}, tombolIkon("kembali", "Kembali", aksi.onKembali), h("h2", {}, def.name), tombolIkon("baju", "Ganti baju", aksi.onBaju)),
      h("div", { class: "isiTunggu" },
        h("div", { class: "panggungKoin" }, this.hewan, h("div", { class: "duaLubang" }, ...this.lubang)),
        h("div", { class: "duaKartu" }, ...this.kartu),
        this.opsi,
        h("div", { class: "cara" }, ...def.howTo.map((c) => h("figure", {}, h("img", { src: c.image, alt: "" }), h("figcaption", {}, c.text))))),
      h("footer", {}, this.info, h("div", { class: "baris" }, this.berdua, def.supportsSolo && this.sendiri, this.ajak)));
  }

  tampil(s: KeadaanTunggu) {
    this.kini = s;
    const { sesi, kamu } = s;
    const hitung = sesi.status === "countdown";
    const orang = [s.aku, s.dia] as const;
    const slot = [kamu, kamu === 0 ? 1 : 0] as const;
    this.hewan.src = dataUrl(hewanUtuh(HEWAN[this.def.animal as keyof typeof HEWAN], hitung ? "senang" : "bangun"), 2);
    this.el.classList.toggle("menyala", hitung);

    orang.forEach((o, i) => {
      const masuk = sesi.siap[slot[i]!];
      const lubang = this.lubang[i]!;
      if (masuk && !this.koinTadi[i] && o) { lubang.replaceChildren(h("img", { src: dataUrl(koin(o.look), 2), alt: `Koin ${o.nama}` })); audio.emit("tunggu.koin"); }
      if (!masuk) lubang.replaceChildren();
      this.koinTadi[i] = masuk;
      const status = !o ? "Belum di sini" : !o.online ? "Lagi hilang" : o.solo ? "Main sendiri" : masuk ? "Koin masuk!" : sesi.hadir[slot[i]!] ? "Belum siap" : "Masih di lobby";
      this.kartu[i]!.replaceChildren(o ? h("img", { src: dataUrl(koin(o.look), 2), alt: "" }) : h("i", { class: "kosong" }), h("div", {}, h("b", {}, o?.nama ?? "Pasanganmu"), h("span", {}, status)));
      this.kartu[i]!.classList.toggle("siap", masuk);
      this.kartu[i]!.classList.toggle("redup", !o || !o.online);
    });

    const ada = s.dia?.online === true;
    this.berdua.hidden = !ada;
    this.berdua.disabled = hitung;
    this.berdua.textContent = sesi.siap[kamu] ? "Tarik koin" : this.def.label.berdua;
    this.berdua.classList.toggle("utama", !sesi.siap[kamu]);
    this.sendiri.classList.toggle("utama", !ada);
    this.sendiri.disabled = hitung;
    this.ajak.hidden = ada;
    this.info.textContent = hitung ? "Dua koin masuk. Mesinnya nyala!" : !ada ? "Balapan berdua butuh dua koin. Ajak pasanganmu, atau main sendiri dulu."
      : sesi.siap[kamu] ? `Nunggu koin ${s.dia!.nama}...` : sesi.siap[slot[1]] ? `${s.dia!.nama} sudah siap!` : "Butuh dua koin supaya mesinnya nyala.";
    this.pilihan(s, hitung);
  }

  private pilihan(s: KeadaanTunggu, kunci: boolean) {
    const isi: Node[] = [];
    const { opsi, bawaan } = this.def;
    const kini = pisahOpsi(opsi, s.opsi);
    opsi.forEach((g, k) => {
      const bergambar = g.pilihan.some((p) => p.gambar);
      isi.push(h("div", {}, h("h3", {}, g.judul), h("div", { class: bergambar ? "kartuPeta" : "saklar tiga" }, ...g.pilihan.map((p, i) =>
        h("button", { "aria-label": p.nama, "aria-pressed": String(kini[k] === i), disabled: kunci || p.mati, onclick: () => { audio.emit("ui.tekan"); this.aksi.onOpsi(gabungOpsi(opsi, kini.map((x, m) => (m === k ? i : x)))); } },
          p.gambar ? h("img", { src: p.gambar, alt: "" }) : null, p.gambar ? h("b", {}, p.nama) : p.nama, p.ket ? h("span", {}, p.ket) : null)))));
    });
    if (bawaan) isi.push(h("div", {}, h("h3", {}, bawaan.judul), h("div", { class: "warna" }, ...bawaan.warna.map((w, i) => {
      const b = h("button", { "aria-label": `${bawaan.judul} ${i + 1}`, "aria-pressed": String(s.bawaan === i), disabled: kunci, onclick: () => { audio.emit("ui.tekan"); this.aksi.onBawaan(i); } });
      b.style.backgroundColor = w;
      return b;
    }))));
    this.opsi.replaceChildren(...isi);
  }
}
