import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { adoptLevels } from "../../shared/progress";
import { useStyles } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import ownCss from "./style.css?inline";
import { MOVED_DIGITS } from "./letters";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { navigateGame } from "../../shared/router";
import { letterName, sayName } from "./voice";
import { curriculum, sections } from "./lessons";
import { allLevels, isQuiz, isSkolko, type BukvyLevel } from "./all";
import { glyphThumbArt, quizThumb, skolkoThumb } from "./thumbs";

/**
 * «Цифры и буквы»: trace digits 0–9 and the letters А–Я. The tracing is the
 * one of «Рисовалка»; digits count things, letters show their word. Each
 * world starts open. v23: «Сколько?» and «Где больше?» (count and compare),
 * «Азбука-картинки» (letter names and words) and «На какую букву?».
 *
 * The menu draws its cards from the level data alone (thumbs.ts); the play
 * renderers (../risovalka/trace, ../skolko/play, ./quiz-play) and their CSS
 * load lazily when a level opens, never on the menu.
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, ownCss);
  return mountLevelGame(
    {
      id: "bukvy",
      title: "Цифры и буквы",
      subtitle: "Выбери задание",
      levels: allLevels,
      worlds: sections,
      curriculum,
      sectionPicker: true,
      skipNavigationTip: true,
      listTop: () => el("a", { class: "bq-album", attrs: { href: "#/albom" }, text: "Мои наклейки" }),
      openWorlds: true,
      // Digits 1–9 used to be in «Рисовалка»: their stars come along.
      migrate: () => adoptLevels("risovalka", "bukvy", MOVED_DIGITS),
      thumb: (level) => {
        if (isSkolko(level)) return skolkoThumb(level);
        if (isQuiz(level)) return quizThumb(level);
        const glyph = svgNode(glyphThumbArt(level), "rv-thumb");
        return level.art ? el("span", { class: "bq-pair" }, [glyph, svgNode(level.art, "bq-example")]) : glyph;
      },
      caption: (level) => {
        if (isQuiz(level) && level.kind === "first") return level.rounds.slice(0, 2).map((r) => r.word).join(", ");
        if (isSkolko(level) || isQuiz(level)) return level.title;
        if (level.letter) return `${level.letter} — ${level.world === "strochnye" ? level.word?.toLowerCase() : level.word}`;
        return level.done || level.title;
      },
      play: (stage, level, index, api) => playLoaded(stage, level, index, api),
    },
    root,
  );
}

/** Open the level's own player once its chunk is here; a late chunk mounts nothing. */
function playLoaded(stage: HTMLElement, level: BukvyLevel, index: number, api: PlayApi): () => void {
  const load = isSkolko(level)
    ? async () => {
        const [m, css] = await Promise.all([import("../skolko/play"), import("../skolko/style.css?inline")]);
        return { css: css.default, begin: () => m.playSkolko(stage, level, api) };
      }
    : isQuiz(level)
      ? async () => {
          const [m, css] = await Promise.all([import("./quiz-play"), import("../skolko/style.css?inline")]);
          return { css: css.default, begin: () => m.playQuiz(stage, level, api) };
        }
      : async () => {
          const [trace, counting, css] = await Promise.all([import("../risovalka/trace"), import("./counting"), import("../risovalka/style.css?inline")]);
          return { css: css.default, begin: () => trace.play(stage, level, index, api, { things: counting.things, sayName, letterName }) };
        };
  return lazyPlay(stage, load);
}

type Loaded = { css: string; begin: () => () => void };

/**
 * Wait for the player chunk with the shared «Секундочку…» line. The scope is
 * disposed on unmount or a quick level switch, so a chunk that arrives late
 * never mounts into a stale stage, starts audio or leaves timers behind.
 */
function lazyPlay(stage: HTMLElement, load: () => Promise<Loaded>): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  scope.later(() => {
    if (!stop) stage.append(wait);
  }, 180);
  void load().then(
    ({ css, begin }) => {
      if (scope.disposed) return;
      useStyles(baseCss, ownCss, css);
      wait.remove();
      stop = begin();
    },
    () => {
      // The chunk could not load: back to the level list, never a stuck screen.
      if (scope.disposed) return;
      wait.remove();
      navigateGame("bukvy", "/", { replace: true });
    },
  );
  return () => {
    scope.dispose();
    wait.remove();
    stop?.();
  };
}
