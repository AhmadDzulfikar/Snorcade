import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { tombolIkon } from "../../ui/ikon";
import { jepit, orangBaru, sesuaikanAspek, setelanBaru, yTempel, Z_MAKS, Z_MIN } from "../adegan";
import { cariLatar } from "../data/latar";
import { UKURAN } from "../data/frame";
import { lapisan, muatHuruf, susun } from "../gambar/susun";
import type { Panggung } from "../panggung";
import type { Sesi } from "../sesi";
import { ikonFoto, tombolFoto } from "../seni/ikon";
import { saranMuka } from "./cekKamera";
import { klik, type Layar, saklar, slider, tombol } from "./umum";

export const TANTANGAN = ["Muka kaget", "Pura-pura mewek", "Tunjuk ke samping", "Senyum paling lebar", "Gaya model majalah", "Bisik-bisik", "Pipi kembung", "Ngambek", "Saling tunjuk", "Mata juling"];

export interface OpsiStudio {
  p: Panggung;
  s: Sesi;
  kembali: () => void;
  selesai: () => void;
  /** Mulai hitung mundur. Dua laptop memakai jam server. */ jepret: (i: number, detik: number) => void;
  batal: () => void;
  /** Panel efek dan tombol tambahan datang dari luar, supaya studio tidak perlu tahu isinya. */
  efek?: HTMLElement;
  tambahan?: HTMLElement[];
  status?: HTMLElement;
  mulai: number;
  dua: boolean;
  /** Orang kita berubah. Dua laptop mengirimkannya ke pasangan. */ berubah?: () => void;
  /** Ulang satu foto. Dua laptop meminta ke server. */ ulang?: (i: number) => void;
  keluar: () => void;
  rapikan?: () => void;
}
export interface Studio extends Layar {
  hitung: (detikLagi: number | null, dari: number, siapa?: string) => void;
  kilat: () => void;
  /** Kabar satu baris di samping tombol Jepret. */ kabar: (t: string) => void;
  tersimpan: (i: number) => void;
  segar: () => void;
  readonly ke: number;
  pindah: (i: number) => void;
  segarOrang: () => void;
  lapisPreview: HTMLElement;
}

export function layarStudio(o: OpsiStudio): Studio {
  const { p, s } = o;
  let ke = o.mulai;
  let detik = 3;
  let menghitung = false;
  let siapUbah = false;
  const kecil: (HTMLCanvasElement | null)[] = [];

  // ---- Preview ----
  const pratinjau = h("div", { class: "pratinjau" });
  const garisV = h("i", { class: "garisBantu tegak", hidden: true });
  const garisH = h("i", { class: "garisBantu datar", hidden: true });
  const tempel = h("button", { class: "tempelBawah", hidden: true, onclick: () => { klik(); p.tempel(); ubah(); } }, ikonFoto("tempel"), h("span", {}, "Tempel ke bawah"));
  const angka = h("div", { class: "angkaMundur", hidden: true, "aria-live": "assertive" });
  const kilat = h("i", { class: "kilatFoto" });
  const saran = h("p", { class: "saranStudio", hidden: true });
  const pose = h("div", { class: "posePita", hidden: true });
  const mini = h("canvas", { class: "miniFrame", role: "img", "aria-label": "Isi frame" });
  const pindahMini = h("button", { class: "pindahMini", "aria-label": "Pindahkan frame kecil", title: "Pindah sisi", onclick: () => { klik(); bungkusMini.classList.toggle("diKiri"); } }, ikonFoto("geser"));
  const bungkusMini = h("div", { class: "bungkusMini" }, mini, pindahMini);
  const lapisPreview = h("div", { class: "lapisPreview" });
  const area = h("div", { class: "areaStudio", tabindex: 0, role: "application", "aria-label": "Preview. Tarik untuk menggeser, scroll untuk memperbesar, panah untuk menggeser pelan." }, pratinjau, garisV, garisH, lapisPreview, saran, pose, tempel, bungkusMini, angka, kilat);
  pratinjau.append(p.kanvas);

  const ukur = () => {
    const r = area.getBoundingClientRect();
    if (!r.width) return;
    const d = Math.min(1.5, devicePixelRatio, 1366 / r.width) * p.skalaPreview;
    const baru = s.aspek(ke);
    if (Math.abs(baru - p.aspek) > 0.01) {
      const tadi = p.aspek;
      p.aspek = baru;
      // Kotak foto berikutnya bentuknya lain: susun ulang, atau kalau sudah digeser sendiri, cukup dirapatkan.
      if (p.otomatis && p.muka.length) { if (o.rapikan) o.rapikan(); else p.rapikan(); } else p.orang = sesuaikanAspek(p.orang, tadi, baru);
      if (siapUbah) ubah();
    }
    // Area cetak dibuat sebesar mungkin, dengan ruang di sekelilingnya untuk melihat yang keluar.
    const h0 = Math.min(r.height * 0.94, (r.width * 0.94) / p.aspek);
    const [w, t] = [(h0 * p.aspek) / r.width, h0 / r.height];
    p.aturUkuran(r.width * d, r.height * d, { x: (1 - w) / 2, y: (1 - t) / 2, w, h: t });
    area.style.setProperty("--ax", `${p.area.x * 100}%`);
    area.style.setProperty("--ay", `${p.area.y * 100}%`);
    area.style.setProperty("--aw", `${p.area.w * 100}%`);
    area.style.setProperty("--ah", `${p.area.h * 100}%`);
  };
  const amati = new ResizeObserver(() => { ukur(); void miniPasang(); });
  p.onRingan = ukur;
  amati.observe(area);

  // ---- Tarik dan scroll ----
  const titik = (e: PointerEvent | WheelEvent): [number, number] => { const r = area.getBoundingClientRect(); const a = p.area; return [((e.clientX - r.left) / r.width - a.x) / a.w * p.aspek, ((e.clientY - r.top) / r.height - a.y) / a.h]; };
  let pegang: { x: number; y: number; lx: number; ly: number } | null = null;
  area.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button, .bungkusMini, .bisaKlik")) return;
    const [x, y] = titik(e);
    pegang = { x, y, lx: p.orang.letak.x, ly: p.orang.letak.y };
    area.setPointerCapture(e.pointerId);
    area.classList.add("menarik");
  });
  area.addEventListener("pointermove", (e) => {
    if (!pegang) return;
    const [x, y] = titik(e);
    let nx = pegang.lx + x - pegang.x;
    let ny = pegang.ly + y - pegang.y;
    // Magnet halus: tengah, dan tepi bawah badan ke tepi bawah foto.
    const bawah = yTempel(p.orang);
    garisV.hidden = Math.abs(nx) > 0.018;
    if (!garisV.hidden) nx = 0;
    garisH.hidden = Math.abs(ny - bawah) > 0.028;
    if (!garisH.hidden) ny = bawah;
    garisH.classList.toggle("atas", p.orang.jungkir);
    p.otomatis = false;
    p.atur({ ...p.orang.letak, x: nx, y: ny });
    ubah();
  });
  const lepas = () => { pegang = null; garisV.hidden = garisH.hidden = true; area.classList.remove("menarik"); };
  area.addEventListener("pointerup", lepas);
  area.addEventListener("pointercancel", lepas);
  area.addEventListener("wheel", (e) => { e.preventDefault(); const [x, y] = titik(e); p.otomatis = false; p.zoom(p.orang.letak.z * Math.exp(-jepit(e.deltaY, -120, 120) * 0.0016), x, y); ubah(); }, { passive: false });
  area.addEventListener("keydown", (e) => {
    const g = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (g) { e.preventDefault(); p.otomatis = false; p.atur({ ...p.orang.letak, x: p.orang.letak.x + g[0]!, y: p.orang.letak.y + g[1]! }); ubah(); }
    if (e.key === "+" || e.key === "=" || e.key === "-") { p.zoom(p.orang.letak.z * (e.key === "-" ? 0.95 : 1.05)); ubah(); }
  });

  // ---- Panel atur ----
  const per = (v: number) => `${Math.round(v * 100)}%`;
  const set = (k: "terang" | "kontras" | "hangat" | "tepi", label: string) => slider({ label, min: -1, maks: 1, awal: 0, nilai: () => p.orang.setelan[k], ubah: (v) => { p.orang.setelan[k] = v; ubah(); } });
  const geseran = [
    set("terang", "Terang"), set("kontras", "Kontras"), set("hangat", "Hangat"),
    slider({ label: "Zoom", min: Math.log(Z_MIN), maks: Math.log(Z_MAKS), awal: 0, nilai: () => Math.log(p.orang.letak.z), tulis: (v) => `${Math.exp(v).toFixed(1).replace(".", ",")}x`, ubah: (v) => { p.otomatis = false; p.zoom(Math.exp(v)); ubah(); } }),
    slider({ label: "Geser X", min: -1, maks: 1, awal: 0, nilai: () => jepit(p.orang.letak.x, -1, 1), ubah: (v) => { p.otomatis = false; p.atur({ ...p.orang.letak, x: v }); ubah(); } }),
    slider({ label: "Geser Y", min: -1, maks: 1, awal: 0, nilai: () => jepit(p.orang.letak.y, -1, 1), ubah: (v) => { p.otomatis = false; p.atur({ ...p.orang.letak, y: v }); ubah(); } }),
    set("tepi", "Ketebalan tepi"),
    slider({ label: "Samakan cahaya", min: 0, maks: 1, awal: 0.35, tulis: per, nilai: () => p.orang.samakan, ubah: (v) => { p.orang.samakan = v; ubah(); } }),
  ];
  const latar = saklar("Hapus latar", p.pilihan.hapusLatar, (v) => { p.pilihan.hapusLatar = v; ubah(); });
  const tantang = saklar("Tantangan pose", false, (v) => { pose.hidden = !v; if (v) acakPose(); }, "Boleh dilewati");
  const acakPose = () => { const t = TANTANGAN[Math.floor(Math.random() * TANTANGAN.length)]!; pose.replaceChildren(h("b", {}, t), h("button", { class: "tautan", onclick: () => { klik(); acakPose(); } }, "Ganti")); pose.classList.add("bisaKlik"); };
  const resetSemua = h("button", { class: "tombol kecil", onclick: () => { klik(); const { mirror } = p.orang; p.orang = { ...orangBaru(), mirror, setelan: setelanBaru() }; ubah(); } }, "Reset semua");
  const rapi = h("button", { class: "tombol kecil rapikan", onclick: () => { audio.emit("ui.simpan"); if (o.rapikan) o.rapikan(); else p.rapikan(); ubah(); } }, ikonFoto("rapikan"), "Rapikan otomatis");
  const panelAtur = h("div", { class: "isiPanel", role: "tabpanel" }, rapi, ...geseran.map((g) => g.el), o.dua ? null : latar.el, tantang.el, resetSemua);
  const panelEfek = h("div", { class: "isiPanel", role: "tabpanel", hidden: true }, o.efek ?? h("p", { class: "ketFoto" }, "Efeknya lagi disiapkan."));
  const tab = (["Atur", "Efek"] as const).map((t, i) => h("button", { role: "tab", "aria-selected": String(i === 0), onclick: () => { klik(); tab.forEach((x, n) => x.setAttribute("aria-selected", String(n === i))); panelAtur.hidden = i !== 0; panelEfek.hidden = i !== 1; } }, t));
  const panel = h("aside", { class: "panelStudio" }, h("div", { class: "tabStudio", role: "tablist" }, ...tab), panelAtur, panelEfek);

  // ---- Baris bawah ----
  const saklarAlat = (n: Parameters<typeof tombolFoto>[0], label: string, nilai: () => boolean, ubahNilai: (v: boolean) => void) => { const b = tombolFoto(n, label, () => { klik(); ubahNilai(!nilai()); b.setAttribute("aria-pressed", String(nilai())); }, true); b.setAttribute("aria-pressed", String(nilai())); return b; };
  const pilihKamera = h("select", { class: "pilihKamera", "aria-label": "Pilih kamera" });
  const isiKamera = async () => { const d = await p.kamera.daftar(); pilihKamera.replaceChildren(...d.map((k) => { const x = h("option", { value: k.id }, k.nama); x.selected = k.id === p.kamera.id; return x; })); };
  pilihKamera.addEventListener("change", () => void p.kamera.buka(pilihKamera.value).then(isiKamera, () => { tulisPita("Kamera itu tidak bisa dibuka. Coba yang lain."); }));
  void isiKamera();
  p.kamera.onDaftar = () => void isiKamera();
  p.kamera.onHilang = () => { tulisPita("Kameranya kecabut. Foto yang sudah jadi tetap aman."); const b = tombol("Sambung lagi", () => void p.kamera.buka().then(() => { tulisPita("Kameranya nyala lagi."); void isiKamera(); }, () => {})); pita.append(b); };
  const mirror = saklarAlat("mirror", "Mirror", () => p.orang.mirror, (v) => { p.orang.mirror = v; p.orang.letak.x = -p.orang.letak.x; ubah(); });
  const jungkir = saklarAlat("jungkir", "Jungkir", () => p.orang.jungkir, (v) => { p.orang.jungkir = v; p.orang.letak.y = -p.orang.letak.y; ubah(); });
  const lama = h("div", { class: "saklar tiga lamaHitung", role: "group", "aria-label": "Lama hitung mundur" });
  const isiLama = () => lama.replaceChildren(...[3, 5, 10].map((d) => h("button", { "aria-pressed": String(d === detik), "aria-label": `${d} detik`, onclick: () => { klik(); detik = d; isiLama(); } }, String(d))));
  isiLama();
  const teksPita = h("span", {});
  const pita = h("div", { class: "pitaFoto", role: "status" }, teksPita);
  const tulisPita = (t: string, ...lain: Node[]) => { teksPita.textContent = t; pita.replaceChildren(teksPita, ...lain); };
  const jepret = h("button", { class: "tombolJepret", onclick: () => tekan() }, h("i", {}), h("span", {}, "Jepret"));
  const hasil = tombol("Lihat hasil", () => o.selesai(), true, "tombolHasilFoto");
  const bawah = h("footer", { class: "bawahStudio" }, h("div", { class: "alatStudio" }, h("label", { class: "pilihKameraStudio" }, ikonFoto("kamera"), pilihKamera), mirror, jungkir, ...(o.tambahan ?? [])), pita, h("div", { class: "kananBawah" }, lama, jepret, hasil));

  const tekan = () => {
    if (menghitung) { o.batal(); return; }
    if (!p.kamera.hidup) { tulisPita("Kameranya mati. Nyalakan dulu, ya."); return; }
    if (ke >= s.jumlah) return;
    o.jepret(ke, detik);
  };
  const spasi = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.code !== "Space" || e.repeat || !hasil.hidden && !menghitung || t.closest("button, input, select, textarea, [role=dialog]")) return;
    e.preventDefault();
    tekan();
  };
  document.addEventListener("keydown", spasi);

  // ---- Frame kecil ----
  let lap: { id: string; skala: number; a: HTMLCanvasElement; b: HTMLCanvasElement } | null = null;
  async function miniPasang() {
    const f = s.data;
    const u = UKURAN[f.bentuk];
    const r = area.getBoundingClientRect();
    if (!r.height) return;
    const css = Math.min((r.height * (f.bentuk === "strip" ? 0.66 : 0.34)) / u.h, (r.width * (f.bentuk === "lebar" ? 0.3 : 0.19)) / u.w);
    const skala = css * 2;
    const [a, b] = await Promise.all([lapisan(f, "bawah", skala), lapisan(f, "atas", skala), muatHuruf()]);
    lap = { id: f.id, skala, a, b };
    mini.width = Math.round(u.w * skala); mini.height = Math.round(u.h * skala);
    mini.style.width = `${u.w * css}px`; mini.style.height = `${u.h * css}px`;
    miniGambar();
  }
  function miniGambar() {
    if (!lap || lap.id !== s.frame) return;
    susun(mini.getContext("2d")!, s.data, lap.skala, lap.a, lap.b, s.data.foto.map((_, i) => (s.foto[i] || s.antre.has(i) ? kecil[i] ?? null : null)), s.teks, (c, i, w, t) => {
      const aktif = i === ke;
      c.fillStyle = aktif ? "#F6B73C" : "#E9DDBF";
      c.fillRect(0, 0, w, t);
      c.fillStyle = "#16303D";
      c.font = `400 ${t * 0.5}px "Lilita One"`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.globalAlpha = aktif ? 1 : 0.45;
      c.fillText(String(i + 1), w / 2, t / 2);
    });
  }
  /** Salin area cetak dari preview, supaya frame kecil langsung terisi tanpa menunggu potongan telitinya. */
  const salinSel = (i: number) => {
    const k = s.data.foto[i]!;
    const c = document.createElement("canvas");
    c.width = Math.round(Math.min(360, k.w)); c.height = Math.round((c.width * k.h) / k.w);
    const a = p.area;
    p.lukis();
    c.getContext("2d")!.drawImage(p.kanvas, a.x * p.kanvas.width, a.y * p.kanvas.height, a.w * p.kanvas.width, a.h * p.kanvas.height, 0, 0, c.width, c.height);
    kecil[i] = c;
  };

  const ubah = () => { p.segarkan(); segarOrang(); o.berubah?.(); };
  const segarOrang = () => { for (const g of geseran) g.segar(); tempel.hidden = p.melayang < 0.012; latar.atur(p.pilihan.hapusLatar); mirror.setAttribute("aria-pressed", String(p.orang.mirror)); jungkir.setAttribute("aria-pressed", String(p.orang.jungkir)); (tempel.lastElementChild as HTMLElement).textContent = p.orang.jungkir ? "Tempel ke atas" : "Tempel ke bawah"; };
  const segar = () => {
    const penuh = s.data.foto.every((_, i) => s.foto[i] || s.antre.has(i));
    hasil.hidden = !(penuh && ke >= s.jumlah) || menghitung;
    jepret.hidden = !hasil.hidden;
    lama.hidden = !hasil.hidden;
    jepret.classList.toggle("batal", menghitung);
    (jepret.lastElementChild as HTMLElement).textContent = menghitung ? (o.dua ? "Tunggu!" : "Batal") : "Jepret";
    panel.classList.toggle("redup", menghitung);
    miniGambar();
  };
  const pindah = (i: number) => { ke = i; ukur(); segar(); if (i < s.jumlah) tulisPita(`Foto ${i + 1} dari ${s.jumlah}. Atur posisi, lalu tekan Jepret.`); };
  const saranJam = setInterval(() => { const t = menghitung || !p.otak.siap || !p.pilihan.hapusLatar ? null : saranMuka(p.muka, s.nama, !o.dua); saran.hidden = t === null; if (t && saran.textContent !== t) saran.textContent = t; }, 700);

  const judul = h("p", { class: "judulStudio" }, h("b", {}, s.data.nama), " · ", p.pilihan.latar === "kita" ? "Foto kita" : p.pilihan.latar === "polos-bebas" ? "Warna bebas" : cariLatar(p.pilihan.latar).nama);
  const el = h("section", { class: "studioFoto" }, h("div", { class: "atasStudio" }, h("div", { class: "kiriAtasStudio" }, tombolIkon("kembali", "Ganti frame dan latar", () => o.kembali()), judul), h("div", { class: "kananAtasStudio" }, o.status ?? null, tombol("Keluar", o.keluar, false, "kecil"))), h("div", { class: "tengahStudio" }, area, panel), bawah);
  // Setelah diklik mouse, fokus dilepas supaya Spasi selalu berarti Jepret.
  el.addEventListener("click", (e) => { if (e.detail > 0 && !(e.target as HTMLElement).closest("input, select")) (document.activeElement as HTMLElement | null)?.blur(); });
  p.luar = 0.62;
  void p.pasangLatar();
  pindah(ke);
  segarOrang();
  siapUbah = true;
  return {
    el, segar, segarOrang, pindah, lapisPreview,
    get ke() { return ke; },
    hitung: (n, dari, siapa) => {
      const tadi = menghitung;
      menghitung = n !== null;
      angka.hidden = n === null;
      if (n !== null && angka.dataset.n !== String(n)) {
        angka.dataset.n = String(n);
        angka.textContent = String(n);
        angka.classList.remove("detak");
        void angka.offsetWidth;
        angka.classList.add("detak");
        // Angka ditaruh di sisi yang tidak ada mukanya.
        const m = p.muka[0];
        const u = m ? (p.orang.mirror ? 1 - (m.x + m.w / 2) : m.x + m.w / 2) : 0.5;
        angka.classList.toggle("kananAngka", bungkusMini.classList.contains("diKiri") || (u < 0.36 && s.data.bentuk !== "strip"));
        audio.emit("foto.hitung");
      }
      if (n === null) delete angka.dataset.n;
      if (tadi !== menghitung) { segar(); if (menghitung) tulisPita(siapa ? `${siapa} menekan Jepret. Siap-siap!` : `Foto ${ke + 1}. Siap-siap!`); else if (dari < 0) tulisPita("Oke, dibatalin. Tekan Jepret kalau sudah siap."); }
    },
    kabar: (t) => tulisPita(t),
    kilat: () => { kilat.classList.remove("nyala"); void kilat.offsetWidth; kilat.classList.add("nyala"); audio.emit("foto.jepret"); },
    tersimpan: (i) => {
      salinSel(i);
      const lanjut = s.data.foto.findIndex((_, n) => !s.foto[n] && !s.antre.has(n));
      const ulang = h("button", { class: "tombol kecil", onclick: () => { klik(); if (o.ulang) return o.ulang(i); s.foto[i] = null; s.antre.delete(i); pindah(i); } }, ikonFoto("ulang"), `Ulang foto ${i + 1}`);
      pindah(lanjut < 0 ? s.jumlah : lanjut);
      tulisPita(lanjut < 0 ? `Foto ${i + 1} tersimpan. Semua foto jadi!` : `Foto ${i + 1} tersimpan. Tekan Jepret buat foto ${lanjut + 1}`, ulang);
      if (!pose.hidden) acakPose();
    },
    tutup: () => { document.removeEventListener("keydown", spasi); amati.disconnect(); clearInterval(saranJam); p.kamera.onHilang = null; p.kamera.onDaftar = null; },
  };
}
