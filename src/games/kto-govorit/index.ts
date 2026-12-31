import { audio } from "../../shared/audio";
import { createAutoHint } from "../../shared/autoHint";
import { el, replayClass } from "../../shared/dom";
import { centre, showTap } from "../../shared/guide";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { createRng } from "../../shared/rng";
import { rate } from "../../shared/stars";
import { reducedMotion, useStyles } from "../../shared/style";
import { hintStop, praiseWord, svgNode } from "../../shared/ui";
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
  '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 12h6l7-6v20l-7-6H5z" fill="#fffcf7" stroke="#3b2e25" stroke-width="2.4" stroke-linejoin="round"/><path class="kg-arc" d="M22.5 11.5q3.6 4.5 0 9" fill="none" stroke="#3b2e25" stroke-width="2.6" stroke-linecap="round"/><path class="kg-arc" d="M26 8.5q5.6 7.5 0 15" fill="none" stroke="#3b2e25" stroke-width="2.6" stroke-linecap="round"/></svg>';
const STAR =
  '<svg viewBox="0 0 32 32"><path d="m16 4 3.7 7.7 8.3 1.1-6.1 5.9 1.5 8.4L16 23l-7.4 4.1 1.5-8.4L4 12.8l8.3-1.1z" fill="#ffc94a" stroke="#c98a12" stroke-width="2.4" stroke-linejoin="round"/></svg>';
/** How long the button shows that a voice is heard: the recordings last 1–2.8 s. */
const VOICE_MS = 2300;
const STARS = 8;

function play(stage: HTMLElement, level: KgLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  let roundScope = createScope();
  let stopHint = (): void => {};
  scope.add(() => {
    stopHint();
    roundScope.dispose();
  });
  const say = (text: string, ms?: number): void => {
    stopHint();
    stopHint = hintStop(stage, text, ms);
  };
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  const calm = reducedMotion();
  let current = 0;
  let target: KgItem;
  let answered = false;
  let replayGen = 0;
  let cards = new Map<string, HTMLElement>();
  let listen: HTMLElement = el("button");

  let voiceGen = 0;

  function sayTarget(): void {
    audio.playObject(target.id, target.sound, "kto");
    // With the sound switched off nothing is heard, so nothing pretends to sound.
    if (audio.enabled === false) return;
    const button = listen;
    const gen = ++voiceGen;
    button.classList.add("is-playing");
    // A replay keeps the waves running; only the last one stops them.
    roundScope.later(() => {
      if (gen === voiceGen) button.classList.remove("is-playing");
    }, VOICE_MS);
  }

  /** A little ring of stars around the right card. */
  function starBurst(card: HTMLElement): void {
    if (calm) return;
    const burst = el(
      "span",
      { class: "kg-stars", attrs: { "aria-hidden": "true" } },
      Array.from({ length: STARS }, (_, i) => {
        const star = svgNode(STAR, "kg-stars__one");
        star.style.setProperty("--a", `${(i * 360) / STARS + 22.5}deg`);
        return star;
      }),
    );
    card.append(burst);
    roundScope.later(() => burst.remove(), 1100);
  }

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
      [svgNode(SPEAKER, "kg-listen__icon"), el("span", { class: "kg-listen__text", text: "Послушать ещё" }), el("span", { class: "kg-bars", attrs: { "aria-hidden": "true" } }, Array.from({ length: 4 }, () => el("i")))],
    );

    const dots = el(
      "span",
      { class: "kg-round", attrs: { "aria-label": `Раунд ${current + 1} из ${level.rounds}` } },
      Array.from({ length: level.rounds }, (_, i) =>
        el("i", { class: i < current ? "is-done" : i === current ? "is-now" : "" }),
      ),
    );
    const note = el("p", { class: "kg-note" }, [
      el("span", { class: "kg-progress" }, [dots, el("span", { class: "kg-round__num", text: `${current + 1} из ${level.rounds}` })]),
      el("span", { class: "kg-ask", text: "Кто так говорит? Послушай и нажми!" }),
    ]);

    const grid = el("div", { class: "kg-grid", attrs: { "data-n": String(round.choices.length) } });
    for (const item of round.choices) {
      const name = el("span", { class: "kg-card__name" });
      const card = el(
        "button",
        {
          class: "kg-card",
          attrs: { type: "button", "data-id": item.id, "aria-label": item.name },
          on: { click: () => pick(item, card, name) },
        },
        [el("span", { class: "kg-card__scene", attrs: { "aria-hidden": "true" } }), svgNode(item.svg, "kg-card__art"), name],
      );
      cards.set(item.id, card);
      grid.append(card);
    }
    stage.append(el("div", { class: "kg-head" }, [listen, note]), el("div", { class: "kg-field" }, [grid]));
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
      say("Послушай ещё разок!");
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
    starBurst(card);
    name.textContent = `${item.name} — ${item.word}`;
    for (const [id, node] of cards) {
      if (id === item.id) continue;
      node.classList.add("is-dim");
      node.inert = true;
    }
    audio.play("sparkle");
    say(praiseWord(), 1200);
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

  // The animal sound stops in the background. When the child comes back, it plays again.
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden || answered || !listen.isConnected) return;
    sayTarget();
  });

  showRound();
  return scope.dispose;
}
