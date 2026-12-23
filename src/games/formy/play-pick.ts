import { audio, NOTES } from "../../shared/audio";
import { centre, showTap } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import type { PlayApi } from "../../shared/levelgame";
import { createAutoHint } from "../../shared/autoHint";
import { svgNode } from "../../shared/ui";
import { cornersSvg, figHoleSvg, figSvg, numberSvg } from "./art";
import { makeRounds, starsFor, type Round } from "./logic";
import type { FormLevel, PickLevel } from "./levels";
import { demoFor } from "./demos";
import { demoKey, FORMY_RESULT_VOICE } from "./voice";
import { sayIf, spokenTask, taskBar, trialDemo } from "./play-common";
import { measureNode } from "./thumbs";

/** One-tap questions: compare, same, odd one out, pattern, fit, corners. */
export function play(stage: HTMLElement, level: FormLevel, _index: number, api: PlayApi): () => void {
  // Only pick levels reach this renderer (the dispatcher routes by mode).
  const { spec, rounds: roundCount, done } = level as PickLevel;
  const scope = createScope();
  const { later } = scope;
  const rounds = makeRounds(spec, roundCount, Math.random);
  let at = 0;
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  let busy = false;
  const bar = taskBar(level);
  const question = el("div", { class: `fm-q fm-q--${spec.kind}` });
  const options = el("div", { class: `fm-opts fm-opts--${spec.kind}`, attrs: { role: "group" } });
  const layout = el("div", { class: `fm-layout fm-layout--pick fm-layout--${spec.kind}` }, [bar.node, question, options]);
  stage.append(layout);
  audio.say(spokenTask(level), { after: true });
  const trial = trialDemo(layout, level, later, scope.listen);
  let buttons: HTMLButtonElement[] = [];

  // Keyboard: arrows move between the answers, Enter/Space presses (native).
  scope.listen(layout, "keydown", (e) => {
    const ke = e as KeyboardEvent;
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
    if (!keys.includes(ke.key) || buttons.length === 0) return;
    const live = buttons.filter((b) => !b.disabled);
    if (live.length === 0) return;
    const cur = live.indexOf(document.activeElement as HTMLButtonElement);
    let next: number;
    if (ke.key === "Home") next = 0;
    else if (ke.key === "End") next = live.length - 1;
    else if (ke.key === "ArrowLeft" || ke.key === "ArrowUp") next = cur <= 0 ? live.length - 1 : cur - 1;
    else next = cur < 0 ? 0 : (cur + 1) % live.length;
    ke.preventDefault();
    live[next]!.focus();
  });

  const optionArt = (round: Round, i: number): HTMLElement => {
    switch (round.kind) {
      case "compare":
        return round.thing ? measureNode("size", round.values[i]!, round.values.length, "fm-opt__art", round.thing) : measureNode(round.dim, round.values[i]!, round.values.length, "fm-opt__art");
      case "corners":
        return svgNode(numberSvg(round.options[i]!), "fm-opt__art");
      default:
        return svgNode(figSvg(round.options[i]!), "fm-opt__art");
    }
  };

  function show(): void {
    const round = rounds[at]!;
    busy = false;
    // v23: one question per level — the same words every round.
    bar.say(bar.text);
    bar.dots(at, rounds.length);
    question.replaceChildren();
    question.className = `fm-q fm-q--${round.kind}`;
    if (round.kind === "same") question.append(el("div", { class: "fm-sample" }, [svgNode(figSvg(round.sample), "fm-sample__art")]));
    if (round.kind === "pattern") {
      question.append(
        el("div", { class: "fm-row", style: { "--n": String(round.row.length + 1) } as Record<string, string> }, [...round.row.map((f) => svgNode(figSvg({ ...f, size: 3 }), "fm-row__i")), el("span", { class: "fm-row__gap", text: "?" })]),
      );
    }
    if (round.kind === "fit") question.append(el("div", { class: "fm-holebox" }, [svgNode(figHoleSvg(round.hole), "fm-holebox__art")]));
    if (round.kind === "corners") question.append(el("div", { class: "fm-cornerbox" }, [svgNode(cornersSvg(round.shape, round.tint, false), "fm-cornerbox__art")]));
    // Compare and odd one out: the things themselves are the answers, in the big panel.
    const inPanel = round.kind === "compare" || round.kind === "odd";
    const host = inPanel ? question : options;
    options.replaceChildren();
    options.hidden = inPanel;
    const count = round.kind === "compare" ? round.values.length : round.options.length;
    const row = el("div", { class: `fm-choice fm-choice--${round.kind}${round.kind === "compare" ? ` fm-choice--${round.dim}` : ""}`, style: { "--n": String(count) } as Record<string, string> });
    buttons = Array.from({ length: count }, (_, i) => {
      const b = el("button", { class: "fm-opt", attrs: { type: "button", "data-i": String(i) }, on: { click: () => choose(i) } }, [optionArt(round, i)]);
      if (i === round.answer) b.dataset.ok = ""; // for the play-through QA
      row.append(b);
      return b;
    });
    host.append(row);
    replayClass(question, "is-new");
  }

  function choose(i: number): void {
    const round = rounds[at]!;
    const b = buttons[i]!;
    if (busy || b.disabled) return;
    audio.unlock();
    if (i !== round.answer) {
      misses++;
      audio.play("boing");
      replayClass(b, "is-wrong");
      // A wrong answer goes pale and can't be tapped again: the child always gets there.
      b.disabled = true;
      b.classList.add("is-off");
      bar.say(wrongLine(round));
      sayIf(round.kind === "fit" ? FORMY_RESULT_VOICE.miss.fit : round.kind === "compare" ? FORMY_RESULT_VOICE.miss.compare : round.kind === "odd" ? FORMY_RESULT_VOICE.miss.odd : round.kind === "pattern" ? FORMY_RESULT_VOICE.miss.pattern : undefined);
      if (autoHint.recordMiss()) showHint();
      return;
    }
    busy = true;
    b.classList.add("is-right");
    audio.play("pop");
    if (round.kind === "pattern") {
      const gap = question.querySelector(".fm-row__gap");
      gap?.replaceWith(svgNode(figSvg({ ...round.options[i]!, size: 3 }), "fm-row__i fm-row__i--new"));
    }
    if (round.kind === "fit") question.querySelector(".fm-holebox")?.append(svgNode(figSvg(round.options[i]!), "fm-holebox__in"));
    if (round.kind === "corners") {
      question.querySelector(".fm-cornerbox")!.replaceChildren(svgNode(cornersSvg(round.shape, round.tint, true), "fm-cornerbox__art"));
      audio.tone(NOTES[2]!, 0.15);
    }
    if (round.kind === "same") question.querySelector(".fm-sample")?.classList.add("is-got");
    autoHint.reset();
    bar.say(rightLine(round));
    if (round.kind === "fit") sayIf(FORMY_RESULT_VOICE.ok.fit);
    if (round.kind === "corners") sayIf(FORMY_RESULT_VOICE.count[round.options[round.answer]! - 1]);
    if (round.kind === "compare" && round.dim === "size") sayIf(round.want === "most" ? FORMY_RESULT_VOICE.size.big : FORMY_RESULT_VOICE.size.small);
    at++;
    bar.dots(at, rounds.length);
    if (at < rounds.length) {
      later(show, round.kind === "corners" ? 1500 : 1000);
      return;
    }
    api.setHint(null);
    later(() => {
      audio.play("magic");
      bar.say(done);
      question.classList.add("is-done");
    }, 600);
    later(() => api.win(starsFor(misses, hints, rounds.length), done), 1800);
  }

  function wrongLine(round: Round): string {
    switch (round.kind) {
      case "compare":
        return "Не этот. Сравни ещё раз!";
      case "same":
        return "Эта другой формы. Посмотри на уголки и бока.";
      case "odd":
        return "Эта как другие. Ищи ту, что отличается!";
      case "pattern":
        return "Посмотри, что повторяется в узоре.";
      case "fit":
        return "Не пролезет! Смотри на форму и на размер окошка.";
      case "corners":
        return "Посчитай уголки пальчиком: раз, два…";
    }
  }
  function rightLine(round: Round): string {
    switch (round.kind) {
      case "corners":
        return `Да! ${round.options[round.answer]} ${round.options[round.answer]! < 5 ? "угла" : "углов"}!`;
      case "fit":
        return "Пролезла! Как раз!";
      case "pattern":
        return "Да, узор продолжается!";
      default:
        return "Правильно!";
    }
  }

  api.setDemo(() => {
    if (demoFor(demoKey(level))) return trial.run();
    // Between rounds `at` already points ahead while `buttons` are the old ones.
    if (busy) return;
    const b = buttons[rounds[at]?.answer ?? -1];
    if (b) showTap(centre(b));
  });
  trial.firstTime();
  function showHint(): void {
    const b = buttons[rounds[at]?.answer ?? -1];
    if (!b || busy) return;
    if (autoHint.recordShown(b)) hints++;
    replayClass(b, "is-hint");
  }
  api.setHint(showHint);
  show();
  return scope.dispose;
}
