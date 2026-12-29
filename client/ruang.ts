import { APP_NAME } from "../shared/config";
import { MESIN } from "../shared/machines";
import type { Profile } from "../shared/look";
import type { AlasanTolak, Gandengan, PemainPublik, Sesi, Skor, SlotId } from "../shared/protocol";
import type { Objek } from "../shared/world";
import { audio } from "./audio";
import { dinding } from "./dinding";
import type { NamaSuara } from "./audio/mix";
import { Kendali } from "./lobby/kendali";
import { Net } from "./net/net";
import { idRahasia, simpanProfil } from "./simpanan";
import { DAFTAR } from "./games/daftar";
import { Pengelola } from "./mesin/pengelola";
import type { OrangTunggu } from "../shared/machines";
import type { Photobooth } from "./foto";
import { h } from "./ui/dom";
import { editorKarakter } from "./ui/editor";
import { Hud, salinTeks } from "./ui/hud";
import { galeri } from "./ui/galeri";
import { bukaPanel } from "./ui/panel";

const LABEL: Record<Objek["jenis"], string> = { mesin: "Main", kain: "Intip", sofa: "Duduk", minuman: "Minum", cermin: "Ngaca", skor: "Skor", foto: "Lihat" };
const INTIP = ["Ssst, masih tidur", "Kainnya gerak-gerak!", "Kayaknya dia mimpi"];

const bunyiEmote = (n: number) => { if (n >= 0 && n < 6) audio.emit(`emote.${n + 1}` as NamaSuara); };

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
  let foto: Photobooth | null = null;
  let fotoDibuka = false;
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
    if (s === "putus") mesin?.koneksi("putus");
    if (s === "berhenti") { bereskan(); o.onSelesai(alasan); }
  });
  const emote = (n: number) => { lobby.aku?.emote(n); bunyiEmote(n); net.kirim({ t: "emote", n }); };
  const hud = new Hud({
    onKeluar: () => net.berhenti(),
    onBaju: wardrobe, onAksi: aksi, onEmote: emote,
    onGandeng: (a) => net.kirim({ t: "gandeng", aksi: a }),
    ajakan, room: o.room, link: () => `${location.origin}/?room=${o.room}`,
  });
  function ajakan() { return `Main bareng yuk di ${APP_NAME}! ${location.origin}/?room=${o.room}`; }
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
  // Foto yang dipajang dari photobooth muncul di pigura dinding, dan tetap ada setelah refresh.
  const gantungFoto = () => lobby.pajang(dinding.pigura.map((x) => x?.gambar ?? null));
  const lepasDinding = dinding.pantau(gantungFoto);
  gantungFoto();
  void dinding.muat();
  // Pigura bisa diklik langsung, tanpa harus berjalan ke sana.
  const piguraDi = (e: MouseEvent) => (mesin || fotoDibuka || tutupPanel || !(e.target === kanvas || kanvas.contains(e.target as Node) || kendali.el.contains(e.target as Node)) ? null : lobby.piguraDi(e.clientX, e.clientY));
  const klikPigura = (e: MouseEvent) => { const i = piguraDi(e); if (i !== null) { audio.emit("ui.tekan"); panelDinding(i); } };
  audio.mintaMusik("musik.lobby");

  function perbaruiAksi() {
    const duduk = objek?.jenis === "sofa" && lobby.kursi[kamu] !== null;
    hud.setAksi(objek && (duduk ? "Berdiri" : MESIN[objek.id]?.siap === false ? "Segera buka" : objek.id === "foto" ? "Foto" : LABEL[objek.jenis]));
  }
  function perbaruiGandeng() {
    const { ajakan, penuntun } = gandengan;
    hud.setDiajak(ajakan !== null && ajakan !== kamu ? namaDia : null);
    hud.setGandeng(penuntun !== null ? "lepas" : ajakan === kamu ? "menunggu" : dekatPasangan && ajakan === null ? "ajak" : null);
  }
  function panel(judul: string, isi: Node[], saatTutup?: () => void) {
    kendali.aktif = false;
    kendali.lepas();
    tutupPanel = bukaPanel(ruang, judul, isi, () => { kendali.aktif = mesin === null && !fotoDibuka; tutupPanel = null; saatTutup?.(); });
  }
  function bukaMesin(id: string, sesi: Sesi | null = null) {
    const def = DAFTAR[id];
    if (!def || mesin) return;
    kendali.aktif = false;
    kendali.lepas();
    ruang.classList.add("diMesin");
    mesin = new Pengelola({
      induk: ruang, net, def, tenang, sesi, kamu: () => kamu, profil: () => profil, dia: () => dia, ajak: () => salinTeks(ajakan()),
      onBaju: wardrobe,
      onMain: (v) => { lobby.tidur(v); audio.mintaMusik(v ? null : "musik.lobby"); },
      onTutup: () => { mesin = null; ruang.classList.remove("diMesin"); kendali.aktif = true; },
    });
  }
  /** Photobooth punya alurnya sendiri, dan filenya baru diunduh di sini. */
  function bukaFoto(dua = false) {
    if (mesin || fotoDibuka) return;
    fotoDibuka = true;
    kendali.aktif = false;
    kendali.lepas();
    const tutup = () => { foto = null; fotoDibuka = false; ruang.classList.remove("diMesin"); kendali.aktif = true; lobby.tidur(false); audio.mintaMusik("musik.lobby"); };
    const muat = h("div", { class: "tungguLobby" }, h("h2", {}, "Kuda nilnya lagi mangap..."));
    ruang.append(muat);
    import("./foto").then((m) => {
      muat.remove();
      if (putus.signal.aborted) return;
      ruang.classList.add("diMesin");
      lobby.tidur(true);
      audio.mintaMusik(null);
      foto = new m.Photobooth({ induk: ruang, net, room: o.room, kamu: () => kamu, profil: () => profil, dia: () => dia, tenang, dua, onPajang: (id, g) => dinding.pajang(id, g), onTutup: tutup, onPindah: (r) => { location.href = `/?room=${r}&ke=foto`; } });
    }).catch(() => { muat.remove(); tutup(); hud.beritahu("Photobooth gagal dimuat. Coba lagi, ya."); });
  }
  function terimaDia(p: PemainPublik | null) {
    dia = p && { nama: p.profile.name, look: p.profile.look, online: p.online, solo: p.solo, mesin: p.mesin, hp: p.hp };
    if (p) namaDia = p.profile.name;
    mesin?.gambar();
  }
  // Kalau pasangan menunggu di sebuah mesin, tunjukkan arahnya.
  ruang.addEventListener("click", klikPigura);
  ruang.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") ruang.classList.toggle("tunjuk", piguraDi(e) !== null); });
  const penunjuk = setInterval(() => {
    const id = dia?.online && !dia.solo && !mesin && !fotoDibuka ? dia.mesin : null;
    const p = id ? lobby.posisiMesin(id) : null;
    hud.tunjuk(p && id ? `${namaDia} nunggu di ${MESIN[id]!.name}` : null, p?.x, p?.y);
  }, 120);
  function panelDinding(awal = Math.max(0, dinding.pigura.findIndex(Boolean))) {
    const g = galeri({
      awal, namaDia: () => dia && namaDia,
      keFoto: () => { tutupPanel?.(); bukaFoto(); },
      onHapus: (id) => { if (id.startsWith("dua-")) net.kirim({ t: "turun", id }); },
    });
    panel("Dinding foto", [g.el], g.lepas);
  }
  function wardrobe() {
    if (tutupPanel || fotoDibuka || mesin?.sedangMain()) return;
    mesin?.tarikKoin();
    panel("Ganti baju", [editorKarakter({
      awal: profil, tombol: "Simpan", onBatal: () => tutupPanel?.(),
      onSelesai: (p) => { profil = p; simpanProfil(p); net.kirim({ t: "profil", profile: p }); lobby.profilSendiri(p); tutupPanel?.(); lobby.aku?.jingkrak(); mesin?.gambar(); },
    })]);
  }
  function aksi() {
    if (!objek || tutupPanel || mesin || fotoDibuka) return;
    switch (objek.jenis) {
      case "mesin":
        // Katak menggeleng: mengetik di HP tidak enak.
        if (objek.id === "kata" && matchMedia("(pointer: coarse)").matches) { lobby.mesin.get(objek.id)?.geleng(); audio.emit("hewan.katak"); return hud.beritahu("Adu Kata lebih enak di laptop, soalnya ngetik."); }
        lobby.mesin.get(objek.id)?.jingkrak();
        audio.emit(`hewan.${MESIN[objek.id]!.animal}` as NamaSuara);
        return objek.id === "foto" ? bukaFoto() : bukaMesin(objek.id);
      case "kain":
        lobby.mesin.get(objek.id)?.jingkrak();
        audio.emit("lobby.boing");
        return hud.beritahu(INTIP[Math.floor(Math.random() * INTIP.length)]!);
      case "sofa": {
        const k = lobby.kursi[kamu] === null ? lobby.kursiKosong() : null;
        return net.kirim({ t: "duduk", kursi: k });
      }
      case "minuman":
        audio.emit("lobby.minum");
        return net.kirim({ t: "minum" });
      case "skor":
        return panel("Papan skor", [h("div", { class: "skor" },
          h("div", {}, h("b", {}, String(skor.menang[kamu])), `${profil.name} menang`),
          h("div", {}, h("b", {}, String(skor.menang[kamu === 0 ? 1 : 0])), `${namaDia} menang`)),
        h("p", { class: "rata" }, `Main bareng: ${skor.main} kali`),
        h("p", { class: "rata" }, skor.lapCepat ? `Lap tercepat: ${(skor.lapCepat.ms / 1000).toFixed(2).replace(".", ",")} detik, ${skor.lapCepat.nama}` : "Lap tercepat: belum ada")]);
      case "foto":
        return panelDinding();
      case "cermin":
        return wardrobe();
    }
  }
  addEventListener("keydown", (e) => {
    if (e.repeat || tutupPanel || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
    if (fotoDibuka) return;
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
    // Refresh kembali ke tempat yang sama: waiting room, atau langsung ke tengah balapan.
    if (tadi === "foto") bukaFoto(true);
    else if (!mesin && tadi !== null) bukaMesin(tadi, m.sesi);
    else if (tadi === null) mesin?.masuk();
    if (tadi !== null && m.sesi) mesin?.terima(m.sesi);
    mesin?.koneksi("sambung");
  });
  net.on("mesin", (m) => { if (m.slot !== kamu && dia) { dia.mesin = m.id; dia.solo = m.solo; mesin?.gambar(); } });
  net.on("skor", (m) => { skor = m.skor; lobby.aturSkor(skor.menang); });
  net.on("pemain", (m) => {
    terimaDia(m.p);
    lobby.pasangan(m.p);
    hud.setPasangan(m.p && { nama: m.p.profile.name, online: m.p.online });
  });
  net.on("gerak", (m) => lobby.gerakPasangan(m));
  net.on("turun", (m) => dinding.turunkan(m.id));
  net.on("emote", (m) => { lobby.dia?.emote(m.n); bunyiEmote(m.n); });
  net.on("minum", (m) => { const a = lobby.avatar(m.slot); if (a) a.minumSampai = m.sampai; });
  net.on("duduk", (m) => { lobby.aturKursi(m.slot, m.kursi); perbaruiAksi(); });
  net.on("gandengan", (m) => {
    const ditolak = gandengan.ajakan === kamu && m.ajakan === null && m.penuntun === null;
    gandengan = { ajakan: m.ajakan, penuntun: m.penuntun };
    lobby.gandengan(gandengan);
    if (ditolak) hud.beritahu("Nanti dulu, katanya");
    if (m.ajakan !== null && m.ajakan !== kamu) audio.emit("ui.tekan");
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
    Object.assign(window, { __kd: { net, lobby, dinding } });
  }
  function bereskan() {
    putus.abort();
    clearInterval(penunjuk);
    lepasDinding();
    mesin?.tutup();
    foto?.tutup();
    tutupPanel?.();
    audio.mintaMusik(null);
    debug?.hancur();
    kendali.hancur();
    phaser.hancur();
    ruang.remove();
  }
}
