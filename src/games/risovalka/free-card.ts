/**
 * The light half of «Свободное рисование»: the palette data and the card on
 * the level list. The drawing sheet itself (free.ts) loads only when the
 * child opens it, so the game's entry stays small.
 */
import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { navigateGame } from "../../shared/router";

const GAME = "risovalka";

export const COLORS: ReadonlyArray<[string, string]> = [
  ["#e8463a", "Красный"],
  ["#ff8a3d", "Оранжевый"],
  ["#ffc93c", "Жёлтый"],
  ["#5fbf4e", "Зелёный"],
  ["#3a8fd4", "Синий"],
  ["#9b6cd8", "Фиолетовый"],
  ["#f27aa0", "Розовый"],
  ["#3b2e25", "Чёрный"],
];

/** Brush widths, in CSS pixels of the page (scaled to the canvas). */
export const BRUSH = { thin: 8, thick: 22, eraser: 34 } as const;

/** The card on top of the level list that opens the free mode. */
export function freeCard(): HTMLElement {
  return el(
    "button",
    {
      class: "rv-freecard",
      attrs: { type: "button" },
      on: {
        click: () => {
          audio.unlock();
          audio.play("tap");
          navigateGame(GAME, "/free");
        },
      },
    },
    [
      el("span", { class: "rv-freecard__dots", attrs: { "aria-hidden": "true" } }, COLORS.slice(0, 5).map(([c]) => el("i", { style: { background: c } }))),
      el("span", { class: "rv-freecard__text" }, [el("b", { text: "Свободное рисование" }), el("span", { text: "Рисуй что хочешь, любыми цветами" })]),
    ],
  );
}
