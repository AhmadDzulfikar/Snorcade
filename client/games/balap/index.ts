import type { GameContext, GameInstance } from "../../../shared/machines";
import { h } from "../../ui/dom";

/** Sementara, sampai arena go-kart jadi di Tahap C. */
export function mount(ctx: GameContext): GameInstance {
  ctx.container.append(h("h2", {}, "Arena lagi disiapkan"));
  ctx.finish(null);
  return { pause() {}, resume() {}, destroy() { ctx.container.replaceChildren(); } };
}
