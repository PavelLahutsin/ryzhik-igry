import { el } from "../../shared/dom";
import { useStyles } from "../../shared/style";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { loadPack } from "./load";

/**
 * «Разложи по корзинкам»: the level list and every level pack (levels.ts,
 * the thing pictures, the feed mode) load only when the game opens. This
 * entry stays tiny — a waiting line, one «try again» button on a failed
 * chunk, and an unmount guard (see load.ts).
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  let disposed = false;
  let stop: (() => void) | null = null;
  const host = el("div", { class: "screen game--sortirovka" });
  root.append(host);
  loadPack(
    host,
    () => import("./game"),
    (pack) => {
      host.remove();
      stop = pack.mount(root);
    },
    () => disposed,
  );
  return () => {
    disposed = true;
    stop?.();
    host.remove();
  };
}
