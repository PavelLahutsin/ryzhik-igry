import { mountLevelGame } from "../../shared/levelgame";
import { adoptLevels } from "../../shared/progress";
import { useStyles } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "../risovalka/style.css?inline";
import quizCss from "../skolko/style.css?inline";
import ownCss from "./style.css?inline";
import { MOVED_DIGITS } from "./letters";
import { play, thumbArt } from "../risovalka/trace";
import { playSkolko, skolkoThumb } from "../skolko/play";
import { playQuiz, quizThumb } from "./quiz-play";
import { el } from "../../shared/dom";
import { things } from "./counting";
import { letterName, sayName } from "./voice";
import { curriculum, sections } from "./lessons";
import { allLevels, isQuiz, isSkolko } from "./all";

/**
 * «Цифры и буквы»: trace digits 0–9 and the letters А–Я. The tracing is the
 * one of «Рисовалка»; digits count things, letters show their word. Each
 * world starts open. v23: «Сколько?» and «Где больше?» (count and compare),
 * «Азбука-картинки» (letter names and words) and «На какую букву?».
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css, quizCss, ownCss);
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
        const glyph = svgNode(thumbArt(level), "rv-thumb");
        return level.art ? el("span", { class: "bq-pair" }, [glyph, svgNode(level.art, "bq-example")]) : glyph;
      },
      caption: (level) => {
        if (isQuiz(level) && level.kind === "first") return level.rounds.slice(0, 2).map((r) => r.word).join(", ");
        if (isSkolko(level) || isQuiz(level)) return level.title;
        if (level.letter) return `${level.letter} — ${level.world === "strochnye" ? level.word?.toLowerCase() : level.word}`;
        return level.done || level.title;
      },
      play: (stage, level, index, api) => (isSkolko(level) ? playSkolko(stage, level, api) : isQuiz(level) ? playQuiz(stage, level, api) : play(stage, level, index, api, { things, sayName, letterName })),
    },
    root,
  );
}
