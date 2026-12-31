import { APP_NAME, ROOM_MAX } from "../../shared/config";
import { TEKS_KUOTA } from "../../shared/kuota";
import { bacaKode, HURUF, type JawabanKode, PANJANG_KODE } from "../../shared/room";
import { HEWAN, hewanUtuh, type Mood } from "../art/hewan";
import { C, dataUrl, type Gambar, kotak } from "../art/svg";
import { audio } from "../audio";
import { idRahasia } from "../simpanan";
import { sebutJumlah } from "../warga";
import { h } from "./dom";

/** Papan huruf di perut katak terbuka: ubinnya pindah ke meja, jadi raknya tinggal enam lekukan kosong. */
const papanTerbuka = (g: Gambar): Gambar => ({ ...g, isi: g.isi + kotak(50, 146, 140, 56, 18, "#8A5A2E") + kotak(58, 153, 124, 42, 12, "#3C7657") + [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${64 + i * 19.400}" y="163" width="15" height="21" rx="4" fill="${C.tinta}" opacity=".35"/>`).join("") + kotak(46, 196, 148, 13, 6, "#8A5A2E") });
export interface Katak { el: HTMLButtonElement; /** Papan huruf di perutnya dibuka atau ditutup. */ papan(v: boolean): void; senang(): void }
/** Katak yang bisa dicolek sambil menunggu. */
export function katakColek(): Katak {
  const img = h("img", { alt: "", draggable: "false" });
  let timer = 0;
  let terbuka = false;
  const pasang = (mood: Mood) => { const g = hewanUtuh(HEWAN.katak, mood); img.src = dataUrl(terbuka ? papanTerbuka(g) : g); tombol.dataset.mood = mood; };
  const kenyal = (kelas: string) => { tombol.classList.remove("kaget", "lompat"); void tombol.offsetWidth; tombol.classList.add(kelas); };
  const tombol = h("button", { class: "colek", "aria-label": "Colek katak", onclick: () => {
    kenyal("kaget");
    const senang = tombol.dataset.mood !== "tidur";
    pasang(senang ? "senang" : "bangun");
    audio.emit("lobby.boing");
    if (senang) audio.emit("hewan.katak");
    clearTimeout(timer);
    timer = window.setTimeout(() => { if (terbuka) return pasang("bangun"); pasang("tidur"); tombol.classList.remove("kaget"); audio.emit("hewan.dengkur"); }, 3500);
  } }, img);
  pasang("tidur");
  return {
    el: tombol,
    papan(v) { terbuka = v; clearTimeout(timer); kenyal("kaget"); pasang(v ? "bangun" : "tidur"); audio.emit("lobby.boing"); },
    senang() { clearTimeout(timer); pasang("senang"); kenyal("lompat"); audio.emit("hewan.katak"); },
  };
}

let lobbyBuram: Promise<string> | null = null;
/** Kerangka semua halaman sebelum lobby: satu kartu di depan lobby yang diburamkan tipis. "polos" untuk link photobooth, yang tidak perlu mengunduh gambar lobby. */
export function halamanDepan(kelas: string, ...isi: (Node | null | false)[]) {
  const latar = h("div", { class: "latarDepan" });
  // Gambarnya menyusul, supaya tombolnya bisa langsung dipakai.
  if (!kelas.includes("polos")) lobbyBuram ??= import("../art/ruangan").then((m) => dataUrl(m.lobbyUtuh()));
  void lobbyBuram?.then((u) => { const i = new Image(); i.onload = () => { latar.style.backgroundImage = `url("${u}")`; latar.classList.add("siap"); }; i.src = u; }).catch(() => { lobbyBuram = null; });
  return h("main", { class: "depan" }, latar, h("div", { class: `kartuDepan ${kelas}` }, ...isi));
}

type KeadaanKode = "" | "mengecek" | "benar" | "salah";
/**
 * Enam ubin untuk kode room. Yang diketik sebenarnya satu kolom tak terlihat di atasnya, supaya keyboard HP dan tempel tetap jalan.
 * Room-nya dicek dulu, jadi salah ketik tidak pernah membuat room baru.
 */
function formKode(katak: Katak, masuk: (room: string, foto: boolean) => void, batal: () => void) {
  const isi = h("input", { class: "ketikKode", "aria-label": "Kode room", autocomplete: "off", spellcheck: "false", autocapitalize: "characters", enterkeyhint: "go" });
  const ubin = Array.from({ length: PANJANG_KODE }, () => h("i", {}));
  const nampan = h("div", { class: "nampanKode" }, ...ubin, isi);
  const kabar = h("p", { class: "kabarKode", role: "alert" });
  const kirim = h("button", { class: "tombol utama", type: "submit" }, "Masuk");
  let foto = false;
  let sibuk = false;
  let ulang = 0;
  const suasana = (k: KeadaanKode) => { nampan.dataset.keadaan = k; };
  const gambar = () => ubin.forEach((u, i) => { const x = isi.value[i] ?? ""; if (u.textContent !== x) { u.textContent = x; u.classList.toggle("isi", x !== ""); } u.classList.toggle("giliran", i === Math.min(isi.value.length, PANJANG_KODE - 1) && !sibuk); });
  const salah = (t: string) => { suasana(""); void nampan.offsetWidth; suasana("salah"); kabar.textContent = t; isi.focus(); };
  const cek = async () => {
    const k = bacaKode(isi.value);
    if (sibuk) return;
    if (!k) return salah(isi.value ? "Kodenya 6 huruf dan angka" : "Isi kodenya dulu, ya");
    sibuk = true;
    kirim.disabled = true;
    kabar.textContent = "";
    suasana("mengecek");
    gambar();
    const giliran = ++ulang;
    let status: JawabanKode | "gagal";
    try {
      // Gelombangnya sempat terlihat, walau servernya menjawab dalam sekejap.
      const [r] = await Promise.all([fetch(`/ada?room=${k.room}`, { headers: { "X-Kd-Id": idRahasia() } }), new Promise((ok) => setTimeout(ok, 350))]);
      status = r.ok || r.status === 429 || r.status === 503 ? ((await r.json()) as { status: JawabanKode }).status : "gagal";
    } catch { status = "gagal"; }
    sibuk = false;
    kirim.disabled = false;
    if (giliran !== ulang) return;
    if (status !== "ada") {
      salah({ "tidak ada": "Kodenya nggak ketemu. Cek lagi ya", penuh: `Room-nya sudah penuh, isinya ${ROOM_MAX} orang`, sering: "Pelan-pelan, coba lagi sebentar", kuota: TEKS_KUOTA, gagal: "Gagal mengecek kodenya. Cek koneksimu, lalu coba lagi" }[status]);
      return gambar();
    }
    suasana("benar");
    katak.senang();
    setTimeout(() => { if (giliran === ulang) masuk(k.room, foto); }, 700);
  };
  const terima = (teks: string) => {
    // Tempelan boleh berupa kode polos, kode dengan spasi, atau link lengkap.
    const k = bacaKode(teks);
    if (k) foto = k.foto;
    const baru = k?.room ?? [...teks.toUpperCase()].filter((x) => HURUF.includes(x)).slice(0, PANJANG_KODE).join("");
    const bertambah = baru.length > [...ubin].filter((u) => u.textContent).length;
    isi.value = baru;
    kabar.textContent = "";
    suasana("");
    if (bertambah) audio.emit("ui.tekan");
    gambar();
    if (baru.length === PANJANG_KODE && bertambah) void cek();
  };
  isi.addEventListener("input", () => { if (!sibuk) terima(isi.value); else gambar(); });
  isi.addEventListener("paste", (e) => { e.preventDefault(); if (!sibuk) terima(e.clipboardData?.getData("text") ?? ""); });
  isi.addEventListener("beforeinput", (e) => { if (sibuk) e.preventDefault(); });
  const tutup = () => { ulang++; batal(); };
  const form = h("form", { class: "kolom kolomKode", onkeydown: (e: Event) => { if ((e as KeyboardEvent).key === "Escape") tutup(); } }, h("h2", {}, "Kodenya apa?"), nampan, kabar, h("div", { class: "baris" }, kirim, h("button", { class: "tautan", type: "button", onclick: () => { audio.emit("ui.tekan"); tutup(); } }, "Batal")));
  form.addEventListener("submit", (e) => { e.preventDefault(); audio.emit("ui.tekan"); void cek(); });
  gambar();
  return { form, isi };
}

export function layarDepan(o: { diajak: boolean; terakhir: string | null; masuk: (room: string | null, foto?: boolean) => void }) {
  const lanjut = (room: string | null) => { audio.emit("ui.tekan"); o.masuk(room); };
  const katak = katakColek();
  const isi = h("div", { class: "isiDepan" });
  const utama = () => isi.replaceChildren(h("h1", {}, APP_NAME), h("p", {}, o.diajak ? "Kamu diajak main. Masuk, yuk!" : `Arcade kecil buat berdua, muat sampai ${sebutJumlah(ROOM_MAX)}.`), h("div", { class: "kolom" },
    h("button", { class: "tombol utama", onclick: () => lanjut(null) }, o.diajak ? "Masuk room" : "Bikin room"),
    o.diajak ? null : h("button", { class: "tombol", onclick: () => { audio.emit("ui.tekan"); katak.papan(true); const f = formKode(katak, (r, foto) => o.masuk(r, foto), () => { katak.papan(false); utama(); }); isi.replaceChildren(f.form); f.isi.focus(); } }, "Masuk pakai kode"),
    !o.diajak && o.terakhir !== null ? h("button", { class: "tautan", onclick: () => lanjut(o.terakhir) }, "Balik ke room terakhir") : null));
  utama();
  return halamanDepan("duaKolomDepan", katak.el, isi);
}
