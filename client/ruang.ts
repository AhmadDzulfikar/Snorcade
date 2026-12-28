import { MESIN } from "../shared/machines";
import type { Profile } from "../shared/look";
import type { AlasanTolak, Gandengan, PemainPublik, Skor, SlotId } from "../shared/protocol";
import type { Objek } from "../shared/world";
import { aturMusik, setMuted, suara } from "./audio";
import { Kendali } from "./lobby/kendali";
import { Net } from "./net/net";
import { bacaMuted, bacaMusik, idRahasia, simpanMuted, simpanMusik, simpanProfil } from "./simpanan";
import { DAFTAR } from "./games/daftar";
import { Pengelola } from "./mesin/pengelola";
import type { OrangTunggu } from "./mesin/ruangTunggu";
import { h } from "./ui/dom";
import { editorKarakter } from "./ui/editor";
import { Hud, salinTeks } from "./ui/hud";
import { bukaPanel } from "./ui/panel";

const LABEL: Record<Objek["jenis"], string> = { mesin: "Main", kain: "Intip", sofa: "Duduk", minuman: "Minum", cermin: "Ngaca", skor: "Skor", foto: "Lihat" };
const INTIP = ["Ssst, masih tidur", "Kainnya gerak-gerak!", "Kayaknya dia mimpi"];

/** Satu kunjungan ke room: jaringan, lobby, dan HUD. */
export async function bukaRuang(o: { app: HTMLElement; room: string; profil: Profile; onSelesai: (alasan?: AlasanTolak) => void }) {
  const { Lobby, mulaiPhaser } = await import("./lobby/lobby");
  await Promise.all([document.fonts.load('20px "Lilita One"'), document.fonts.load('16px "Nunito"')]).catch(() => {});

  let profil = o.profil;
  let kamu: SlotId = 0;
  let namaDia = "Dia";
  let skor: Skor = { menang: [0, 0], main: 0, lapCepat: null };
  let dia: (OrangTunggu & { mesin: string | null }) | null = null;
  let mesin: Pengelola | null = null;
  let gandengan: Gandengan = { ajakan: null, penuntun: null };
  let dekatPasangan = false;
  let objek: Objek | null = null;
  let tutupPanel: (() => void) | null = null;
  const putus = new AbortController();

  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kanvas = h("div", { class: "kanvas" });
  const kendali = new Kendali();
  const net = new Net(o.room, idRahasia(), () => profil, (s, alasan) => {
    hud.setStatus(s);
    if (s === "berhenti") { bereskan(); o.onSelesai(alasan); }
  });
  const emote = (n: number) => { lobby.aku?.emote(n); suara.emote[n]?.(); net.kirim({ t: "emote", n }); };
  const hud = new Hud({
    muted: bacaMuted(), musik: bacaMusik(),
    onMuted: (v) => { simpanMuted(v); setMuted(v); },
    onMusik: (v) => { simpanMusik(v); aturMusik(v); },
    onKeluar: () => net.berhenti(),
    onBaju: wardrobe, onAksi: aksi, onEmote: emote,
    onGandeng: (a) => net.kirim({ t: "gandeng", aksi: a }),
    ajakan,
  });
  function ajakan() { return `Main bareng yuk! ${location.origin}/?room=${o.room}`; }
  const ruang = h("div", { class: "ruang" }, kanvas, kendali.el, hud.el);
  const tunggu = h("div", { class: "tungguLobby" }, h("h2", {}, "Bangunin hewannya..."));
  ruang.append(tunggu);
  o.app.replaceChildren(ruang);
  const lobby = new Lobby({
    net, kendali, tenang,
    onSiap: () => tunggu.remove(),
    onObjek: (x) => { objek = x; perbaruiAksi(); },
    onDekatPasangan: (v) => { dekatPasangan = v; perbaruiGandeng(); },
  });
  const phaser = mulaiPhaser(lobby, kanvas);
  aturMusik(bacaMusik());

  function perbaruiAksi() {
    const duduk = objek?.jenis === "sofa" && lobby.kursi[kamu] !== null;
    hud.setAksi(objek && (duduk ? "Berdiri" : MESIN[objek.id]?.siap === false ? "Segera buka" : LABEL[objek.jenis]));
  }
  function perbaruiGandeng() {
    const { ajakan, penuntun } = gandengan;
    hud.setDiajak(ajakan !== null && ajakan !== kamu ? namaDia : null);
    hud.setGandeng(penuntun !== null ? "lepas" : ajakan === kamu ? "menunggu" : dekatPasangan && ajakan === null ? "ajak" : null);
  }
  function panel(judul: string, isi: Node[]) {
    kendali.aktif = false;
    kendali.lepas();
    tutupPanel = bukaPanel(ruang, judul, isi, () => { kendali.aktif = mesin === null; tutupPanel = null; });
  }
  function bukaMesin(id: string) {
    const def = DAFTAR[id];
    if (!def || mesin) return;
    kendali.aktif = false;
    kendali.lepas();
    ruang.classList.add("diMesin");
    mesin = new Pengelola({
      induk: ruang, net, def, tenang, kamu: () => kamu, profil: () => profil, dia: () => dia, ajak: () => salinTeks(ajakan()), muted: bacaMuted,
      onBaju: wardrobe,
      onMain: (v) => { lobby.tidur(v); aturMusik(!v && bacaMusik()); },
      onTutup: () => { mesin = null; ruang.classList.remove("diMesin"); kendali.aktif = true; },
    });
  }
  function terimaDia(p: PemainPublik | null) {
    dia = p && { nama: p.profile.name, look: p.profile.look, online: p.online, solo: p.solo, mesin: p.mesin };
    if (p) namaDia = p.profile.name;
    mesin?.gambar();
  }
  // Kalau pasangan menunggu di sebuah mesin, tunjukkan arahnya.
  const penunjuk = setInterval(() => {
    const id = dia?.online && !dia.solo && !mesin ? dia.mesin : null;
    const p = id ? lobby.posisiMesin(id) : null;
    hud.tunjuk(p && id ? `${namaDia} nunggu di ${MESIN[id]!.name}` : null, p?.x, p?.y);
  }, 120);
  function wardrobe() {
    if (tutupPanel || mesin?.sedangMain()) return;
    mesin?.tarikKoin();
    panel("Ganti baju", [editorKarakter({
      awal: profil, tombol: "Simpan", onBatal: () => tutupPanel?.(),
      onSelesai: (p) => { profil = p; simpanProfil(p); net.kirim({ t: "profil", profile: p }); lobby.profilSendiri(p); tutupPanel?.(); lobby.aku?.jingkrak(); mesin?.gambar(); },
    })]);
  }
  function aksi() {
    if (!objek || tutupPanel || mesin) return;
    switch (objek.jenis) {
      case "mesin":
        lobby.mesin.get(objek.id)?.jingkrak();
        suara[MESIN[objek.id]!.animal as "katak"]();
        return bukaMesin(objek.id);
      case "kain":
        lobby.mesin.get(objek.id)?.jingkrak();
        suara.boing();
        return hud.beritahu(INTIP[Math.floor(Math.random() * INTIP.length)]!);
      case "sofa": {
        const k = lobby.kursi[kamu] === null ? lobby.kursiKosong() : null;
        return net.kirim({ t: "duduk", kursi: k });
      }
      case "minuman":
        suara.minum();
        return net.kirim({ t: "minum" });
      case "skor":
        return panel("Papan skor", [h("div", { class: "skor" },
          h("div", {}, h("b", {}, String(skor.menang[kamu])), `${profil.name} menang`),
          h("div", {}, h("b", {}, String(skor.menang[kamu === 0 ? 1 : 0])), `${namaDia} menang`)),
        h("p", { class: "rata" }, `Main bareng: ${skor.main} kali`),
        h("p", { class: "rata" }, skor.lapCepat ? `Lap tercepat: ${(skor.lapCepat.ms / 1000).toFixed(2).replace(".", ",")} detik, ${skor.lapCepat.nama}` : "Lap tercepat: belum ada")]);
      case "foto":
        return panel("Dinding foto", [h("p", { class: "rata" }, "Belum ada foto. Bingkainya sudah siap!")]);
      case "cermin":
        return wardrobe();
    }
  }
  addEventListener("keydown", (e) => {
    if (e.repeat || tutupPanel || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    if (mesin) { if (e.code === "KeyC") wardrobe(); return; }
    if (e.code === "KeyE" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement))) { e.preventDefault(); aksi(); }
    if (e.code === "KeyC") { e.preventDefault(); wardrobe(); }
    const n = "123456".indexOf(e.key);
    if (e.key.length === 1 && n >= 0) emote(n);
  }, { signal: putus.signal });

  net.on("halo", (m) => {
    kamu = m.kamu;
    skor = m.skor;
    gandengan = m.gandengan;
    const lawan = m.pemain[kamu === 0 ? 1 : 0];
    terimaDia(lawan);
    lobby.sinkron(m.kamu, m.pemain, m.gandengan);
    lobby.aturSkor(skor.menang);
    hud.setPasangan(lawan && { nama: lawan.profile.name, online: lawan.online });
    perbaruiGandeng();
    const tadi = m.pemain[kamu]!.mesin;
    if (mesin) { if (tadi === null) mesin.masuk(); else if (m.sesi) mesin.terima(m.sesi); }
    // Refresh di waiting room kembali ke waiting room. Balik ke tengah balapan menyusul di Tahap E.
    else if (tadi !== null) { if (m.sesi?.status === "playing" || m.sesi?.status === "countdown") net.kirim({ t: "mesin", id: null }); else bukaMesin(tadi); }
  });
  net.on("mesin", (m) => { if (m.slot !== kamu && dia) { dia.mesin = m.id; dia.solo = m.solo; mesin?.gambar(); } });
  net.on("skor", (m) => { skor = m.skor; lobby.aturSkor(skor.menang); });
  net.on("pemain", (m) => {
    terimaDia(m.p);
    lobby.pasangan(m.p);
    hud.setPasangan(m.p && { nama: m.p.profile.name, online: m.p.online });
  });
  net.on("gerak", (m) => lobby.gerakPasangan(m));
  net.on("emote", (m) => { lobby.dia?.emote(m.n); suara.emote[m.n]?.(); });
  net.on("minum", (m) => { const a = lobby.avatar(m.slot); if (a) a.minumSampai = m.sampai; });
  net.on("duduk", (m) => { lobby.aturKursi(m.slot, m.kursi); perbaruiAksi(); });
  net.on("gandengan", (m) => {
    const ditolak = gandengan.ajakan === kamu && m.ajakan === null && m.penuntun === null;
    gandengan = { ajakan: m.ajakan, penuntun: m.penuntun };
    lobby.gandengan(gandengan);
    if (ditolak) hud.beritahu("Nanti dulu, katanya");
    if (m.ajakan !== null && m.ajakan !== kamu) suara.pop();
    perbaruiGandeng();
  });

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
    putus.abort();
    clearInterval(penunjuk);
    mesin?.tutup();
    tutupPanel?.();
    aturMusik(false);
    debug?.hancur();
    kendali.hancur();
    phaser.hancur();
    ruang.remove();
  }
}
