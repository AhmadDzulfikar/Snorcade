import type { Profile } from "../../shared/look";
import type { AlasanTolak, PemainPublik, SlotId } from "../../shared/protocol";
import { dinding } from "../dinding";
import { Net } from "../net/net";
import { idRahasia } from "../simpanan";
import { h } from "../ui/dom";
import { type OrangFoto, Photobooth } from "./index";

/** Photobooth dibuka langsung dari link ajakan, atau setelah refresh. Lobby tidak ikut dimuat. */
export function bukaLangsung(o: { app: HTMLElement; room: string; profil: Profile; keLobby: () => void; onPindah: (room: string) => void; onBerhenti: (a?: AlasanTolak) => void }) {
  let kamu: SlotId = 0;
  let dia: OrangFoto | null = null;
  let booth: Photobooth | null = null;
  let selesai = false;
  const ruang = h("div", { class: "ruang diMesin" }, h("div", { class: "tungguLobby" }, h("h2", {}, "Kuda nilnya lagi mangap...")));
  o.app.replaceChildren(ruang);
  const net = new Net(o.room, idRahasia(), () => o.profil, (s, alasan) => { if (s === "berhenti" && !selesai) { selesai = true; booth?.tutup(); ruang.remove(); o.onBerhenti(alasan); } });
  const terima = (p: PemainPublik | null) => { dia = p && { nama: p.profile.name, look: p.profile.look, online: p.online, mesin: p.mesin, solo: p.solo }; };
  net.on("halo", (m) => {
    kamu = m.kamu;
    terima(m.pemain[kamu === 0 ? 1 : 0]);
    if (booth || selesai) return;
    ruang.replaceChildren();
    booth = new Photobooth({
      induk: ruang, net, room: o.room, kamu: () => kamu, profil: () => o.profil, dia: () => dia, dua: true, tenang: matchMedia("(prefers-reduced-motion: reduce)").matches, onPindah: o.onPindah, onPajang: (id, g) => dinding.pajang(id, g),
      // Balik ke lobby di room yang sama. Koneksinya dibuat ulang oleh lobby, dengan tempat yang sama.
      onTutup: () => { if (selesai) return; selesai = true; net.lepaskan(); ruang.remove(); o.keLobby(); },
    });
  });
  net.on("pemain", (m) => terima(m.p));
  void dinding.muat();
  net.on("turun", (m) => dinding.turunkan(m.id));
  net.on("mesin", (m) => { if (m.slot !== kamu && dia) { dia.mesin = m.id; dia.solo = m.solo; } });
  if (import.meta.env.DEV || import.meta.env.MODE === "uji") { net.lag = Number(new URLSearchParams(location.search).get("lag")) || 0; Object.assign(window, { __kd: { net } }); }
}
