import { APP_NAME, ROOM_MAX } from "../shared/config";
import { lookAcak, NAMA_MAKS, type Profile, rapikanNama } from "../shared/look";
import type { AlasanTolak } from "../shared/protocol";
import { kodeBaru, POLA_KODE } from "../shared/room";
import { audio } from "./audio";
import { bacaProfil, bahanProfil, roomTerakhir, simpanProfil, simpanRoom } from "./simpanan";
import { halamanDepan, layarDepan } from "./ui/depan";
import { editorKarakter, pilihJenis } from "./ui/editor";
import { h } from "./ui/dom";
import { pasangTombolSuara } from "./ui/tombolSuara";
import "./style.css";

document.title = APP_NAME;
audio.siapkan();
pasangTombolSuara();
// Alat bantu tes. Build production membuang blok ini sepenuhnya.
if (import.meta.env.DEV || import.meta.env.MODE === "uji") Object.assign(window, { __audio: audio, __ramai: () => import("./audio/ramai") });
// Cegah pinch zoom di Safari, yang mengabaikan user-scalable.
for (const e of ["gesturestart", "gesturechange"]) document.addEventListener(e, (ev) => ev.preventDefault(), { passive: false });

const app = document.getElementById("app")!;
const roomDiUrl = () => { const r = (new URLSearchParams(location.search).get("room") ?? "").toUpperCase(); return POLA_KODE.test(r) ? r : null; };
function aturUrl(room: string | null) {
  const u = new URL(location.href);
  if (room) u.searchParams.set("room", room); else u.searchParams.delete("room");
  u.searchParams.delete("ke");
  history.replaceState(null, "", u);
}

function masuk(profil: Profile, room: string, kabar?: string) {
  simpanProfil(profil);
  simpanRoom(room);
  aturUrl(room);
  app.replaceChildren(halamanDepan("sebentar", h("h2", {}, "Bangunin hewannya...")));
  void import("./ruang").then((m) => m.bukaRuang({ app, room, profil, kabar, onSelesai: (alasan) => (alasan ? berhenti(alasan) : (aturUrl(null), depan())) }))
    .catch(() => pesan("Gagal memuat", "Cek koneksimu, lalu coba lagi.", "Coba lagi", () => location.reload()));
}

function depan() {
  const diajak = roomDiUrl();
  app.replaceChildren(layarDepan({
    diajak: diajak !== null, terakhir: roomTerakhir(),
    masuk: (pilih, foto) => {
      // Yang ditempel link photobooth: ikuti ke photobooth, sama seperti membuka linknya.
      if (pilih && foto) { location.href = `/?room=${pilih}&ke=foto`; return; }
      const tujuan = pilih ?? diajak ?? kodeBaru();
      const p = bacaProfil();
      if (p) masuk(p, tujuan); else kenalan(tujuan);
    },
  }));
}

/** Link ajakan photobooth: langsung ke mesinnya, tanpa mampir ke lobby. */
const keFoto = () => new URLSearchParams(location.search).get("ke") === "foto";
function foto(profil: Profile, room: string) {
  simpanProfil(profil);
  simpanRoom(room);
  app.replaceChildren(halamanDepan("sebentar polos", h("h2", {}, "Kuda nilnya lagi mangap...")));
  void import("./foto/langsung").then((m) => m.bukaLangsung({ app, room, profil, keLobby: (kabar) => masuk(bacaProfil() ?? profil, room, kabar), onPindah: (r) => { location.href = `/?room=${r}&ke=foto`; }, onBerhenti: (a) => (a ? berhenti(a) : (aturUrl(null), depan())) }))
    .catch(() => pesan("Gagal memuat", "Cek koneksimu, lalu coba lagi.", "Coba lagi", () => location.reload()));
}
/** Belum punya karakter: cukup isi nama. Karakternya dipilihkan, dan bisa diganti nanti di lobby. */
function namaDulu(room: string) {
  const isi = h("input", { class: "isian", "aria-label": "Nama kamu", placeholder: "Nama kamu", maxlength: NAMA_MAKS * 2, autocomplete: "off", spellcheck: "false" });
  isi.addEventListener("input", () => { const r = rapikanNama(isi.value); if (r !== isi.value) isi.value = r; });
  const form = h("form", { class: "kolom" }, isi, h("button", { class: "tombol utama", type: "submit" }, "Masuk photobooth"));
  form.addEventListener("submit", (e) => { e.preventDefault(); const name = isi.value.trim(); if (!name) { isi.classList.remove("goyang"); void isi.offsetWidth; isi.classList.add("goyang"); isi.focus(); return; } foto({ name, look: lookAcak(Math.random() < 0.5 ? "cowok" : "cewek") }, room); });
  app.replaceChildren(halamanDepan("polos", h("h1", {}, "Photobooth"), h("p", {}, "Kamu diajak foto bareng. Isi nama dulu, ya."), form));
  isi.focus();
}

/** Pertama kali, atau karakternya masih versi lama: pilih cowok atau cewek dulu, baru detailnya. */
function kenalan(tujuan: string) {
  const { name, bawaan } = bahanProfil();
  const halaman = h("main", { class: "halamanEditor" }, pilihJenis(bawaan, (look) =>
    halaman.replaceChildren(editorKarakter({ awal: { name, look }, tombol: "Masuk lobby", onSelesai: (baru) => masuk(baru, tujuan) }))));
  app.replaceChildren(halaman);
}

function pesan(judul: string, isi: string, tombol: string, aksi: () => void) {
  app.replaceChildren(halamanDepan("", h("h2", {}, judul), h("p", {}, isi), h("button", { class: "tombol utama", onclick: aksi }, tombol)));
}
function berhenti(alasan: AlasanTolak) {
  if (alasan === "penuh") pesan("Room-nya sudah penuh", `Isinya paling banyak ${ROOM_MAX} orang.`, "Ke halaman depan", () => { aturUrl(null); depan(); });
  else if (alasan === "tab-lain") pesan("Pindah ke tab lain", "Kamu membuka room ini di tab lain.", "Main di sini saja", () => location.reload());
  else pesan("Ada versi baru", "Muat ulang sebentar, ya.", "Muat ulang", () => location.reload());
}

// Refresh saat sudah punya profil langsung kembali ke room yang sama.
const room = roomDiUrl();
const profil = bacaProfil();
if (room && keFoto()) { if (profil) foto(profil, room); else namaDulu(room); } else if (room && profil) masuk(profil, room); else depan();
