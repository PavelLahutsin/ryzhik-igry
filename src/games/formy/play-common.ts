import { audio } from "../../shared/audio";
import { centre, showDrag, showTap } from "../../shared/guide";
import { character } from "../../shared/assets";
import { el, replayClass } from "../../shared/dom";
import type { Point } from "../../shared/drag";
import { OBJECTS, type Gender } from "../../shared/objects";
import { reducedMotion } from "../../shared/style";
import { loadSeen, markSeen } from "../../shared/seen";
import { speakButton } from "../../shared/speak";
import { svgNode } from "../../shared/ui";
import type { AskIcon } from "./ask-icons";
import { demoFor, type DemoTarget } from "./demos";
import { demoKey, FORMY_BUBBLE, FORMY_FALLBACK, FORMY_RESULT_VOICE, taskKey, taskVoice, type TaskKey } from "./voice";
import { cornerPoints, pickTarget } from "./logic";
import { bookSvg, FIG_R, figSvg, holeSvg, pencilSvg, POLE, shapeIcon } from "./art";
import type { FormLevel } from "./levels";

/** prefers-reduced-motion, or the shell flag set from it at startup. */
export function calmMotion(): boolean {
  return reducedMotion() || document.documentElement.dataset.motion === "reduced";
}

export type Target = { node: HTMLElement; key: string };

/** The target under the finger (see pickTarget). */
export function targetAt<T extends { node: Element }>(p: Point, targets: readonly T[]): T | null {
  const i = pickTarget(p, targets.map((t) => t.node.getBoundingClientRect()), 10);
  return i < 0 ? null : targets[i]!;
}
export type Item = { node: HTMLElement; key: string; name: string; gender?: Gender };

export type Setup = {
  area: HTMLElement;
  targets: Target[];
  items: Item[];
  /** Custom rule (pyramid); default is key equality. */
  accept?: (item: Item, target: Target) => boolean;
  /** Show the thing in its place. */
  onPlaced: (item: Item, target: Target, count: number) => void;
  /** Said on a wrong drop. */
  wrongText: (item: Item, target: Target) => string;
  /** Hint: which item and target to show. */
  hintPair: () => [Item, Target] | null;
};

export const SIZE_OWNER: Record<"big" | "mid" | "small", { who: string; char: string; name: string }> = {
  big: { who: "папе", char: "papa", name: "Папа" },
  mid: { who: "маме", char: "mama", name: "Мама" },
  small: { who: "Рыжику", char: "ryzhik", name: "Рыжик" },
};

/** The picture of the question next to the bubble (v23). */
const ASK_ICON: Partial<Record<TaskKey, AskIcon>> = {
  "family:2": "plates",
  "family:3": "plates",
  pyramid: "stairsDown",
  sorter: "fitOne",
  "order:up": "stairsUp",
  "order:down": "stairsDown",
  "pick:compare:size:most:2": "bigOne",
  "pick:compare:size:most:3+": "bigOne",
  "pick:compare:size:least:2": "smallOne",
  "pick:compare:size:least:3+": "smallOne",
  "pick:compare:length:most": "longOne",
  "pick:compare:length:least": "shortOne",
  "pick:compare:height:most": "tallOne",
  "pick:compare:height:least": "lowOne",
  "pick:compare:thick:most": "thickOne",
  "pick:compare:thick:least": "thinOne",
  "pick:same": "sameOne",
  "pick:odd:shape": "oddOne",
  "pick:odd:tint": "oddOne",
  "pick:odd:size": "oddOne",
  "pick:pattern": "nextOne",
  "pick:fit": "fitOne",
};

/** The line Ryzhik says for the level: the new one, or an older recorded one that fits. */
export function spokenTask(level: FormLevel): string {
  const id = taskVoice(level);
  const old = FORMY_FALLBACK[taskKey(level)];
  return !audio.hasVoice(id) && old && audio.hasVoice(old) ? old : id;
}

/** Say a result line if it is recorded (never instead of the game's sounds). */
export const sayIf = (id: string | undefined): void => {
  if (id && audio.hasVoice(id)) audio.say(id);
};

/**
 * The task line on top: a picture of the question, one clear instruction
 * (Ryzhik says it; 🔊 repeats it), and dots for the progress.
 */
export function taskBar(level: FormLevel): { node: HTMLElement; text: string; say: (t: string) => void; dots: (done: number, total: number) => void } {
  const key = taskKey(level);
  const voice = taskVoice(level);
  const text = FORMY_BUBBLE[voice] ?? level.ask;
  const sayText = el("p", { class: "fm-say__text", attrs: { "aria-live": "polite" }, text });
  const dotRow = el("div", { class: "fm-say__dots", attrs: { "aria-hidden": "true" } });
  const icon = ASK_ICON[key];
  const speak = speakButton(spokenTask(level));
  // The question pictures load lazily (ask-icons.ts): the task bar shows at
  // once, the icon arrives shortly after. A late chunk paints only a bar that
  // is still on screen, never one left behind by a level switch.
  const iconBox = icon ? el("span", { class: "fm-say__icon", attrs: { "aria-hidden": "true" } }) : null;
  if (icon && iconBox) {
    const box = iconBox;
    void import("./ask-icons").then(
      (m) => {
        if (box.isConnected) box.innerHTML = m.ASK_ICONS[icon];
      },
      () => {},
    );
  }
  const node = el("div", { class: "fm-say" }, [
    el("div", { class: "fm-say__bubble" }, [
      ...(iconBox ? [iconBox] : []),
      el("div", { class: "fm-say__body" }, [sayText, dotRow]),
      speak.node,
    ]),
  ]);
  return {
    node,
    text,
    say: (t) => {
      sayText.textContent = t;
      replayClass(sayText, "is-new");
    },
    dots: (done, total) => dotRow.replaceChildren(...Array.from({ length: total }, (_, i) => el("i", { class: i < done ? "is-on" : "" }))),
  };
}

/** A picture of the trial pair. */
function trialNode(t: DemoTarget): HTMLElement {
  let n: HTMLElement;
  if ("fig" in t) n = svgNode(figSvg(t.fig), "fm-trial__art");
  else if ("obj" in t) {
    n = svgNode(OBJECTS[t.obj].svg, "fm-trial__art");
    n.style.transform = t.size === "small" ? "scale(.55)" : "";
  } else if ("measure" in t) n = svgNode(t.measure === "length" ? pencilSvg(t.v, 2, t.color) : bookSvg(t.v, 2, t.color), `fm-trial__art fm-m--${t.measure}`);
  else if (t.slot === "papa") n = el("img", { class: "fm-trial__art", attrs: { src: character("papa"), alt: "", draggable: "false" } });
  else if (t.slot === "pole") n = svgNode(POLE, "fm-trial__art");
  else if (t.slot === "hole") n = svgNode(holeSvg(t.shape), "fm-trial__art");
  else if (t.slot === "box") n = svgNode(t.tint ? figSvg({ shape: t.shape, tint: t.tint, size: 2 }) : shapeIcon(t.shape), "fm-trial__art fm-trial__box");
  else n = el("div", { class: "fm-trial__art fm-trial__shelf" });
  return el("div", { class: "fm-trial__i" }, [n]);
}

/**
 * v23: the hand shows the move on a separate trial pair above the field (not
 * the level's answers), then Ryzhik says the task. The first time a child
 * meets a kind of task, and again after 4 s without a touch — at most 3 times
 * a level.
 */
export function trialDemo(layout: HTMLElement, level: FormLevel, later: (fn: () => void, ms: number) => void, listen: (target: EventTarget, type: string, fn: (event: Event) => void) => void): { run: () => void; firstTime: () => void } {
  const demo = demoFor(demoKey(level));
  let shown = 0;
  let token = 0;
  let lastTouch = Date.now();
  let watching = false;
  let box: HTMLElement | null = null;
  const stop = (): void => {
    token++;
    box?.remove();
    box = null;
  };
  // Registered on the scope so a level switch removes it at once, not only
  // when the detached layout is garbage-collected.
  listen(layout, "pointerdown", () => {
    lastTouch = Date.now();
    stop();
  });
  const run = (): void => {
    if (!demo || shown >= 3 || box || !layout.isConnected || document.querySelector(".ht")) return;
    shown++;
    const mine = ++token;
    const nodes = demo.trial.map(trialNode);
    box = el("div", { class: "fm-trial", attrs: { "aria-hidden": "true" } }, nodes);
    layout.append(box);
    if (!audio.saidRecently("v07", 2000)) audio.say("v07");
    let t = 700;
    for (const step of demo.steps) {
      const from = nodes[step.from]!;
      if (step.move === "drag") {
        const to = nodes[step.to!]!;
        later(() => mine === token && showDrag(centre(from), centre(to)), t);
        later(() => {
          if (mine !== token) return;
          from.classList.add("is-moved");
          replayClass(to, "is-got");
        }, t + 1500);
        t += 2100;
      } else if (step.move === "tap") {
        later(() => mine === token && showTap(centre(from)), t);
        later(() => mine === token && from.classList.add("is-right"), t + 900);
        t += 1800;
      } else {
        const f = demo.trial[step.from];
        const fig = f && "fig" in f ? f.fig : null;
        const pts = fig ? cornerPoints(fig.shape, 50, 50, FIG_R[fig.size]) : [];
        pts.forEach(([x, y], i) => {
          later(() => {
            if (mine !== token) return;
            const r = from.getBoundingClientRect();
            showTap({ x: r.left + (x / 100) * r.width, y: r.top + (y / 100) * r.height });
            sayIf(FORMY_RESULT_VOICE.count[i]);
          }, t);
          t += 1100;
        });
        t += 600;
      }
    }
    later(() => {
      if (mine !== token) return;
      stop();
      audio.say(spokenTask(level));
      lastTouch = Date.now();
    }, t + 300);
  };
  const watch = (): void => {
    if (watching) return;
    watching = true;
    const tick = (): void => {
      if (!layout.isConnected || shown >= 3) return;
      if (!box && Date.now() - lastTouch >= 4000) run();
      later(tick, 1000);
    };
    later(tick, 4000);
  };
  return {
    run,
    firstTime: () => {
      if (!demo) return;
      const id = `formy-demo:${demo.key}`;
      void loadSeen().then((seen) => {
        if (seen.tips.includes(id)) return;
        void markSeen("tips", id);
        // The guided first level runs the demo itself (levelgame), after «Как играть».
        const go = (): void => {
          if (!layout.isConnected) return;
          if (document.querySelector(".ht")) return later(go, 800);
          if (!document.body.classList.contains("is-tutorial")) run();
          watch();
        };
        later(go, 2600);
      });
    },
  };
}
