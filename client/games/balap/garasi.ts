import { audio } from "../../audio";
import { bacaBawaan, bacaOpsi, WARNA_KART } from "../../../shared/balap/lintasan";
import type { Look } from "../../../shared/look";
import { type BahanPanggung, type KeadaanTunggu, MESIN, type OrangTunggu, type PanggungTunggu } from "../../../shared/machines";
import { HEWAN } from "../../art/hewan";
import { lapisKarakter } from "../../art/karakter";
import { bentuk, C, dataUrl, type Gambar, garis, kotak, lin, oval } from "../../art/svg";
import { h } from "../../ui/dom";
import { rekor, tulisLap } from "./rekor";
import type { Garasi3D } from "./garasi3d";
import { PanelGarasi } from "./panelGarasi";
import { petakRamai } from "./petak";

const KURSI = MESIN.balap!.kapasitas;

/** Bagian dalam tempurung: dinding kepingan, lantai, dan perkakas. Semuanya gambar diam, dibuat sekali. */
const DINDING = "#8F5426";
const KEPING = "#9C5E2C";
const GARIS_KEPING = "#71401B";
const KAYU = "#C98A4B";
const KAYU_TUA = "#8A5A33";
const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const g = (x: number, y: number, isi: string, d = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${d}) scale(${s})">${isi}</g>`;

/** Satu ubin pola tempurung, bersambung di semua sisi. */
const kepingan = (): Gambar => {
  const [w, t] = [300, 260];
  const heks = (x: number, y: number) => `<path d="M${x - 88} ${y}L${x - 44} ${y - 118}H${x + 44}L${x + 88} ${y}L${x + 44} ${y + 118}H${x - 44}z" fill="${KEPING}" stroke="${GARIS_KEPING}" stroke-width="7" stroke-linejoin="round"/><path d="M${x - 54} ${y}L${x - 27} ${y - 72}H${x + 27}L${x + 54} ${y}L${x + 27} ${y + 72}H${x - 27}z" fill="none" stroke="${GARIS_KEPING}" stroke-width="5" stroke-linejoin="round" opacity=".45"/>`;
  return { w, h: t, isi: `<rect width="${w}" height="${t}" fill="${DINDING}"/>` + [[0, 0], [300, 0], [0, 260], [300, 260], [150, 130]].map(([x, y]) => heks(x!, y!)).join("") };
};
const lantai = (): Gambar => ({ w: 1600, h: 400, isi: `<rect width="1600" height="400" fill="#3A5563"/>` + Array.from({ length: 15 }, (_, i) => { const x = (i - 7) * 150; return `<path d="M${800 + x * 0.72} 0L${800 + x * 1.75} 400" stroke="#2F4754" stroke-width="5"/>`; }).join("") + [70, 165, 290].map((y) => `<path d="M0 ${y}H1600" stroke="#2F4754" stroke-width="5"/>`).join("") + `<path d="M0 3H1600" stroke="${C.tinta}" stroke-width="7"/><path d="M0 16H1600" stroke="${KAYU}" stroke-width="18"/><path d="M0 28H1600" stroke="${C.tinta}" stroke-width="5"/>` });

/** Pintu garasi. Pemandangan di baliknya mengikuti peta, dan kura-kuranya mengintip dari samping. */
function pintu(peta: number, lirik: number, merem: boolean): Gambar {
  const pantai = `<rect width="360" height="230" fill="#FFD3A3"/><circle cx="92" cy="66" r="26" fill="#FFF1C9"/><path d="M0 118H360V230H0z" fill="#3FB8AF"/>` + lin("M20 140q12 -9 24 0t24 0M150 134q12 -9 24 0t24 0M60 166q12 -9 24 0t24 0", 4, C.susu) + `<path d="M170 122Q196 84 238 90T330 118z" fill="#6FB56B" ${garis}/>` +
    lin("M236 94Q240 72 234 58", 9) + lin("M236 94Q240 72 234 58", 4, KAYU_TUA) + bentuk("M234 58q-26 -14 -34 6q20 -7 34 -6q14 -1 34 6q-8 -20 -34 -6z", "#3E9A63") + `<path d="M0 184Q120 156 360 190V230H0z" fill="#F4DDAE" ${garis}/>`;
  const arena = `<rect width="360" height="230" fill="#FBD9A6"/><path d="M-10 70Q180 -20 370 70V128H-10z" fill="#D98F2B" ${garis}/>` + samar(lin("M70 34L58 110M180 6V110M290 34L302 110", 6, "#8A5512"), 0.5) + [30, 74, 118, 162, 206, 250, 294, 338].map((x, i) => oval(x, 112, 11, 11, [C.tomat, C.mint, C.kunyit, C.permen][i % 4]!)).join("") +
    `<rect y="122" width="360" height="108" fill="${C.mint}"/><path d="M0 122H360" ${garis}/><path d="M150 122L60 230H300L212 122z" fill="${C.karpet}" ${garis}/>` + lin("M181 134v14M180 164v18M179 200v22", 6, C.krem);
  const k = HEWAN.kura;
  const mata = merem ? "" : k.pupil.map((p) => oval(p.x + lirik * 3.500, p.y, p.r, p.r, C.tinta, false) + oval(p.x + lirik * 3.500 - 2, p.y - 2.500, 2.200, 2.200, C.susu, false)).join("");
  // Hanya kepala dan helmnya yang dipakai, badannya ada di balik kusen.
  const kepala = `<clipPath id="kp"><ellipse cx="130" cy="184" rx="66" ry="64"/></clipPath><g clip-path="url(#kp)">${k.gambar(merem ? "tidur" : "bangun").isi}${mata}</g>`;
  return { w: 392, h: 262, isi: `<g transform="translate(16 26)"><clipPath id="pt"><path d="M0 236V34Q0 0 34 0H326Q360 0 360 34V236z"/></clipPath><g clip-path="url(#pt)">${peta === 0 ? pantai : arena}${g(66, 4, kepala, -4, 0.88)}` +
    [0, 1].map((i) => `<rect y="${i * 17}" width="360" height="17" fill="${i % 2 ? "#D9CDB2" : "#E9DDBF"}" ${garis}/>`).join("") + `</g><path d="M0 238V34Q0 0 34 0H326Q360 0 360 34V238" fill="none" stroke="${C.tinta}" stroke-width="24"/><path d="M0 240V34Q0 0 34 0H326Q360 0 360 34V240" fill="none" stroke="${C.kunyit}" stroke-width="14"/>` + samar(`<path d="M0 240V34Q0 0 34 0H326Q360 0 360 34V240" fill="none" stroke="${C.tinta}" stroke-width="14" stroke-dasharray="16 22"/>`, 0.8) + `</g>` };
}
const lampu = (): Gambar => ({ w: 150, h: 150, isi: lin("M75 0V84", 5) + bentuk("M54 84H96L116 124H34z", C.tomat) + kotak(64, 72, 22, 14, 5, C.kunyit) + `<ellipse cx="75" cy="125" rx="42" ry="9" fill="#FFF1C9" ${garis}/>` });
const rak = (): Gambar => ({ w: 230, h: 170, isi: kotak(6, 6, 218, 112, 12, "#5E7C86") + samar(Array.from({ length: 24 }, (_, i) => `<circle cx="${26 + (i % 8) * 26}" cy="${28 + Math.floor(i / 8) * 34}" r="3" fill="${C.tinta}"/>`).join(""), 0.45) +
  // Kunci pas, obeng, tang, dan palu.
  g(44, 62, bentuk("M-6 -34a16 16 0 1 0 12 0v14h-12zM-6 -8H6V44H-6z", "#C9D3D8"), 0, 0.94) + g(88, 60, kotak(-8, -40, 16, 36, 7, C.tomat) + kotak(-3.500, -4, 7, 44, 2, "#C9D3D8")) + g(134, 62, kotak(-6, -20, 12, 62, 5, KAYU) + bentuk("M-24 -40H18Q26 -40 26 -30V-20H-24z", "#8FA1A9")) + g(184, 62, lin("M-9 42Q-14 8 0 -6Q14 8 9 42", 13) + lin("M-9 42Q-14 8 0 -6Q14 8 9 42", 5, C.kunyit) + bentuk("M-10 -4L-7 -36L0 -28L7 -36L10 -4z", "#C9D3D8")) +
  kotak(0, 136, 230, 18, 5, KAYU) + kotak(22, 116, 34, 22, 5, C.mint) + kotak(62, 108, 26, 30, 5, C.kunyit) + bentuk("M150 138V118Q150 108 162 108H182Q194 108 194 118V138z", C.tomat) + lin("M160 108V100H184V108", 4) + lin("M160 124h24", 4, C.krem) });
const ban = (n: number): Gambar => {
  const satu = (y: number, dx: number) => bentuk(`M${20 + dx} ${y}V${y - 26}A56 18 0 0 1 ${132 + dx} ${y - 26}V${y}A56 18 0 0 1 ${20 + dx} ${y}z`, "#33414A") + oval(76 + dx, y - 26, 56, 18, "#46565F") + oval(76 + dx, y - 26, 31, 9.500, "#1C2A33") + samar([-38, -13, 13, 38].map((x) => lin(`M${76 + dx + x} ${y - 5 - Math.abs(x) * 0.1}v14`, 5)).join(""), 0.8);
  return { w: 156, h: 40 + n * 28, isi: `<ellipse cx="78" cy="${28 + n * 28}" rx="70" ry="10" fill="${C.tinta}" opacity=".3"/>` + Array.from({ length: n }, (_, i) => satu(18 + (n - i) * 28 - 6, [0, -5, 4, -2][i % 4]!)).join("") };
};

/** Kart gambar biasa. Tampil selagi model 3D-nya dimuat, atau kalau laptopnya tidak bisa menggambar 3D. */
function kart2D(look: Look | null, warna: string): Gambar {
  const roda = (x: number) => kotak(x - 17, 150, 34, 56, 13, "#33414A") + kotak(x - 8, 162, 16, 32, 6, C.krem);
  const isi = look
    ? `<clipPath id="bdn"><rect x="0" y="-60" width="240" height="200"/></clipPath><g clip-path="url(#bdn)"><g transform="translate(48 4) scale(1.2)">${lapisKarakter(look, "depan", { tangan: [[-4, 26], [4, 26]] })}</g></g>` + roda(42) + roda(198) +
      bentuk("M52 186Q46 128 76 122H164Q194 128 188 186Q120 206 52 186z", warna) + samar(`<path d="M106 122H134L138 194Q120 196 102 194z" fill="${C.susu}"/>`, 0.75) + oval(76, 156, 13, 13, "#FFF6D0") + oval(164, 156, 13, 13, "#FFF6D0") + kotak(66, 186, 108, 15, 7, "#F4E6CF")
    : bentuk("M30 206C24 110 62 62 120 62S216 110 210 206q-15 12 -30 0q-15 12 -30 0q-15 12 -30 0q-15 12 -30 0q-15 12 -30 0q-15 12 -30 0z", C.mint) + samar(lin("M78 88Q60 140 64 196M120 74V200M162 88Q180 140 176 196", 8, "#5FA98A"), 0.8);
  return { w: 240, h: 290, isi: `<g transform="translate(0 30)">${oval(120, 226, 112, 30, "#22424F")}${oval(120, 212, 104, 27, "#35607A")}${oval(120, 206, 94, 22, "#3E6B7C")}<g transform="translate(0 6)">${isi}</g></g>` };
}

export function garasi(o: BahanPanggung): PanggungTunggu {
  const dinding = h("div", { class: "dindingGarasi" });
  dinding.style.backgroundImage = `url("${dataUrl(kepingan())}")`;
  const alas = h("div", { class: "lantaiGarasi" });
  alas.style.backgroundImage = `url("${dataUrl(lantai()).replace("viewBox", "preserveAspectRatio%3D%22none%22%20viewBox")}")`;
  const img = (kelas: string, x: Gambar) => h("img", { class: kelas, src: dataUrl(x), alt: "" });
  const pintuEl = h("img", { class: "pintuGarasi", alt: "" });
  const catatan = h("div", { class: "papanCatatan" });
  const kartEl = Array.from({ length: KURSI }, () => h("img", { class: "kart2d", alt: "" }));
  /** Label tiap podium saat ramai-ramai. Berdua, labelnya milik ruang tunggu. */
  const nama = petakRamai(KURSI).map((p, i) => {
    const x = { el: h("div", { class: `namaRamai${i ? "" : " kita"}` }), nama: h("b", {}), ket: h("span", {}) };
    x.el.append(x.nama, x.ket);
    Object.assign(x.el.style, { left: `${(p.x + p.w / 2) * 100}%`, top: `${(p.y + p.h) * 100}%`, maxWidth: `${p.w * 96}%` });
    return x;
  });
  petakRamai(KURSI).forEach((p, i) => { const s = kartEl[i]!.style; s.setProperty("--x", `${(p.x + p.w / 2) * 100}%`); s.setProperty("--y", `${p.y * 100 + 3}%`); s.setProperty("--t", `${p.h * 88}%`); });
  const barisNama = h("div", { class: "barisNama" }, ...nama.map((x) => x.el));
  const el = h("div", { class: "garasi" }, pintuEl, img("rakGarasi", rak()), catatan, img("lampuGarasi lampuKiri", lampu()), img("lampuGarasi lampuKanan", lampu()), h("i", { class: "sorotGarasi sorotKiri" }), h("i", { class: "sorotGarasi sorotKanan" }), img("banGarasi banKiri", ban(3)), img("banGarasi banKanan", ban(2)));
  const tempat3d = h("div", { class: "tempatKart" }, ...kartEl, barisNama);
  el.append(tempat3d);

  const panel = new PanelGarasi(o.aksi);
  let tiga: Garasi3D | null = null;
  let mati = false;
  let kini: KeadaanTunggu | null = null;
  let peta = -1;
  let lirik = 0;
  let merem = false;
  let kuncian = "";
  const warna: number[] = Array.from({ length: KURSI }, () => -1);
  const siap: boolean[] = Array.from({ length: KURSI }, () => false);
  let ramai = false;
  const timer = new Set<number>();
  const nanti = (f: () => void, ms: number) => { const id = window.setTimeout(() => { timer.delete(id); f(); }, ms); timer.add(id); };
  const lukisPintu = () => { const k = `${peta} ${lirik} ${merem}`; if (peta < 0 || k === kuncian) return; kuncian = k; pintuEl.src = dataUrl(pintu(peta, lirik, merem)); };
  const kedip = () => { merem = true; lukisPintu(); nanti(() => { merem = false; lukisPintu(); }, 150); nanti(kedip, 2600 + Math.random() * 4200); };
  if (!o.tenang) nanti(kedip, 2400);
  const lihatKe = (i: number) => { lirik = i ? 1 : -1; lukisPintu(); nanti(() => { lirik = 0; lukisPintu(); }, 1600); };

  // Kode balapannya memang sudah diunduh di sini, jadi modelnya hampir selalu langsung ada.
  import("./garasi3d").then((m) => {
    if (mati) return;
    try { tiga = new m.Garasi3D(tempat3d, o.tenang, KURSI, (y) => el.style.setProperty("--slot", `${y.toFixed(1)}px`)); } catch { return; /* tanpa WebGL: gambar 2D-nya yang dipakai */ }
    el.classList.add("tiga");
    audio.emit("garasi.pintu");
    if (kini) { tiga.tata(ramai); isi(kini); }
    if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __garasi: { warna, tiga } });
  }).catch(() => {});

  /** Siapa di petak mana. Petak pertama selalu kita, dan yang lain tetap di tempatnya walau ada yang pergi. */
  function susun(s: KeadaanTunggu): { kursi: number; p: OrangTunggu | null }[] {
    if (!s.ramai) return [{ kursi: s.kamu, p: s.aku }, { kursi: s.kursiDia, p: s.dia !== null && s.dia.online && !s.dia.solo && s.kursiDia >= 0 ? s.dia : null }];
    return [{ kursi: s.kamu, p: s.aku }, ...Array.from({ length: KURSI }, (_, k) => k).filter((k) => k !== s.kamu).map((kursi) => ({ kursi, p: s.orang.find((x) => x.kursi === kursi) ?? null }))];
  }
  function isi(s: KeadaanTunggu) {
    susun(s).forEach(({ kursi, p }, i) => {
      // Pasangan yang masih di lobby belum punya warna, jadi kart-nya tetap ditutup kain.
      const milik = bacaBawaan(i === 0 ? s.bawaan : (s.sesi.bawaan[kursi] ?? 0));
      const c = p ? milik.warna : -1;
      if (warna[i] !== c && warna[i] !== -1 && c !== -1) lihatKe(ramai ? Number((i - 1) / (KURSI - 1) > 0.5) : i);
      warna[i] = c;
      if (tiga) tiga.atur(i, p ? { look: p.look, warna: WARNA_KART[c] ?? WARNA_KART[0], bentuk: milik.bentuk } : null);
      else kartEl[i]!.src = p || !ramai ? dataUrl(kart2D(p ? p.look : null, WARNA_KART[c] ?? WARNA_KART[0])) : "";
      const masuk = kursi >= 0 && s.sesi.siap[kursi] === true;
      if (masuk && !siap[i]) tiga?.senang(i);
      siap[i] = masuk;
      if (!ramai) return;
      const x = nama[i]!;
      x.nama.textContent = p?.nama ?? "Kosong";
      x.ket.textContent = !p ? "" : !p.online ? "Lagi hilang" : p.solo ? "Main sendiri" : masuk ? "Siap!" : s.sesi.ikut[kursi] ? "Lagi balapan" : "Milih kart";
      x.el.dataset.keadaan = !p ? "kosong" : masuk ? "siap" : "ada";
    });
  }
  return {
    latar: h("div", { class: "latarGarasi" }, dinding, alas), el, panel: panel.el,
    tampil(s) {
      kini = s;
      const p = bacaOpsi(s.opsi).peta;
      if (p !== peta) { peta = p; lukisPintu(); }
      const r = rekor(p);
      catatan.replaceChildren(h("small", {}, "Rekor kita"), h("b", {}, r ? tulisLap(r.ms) : "-:--,--"), h("span", {}, r ? r.nama : "Belum ada. Kejar!"));
      if (s.ramai !== ramai) { ramai = s.ramai; el.classList.toggle("ramai", ramai); warna.fill(-1); siap.fill(false); tiga?.tata(ramai); }
      isi(s);
      panel.tampil(s);
    },
    tutup() { mati = true; for (const id of timer) clearTimeout(id); tiga?.tutup(); tiga = null; },
  };
}
