import * as THREE from "three";
import { Balapan, type BahanPeserta, DIAM, type Peserta } from "../../../shared/balap/balapan";
import { selisihSudut } from "../../../shared/balap/jalur";
import { LAMA_JURUS } from "../../../shared/balap/jurus";
import { DT, laju, lerengSirip, pulihkan, type Setir, tanahKart, tingkatDrift } from "../../../shared/balap/kart";
import { TINTA_PEMAIN, WARNA_PEMAIN } from "../../../shared/protocol";
import { type BarisAkhir, Bareng, ID_ORANG, kursiDari, pesertaBareng } from "../../../shared/balap/bareng";
import { PerekamLap, type Rekaman, type RupaBayangan, selisihTeks, UrusGhost } from "../../../shared/balap/bayangan";
import { bacaBawaan, bacaOpsi, DATA_PETA, dataKejar, WARNA_KART } from "../../../shared/balap/lintasan";
import { acakDari, bentukBot, LAWAN, Supir } from "../../../shared/balap/supir";
import type { GameContext, GameInstance } from "../../../shared/machines";
import { C } from "../../art/svg";
import { audio } from "../../audio";
import { GACHA_TIK } from "../../audio/mix";
import { h } from "../../ui/dom";
import { EFEK_ITEM, type Item, INFO_ITEM } from "../../../shared/balap/itemTable";
import { Barang3D } from "./barang3d";
import { Hantu } from "./bayangan3d";
import { bikinDunia } from "./dunia";
import { bacaGhost, bacaRekorLap, ghostNyala, namaGhost, simpanGhost, simpanRekorLap } from "./ghost";
import { bikinPulau } from "./pulau";
import { Efek } from "./efek";
import { EmoteBalap } from "./emote";
import { HudBalap, JEDA_BARIS, layarHasil } from "./hud";
import { Jurus3D, NAMA_DORONG, TERIAK } from "./jurus3d";
import { bentukLawan, berdirikan, hewan3D, Kart3D, pemain3D } from "./kart3d";
import { Masukan } from "./masukan";
import { LayarMuat } from "./muatan";
import { kabarSerangan, Pemberitahu } from "./notif";
import { BOLEH_LEWAT, Podium } from "./podium";
import { buang, Rakit } from "./rakit";
import { SuaraBalap } from "./suara";
import "./balap.css";

interface Rupa { x: number; y: number; z: number; arah: number }

/** Kabar yang bisa datang selagi pulaunya masih disusun. */
const KABAR = ["pos", "pos2", "item", "host", "lap", "babak", "ambilTolak", "keadaan", "emote", "diundur", "putus", "sambung", "punyaGhost", "mintaGhost", "rekaman", "hasil"] as const;

/** Layar loading tampil dulu, baru pulaunya disusun. Kabar dari server selama itu disimpan, lalu diputar ulang. */
export function mount(ctx: GameContext): GameInstance {
  const layar = new LayarMuat({ pulau: bacaOpsi(ctx.opsi).peta === 0 && !bacaOpsi(ctx.opsi).kejar, tenang: ctx.settings.reducedMotion });
  ctx.container.append(layar.el);
  let game: GameInstance | null = null;
  let tutup = false;
  let jeda = false;
  const antre: [string, unknown, number | null][] = [];
  const lepas = KABAR.map((tipe) => ctx.on(tipe, (isi, dari) => { antre.push([tipe, isi, dari]); }));
  const mulai = () => {
    if (tutup) return;
    const dengar: [string, (isi: unknown, dari: number | null) => void][] = [];
    game = mulaiBalap({ ...ctx, on: (tipe, fn) => { dengar.push([tipe, fn]); return ctx.on(tipe, fn); } }, false, layar);
    for (const f of lepas) f();
    for (const [tipe, isi, dari] of antre) for (const [n, fn] of dengar) if (n === tipe) fn(isi, dari);
    if (jeda) game.pause();
  };
  // Dua frame supaya layarnya benar-benar tergambar sebelum komputernya sibuk.
  requestAnimationFrame(() => requestAnimationFrame(() => { layar.kemajuan(0.62); setTimeout(mulai, 40); }));
  return {
    pause() { jeda = true; game?.pause(); },
    resume() { jeda = false; game?.resume(); },
    destroy() { tutup = true; for (const f of lepas) f(); game?.destroy(); layar.el.remove(); },
  };
}

/** `latihan`: satu kart, lap tanpa henti, untuk /dev/kart. */
export function mulaiBalap(ctx: GameContext, latihan: boolean, muat: LayarMuat | null = null): GameInstance {
  const { container, settings, mode, me, partner } = ctx;
  /** Lewat jaringan, dua orang atau lebih. */
  const berdua = mode === "berdua" && partner !== null;
  /** Tiga orang ke atas: tiap pemain punya label nama sendiri. */
  const ramai = berdua && ctx.orang.length > 2;
  // Lewat jaringan namanya mengikuti tempat duduk, jadi artinya sama di semua layar.
  const AKU = berdua ? ID_ORANG[me.slot]! : "aku";
  const rnd = acakDari(ctx.seed);

  const { tingkat, peta, kejar: mauKejar } = bacaOpsi(ctx.opsi);
  /** Kejar Waktu: sendirian, tanpa bot dan item, melawan lap terbaik sendiri tanpa henti. */
  const kejar = mauKejar && !berdua && !latihan;
  const data = kejar ? dataKejar(DATA_PETA[peta]!) : DATA_PETA[peta]!;
  const bentuk = bentukBot(ctx.seed, tingkat, data.kotak.length > 0);

  // Peserta: pemain start di belakang supaya ada serunya menyalip.
  const bahan: BahanPeserta[] = latihan || kejar ? [] : [...LAWAN].sort(() => rnd() - 0.5).map((s, i) => ({ id: s.id, nama: s.nama, manusia: false, lokal: true, sifat: s, tingkat, bentuk: bentuk[i], rnd: acakDari(ctx.seed + i + 1) }));
  const susunan = berdua ? pesertaBareng(ctx.seed, ctx.opsi, me.slot, ctx.orang.map((o) => ({ kursi: o.slot, nama: o.name, jurus: bacaBawaan(ctx.bawaan[o.slot] ?? 0).jurus }))) : [...bahan, { id: AKU, nama: me.name, manusia: true, lokal: true, jurus: bacaBawaan(ctx.bawaan[me.slot] ?? 0).jurus }];
  const r = new Balapan(latihan ? { ...data, lap: 999 } : data, susunan, latihan ? 0.1 : Math.max(3.2, (ctx.startAt - ctx.serverNow()) / 1000), ctx.seed);
  const j = r.jalur;
  const aku = r.peserta.find((p) => p.id === AKU)!;
  const pengemudi = (id: string) => (id === AKU ? me : (ctx.orang.find((o) => o.slot === kursiDari(id)) ?? me));
  const milik = (p: Peserta) => bacaBawaan(ctx.bawaan[pengemudi(p.id).slot] ?? 0);
  const warna = (p: Peserta) => p.sifat?.warna ?? WARNA_KART[milik(p).warna]!;
  /** Yang disimpan bersama rekaman, supaya Ghost-nya bisa digambar lagi. */
  const rupa = (p: Peserta): RupaBayangan => (p.sifat ? { bot: p.id, look: null, warna: 0, bentuk: bentukLawan(p.id) } : { bot: null, look: pengemudi(p.id).look, warna: milik(p).warna, bentuk: milik(p).bentuk });

  // Suara dibuat di belakang layar selagi arena disusun.
  const orangSuara = (l: { jenis: string }): "cowok" | "cewek" => (l.jenis === "cewek" ? "cewek" : "cowok");
  /** Getaran pendek di HP Android. iPhone tidak menyediakannya untuk halaman web. */
  const getarHp = (ms: number) => { if (audio.pilihan.getar && !settings.reducedMotion && "vibrate" in navigator && matchMedia("(pointer: coarse)").matches) navigator.vibrate(ms); };
  const bunyi = new SuaraBalap(r, aku, latihan, {
    suara: orangSuara(me.look), orang: r.peserta.filter((p) => p.manusia && p !== aku).map((p) => ({ p, suara: orangSuara(pengemudi(p.id).look) })), seed: ctx.seed, bentuk: milik(aku).bentuk,
    bicara: (o, lama) => emote?.celetuk(o, lama, audio.pilihan.terjemah),
    gerak: (id, a, lama) => { if (podium) podium.gerakkan(id, a, lama); else kart.get(id)?.gerakkan(a, lama); },
    getar: (v) => { if (!settings.reducedMotion) guncang = Math.max(guncang, v); },
  });
  const notif = new Pemberitahu(settings.reducedMotion);

  const lepas: (() => void)[] = [];
  const v3 = new THREE.Vector3();
  // Panggung
  const renderer = new THREE.WebGLRenderer({ antialias: settings.quality === "high", powerPreference: "high-performance" });
  let rasio = Math.min(settings.quality === "high" ? 2 : 1.6, window.devicePixelRatio || 1);
  renderer.setPixelRatio(rasio);
  // Memeriksa galat shader memaksa semuanya disusun bergantian. Tanpa itu, kartu grafis menyusunnya bersamaan.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(62, 1, 0.15, peta === 0 ? 560 : 255);
  const hemat = settings.quality === "low";
  Rakit.kasar = hemat ? 1 : 0;
  const dunia = (peta === 0 ? bikinPulau : bikinDunia)(j, scene, hemat);
  // Bayangan lembut hanya di sekitar pemain. HP memakai bayangan oval di bawah kart.
  if (!hemat && peta === 0) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const s = dunia.surya;
    s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 30, far: 220 });
    s.shadow.bias = -0.0006;
    s.shadow.normalBias = 0.05;
    s.shadow.radius = 4;
  }
  const efek = new Efek(settings.quality === "low");
  scene.add(efek.mesh);
  const barang = r.barang ? new Barang3D(r, efek) : null;
  if (barang) scene.add(barang.akar);
  const jurus3d = r.barang ? new Jurus3D(r, efek) : null;
  if (jurus3d) scene.add(jurus3d.akar);
  Kart3D.batasHp = ramai ? 9 : 13;
  const kart = new Map<string, Kart3D>(r.peserta.map((p, i) => {
    const bentuk = () => (p.sifat ? hewan3D(p.sifat) : pemain3D(pengemudi(p.id).look));
    const k = new Kart3D(warna(p), bentuk, p.sifat ? i + 2 : p.id === AKU ? 1 : 7 + ctx.orang.filter((o) => o !== me).indexOf(pengemudi(p.id)), p.sifat ? bentukLawan(p.id) : milik(p).bentuk);
    // Bayangan aslinya sudah ada di laptop, jadi ovalnya hanya untuk HP dan peta kecil.
    k.oval = !dunia.surya.castShadow;
    scene.add(k.akar);
    return [p.id, k] as const;
  }));
  // Ghost: pembalap tercepat dari balapan terakhir. Tidak pernah masuk ke simulasinya.
  let hantu: Hantu | null = null;
  const pakaiHantu = (x: Rekaman | null) => {
    if (hantu) { scene.remove(hantu.akar); buang(hantu.akar); hantu = null; }
    if (!x || (!kejar && !ghostNyala())) return;
    // Tembus pandang dan digambar dua kali, jadi di HP cukup bentuk ringannya.
    const kasar = Rakit.kasar;
    Rakit.kasar = hemat ? 2 : 0;
    hantu = new Hantu(x, kejar ? `Rekor ${x.nama}` : namaGhost(x));
    Rakit.kasar = kasar;
    scene.add(hantu.akar);
  };
  if (!latihan) pakaiHantu(kejar ? bacaRekorLap(peta) : bacaGhost(peta));
  const ghost = latihan || kejar ? null : new UrusGhost(r, { peta, rupa, sekarang: ctx.serverNow, kirim: berdua ? ctx.send : null, baca: () => bacaGhost(peta), simpan: simpanGhost, onSama: (x) => { if (selesai === "belum") pakaiHantu(x); } });
  const perekamLap = kejar ? new PerekamLap(r, aku) : null;
  Rakit.kasar = 0;
  const masukan = new Masukan();
  const hud = new HudBalap(j, r.peserta.map((p) => ({ id: p.id, warna: warna(p), utama: p.manusia })), { kejar });
  const putar = h("div", { class: "putarHp", hidden: true }, h("i", {}), h("p", {}, "Putar HP kamu dulu"));
  /** Letak kepala satu pembalap di layar, untuk balon emote dan celetukan. */
  const letak = (id: string) => {
    const g = kart.get(id);
    if (!g) return null;
    const kepala = podium?.kepala(id) ?? null;
    const w = container.clientWidth;
    const tinggi = container.clientHeight;
    if (kepala) v3.copy(kepala); else { v3.copy(g.akar.position); v3.y += 2.9; }
    v3.project(kamera);
    const belakang = v3.z > 1;
    const x = ((belakang ? -v3.x : v3.x) * 0.5 + 0.5) * w;
    const y = (-v3.y * 0.5 + 0.5) * tinggi;
    // Di podium semua orangnya memang di layar, jadi balonnya selalu di atas kepala.
    const luar = !kepala && (belakang || x < 70 || x > w - 70 || y < 70 || y > tinggi - 10);
    return { x: luar ? (x < w / 2 ? 78 : w - 78) : x, y: luar ? tinggi * 0.5 : y, luar };
  };
  const emote = latihan ? null : new EmoteBalap({
    aku: AKU, letak, kirim: (n) => { bunyi.arena.emote(AKU, n); if (berdua) ctx.send("emote", { n }); },
    aksi: (id, a, lama) => { if (podium) podium.gerakkan(id, a, lama); else kart.get(id)?.gerakkan(a, lama); },
    dekat: () => r.peserta.filter((p) => !p.manusia && Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z) < 25).map((p) => p.id),
    berdekatan: (a, b) => { if (bareng === null) return false; const [p, q] = [a, b].map((id) => r.peserta.find((x) => x.id === id)!.kart); return selesai === "tampil" || Math.hypot(p!.x - q!.x, p!.z - q!.z) < 16; },
  }, masukan.hp);
  if (emote && berdua) lepas.push(ctx.on("emote", (isi, dari) => { const { n } = isi as { n: number }; const id = ID_ORANG[dari ?? partner.slot]!; emote.tampil(id, n); bunyi.arena.emote(id, n); }));
  const foto = r.barang && aku.jurus ? hud.pasangJurus(me.look, aku.jurus, masukan.hp, () => { if (r.waktu < 0 || aku.total !== null) return; if (aku.jurus === "bekal" && !aku.jurusSudah && aku.slot.length >= 2) notif.kabari("info", "Slotmu masih penuh"); masukan.ketukJurus(); }) : null;
  container.append(hud.el, notif.el, masukan.el, ...(emote ? [emote.el] : []), ...(foto ? [foto] : []), putar);

  const ukur = () => {
    const w = container.clientWidth;
    const t = container.clientHeight;
    if (!w || !t) return;
    renderer.setSize(w, t);
    kamera.aspect = w / t;
    kamera.updateProjectionMatrix();
    putar.hidden = !(masukan.hp && t > w);
  };
  const pantau = new ResizeObserver(ukur);
  pantau.observe(container);
  ukur();

  /** Jam server saat lampu hijau. Bisa mundur kalau ada yang masih memuat. */
  let mulaiAt = ctx.startAt;
  const bareng = berdua ? new Bareng(r, me.slot, ctx.send, () => (ctx.serverNow() - mulaiAt) / 1000) : null;
  let bingkaiKe = 0;

  // Keadaan
  let hidup = true;
  let jedaSendiri = false;
  let bingkai = 0;
  let lalu = performance.now();
  /** Selisih waktu yang dibuang karena jeda. Hanya untuk main sendiri. */
  let geserWaktu = ctx.serverNow() - ctx.startAt - r.waktu * 1000;
  let arahKamera = aku.kart.arah;
  let guncang = 0;
  let sudutAkhir = 0;
  let geserHasil = 0;
  /** Sisa gerak lambat setelah melewati garis finish. */
  let lambat = 0;
  let remku = false;
  let saatFinish = -Infinity;
  const lajuTadi = new Map<string, number>();
  let tinggiKamera = aku.kart.y;
  let lerengKamera = 0;
  let fov = 62;
  let selesai: "belum" | "menunggu" | "tampil" = "belum";
  /** Panggung penutup. Menggantikan arena begitu hasilnya sudah pasti. */
  let podium: Podium | null = null;
  let tampilTabel: (() => void) | null = null;
  let arahPasti = 0;
  let kabarSalip = 0;
  let depan = new Set<string>();
  let rekorLap = Infinity;
  let pelan = 0;
  let t = 0;
  const tadi = new Map<string, Rupa>();
  const tunda: number[] = [];
  const uji = { get hantu() { return hantu; }, get podium() { return podium; }, scene, kamera, bareng, otomatis: false, cepat: 1, /** Hentikan simulasi, gambar tetap jalan. */ beku: false, r, renderer, notif, bunyi, /** Kamera tetap untuk menilai gambar. */ sudut: null as { dari: [number, number, number]; ke: [number, number, number] } | null };
  if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __balap: uji });
  const supirku = new Supir(undefined, 1, rnd);

  const klik = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.target === renderer.domElement) masukan.klik(); };
  container.addEventListener("pointerdown", klik);
  lepas.push(() => container.removeEventListener("pointerdown", klik));
  masukan.onReset = () => { if (r.waktu > 0 && aku.total === null) pulihkan(aku.kart, j); };
  if (bareng) {
    for (const tipe of ["pos", "pos2", "item", "host", "lap", "babak", "ambilTolak", "keadaan"]) lepas.push(ctx.on(tipe, (isi, dari) => {
      const belum = bareng.orang.every((p) => p.total === null);
      bareng.terima(tipe, isi, dari);
      const duluan = belum && tipe === "lap" && aku.total === null ? bareng.orang.find((p) => p.total !== null) : undefined;
      if (duluan) notif.kabari("info", `${duluan.nama} finish duluan!`);
    }));
    // Kalau koneksi kita sendiri yang putus, jangan bilang pasangannya yang hilang.
    let putusku = false;
    const hilang = new Set<string>();
    bareng.onKabar = (k, siapa) => {
      if (k === "keduluan" || !siapa) return void notif.kabari("info", "Yah, keduluan!");
      if (k === "hilang" ? putusku : !hilang.has(siapa.id)) return;
      if (k === "hilang") hilang.add(siapa.id); else hilang.delete(siapa.id);
      notif.kabari("info", k === "hilang" ? `${siapa.nama} terputus, kart-nya jalan sendiri dulu` : `${siapa.nama} balik lagi!`, { lama: 2.4 });
    };
    lepas.push(ctx.on("diundur", (isi) => { mulaiAt = isi as number; notif.kabari("info", ramai ? "Nunggu yang lain siap..." : `Nunggu ${partner!.name} siap...`, { lama: 1.8 }); }));
    lepas.push(ctx.on("putus", () => { if (!putusku) notif.kabari("info", "Koneksi kamu putus, nyambung lagi...", { lama: 12 }); putusku = true; }));
    lepas.push(ctx.on("sambung", () => { if (putusku) notif.kabari("info", "Nyambung lagi!"); putusku = false; bareng.sambung(); }));
    // Semua laptop menyamakan Ghost sebelum start: yang tanggalnya paling baru yang dipakai.
    ghost!.mulai();
    for (const tipe of ["punyaGhost", "mintaGhost", "rekaman"]) lepas.push(ctx.on(tipe, (isi) => ghost!.terima(tipe, isi)));
    lepas.push(ctx.on("hasil", (isi) => ghost!.selesai((isi as { urutan: BarisAkhir[] }).urutan)));
    // Kalau tabelnya datang tepat setelah finish, biarkan momen finish-nya terlihat dulu.
    lepas.push(ctx.on("hasil", (isi) => { tunda.push(window.setTimeout(() => tampilHasil((isi as { urutan: BarisAkhir[] }).urutan), Math.max(0, saatFinish + 2300 - performance.now()))); }));
  }

  function setirku(): Setir {
    if (uji.otomatis) { if (r.waktu < 0) return { gas: 0, rem: false, belok: 0, drift: false }; return { ...supirku.putuskan(aku.kart, j, DT, [], 0, false), item: r.waktu % 4 < DT }; }
    return masukan.baca(r.waktu >= 0);
  }

  function langkah() {
    for (const p of r.peserta) tadi.set(p.id, { x: p.kart.x, y: p.kart.y, z: p.kart.z, arah: p.kart.arah });
    const setir = new Map<string, Setir>();
    const s = aku.total === null ? setirku() : null;
    if (s) { remku = s.rem; setir.set(AKU, s); }
    if (bareng) bareng.langkah(s ?? DIAM); else r.langkah(setir);
    ghost?.langkah();
    if (perekamLap) { const x = perekamLap.langkah({ peta, rupa: rupa(aku), tgl: Date.now() }); if (x) lapKejar(x); }
    if (aku.total !== null && selesai === "belum" && !latihan) finish();
    // Menyusul ratusan langkah sekaligus setelah layar tertidur: tidak perlu bunyi dan percikannya.
    if (bareng?.menyusul) return;
    bunyi.langkah(s && !s.rem ? s.gas : 0, s?.item === true);
    for (const p of r.peserta) for (const e of p.kejadian) {
      const k = p.kart;
      const punyaku = p === aku;
      if (e.jenis === "bentur") {
        efek.semprot(k.x, k.y + 0.5, k.z, C.krem, 5, { sebar: 3, besar: 0.14 });
        if (punyaku) { guncang = Math.max(guncang, e.kuat); }
      } else if (e.jenis === "mendarat") {
        kart.get(p.id)!.hentak(e.kuat);
        efek.semprot(k.x, k.y + 0.2, k.z, debu(p), 9, { sebar: 3.4, besar: 0.3, naik: 1.2, lama: 0.5 });
        if (punyaku) { guncang = Math.max(guncang, e.kuat * 0.5); if (e.kuat > 0.6) getarHp(35); if (e.gaya) notif.kabari("mantap", bunyi.mantap > 1 ? `Mantap x${bunyi.mantap}!` : "Mantap!"); }
      } else if (e.jenis === "lepas" || e.jenis === "pantul") {
        kart.get(p.id)!.hentak(-0.8);
      } else if (e.jenis === "raksasa") {
        kart.get(p.id)!.hentak(-1.4);
        kart.get(p.id)!.gerakkan("sorak", 1.8);
        efek.semprot(k.x, k.y, k.z, "#A9C96A", 14, { sebar: 3.6, besar: 0.3, naik: 2.4, jatuh: 6, lama: 0.8 });
        if (punyaku) notif.kabari("mantap", "Terbaaang!");
      } else if (e.jenis === "cemplung") {
        efek.semprot(k.x, 0.3, k.z, "#CFF5EE", 26, { sebar: 3.6, besar: 0.32, naik: 6, lama: 0.8, jatuh: 12 });
        if (punyaku) notif.kabari("info", "Byur!");
      } else if (e.jenis === "boost") {
        efek.semprot(k.x - Math.cos(k.arah) * 1.3, k.y + 0.5, k.z - Math.sin(k.arah) * 1.3, e.tingkat === 1 ? C.kunyit : "#F08A3C", 10, { sebar: 2.4, besar: 0.22 });
      }
    }
    if (r.barang) kejadianItem();
  }

  const namaDari = (id: string | null) => r.peserta.find((p) => p.id === id)?.nama ?? "";
  function kejadianItem() {
    for (const e of r.barang!.kejadian) {
      const punyaku = e.siapa === AKU;
      const k = kabarSerangan(e, AKU, namaDari);
      if (k) notif.kabari(k.jenis, k.teks, { korban: k.korban });
      if (e.jenis === "jurus") {
        const g = TERIAK[e.jurus];
        kart.get(e.siapa)!.gerakkan(g.aksi, 1.4);
        emote?.teriak(e.siapa, g.teks);
        jurus3d!.mulai(r.peserta.find((p) => p.id === e.siapa)!, e.jurus);
      } else if (e.jenis === "dorong") {
        kart.get(e.siapa)!.hentak(0.5);
        const apa = NAMA_DORONG[e.oleh]!;
        if (punyaku) { guncang = Math.max(guncang, 0.5); notif.kabari("kena", `Minggir! ${apa} dari ${namaDari(e.dari)}`); }
        else if (e.dari === AKU) notif.kabari("mengenai", `Kena! ${namaDari(e.siapa)} minggir`, { korban: e.siapa });
      } else if (e.jenis === "gandeng") {
        jurus3d!.sambar(r.peserta.find((p) => p.id === e.siapa)!);
        if (punyaku) notif.kabari("mantap", "Boost Gandengan!");
      } else if (e.jenis === "ambil") efek.semprot(e.x, e.y + 1, e.z, C.kunyit, 8, { sebar: 3, besar: 0.18, naik: 2.4, jatuh: 6 });
      else if (e.jenis === "kena") {
        efek.semprot(e.x, e.y + 0.8, e.z, e.oleh === "boba" ? "#3A2A26" : e.oleh === "klepon" ? "#6FB56B" : e.oleh === "kelapa" ? "#7A4E2B" : "#F08A3C", 14, { sebar: 4, besar: 0.22, naik: 3, jatuh: 8 });
        if (punyaku) { guncang = Math.max(guncang, 0.8); getarHp(70); }
      } else if (e.jenis === "tangkis") efek.semprot(e.x, e.y + 1.2, e.z, C.kunyit, 14, { sebar: 4.5, besar: 0.24, naik: 3, jatuh: 6 });
      else if (e.jenis === "pecah") efek.semprot(e.x, e.y + 1, e.z, e.oleh === "kerupuk" ? "#FFF1DC" : e.oleh === "klepon" ? "#6FB56B" : "#EBCB9B", 18, { sebar: 4.4, besar: 0.26, naik: 3.4, jatuh: 9, lama: 0.8 });
      else if (e.jenis === "ayam") { efek.semprot(e.x, e.y + 0.8, e.z, C.susu, 12, { sebar: 3.4, besar: 0.16, naik: 2.6, lama: 1 }); if (punyaku) notif.kabari("info", "Permisi, ayam lewat!"); }
      else if (e.jenis === "pakai" && e.item === "layangan") {
        // Layangan menarik tanpa menabrak, jadi korbannya dilihat dari talinya.
        const tali = r.barang!.tali.find((x) => x.dari === e.siapa);
        if (tali?.ke === AKU) notif.kabari("kena", `Aduh! Ditarik Layangan dari ${namaDari(e.siapa)}`);
        else if (tali && punyaku) notif.kabari("mengenai", `Kena! ${namaDari(tali.ke)} ketarik Layangan`, { korban: tali.ke });
      }
    }
    // Undian: gambar berganti cepat lalu melambat, pas dengan bunyi "tik".
    const semua = Object.keys(INFO_ITEM) as Item[];
    const f = 1 - aku.undian / EFEK_ITEM.undian;
    const ganti = GACHA_TIK.filter((x) => x <= f).length;
    hud.aturSlot(aku.slot, aku.undian > 0 ? semua[(ganti * 4 + aku.cek) % semua.length]! : null, masukan.hp ? masukan.tombolItem : null);
    const o = aku.total === null ? r.barang!.pengancam(aku) : null;
    const k = aku.kart;
    // Arah datangnya dilihat dari badan kart, positif berarti dari kanan.
    const sisi = o ? Math.max(-1, Math.min(1, (-(o.x - k.x) * Math.sin(k.arah) + (o.z - k.z) * Math.cos(k.arah)) / 3)) : 0;
    notif.dikejar(o ? (o.jenis as "klepon" | "cilok") : null, sisi);
  }
  const WARNA_DEBU: Partial<Record<string, string>> = { pasir: "#F3D49A", gembur: "#F6DFB0", kayu: "#D9B98C", tanah: "#C39A6B", batu: "#B9C1C4", lumpur: "#7D5A3A", air: "#CFF5EE", rumput: "#6DB796", aspal: C.susu };
  const debu = (p: Peserta) => WARNA_DEBU[p.kart.medan] ?? C.susu;

  /** Satu lap Kejar Waktu selesai. Rekor baru langsung jadi bayangan berikutnya. */
  function lapKejar(x: Rekaman) {
    const lama = hantu?.rek.ms ?? null;
    if (lama !== null) hud.selisih(selisihTeks(x.ms - lama), x.ms < lama);
    if (lama !== null && x.ms >= lama) return;
    simpanRekorLap(x);
    pakaiHantu(x);
    notif.kabari("mantap", lama === null ? "Rekor pertama!" : "Rekor baru!");
    kart.get(AKU)!.gerakkan("sorak", 1.4);
  }
  function finish() {
    selesai = "menunggu";
    saatFinish = performance.now();
    bunyi.finish(aku.posisi);
    if (!berdua && uji.cepat === 1) lambat = 0.5;
    if (berdua) {
      const belum = bareng!.orang.filter((p) => p.total === null);
      notif.kabari("info", !belum.length ? "Finish!" : belum.length === 1 ? `Finish! Nunggu ${belum[0]!.nama}...` : `Finish! Nunggu ${belum.length} teman lagi...`, { lama: 30 });
    } else {
      notif.kabari("info", aku.posisi === 1 ? "Juara satu!" : `Finish di posisi ${aku.posisi}!`, { lama: 2.6 });
      if (aku.posisi <= 3) kart.get(AKU)!.senang();
      tunda.push(window.setTimeout(() => { r.tutup(); tampilHasil(null); }, 2300));
    }
  }

  function tampilHasil(server: BarisAkhir[] | null) {
    if (selesai === "tampil" || !hidup) return;
    selesai = "tampil";
    if (!server) ghost?.selesai(r.peserta);
    const terbaik = (l: number[]) => (l.length ? Math.min(...l) : null);
    const baris = server
      ? server.map((x) => ({ nama: namaDari(x.id), total: x.total, lap: terbaik(x.lap), kita: ID_ORANG.includes(x.id), perkiraan: x.perkiraan }))
      : [...r.peserta].sort((a, b) => a.posisi - b.posisi).map((p) => ({ nama: p.nama, total: p.total, lap: terbaik(p.lap), kita: p.manusia, perkiraan: p.perkiraan }));
    const juara = <T,>(isi: T[], nilai: (x: T) => number) => isi.reduce<T | null>((a, b) => (nilai(b) > (a === null ? 0 : nilai(a)) ? b : a), null);
    const hadiah: [string, string][] = [];
    const cepat = juara(baris.filter((b) => b.lap !== null), (b) => 1e6 / b.lap!);
    if (cepat) hadiah.push(["Lap tercepat", cepat.nama]);
    if (!server) {
      const drift = juara(r.peserta, (p) => p.driftTerlama);
      const salip = juara(r.peserta, (p) => p.menyalip);
      if (drift) hadiah.push(["Drift terlama", drift.nama]);
      if (salip) hadiah.push(["Paling sering nyalip", salip.nama]);
    }
    const posisiku = baris.findIndex((b) => b.nama === me.name && b.kita);
    // Yang dibandingkan hanya para pemain, walau ada bot di depan.
    const duluan = baris.findIndex((b) => b.kita && b.total !== null);
    const judul = server ? (duluan < 0 ? "Balapan selesai" : `${baris[duluan]!.nama} ${duluan === 0 ? "juara satu!" : "duluan!"}`) : posisiku === 0 ? "Juara satu!" : posisiku < 3 ? "Naik podium!" : "Seru juga!";
    hud.el.hidden = true;
    notif.el.hidden = true;
    masukan.el.hidden = true;
    if (foto) foto.hidden = true;
    const urutan = server ? server.map((x) => x.id) : [...r.peserta].sort((a, b) => a.posisi - b.posisi).map((p) => p.id);
    naikPodium(urutan);
    const kalimat = lawanGhost();
    tampilTabel = () => {
      tampilTabel = null;
      lewat.remove();
      bunyi.hasil(baris.length, hadiah.length, JEDA_BARIS);
      container.append(layarHasil(judul, baris, hadiah, kalimat));
      ctx.finish(baris);
    };
  }
  /** Petunjuk kecil untuk melewati pembuka podium. */
  const lewat = h("button", { type: "button", class: "lewatPodium", onclick: () => podium?.lewati() }, masukan.hp ? "Ketuk buat lewati" : "Spasi buat lewati");
  function naikPodium(urutan: readonly string[]) {
    for (const p of r.peserta) kart.get(p.id)!.akar.visible = false;
    if (barang) barang.akar.visible = false;
    if (jurus3d) jurus3d.akar.visible = false;
    if (hantu) hantu.akar.visible = false;
    Rakit.kasar = hemat ? 1 : 0;
    podium = new Podium(j, efek, r.peserta.map((p) => ({ id: p.id, posisi: urutan.indexOf(p.id), manusia: p.manusia, kart: kart.get(p.id)!, orang: () => berdirikan(() => (p.sifat ? hewan3D(p.sifat) : pemain3D(pengemudi(p.id).look))) })), { hemat, tenang: settings.reducedMotion });
    Rakit.kasar = 0;
    podium.onMomen = (m, posisi) => bunyi.podium(m, posisi);
    const membual = bunyi.arena.podium(urutan);
    if (membual) tunda.push(window.setTimeout(membual, 4_300));
    scene.add(podium.akar);
    podium.akar.updateMatrixWorld(true);
    // Lewat tombol, klik, atau ketukan di mana saja, asal sudah satu detik.
    const lewati = (e: Event) => { if (!podium || podium.siap || podium.umur < BOLEH_LEWAT) return; if (e instanceof KeyboardEvent && !["Space", "Enter", "Escape"].includes(e.code)) return; e.preventDefault(); podium.lewati(); };
    container.addEventListener("pointerdown", lewati);
    addEventListener("keydown", lewati);
    lepas.push(() => { container.removeEventListener("pointerdown", lewati); removeEventListener("keydown", lewati); });
    if (!podium.siap) tunda.push(window.setTimeout(() => { if (podium && !podium.siap) container.append(lewat); }, BOLEH_LEWAT * 1000));
  }
  /** Seluruh gambar setelah balapan: podium, pantainya, dan kameranya. */
  function gambarPodium(dt: number) {
    const p = podium!;
    const w = container.clientWidth;
    const tinggi = container.clientHeight;
    p.perbarui(dt * Math.min(4, uji.cepat), t);
    if (p.siap && tampilTabel) tampilTabel();
    geserHasil += ((p.siap && w > tinggi ? 1 : 0) - geserHasil) * (1 - Math.exp(-dt * 4));
    p.aturKamera(kamera, w, tinggi, geserHasil, t);
    efek.perbarui(dt);
    dunia.perbarui(t, kamera.position, []);
    if (dunia.surya.castShadow) { const c = p.titikPusat; dunia.surya.target.position.copy(c); dunia.surya.position.copy(c).addScaledVector(arahSurya, 130); }
    emote?.perbarui();
    renderer.render(scene, kamera);
  }

  /** Kalimat di layar hasil tentang Ghost yang tadi menemani. */
  function lawanGhost(): string | null {
    if (!hantu || aku.total === null || aku.perkiraan) return null;
    const beda = hantu.rek.ms - aku.total;
    const d = (Math.abs(beda) / 1000).toFixed(1).replace(".", ",");
    return beda > 0 ? `Kamu ngalahin ${hantu.nama}, lebih cepat ${d} detik!` : beda === 0 ? `Sama persis dengan ${hantu.nama}!` : `Kurang ${d} detik lagi dari ${hantu.nama}`;
  }

  function kabar() {
    if (r.waktu < 3 || aku.total !== null) return;
    const kini = new Set(r.peserta.filter((p) => p !== aku && p.posisi < aku.posisi).map((p) => p.id));
    for (const p of r.peserta) {
      if (p === aku) continue;
      if (kini.has(p.id) && !depan.has(p.id)) {
        kart.get(p.id)!.senang();
        if (t - kabarSalip > 3) { kabarSalip = t; notif.kabari("info", `${p.nama} nyalip kamu!`); }
      } else if (!kini.has(p.id) && depan.has(p.id)) kart.get(p.id)!.melirik(Math.sign(aku.kart.di.d - p.kart.di.d) || 1);
    }
    depan = kini;
    const n = aku.lap.length;
    if (n > arahPasti) {
      arahPasti = n;
      const lap = aku.lap[n - 1]!;
      const terbaikSemua = Math.min(...r.peserta.flatMap((p) => p.lap));
      const tercepat = !kejar && lap <= terbaikSemua && lap < rekorLap;
      if (n === r.data.lap - 1) notif.kabari("info", "Lap terakhir!");
      else if (tercepat) notif.kabari("info", "Lap tercepat!");
      if (hantu && !kejar && n <= hantu.rek.lap.length) { const beda = aku.lap.reduce((a, b) => a + b, 0) - hantu.pemutar.saatLap(n); hud.selisih(`${hantu.nama}  ${selisihTeks(beda)}`, beda < 0); }
      rekorLap = Math.min(rekorLap, lap);
      if (aku.total === null) bunyi.lap({ terakhir: n === r.data.lap - 1, tercepat });
    }
  }

  function gambar(dt: number, f: number) {
    if (podium) return gambarPodium(dt);
    for (const p of r.peserta) {
      const k = p.kart;
      const a = tadi.get(p.id) ?? k;
      const x = a.x + (k.x - a.x) * f;
      const z = a.z + (k.z - a.z) * f;
      const y = a.y + (k.y - a.y) * f + (jurus3d?.angkat(p.id) ?? 0);
      const arah = a.arah + selisihSudut(k.arah, a.arah) * f;
      const v = laju(k);
      const g = kart.get(p.id)!;
      const lereng = j.semua[k.di.r]!.lereng[k.di.i]! + lerengSirip(j, k.di, k.sirip);
      g.perbarui(dt, {
        x, y, z, arah, v, medan: k.medan, camarPegang: k.camar > 0, setir: k.setir, drift: k.drift, boost: k.boost > 0, t, udara: k.udara || k.camar > 0, tanah: tanahKart(k, j) ?? (data.air > -50 ? data.air : -99),
        lereng: k.udara ? Math.max(-0.5, Math.min(0.5, k.vy / Math.max(6, v))) : lereng, pusing: k.pusing, gaya: k.gaya, kasar: k.medan === "kayu" ? 0.035 : k.medan === "gembur" || k.medan === "rumput" ? 0.05 : k.medan === "batu" ? 0.028 : 0.018,
        rem: p === aku ? remku && v > 1 : v < (lajuTadi.get(p.id) ?? 0) - 0.12,
      });
      lajuTadi.set(p.id, v);
      // Asap ban dan percikan drift. Warnanya menunjukkan tingkat boost.
      if (k.drift !== 0 && Math.random() < dt * 34) {
        const tingkat = tingkatDrift(k, j);
        for (const s of [-0.65, 0.65]) {
          const bx = x - Math.cos(arah) * 0.85 - Math.sin(arah) * s;
          const bz = z - Math.sin(arah) * 0.85 + Math.cos(arah) * s;
          efek.semprot(bx, y + 0.2, bz, debu(p), 1, { besar: 0.2, sebar: 0.7, naik: 0.8, lama: 0.5 });
          if (tingkat) efek.semprot(bx, y + 0.25, bz, tingkat === 1 ? C.kunyit : "#FF5A3D", 2, { besar: 0.13, sebar: 2, naik: 2.6, lama: 0.4, jatuh: 9 });
        }
      }
      // Debu tipis di belakang roda, lebih tebal di medan lambat.
      const lambat = k.medan === "gembur" || k.medan === "rumput" || k.medan === "lumpur" || k.medan === "air";
      if (!k.udara && k.camar <= 0 && v > 6 && k.medan !== "aspal" && k.medan !== "batu" && Math.random() < dt * (lambat ? 26 : 13) && g.akar.position.distanceTo(kamera.position) < 45)
        efek.semprot(x - Math.cos(arah) * 1.1 + (Math.random() - 0.5) * 1.3, y + 0.15, z - Math.sin(arah) * 1.1 + (Math.random() - 0.5) * 1.3, debu(p), 1, { besar: lambat ? 0.3 : 0.2, naik: 0.9, lama: 0.55, sebar: 0.8, jatuh: k.medan === "air" || k.medan === "lumpur" ? 7 : 0 });
      if (p === aku) kameraIkut(dt, x, y, z, arah, k.boost > 0);
    }
    if (uji.sudut) { kamera.position.set(...uji.sudut.dari); kamera.lookAt(...uji.sudut.ke); }
    efek.perbarui(dt);
    barang?.perbarui(dt, t, kart, kamera.position);
    if (r.barang) {
      jurus3d!.perbarui(dt, t, kart);
      const b = r.barang;
      const tanda = b.tanda();
      const siripnya = b.sirip();
      // Pulaunya bergetar sejak tandanya muncul, paling kuat saat siripnya terangkat.
      const goyang = tanda?.ke === 3 ? 0.35 + (3 - tanda.sisa) * 0.12 : siripnya > 0 && siripnya < 1 ? 1 : b.fase === 3 ? 0.12 : 0;
      dunia.babak?.({ air: b.air(), sirip: siripnya, goyang, bangun: b.fase === 3 || (tanda?.ke === 3 && tanda.sisa < 1.2) });
      if (goyang > 0.12 && !settings.reducedMotion && selesai === "belum") guncang = Math.max(guncang, goyang * 0.32);
      hud.aturTanda(aku.total === null ? tanda : null, b.fase >= 2);
      hud.aturJurus(aku.jurusSisa > 0 ? "jalan" : aku.jurusSudah ? "habis" : b.jurus.boleh(aku) ? "siap" : "tunggu", aku.jurus ? aku.jurusSisa / LAMA_JURUS[aku.jurus] : 0);
    }
    dunia.perbarui(t, kamera.position, r.peserta.map((p) => ({ x: p.kart.x, y: p.kart.y, z: p.kart.z, udara: p.kart.udara })));
    if (dunia.surya.castShadow) {
      // Kotak bayangan digeser per kelipatan supaya tepinya tidak berkedip.
      const pusat = uji.sudut ? { x: uji.sudut.ke[0], y: uji.sudut.ke[1], z: uji.sudut.ke[2] } : kart.get(AKU)!.akar.position;
      const [cx, cz] = [Math.round((pusat.x + Math.cos(arahKamera) * 19) / 2) * 2, Math.round((pusat.z + Math.sin(arahKamera) * 19) / 2) * 2];
      dunia.surya.target.position.set(cx, pusat.y, cz);
      dunia.surya.position.set(cx, pusat.y, cz).addScaledVector(arahSurya, 130);
    }
    for (const p of r.peserta) {
      const g = kart.get(p.id)!;
      g.jarak(g.akar.position.distanceTo(kamera.position));
      if (p === aku) continue;
      // Kart yang menempel ke kamera memudar, supaya jalan tetap kelihatan.
      let o = Math.max(0.1, Math.min(1, (g.akar.position.distanceTo(kamera.position) - 3) / 3.2));
      if (p.manusia && aku.total === null && Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z) < 3.2) o = Math.min(o, 0.45);
      g.tembus(o);
    }
    if (bareng) tandaiOrang(bareng.orang);
    emote?.perbarui();
    gambarHantu(dt, f);
    renderer.render(scene, kamera);
  }
  let sisiHantu = 0;
  function gambarHantu(dt: number, f: number) {
    if (!hantu) { hud.titikGhost(null); return; }
    // Waktunya sama dengan waktu balapan, jadi dia berangkat tepat saat GO.
    const ms = (r.waktu - DT + f * DT) * 1000 - (kejar ? aku.lapMulai : 0);
    hantu.perbarui(dt, ms, t, kamera.position, selesai === "belum" ? efek : null);
    const s = hantu.kini;
    // Di balik kabut tidak perlu digambar sama sekali.
    if (selesai === "tampil" || Math.hypot(s.x - kamera.position.x, s.z - kamera.position.z) > (hemat ? 150 : 260)) hantu.akar.visible = false;
    hud.titikGhost(s.selesai ? null : s);
    // Desir halus hanya saat saling menyalip dalam jarak dekat.
    const k = aku.kart;
    const depan = (s.x - k.x) * Math.cos(k.arah) + (s.z - k.z) * Math.sin(k.arah);
    const dekat = Math.hypot(s.x - k.x, s.z - k.z) < 9;
    if (dekat && !s.selesai && r.waktu > 2 && sisiHantu !== 0 && Math.sign(depan) !== sisiHantu) bunyi.desir();
    sisiHantu = dekat ? Math.sign(depan) : 0;
  }
  const kanan = new THREE.Vector3();
  const arahSurya = dunia.surya.position.clone().normalize();
  /** Berdua labelnya merah muda seperti biasa. Ramai-ramai memakai warna pemainnya, sama dengan di lobby. */
  const warnaLabel = (p: Peserta) => { const pid = pengemudi(p.id).pid; return ramai && pid !== undefined ? ([WARNA_PEMAIN[pid]!, TINTA_PEMAIN[pid]!] as const) : undefined; };
  /** Label nama tiap pemain. Yang di luar layar jadi panah di tepi, paling banyak dua yang terdekat. */
  function tandaiOrang(orang: readonly Peserta[]) {
    if (selesai === "tampil") return hud.tandai([]);
    const w = container.clientWidth;
    const tinggi = container.clientHeight;
    const isi = orang.map((p) => {
      v3.set(p.kart.x, p.kart.y + 2.9, p.kart.z).project(kamera);
      const belakang = v3.z > 1;
      const x = ((belakang ? -v3.x : v3.x) * 0.5 + 0.5) * w;
      const y = (-v3.y * 0.5 + 0.5) * tinggi;
      return { id: p.id, nama: p.nama, warna: warnaLabel(p), x, y, luar: belakang || x < 60 || x > w - 60 || y < 40 || y > tinggi, jauh: Math.hypot(p.kart.x - aku.kart.x, p.kart.z - aku.kart.z) };
    }).sort((a, b) => a.jauh - b.jauh);
    const panah = isi.filter((x) => x.luar).slice(0, 2);
    const naik = { kiri: 0, kanan: 0 };
    /** Label yang sudah ditaruh. Yang lebih dekat didahulukan, sisanya naik setingkat supaya tidak bertumpuk. */
    const terpasang: { x: number; y: number; l: number }[] = [];
    hud.tandai(isi.filter((x) => !x.luar || panah.includes(x)).map((x) => {
      if (!x.luar) {
        if (!ramai) return x;
        const l = 15 + x.nama.length * 5.6;
        let y = x.y;
        for (let n = 0; n < orang.length && terpasang.some((q) => Math.abs(q.x - x.x) < q.l + l && Math.abs(q.y - y) < 32); n++) y -= 33;
        terpasang.push({ x: x.x, y, l });
        return { ...x, y };
      }
      const sisi = x.x < w / 2 ? "kiri" : "kanan";
      return { ...x, x: sisi === "kiri" ? 70 : w - 70, y: tinggi * (ramai ? 0.56 : 0.45) + 46 * naik[sisi]++ };
    }));
  }
  function kameraIkut(dt: number, x: number, y: number, z: number, arah: number, boost: boolean) {
    const k = aku.kart;
    const v = Math.hypot(k.vx, k.vz);
    // Kamera condong ke arah laju, jadi saat drift badan kart kelihatan menyamping.
    const hadap = v > 5 ? arah + selisihSudut(Math.atan2(k.vz, k.vx), arah) * 0.65 : arah;
    const akhir = selesai === "tampil" || (aku.total !== null && !latihan);
    if (akhir) {
      // Setelah finish kamera pindah ke depan samping, sampai podiumnya siap.
      sudutAkhir += dt * 0.12;
      arahKamera += selisihSudut(arah + Math.PI - 0.62 + Math.sin(sudutAkhir) * 0.35, arahKamera) * (1 - Math.exp(-dt * 1.9));
    }
    else arahKamera += selisihSudut(hadap, arahKamera) * (1 - Math.exp(-dt * 6.5));
    const lihat = masukan.lihatBelakang && !akhir ? arahKamera + Math.PI : arahKamera;
    // Hitung mundur: kamera turun dari atas ke belakang kart.
    const turun = latihan || settings.reducedMotion ? 0 : Math.max(0, Math.min(1, (-r.waktu - 1.6) / 2)) ** 2;
    const mundur = 6.1 + turun * 13 - (akhir ? 0.5 : 0);
    const tinggi = 3.3 + turun * 11 - (akhir ? 1.1 : 0);
    // Naik turunnya kamera lebih lambat daripada kart, jadi loncatan terasa.
    tinggiKamera += (y - tinggiKamera) * (1 - Math.exp(-dt * (aku.kart.udara ? 3.2 : 9)));
    if (Math.abs(y - tinggiKamera) > 14) tinggiKamera = y;
    const gx = settings.reducedMotion ? 0 : (Math.random() - 0.5) * guncang * 0.5;
    guncang *= Math.exp(-dt * 9);
    kamera.position.set(x - Math.cos(lihat) * mundur + gx, tinggiKamera + tinggi + gx * 0.6, z - Math.sin(lihat) * mundur);
    // Lihat sedikit ke atas saat menanjak dan ke bawah saat menurun.
    lerengKamera += ((j.semua[k.di.r]!.lereng[k.di.i]! || 0) - lerengKamera) * (1 - Math.exp(-dt * 3));
    kamera.lookAt(x + Math.cos(lihat) * 4.2, tinggiKamera + 1.2 + (y - tinggiKamera) * 0.5 + lerengKamera * 4 * (akhir ? 0 : 1), z + Math.sin(lihat) * 4.2);
    // Lap 3: kura-kuranya bangun, jadi cakrawalanya ikut berayun pelan.
    if (r.barang?.fase === 3 && !settings.reducedMotion && !akhir) kamera.rotateZ(Math.sin(t * 1.15) * 0.016);
    const ingin = settings.reducedMotion ? 62 : 61 + Math.min(1, v / j.T.kecepatanMaks) * 5 + (boost ? 9 : 0);
    fov += (ingin - fov) * (1 - Math.exp(-dt * 6));
    if (Math.abs(kamera.fov - fov) > 0.02) { kamera.fov = fov; kamera.updateProjectionMatrix(); }
  }

  // Semua shader disusun di belakang layar loading, jadi tidak ada yang tersendat saat balapan mulai.
  let siapGambar = muat === null;
  const gambarSiap = () => { if (siapGambar || !hidup) return; siapGambar = true; muat!.selesai(); };
  if (muat) {
    muat.kemajuan(0.8);
    renderer.compileAsync(scene, kamera).then(gambarSiap, gambarSiap);
    tunda.push(window.setTimeout(gambarSiap, 5_000));
  }
  function loop(saat: number) {
    if (!hidup) return;
    bingkai = requestAnimationFrame(loop);
    const mentah = (saat - lalu) / 1000;
    lalu = saat;
    // Sendirian, jamnya ikut menunggu. Berdua, lampunya sudah ditahan server sampai dua-duanya siap.
    if (!siapGambar) {
      if (berdua && ctx.serverNow() - mulaiAt > -800) gambarSiap(); else { if (!berdua) geserWaktu += mentah * 1000; return; }
    }
    const dt = Math.min(0.1, Math.max(0, mentah));
    t += dt;
    const berhenti = !berdua && (jedaSendiri || !putar.hidden);
    if (berhenti) geserWaktu += mentah * 1000;
    // Setelah finish, setengah detik gerak lambat. Waktunya sudah tercatat, jadi tidak ada yang berubah.
    if (lambat > 0 && !berhenti) { lambat -= mentah; geserWaktu += mentah * 1000 * 0.65; }
    if (uji.cepat > 1 && !berhenti) geserWaktu -= mentah * 1000 * (uji.cepat - 1);
    let target = (ctx.serverNow() - ctx.startAt - geserWaktu) / 1000;
    let n = Math.floor((target - r.waktu) / DT + 1e-6);
    // Sendirian: layar yang tersendat tidak membuat kart melompat. Berdua: jam server yang menang.
    if (bareng) { target = (ctx.serverNow() - mulaiAt) / 1000; n = bareng.kejar(); }
    else { const batas = 12 * uji.cepat; if (n > batas) { geserWaktu += (n - batas) * DT * 1000; n = batas; } }
    if (uji.beku) { n = 0; geserWaktu += mentah * 1000; for (const p of r.peserta) tadi.set(p.id, { x: p.kart.x, y: p.kart.y, z: p.kart.z, arah: p.kart.arah }); }
    for (let i = 0; i < n; i++) langkah();
    const nyala = r.waktu < -3 ? 0 : r.waktu < 0 ? Math.min(3, Math.floor(r.waktu + 4)) : r.waktu < 1.2 ? 4 : -1;
    if (!latihan && hud.aturLampu(nyala)) {
      dunia.lampu(Math.max(0, nyala));
      bunyi.lampu(nyala);
    }
    kabar();
    hud.perbarui(r, aku, peta === 0 ? Math.round(Math.hypot(aku.kart.vx, aku.kart.vz) * 3.6) : null);
    if (selesai !== "tampil") bareng?.kirimBerkala();
    notif.perbarui(berhenti ? 0 : dt);
    gambar(dt, Math.min(1, Math.max(0, (target - r.waktu) / DT)));
    // Gambar pertama yang paling berat, karena semua shader disusun di situ.
    if (++bingkaiKe === 3) bareng?.sudahMuat();

    kanan.setFromMatrixColumn(kamera.matrixWorld, 0);
    bunyi.gambar(dt, kamera.position, kanan, berhenti);

    // Kualitas turun sendiri kalau berat terus selama 3 detik.
    pelan = mentah > 1 / 34 && mentah < 0.5 ? pelan + mentah : Math.max(0, pelan - mentah * 2);
    if (pelan > 3 && rasio > 0.8) { rasio = Math.max(0.75, rasio * 0.75); renderer.setPixelRatio(rasio); ukur(); pelan = 0; }
  }
  if (latihan) hud.aturLampu(-1);
  bingkai = requestAnimationFrame(loop);

  return {
    pause() { jedaSendiri = true; masukan.lepas(); },
    resume() { jedaSendiri = false; lalu = performance.now(); },
    destroy() {
      if (!hidup) return;
      hidup = false;
      cancelAnimationFrame(bingkai);
      tunda.forEach(clearTimeout);
      lepas.forEach((f) => f());
      pantau.disconnect();
      masukan.hancur();
      emote?.hancur();
      bunyi.hancur();
      hud.hancur();
      muat?.el.remove();
      for (const k of kart.values()) k.lepas();
      buang(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      container.replaceChildren();
    },
  };
}
