import { useStyles } from "../../shared/style";
import { navigate, startRouter, type Route } from "./router";
import { renderStart } from "./screens/start";
import { el } from "./ui/dom";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";

/** A screen chunk mounts itself and returns its cleanup. */
type Mount = (root: HTMLElement) => () => void;

/** A lazy screen: its mount plus the CSS sheets it needs on top of the entry. */
type Screen = { mount: Mount; css: string[] };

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

  /** Loads a screen chunk and its CSS; mounts only if this route is still current. */
  function loadScreen(ticket: number, route: Route, loader: () => Promise<Screen>): void {
    const boot = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]);
    root.append(boot);
    loader().then(
      (screen) => {
        if (gone || ticket !== token) return;
        boot.remove();
        // The screen measures itself on mount (the field sizes to the stage),
        // so its styles must be in place before it draws.
        useStyles(baseCss, css, ...screen.css);
        cleanup = screen.mount(root);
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
    // Back to the entry styles while a chunk loads (and for start / error).
    useStyles(baseCss, css);
    document.body.dataset.route = route.name;
    switch (route.name) {
      case "start":
        cleanup = renderStart(root);
        break;
      case "levels":
        void loadScreen(ticket, route, async () => {
          const [{ renderLevels }, sheet] = await Promise.all([
            loadModule("levels", () => import("./screens/levels")),
            loadModule("levels.css", () => import("./levels.css?inline")),
          ]);
          return { mount: (r) => renderLevels(r), css: [sheet.default] };
        });
        break;
      case "game":
        void loadScreen(ticket, route, async () => {
          const [{ renderGame }, sheet] = await Promise.all([
            loadModule("game", () => import("./screens/game")),
            loadModule("game.css", () => import("./game.css?inline")),
          ]);
          return { mount: (r) => renderGame(r, route.levelId), css: [sheet.default] };
        });
        break;
      case "win":
        void loadScreen(ticket, route, async () => {
          const [{ renderWin }, sheet] = await Promise.all([
            loadModule("win", () => import("./screens/win")),
            loadModule("win.css", () => import("./win.css?inline")),
          ]);
          return { mount: (r) => renderWin(r, route.levelId), css: [sheet.default] };
        });
        break;
      case "collection":
        void loadScreen(ticket, route, async () => {
          const [{ renderCollection }, levelsSheet, collectionSheet] = await Promise.all([
            loadModule("collection", () => import("./screens/collection")),
            loadModule("levels.css", () => import("./levels.css?inline")),
            loadModule("collection.css", () => import("./collection.css?inline")),
          ]);
          return { mount: (r) => renderCollection(r), css: [levelsSheet.default, collectionSheet.default] };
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
