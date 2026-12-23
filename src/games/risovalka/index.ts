import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { navigateGame } from "../../shared/router";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { curriculum, levels, worlds, type PictureMeta } from "./pictures";
import { loadPicture } from "./load";
import { play, thumbArt } from "./trace";
import { freeCard, freeRoute } from "./free";

/** «Обводилка» (id "risovalka"): trace the dotted line with a finger, and the picture comes alive. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  // False once the game is unmounted: a pack that arrives late paints nothing.
  let alive = true;
  const stop = mountLevelGame(
    {
      id: "risovalka",
      // Shown as «Обведи картинку» (you trace); the id, the route and the progress
      // key stay "risovalka", so stars are kept.
      title: "Обведи картинку",
      subtitle: "Обведи пальчиком по точкам — и рисунок оживёт",
      levels,
      worlds,
      curriculum,
      compactLocked: true,
      // The card art is a neutral empty frame until the picture's pack is
      // here; the final markup is exactly svgNode(thumbArt(picture), "rv-thumb").
      // The holder belongs to its own card (or praise card), so filling it
      // after a route change touches only a detached node, never the screen.
      thumb: (level) => {
        const holder = el("span", { class: "svg-art rv-thumb", attrs: { "aria-hidden": "true" } });
        void loadPicture(level.id).then(
          (picture) => {
            if (alive) holder.innerHTML = thumbArt(picture);
          },
          () => {},
        );
        return holder;
      },
      caption: (level) => level.title,
      play: playLoaded,
      routes: { free: (root) => freeRoute(root) },
      afterFirstWorld: freeCard,
    },
    root,
  );
  return () => {
    alive = false;
    stop();
  };
}

/** Load the picture's drawing data, then open the usual tracing screen. */
function playLoaded(stage: HTMLElement, level: PictureMeta, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  // The pack is usually here in a blink; the waiting line shows only if not.
  scope.later(() => {
    if (!stop) stage.append(wait);
  }, 180);
  void loadPicture(level.id).then(
    (picture) => {
      if (scope.disposed) return;
      wait.remove();
      stop = play(stage, picture, index, api);
    },
    () => {
      // The pack could not load: back to the level list, never a stuck screen.
      if (scope.disposed) return;
      wait.remove();
      navigateGame("risovalka", "/", { replace: true });
    },
  );
  return () => {
    scope.dispose();
    wait.remove();
    stop?.();
  };
}
