import { NAMA_TANGAN, type StatusFoto, type Tangan } from "../../../shared/foto";
import type { Look } from "../../../shared/look";
import { type CaraUndi, NAMA_SISI, type Sisi } from "../../../shared/undian";
import { potret, WARNA } from "../../art/karakter";
import { dataUrl, type Gambar, garis } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { nilKecil } from "../seni/mulut";
import { gambarKepal, gambarSisi, gambarSuit } from "../seni/tangan";
import { kepala, klik, type Layar, tombol } from "./umum";

type Undian = NonNullable<StatusFoto["undian"]>;
export interface OrangUndi { kursi: number; nama: string; look: Look; warna: string }
export interface LayarUndian extends Layar { terapkan: (u: Undian) => void; /** Tiap beberapa puluh milidetik, dengan jam server. */ detak: (kini: number) => void }

/** Kuda nil menjulurkan lidahnya. Tangan semua orang berkumpul di atasnya. */
const lidah = (): Gambar => ({ w: 1000, h: 430, isi: `<path d="M408 118Q500 96 592 118Q700 128 800 168Q930 220 900 312Q860 424 500 424T100 312Q70 220 200 168Q300 128 408 118z" fill="#F0718C" ${garis}/><path d="M500 140Q506 270 500 396" fill="none" stroke="#D4506E" stroke-width="9" stroke-linecap="round" opacity=".5"/><ellipse cx="238" cy="216" rx="60" ry="20" fill="#fff" opacity=".18"/>` + nilKecil(500, 84, 1.42, { mata: "senang" }) });

/** Hompimpa untuk tiga orang ke atas, lalu suit kalau tinggal berdua. Isi tangannya baru datang dari server setelah semua memilih. */
export function layarUndian(o: { kamu: number; orang: OrangUndi[]; pilih: (t: number) => void; terserah: () => void }): LayarUndian {
  const kata = h("p", { class: "kataWasit kataUndian", role: "status" });
  const bar = h("i", {});
  const jam = h("div", { class: "jamUndian", "aria-hidden": "true" }, bar);
  const n = o.orang.length;
  const tangan = new Map(o.orang.map((x, i) => {
    // Setengah lingkaran di atas lidah, jarinya menghadap kuda nil. Tangan kita selalu di bagian tengah.
    const mulai = Math.max(0, o.orang.findIndex((y) => y.kursi === o.kamu));
    const tengah = Math.floor((n - 1) / 2);
    const u = n < 2 ? 0.5 : ((i - mulai + tengah + n) % n) / (n - 1);
    const busur = (u - 0.5) * 2;
    const kulit = WARNA.kulit[x.look.kulit] ?? WARNA.kulit[0]!;
    const gambar = h("img", { class: "tanganUndi", alt: "", draggable: "false" });
    const tepuk = h("div", { class: "tepukUndi" }, h("img", { src: dataUrl(potret(x.look, "duduk"), 2), alt: "" }), h("i", {}), h("i", {}));
    const el = h("div", { class: `orangUndi${x.kursi === o.kamu ? " kita" : ""}` }, gambar, tepuk, h("b", { class: "namaUndi" }, x.nama));
    el.style.setProperty("--x", `${50 + busur * 40}%`);
    el.style.setProperty("--y", `${71 - Math.abs(busur) ** 1.6 * 15}%`);
    gambar.style.setProperty("--putar", `${-busur * 42}deg`);
    el.style.setProperty("--jeda", `${i * 0.05}s`);
    (el.lastElementChild as HTMLElement).style.setProperty("--warna", x.warna);
    return [x.kursi, { el, gambar, kulit, warna: x.warna, nama: x.nama }] as const;
  }));
  const arena = h("div", { class: "arenaUndian" }, h("img", { class: "lidahUndi", src: dataUrl(lidah(), 1.5), alt: "" }), kata, ...[...tangan.values()].map((t) => t.el));
  const pilihan = h("div", { class: "pilihanSuit pilihanUndian" });
  const lewat = tombol("Terserah kalian", () => { lewat.disabled = true; o.terserah(); }, false, "kecil");
  const nama = (k: number) => tangan.get(k)?.nama ?? "Teman";
  const saya = tangan.get(o.kamu)!;
  const gambarPilihan = (c: CaraUndi, t: number, kulit: string, warna: string) => dataUrl(c === "suit" ? gambarSuit(t as Tangan, kulit, warna) : gambarSisi(t as Sisi, kulit, warna), 2);
  let kini: Undian | null = null;
  let ronde = 0;
  let dibuka = 0;
  let punyaku: number | null = null;
  let kartu: HTMLButtonElement[] = [];
  const kunci = (v: boolean) => { for (const k of kartu) k.disabled = v; lewat.disabled = v; };
  const pilih = (t: number) => {
    if (!kini || punyaku !== null || t >= kartu.length || kartu[t]!.disabled) return;
    klik();
    punyaku = t;
    kartu.forEach((k, i) => k.setAttribute("aria-pressed", String(i === t)));
    kunci(true);
    audio.emit("foto.suit");
    o.pilih(t);
  };
  const tekan = (e: KeyboardEvent) => {
    if (e.repeat || !kini) return;
    const t = kini.cara === "hompimpa" ? ({ ArrowLeft: 0, ArrowRight: 1 } as Record<string, number>)[e.code] : ({ ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 } as Record<string, number>)[e.code];
    if (t !== undefined) { e.preventDefault(); pilih(t); }
  };
  addEventListener("keydown", tekan);
  const mulaiRonde = (u: Undian) => {
    ronde = u.ronde;
    punyaku = null;
    const main = u.pemain.includes(o.kamu);
    arena.dataset.tahap = "goyang";
    for (const [k, t] of tangan) { const ikut = u.pemain.includes(k); t.el.dataset.keadaan = ikut ? "main" : "duduk"; t.gambar.src = dataUrl(gambarKepal(t.kulit, t.warna), 2); }
    const label = u.cara === "suit" ? NAMA_TANGAN : NAMA_SISI;
    const ket = u.cara === "suit" ? ["Kiri", "Bawah", "Kanan"] : ["Kiri", "Kanan"];
    kartu = label.map((l, i) => h("button", { type: "button", "aria-pressed": "false", onclick: () => pilih(i) }, h("img", { src: gambarPilihan(u.cara, i, saya.kulit, saya.warna), alt: "" }), l, h("kbd", {}, ket[i]!)));
    pilihan.replaceChildren(...kartu);
    kunci(!main);
    pilihan.classList.toggle("nonton", !main);
    lewat.hidden = !main;
    if (u.cara === "hompimpa") audio.emit("hewan.kudanil");
  };
  const teks = (u: Undian) => {
    const apa = u.untuk === "frame" ? "" : " buat latarnya";
    if (!u.pemain.includes(o.kamu)) return u.cara === "suit" ? `${u.pemain.map(nama).join(" lawan ")}, suit${apa}!` : "Tepuk tangan dulu, ya!";
    if (u.sudah.includes(o.kamu)) return "Nunggu yang lain...";
    return u.cara === "suit" ? `Tinggal berdua. Suit${apa}!` : `Hompimpa alaium gambreng!`;
  };
  const buka = (u: Undian) => {
    const l = u.lalu!;
    dibuka = l.ronde;
    arena.dataset.tahap = "buka";
    kunci(true);
    for (const [k, t] of l.tangan) { const x = tangan.get(k); if (!x) continue; x.gambar.src = gambarPilihan(l.cara, t, x.kulit, x.warna); x.el.dataset.keadaan = !l.lolos.length ? "main" : l.lolos.includes(k) ? "lolos" : "kalah"; }
    const hadiah = l.untuk === "frame" ? "frame-nya" : "latarnya";
    kata.textContent = l.acak ? `Lama ah, aku yang pilih! ${nama(l.menang!)} dapat ${hadiah}.`
      : l.menang !== null ? (l.cara === "suit" ? `${nama(l.menang)} menang! Dapat ${hadiah}.${l.untuk === "frame" ? ` ${nama(l.kedua!)} dapat latarnya.` : ""}` : `${nama(l.menang)} beda sendiri! Dapat ${hadiah}.`)
      : l.lolos.length ? `${l.lolos.map(nama).join(" dan ")} lanjut!` : l.cara === "suit" ? "Seri! Ulang lagi." : new Set(l.tangan.map(([, t]) => t)).size === 1 ? "Sama semua! Ulang." : "Sama banyak! Ulang.";
    audio.emit(l.menang !== null ? "foto.menang" : "lobby.boing");
  };
  return {
    el: h("section", { class: "halamanFoto halamanUndian" }, kepala("Hompimpa!", null), h("div", { class: "tengahFoto" }, arena, h("div", { class: "bawahUndian" }, jam, pilihan, lewat))),
    terapkan: (u) => {
      kini = u;
      if (u.lalu && u.lalu.ronde > dibuka) return buka(u);
      if (u.lalu?.ronde === u.ronde) return;
      if (u.ronde !== ronde) mulaiRonde(u);
      kata.textContent = teks(u);
      for (const [k, t] of tangan) t.el.classList.toggle("sudah", u.sudah.includes(k));
      if (u.sudah.includes(o.kamu)) kunci(true);
    },
    detak: (t) => { if (!kini) return; const sisa = kini.lalu?.ronde === kini.ronde ? 0 : Math.max(0, Math.min(1, (kini.tenggat - t) / 5_000)); bar.style.transform = `scaleX(${sisa.toFixed(3)})`; },
    tutup: () => removeEventListener("keydown", tekan),
  };
}
