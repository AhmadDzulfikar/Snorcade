import type { GameContext, GameInstance, PanggungTunggu } from "../../../shared/machines";
import { audio } from "../../audio";
import { h } from "../../ui/dom";
import "./tepuk.css";

const SASARAN = 20;

/** Ruang tunggunya cukup latar polos. Dua podium, tombol, dan koinnya sudah diurus lobby. */
export const panggungTepuk = (): PanggungTunggu => ({ latar: h("div", { class: "latarTepuk" }), el: h("div", {}), tampil() {}, tutup() {} });

export function mount(ctx: GameContext): GameInstance {
  const { me, partner, container, mode } = ctx;
  const dia = me.slot === 0 ? 1 : 0;
  const skor = [0, 0];
  let selesai = false;
  let jeda = false;
  const batang = [0, 1].map(() => h("i", {}));
  const angka = [0, 1].map(() => h("b", {}, "0"));
  const aba = h("p", { role: "status" }, "Siap-siap...");
  const tombol = h("button", { class: "tombolTepuk", disabled: true, onclick: () => tepuk() }, "TEPUK!");
  const nama = (s: number) => (s === me.slot ? me.name : partner?.name ?? "Kodok");
  container.append(h("div", { class: "tepuk" }, aba, ...[0, 1].map((s) => h("div", { class: "jalurTepuk" }, h("span", {}, nama(s)), h("div", {}, batang[s]!), angka[s]!)), tombol));

  const gambar = () => skor.forEach((n, s) => { angka[s]!.textContent = String(n); batang[s]!.style.width = `${(n / SASARAN) * 100}%`; });
  function akhir(pemenang: number) {
    if (selesai) return;
    selesai = true;
    tombol.disabled = true;
    aba.textContent = `${nama(pemenang)} menang!`;
    ctx.finish({ skor });
  }
  function tepuk() {
    if (selesai) return;
    audio.emit("ui.tekan");
    if (mode === "berdua") return ctx.send("tepuk", {});
    skor[me.slot]!++;
    gambar();
    if (skor[me.slot]! >= SASARAN) akhir(me.slot);
  }
  // Mulainya mengikuti jam server, jadi dua layar terbuka bersamaan.
  const jam = setInterval(() => {
    if (selesai || jeda || ctx.serverNow() < ctx.startAt) return;
    if (tombol.disabled) { tombol.disabled = false; aba.textContent = "Mulai!"; tombol.focus(); }
    if (mode === "sendiri" && Math.random() < 0.55) { skor[dia]!++; gambar(); if (skor[dia]! >= SASARAN) akhir(dia); }
  }, 100);
  const lepas = [
    ctx.on("skor", (isi) => { const x = (isi as { skor: [number, number] }).skor; skor[0] = x[0]; skor[1] = x[1]; gambar(); }),
    ctx.on("hasil", (isi) => { const x = (isi as { skor: [number, number] }).skor; akhir(x[0] >= x[1] ? 0 : 1); }),
  ];
  if (mode === "berdua") ctx.send("muat", {});
  return {
    pause() { jeda = true; },
    resume() { jeda = false; },
    // Semua yang dinyalakan harus dimatikan di sini.
    destroy() { clearInterval(jam); for (const f of lepas) f(); container.replaceChildren(); },
  };
}
