import { audio } from "../../shared/audio";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { navigateGame } from "../../shared/router";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { curriculum, levels, worlds, type PictureMeta } from "./pictures";
import { loadPicture } from "./load";
import { thumbArt } from "./thumb";
import { freeCard } from "./free-card";

// The tracing renderer (trace.ts) and the free drawing sheet (free.ts) are
// heavy and only needed once a level or the free mode opens. Each loads once
// per session; a failed chunk is forgotten so «Ещё раз» downloads it again.
let traceJob: Promise<typeof import("./trace")> | null = null;
function loadTrace(): Promise<typeof import("./trace")> {
  if (!traceJob) {
    traceJob = import("./trace").catch((err: unknown) => {
      traceJob = null;
      throw err;
    });
  }
  return traceJob;
}
let freeJob: Promise<typeof import("./free")> | null = null;
function loadFree(): Promise<typeof import("./free")> {
  if (!freeJob) {
    freeJob = import("./free").catch((err: unknown) => {
      freeJob = null;
      throw err;
    });
  }
  return freeJob;
}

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
      routes: { free: (root) => freeRouteLazy(root) },
      afterFirstWorld: freeCard,
    },
    root,
  );
  return () => {
    alive = false;
    stop();
  };
}

/** Load the picture's drawing data and the tracing chunk, then open the tracing screen. */
function playLoaded(stage: HTMLElement, level: PictureMeta, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  let settled = false;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const retry = el("button", {
    class: "btn btn--play rv-boot-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: { click: () => { audio.unlock(); audio.play("tap"); begin(); } },
  });
  stage.append(retry);
  function begin(): void {
    const mine = ++gen;
    settled = false;
    retry.hidden = true;
    wait.remove();
    // The pack is usually here in a blink; the waiting line shows only if not.
    scope.later(() => {
      if (!settled && retry.hidden && mine === gen) stage.append(wait);
    }, 180);
    void loadPicture(level.id).then(
      (picture) => {
        if (scope.disposed || mine !== gen) return;
        void loadTrace().then(
          ({ play }) => {
            if (scope.disposed || mine !== gen) return;
            settled = true;
            wait.remove();
            retry.remove();
            stop = play(stage, picture, index, api);
          },
          () => {
            // The tracing chunk could not load: offer «Ещё раз», never a stuck screen.
            if (scope.disposed || mine !== gen) return;
            wait.remove();
            retry.hidden = false;
          },
        );
      },
      () => {
        // The pack could not load: back to the level list, never a stuck screen.
        if (scope.disposed || mine !== gen) return;
        settled = true;
        wait.remove();
        retry.remove();
        navigateGame("risovalka", "/", { replace: true });
      },
    );
  }
  begin();
  return () => {
    scope.dispose();
    wait.remove();
    retry.remove();
    stop?.();
  };
}

/** Open the free drawing sheet once its chunk is here; a late chunk mounts nothing. */
function freeRouteLazy(root: HTMLElement): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  let settled = false;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const retry = el("button", {
    class: "btn btn--play rv-boot-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: { click: () => { audio.unlock(); audio.play("tap"); begin(); } },
  });
  root.append(retry);
  function begin(): void {
    const mine = ++gen;
    settled = false;
    retry.hidden = true;
    wait.remove();
    scope.later(() => {
      if (!settled && retry.hidden && mine === gen) root.append(wait);
    }, 180);
    void loadFree().then(
      ({ freeRoute }) => {
        if (scope.disposed || mine !== gen) return;
        settled = true;
        wait.remove();
        retry.remove();
        stop = freeRoute(root);
      },
      () => {
        if (scope.disposed || mine !== gen) return;
        wait.remove();
        retry.hidden = false;
      },
    );
  }
  begin();
  return () => {
    scope.dispose();
    wait.remove();
    retry.remove();
    stop?.();
  };
}
