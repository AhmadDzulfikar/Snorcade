import type { Net } from "../net/net";
import { h } from "./dom";

/** Hanya dimuat saat development, dengan ?debug=1 */
export function panelDebug(net: Net) {
  const info = h("pre", {});
  const lag = h("button", { onclick: () => { net.lag = net.lag ? 0 : 150; } }, "Delay 150 ms");
  const el = h("div", { class: "debug" }, info, lag, h("button", { onclick: () => net.putusSebentar(5000) }, "Putus 5 detik"));
  let bingkai = 0;
  let lalu = { masuk: 0, keluar: 0 };
  let hidup = true;
  const hitung = () => { bingkai++; if (hidup) requestAnimationFrame(hitung); };
  hitung();
  const timer = setInterval(() => {
    info.textContent = `ping ${net.ping} ms\nfps ${bingkai}\nmasuk ${net.hitung.masuk - lalu.masuk}/dtk\nkeluar ${net.hitung.keluar - lalu.keluar}/dtk\ndelay ${net.lag} ms`;
    bingkai = 0;
    lalu = { ...net.hitung };
  }, 1000);
  return { el, hancur: () => { hidup = false; clearInterval(timer); el.remove(); } };
}
