import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import baseCss from "../../shared/base.css?inline";
import menuCss from "./style.css?inline";
import { levels, roundsOf, shadowCount, specOf, worlds, type TeniLevel } from "./levels";
import { shadowsWord } from "./logic";
import { loadShapesFor } from "./shape-loader";

/**
 * «Тени»: drag each thing onto its own shadow. The level list opens from the
 * light level data alone; the picture packs a level needs, the gameplay
 * renderer and its CSS load lazily when a level starts (never on the menu).
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, menuCss);
  return mountLevelGame(
    {
      id: "teni",
      title: "Тени",
      subtitle: "Найди, чья это тень",
      levels,
      worlds,
      thumb: (level) => lazyThumb(level),
      caption: (level) => {
        const rounds = roundsOf(level).length;
        const n = shadowsWord(shadowCount(level));
        return rounds > 1 ? `${rounds} части · ${n}` : n;
      },
      play,
    },
    root,
  );
}

/** Every picture id a level shows, across all its rounds. */
function levelIds(level: TeniLevel): string[] {
  return roundsOf(level).flatMap((r) => [...r.items, ...(r.decoys ?? []), ...(r.extra ?? [])].map((s) => specOf(s).id));
}

/** Card picture: a placeholder now, the art once its pack arrives. */
function lazyThumb(level: TeniLevel): HTMLElement {
  const holder = el("span", { class: "tn-thumb" });
  const id = specOf(level.items[0]!).id;
  void loadShapesFor([id])
    .then(() => import("./art"))
    .then((m) => {
      if (holder.isConnected) holder.replaceChildren(...m.thumb(level).childNodes);
    })
    .catch(() => {});
  return holder;
}

/**
 * Load the level's pictures, renderer and CSS, then play. A quick switch or
 * unmount while a chunk is on its way drops the result (`gen` + the scope); a
 * failed load offers «Ещё раз» instead of an empty screen.
 */
function play(stage: HTMLElement, level: TeniLevel, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  const ids = levelIds(level);
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const failed = (): void => {
    stage.replaceChildren(
      el("div", { class: "boot", attrs: { role: "alert" } }, [
        el("p", { class: "boot__text", text: "Картинки не загрузились. Попробуй ещё раз." }),
        el("button", {
          class: "btn btn--play",
          attrs: { type: "button" },
          text: "Ещё раз",
          on: {
            click: () => {
              audio.unlock();
              audio.play("tap");
              attempt();
            },
          },
        }),
      ]),
    );
  };
  const attempt = (): void => {
    const mine = ++gen;
    stage.replaceChildren(wait);
    void Promise.all([loadShapesFor(ids), import("./play"), import("./play.css?inline")]).then(
      ([, m, css]) => {
        if (scope.disposed || mine !== gen) return;
        useStyles(baseCss, menuCss, css.default);
        wait.remove();
        stop = m.playTeni(stage, level, index, api);
      },
      () => {
        if (!scope.disposed && mine === gen) failed();
      },
    );
  };
  attempt();
  return () => {
    scope.dispose();
    wait.remove();
    stop?.();
  };
}
