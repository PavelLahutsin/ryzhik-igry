import { useStyles } from "../../shared/style";
import { navigate, startRouter, type Route } from "./router";
import { renderStart } from "./screens/start";
import { el } from "./ui/dom";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";

/** A screen chunk mounts itself and returns its cleanup. */
type Mount = (root: HTMLElement) => () => void;

/**
 * «Тайная картинка»: the Xonix-like game, ported as is from its own site.
 * Only the start screen lives in this chunk; the level list, the field, the
 * win card and the collection load on demand, so opening the game never
 * parses the engine or the renderer up front.
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  let cleanup: (() => void) | null = null;
  let gone = false;
  /** Bumped on every route change and on unmount: stale chunks are dropped. */
  let token = 0;
  /** Module promises by screen name; a failed load is forgotten so «Ещё раз» retries. */
  const cache = new Map<string, Promise<unknown>>();

  function loadModule<T>(key: string, make: () => Promise<T>): Promise<T> {
    let pending = cache.get(key) as Promise<T> | undefined;
    if (!pending) {
      pending = make().catch((error: unknown) => {
        cache.delete(key);
        throw error;
      });
      cache.set(key, pending);
    }
    return pending;
  }

  /** Loads a screen chunk; mounts it only if this route is still current. */
  function loadScreen(ticket: number, route: Route, loader: () => Promise<Mount>): void {
    const boot = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]);
    root.append(boot);
    loader().then(
      (mountScreen) => {
        if (gone || ticket !== token) return;
        boot.remove();
        cleanup = mountScreen(root);
      },
      () => {
        if (gone || ticket !== token) return;
        boot.remove();
        cleanup = renderLoadError(root, () => render(route));
      },
    );
  }

  function render(route: Route): void {
    const ticket = ++token;
    cleanup?.();
    cleanup = null;
    root.replaceChildren();
    document.body.dataset.route = route.name;
    switch (route.name) {
      case "start":
        cleanup = renderStart(root);
        break;
      case "levels":
        void loadScreen(ticket, route, async () => {
          const { renderLevels } = await loadModule("levels", () => import("./screens/levels"));
          return (r) => renderLevels(r);
        });
        break;
      case "game":
        void loadScreen(ticket, route, async () => {
          const { renderGame } = await loadModule("game", () => import("./screens/game"));
          return (r) => renderGame(r, route.levelId);
        });
        break;
      case "win":
        void loadScreen(ticket, route, async () => {
          const { renderWin } = await loadModule("win", () => import("./screens/win"));
          return (r) => renderWin(r, route.levelId);
        });
        break;
      case "collection":
        void loadScreen(ticket, route, async () => {
          const { renderCollection } = await loadModule("collection", () => import("./screens/collection"));
          return (r) => renderCollection(r);
        });
        break;
    }
  }

  const stop = startRouter(render);
  return () => {
    gone = true;
    token += 1;
    stop();
    cleanup?.();
    cleanup = null;
  };
}

/** A chunk that failed to load (offline, stale cache): retry or go back. */
function renderLoadError(root: HTMLElement, retry: () => void): () => void {
  const view = el("div", { class: "screen screen--list" }, [
    el("p", { class: "empty", text: "Не получилось загрузить. Попробуй ещё раз." }),
    el(
      "button",
      { class: "btn btn--play", attrs: { type: "button" }, on: { click: retry } },
      [el("span", { text: "Ещё раз" })],
    ),
    el(
      "button",
      { class: "btn btn--ghost", attrs: { type: "button" }, on: { click: () => navigate("/") } },
      [el("span", { text: "Назад" })],
    ),
  ]);
  root.append(view);
  return () => view.remove();
}
