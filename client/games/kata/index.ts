import { EFEK, WAKTU } from "../../../shared/adu-kata/balance";
import { gabungPilihan, type Pandangan, pisahPilihan } from "../../../shared/adu-kata/jaringan";
import { type KataSulit, LEVEL } from "../../../shared/adu-kata/kosakata";
import { type Ubin, UKURAN, VOKAL } from "../../../shared/adu-kata/papan";
import { type IdLawan, type Kiriman, type Laporan, NAMA_JIMAT, nilai, niat, penuhiTantangan, type Serangan, sisiDari, URUT_LAWAN } from "../../../shared/adu-kata/pertarungan";
import { kotakUntuk } from "../../../shared/adu-kata/solver";
import type { GameContext, GameInstance } from "../../../shared/machines";
import { HEWAN, hewanUtuh } from "../../art/hewan";
import { EMOTE, ikonEmote } from "../../art/perabot";
import { dataUrl, lin } from "../../art/svg";
import { audio } from "../../audio";
import type { NamaSuara } from "../../audio/mix";
import { h } from "../../ui/dom";
import { barisKata, bukaBukuKata, labelLevel } from "./bukuKata";
import { type Otak, pinjamOtak } from "./data";
import { Gerak } from "./gerak";
import { type Belajar, type Pendengar, type Pengendali, lawanBot, lewatServer } from "./pengendali";
import { Petarung } from "./petarung";
import { gembok, hiasMeja, ikonEfek, ikonUbin, JIMAT_GAMBAR, latar, type Tema } from "./seni/latar";
import { NAMA_LAWAN } from "./seni/lawan";
import { mainkanSerangan, tingkatSerangan } from "./serangan";
import { belajar, buku, petualangan } from "./simpanan";
import { suaraKata } from "./suara";
import { CELETUK, JIMAT_TEKS, KAGET, type Saat, TANDA, TANDA_KINI, tulisTantangan } from "./teks";
import "./kata.css";

const TEMA: Record<IdLawan, Tema> = { bebi: "rawa", tapi: "rawa", cici: "dapur", joni: "dapur", oyen: "rawa", uhu: "menara" };
const besar = (k: string) => k.toUpperCase();
/** Kata C1 dan C2 ditahan sedikit lebih lama, supaya artinya sempat dibaca. */
const TAHAN_SULIT = 3_500;
/** Kata yang pernah muncul: artinya ditutup dulu selama ini. */
const TAHAN_INGAT = 1_500;
interface Terpilih { kotak: number; huruf: string; el: HTMLElement }

export function mount(ctx: GameContext): GameInstance {
  const p0 = pisahPilihan(ctx.opsi);
  const berdua = ctx.mode === "berdua" && ctx.partner !== null;
  const mode = berdua ? (p0.mode === "bos" ? "bos" : "pasangan") : p0.mode === "petualangan" ? "petualangan" : "bot";
  const lawan: IdLawan | null = mode === "pasangan" ? null : mode === "bos" ? "uhu" : URUT_LAWAN[p0.lawan]!;
  const namaLawan = lawan ? NAMA_LAWAN[lawan] : ctx.partner!.name;
  const jimat = NAMA_JIMAT[ctx.bawaan[ctx.me.slot]] ?? null;
  const tenang = ctx.settings.reducedMotion;
  const tanpaWaktu = !berdua && p0.tanpaWaktu;
  /** Lawannya memakai kata B2 sampai C2, dan kita belajar darinya. Tidak berlaku saat melawan pasangan. */
  const naik = lawan !== null && !p0.biasa;

  // ---- Kerangka ----
  const jam = h("i", { class: "jamGerak" });
  const gerak = new Gerak(tenang, jam);
  const tema: Tema = lawan ? TEMA[lawan] : "rawa";
  const l = latar(tema);
  const belakang = h("div", { class: "latarKata" }, ...(["jauh", "tengah", "dekat"] as const).map((n) => h("img", { class: `lapis-${n}`, src: dataUrl(l[n]), alt: "" })), ...Array.from({ length: tenang ? 0 : 9 }, (_, i) => { const k = h("i", { class: "kunang" }); k.style.cssText = `left:${8 + ((i * 37) % 84)}%;top:${8 + ((i * 23) % 44)}%;animation-delay:${-i * 1.7}s`; return k; }));
  const depan = h("img", { class: "lapis-depan", src: dataUrl(l.depan), alt: "" });
  const bar = (kelas: string) => ({ el: h("div", { class: `barDarah ${kelas}` }), nama: h("b", {}), isi: h("i", { class: "isiDarah" }), susul: h("i", { class: "susulDarah" }), angka: h("span", {}), efek: h("div", { class: "efekAktif" }) });
  const bars = [bar("sisiKi"), bar("sisiKa")] as const;
  for (const b of bars) b.el.append(h("div", { class: "namaDarah" }, b.nama, b.efek, b.angka), h("div", { class: "relDarah" }, b.susul, b.isi));
  const rondeEl = h("b", {});
  const tandaEl = h("p", { class: "tandaLawan", role: "status" });
  const kiri = [new Petarung({ look: ctx.me.look }, gerak), ...(mode === "bos" ? [new Petarung({ look: ctx.partner!.look }, gerak)] : [])];
  const kanan = new Petarung(lawan ? { lawan } : { look: ctx.partner!.look }, gerak);
  const aduEl = [h("div", { class: "papanAdu sisiKi", hidden: true }), h("div", { class: "papanAdu sisiKa", hidden: true })] as const;
  const balon = h("div", { class: "balonLawan", hidden: true });
  const balonKita = h("div", { class: "balonEmote sisiKi", hidden: true });
  const balonDia = h("div", { class: "balonEmote sisiKa", hidden: true });
  const lapisEfek = h("div", { class: "lapisEfek" });
  const barisHuruf = h("div", { class: "barisHuruf", "aria-label": "Kata yang disusun" });
  const barisArti = h("p", { class: "barisArti", role: "status" });
  const kerusakanEl = h("span", { class: "perkiraan" });
  const waktuEl = h("span", { class: "sisaWaktu" });
  const lilinEl = h("div", { class: "lilin" }, h("i", { class: "apiLilin" }), h("i", { class: "batangLilin" }));
  const papanKata = h("div", { class: "papanKata" }, h("i", { class: "tali" }), h("i", { class: "tali" }), h("div", { class: "bidangKata" }, barisHuruf, barisArti, h("div", { class: "barisBawah" }, kerusakanEl, waktuEl)), lilinEl);
  const panggung = h("div", { class: "panggungKata" }, h("div", { class: "pasukan sisiKi" }, ...kiri.map((x) => x.el).reverse()), h("div", { class: "pasukan sisiKa" }, kanan.el));
  const gelap = h("i", { class: "gelapkan" });
  const kamera = h("div", { class: "kameraKata" }, belakang, gelap, panggung, depan);
  const lanjutEl = h("p", { class: "lanjutSpasi", hidden: true }, h("kbd", {}, "Spasi"), "untuk lanjut");
  const arena = h("div", { class: "arenaKata" }, kamera, lapisEfek, h("div", { class: "barAtas" }, bars[0].el, h("div", { class: "tengahAtas" }, rondeEl, tandaEl), bars[1].el), ...aduEl, balon, balonKita, balonDia, lanjutEl, papanKata);
  const nampan = h("div", { class: "nampan" }, ...Array.from({ length: UKURAN }, () => h("i", { class: "lubangUbin" })));
  const tombolKata = (teks: string, kunci: string, kelas: string, f: () => void) => h("button", { class: `tombol ${kelas}`, onclick: (e) => { (e.currentTarget as HTMLElement).blur(); f(); } }, h("span", {}, teks), h("kbd", {}, kunci));
  const serangEl = tombolKata("Serang", "Enter", "utama serang", () => kirim());
  const hapusEl = tombolKata("Hapus", "Esc", "kecil", () => hapusSemua());
  const kocokEl = tombolKata("Kocok", "Tab", "kecil", () => kocok());
  const jimatEl = h("button", { class: "tombol kecil jimatEl", onclick: (e) => { (e.currentTarget as HTMLElement).blur(); pakaiJimat(); } }, jimat ? h("img", { src: dataUrl(JIMAT_GAMBAR[jimat]), alt: "" }) : null, h("span", {}, jimat ? JIMAT_TEKS[jimat].nama : "Tanpa jimat"), h("em", {}));
  const bukuEl = h("button", { class: "tombol kecil", onclick: (e) => { (e.currentTarget as HTMLElement).blur(); bukaBuku(); } }, "Buku Kata");
  const laci = h("div", { class: "laci laciKata", hidden: true }, ...EMOTE.map((nama, n) => h("button", { class: "emote", "aria-label": nama, onclick: () => { laci.hidden = true; tampilEmote(balonKita, n); kendali?.emote(n); } }, n < 4 ? h("img", { src: dataUrl(ikonEmote(n)), alt: "" }) : nama)));
  const emoteEl = h("div", { class: "tempatEmote" }, laci, h("button", { class: "tombol kecil", onclick: (e) => { (e.currentTarget as HTMLElement).blur(); audio.emit("ui.tekan"); laci.hidden = !laci.hidden; } }, "Emote"));
  const meja = h("div", { class: "mejaKata" }, ...[false, true].map((x) => h("img", { class: `hiasMeja ${x ? "sisiKa" : "sisiKi"}`, src: dataUrl(hiasMeja(x)), alt: "" })), h("div", { class: "sisiMeja" }, jimatEl, bukuEl, emoteEl), nampan, h("div", { class: "sisiMeja kananMeja" }, serangEl, hapusEl, kocokEl));
  const pita = h("div", { class: "pitaJeda", hidden: true, role: "status" });
  const akar = h("div", { class: `aduKata tema-${tema} mode-${mode}` }, arena, meja, pita, jam);
  ctx.container.append(akar);

  // ---- Keadaan ----
  const pinjam = pinjamOtak();
  suaraKata.siapkan();
  let otak: Otak | null = null;
  let kendali: Pengendali | null = null;
  let mati = false;
  let p: Pandangan | null = null;
  let aku = 0;
  let sisiKita: 0 | 1 = 0;
  const ubinEl = new Map<number, HTMLButtonElement>();
  let pilih: Terpilih[] = [];
  /** Kata sah terakhir yang sempat tersusun. Dikirim otomatis kalau waktunya habis. */
  let terakhirSah: { ronde: number; kiriman: Kiriman } | null = null;
  let boleh = false;
  let tadiSah = "";
  let darahKini: [number, number] = [0, 0];
  let habis = false;
  let detakTadi = -1;
  let saran: { kata: string; arti: string } | null = null;
  let mencari: Promise<string | null> | null = null;
  let modeJimat: "simpan" | "tipex" | null = null;
  let antre: Promise<void> = Promise.resolve();
  let menonton = false;
  let jedaSendiri = false;
  let bukuTutup: (() => void) | null = null;
  let terbuka = false;
  const catatan: { kata: string; arti: string; kita: boolean; kuat: number }[] = [];
  const timer = new Set<number>();
  const nanti = (f: () => void, ms: number) => { const id = window.setTimeout(() => { timer.delete(id); if (!mati) f(); }, ms); timer.add(id); };

  const papanku = (): Ubin[] => p?.k.pemain[aku]?.papan ?? [];
  const sulit = (k: string): KataSulit | null => otak?.kos.cari(k) ?? null;
  /** Arti yang ditulis untuk daftar sulit selalu menang atas kamus. */
  const arti = (k: string): string => sulit(k)?.arti ?? otak?.kamus.cari(k)?.teks ?? "";
  const kiriman = (): Kiriman => ({ kotak: pilih.map((x) => x.kotak), huruf: pilih.map((x) => x.huruf) });
  const kataKini = () => pilih.map((x) => x.huruf).join("");
  const sah = (k: string) => k.length >= 3 && otak !== null && otak.kamus.ada(k) && !p!.k.pemain[aku]!.dipakai.includes(k);
  const kiriKe = (s: 0 | 1) => (s === sisiKita ? 0 : 1);

  // ---- Ubin ----
  function bikinUbin(u: Ubin) {
    const b = h("button", { class: "ubin", "data-id": u.id }, h("span", { class: "mukaUbin" }, h("b", {}), h("i", { class: "titikUbin" }), h("img", { class: "ikonUbin", alt: "" }), h("i", { class: "hiasUbin" }), h("img", { class: "gembok", src: dataUrl(gembok), alt: "", hidden: true })));
    b.style.setProperty("--miring", `${(((u.id * 7919) % 31) / 10 - 1.5).toFixed(2)}deg`);
    b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (e.button === 0) klikUbin(u.id); });
    // Untuk pembaca layar dan tes: klik tanpa pointer tetap bekerja.
    b.addEventListener("click", (e) => { b.blur(); if (e.detail === 0) klikUbin(u.id); });
    return b;
  }
  const NILAI: Record<string, number> = { b: 1, c: 1, f: 1, h: 1, m: 1, p: 1, v: 2, w: 2, y: 2, k: 2, j: 4, x: 4, z: 4, qu: 4 };
  function gambarPapan(jatuh: boolean) {
    const papan = papanku();
    const ada = new Set(papan.map((u) => u.id));
    for (const [id, el] of ubinEl) if (!ada.has(id)) { el.remove(); ubinEl.delete(id); }
    let ke = 0;
    papan.forEach((u, i) => {
      let el = ubinEl.get(u.id);
      const baru = !el;
      if (!el) { el = bikinUbin(u); ubinEl.set(u.id, el); nampan.append(el); }
      el.style.setProperty("--k", String(i % 4));
      el.style.setProperty("--b", String(Math.floor(i / 4)));
      el.dataset.jenis = u.jenis;
      el.dataset.kotak = String(i);
      const huruf = u.huruf === "?" ? "" : u.huruf === "qu" ? "Qu" : besar(u.huruf);
      el.querySelector("b")!.textContent = huruf;
      el.setAttribute("aria-label", `${u.huruf === "?" ? "Pelangi" : huruf}${u.jenis === "biasa" ? "" : `, ${u.jenis}`}${u.kunci ? ", terkunci" : ""}`);
      const titik = el.querySelector<HTMLElement>(".titikUbin")!;
      titik.dataset.n = u.jenis === "lumpur" ? "0" : String(NILAI[u.huruf] ?? 0);
      const ikon = el.querySelector<HTMLImageElement>(".ikonUbin")!;
      ikon.hidden = u.jenis === "biasa" || u.jenis === "lumpur";
      if (!ikon.hidden) ikon.src = dataUrl(ikonUbin(u.jenis));
      el.querySelector<HTMLElement>(".gembok")!.hidden = !u.kunci;
      el.classList.toggle("terkunci", u.kunci);
      el.classList.toggle("disimpan", p!.k.pemain[aku]!.simpan === u.id);
      if (baru && jatuh) { const n = ke++; suaraKata.jatuh(n); void gerak.main(el, [{ transform: "translateY(-180px)", opacity: 0 }, { transform: "translateY(6px)", opacity: 1, offset: 0.7 }, { transform: "none" }], 340, { delay: n * 40 }); }
    });
    segarPilihan();
  }
  function segarPilihan() {
    const t = new Set(pilih.map((x) => x.kotak));
    papanku().forEach((u, i) => { const el = ubinEl.get(u.id); if (el) { el.classList.toggle("terpilih", t.has(i)); el.disabled = u.kunci; } });
  }
  function klikUbin(id: number) {
    const i = papanku().findIndex((u) => u.id === id);
    if (i < 0) return;
    if (modeJimat) return jimatKe(i);
    if (!boleh || pilih.some((x) => x.kotak === i)) return;
    const u = papanku()[i]!;
    if (u.kunci) { suaraKata.salah(); return; }
    if (u.huruf === "?") return pilihHurufPelangi(i);
    tambah(i, u.huruf);
  }
  /** Pelangi yang diklik menanyakan hurufnya. Kalau diketik, hurufnya sudah jelas. */
  function pilihHurufPelangi(i: number) {
    tanyaHuruf([..."abcdefghijklmnopqrstuvwxyz"].map((x) => (x === "q" ? "qu" : x)), i, (x) => tambah(i, x));
  }
  let tanya: HTMLElement | null = null;
  function tanyaHuruf(d: string[], kotak: number, f: (x: string) => void) {
    tanya?.remove();
    const el = h("div", { class: "tanyaHuruf", role: "dialog", "aria-label": "Pilih huruf" }, ...d.map((x) => h("button", { onclick: () => { el.remove(); tanya = null; f(x); } }, x === "qu" ? "Qu" : besar(x))));
    tanya = el;
    const r = ubinEl.get(papanku()[kotak]!.id)!.getBoundingClientRect();
    const a = akar.getBoundingClientRect();
    el.style.left = `${r.left - a.left + r.width / 2}px`;
    el.style.top = `${r.top - a.top}px`;
    akar.append(el);
  }
  function tambah(kotak: number, huruf: string) {
    const asal = ubinEl.get(papanku()[kotak]!.id)!;
    const el = h("button", { class: "hurufKata", "data-jenis": papanku()[kotak]!.jenis, "aria-label": `Batalkan ${besar(huruf)}` }, huruf === "qu" ? "Qu" : besar(huruf));
    const x: Terpilih = { kotak, huruf, el };
    pasangGeser(x);
    pilih.push(x);
    barisHuruf.append(el);
    suaraKata.huruf(pilih.length - 1);
    aturUkuran();
    const [a, b] = [asal.getBoundingClientRect(), el.getBoundingClientRect()];
    void gerak.main(el, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / Math.max(1, b.width)})` }, { transform: "none" }], 170, { easing: "cubic-bezier(0.2, 0.8, 0.3, 1.1)" });
    segarPilihan();
    berubah();
  }
  function batalkan(x: Terpilih | undefined) {
    if (!x || !boleh) return;
    pilih = pilih.filter((y) => y !== x);
    x.el.remove();
    suaraKata.batal(pilih.length);
    aturUkuran();
    segarPilihan();
    berubah();
  }
  function hapusSemua(bunyi = true) {
    if (modeJimat) { modeJimat = null; berubah(); }
    tanya?.remove(); tanya = null;
    if (!pilih.length) return;
    if (bunyi) suaraKata.batal(0);
    pilih = [];
    barisHuruf.replaceChildren();
    segarPilihan();
    berubah();
  }
  /** Kata panjang mengecil, tidak pernah turun baris. */
  function aturUkuran() { barisHuruf.style.setProperty("--n", String(Math.max(7, pilih.length))); }
  /** Huruf di papan kata bisa digeser untuk mengubah urutannya, atau diklik untuk dibatalkan. */
  function pasangGeser(x: Terpilih) {
    x.el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !boleh) return;
      e.preventDefault();
      const x0 = e.clientX;
      let geser = false;
      x.el.setPointerCapture(e.pointerId);
      const gerakkan = (m: PointerEvent) => {
        if (!geser && Math.abs(m.clientX - x0) < 6) return;
        geser = true;
        x.el.classList.add("digeser");
        const lain = pilih.filter((y) => y !== x);
        const ke = lain.filter((y) => { const r = y.el.getBoundingClientRect(); return r.left + r.width / 2 < m.clientX; }).length;
        if (pilih.indexOf(x) !== ke) { pilih = [...lain.slice(0, ke), x, ...lain.slice(ke)]; barisHuruf.replaceChildren(...pilih.map((y) => y.el)); suaraKata.huruf(ke); berubah(); }
      };
      const lepas = () => { x.el.removeEventListener("pointermove", gerakkan); x.el.removeEventListener("pointerup", lepas); x.el.removeEventListener("pointercancel", lepas); x.el.classList.remove("digeser"); if (!geser) batalkan(x); };
      x.el.addEventListener("pointermove", gerakkan);
      x.el.addEventListener("pointerup", lepas);
      x.el.addEventListener("pointercancel", lepas);
    });
    x.el.addEventListener("click", (e) => { x.el.blur(); if (e.detail === 0) batalkan(x); });
  }
  /** Tulis ulang papan kata setiap kali susunannya berubah. */
  function berubah() {
    if (!p || p.fase !== "susun") return;
    const k = kataKini();
    const ok = sah(k);
    papanKata.classList.toggle("sah", ok);
    serangEl.disabled = !boleh || !ok;
    hapusEl.disabled = !boleh || !pilih.length;
    if (ok) {
      barisArti.textContent = arti(k);
      const n = nilai(p.k, aku, kiriman());
      kerusakanEl.replaceChildren(h("b", {}, String(n.total)), " kerusakan", ...(n.curian ? [h("em", { class: "curian" }, "Kata Curian")] : []), ...(n.hidup ? [h("em", {}, "Kata Hidup")] : []), ...(p.k.tantangan && penuhiTantangan(p.k.tantangan, k) ? [h("em", {}, "Tantangan")] : []));
      if (tadiSah !== k) suaraKata.sah(k.length);
      terakhirSah = { ronde: p.k.ronde, kiriman: kiriman() };
      tadiSah = k;
    } else {
      tadiSah = "";
      barisArti.textContent = modeJimat === "simpan" ? "Klik huruf yang mau diselipi pembatas" : modeJimat === "tipex" ? "Klik huruf yang mau diganti vokal" : k.length >= 3 && p.k.pemain[aku]!.dipakai.includes(k) ? "Sudah kamu pakai di pertarungan ini" : !pilih.length && saran && boleh ? `Bisa juga: ${besar(saran.kata)} · ${saran.arti}` : p.k.pemain[aku]!.lewat ? "Habis mengocok, ronde ini tidak menyerang" : !pilih.length && boleh && p.k.ronde === 1 ? "Ketik katanya, atau klik hurufnya" : "";
      kerusakanEl.textContent = "";
    }
    const saya = p.k.pemain[aku]!;
    kocokEl.disabled = !boleh || saya.lewat;
    kocokEl.querySelector("span")!.textContent = saya.kocok > 0 ? "Kocok" : "Kocok, lewat";
    segarJimat();
  }
  function segarJimat() {
    const saya = p?.k.pemain[aku];
    const aktif = jimat === "kacamata" || jimat === "tipex" || jimat === "pembatas";
    const sisa = saya?.sisaJimat ?? 0;
    jimatEl.disabled = !boleh || !aktif || (jimat !== "pembatas" && sisa <= 0);
    jimatEl.classList.toggle("dipilih", modeJimat !== null);
    jimatEl.querySelector("em")!.textContent = jimat === "tipex" || jimat === "kacamata" ? String(sisa) : "";
    jimatEl.title = jimat ? JIMAT_TEKS[jimat].ket : "";
  }
  function kirim() {
    if (!p || !boleh) return;
    const k = kataKini();
    if (!sah(k)) {
      // Tidak dihukum: papannya cuma bergetar pelan, dan waktunya tetap berjalan.
      if (pilih.length) { suaraKata.salah(); void gerak.main(barisHuruf, [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(-4px)" }, { transform: "none" }], 200); }
      return;
    }
    kunci(kiriman());
  }
  function kunci(x: Kiriman | null) {
    if (!p || !boleh) return;
    boleh = false;
    modeJimat = null;
    tanya?.remove(); tanya = null;
    if (x) suaraKata.kirim();
    cariSaran(x ? [x.huruf.join("")] : []);
    kendali!.kirim(x);
    akar.classList.add("terkunciKata");
    serangEl.disabled = hapusEl.disabled = kocokEl.disabled = jimatEl.disabled = true;
    if (!x) { barisArti.textContent = "Tidak menyerang di ronde ini"; kerusakanEl.textContent = ""; }
    kiri[0]!.pose("tahan", 500);
    tulisSiap();
  }
  function cariSaran(tambahan: string[]) { mencari = otak!.terbaik(papanku(), [...p!.k.pemain[aku]!.dipakai, ...tambahan]); }
  function kocok() {
    if (!p || !boleh || p.k.pemain[aku]!.lewat) return;
    const bayar = p.k.pemain[aku]!.kocok <= 0;
    hapusSemua(false);
    suaraKata.kocok();
    if (bayar) { kendali!.aksi({ j: "kocok" }); nanti(() => { if (boleh) kunci(null); }, 700); return; }
    kendali!.aksi({ j: "kocok" });
  }
  function pakaiJimat() {
    if (!p || !boleh || !jimat) return;
    audio.emit("ui.tekan");
    if (jimat === "kacamata") { kendali!.aksi({ j: "kacamata" }); void otak!.petunjuk(papanku(), p.k.pemain[aku]!.dipakai).then((d) => { if (!mati && d) d.forEach((i, n) => { const el = ubinEl.get(papanku()[i]?.id ?? -1); if (el) { el.dataset.petunjuk = String(n + 1); el.classList.add("disorot"); nanti(() => { el.classList.remove("disorot"); delete el.dataset.petunjuk; }, 6_000); } }); }); return; }
    if (jimat === "pembatas") modeJimat = modeJimat ? null : "simpan";
    if (jimat === "tipex") modeJimat = modeJimat ? null : "tipex";
    hapusSemuaTanpaMode();
  }
  function hapusSemuaTanpaMode() { const m = modeJimat; modeJimat = null; hapusSemua(false); modeJimat = m; berubah(); }
  function jimatKe(i: number) {
    const u = papanku()[i]!;
    if (modeJimat === "simpan") { kendali!.aksi({ j: "simpan", kotak: p!.k.pemain[aku]!.simpan === u.id ? null : i }); modeJimat = null; berubah(); return; }
    if (u.jenis === "pelangi" || u.kunci) return suaraKata.salah(), undefined;
    tanyaHuruf([...VOKAL].filter((x) => x !== u.huruf), i, (vokal) => { modeJimat = null; kendali!.aksi({ j: "tipex", kotak: i, vokal }); berubah(); });
  }

  // ---- Keyboard ----
  /** Dipasang di fase capture, supaya huruf tidak ikut memicu M, C, atau pintasan lain. */
  function ketik(e: KeyboardEvent) {
    if (mati || bukuTutup || terbuka || e.ctrlKey || e.metaKey || e.altKey || document.querySelector(".lapis")) return;
    const berhenti = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (menonton) { if (e.key === " " || e.key === "Enter") { berhenti(); gerak.cepatkan(); } else if (/^[a-z]$/i.test(e.key) || e.key === "Tab" || e.key === "Escape") berhenti(); return; }
    const k = e.key.toLowerCase();
    if (/^[a-z]$/.test(k)) {
      berhenti();
      if (e.repeat || !boleh || !p) return;
      const akhir = pilih.at(-1);
      // Mengetik Q memilih ubin Qu. U yang menyusul sudah termasuk di situ.
      if (k === "u" && akhir?.huruf === "qu" && baruQu) { baruQu = false; return; }
      const terpakai = new Set(pilih.map((x) => x.kotak));
      const i = kotakUntuk(papanku(), k === "q" ? "qu" : k, terpakai);
      if (i === null) { suaraKata.salah(); void gerak.main(nampan, [{ transform: "none" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "none" }], 140); return; }
      const u = papanku()[i]!;
      // Pelangi untuk Q langsung menjadi Qu, sama seperti ubinnya.
      const jadi = u.huruf !== "?" ? u.huruf : k === "q" ? "qu" : k;
      tambah(i, jadi);
      baruQu = jadi === "qu";
      return;
    }
    baruQu = false;
    if (k === "backspace") { berhenti(); batalkan(pilih.at(-1)); } else if (k === "escape") { berhenti(); hapusSemua(); } else if (k === "enter") { berhenti(); if (!e.repeat) kirim(); } else if (k === "tab") { berhenti(); if (!e.repeat) kocok(); } else if (k === " ") berhenti();
  }
  let baruQu = false;
  addEventListener("keydown", ketik, true);
  arena.addEventListener("pointerdown", () => { if (menonton) gerak.cepatkan(); });

  // ---- Tampilan arena ----
  function tulisDarah(s: 0 | 1, v: number, langsung = false) {
    const b = bars[kiriKe(s)]!;
    const { maks } = p!.k.sisi[s];
    darahKini[s] = v;
    b.angka.textContent = `${v}`;
    b.isi.style.transform = `scaleX(${Math.max(0, v / maks)})`;
    if (langsung) b.susul.style.transform = b.isi.style.transform; else nanti(() => { b.susul.style.transform = `scaleX(${Math.max(0, darahKini[s] / maks)})`; }, 380);
    b.el.classList.toggle("menipis", v > 0 && v / maks < 0.3);
  }
  function tulisEfek() {
    ([0, 1] as const).forEach((s) => {
      const x = p!.k.sisi[s];
      const satu = (n: keyof typeof ikonEfek, teks: string, sisa: string) => h("span", { title: teks, "aria-label": teks }, h("img", { src: dataUrl(ikonEfek[n]), alt: "" }), sisa);
      bars[kiriKe(s)]!.efek.replaceChildren(...(x.bakar > 0 ? [satu("bakar", `Terbakar, ${x.bakar} ronde lagi`, String(x.bakar))] : []), ...(x.dingin ? [satu("dingin", p!.k.pakaiWaktu ? `Kedinginan, waktunya kurang ${WAKTU.dingin} detik` : `Kedinginan, serangannya berkurang ${EFEK.dinginBot * 100}%`, "1")] : []));
    });
  }
  function tulisTanda() {
    if (!lawan) { tandaEl.textContent = ""; return; }
    const [kini, nanti_] = [niat(lawan, p!.k.ronde), niat(lawan, p!.k.ronde + 1)];
    const t = p!.k.tantangan;
    tandaEl.replaceChildren();
    if (t) tandaEl.append(h("b", {}, tulisTantangan(t)), ` kerusakan x${String(EFEK.tantangan).replace(".", ",")}`);
    else if (kini && kini !== "tantangan") tandaEl.append(h("b", {}, TANDA_KINI[kini]));
    else if (nanti_ && nanti_ !== "tidur" && nanti_ !== "seruduk") tandaEl.append(h("b", {}, "Ronde depan: "), TANDA[nanti_].toLowerCase());
    tandaEl.classList.toggle("genting", kini !== null && kini !== "tidur");
    if (kini && kini !== "tantangan" && nanti_ && nanti_ !== kini && nanti_ !== "seruduk" && nanti_ !== "tidur") tandaEl.append(h("small", {}, `Ronde depan: ${TANDA[nanti_].toLowerCase()}`));
  }
  function tulisSiap() {
    if (!p) return;
    const dia = p.siap[aku === 0 ? 1 : 0];
    const nama = mode === "bos" ? ctx.partner!.name : namaLawan;
    kanan.el.classList.toggle("sudahSiap", mode !== "bos" && dia);
    if (mode === "bos") kiri[1]!.el.classList.toggle("sudahSiap", dia);
    if (!boleh && p.fase === "susun") waktuEl.textContent = dia ? "" : `Nunggu ${nama}...`;
    if (p.fase === "susun") kanan.pose(lawan && niat(lawan, p.k.ronde) === "tidur" ? "tidur" : mode !== "bos" && dia ? "siaga" : "pikir");
  }
  let balonTimer = 0;
  function celetuk(s: Saat, peluang = 1) {
    if (!lawan || Math.random() > peluang) return;
    const d = CELETUK[lawan][s];
    bicara(d[Math.floor(Math.random() * d.length)]!);
  }
  function bicara([en, id]: readonly [string, string]) {
    if (!lawan) return;
    balon.replaceChildren(h("b", {}, en), h("small", {}, id));
    balon.hidden = false;
    suaraKata.celoteh(lawan);
    clearTimeout(balonTimer);
    balonTimer = window.setTimeout(() => { balon.hidden = true; }, 2_600);
  }
  function tampilEmote(el: HTMLElement, n: number) {
    el.replaceChildren(n < 4 ? h("img", { src: dataUrl(ikonEmote(n)), alt: EMOTE[n]! }) : EMOTE[n]!);
    el.hidden = false;
    audio.emit(`emote.${n + 1}` as NamaSuara);
    nanti(() => { el.hidden = true; }, 2_200);
  }
  const titik = (x: Petarung, tinggi = 0.52) => { const [r, a] = [x.tubuh.getBoundingClientRect(), arena.getBoundingClientRect()]; return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * tinggi }; };
  function angka(x: Petarung, teks: string, kelas: string) {
    const t = titik(x, 0.2);
    const el = h("b", { class: `angkaPukul ${kelas}` }, teks);
    el.style.left = `${t.x}px`;
    el.style.top = `${t.y}px`;
    lapisEfek.append(el);
    void gerak.main(el, [{ transform: "translate(-50%, 0) scale(0.4)", opacity: 0 }, { transform: "translate(-50%, -34px) scale(1.25)", opacity: 1, offset: 0.25 }, { transform: "translate(-50%, -26px) scale(1)", opacity: 1, offset: 0.75 }, { transform: "translate(-50%, -52px) scale(0.9)", opacity: 0 }], 950).then(() => el.remove());
  }
  /** Papan kata di atas penyerang. Baris cara bacanya selalu ada di mode Naik Kelas, supaya tingginya tidak berubah. */
  const papanAduIsi = (x: { kata: string; teks: string; ingat?: boolean }) => {
    const s = sulit(x.kata);
    return h("div", { class: `kataAdu${x.ingat ? " ingat" : ""}` }, h("b", {}, besar(x.kata), s && naik ? labelLevel(s.level) : null), h("span", {}, x.ingat ? "Ingat artinya?" : x.teks), naik ? h("small", {}, s?.baca ?? "") : null);
  };
  /** Kata lawan ditahan sampai sempat dibaca. Yang pernah muncul ditanyakan dulu, lalu artinya terbuka sendiri. */
  async function tayangkan(kata: string, ingat: boolean, el: HTMLElement, biasanya: number) {
    const lama = LEVEL.indexOf(sulit(kata)?.level ?? "B1") >= 2 ? TAHAN_SULIT : 0;
    if (!ingat && !lama) return gerak.tunggu(biasanya);
    lanjutEl.hidden = false;
    if (ingat) {
      await gerak.tahan(TAHAN_INGAT);
      if (mati) return;
      const papan = el.querySelector(".kataAdu.ingat");
      papan?.classList.remove("ingat");
      if (papan) papan.querySelector("span")!.textContent = arti(kata);
    }
    await gerak.tahan(Math.max(lama, biasanya));
    lanjutEl.hidden = true;
  }

  // ---- Satu ronde ----
  const dengar: Pendengar = {
    ronde(x) { antre = antre.then(() => mulaiRonde(x)); },
    papan(x) {
      if (p) p = x; else pasangArena(x);
      hapusSemua(false);
      gambarPapan(true);
      berubah();
    },
    siap(s) { if (p) p.siap = [...s] as [boolean, boolean]; tulisSiap(); },
    buka(kata) { antre = antre.then(() => bukaKata(kata)); },
    adu(x) { antre = antre.then(() => tontonAdu(x)); },
    jeda(x) {
      if (!p || x.k.ronde !== p.k.ronde) p = x; else { p.batas = x.batas; p.jeda = x.jeda; p.menunggu = x.menunggu; }
    },
    selesai(hasil) { antre = antre.then(() => layarAkhir(hasil)); },
    beda() { pita.hidden = false; pita.replaceChildren("Versi datanya berbeda. ", h("button", { class: "tombol kecil", onclick: () => location.reload() }, "Muat ulang")); },
    emote(n) { tampilEmote(mode === "bos" ? balonKita : balonDia, n); },
  };
  /** Nama, darah, dan nomor ronde. Dipakai juga saat baru masuk lagi di tengah adu. */
  function pasangArena(x: Pandangan) {
    p = x;
    sisiKita = sisiDari(x.k, aku);
    bars[0].nama.textContent = mode === "bos" ? `${ctx.me.name} & ${ctx.partner!.name}` : ctx.me.name;
    bars[1].nama.textContent = namaLawan;
    for (const s of [0, 1] as const) tulisDarah(s, x.k.sisi[s].darah, true);
    tulisEfek();
    rondeEl.textContent = `Ronde ${x.laporan?.ronde ?? x.k.ronde}`;
  }
  function mulaiRonde(x: Pandangan) {
    if (mati) return;
    const pertama = p === null || p.k.ronde > x.k.ronde || ubinEl.size === 0;
    pasangArena(x);
    menonton = false;
    gerak.normal();
    pilih = [];
    barisHuruf.replaceChildren();
    aturUkuran();
    tadiSah = "";
    detakTadi = -1;
    akar.classList.remove("terkunciKata", "mengadu");
    for (const a of aduEl) a.hidden = true;
    tulisTanda();
    // Habis refresh: kalau katanya sudah terkirim, papannya tetap terkunci.
    boleh = !x.siap[aku as 0 | 1];
    if (!boleh) akar.classList.add("terkunciKata");
    gambarPapan(true);
    kiri[0]!.pose("siaga");
    kiri[1]?.pose("pikir");
    tulisSiap();
    berubah();
    suaraKata.musik(x.k.sisi.some((s) => s.darah / s.maks < 0.3));
    if (pertama && x.k.ronde === 1) nanti(() => celetuk("mulai"), 700);
  }
  /** Kedua kata dibuka bersamaan, dan tetap terlihat selama saling menyerang. */
  async function bukaKata(kata: readonly (Kiriman | null)[]) {
    if (mati || !p) return;
    boleh = false;
    menonton = true;
    gerak.normal();
    modeJimat = null;
    tanya?.remove(); tanya = null;
    akar.classList.add("mengadu");
    // Kata lawan dicatat sebelum ditampilkan, supaya ketahuan pernah muncul atau belum.
    const katanya = naik && mode !== "bos" ? (kata[1]?.huruf.join("") ?? "") : "";
    const ingat = katanya !== "" && belajar.catat(katanya) && sulit(katanya) !== null;
    const kelompok = ([0, 1] as const).map((s) => p!.k.sisi[s].anggota.map((i) => ({ i, k: kata[i] ?? null })));
    ([0, 1] as const).forEach((s) => {
      const el = aduEl[kiriKe(s)]!;
      const isi = kelompok[s]!.filter((x) => x.i < 2 || mode !== "bos" || x.k).sort((a, b) => Number(b.i === aku) - Number(a.i === aku)).map(({ i, k }) => {
        const t = k?.huruf.join("") ?? "";
        const a = t ? arti(t) : "";
        if (t && !catatan.some((c) => c.kata === t && c.kita === (i === aku))) catatan.push({ kata: t, arti: a, kita: i === aku || (mode === "bos" && i < 2), kuat: 0 });
        return papanAduIsi({ kata: t || "...", teks: t ? a : "tidak menyerang", ingat: ingat && t === katanya && i !== aku });
      });
      el.replaceChildren(...isi);
      el.hidden = false;
    });
    void gerak.main(aduEl[0], [{ transform: "translateY(-24px) scale(0.8)", opacity: 0 }, { transform: "none", opacity: 1 }], 260);
    void gerak.main(aduEl[1], [{ transform: "translateY(-24px) scale(0.8)", opacity: 0 }, { transform: "none", opacity: 1 }], 260);
    await tayangkan(katanya, ingat, aduEl[1], mode === "bos" ? 1_500 : 1_250);
  }
  async function tontonAdu(x: Pandangan) {
    if (mati || !x.laporan) return;
    // Baru masuk di tengah adu, misalnya habis refresh: cukup tampilkan keadaan akhirnya.
    if (!p || p.k.ronde > x.laporan.ronde || p.k.ronde < x.laporan.ronde) { pasangArena(x); kendali!.lanjut(); return; }
    const r = x.laporan;
    menonton = true;
    akar.classList.add("mengadu");
    ([0, 1] as const).forEach((s) => tulisDarah(s, r.sebelum[s], true));
    // Kosakata bos di mode berdua baru ketahuan dari laporan.
    if (mode === "bos" && r.kata[2]) {
      const t = r.kata[2].kata;
      const ingat = naik && belajar.catat(t) && sulit(t) !== null;
      aduEl[1].replaceChildren(papanAduIsi({ kata: t, teks: arti(t), ingat }));
      catatan.push({ kata: t, arti: arti(t), kita: false, kuat: r.kata[2].total });
      if (naik && sulit(t)) await tayangkan(t, ingat, aduEl[1], 900);
      if (mati) return;
    }
    r.kata.forEach((n) => { const c = n && catatan.findLast((y) => y.kata === n.kata); if (c) c.kuat = Math.max(c.kuat, n.total); });
    for (const s of r.serangan) { if (mati) return; await satuSerangan(s, r); }
    if (mati) return;
    for (const s of [0, 1] as const) if (r.bakar[s] > 0) { const t = kiriKe(s) ? kanan : kiri[0]!; t.kena(3, 0); angka(t, `-${r.bakar[s]}`, "bakar"); suaraKata.hidup("api"); tulisDarah(s, Math.max(0, r.sesudah[s])); await gerak.tunggu(420); }
    ([0, 1] as const).forEach((s) => tulisDarah(s, r.sesudah[s]));
    if (r.curi.some(([i]) => i === aku) || r.cakar.some(([i]) => i === aku)) await gerak.tunggu(250);
    const s = await Promise.race([mencari ?? Promise.resolve(null), new Promise<null>((ok) => setTimeout(() => ok(null), 400))]);
    saran = s && arti(s) ? { kata: s, arti: arti(s) } : null;
    if (x.k.selesai === null) await gerak.tunggu(420);
    if (mati) return;
    p = x;
    kendali!.lanjut();
  }
  async function satuSerangan(s: Serangan, r: Laporan) {
    const kitaMenyerang = s.dari === sisiKita;
    const penyerang = kitaMenyerang ? kiri : [kanan];
    const korban = kitaMenyerang ? [kanan] : kiri;
    const ke = (s.dari === 0 ? 1 : 0) as 0 | 1;
    if (s.pulih > 0) { suaraKata.sembuh(); penyerang[0]!.pose("senang", 700); angka(penyerang[0]!, `+${s.pulih}`, "pulih"); tulisDarah(s.dari, Math.min(p!.k.sisi[s.dari].maks, darahKini[s.dari] + s.pulih)); await gerak.tunggu(380); }
    const kata = p!.k.sisi[s.dari].anggota.map((i) => r.kata[i]).filter((x) => !!x);
    if (!kata.length) return;
    const lindung = r.serangan.find((x) => x.dari === ke)?.lindung === true;
    const total = s.kerusakan;
    const arah = kitaMenyerang ? 1 : -1;
    let sisa = total;
    if (!kitaMenyerang) celetuk("serang", 0.35);
    if (kitaMenyerang && kata.some((x) => x.curian)) {
      kanan.pose("kena", 900);
      const t = titik(kanan, 0);
      const el = h("b", { class: "angkaPukul kompak" }, `Kata Curian! +${EFEK.curian * 100}%`);
      el.style.left = `${t.x - 40}px`;
      el.style.top = `${t.y + 20}px`;
      lapisEfek.append(el);
      bicara(KAGET[p!.k.ronde % KAGET.length]!);
      await gerak.main(el, [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "scale(1.1)", offset: 0.25 }, { opacity: 1, transform: "none", offset: 0.75 }, { opacity: 0, transform: "translateY(-24px)" }], 1_000);
      el.remove();
    }
    for (const [n, k] of kata.entries()) {
      const t = tingkatSerangan(k.panjang);
      const siapa = penyerang[Math.min(n, penyerang.length - 1)]!;
      gelap.classList.toggle("aktif", t >= 3);
      await siapa.maju(arah, t);
      if (t === 4) void gerak.main(kamera, [{ transform: "none" }, { transform: `scale(1.1) translateX(${-arah * 1.2}%)`, offset: 0.2 }, { transform: `scale(1.1) translateX(${-arah * 1.2}%)`, offset: 0.8 }, { transform: "none" }], 2_100);
      const bagian = n === kata.length - 1 ? sisa : Math.round((total * k.total) / kata.reduce((a, b) => a + b.total, 0));
      sisa -= bagian;
      if (lindung) for (const x of korban) x.pose("tahan");
      await mainkanSerangan({
        lapis: lapisEfek, gerak, dari: titik(siapa, 0.45), ke: titik(korban[0]!, 0.5), kata: k.kata, tingkat: t,
        kena: (akhir) => {
          for (const x of korban) if (!lindung || akhir) x.kena(akhir ? bagian : 3, arah);
          suaraKata.kena(akhir ? t : 1);
          if (t >= 2 && akhir && !tenang) void gerak.main(kamera, [{ transform: "none" }, { transform: `translate(${4 + t}px, ${2 + t}px)` }, { transform: `translate(${-3 - t}px, -2px)` }, { transform: "none" }], 230);
          if (akhir) { angka(korban[0]!, `-${bagian}`, kitaMenyerang ? "kita" : "dia"); tulisDarah(ke, Math.max(0, darahKini[ke] - bagian)); }
        },
      });
      siapa.pose("siaga");
      gelap.classList.remove("aktif");
      if (kitaMenyerang && !k.curian) celetuk(k.panjang >= 6 ? "puji" : "kena", k.panjang >= 6 ? 0.7 : 0.22);
      await gerak.tunggu(160);
    }
    if (s.samaHuruf) { const t = titik(kiri[0]!, 0); const el = h("b", { class: "angkaPukul kompak" }, "Kompak! +25%"); el.style.left = `${t.x + 60}px`; el.style.top = `${t.y}px`; lapisEfek.append(el); await gerak.main(el, [{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "scale(1.1)", offset: 0.3 }, { opacity: 0, transform: "translateY(-30px)" }], 800); el.remove(); }
  }

  // ---- Akhir ----
  function layarAkhir(hasil: { pemenang: 0 | 1 | "seri" | null; keluar: boolean }) {
    if (mati || habis) return;
    habis = true;
    terbuka = true;
    boleh = false;
    menonton = false;
    const menang = hasil.pemenang !== null && hasil.pemenang !== "seri" && (mode === "bos" ? hasil.pemenang === 0 : hasil.pemenang === sisiKita);
    const seri = hasil.pemenang === "seri";
    kiri.forEach((x) => x.pose(menang ? "senang" : seri ? "siaga" : "kalah"));
    kanan.pose(menang ? "kalah" : seri ? "siaga" : "senang");
    celetuk(menang ? "kalah" : "menang");
    suaraKata.diam();
    suaraKata.selesai(menang);
    if (mode === "petualangan" && menang) petualangan.menang(p0.lawan);
    const kitaPunya = catatan.filter((x) => x.kita);
    const terbaik = [...kitaPunya].sort((a, b) => b.kuat - a.kuat || b.kata.length - a.kata.length)[0];
    const unik = [...new Map(catatan.map((x) => [x.kata, x])).values()];
    const baru = buku.catat(unik.filter((x) => x.arti));
    // Kata tersulit yang keluar. Yang baru pertama kali kita lihat didahulukan.
    const sulitnya = naik ? unik.map((x) => ({ x, s: sulit(x.kata) })).filter((x): x is { x: (typeof unik)[number]; s: KataSulit } => x.s !== null)
      .sort((a, b) => Number(baru.has(b.x.kata)) - Number(baru.has(a.x.kata)) || LEVEL.indexOf(b.s.level) - LEVEL.indexOf(a.s.level) || b.x.kata.length - a.x.kata.length).slice(0, 3) : [];
    const kataBaru = sulitnya.length ? h("div", { class: "kataBaru" }, h("h3", {}, "Kata baru hari ini"), ...sulitnya.map(({ s }) => h("div", { class: "satuBaru" }, h("p", {}, h("b", {}, s.kata), labelLevel(s.level), kitaPunya.some((y) => y.kata === s.kata) ? h("em", {}, mode === "bos" ? "Kalian yang nemu ini" : "Kamu yang nemu ini") : null), h("span", {}, s.arti), h("small", { lang: "en" }, s.contoh), h("small", {}, s.artiContoh)))) : null;
    const daftar = (judul: string, d: typeof catatan) => h("section", {}, h("h3", {}, judul), h("ul", {}, ...[...new Map(d.map((x) => [x.kata, x])).values()].map((x) => barisKata(x.kata, x.arti, { baru: baru.has(x.kata), level: naik ? sulit(x.kata)?.level : null }))));
    const judul = hasil.keluar ? `${ctx.partner?.name ?? "Pasanganmu"} pergi duluan` : seri ? "Seri!" : menang ? (mode === "bos" ? "Kalian menang!" : "Kamu menang!") : mode === "bos" ? "Profesor Uhu menang" : `${namaLawan} menang`;
    const berikut = mode === "petualangan" && menang && p0.lawan < 5 ? URUT_LAWAN[p0.lawan + 1]! : null;
    if (berikut) ctx.aturOpsi?.(gabungPilihan({ ...p0, lawan: p0.lawan + 1 }));
    const tamat = mode === "petualangan" && menang && p0.lawan === 5;
    nanti(() => {
      const pemenang = new Petarung(menang || seri || !lawan ? { look: (menang || seri ? ctx.me : ctx.partner!).look } : { lawan }, gerak);
      pemenang.pose("senang");
      akar.append(h("div", { class: "layarAkhir" }, h("div", { class: "kartuAkhir" },
        h("div", { class: "kiriAkhir" }, pemenang.el, h("h2", {}, judul), tamat ? h("p", {}, "Menara Uhu sudah kamu taklukkan.") : berikut ? h("p", {}, `Berikutnya: ${NAMA_LAWAN[berikut]}`) : null),
        h("div", { class: "tengahAkhir" }, h("small", {}, "Kata terbaikmu"), h("b", { class: "kataBesar" }, terbaik ? besar(terbaik.kata) : "..."), h("span", { class: "artiBesar" }, terbaik?.arti ?? ""), h("button", { class: "tombol kecil", onclick: () => bukaBuku() }, "Buku Kata")),
        h("div", { class: "kananAkhir" }, daftar(mode === "bos" ? "Kata kalian" : "Katamu", kitaPunya), daftar(`Kata ${namaLawan}`, catatan.filter((x) => !x.kita))), kataBaru)));
      const papan = akar.querySelector(".kataBesar") as HTMLElement;
      papan.style.setProperty("--n", String(Math.max(6, papan.textContent!.length)));
      ctx.finish(hasil, { lagi: berikut ? `Lawan ${NAMA_LAWAN[berikut]}` : "Main lagi" });
    }, 1_300);
  }
  function bukaBuku() { audio.emit("ui.tekan"); if (bukuTutup) return; if (!berdua) kendali?.jeda(true); bukuTutup = bukaBukuKata(akar, () => { bukuTutup = null; if (!berdua && !jedaSendiri) kendali?.jeda(false); }); }

  // ---- Waktu ----
  const detak = window.setInterval(() => {
    if (mati || !p) return;
    if (p.jeda !== null && p.fase !== "selesai") { pita.hidden = false; const s = Math.max(0, Math.ceil((p.jeda - ctx.serverNow()) / 1000)); const n = ctx.partner?.name ?? "Pasanganmu"; pita.textContent = p.menunggu === aku ? "Koneksi kamu putus, nyambung lagi..." : `${n} terputus. Waktunya dijeda, paling lama ${s} detik lagi.`; return; }
    if (!pita.querySelector("button")) pita.hidden = true;
    if (p.fase !== "susun" || menonton) { waktuEl.classList.remove("genting"); return; }
    const batas = p.batas[aku as 0 | 1];
    if (!Number.isFinite(batas) || batas === null || tanpaWaktu) { if (boleh) waktuEl.textContent = ""; lilinEl.hidden = true; return; }
    const sisa = Math.max(0, (batas - ctx.serverNow()) / 1000);
    lilinEl.style.setProperty("--sisa", String(Math.min(1, sisa / WAKTU.susun)));
    const s = Math.ceil(Math.min(sisa, WAKTU.susun));
    if (boleh) waktuEl.textContent = `0:${String(s).padStart(2, "0")}`;
    waktuEl.classList.toggle("genting", s <= WAKTU.detak && boleh);
    if (boleh && s <= WAKTU.detak && s > 0 && s !== detakTadi) { detakTadi = s; suaraKata.detak(); }
    if (sisa <= 0 && boleh) {
      // Waktu habis: kata sah terakhir yang dikirim. Kalau tidak ada, ronde ini tidak menyerang.
      const kini = sah(kataKini()) ? kiriman() : terakhirSah?.ronde === p.k.ronde ? terakhirSah.kiriman : null;
      kunci(p.k.pemain[aku]!.lewat ? null : kini);
    }
  }, 100);

  // ---- Mulai ----
  const tirai = bikinTirai();
  ctx.container.append(tirai);
  if (berdua) aku = ctx.me.slot;
  pinjam.siap.then((o) => {
    if (mati) return;
    otak = o;
    const bahan: Belajar = naik ? belajar.mulai() : null;
    kendali = berdua ? lewatServer({ ctx, otak, bos: mode === "bos", belajar: bahan, dengar })
      : lawanBot({ otak, seed: ctx.seed, jimat, lawan: lawan!, petualangan: mode === "petualangan", tingkat: p0.tingkat, tanpaWaktu, belajar: bahan, sekarang: ctx.serverNow, dengar });
    if (berdua) { kendali.mulai(); nanti(bukaTirai, 1_500); } else nanti(() => { bukaTirai(); kendali!.mulai(); }, tenang ? 100 : 1_500);
    if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __kata: { get p() { return p; }, kendali, otak, get catatan() { return catatan; }, dengar, gerak, mainkanSerangan, uji: { pandangan: (f: (x: Pandangan) => Pandangan) => { p = f(p!); gambarPapan(false); berubah(); } } } });
  }).catch(() => { if (!mati) tirai.replaceChildren(h("div", { class: "kartuDepan" }, h("h2", {}, "Bukunya gagal dibuka"), h("p", {}, "Cek koneksimu, lalu coba lagi."), h("button", { class: "tombol utama", onclick: () => location.reload() }, "Muat ulang"))); });

  /** Lidah katak menjulur, menempel ke kita, lalu hap. */
  function bikinTirai() {
    const kita = new Petarung({ look: ctx.me.look }, gerak);
    kita.pose("senang");
    suaraKataLidah();
    return h("div", { class: "tiraiKatak" }, h("img", { class: "katakBesar", src: dataUrl(hewanUtuh(HEWAN.katak, "senang"), 3), alt: "" }), h("img", { class: "lidahKatak", src: dataUrl({ w: 400, h: 40, isi: lin("M20 20Q200 34 380 20", 30) + lin("M20 20Q200 34 380 20", 20, "#D9607F") }), alt: "" }), kita.tubuh);
  }
  function suaraKataLidah() { audio.emit("kata.lidah"); nanti(() => suaraKata.kirim(), 760); }
  function bukaTirai() { tirai.classList.add("terbuka"); nanti(() => tirai.remove(), 520); }

  return {
    pause() { jedaSendiri = true; if (!bukuTutup) kendali?.jeda(true); },
    resume() { jedaSendiri = false; if (!bukuTutup) kendali?.jeda(false); },
    destroy() {
      if (mati) return;
      mati = true;
      removeEventListener("keydown", ketik, true);
      clearInterval(detak);
      clearTimeout(balonTimer);
      for (const t of timer) clearTimeout(t);
      bukuTutup?.();
      kendali?.tutup();
      gerak.tutup();
      for (const x of [...kiri, kanan]) x.tutup();
      pinjam.kembalikan();
      suaraKata.diam();
      suaraKata.lepas();
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      ctx.container.replaceChildren();
    },
  };
}
