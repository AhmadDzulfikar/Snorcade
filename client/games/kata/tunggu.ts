import { TINGKAT } from "../../../shared/adu-kata/balance";
import { butuhBerdua, gabungPilihan, MODE, type ModeKata, type PilihanKata, pisahPilihan } from "../../../shared/adu-kata/jaringan";
import { NAMA_JIMAT, URUT_LAWAN } from "../../../shared/adu-kata/pertarungan";
import { lookAcak } from "../../../shared/look";
import type { BahanPanggung, KeadaanTunggu, PanggungTunggu } from "../../../shared/machines";
import { bentuk, C, dataUrl, garis, kotak, lin, oval } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { bukaBukuKata } from "./bukuKata";
import { Gerak } from "./gerak";
import { Petarung, potretPose } from "./petarung";
import { JIMAT_GAMBAR, latar, sampulBuku } from "./seni/latar";
import { mukaLawan, NAMA_LAWAN, siluet } from "./seni/lawan";
import { buku, petualangan } from "./simpanan";
import { JIMAT_TEKS, LAWAN_TEKS } from "./teks";
import "./kata.css";

const MODE_TEKS: Record<ModeKata, [string, string]> = { bot: ["Lawan bot", "Pilih lawan, main sendirian"], petualangan: ["Petualangan", "Enam lawan menuju Menara Uhu"], pasangan: ["Lawan pasangan", "Hasilnya masuk papan skor"], bos: ["Berdua lawan bos", "Kerusakan kata kalian digabung"] };
/** Gambar yang mengisi kotaknya, berapa pun rasionya. */
const dataUrlPenuh = (g: Parameters<typeof dataUrl>[0]) => dataUrl(g).replace("viewBox", "preserveAspectRatio%3D%22none%22%20viewBox");
/** Letak enam daun teratai di peta, dalam persen. */
const JALUR = [[9, 74], [26, 42], [42, 72], [57, 36], [73, 66], [90, 40]] as const;
const PETA_RAWA = () => dataUrlPenuh({ w: 500, h: 190, isi: `<rect width="500" height="190" fill="#274C5E"/><path d="M0 0H500V44Q380 74 250 40T0 52z" fill="#3C7657"/><path d="M0 172Q140 146 270 176T500 160V190H0z" fill="#2B5E49"/>` + [[60, 120, 44], [190, 30, 0], [320, 128, 50], [410, 150, 40]].map(([x, y]) => `<path d="M${x} ${y}q9 -6 18 0t18 0" fill="none" stroke="#5F8FA0" stroke-width="4" stroke-linecap="round"/>`).join("") +
  `<path d="M${JALUR.map(([x, y]) => `${x * 5} ${y * 1.9}`).join("L")}" fill="none" stroke="#CBE7F0" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>` + `<g transform="translate(450 6)">${kotak(-26, 4, 52, 60, 5, "#5E7C86")}${bentuk("M-34 6L0 -22L34 6z", C.tomat)}${kotak(-9, 24, 18, 22, 8, C.kunyit)}</g>` });

export function perpustakaan(o: BahanPanggung): PanggungTunggu {
  const l = latar("rawa");
  const latarEl = h("div", { class: "latarRawa diRawa" }, ...[l.jauh, l.tengah, l.dekat].map((x) => h("img", { src: dataUrl(x), alt: "" })));
  const jam = h("i", { class: "jamGerak" });
  const gerak = new Gerak(o.tenang, jam);
  const kitaEl = h("div", { class: "tempatKita" });
  const diaEl = h("div", { class: "tempatDia" });
  const jumlah = h("em", {});
  const segarBuku = () => { const n = Object.keys(buku.semua()).length; jumlah.textContent = n ? `${n} kata` : "kosong"; };
  const el = h("div", { class: "teratak diRawa" }, kitaEl, diaEl, jam);
  let tutupBuku: (() => void) | null = null;
  const bukuEl = h("button", { class: "tombol kecil bukuTunggu", onclick: () => { audio.emit("ui.tekan"); tutupBuku = bukaBukuKata(el.closest(".ruangTunggu") as HTMLElement, () => { tutupBuku = null; segarBuku(); }); } }, h("img", { src: dataUrl({ w: 44, h: 36, isi: bentuk("M4 8Q14 2 22 8Q30 2 40 8V30Q30 24 22 30Q14 24 4 30z", C.susu) + lin("M22 8V30", 3) }), alt: "" }), h("span", {}, "Buku Kata"), jumlah);
  el.append(bukuEl);
  segarBuku();
  const kertas = h("div", { class: "kertasPapan" });
  const panel = h("div", { class: "papanJepit" }, h("i", { class: "jepit" }), kertas);
  let kita: Petarung | null = null;
  let dia: Petarung | null = null;
  let kunciKita = "";
  let kunciDia = "";
  let kunciPanel = "";

  const orang = (s: KeadaanTunggu, p: PilihanKata) => {
    const k = JSON.stringify(s.aku.look);
    if (k !== kunciKita) { kunciKita = k; kita?.tutup(); kita = new Petarung({ look: s.aku.look }, gerak); kita.el.classList.add("kitaTunggu"); kitaEl.replaceChildren(kita.el); }
    const lawan = p.mode === "bot" || p.mode === "petualangan" ? URUT_LAWAN[p.lawan]! : null;
    const d = lawan ? lawan : s.dia?.online && s.sesi.hadir[s.kamu === 0 ? 1 : 0] ? JSON.stringify(s.dia.look) : "kosong";
    if (d === kunciDia) return;
    kunciDia = d;
    dia?.tutup();
    dia = new Petarung(lawan ? { lawan } : { look: s.dia?.look ?? lookAcak("cowok") }, gerak);
    dia.el.classList.add("diaTunggu");
    if (d === "kosong") dia.tubuh.replaceChildren(h("img", { class: "tampak", src: dataUrl(siluet(potretPose(s.dia?.look ?? lookAcak("cewek", () => 0.3), "siaga"), "#16303D")), alt: "" })), dia.tubuh.style.opacity = "0.45";
    diaEl.replaceChildren(dia.el);
    if (!o.tenang) void gerak.main(dia.tubuh, [{ transform: "translateY(-30px) scale(0.9)", opacity: 0 }, { transform: "none", opacity: d === "kosong" ? 0.45 : 1 }], 260);
    if (d !== "kosong") dia.pose("senang", 900);
  };
  const gambarPanel = (s: KeadaanTunggu, p: PilihanKata) => {
    const kunci = s.sesi.status === "countdown" || s.sesi.siap[s.kamu];
    const sampai = petualangan.sampai();
    const k = JSON.stringify([p, s.bawaan, kunci, sampai, s.dia?.nama, s.dia?.online, s.dia?.hp]);
    if (k === kunciPanel) return;
    kunciPanel = k;
    const ubah = (x: Partial<PilihanKata>) => { audio.emit("ui.tekan"); o.aksi.onOpsi(gabungPilihan({ ...p, ...x })); };
    const isi: (Node | null)[] = [h("section", {}, h("div", { class: "rakMode" }, ...MODE.map((m) => h("button", { "aria-label": MODE_TEKS[m][0], "aria-pressed": String(p.mode === m), disabled: kunci, onclick: () => ubah({ mode: m, ...(m === "petualangan" ? { lawan: Math.min(sampai, 5) } : {}) }) }, h("img", { src: dataUrl(sampulBuku(m, p.mode === m)), alt: "" })))),
      h("div", { class: "namaMode" }, h("b", {}, MODE_TEKS[p.mode][0]), h("span", {}, MODE_TEKS[p.mode][1])))];
    const waktu = h("button", { class: "tanpaWaktu", "aria-pressed": String(p.tanpaWaktu), disabled: kunci, onclick: () => ubah({ tanpaWaktu: !p.tanpaWaktu }) }, "Tanpa waktu");
    const lawanKata = h("div", { class: "kataLawan" }, h("span", {}, "Kata lawan"), h("div", { class: "saklar", role: "group", "aria-label": "Kata lawan" }, ...([[true, "Biasa"], [false, "Naik Kelas"]] as const).map(([v, nama]) => h("button", { "aria-pressed": String((p.biasa ?? false) === v), disabled: kunci, title: v ? "Kata sehari-hari" : "Kata B2 sampai C2, sekalian belajar", onclick: () => ubah({ biasa: v }) }, nama))));
    if (p.mode === "bot") isi.push(h("section", {}, h("div", { class: "pilihLawan" }, ...URUT_LAWAN.map((x, i) => h("button", { "aria-label": NAMA_LAWAN[x], "aria-pressed": String(p.lawan === i), disabled: kunci, onclick: () => ubah({ lawan: i }) }, h("img", { src: dataUrl(mukaLawan(x, p.lawan === i ? "senang" : "siaga")), alt: "" })))), h("p", { class: "ketJimat" }, h("b", {}, `${NAMA_LAWAN[URUT_LAWAN[p.lawan]!]}: `), LAWAN_TEKS[URUT_LAWAN[p.lawan]!])),
      h("div", { class: "duaTingkat" }, h("div", { class: "saklar tiga" }, ...TINGKAT.map((t, i) => h("button", { "aria-pressed": String(p.tingkat === i), disabled: kunci, onclick: () => ubah({ tingkat: i }) }, t.nama)))), h("div", { class: "duaTingkat" }, lawanKata, waktu));
    if (p.mode === "petualangan") isi.push(h("section", {}, h("div", { class: "petaRawa" }, h("img", { src: PETA_RAWA(), alt: "" }), ...URUT_LAWAN.map((x, i) => { const b = h("button", { class: i < sampai ? "beres" : "", "aria-label": i > sampai ? "Belum terbuka" : NAMA_LAWAN[x], "aria-pressed": String(p.lawan === i), disabled: kunci || i > sampai, onclick: () => ubah({ lawan: i }) }, h("img", { src: dataUrl(i > sampai ? siluet(mukaLawan(x), "#16303D") : mukaLawan(x, i < sampai ? "senang" : "siaga")), alt: "" })); b.style.left = `${JALUR[i]![0]}%`; b.style.top = `${JALUR[i]![1]}%`; return b; }))),
      h("div", { class: "duaTingkat" }, h("p", { class: "ketJimat" }, h("b", {}, `${NAMA_LAWAN[URUT_LAWAN[p.lawan]!]}: `), LAWAN_TEKS[URUT_LAWAN[p.lawan]!])), h("div", { class: "duaTingkat" }, lawanKata, waktu));
    if (p.mode === "bos") isi.push(h("div", { class: "duaTingkat" }, lawanKata));
    if (butuhBerdua(p.mode)) isi.push(s.dia?.online && s.dia.hp ? h("p", { class: "ketMode awas" }, `${s.dia.nama} lagi pakai HP. Adu Kata butuh laptop, soalnya ngetik.`)
      : h("p", { class: "ketMode" }, p.mode === "bos" ? "Lawan Profesor Uhu bersama. Kalau dua kata kalian diawali huruf yang sama, serangannya lebih kuat 25%." : "Kata kalian dibuka bersamaan. Tidak ada yang bisa mengintip."));
    const j = NAMA_JIMAT[s.bawaan] ?? "kacamata";
    isi.push(h("section", {}, h("h3", {}, "Jimat"), h("div", { class: "mejaJimat" }, ...NAMA_JIMAT.map((x, i) => h("button", { "aria-label": JIMAT_TEKS[x].nama, "aria-pressed": String(s.bawaan === i), disabled: kunci, onclick: () => { audio.emit("ui.tekan"); o.aksi.onBawaan(i); } }, h("img", { src: dataUrl(JIMAT_GAMBAR[x]), alt: "" })))), h("p", { class: "ketJimat" }, h("b", {}, `${JIMAT_TEKS[j].nama}: `), JIMAT_TEKS[j].ket)));
    kertas.replaceChildren(...isi.filter((x): x is Node => x !== null));
  };
  return {
    latar: latarEl, el, panel,
    tampil(s) {
      const p = pisahPilihan(s.opsi);
      // Progres bisa mundur kalau datanya dihapus, jadi lawan yang belum terbuka tidak boleh terpilih.
      if (p.mode === "petualangan" && p.lawan > petualangan.sampai()) return o.aksi.onOpsi(gabungPilihan({ ...p, lawan: Math.min(5, petualangan.sampai()) }));
      orang(s, p);
      gambarPanel(s, p);
      segarBuku();
      if (s.sesi.siap[s.kamu]) kita?.pose("senang"); else kita?.pose("siaga");
    },
    /** Tombolnya mengikuti mode. Yang sendirian langsung mulai, yang berdua butuh dua koin. */
    tombol(s, ada) {
      const p = pisahPilihan(s.opsi);
      if (!butuhBerdua(p.mode)) return { utama: { teks: "Mulai", aksi: "sendiri" }, kedua: ada ? null : "ajak" };
      if (!ada) return { utama: { teks: "Ajak dia main", aksi: "ajak" }, kedua: null };
      return { utama: { teks: "Masukin koin", aksi: "koin", mati: s.dia?.hp === true }, kedua: null };
    },
    /** Di mode sendiri, yang berdiri di kanan adalah lawannya. */
    lawan(s) { const p = pisahPilihan(s.opsi); return butuhBerdua(p.mode) ? null : { nama: NAMA_LAWAN[URUT_LAWAN[p.lawan]!], status: p.mode === "petualangan" ? `Lawan ke-${p.lawan + 1} dari 6` : `Tingkat ${TINGKAT[p.tingkat]!.nama}` }; },
    tutup() { tutupBuku?.(); kita?.tutup(); dia?.tutup(); gerak.tutup(); },
  };
}

/** Tiga gambar pembuka. */
const ubin = (x: number, y: number, t: string, warna: string = C.susu, d = 0) => `<g transform="translate(${x} ${y}) rotate(${d})">${kotak(-13, -13, 26, 28, 6, "#C98B4F")}${kotak(-13, -16, 26, 26, 6, warna)}${t}</g>`;
const H = { C: lin("M6 -9Q-6 -12 -6 -3Q-6 5 6 2", 4), A: lin("M-6 4L0 -10L6 4M-4 -1H4", 4), T: lin("M-6 -10H6M0 -10V4", 4), S: lin("M5 -9Q-5 -13 -5 -6Q-3 -3 2 -2Q7 1 2 4Q-3 5 -6 2", 4) };
export const CARA_KATA = [
  dataUrl({ w: 150, h: 100, isi: `<rect width="150" height="100" rx="16" fill="#3C7657"/>` + ubin(28, 70, H.S) + ubin(60, 74, H.A) + ubin(92, 70, H.T) + ubin(124, 74, H.C) + kotak(26, 12, 98, 34, 8, C.susu) + `<g transform="translate(50 32) scale(.95)">${H.C}</g><g transform="translate(75 32) scale(.95)">${H.A}</g><g transform="translate(100 32) scale(.95)">${H.T}</g>` + lin("M60 58L52 48M92 54L99 48", 4, C.kunyit) }),
  dataUrl({ w: 150, h: 100, isi: `<rect width="150" height="100" rx="16" fill="#274C5E"/>` + [[16, 74, 1], [44, 60, 2], [78, 42, 3]].map(([x, y, n]) => Array.from({ length: n! }, (_, i) => kotak(x! + i * 11, y!, 10, 12, 3, C.susu)).join("")).join("") + bentuk("M106 14l7 15l17 2l-12 12l3 16l-15 -8l-15 8l3 -16l-12 -12l17 -2z", C.kunyit) + lin("M20 92H130", 5, C.krem) }),
  dataUrl({ w: 150, h: 100, isi: `<rect width="150" height="100" rx="16" fill="#3C7657"/>` + ubin(38, 46, H.A, C.kunyit, -6) + ubin(75, 40, H.S, "#CBE7F0") + ubin(112, 46, H.T, C.mint, 6) + lin("M22 78q10 -8 20 0t20 0t20 0t20 0t20 0", 5, "#CBE7F0") + oval(75, 40, 0.1, 0.1, "none", false) + `<g opacity="0" ${garis}/>` }),
];
