import { NAMA_TANGAN, type StatusFoto, type Tangan } from "../../../shared/foto";
import type { SlotId } from "../../../shared/protocol";
import { C, dataUrl, lin } from "../../art/svg";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import { b, g } from "../seni/alat";
import { nilKecil } from "../seni/mulut";
import { gambarSuit, KULIT } from "../seni/tangan";
import { kepala, klik, type Layar, tombol } from "./umum";

const WARNA = [[KULIT, "#C93A24"], ["#C98B62", "#5FAE8E"]] as const;
const wasit = () => dataUrl({ w: 200, h: 200, isi: nilKecil(100, 74, 1.1, { mata: "buka" }) + g(b("M-15 -7L0 0L-15 9zM15 -7L0 0L15 9z", C.tomat, C.tinta, 4), 100, 122) + g(lin("M0 0l22 -10", 7) + lin("M0 0l22 -10", 3, C.kunyit), 148, 110) }, 2);
export interface LayarSuit extends Layar { terapkan: (s: NonNullable<StatusFoto["suit"]>) => void }

/** Batu, gunting, kertas. Pilihan lawan baru datang dari server setelah dua-duanya memilih. */
export function layarSuit(o: { kamu: SlotId; nama: [string, string]; pilih: (t: Tangan) => void; terserah: () => void }): LayarSuit {
  const gbr = [0, 1].map(() => h("img", { alt: "", draggable: "false" }));
  const sisi = [0, 1].map((i) => h("div", { class: `sisiSuit ${i ? "sisiB" : "sisiA"}` }, gbr[i]!, h("b", { class: "namaSuit" }, o.nama[i]!)));
  const kata = h("p", { class: "kataWasit", role: "status" });
  const arena = h("div", { class: "arenaSuit kocok" }, sisi[0]!, h("div", { class: "wasitSuit" }, kata, h("img", { src: wasit(), alt: "" })), sisi[1]!);
  const tahu = (i: 0 | 1, t: Tangan) => { gbr[i]!.src = dataUrl(gambarSuit(t, ...WARNA[i]), 2); };
  let ronde = 0;
  let dibuka = 0;
  let punyaku: Tangan | null = null;
  let jam = 0;
  const kartu = ([0, 1, 2] as Tangan[]).map((t) => h("button", { "aria-pressed": "false", onclick: () => { if (punyaku !== null) return; klik(); punyaku = t; kartu.forEach((k, i) => { k.setAttribute("aria-pressed", String(i === t)); k.disabled = true; }); terserah.disabled = true; audio.emit("foto.suit"); o.pilih(t); } }, h("img", { src: dataUrl(gambarSuit(t, ...WARNA[o.kamu]), 1.5), alt: "" }), NAMA_TANGAN[t]));
  const terserah = tombol("Terserah kamu", o.terserah, false, "kecil");
  const lain: SlotId = o.kamu === 0 ? 1 : 0;
  const mulaiRonde = (n: number, sudah: [boolean, boolean]) => {
    if (n !== ronde) { ronde = n; punyaku = null; tahu(0, 0); tahu(1, 0); arena.classList.add("kocok"); arena.classList.remove("buka"); for (const k of kartu) { k.disabled = false; k.setAttribute("aria-pressed", "false"); } terserah.disabled = false; }
    if (sudah[o.kamu]) { for (const k of kartu) k.disabled = true; terserah.disabled = true; }
    kata.textContent = sudah[o.kamu] ? `Nunggu ${o.nama[lain]}...` : sudah[lain] ? `${o.nama[lain]} sudah siap. Giliranmu!` : n > 1 ? "Seri! Ulang lagi." : "Pilihannya beda. Suit dulu!";
  };
  return {
    el: h("section", { class: "halamanFoto" }, kepala("Suit!", null), h("div", { class: "tengahFoto" }, arena, h("div", { class: "pilihanSuit" }, ...kartu), terserah)),
    terapkan: (s) => {
      const l = s.lalu;
      if (l && l.ronde > dibuka) {
        dibuka = l.ronde;
        clearTimeout(jam);
        tahu(0, l.tangan[0]);
        tahu(1, l.tangan[1]);
        arena.classList.remove("kocok");
        arena.classList.add("buka");
        sisi.forEach((e, i) => e.classList.toggle("menang", l.menang === i));
        for (const k of kartu) k.disabled = true;
        terserah.disabled = true;
        kata.textContent = l.menang === null ? `Sama-sama ${NAMA_TANGAN[l.tangan[0]].toLowerCase()}!` : `${o.nama[l.menang]} menang! Dapat frame-nya. ${o.nama[l.menang === 0 ? 1 : 0]} dapat latarnya.`;
        audio.emit(l.menang === null ? "lobby.boing" : "foto.menang");
        // Seri: beri waktu melihat, lalu ronde baru.
        if (l.menang === null) jam = window.setTimeout(() => mulaiRonde(s.ronde, s.sudah), 1700);
        return;
      }
      if (l && l.menang !== null) return;
      if (arena.classList.contains("buka")) { clearTimeout(jam); jam = window.setTimeout(() => mulaiRonde(s.ronde, s.sudah), 900); return; }
      mulaiRonde(s.ronde, s.sudah);
    },
    tutup: () => clearTimeout(jam),
  };
}
