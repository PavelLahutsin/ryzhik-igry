import heroUrl from "../../../shared/assets/characters/ryzhik.webp";
import { levels } from "../data/levels";
import { totalStars } from "../game/stars";
import { goHome } from "../../../shared/router";
import { navigate } from "../router";
import { loadProgress } from "../storage";
import { el } from "../ui/dom";

export function renderStart(root: HTMLElement): () => void {
  let cancelled = false;
  const score = el("p", { class: "start__score", attrs: { hidden: true } });
  void loadProgress().then((progress) => {
    if (cancelled || progress.completed.length === 0) return;
    const ids = levels.map((level) => level.id);
    const opened = progress.completed.filter((id) => ids.includes(id)).length;
    score.textContent = `Картинок: ${opened} из ${ids.length} · ★ ${totalStars(progress.stars, ids)}`;
    score.hidden = false;
  });
  const view = el("div", { class: "screen screen--start" }, [
    el(
      "button",
      {
        class: "btn btn--back home-back",
        attrs: { type: "button", "aria-label": "Все игры" },
        on: { click: goHome },
      },
      [el("span", { attrs: { "aria-hidden": "true" }, text: "←" })],
    ),
    el("img", {
      class: "hero",
      attrs: { src: heroUrl, alt: "Лисёнок Рыжик машет лапкой", draggable: "false" },
    }),
    el("div", { class: "start__copy" }, [
      el("p", { class: "eyebrow", text: "Игра с Рыжиком" }),
      el("h1", { class: "title", text: "Тайная картинка" }),
      el("p", { class: "lead", text: "Веди Рыжика и открывай спрятанные картинки." }),
      score,
      el("div", { class: "start__actions" }, [
        el(
          "button",
          {
            class: "btn btn--play",
            attrs: { type: "button" },
            on: { click: () => navigate("/levels") },
          },
          [el("span", { text: "Играть" })],
        ),
        el(
          "button",
          {
            class: "btn btn--ghost",
            attrs: { type: "button" },
            on: { click: () => navigate("/collection") },
          },
          [el("span", { text: "Коллекция" })],
        ),
      ]),
    ]),
  ]);
  root.append(view);
  return () => {
    cancelled = true;
    view.remove();
  };
}
