import { audio } from "../../shared/audio";
import { createAutoHint } from "../../shared/autoHint";
import { el, replayClass } from "../../shared/dom";
import { centre, showTap } from "../../shared/guide";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { createRng } from "../../shared/rng";
import { rate } from "../../shared/stars";
import { useStyles } from "../../shared/style";
import { hint, praiseWord, svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { LEVELS, WORLDS, buildRound, type KgItem, type KgLevel } from "./rounds";

/** «Кто так говорит?»: hear a sound and tap the picture that makes it. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "kto-govorit",
      title: "Кто так говорит?",
      subtitle: "Слушай звук и найди, кто так говорит",
      levels: LEVELS,
      worlds: WORLDS,
      thumb: (level) =>
        el("span", { class: "kg-thumb" }, [svgNode(buildRound(level, 0, createRng(1)).target.svg, "kg-thumb__art")]),
      caption: (level) => `${level.rounds} раунда · ${level.choices} картинки`,
      play,
    },
    root,
  );
}

const SPEAKER =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h6l7-6v20l-7-6H5z" fill="#ffc94a" stroke="#3b2e25" stroke-width="2" stroke-linejoin="round"/><path d="M23 11q4 5 0 10M26.5 8q6 8 0 16" fill="none" stroke="#3b2e25" stroke-width="2" stroke-linecap="round"/></svg>';

function play(stage: HTMLElement, level: KgLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  let roundScope = createScope();
  scope.add(() => roundScope.dispose());
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  let current = 0;
  let target: KgItem;
  let answered = false;
  let replayGen = 0;
  let cards = new Map<string, HTMLElement>();
  let listen: HTMLElement = el("button");

  const sayTarget = (): void => audio.playObject(target.id, target.sound, "kto");

  function showRound(): void {
    roundScope.dispose();
    roundScope = createScope();
    stage.replaceChildren();
    const round = buildRound(level, current);
    target = round.target;
    answered = false;
    replayGen++;
    cards = new Map();
    autoHint.reset();

    listen = el(
      "button",
      {
        class: "kg-listen",
        attrs: { type: "button" },
        on: {
          click: () => {
            audio.unlock();
            sayTarget();
          },
        },
      },
      [svgNode(SPEAKER, "kg-listen__icon"), el("span", { class: "kg-listen__text", text: "Послушать ещё" })],
    );

    const dots = el(
      "span",
      { class: "kg-round", attrs: { "aria-label": `Раунд ${current + 1} из ${level.rounds}` } },
      Array.from({ length: level.rounds }, (_, i) =>
        el("i", { class: i < current ? "is-done" : i === current ? "is-now" : "" }),
      ),
    );
    const note = el("p", { class: "kg-note" }, [
      dots,
      el("span", { class: "kg-round__num", text: `${current + 1} из ${level.rounds}` }),
      el("span", { text: "Кто так говорит? Послушай и нажми!" }),
    ]);

    const grid = el("div", {
      class: "kg-grid",
      style: { "--cols": String(round.choices.length <= 3 ? round.choices.length : 2) },
    });
    for (const item of round.choices) {
      const name = el("span", { class: "kg-card__name" });
      const card = el(
        "button",
        {
          class: "kg-card",
          attrs: { type: "button", "data-id": item.id, "aria-label": item.name },
          on: { click: () => pick(item, card, name) },
        },
        [svgNode(item.svg, "kg-card__art"), name],
      );
      cards.set(item.id, card);
      grid.append(card);
    }
    stage.append(listen, note, grid);
    // The sound asks the question itself; the big button repeats it any time.
    roundScope.later(sayTarget, 500);
  }

  function pick(item: KgItem, card: HTMLElement, name: HTMLElement): void {
    if (answered) return;
    audio.unlock();
    if (item.id !== target.id) {
      misses++;
      replayClass(card, "is-wrong");
      audio.play("boing");
      hint(stage, "Послушай ещё разок!");
      const gen = ++replayGen;
      roundScope.later(() => {
        if (!answered && gen === replayGen) sayTarget();
      }, 600);
      if (autoHint.recordMiss()) showHint();
      return;
    }
    answered = true;
    replayGen++;
    autoHint.reset();
    card.classList.add("is-right");
    name.textContent = `${item.name} — ${item.word}`;
    for (const [id, node] of cards) {
      if (id === item.id) continue;
      node.classList.add("is-dim");
      node.inert = true;
    }
    audio.play("sparkle");
    hint(stage, praiseWord(), 1200);
    roundScope.later(sayTarget, 350);
    roundScope.later(() => {
      if (current === level.rounds - 1) {
        api.win(rate(misses, hints));
        return;
      }
      current++;
      showRound();
    }, 1800);
  }

  function showHint(): void {
    if (answered) return;
    const card = cards.get(target.id);
    if (!card) return;
    // The hint sounds the target now: cancel the replay a miss scheduled,
    // so the animal voice is not cut off and restarted mid-sound.
    replayGen++;
    if (autoHint.recordShown(target.id)) hints++;
    replayClass(card, "is-hinted");
    sayTarget();
  }
  api.setHint(showHint);
  api.setDemo(() => {
    if (!answered && listen.isConnected) showTap(centre(listen), stage);
  });

  showRound();
  return scope.dispose;
}
