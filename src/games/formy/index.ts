import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import baseCss from "../../shared/base.css?inline";
import menuCss from "./style.css?inline";
import { levels, worlds, type FormLevel } from "./levels";

/**
 * «Размер и форма»: big and small for the family, a ring pyramid, a shape
 * sorter, comparing, ordering and one-tap questions. The level list opens from
 * the light level data alone; the card art, the play renderer of the level's
 * mode and the gameplay CSS load lazily when needed (never the whole game).
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, menuCss);
  return mountLevelGame(
    {
      id: "formy",
      title: "Размер и форма",
      subtitle: "Большое и маленькое, длинное и короткое, фигуры, узоры и углы",
      levels,
      worlds,
      // Five kinds of tasks: a child may start any world.
      openWorlds: true,
      thumb: (level) => lazyThumb(level),
      caption: (level) => level.title,
      play,
    },
    root,
  );
}

/** Card picture: a placeholder now, the art once the thumbs chunk arrives. */
function lazyThumb(level: FormLevel): HTMLElement {
  const holder = el("span", { class: "fm-thumb" });
  void import("./thumbs")
    .then((m) => {
      if (holder.isConnected) holder.replaceChildren(...m.thumb(level).childNodes);
    })
    .catch(() => {});
  return holder;
}

/**
 * Load the level's mode renderer and the gameplay CSS, then play. A quick
 * switch or unmount while a chunk is on its way drops the result (`gen` + the
 * scope); a failed load offers «Ещё раз» instead of an empty screen.
 */
function play(stage: HTMLElement, level: FormLevel, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const failed = (): void => {
    stage.replaceChildren(
      el("div", { class: "boot", attrs: { role: "alert" } }, [
        el("p", { class: "boot__text", text: "Игра не загрузилась. Попробуй ещё раз." }),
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
    const mode = level.mode === "pick" ? import("./play-pick") : import("./play-drag");
    void Promise.all([mode, import("./play.css?inline")]).then(
      ([m, css]) => {
        if (scope.disposed || mine !== gen) return;
        useStyles(baseCss, menuCss, css.default);
        wait.remove();
        stop = m.play(stage, level, index, api);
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
