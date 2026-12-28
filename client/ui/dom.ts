type Anak = Node | string | null | false;
type Props = { class?: string; onclick?: (e: MouseEvent) => void } & Record<string, unknown>;

/** Bikin elemen. String selalu jadi text node, tidak pernah HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...anak: Anak[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const a of anak) if (a !== null && a !== false) el.append(a);
  return el;
}
