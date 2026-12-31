import type { Rekaman } from "../../../shared/balap/bayangan";
import { INFO_JURUS, JURUS_PEMAIN } from "../../../shared/balap/jurus";
import { bacaBawaan, bacaOpsi, gabungBawaan, gabungPilihanBalap, NAMA_TINGKAT, PETA, WARNA_KART } from "../../../shared/balap/lintasan";
import type { AksiPanggung, KeadaanTunggu } from "../../../shared/machines";
import { bentuk, C, dataUrl, type Gambar, garis, kotak, lin, oval } from "../../art/svg";
import { audio } from "../../audio";
import type { NamaSuara } from "../../audio/mix";
import { koin } from "../../art/karakter";
import { h } from "../../ui/dom";
import { GAMBAR_PETA } from "./gambar";
import { aturGhost, bacaGhost, bacaRekorLap, ghostNyala, namaGhost } from "./ghost";

const roda = (x: number, y = 40, r = 9) => oval(x, y, r, r, "#33414A") + oval(x, y, r * 0.45, r * 0.45, C.krem, false);
/** Tiga bentuk kart dari samping, hidungnya ke kanan. */
export const gambarKart = (n: number, w: string): Gambar => ({ w: 92, h: 54, isi: [
  lin("M22 30V12H44", 4) + bentuk("M12 38V28Q14 22 26 22H44L54 26Q76 22 82 38z", w) + kotak(28, 18, 16, 10, 4, "#6B4832") + oval(80, 30, 4, 4, "#FFF6D0") + roda(24) + roda(70, 41, 8),
  lin("M20 30V10M56 30V10", 3.500) + kotak(14, 5, 48, 8, 3, C.krem) + `<path d="M18 13l4 6l4 -6l4 6l4 -6l4 6l4 -6l4 6l4 -6l4 6l4 -6" fill="${C.tomat}" ${garis}/>` + bentuk("M12 39V26H56L64 20Q80 20 82 39z", w) + oval(79, 28, 5, 5, "#FFF6D0") + roda(26) + roda(72, 41, 8),
  bentuk("M10 20H82Q82 42 62 42H30Q10 42 10 20z", w) + kotak(6, 15, 80, 8, 4, "#FFFDF6") + oval(24, 12, 7, 7, "#F4FBFF") + oval(37, 10, 8, 8, "#FFFFFF") + oval(50, 13, 6, 6, "#F4FBFF") + oval(74, 9, 7, 6, "#FFD84D") + bentuk("M80 8l8 2l-8 3z", "#F08A3C") + roda(28, 43, 8) + roda(64, 43, 8),
][n]! });

const samar = (isi: string, o: number) => `<g opacity="${o}">${isi}</g>`;
const mini = (w: string) => `<g transform="scale(.5)">${gambarKart(0, w).isi}</g>`;
const gerak = (isi: string, jalur: string, lama: string) => `<g>${isi}<animateTransform attributeName="transform" type="translate" values="${jalur}" dur="${lama}" repeatCount="indefinite"/></g>`;
/** Gambar tiap jurus. Yang bergerak hanya dipakai saat disentuh kursor. */
export function gambarJurus(j: (typeof JURUS_PEMAIN)[number], jalan: boolean): Gambar {
  const g = (isi: string, jalur: string, lama = "1.6s") => (jalan ? gerak(isi, jalur, lama) : `<g transform="translate(${jalur.split(";")[0]})">${isi}</g>`);
  const isi = {
    telolet: g(mini(C.tomat), "32 20;32 18;32 20") + [14, 24, 34].map((r, i) => `<path d="M${78 + i * 8} ${32 - r * 0.6}Q${84 + i * 10} 32 ${78 + i * 8} ${32 + r * 0.6}" fill="none" stroke="${C.kunyit}" stroke-width="5" stroke-linecap="round">${jalan ? `<animate attributeName="opacity" values="0;1;0" dur="0.8s" begin="${i * 0.16}s" repeatCount="indefinite"/>` : ""}</path>`).join("") + (jalan ? gerak(mini(C.mint), "76 2;76 2;104 -8;104 -8", "1.6s") : ""),
    bajaj: `<path d="M8 54H52Q70 54 70 34V4" fill="none" stroke="#E9DDBF" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>` + (jalan ? `<g><g transform="translate(-22 -14)">${mini("#5FB597")}</g><animateMotion path="M12 54H52Q70 54 70 34V4" rotate="auto" dur="1.3s" repeatCount="indefinite"/></g>` : `<g transform="translate(34 24) rotate(-28)">${mini("#5FB597")}</g>`) + lin("M92 44q8 -4 8 -14M100 48q10 -6 10 -20", 4, C.kunyit),
    bekal: kotak(40, 28, 44, 28, 7, "#C9D3D8") + kotak(40, 16, 44, 14, 6, "#E3E9EC") + lin("M50 16Q62 2 74 16", 5) + g(oval(0, 0, 9, 9, "#6FB56B") + oval(-3, -3, 2.500, 2.500, C.susu, false), "22 34;22 14;22 34") + g(bentuk("M-9 9L0 -10L9 9z", C.tomat), "102 34;102 12;102 34", "1.6s"),
    karpet: g(`<path d="M8 44Q30 34 56 44T104 42L100 54Q78 60 54 54T12 56z" fill="${C.karpet}" ${garis}/><path d="M20 47Q34 42 54 49T92 48" fill="none" stroke="${C.kunyit}" stroke-width="4"/><g transform="translate(34 18)">${mini(C.permen)}</g>`, "4 0;4 -7;4 0", "1.8s") + samar(lin("M4 20h14M0 30h10", 4, C.susu), 0.8),
  }[j];
  return { w: 124, h: 64, isi };
}

const waktu = (ms: number) => { const d = ms / 1000; const m = Math.floor(d / 60); return `${m}:${(d - m * 60).toFixed(1).padStart(4, "0")}`; };

/** Panel pilihan garasi: peta, lawan, Ghost, kart, warna, dan jurus. Semuanya muat tanpa digulir di laptop. */
export class PanelGarasi {
  readonly el = h("div", { class: "papanJepit papanGarasi" });
  private kertas = h("div", { class: "kertasPapan" });
  private kunci = "";
  private kini: KeadaanTunggu | null = null;
  private ghost = new Map<number, Rekaman | null>();
  constructor(private aksi: AksiPanggung) { this.el.append(h("i", { class: "jepit" }), this.kertas); }

  tampil(s: KeadaanTunggu) {
    this.kini = s;
    const { peta, tingkat, kejar, tanpaBot } = bacaOpsi(s.opsi);
    const milik = bacaBawaan(s.bawaan);
    const kunci = s.sesi.status === "countdown";
    const { ramai } = s;
    const berdua = ramai || (s.dia !== null && s.dia.online && !s.dia.solo && s.sesi.hadir[s.kursiDia] === true);
    /** Ramai-ramai, peta dan lawannya ditentukan orang pertama. Yang lain bisa mengusulkan peta. */
    const terkunci = kunci || !s.penentu;
    const penentu = s.penentu ? null : (s.orang.find((x) => x.kursi === s.sesi.pemilik)?.nama ?? null);
    const usul = [0, 1].map((p) => (ramai ? s.sesi.usul.flatMap((n, k) => { if (n === null || n % 2 !== p) return []; const o = k === s.kamu ? s.aku : s.orang.find((x) => x.kursi === k); return o ? [o] : []; }) : []));
    // Diperiksa sekali saja per peta, karena membaca rekaman tidak gratis.
    if (!this.ghost.has(peta)) this.ghost.set(peta, bacaGhost(peta));
    const g = this.ghost.get(peta)!;
    const sendiriLap = kejar && !berdua ? bacaRekorLap(peta) : null;
    const nyala = ghostNyala();
    const k = JSON.stringify([s.opsi, s.bawaan, kunci, berdua, nyala, g?.tgl, sendiriLap?.ms, ramai, penentu, usul.map((l) => l.map((o) => o.nama))]);
    if (k === this.kunci) return;
    this.kunci = k;
    const tekan = (f: () => void, bunyi: NamaSuara = "ui.tekan", variasi?: number) => () => { audio.emit(bunyi, { variasi }); f(); };
    const opsi = (p: number, t: number, bot = !tanpaBot) => this.aksi.onOpsi(gabungPilihanBalap(p, t, !bot));
    const tekanPeta = (p: number) => (s.penentu ? opsi(p, pilih) : this.aksi.onUsul(p));
    const pilih = kejar ? 3 : tingkat;
    const baris = (judul: string, ...isi: (Node | null)[]) => h("section", { class: "barisGarasi" }, h("h3", {}, judul), h("div", {}, ...isi.filter((x): x is Node => x !== null)));
    const ket = h("p", { class: "ketJurus" });
    const tulisKet = (j: (typeof JURUS_PEMAIN)[number]) => ket.replaceChildren(h("b", {}, `${INFO_JURUS[j].nama}: `), INFO_JURUS[j].ket);
    const jurusKini = JURUS_PEMAIN[milik.jurus]!;
    tulisKet(jurusKini);
    this.kertas.replaceChildren(
      h("section", {}, h("div", { class: "kartuPeta" }, ...PETA.map((p, i) => h("button", { "aria-label": p.nama, "aria-pressed": String(peta === i), disabled: kunci, title: penentu ? `Usulkan ke ${penentu}` : "", onclick: tekan(() => tekanPeta(i)) }, h("img", { src: GAMBAR_PETA[i]!, alt: "" }), usul[i]!.length ? h("i", { class: "usulPeta", "aria-label": `Diusulkan ${usul[i]!.map((o) => o.nama).join(", ")}` }, ...usul[i]!.map((o) => h("img", { src: dataUrl(koin(o.look), 1.5), alt: "" }))) : null, h("b", {}, p.nama), h("span", {}, p.ket))))),
      ramai ? baris("Bot lawan", h("div", { class: "saklar tiga" }, ...NAMA_TINGKAT.map((n, i) => h("button", { "aria-pressed": String(!tanpaBot && tingkat === i), disabled: terkunci || tanpaBot, title: penentu ? `Dipilih ${penentu}` : "", onclick: tekan(() => opsi(peta, i)) }, n))),
        h("button", { class: "isiBot", role: "switch", "aria-checked": String(!tanpaBot), disabled: terkunci, onclick: tekan(() => opsi(peta, pilih, tanpaBot)) }, h("i", {}), "Isi sisa dengan bot"))
      : baris("Bot lawan", h("div", { class: "saklar empat" }, ...[...NAMA_TINGKAT, "Kejar Waktu"].map((nama, i) => h("button", { "aria-pressed": String((berdua && kejar ? tingkat : pilih) === i), disabled: kunci || (i === 3 && berdua), title: i === 3 ? (berdua ? "Kejar Waktu cuma untuk main sendiri" : "Tanpa bot dan tanpa item, melawan lap terbaikmu") : "", onclick: tekan(() => opsi(peta, i)) }, nama)))),
      kejar && !berdua
        ? baris("Rekor", h("span", { class: "namaGhost" }, sendiriLap ? h("i", { class: "titikGhost" }) : null, sendiriLap ? h("b", {}, `Rekor ${sendiriLap.nama}`) : "Belum ada. Lap pertamamu langsung jadi rekor", sendiriLap ? ` ${waktu(sendiriLap.ms)}` : ""))
        : baris("Ghost", h("div", { class: `saklar dua${g ? "" : " mati"}`, role: "group", "aria-label": "Ghost" }, ...([[true, "Nyala"], [false, "Mati"]] as const).map(([v, nama]) => h("button", { "aria-pressed": String(g !== null && nyala === v), disabled: g === null, onclick: tekan(() => { aturGhost(v); if (this.kini) this.tampil(this.kini); }) }, nama))),
          h("span", { class: "namaGhost" }, ...(g ? [h("i", { class: "titikGhost" }), h("b", {}, namaGhost(g)), ` ${waktu(g.ms)}`] : ["Main sekali dulu, nanti Ghost-nya muncul"]))),
      baris("Kart", h("div", { class: "pilihKart" }, ...["Buggy", "Bemo", "Bak Mandi"].map((nama, i) => h("button", { "aria-label": nama, title: nama, "aria-pressed": String(milik.bentuk === i), disabled: kunci, onclick: tekan(() => this.aksi.onBawaan(gabungBawaan({ ...milik, bentuk: i })), "garasi.kart") }, h("img", { src: dataUrl(gambarKart(i, WARNA_KART[milik.warna]!)), alt: "" })))),
        h("div", { class: "warna" }, ...WARNA_KART.map((w, i) => { const b = h("button", { "aria-label": `Warna kart ${i + 1}`, "aria-pressed": String(milik.warna === i), disabled: kunci, onclick: tekan(() => this.aksi.onBawaan(gabungBawaan({ ...milik, warna: i })), "garasi.warna") }); b.style.backgroundColor = w; return b; }))),
      baris("Jurus", h("div", { class: "pilihJurus" }, ...JURUS_PEMAIN.map((j, i) => {
        const img = h("img", { src: dataUrl(gambarJurus(j, false)), alt: "" });
        const b = h("button", { "aria-label": INFO_JURUS[j].nama, "aria-pressed": String(milik.jurus === i), disabled: kunci, onclick: tekan(() => this.aksi.onBawaan(gabungBawaan({ ...milik, jurus: i })), "garasi.jurus", i) }, img);
        // Contoh pendeknya hanya bergerak selama disentuh kursor.
        b.addEventListener("pointerenter", () => { img.src = dataUrl(gambarJurus(j, true)); tulisKet(j); });
        b.addEventListener("pointerleave", () => { img.src = dataUrl(gambarJurus(j, false)); tulisKet(jurusKini); });
        return b;
      })), ket),
    );
  }
}
