import { gabungOpsi, type GameInstance, type MachineDefinition, type OrangTunggu, pisahOpsi, type Player } from "../../shared/machines";
import { lookAcak, type Profile } from "../../shared/look";
import type { Sesi } from "../../shared/protocol";
import { audio } from "../audio";
import type { Net } from "../net/net";
import type { Warga } from "../warga";
import { h } from "../ui/dom";
import { tombolIkon } from "../ui/ikon";
import { bacaPilihan, simpanPilihan } from "../simpanan";
import { RuangTunggu } from "./ruangTunggu";

export interface OpsiPengelola {
  induk: HTMLElement;
  net: Net;
  def: MachineDefinition;
  warga: Warga;
  profil: () => Profile;
  ajak: () => Promise<boolean>;
  onBaju: () => void;
  /** Keadaan mesin saat kita balik setelah refresh. */ sesi: Sesi | null;
  /** Game mulai atau berhenti tampil, supaya lobby bisa tidur. */ onMain: (v: boolean) => void;
  onTutup: () => void;
  tenang: boolean;
}
type Fn = (isi: unknown, dari: number | null) => void;

/** Mengurus satu mesin dari dibuka sampai ditutup: waiting room, permainan, hasil. */
export class Pengelola {
  readonly el = h("div", { class: "layarMesin" });
  private tunggu: RuangTunggu;
  private sesi: Sesi;
  private layar: "tunggu" | "main" | "hasil" = "tunggu";
  private solo = false;
  private game: GameInstance | null = null;
  private wadah: HTMLElement | null = null;
  private pendengar = new Map<string, Set<Fn>>();
  private muatan: ReturnType<MachineDefinition["load"]>;
  private giliran = 0;
  private opsi: number;
  private opsiDikirim: number | null = null;
  private bawaan: number;
  private lepas: (() => void)[] = [];
  /** Seed permainan yang sedang tampil. Berubah berarti pesertanya berubah saat hitung mundur. */
  private seed = -1;
  /** Permainan orang lain di mesin ini sudah sampai mana. */ private tonton: { lap: number; dari: number } | null = null;
  /** Hasil dari server sudah sampai ke game, walau tabelnya mungkin belum tampil. */
  private hasilMasuk = false;

  constructor(private o: OpsiPengelola) {
    const { def, net } = o;
    const p = bacaPilihan(def.id);
    const awal = gabungOpsi(def.opsi, []);
    this.opsi = p.opsi !== undefined && p.opsi < def.opsi.reduce((n, g) => n * g.pilihan.length, 1) && pisahOpsi(def.opsi, p.opsi).every((i, k) => !def.opsi[k]!.pilihan[i]!.mati) ? p.opsi : awal;
    this.bawaan = Math.min(p.bawaan ?? Math.floor(Math.random() * (def.bawaan?.warna.length ?? 1)), (def.bawaan?.banyak ?? def.bawaan?.warna.length ?? 1) - 1);
    this.sesi = { mesin: def.id, pemain: Array.from({ length: def.kapasitas }, () => null), status: "waiting", hadir: [], siap: [], opsi: this.opsi, bawaan: [], ikut: [], pemilik: 0, usul: [], tenggat: null, mulaiAt: 0, seed: 0, hasil: null };
    if (o.sesi?.mesin === def.id) { this.sesi = o.sesi; this.opsi = o.sesi.opsi; }
    // Unduh gamenya selagi pemain membaca cara main.
    this.muatan = def.load();
    this.muatan.catch(() => {});
    this.tunggu = new RuangTunggu(def, {
      onKembali: () => this.tutup(),
      onBaju: () => { this.tarikKoin(); o.onBaju(); },
      onSiap: (v) => {
        if (!v) return this.tarikKoin();
        // Habis refresh di layar hasil: mesinnya masih di hasil, jadi dibuka lagi dulu.
        if (this.sesi.status === "result") o.net.kirim({ t: "lagi" });
        this.kirimSiap(true);
      },
      onSendiri: () => void this.mainSendiri(),
      onOpsi: (n) => { this.opsi = n; this.simpan(); this.kirimOpsi(); this.gambar(); },
      onUsul: (n) => o.net.kirim({ t: "usul", n }),
      // Dikirim walau koinnya belum masuk, supaya pasangan langsung melihat warna barunya.
      onBawaan: (n) => { this.bawaan = n; this.simpan(); this.kirimSiap(this.sesi.siap[this.kursi] === true); this.gambar(); },
      onAjak: o.ajak,
    }, o.tenang);
    this.lepas.push(net.on("sesi", (m) => { if (m.sesi.mesin === def.id) this.terima(m.sesi); }));
    this.lepas.push(net.on("game", (m) => { if (m.tipe === "tonton") { this.tonton = m.isi as { lap: number; dari: number }; this.gambar(); } else this.sebar(m.tipe, m.isi, m.dari); }));
    const terlihat = () => { if (this.solo) { if (document.hidden) this.game?.pause(); else this.game?.resume(); } };
    document.addEventListener("visibilitychange", terlihat);
    this.lepas.push(() => document.removeEventListener("visibilitychange", terlihat));
    this.el.append(this.tunggu.el);
    o.induk.append(this.el);
    this.masuk();
    this.gambar();
  }

  private get kursi() { return this.o.warga.kursi(this.o.def.id); }
  private dia(): OrangTunggu | null { return this.o.warga.lawan(this.o.def.id); }
  /** Kita ikut di permainan yang sedang berjalan, bukan menunggu putaran berikutnya. */
  private ikut(s: Sesi) { return s.ikut[this.kursi] === true; }

  /** Beri tahu server kita ada di mesin ini. Dipanggil lagi setelah reconnect. */
  masuk() {
    this.o.net.kirim({ t: "mesin", id: this.o.def.id });
    // Selalu dikirim, supaya refresh di tengah main sendiri tidak meninggalkan status lama di server.
    this.o.net.kirim({ t: "solo", v: this.solo });
    if (this.solo) return;
    // Jawaban server yang menentukan: kalau pasangan sudah di sini, pilihan dia yang berlaku.
    if (!this.sesi.hadir.some(Boolean)) this.o.net.kirim({ t: "opsi", n: this.opsi, awal: true });
    if (!this.sesi.siap[this.kursi]) this.kirimSiap(false);
  }
  sedangMain() { return this.layar === "main" || (this.sesi.status === "countdown" && this.ikut(this.sesi)); }
  /** Koneksi putus, atau tersambung lagi di tengah permainan. */
  koneksi(v: "putus" | "sambung") { this.sebar(v, null, null); }
  /** Profil atau keadaan pasangan berubah. */
  gambar() {
    if (this.layar !== "tunggu") return;
    const { o } = this;
    const p = o.profil();
    const { sesi } = this;
    const kamu = this.kursi;
    const orang = o.warga.diMesin(o.def.id);
    const jalan = (sesi.status === "countdown" || sesi.status === "playing") && !this.ikut(sesi) && sesi.pemain[kamu] === o.warga.kamu;
    this.tunggu.tampil({
      kamu, kursiDia: orang[0]?.kursi ?? -1, orang, ramai: orang.length > 1, penentu: orang.length < 2 || sesi.pemilik === kamu,
      tonton: jalan ? (this.tonton ?? { lap: 1, dari: 3 }) : null, sisa: () => (sesi.tenggat === null ? null : Math.max(0, (sesi.tenggat - o.net.serverNow()) / 1000)),
      aku: { nama: p.name, look: p.look, online: true, solo: false }, dia: this.dia(), sesi, opsi: this.opsi, bawaan: this.bawaan,
    });
  }
  tarikKoin() { if (this.sesi.siap[this.kursi] && this.sesi.status === "waiting") this.kirimSiap(false); }

  terima(s: Sesi) {
    // Permainan dua orang lain di mesin ini bukan urusan kita.
    if (!s.pemain.includes(this.o.warga.kamu) && s.status !== "waiting") return;
    const { status: tadi, mulaiAt } = this.sesi;
    this.sesi = s;
    if (this.solo) return;
    // Kabar lama dari server tidak boleh menimpa pilihan yang baru saja kita kirim.
    if (this.opsiDikirim === null || this.opsiDikirim === s.opsi) { this.opsiDikirim = null; this.opsi = s.opsi; }
    // Yang tidak ikut tetap di ruang tunggu, sambil melihat permainannya sudah sampai mana.
    if (s.status !== "countdown" && s.status !== "playing") this.tonton = null;
    else if (!this.ikut(s)) return this.gambar();
    // Ada yang mundur saat hitung mundur: pesertanya berubah, jadi permainannya dimuat ulang.
    if (s.status === "countdown" && this.layar === "main" && s.seed !== this.seed) return void this.mulai("berdua", s.seed, ++this.giliran);
    if (s.status === "countdown" && this.layar === "tunggu") {
      this.gambar();
      audio.emit("tunggu.nyala");
      this.o.onMain(true);
      // Beri waktu untuk melihat koin jatuh dan hewannya senang.
      const g = ++this.giliran;
      setTimeout(() => { if (g === this.giliran && this.sesi.status !== "waiting") void this.mulai("berdua", s.seed, g); }, 1400);
      return;
    }
    // Balapan sedang jalan dan kita baru masuk, misalnya habis refresh: langsung balik ke kart yang sama.
    if (s.status === "playing" && this.layar === "tunggu" && tadi !== "countdown") {
      this.o.onMain(true);
      void this.mulai("berdua", s.seed, ++this.giliran);
      return;
    }
    // Start diundur karena ada yang masih memuat.
    if (s.status === "countdown" && s.mulaiAt !== mulaiAt) this.sebar("diundur", s.mulaiAt, null);
    // Hitung mundur batal, atau server kehilangan balapannya.
    if (s.status === "waiting" && (tadi === "countdown" || (this.layar === "main" && !this.hasilMasuk))) { this.giliran++; this.bongkar(); this.o.onMain(false); }
    if (s.status === "result" && this.layar !== "tunggu") { this.hasilMasuk = true; this.sebar("hasil", s.hasil, null); }
    this.gambar();
  }

  tutup() {
    this.giliran++;
    this.bongkar();
    this.o.onMain(false);
    for (const f of this.lepas) f();
    this.tunggu.tutup();
    this.o.net.kirim({ t: "mesin", id: null });
    this.el.remove();
    this.o.onTutup();
  }

  private kirimOpsi() { this.opsiDikirim = this.opsi; this.o.net.kirim({ t: "opsi", n: this.opsi }); }
  private simpan() { simpanPilihan(this.o.def.id, { opsi: this.opsi, bawaan: this.bawaan }); }
  private kirimSiap(v: boolean) { this.o.net.kirim({ t: "siap", v, bawaan: this.bawaan }); }
  private sebar(tipe: string, isi: unknown, dari: number | null) { this.pendengar.get(tipe)?.forEach((f) => f(isi, dari)); }

  private async mainSendiri() {
    const g = ++this.giliran;
    this.solo = true;
    audio.emit("tunggu.koin");
    this.o.net.kirim({ t: "solo", v: true });
    this.o.onMain(true);
    await this.mulai("sendiri", Math.floor(Math.random() * 2 ** 31), g);
  }

  private async mulai(mode: "berdua" | "sendiri", seed: number, g: number) {
    const { o } = this;
    this.bongkar();
    this.hasilMasuk = false;
    this.layar = "main";
    this.seed = seed;
    const wadah = h("div", { class: "wadahGame" });
    const tutup = tombolIkon("tutup", "Keluar dari permainan", () => (mode === "sendiri" ? this.kembali() : this.tutup()));
    const layar = h("div", { class: "layarGame" }, wadah, tutup);
    this.wadah = layar;
    this.el.append(layar);
    let modul: Awaited<ReturnType<MachineDefinition["load"]>>;
    try { modul = await this.muatan; } catch {
      this.muatan = o.def.load();
      this.muatan.catch(() => {});
      return this.kembali();
    }
    if (g !== this.giliran) return;
    const kamu = this.kursi;
    const p = o.profil();
    const me: Player = { slot: kamu, name: p.name, look: p.look, pid: o.warga.kamu };
    // Tempatnya bisa sudah dikosongkan kalau orangnya lama hilang. Kart-nya tetap ada.
    const orang = mode === "sendiri" ? [me] : this.sesi.ikut.flatMap((v, k): Player[] => { if (k === kamu) return [me]; const x = o.warga.diKursi(o.def.id, k)?.profile; return v ? [{ slot: k, name: x?.name ?? (this.sesi.ikut.filter(Boolean).length > 2 ? "Teman" : "Dia"), look: x?.look ?? lookAcak("cowok"), pid: this.sesi.pemain[k] ?? undefined }] : []; });
    this.game = modul.mount({
      container: wadah, mode, seed, opsi: mode === "berdua" ? this.sesi.opsi : this.opsi,
      bawaan: mode === "berdua" ? this.sesi.bawaan : this.sesi.pemain.map(() => this.bawaan),
      startAt: mode === "berdua" ? this.sesi.mulaiAt : o.net.serverNow() + 4_600,
      serverNow: o.net.serverNow,
      me, orang, partner: orang.find((x) => x !== me) ?? null,
      send: (tipe, isi) => { if (mode === "berdua" && !(tipe === "pos" && o.net.sesak())) o.net.kirim({ t: "game", tipe, isi }); },
      on: (tipe, fn) => {
        const set = this.pendengar.get(tipe) ?? new Set();
        this.pendengar.set(tipe, set);
        set.add(fn);
        return () => set.delete(fn);
      },
      aturOpsi: mode === "sendiri" ? (n) => { this.opsi = n; this.simpan(); } : undefined,
      finish: (hasil, lain) => {
        o.def.catat?.(hasil, { opsi: mode === "berdua" ? this.sesi.opsi : this.opsi, nama: (id) => (id === "aku" ? p.name : (orang.find((x) => id === `p${x.slot}`)?.name ?? null)) });
        this.hasil(mode, lain?.lagi);
      },
      settings: { reducedMotion: o.tenang, quality: matchMedia("(pointer: coarse)").matches ? "low" : "high" },
    });
    // Balapannya bisa saja selesai selagi kita masih memuat.
    if (mode === "berdua" && this.sesi.status === "result") { this.hasilMasuk = true; this.sebar("hasil", this.sesi.hasil, null); }
  }

  private hasil(mode: "berdua" | "sendiri", lagi = "Main lagi") {
    if (this.layar !== "main") return;
    this.layar = "hasil";
    this.wadah?.append(h("div", { class: "tombolHasil" },
      h("button", { class: "tombol utama", onclick: () => { if (mode === "sendiri") void this.mainSendiri(); else { if (this.sesi.status === "result") this.o.net.kirim({ t: "lagi" }); this.kembali(); } } }, lagi),
      h("button", { class: "tombol", onclick: () => this.tutup() }, "Balik ke lobby")));
  }
  /** Balik ke waiting room mesin yang sama. */
  private kembali() {
    this.giliran++;
    this.bongkar();
    this.o.onMain(false);
    if (this.solo) { this.solo = false; this.o.net.kirim({ t: "solo", v: false }); }
    this.gambar();
  }
  private bongkar() {
    this.game?.destroy();
    this.game = null;
    this.wadah?.remove();
    this.wadah = null;
    this.pendengar.clear();
    this.layar = "tunggu";
  }
}
