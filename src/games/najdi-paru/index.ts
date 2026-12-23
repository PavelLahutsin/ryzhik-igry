import { audio } from "../../shared/audio";
import { centre, showTap } from "../../shared/guide";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { reducedMotion, useStyles } from "../../shared/style";
import { hint, svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { ALL_AFTER, WORLD_ORDER, isGuests, levels as allLevels, worlds as allWorlds } from "./all";
import { FACE_COLORS, face, groupsFor, pairsOf, type ParaLevel } from "./levels";
import { closeMiss, dealGroups, fitGrid, flip, peekable, solved, starsFor } from "./logic";
import { plural } from "../../shared/words";
import { guestsThumb, playGuests } from "../zveri/guests-play";
import zvCss from "../zveri/style.css?inline";


/**
 * «Найди пару»: memory cards with Ryzhik, family and friends. No clock.
 * Later worlds: a number and that many things, a thing and its shadow, three alike.
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css, zvCss);
  return mountLevelGame(
    {
      id: "najdi-paru",
      title: "Найди пару",
      subtitle: "Открой две карточки, которые подходят друг к другу",
      levels: allLevels,
      worlds: allWorlds,
      worldOrder: WORLD_ORDER,
      after: ALL_AFTER,
      thumb: (level) => (isGuests(level) ? guestsThumb(level) : faceNode(thumbFace(level), "np-thumb")),
      caption: (level) =>
        isGuests(level)
          ? plural(level.start + level.steps, ["зверёк", "зверька", "зверят"])
          : (level.cols * level.rows === 4 ? "4 карточки" : `${level.cols * level.rows} карточек`) + (level.mode === "three" ? " · по три" : ""),
      play: (stage, level, index, api) => (isGuests(level) ? playGuests(stage, level, index, api) : play(stage, level, index, api)),
    },
    root,
  );
}

function thumbFace(level: ParaLevel): string {
  if (level.mode === "count") return `many:${level.faces[0]!}:3`;
  if (level.mode === "shadow") return `shadow:${level.faces[0]!}`;
  return level.faces[0]!;
}

function faceNode(key: string, className = "np-face"): HTMLElement {
  const f = face(key);
  const box = el("span", { class: `${className} is-${f.kind}` });
  box.style.background = FACE_COLORS[key] ?? "#fffcf7";
  if (f.kind === "character") {
    box.append(el("img", { attrs: { src: f.src, alt: "", draggable: "false" } }));
  } else if (f.kind === "number") {
    box.append(el("b", { class: "np-num", text: String(f.n) }));
  } else if (f.kind === "many") {
    box.dataset.n = String(f.n);
    for (let i = 0; i < f.n; i++) box.append(svgNode(f.svg));
  } else {
    box.append(svgNode(f.svg));
  }
  return box;
}

/** How many of the open cards belong with the first one. A wrong card does not count. */
function openAlike(state: { open: number[]; group: string[] }): number {
  const first = state.open[0];
  if (first === undefined) return 0;
  const group = state.group[first];
  return state.open.filter((j) => state.group[j] === group).length;
}

/** Three empty places. Each one fills with the picture the child has just opened. */
function trioMeter(): HTMLElement {
  return el("div", { class: "np-trio", attrs: { role: "group", "aria-label": "Найдено 0 из 3" } }, [
    el("span", { class: "np-trio__slot", attrs: { "aria-hidden": "true" } }),
    el("span", { class: "np-trio__slot", attrs: { "aria-hidden": "true" } }),
    el("span", { class: "np-trio__slot", attrs: { "aria-hidden": "true" } }),
  ]);
}

function paintTrio(trio: HTMLElement, n: number, key?: string): void {
  const slots = [...trio.querySelectorAll<HTMLElement>(".np-trio__slot")];
  slots.forEach((slot, i) => {
    const on = i < n;
    if (on && !slot.classList.contains("is-on")) {
      slot.classList.add("is-on");
      if (key) slot.append(faceNode(key, "np-face np-trio__pic"));
    }
    if (!on && slot.classList.contains("is-on")) {
      slot.classList.remove("is-on");
      slot.replaceChildren();
    }
  });
  trio.setAttribute("aria-label", `Найдено ${n} из 3`);
}

function play(stage: HTMLElement, level: ParaLevel, _index: number, api: PlayApi): () => void {
  const pairs = pairsOf(level);
  const state = dealGroups(groupsFor(level));
  const scope = createScope();
  let peeks = 0;
  let peeking = false;
  const three = level.mode === "three";
  const trio = three ? trioMeter() : null;
  const grid = el("div", { class: "np-grid" });
  const shape = (): void => {
    // The window, not the stage: the stage grows with the cards inside it.
    const fit = fitGrid(level.cols, level.rows, window.innerWidth > (window.innerHeight - 90) * 1.1);
    grid.style.setProperty("--cols", String(fit.cols));
    grid.style.setProperty("--rows", String(fit.rows));
  };
  const cards = state.deck.map((key, i) => {
    const name = face(key).name;
    const card = el(
      "button",
      {
        class: "np-card",
        attrs: { type: "button", "data-face": key, "data-group": state.group[i]!, "aria-label": "Карточка, закрыта" },
        on: { click: () => tap(i) },
      },
      [
        el("span", { class: "np-card__inner" }, [
          el("span", { class: "np-card__back", attrs: { "aria-hidden": "true" } }),
          el("span", { class: "np-card__front" }, [faceNode(key)]),
        ]),
      ],
    );
    card.dataset.name = name;
    grid.append(card);
    return card;
  });
  stage.append(el("div", { class: three ? "np-wrap np-wrap--three" : "np-wrap" }, [trio, grid]));
  shape();
  scope.listen(window, "resize", shape);

  // Hint: all closed cards peek for a moment.
  // The hand taps a card that is still closed.
  api.setDemo(() => {
    const card = cards.find((c) => !c.classList.contains("is-open") && !c.classList.contains("is-matched"));
    if (card && !peeking) showTap(centre(card));
  });
  api.setHint(() => {
    if (peeking) return;
    const ids = peekable(state);
    if (ids.length === 0) return;
    peeking = true;
    peeks++;
    audio.play("tap");
    for (const i of ids) cards[i]!.classList.add("is-open", "is-peek");
    scope.later(() => {
      for (const i of ids) {
        cards[i]!.classList.remove("is-peek");
        if (!state.open.includes(i) && !state.matched.has(i)) cards[i]!.classList.remove("is-open");
      }
      peeking = false;
    }, 1300);
  });

  function show(i: number, open: boolean): void {
    const card = cards[i]!;
    card.classList.toggle("is-open", open);
    card.setAttribute("aria-label", open ? card.dataset.name ?? "" : "Карточка, закрыта");
  }

  function tap(i: number): void {
    audio.unlock();
    if (peeking) return;
    const result = flip(state, i);
    if (result === "ignored") return;
    show(i, true);
    audio.play("pick");
    if (trio) {
      if (result === "match") paintTrio(trio, state.size, state.deck[i]);
      else paintTrio(trio, openAlike(state), state.deck[state.open[0]!]);
    }
    if (result === "match") {
      const done = [...state.matched].slice(-state.size);
      scope.later(() => {
        for (const j of done) cards[j]!.classList.add("is-matched");
        audio.play("snap");
        if (solved(state)) api.win(starsFor(state.misses, pairs, peeks));
        // A fast child may have opened the next card already: keep its progress.
        else if (trio && state.open.length === 0) paintTrio(trio, 0);
      }, reducedMotion() ? 0 : 320);
    }
    if (result === "miss") {
      if (state.misses === pairs * 2) hint(stage, level.mode === "three" ? "Открывай по три одинаковые — запоминай, где какая!" : "Запоминай, где какая картинка!");
      scope.later(() => {
        for (const j of closeMiss(state)) show(j, false);
        if (trio) paintTrio(trio, 0);
      }, 1000);
    }
  }

  return scope.dispose;
}
