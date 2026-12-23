import { el } from "../../shared/dom";
import { svgNode } from "../../shared/ui";
import { countArt } from "../skolko/things";
import type { SkolkoLevel } from "../skolko/levels";
import type { QuizLevel } from "./quiz-levels";
import { wordArt } from "./word-art";

/**
 * Card pictures for the level menu. They are drawn here from the level's own
 * data so opening the menu never loads the play renderers (../risovalka/trace,
 * ../skolko/play, ./quiz-play) — those load lazily when a level actually opens.
 */

/** The traced glyph (digit or letter): its colour fill under the dotted lines. */
export function glyphThumbArt(p: { strokes: string[]; fill: string; ink: string }): string {
  const lines = p.strokes.map((d) => `<path d="${d}" fill="none" stroke="${p.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${p.fill}${lines}</svg>`;
}

/** «Сколько?» / «Где больше?»: three things in a row, or two piles. */
export function skolkoThumb(level: SkolkoLevel): HTMLElement {
  const box = el("span", { class: "sk-thumb" });
  if (level.mode === "count") for (const id of [0, 1, 2].map((i) => level.things[i % level.things.length]!)) box.append(svgNode(countArt(id).svg, "sk-thumb__i"));
  else {
    box.append(svgNode(countArt(level.things[0]!).svg, "sk-thumb__i"), el("b", { class: "sk-thumb__vs", text: level.want === "more" ? ">" : "<" }), svgNode(countArt(level.things[level.things.length - 1]!).svg, "sk-thumb__i"));
  }
  return box;
}

/** «Азбука-картинки» / «На какую букву?»: the letters, or a word and a «?». */
export function quizThumb(level: QuizLevel): HTMLElement {
  const box = el("span", { class: "sk-thumb" });
  if (level.kind === "abc") for (const l of level.letters) box.append(el("b", { class: "bq-thumb__l", text: l.letter }));
  else {
    const art = wordArt(level.rounds[0]!.word);
    if (art) box.append(svgNode(art, "sk-thumb__i"));
    box.append(el("b", { class: "bq-thumb__l", text: "?" }));
  }
  return box;
}
