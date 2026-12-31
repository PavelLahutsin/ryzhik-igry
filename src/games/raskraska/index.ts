import { useStyles } from "../../shared/style";
import { isParentUnlocked } from "./screens/gate-state";
import { renderMenu } from "./screens/menu";
import { navigate, startRouter, type Route } from "./router";
import { bindSoundLifecycle, sound, unbindSoundLifecycle } from "./sound";
import { store } from "./storage";
import { el } from "./ui/dom";
import css from "./style.css?inline";
import "./platform";

/**
 * «Раскраска с Рыжиком», ported as is from the ryzhik-coloring site:
 * albums, pictures, brush tools, settings, parent section, lullabies.
 * Its storage keeps the "ryzhik:" prefix and IndexedDB name, so drawings
 * made on pavellahutsin.github.io/ryzhik-coloring/ show up here too.
 *
 * Only the menu is in this chunk. Every other screen loads on demand, so
 * opening the menu never parses the colouring engine or the lullabies.
 */
export function mount(root: HTMLElement): () => void {
  useStyles(css);
  let cleanup: (() => void) | null = null;
  let gone = false;
  /** Bumped on every route change and on unmount: stale chunks are dropped. */
  let token = 0;

  /** Loads a screen chunk; mounts it only if this route is still current. */
  function loadScreen(ticket: number, route: Route, loader: () => Promise<() => () => void>): void {
    loader().then(
      (mountScreen) => {
        if (gone || ticket !== token) return;
        cleanup = mountScreen();
      },
      () => {
        if (gone || ticket !== token) return;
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
      case "menu":
        cleanup = renderMenu(root);
        break;
      case "albums":
        void loadScreen(ticket, route, async () => {
          const { renderAlbums } = await import("./screens/albums");
          return () => renderAlbums(root);
        });
        break;
      case "album":
        void loadScreen(ticket, route, async () => {
          const { renderAlbum } = await import("./screens/album");
          return () => renderAlbum(root, route.albumId);
        });
        break;
      case "picture":
        void loadScreen(ticket, route, async () => {
          const { mountPicture } = await import("./screens/coloring");
          return () => mountPicture(root, route.pictureId, route.drawingId);
        });
        break;
      case "reward":
        void loadScreen(ticket, route, async () => {
          const { renderReward } = await import("./screens/reward");
          return () => renderReward(root, route.pictureId, route.drawingId, route.newStar === true);
        });
        break;
      case "drawings":
        void loadScreen(ticket, route, async () => {
          const { renderDrawings } = await import("./screens/drawings");
          return () => renderDrawings(root);
        });
        break;
      case "sound":
        void loadScreen(ticket, route, async () => {
          const { renderSound } = await import("./screens/sound");
          return () => renderSound(root);
        });
        break;
      case "lullabies":
        void loadScreen(ticket, route, async () => {
          const { renderLullabies } = await import("./screens/lullabies");
          return () => renderLullabies(root);
        });
        break;
      case "gate":
        void loadScreen(ticket, route, async () => {
          const { renderGate } = await import("./screens/gate");
          return () => renderGate(root, route.next);
        });
        break;
      case "parent":
        // The adult section is reachable only through the gate in this session.
        if (!isParentUnlocked()) {
          navigate("/gate/parent", { replace: true });
          return;
        }
        void loadScreen(ticket, route, async () => {
          const { renderParent } = await import("./screens/parent");
          return () => renderParent(root);
        });
        break;
      case "save":
      case "share":
        if (!isParentUnlocked()) {
          navigate(`/gate/${route.name}`, { replace: true });
          return;
        }
        void loadScreen(ticket, route, async () => {
          const { renderExport } = await import("./screens/drawings");
          return () => renderExport(root, route.name);
        });
        break;
      default:
        void loadScreen(ticket, route, async () => {
          const { renderMissing } = await import("./screens/missing");
          return () => renderMissing(root);
        });
    }
  }

  void store.settings().then((settings) => {
    if (gone) return;
    sound.configure(settings);
  });

  // First gesture unlocks audio (the tile tap that opened us came before load).
  const armAudio = (): void => sound.unlock();
  document.addEventListener("pointerdown", armAudio, { once: true });
  document.addEventListener("keydown", armAudio, { once: true });

  bindSoundLifecycle();
  const stop = startRouter(render);
  return () => {
    gone = true;
    token += 1;
    document.removeEventListener("pointerdown", armAudio);
    document.removeEventListener("keydown", armAudio);
    unbindSoundLifecycle();
    stop();
    cleanup?.();
    cleanup = null;
  };
}

/** A chunk that failed to load (offline, stale cache): retry or go home. */
function renderLoadError(root: HTMLElement, retry: () => void): () => void {
  const view = el("div", { class: "screen" }, [
    el("p", { class: "empty-state__mark", text: "🦊" }),
    el("p", { class: "empty-state__text", text: "Не получилось загрузить. Попробуй ещё раз." }),
    el(
      "button",
      {
        class: "btn btn--primary",
        attrs: { type: "button" },
        on: { click: retry },
      },
      [el("span", { class: "btn__label", text: "Попробовать ещё раз" })],
    ),
    el(
      "button",
      {
        class: "btn btn--ghost",
        attrs: { type: "button" },
        on: { click: () => navigate("/menu") },
      },
      [el("span", { class: "btn__label", text: "В меню" })],
    ),
  ]);
  root.append(view);
  return () => undefined;
}
