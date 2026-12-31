import { barangKosong } from "../shared/barang";
import { APP_NAME } from "../shared/config";
import { TEKS_BOOTH_PENUH } from "../shared/foto";
import { TEKS_KUOTA } from "../shared/kuota";
import { MESIN } from "../shared/machines";
import type { Profile } from "../shared/look";
import { type AlasanTolak, type Gandengan, type Pid, type Sesi, type Skor, WARNA_PEMAIN } from "../shared/protocol";
import type { Objek } from "../shared/world";
import { audio } from "./audio";
import { dinding } from "./dinding";
import type { NamaSuara } from "./audio/mix";
import { Kendali } from "./lobby/kendali";
import { Net } from "./net/net";
import { idRahasia, simpanProfil } from "./simpanan";
import { DAFTAR } from "./games/daftar";
import { Pengelola } from "./mesin/pengelola";
import { sebutkan, Warga } from "./warga";
import type { Photobooth } from "./foto";
import type { KubahLaut } from "./kubah";
import type { Puzzle } from "./puzzle";
import { h } from "./ui/dom";
import { editorKarakter } from "./ui/editor";
import { bukaGerobak } from "./ui/gerobak";
import { Hud, salinTeks } from "./ui/hud";
import { galeri } from "./ui/galeri";
import { bukaPanel } from "./ui/panel";

const LABEL: Record<Objek["jenis"], string> = { mesin: "Main", sofa: "Duduk", minuman: "Ambil", gerobak: "Ambil", palka: "Masuk", cermin: "Ngaca", skor: "Skor", foto: "Lihat" };

const bunyiEmote = (n: number) => { if (n >= 0 && n < 6) audio.emit(`emote.${n + 1}` as NamaSuara); };

/** Satu kunjungan ke room: jaringan, lobby, dan HUD. */
export async function bukaRuang(o: { app: HTMLElement; room: string; profil: Profile; /** Ditampilkan sekali begitu lobby siap. */ kabar?: string; onSelesai: (alasan?: AlasanTolak) => void }) {
  const { Lobby, mulaiPhaser } = await import("./lobby/lobby");
  await Promise.all([document.fonts.load('20px "Lilita One"'), document.fonts.load('16px "Nunito"')]).catch(() => {});

  let profil = o.profil;
  let skor: Skor = { menang: [], main: 0, lapCepat: null };
  let mesin: Pengelola | null = null;
  let foto: Photobooth | null = null;
  let puzzle: Puzzle | null = null;
  /** Photobooth atau puzzle sedang memenuhi layar. */ let layarPenuh = false;
  let kubah: KubahLaut | null = null;
  /** Sedang membuka pintu, di dalam, atau sedang naik lagi. */ let diKubah = false;
  let gandengan: Gandengan[] = [];
  let barang = barangKosong();
  /** Orang terdekat yang bisa diajak. */ let dekat: Pid | null = null;
  let objek: Objek | null = null;
  let tutupPanel: (() => void) | null = null;
  const putus = new AbortController();

  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kanvas = h("div", { class: "kanvas" });
  const kendali = new Kendali();
  const net = new Net(o.room, idRahasia(), () => profil, (s, alasan) => {
    hud.setStatus(s);
    layarKuota.hidden = s !== "kuota";
    if (s === "putus") mesin?.koneksi("putus");
    if (s === "berhenti") { bereskan(); o.onSelesai(alasan); }
  });
  /** Jatah gratis servernya habis. Lebih jujur daripada layar yang diam saja. */
  const layarKuota = h("div", { class: "tungguLobby layarKuota", role: "alert", hidden: true }, h("div", {}, h("h2", {}, TEKS_KUOTA), h("p", {}, "Halaman ini nyambung lagi sendiri begitu kuotanya kembali.")));
  const warga = new Warga(net);
  /** Ruangan yang sedang dilihat. Orang, barang, dan gandengan selalu milik ruangan ini. */
  const ruangan = () => kubah?.panggung.r ?? null;
  const avatar = (p: Pid) => (kubah ? (ruangan()?.avatar(p) ?? null) : lobby.avatar(p));
  const emote = (n: number) => { avatar(warga.kamu)?.emote(n); bunyiEmote(n); net.kirim({ t: "emote", n }); };
  const hud = new Hud({
    onKeluar: () => net.berhenti(),
    onBaju: wardrobe, onAksi: aksi, onEmote: emote,
    onGandeng: (a) => net.kirim({ t: "gandeng", ...a }),
    onBarang: urusBarang, ajakan, room: o.room, link: () => `${location.origin}/?room=${o.room}`,
  });
  function ajakan() { return `Main bareng yuk di ${APP_NAME}! ${location.origin}/?room=${o.room}`; }
  const ruang = h("div", { class: "ruang" }, kanvas, kendali.el, hud.el);
  const tunggu = h("div", { class: "tungguLobby" }, h("h2", {}, "Bangunin hewannya..."));
  ruang.append(tunggu, layarKuota);
  o.app.replaceChildren(ruang);
  const lobby = new Lobby({
    net, kendali, tenang,
    onSiap: () => { tunggu.remove(); if (o.kabar) hud.beritahu(o.kabar); },
    onObjek: (x) => { objek = x; perbaruiAksi(); },
    onDekat: (p) => { if (!kubah) aturDekat(p); },
  });
  function aturDekat(p: Pid | null) { dekat = p; perbaruiGandeng(); perbaruiBarang(); }
  const phaser = mulaiPhaser(lobby, kanvas);
  // Foto yang dipajang dari photobooth muncul di pigura dinding, dan tetap ada setelah refresh.
  const gantungFoto = () => lobby.pajang(dinding.pigura.map((x) => x?.gambar ?? null));
  const lepasDinding = dinding.pantau(gantungFoto);
  gantungFoto();
  void dinding.muat();
  // Pigura bisa diklik langsung, tanpa harus berjalan ke sana.
  const piguraDi = (e: MouseEvent) => (mesin || layarPenuh || diKubah || tutupPanel || !(e.target === kanvas || kanvas.contains(e.target as Node) || kendali.el.contains(e.target as Node)) ? null : lobby.piguraDi(e.clientX, e.clientY));
  const klikPigura = (e: MouseEvent) => { const i = piguraDi(e); if (i !== null) { audio.emit("ui.tekan"); panelDinding(i); } };
  audio.mintaMusik("musik.lobby");

  function perbaruiAksi() {
    if (diKubah) return;
    const duduk = objek?.jenis === "sofa" && lobby.kursi[warga.kamu] !== null;
    hud.setAksi(objek && (duduk ? "Berdiri" : objek.jenis !== "palka" && warga.dipakai(objek.id) ? "Dipakai" : objek.id === "foto" ? "Foto" : LABEL[objek.jenis]));
  }
  function perbaruiGandeng() {
    const { kamu } = warga;
    const pasang = gandengan.find((g) => g.jadi && (g.dari === kamu || g.ke === kamu));
    const diajak = pasang ? undefined : gandengan.find((g) => g.ke === kamu);
    const terikat = dekat !== null && gandengan.some((g) => g.jadi && (g.dari === dekat || g.ke === dekat));
    hud.setDiajak(diajak ? warga.nama(diajak.dari) : null);
    hud.setGandeng(pasang ? "lepas" : gandengan.some((g) => g.dari === kamu) ? "menunggu" : dekat !== null && !diajak && !terikat ? "ajak" : null, dekat ?? 0, warga.lain().length > 1 && dekat !== null ? warga.nama(dekat) : "");
  }
  /** Orang yang akan menerima kalau kita menekan Kasih. */
  const penerima = () => (dekat !== null && (warga.di(dekat)?.mesin ?? null) === (kubah ? "kubah" : null) ? dekat : null);
  function perbaruiBarang() {
    const { kamu } = warga;
    const milik = barang.pegang[kamu] ?? null;
    const t = barang.tawaran.find((x) => x.ke === kamu);
    const diulurkan = barang.tawaran.find((x) => x.dari === kamu);
    const ke = penerima();
    const datang = t ? barang.pegang[t.dari] : null;
    hud.setBarang(milik, ke === null ? null : warga.lain().length > 1 ? warga.nama(ke) : "", t && datang ? { barang: datang, dari: warga.nama(t.dari) } : null, diulurkan !== undefined);
    const tanda = milik && !t ? (diulurkan?.ke ?? ke) : null;
    if (kubah) ruangan()?.tandai(tanda); else lobby.tandai(tanda);
    kubah?.segarkanBarang();
  }
  function urusBarang(a: "kasih" | "terima" | "simpan") {
    if (a !== "kasih") return net.kirim({ t: "barang", aksi: a });
    const ke = penerima();
    if (ke !== null) net.kirim({ t: "barang", aksi: "kasih", ke });
  }
  /** F: menerima kalau sedang ditawari, memberi kalau membawa barang. */
  function tekanF() {
    if (barang.tawaran.some((t) => t.ke === warga.kamu)) urusBarang("terima");
    else if (barang.pegang[warga.kamu]) urusBarang("kasih");
  }
  /** Ada yang masuk, pergi, atau berubah. */
  function perbaruiOrang() {
    hud.setOrang(warga.lain().map((p) => ({ nama: p.profile.name, online: p.online })));
    mesin?.gambar();
    perbaruiAksi();
    perbaruiGandeng();
    perbaruiBarang();
  }
  function panel(judul: string, isi: Node[], saatTutup?: () => void) {
    kendali.aktif = false;
    kendali.lepas();
    tutupPanel = bukaPanel(ruang, judul, isi, () => { kendali.aktif = mesin === null && !layarPenuh; tutupPanel = null; saatTutup?.(); });
  }
  /** Ruang rahasia. Filenya baru diunduh saat pintunya dibuka. */
  function bukaKubah(lewatPintu: boolean) {
    if (mesin || layarPenuh || diKubah) return;
    diKubah = true;
    kendali.aktif = false;
    kendali.lepas();
    hud.setAksi(null);
    hud.tunjuk(null);
    const batal = (kabar?: string) => { diKubah = false; kendali.aktif = true; lobby.palka?.tutup(); perbaruiAksi(); if (kabar) hud.beritahu(kabar); };
    const pintu = lewatPintu ? new Promise<void>((ok) => { if (lobby.palka) lobby.palka.buka(ok); else ok(); }) : Promise.resolve();
    net.kirim({ t: "mesin", id: "kubah" });
    const muat = h("div", { class: "gelapKubah" }, h("span", {}, "Turun ke dasar laut..."));
    void Promise.all([import("./kubah"), pintu, document.fonts.ready]).then(([m]) => {
      if (putus.signal.aborted) return;
      if (!diKubah) return;
      ruang.append(muat);
      lobby.pergi(true);
      audio.mintaMusik(null);
      kendali.aktif = true;
      kubah = new m.KubahLaut({
        phaser: phaser.game, induk: ruang, net, kendali, warga, hud, room: o.room, tenang, lewatPintu, barang: () => barang.pegang[warga.kamu] ?? null, onDekat: aturDekat, onPajang: (id, g) => dinding.pajang(id, g),
        onTutup: () => { kubah = null; diKubah = false; muat.remove(); if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __kubah: null }); if (putus.signal.aborted) return; lobby.pergi(false); kendali.aktif = true; audio.mintaMusik("musik.lobby"); aturDekat(null); perbaruiOrang(); perbaruiAksi(); },
      });
      if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __kubah: kubah });
      void kubah.siap.then(() => { muat.classList.add("selesai"); setTimeout(() => muat.remove(), 500); if (kubah) ruangan()?.aturBarang(barang); });
    }).catch(() => { net.kirim({ t: "mesin", id: null }); batal("Kubah Laut gagal dimuat. Coba lagi, ya."); });
    batalKubah = batal;
  }
  let batalKubah: ((kabar?: string) => void) | null = null;
  function bukaMesin(id: string, sesi: Sesi | null = null) {
    const def = DAFTAR[id];
    if (!def || mesin) return;
    kendali.aktif = false;
    kendali.lepas();
    ruang.classList.add("diMesin");
    mesin = new Pengelola({
      induk: ruang, net, def, tenang, sesi, warga, profil: () => profil, ajak: () => salinTeks(ajakan()),
      onBaju: wardrobe,
      onMain: (v) => { lobby.tidur(v); audio.mintaMusik(v ? null : "musik.lobby"); },
      onTutup: () => { mesin = null; ruang.classList.remove("diMesin"); kendali.aktif = true; },
    });
  }
  /** Photobooth punya alurnya sendiri, dan filenya baru diunduh di sini. */
  function bukaFoto(dua = false) {
    if (mesin || layarPenuh) return;
    layarPenuh = true;
    kendali.aktif = false;
    kendali.lepas();
    const tutup = () => { foto = null; layarPenuh = false; ruang.classList.remove("diMesin"); kendali.aktif = true; lobby.tidur(false); audio.mintaMusik("musik.lobby"); };
    const muat = h("div", { class: "tungguLobby" }, h("h2", {}, "Kuda nilnya lagi mangap..."));
    ruang.append(muat);
    import("./foto").then((m) => {
      muat.remove();
      if (putus.signal.aborted) return;
      ruang.classList.add("diMesin");
      lobby.tidur(true);
      audio.mintaMusik(null);
      foto = new m.Photobooth({ induk: ruang, net, room: o.room, kamu: () => warga.kursi("foto"), profil: () => profil, teman: () => warga.diMesin("foto"), pid: (k) => warga.sesi.get("foto")?.pemain[k] ?? warga.kamu, dia: () => warga.lawan("foto"), tenang, dua, onPajang: (id, g) => dinding.pajang(id, g), onTutup: tutup, onPindah: (r) => { location.href = `/?room=${r}&ke=foto`; } });
    }).catch(() => { muat.remove(); tutup(); hud.beritahu("Photobooth gagal dimuat. Coba lagi, ya."); });
  }
  /** Loteng Gajah. Sama seperti photobooth: punya alurnya sendiri, dan baru diunduh di sini. */
  function bukaPuzzle() {
    if (mesin || layarPenuh) return;
    layarPenuh = true;
    kendali.aktif = false;
    kendali.lepas();
    const tutup = () => { puzzle = null; layarPenuh = false; ruang.classList.remove("diMesin"); kendali.aktif = true; lobby.tidur(false); audio.mintaMusik("musik.lobby"); };
    const muat = h("div", { class: "tungguLobby" }, h("h2", {}, "Gajahnya lagi mencari kunci loteng..."));
    ruang.append(muat);
    import("./puzzle").then((m) => {
      muat.remove();
      if (putus.signal.aborted) return;
      ruang.classList.add("diMesin");
      lobby.tidur(true);
      puzzle = new m.Puzzle({ induk: ruang, net, warga, profil: () => profil, tenang, ajakan, onPajang: (id, g) => dinding.pajang(id, g), onBaju: wardrobe, onTutup: tutup });
    }).catch(() => { muat.remove(); tutup(); hud.beritahu("Puzzle gagal dimuat. Coba lagi, ya."); });
  }
  // Kalau ada yang menunggu di sebuah mesin, tunjukkan arahnya. Mesin yang penuh menyebut siapa pemakainya.
  ruang.addEventListener("click", klikPigura);
  ruang.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") ruang.classList.toggle("tunjuk", piguraDi(e) !== null); });
  const penunjuk = setInterval(() => {
    if (mesin || layarPenuh || diKubah) return hud.tunjuk(null);
    lobby.kubahPenuh = warga.dipakai("kubah") !== null;
    const penuh = objek && objek.jenis !== "palka" ? warga.dipakai(objek.id) : null;
    const nunggu = penuh ? undefined : warga.lain().find((p) => p.online && !p.solo && p.mesin && (MESIN[p.mesin] || p.mesin === "kubah") && !warga.dipakai(p.mesin));
    const id = penuh ? objek!.id : nunggu?.mesin;
    const p = id ? lobby.posisiMesin(id) : null;
    hud.tunjuk(p && id ? (penuh ? `Lagi dipakai ${sebutkan(penuh)}` : `${nunggu!.profile.name} nunggu di ${MESIN[id]?.name ?? "Kubah Laut"}`) : null, p?.x, p?.y);
  }, 120);
  function panelDinding(awal = Math.max(0, dinding.pigura.findIndex(Boolean))) {
    const g = galeri({
      awal, namaDia: () => warga.lain()[0]?.profile.name ?? null,
      keFoto: () => { tutupPanel?.(); bukaFoto(); },
      onHapus: (id) => { if (id.startsWith("dua-")) net.kirim({ t: "turun", id }); },
    });
    panel("Dinding foto", [g.el], g.lepas);
  }
  function wardrobe() {
    if (tutupPanel || (layarPenuh && !puzzle) || diKubah || mesin?.sedangMain()) return;
    mesin?.tarikKoin();
    panel("Ganti baju", [editorKarakter({
      awal: profil, tombol: "Simpan", onBatal: () => tutupPanel?.(),
      onSelesai: (p) => { profil = p; simpanProfil(p); net.kirim({ t: "profil", profile: p }); lobby.profilSendiri(p); tutupPanel?.(); lobby.aku?.jingkrak(); mesin?.gambar(); puzzle?.segarkan(); },
    })]);
  }
  function aksi() {
    if (kubah) return kubah.pakai();
    if (diKubah || !objek || tutupPanel || mesin || layarPenuh) return;
    switch (objek.jenis) {
      case "mesin": {
        const penuh = warga.dipakai(objek.id);
        if (penuh) { lobby.mesin.get(objek.id)?.geleng(); if (objek.id === "foto") net.kirim({ t: "mesin", id: "foto" }); return hud.beritahu(objek.id === "foto" ? TEKS_BOOTH_PENUH : `Lagi dipakai ${sebutkan(penuh)}`); }
        // Katak menggeleng: mengetik di HP tidak enak.
        if (objek.id === "kata" && matchMedia("(pointer: coarse)").matches) { lobby.mesin.get(objek.id)?.geleng(); audio.emit("hewan.katak"); return hud.beritahu("Adu Kata lebih enak di laptop, soalnya ngetik."); }
        // Kepingnya kecil-kecil, jadi butuh layar lebar dan mouse atau trackpad.
        if (objek.id === "puzzle" && matchMedia("(pointer: coarse)").matches) { lobby.mesin.get(objek.id)?.geleng(); audio.emit("hewan.gajah"); return hud.beritahu("Puzzle khusus laptop, soalnya kepingnya kecil-kecil."); }
        lobby.mesin.get(objek.id)?.jingkrak();
        audio.emit(`hewan.${MESIN[objek.id]!.animal}` as NamaSuara);
        return objek.id === "foto" ? bukaFoto() : objek.id === "puzzle" ? bukaPuzzle() : bukaMesin(objek.id);
      }
      case "palka":
        if (warga.dipakai("kubah")) { lobby.palka?.sst(); return hud.beritahu("Sst, lagi pada dinner"); }
        return bukaKubah(true);
      case "sofa": {
        const k = lobby.kursi[warga.kamu] === null ? lobby.kursiKosong() : null;
        return net.kirim({ t: "duduk", kursi: k });
      }
      case "minuman":
        audio.emit("lobby.minum");
        return net.kirim({ t: "barang", aksi: "ambil", jenis: "minuman" });
      case "gerobak":
        kendali.aktif = false;
        kendali.lepas();
        audio.emit("hewan.lebah");
        tutupPanel = bukaGerobak(ruang, (b) => net.kirim({ t: "barang", aksi: "ambil", jenis: b }), () => { kendali.aktif = mesin === null && !layarPenuh; tutupPanel = null; });
        return;
      case "skor":
        return panel("Papan skor", [isiSkor(),
        h("p", { class: "rata" }, `Main bareng: ${skor.main} kali`),
        h("p", { class: "rata" }, skor.lapCepat ? `Lap tercepat: ${(skor.lapCepat.ms / 1000).toFixed(2).replace(".", ",")} detik, ${skor.lapCepat.nama}` : "Lap tercepat: belum ada")]);
      case "foto":
        return panelDinding();
      case "cermin":
        return wardrobe();
    }
  }
  /** Berdua: dua angka besar. Lebih dari itu: satu baris per orang, dari poin tertinggi. */
  function isiSkor() {
    const baris = [{ pid: warga.kamu, nama: profil.name }, ...warga.lain().map((p) => ({ pid: p.pid, nama: p.profile.name }))].map((x) => ({ ...x, poin: skor.menang[x.pid] ?? 0 }));
    if (baris.length <= 2) return h("div", { class: "skor" }, ...[baris[0]!, baris[1] ?? { nama: "Dia", poin: 0 }].map((x) => h("div", {}, h("b", {}, String(x.poin)), `${x.nama} menang`)));
    return h("ol", { class: "skorRamai" }, ...baris.sort((a, b) => b.poin - a.poin).map((x) => { const i = h("i", {}); i.style.background = WARNA_PEMAIN[x.pid]; return h("li", {}, i, h("span", {}, x.nama), h("b", {}, String(x.poin))); }));
  }
  addEventListener("keydown", (e) => {
    if (e.repeat || tutupPanel || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (layarPenuh || (diKubah && !kubah) || kubah?.sibukMengetik) return;
    if (mesin) { if (e.code === "KeyC") wardrobe(); return; }
    if (!kubah && (e.code === "KeyE" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)))) { e.preventDefault(); aksi(); }
    if (e.code === "KeyC") { e.preventDefault(); wardrobe(); }
    if (e.code === "KeyF") tekanF();
    if (e.code === "KeyX" && barang.pegang[warga.kamu]) urusBarang("simpan");
    const n = "123456".indexOf(e.key);
    if (e.key.length === 1 && n >= 0) emote(n);
  }, { signal: putus.signal });

  net.on("halo", (m) => {
    skor = m.skor;
    gandengan = m.gandengan;
    lobby.sinkron(m.kamu, m.pemain, m.gandengan);
    lobby.aturSkor(skor.menang);
    barang = m.barang;
    lobby.barang(barang);
    perbaruiOrang();
    const tadi = m.pemain[m.kamu]!.mesin;
    const sesi = m.sesi.find((s) => s.mesin === tadi) ?? null;
    // Refresh kembali ke tempat yang sama: waiting room, atau langsung ke tengah balapan.
    if (tadi === "kubah") { if (kubah) net.kirim({ t: "game", tipe: "minta", isi: {} }); else bukaKubah(false); }
    else if (kubah) kubah.tutup();
    else if (tadi === "foto") bukaFoto(true);
    else if (tadi === "puzzle") { if (!puzzle) bukaPuzzle(); }
    else if (!mesin && tadi !== null) bukaMesin(tadi, sesi);
    else if (tadi === null) mesin?.masuk();
    if (sesi && tadi !== "kubah") mesin?.terima(sesi);
    mesin?.koneksi("sambung");
  });
  net.on("mesin", (m) => { if (m.slot === warga.kamu && m.id === null && kubah) kubah.tutup(); if (m.slot !== warga.kamu) { mesin?.gambar(); lobby.tempat(m.slot, m.id); perbaruiAksi(); } });
  net.on("sesi", () => { mesin?.gambar(); perbaruiAksi(); });
  net.on("mesinPenuh", (m) => {
    if (m.id === "kubah") { batalKubah?.(); lobby.palka?.sst(); return hud.beritahu("Sst, lagi pada dinner"); }
    if (m.id === "foto") foto?.tutup(); else if (m.id === "puzzle") puzzle?.tutup(); else if (mesin) mesin.tutup();
    hud.beritahu(m.id === "foto" ? TEKS_BOOTH_PENUH : `Lagi dipakai ${sebutkan(m.nama)}`);
  });
  net.on("giliran", (m) => { audio.emit("tunggu.nyala"); hud.beritahu(`Giliranmu! Ada kursi kosong di ${MESIN[m.id]?.name ?? "sana"}`); });
  net.on("skor", (m) => { skor = m.skor; lobby.aturSkor(skor.menang); });
  net.on("pemain", (m) => { lobby.orang(m.slot, m.p, m.muncul); perbaruiOrang(); });
  net.on("gerak", (m) => { if (kubah) ruangan()?.gerak(m); else lobby.gerakOrang(m); });
  net.on("turun", (m) => dinding.turunkan(m.id));
  net.on("emote", (m) => { avatar(m.dari)?.emote(m.n); bunyiEmote(m.n); });
  net.on("barang", (m) => { barang = { pegang: m.pegang, tawaran: m.tawaran }; if (kubah) ruangan()?.aturBarang(barang); else lobby.barang(barang); perbaruiBarang(); });
  net.on("beri", (m) => { if (kubah) ruangan()?.beri(m); else lobby.beri(m); });
  net.on("simpan", (m) => { if (kubah) ruangan()?.simpan(m.slot, m.barang); else lobby.simpan(m.slot, m.barang); });
  net.on("duduk", (m) => { lobby.aturKursi(m.slot, m.kursi); perbaruiAksi(); });
  net.on("gandengan", (m) => {
    const { kamu } = warga;
    const ditolak = gandengan.some((g) => g.dari === kamu && !g.jadi) && !m.daftar.some((g) => g.dari === kamu || g.ke === kamu);
    const diajak = m.daftar.some((g) => g.ke === kamu && !g.jadi) && !gandengan.some((g) => g.ke === kamu && !g.jadi);
    gandengan = m.daftar;
    if (kubah) ruangan()?.gandengan(gandengan); else lobby.gandengan(gandengan);
    if (ditolak) hud.beritahu("Nanti dulu, katanya");
    if (diajak) audio.emit("ui.tekan");
    perbaruiGandeng();
  });

  let debug: { el: HTMLElement; hancur: () => void } | null = null;
  // Alat bantu development. Build production membuang blok ini sepenuhnya.
  if (import.meta.env.DEV || import.meta.env.MODE === "uji") {
    const q = new URLSearchParams(location.search);
    net.lag = Number(q.get("lag")) || 0;
    net.jitter = Number(q.get("jitter")) || 0;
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
    puzzle?.tutup();
    kubah?.tutup();
    tutupPanel?.();
    audio.mintaMusik(null);
    debug?.hancur();
    kendali.hancur();
    phaser.hancur();
    ruang.remove();
  }
}
