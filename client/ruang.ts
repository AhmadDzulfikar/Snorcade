import type { Profile } from "../shared/look";
import type { AlasanTolak } from "../shared/protocol";
import { setMuted } from "./audio";
import { Kendali } from "./lobby/kendali";
import { Net } from "./net/net";
import { bacaMuted, idRahasia, simpanMuted } from "./simpanan";
import { h } from "./ui/dom";
import { Hud } from "./ui/hud";

/** Satu kunjungan ke room: jaringan, lobby, dan HUD. */
export async function bukaRuang(o: { app: HTMLElement; room: string; profil: Profile; onSelesai: (alasan?: AlasanTolak) => void }) {
  const { Lobby, mulaiPhaser } = await import("./lobby/lobby");
  await Promise.all([document.fonts.load('20px "Lilita One"'), document.fonts.load('16px "Nunito"')]).catch(() => {});

  const kanvas = h("div", { class: "kanvas" });
  const kendali = new Kendali();
  const net = new Net(o.room, idRahasia(), () => o.profil, (s, alasan) => {
    hud.setStatus(s);
    if (s === "berhenti") { bereskan(); o.onSelesai(alasan); }
  });
  const hud = new Hud({
    muted: bacaMuted(),
    onMuted: (v) => { simpanMuted(v); setMuted(v); },
    onKeluar: () => net.berhenti(),
    ajakan: () => `Main bareng yuk! ${location.origin}/?room=${o.room}`,
  });
  const ruang = h("div", { class: "ruang" }, kanvas, kendali.el, hud.el);
  o.app.replaceChildren(ruang);
  const lobby = new Lobby({ parent: kanvas, net, kendali, tenang: matchMedia("(prefers-reduced-motion: reduce)").matches });
  const phaser = mulaiPhaser(lobby, kanvas);

  net.on("halo", (m) => {
    const lawan = m.pemain[m.kamu === 0 ? 1 : 0];
    lobby.sinkron(m.kamu, m.pemain);
    hud.setPasangan(lawan && { nama: lawan.profile.name, online: lawan.online });
  });
  net.on("pemain", (m) => {
    lobby.pasangan(m.p);
    hud.setPasangan(m.p && { nama: m.p.profile.name, online: m.p.online });
  });
  net.on("gerak", (m) => lobby.gerakPasangan(m));

  let debug: { el: HTMLElement; hancur: () => void } | null = null;
  // Alat bantu development. Build production membuang blok ini sepenuhnya.
  if (import.meta.env.DEV || import.meta.env.MODE === "uji") {
    const q = new URLSearchParams(location.search);
    net.lag = Number(q.get("lag")) || 0;
    if (q.get("debug") === "1") {
      debug = (await import("./ui/debug")).panelDebug(net);
      ruang.append(debug.el);
    }
    Object.assign(window, { __kd: { net, lobby } });
  }
  function bereskan() {
    debug?.hancur();
    kendali.hancur();
    phaser.hancur();
    ruang.remove();
  }
}
