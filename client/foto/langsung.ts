import type { Profile } from "../../shared/look";
import type { AlasanTolak } from "../../shared/protocol";
import { TEKS_BOOTH_PENUH } from "../../shared/foto";
import { Warga } from "../warga";
import { dinding } from "../dinding";
import { Net } from "../net/net";
import { idRahasia } from "../simpanan";
import { h } from "../ui/dom";
import { Photobooth } from "./index";

/** Photobooth dibuka langsung dari link ajakan, atau setelah refresh. Lobby tidak ikut dimuat. */
export function bukaLangsung(o: { app: HTMLElement; room: string; profil: Profile; keLobby: (kabar?: string) => void; onPindah: (room: string) => void; onBerhenti: (a?: AlasanTolak) => void }) {
  let booth: Photobooth | null = null;
  let selesai = false;
  /** Alasan balik ke lobby, kalau kursinya habis. */ let penuh: string | undefined;
  const ruang = h("div", { class: "ruang diMesin" }, h("div", { class: "tungguLobby" }, h("h2", {}, "Kuda nilnya lagi mangap...")));
  o.app.replaceChildren(ruang);
  const net = new Net(o.room, idRahasia(), () => o.profil, (s, alasan) => { if (s === "berhenti" && !selesai) { selesai = true; booth?.tutup(); ruang.remove(); o.onBerhenti(alasan); } });
  const warga = new Warga(net);
  net.on("halo", () => {
    if (booth || selesai) return;
    ruang.replaceChildren();
    booth = new Photobooth({
      induk: ruang, net, room: o.room, kamu: () => warga.kursi("foto"), profil: () => o.profil, teman: () => warga.diMesin("foto"), pid: (k) => warga.sesi.get("foto")?.pemain[k] ?? warga.kamu, dia: () => warga.lawan("foto"), dua: true, tenang: matchMedia("(prefers-reduced-motion: reduce)").matches, onPindah: o.onPindah, onPajang: (id, g) => dinding.pajang(id, g),
      // Balik ke lobby di room yang sama. Koneksinya dibuat ulang oleh lobby, dengan tempat yang sama.
      onTutup: () => { if (selesai) return; selesai = true; net.lepaskan(); ruang.remove(); o.keLobby(penuh); },
    });
  });
  void dinding.muat();
  net.on("turun", (m) => dinding.turunkan(m.id));
  net.on("mesinPenuh", (m) => { if (m.id !== "foto") return; penuh = TEKS_BOOTH_PENUH; booth?.tutup(); });
  if (import.meta.env.DEV || import.meta.env.MODE === "uji") { net.lag = Number(new URLSearchParams(location.search).get("lag")) || 0; Object.assign(window, { __kd: { net } }); }
}
