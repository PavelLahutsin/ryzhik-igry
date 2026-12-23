import { el } from "../../shared/dom";

/**
 * Load a level's lazy pack (thing pictures, the feed mode, the level list).
 * A fast back or unmount must not build into a stage that is already gone; a
 * failed load (offline chunk) offers one big «try again» button instead of an
 * empty field. While the pack is on its way a short line keeps the child company.
 */
export function loadPack<T>(stage: HTMLElement, load: () => Promise<T>, build: (pack: T) => void, disposed: () => boolean): void {
  let failBox: HTMLElement | null = null;
  const waiting = el("p", { class: "so-wait", attrs: { role: "status" }, text: "Секундочку…" });
  const attempt = (): void => {
    failBox?.remove();
    failBox = null;
    if (!disposed() && stage.isConnected) stage.append(waiting);
    void load()
      .then((pack) => {
        waiting.remove();
        if (disposed() || !stage.isConnected) return;
        build(pack);
      })
      .catch(() => {
        waiting.remove();
        if (disposed() || !stage.isConnected || failBox) return;
        failBox = el("div", { class: "so-load" }, [
          el("p", { class: "so-ask", text: "Картинки не загрузились. Попробуй ещё раз!" }),
          el("button", { class: "btn btn--play", attrs: { type: "button" }, on: { click: attempt } }, [el("span", { text: "Ещё раз" })]),
        ]);
        stage.append(failBox);
      });
  };
  attempt();
}
