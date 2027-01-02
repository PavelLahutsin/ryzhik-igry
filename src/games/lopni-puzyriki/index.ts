import { audio } from "../../shared/audio";
import { centre, showTap } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { reducedMotion, useStyles } from "../../shared/style";
import { createAutoHint } from "../../shared/autoHint";
import { hintStop, praiseWord, svgNode } from "../../shared/ui";
import { rate } from "../../shared/stars";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import {
  COLORS,
  LEVELS,
  WORLDS,
  colorById,
  nextTask,
  playFestivePop,
  playPop,
  respawn,
  startLayout,
  shapeById,
  targetOf,
  targetShapeOf,
  taskText,
  toySvg,
  type BubbleLevel,
  type BubbleSpec,
} from "./bubbles";

/** «Лопни пузырики»: a calm soap-bubble field — pop, catch a colour, count in order. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "lopni-puzyriki",
      title: "Лопни пузырики",
      subtitle: "Лопай пузырики, снежинки и шарики",
      levels: LEVELS,
      worlds: WORLDS,
      thumb: (level) => {
        const ids =
          level.mode === "color"
            ? [COLORS.find((c) => c.id !== level.targetColor)!.id, level.targetColor!, COLORS.find((c) => c.id !== level.targetColor)!.id]
            : ["red", "blue", "yellow"];
        return el(
          "span",
          { class: "bp-thumb", attrs: { "aria-hidden": "true", ...(level.toy ? { "data-toy": level.toy } : {}) } },
          ids.map((id, i) => {
            const mark = level.toy
              ? svgNode(toySvg(level.toy), "bp-thumb__toy")
              : level.mode === "order"
                ? String(i + 1)
                : level.mode === "shape"
                  ? svgNode(shapeById(i === 1 ? level.targetShape! : SHAPE_THUMBS[i]!).svg, "bp-thumb__shape")
                  : "";
            return el("i", { style: { "--b": colorById(id).color } }, [mark]);
          }),
        );
      },
      caption: (level) =>
        level.toy === "star"
          ? `Звёздочки 1…${level.max}`
          : level.toy === "bauble"
            ? `Красные шарики: ${level.goal}`
            : level.toy === "snowflake"
              ? `Снежинки: ${level.goal}`
              : level.mode === "order"
                ? `Числа 1…${level.max}`
                : level.mode === "color" || level.mode === "shape"
                  ? `Нужные пузырики: ${level.goal}`
                  : `Пузырики: ${level.goal}`,
      play,
    },
    root,
  );
}

/** Droplets a bubble bursts into. */
const DROPS = 10;
const SHAPE_THUMBS = ["square", "circle", "triangle"] as const;

type Bubble = {
  spec: BubbleSpec;
  el: HTMLButtonElement;
  /** Horizontal base (%) and vertical position (%) of the field. */
  x: number;
  y: number;
  /** Rise speed, % of field height per second. */
  vy: number;
  phase: number;
  popped: boolean;
};

function play(stage: HTMLElement, level: BubbleLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stopHint = (): void => {};
  scope.add(() => stopHint());
  const say = (text: string, ms?: number): void => {
    stopHint();
    stopHint = hintStop(stage, text, ms);
  };
  const calm = reducedMotion();
  const target = targetOf(level);
  const targetShape = targetShapeOf(level);
  const autoHint = createAutoHint();
  const bubbles: Bubble[] = [];
  let misses = 0;
  let hints = 0;
  let popped = 0;
  let next = 1;
  let won = false;
  let raf = 0;
  let last = 0;

  const taskLine = el("span", { class: "bp-task__text", text: taskText(level) });
  // The task as a picture: the bubble to look for now (a colour with its mark, or the next number).
  const badge = level.mode === "free" ? null : el("span", { class: "bp-badge", attrs: { "aria-hidden": "true" } });
  if (target) showBadge(target.id, level.toy === "bauble" ? "" : target.mark);
  else if (targetShape) showShapeBadge(targetShape.id);
  else if (level.mode === "order") showBadge(startLayout(level)[0]!.color, "1");
  if (level.toy === "bauble" && badge) badge.append(svgNode(toySvg("bauble"), "bp-badge__toy"));
  const dots = el(
    "div",
    { class: "bp-dots", attrs: { "aria-hidden": "true" } },
    Array.from({ length: level.goal }, () => el("i")),
  );
  const field = el("div", {
    class: "bp-field",
    attrs: {
      "data-mode": level.mode,
      ...(level.toy ? { "data-toy": level.toy } : {}),
      ...(level.mode === "order" && (level.max ?? 3) >= 7 ? { "data-count": String(level.max) } : {}),
    },
  });
  stage.append(el("div", { class: "bp-top" }, [el("p", { class: "bp-task" }, [taskLine, badge]), dots]), field);

  function showBadge(color: string, mark: string): void {
    if (!badge) return;
    const c = colorById(color);
    badge.dataset.color = c.id;
    badge.style.setProperty("--b", c.color);
    badge.style.setProperty("--b-soft", c.soft);
    badge.replaceChildren(mark);
  }

  function showShapeBadge(shapeId: string): void {
    if (!badge) return;
    const shape = shapeById(shapeId);
    badge.dataset.color = "yellow";
    badge.dataset.shape = shape.id;
    badge.style.setProperty("--b", "#ffd97d");
    badge.style.setProperty("--b-soft", "#ffedc2");
    badge.replaceChildren(svgNode(shape.svg, "bp-badge__shape"));
  }

  /** A calm grid spot for the i-th bubble (reduced motion, or a crowded starting spread). */
  const cols = level.mode === "order" && (level.max ?? 3) >= 7 ? 4 : 3;
  const spot = (i: number): { x: number; y: number } => ({
    x: cols === 4 ? 12 + (i % 4) * 24 : 16 + (i % 3) * 30 + (i % 2) * 6,
    y: (cols === 4 ? 28 : 22) + Math.floor(i / cols) * (cols === 4 ? 36 : 28),
  });
  const packedStart = level.mode === "shape" || !!level.toy || (level.mode === "order" && (level.max ?? 3) >= 7);

  function place(b: Bubble, t: number): void {
    // jsdom has no layout: fall back to a phone-sized field so the game still works.
    const w = field.clientWidth || 360;
    const h = field.clientHeight || 480;
    const size = b.el.offsetWidth || 72;
    const sway = calm ? 0 : Math.sin(t / 900 + b.phase) * Math.min(14, w * 0.03);
    const px = Math.max(0, Math.min(w - size, (b.x / 100) * w - size / 2 + sway));
    const py = (b.y / 100) * h - size / 2;
    b.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
  }

  function makeBubble(spec: BubbleSpec, x: number, y: number): Bubble {
    const c = colorById(spec.color);
    const shape = spec.shape ? shapeById(spec.shape) : undefined;
    const mark = el("span", { class: "bp-bubble__mark", attrs: { "aria-hidden": "true" } });
    if (spec.num !== undefined) mark.textContent = String(spec.num);
    else if (shape) mark.append(svgNode(shape.svg, "bp-bubble__shape"));
    else if (!level.toy) mark.textContent = c.mark;
    const toy = level.toy ? svgNode(toySvg(level.toy), "bp-bubble__toy") : null;
    const label =
      level.toy === "snowflake"
        ? "Снежинка"
        : level.toy === "bauble"
          ? `Шарик: ${c.name}`
          : level.toy === "star"
            ? `Звёздочка ${spec.num}`
            : spec.num !== undefined
              ? `Пузырик ${spec.num}`
              : shape
                ? `Пузырик: ${shape.name}`
                : `Пузырик: ${c.name}`;
    const node = el(
      "button",
      {
        class: "bp-bubble",
        attrs: {
          type: "button",
          "data-color": spec.color,
          "data-num": spec.num !== undefined ? String(spec.num) : null,
          "data-shape": spec.shape ?? null,
          "data-toy": level.toy ?? null,
          "aria-label": label,
        },
        style: { "--b": c.color, "--b-soft": c.soft },
      },
      [
        level.toy
          ? toy
          : el("span", { class: "bp-bubble__film", attrs: { "aria-hidden": "true" }, style: { "--lag": `${-(bubbles.length % 7) * 0.7}s` } }),
        mark,
      ],
    );
    const b: Bubble = { spec, el: node, x, y, vy: 5 + Math.random() * 4, phase: Math.random() * Math.PI * 2, popped: false };
    // Track pointerdown so the follow-up click (including on a wrong bubble, where popped stays false) never counts twice.
    let skipClick = false;
    node.addEventListener("pointerdown", () => {
      skipClick = true;
      audio.unlock();
      attempt(b);
    });
    node.addEventListener("pointercancel", () => {
      skipClick = false;
    });
    // Pressed and dragged away: no click follows, so a later keyboard Enter
    // on this same bubble must not be swallowed by the stale skip flag.
    node.addEventListener("pointerleave", () => {
      skipClick = false;
    });
    node.addEventListener("blur", () => {
      skipClick = false;
    });
    node.addEventListener("click", (e) => {
      if (skipClick) {
        skipClick = false;
        return;
      }
      if (e.detail > 0) return;
      attempt(b);
    });
    field.append(node);
    bubbles.push(b);
    place(b, 0);
    return b;
  }

  function removeBubble(b: Bubble): void {
    b.el.remove();
    const i = bubbles.indexOf(b);
    if (i >= 0) bubbles.splice(i, 1);
  }

  function sparkle(b: Bubble): void {
    const burst = el(
      "span",
      {
        class: "bp-sparkle",
        attrs: { "aria-hidden": "true", "data-color": b.spec.color },
        style: { transform: b.el.style.transform, "--b": colorById(b.spec.color).color },
      },
      Array.from({ length: DROPS }, (_, i) => el("i", { style: { "--a": `${(i * 360) / DROPS}deg` } })),
    );
    field.append(burst);
    scope.later(() => burst.remove(), 700);
  }

  function candidate(): Bubble | undefined {
    const live = bubbles.filter((b) => !b.popped);
    if (level.mode === "color") return live.find((b) => b.spec.color === target!.id);
    if (level.mode === "shape") return live.find((b) => b.spec.shape === targetShape!.id);
    if (level.mode === "order") return live.find((b) => b.spec.num === next);
    return live[0];
  }

  function showHint(): void {
    if (won) return;
    const b = candidate();
    if (!b) return;
    if (autoHint.recordShown(b.el)) hints++;
    replayClass(b.el, "is-hinted");
  }

  function miss(b: Bubble, text: string): void {
    misses++;
    replayClass(b.el, "is-wobble");
    audio.play("boing");
    say(text);
    if (autoHint.recordMiss()) showHint();
  }

  function win(): void {
    won = true;
    cancelAnimationFrame(raf);
    audio.play("sparkle");
    const cheer = praiseWord();
    say(cheer === "Получилось!" ? cheer : `${cheer} Получилось!`, 1300);
    scope.later(() => api.win(rate(misses, hints)), 900);
  }

  function pop(b: Bubble): void {
    b.popped = true;
    b.el.classList.add("is-popped");
    b.el.disabled = true;
    if (level.toy) playFestivePop();
    else playPop();
    if (!calm) sparkle(b);
    popped++;
    dots.children[popped - 1]?.classList.add("is-done");
    autoHint.reset();
    const rest = bubbles.filter((o) => !o.popped).map((o) => o.spec);
    const spec = respawn(level, b.spec, rest);
    scope.later(() => {
      removeBubble(b);
      if (won || !spec) return;
      if (calm) {
        const slots = Array.from({ length: cols === 4 ? 8 : 9 }, (_, i) => spot(i));
        const free = slots.filter(
          (pt) =>
            Math.hypot(pt.x - b.x, pt.y - b.y) > 4 &&
            bubbles.every((o) => Math.hypot(o.x - pt.x, o.y - pt.y) > 12),
        );
        const pick = free.length
          ? free[Math.floor(Math.random() * free.length)]!
          : slots.find((pt) => Math.hypot(pt.x - b.x, pt.y - b.y) > 4) ?? slots[0]!;
        makeBubble(spec, pick.x, pick.y);
      } else {
        makeBubble(spec, 10 + Math.random() * 80, 108);
      }
    }, 450);
    if (level.mode === "order") {
      next++;
      if (popped < level.goal) {
        taskLine.textContent = nextTask(next);
        showBadge(rest.find((s) => s.num === next)!.color, String(next));
        replayClass(badge!, "is-new");
      }
    }
    if (popped >= level.goal) win();
  }

  function attempt(b: Bubble): void {
    if (won || b.popped) return;
    if (level.mode === "color" && b.spec.color !== target!.id) {
      miss(b, level.toy === "bauble" ? "Это другой шарик. Лопни красный!" : `Это другой цвет. Лопни ${target!.name}!`);
      return;
    }
    if (level.mode === "shape" && b.spec.shape !== targetShape!.id) {
      miss(b, `Это другая фигурка. Лопни ${targetShape!.ask}!`);
      return;
    }
    if (level.mode === "order" && b.spec.num !== next) {
      miss(b, level.toy === "star" ? `Сначала лопни звёздочку ${next}!` : `Сначала лопни пузырик с числом ${next}!`);
      return;
    }
    pop(b);
  }

  function tick(t: number): void {
    if (scope.disposed || won || !field.isConnected) return;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    for (const b of bubbles) {
      if (b.popped) continue;
      b.y -= b.vy * dt;
      // A bubble that floated away comes back from the bottom: the field is never empty.
      if (b.y < -12) {
        b.y = 110;
        b.x = 10 + Math.random() * 80;
      }
      place(b, t);
    }
    raf = requestAnimationFrame(tick);
  }

  startLayout(level).forEach((spec, i) => {
    const p = spot(i);
    const grid = calm || packedStart;
    makeBubble(spec, grid ? p.x : p.x + Math.random() * 8 - 4, grid ? p.y : 8 + Math.random() * 88);
  });
  if (!calm) raf = requestAnimationFrame(tick);
  scope.add(() => cancelAnimationFrame(raf));
  // With still motion there is no frame loop: keep the calm grid inside the
  // field after a resize or a phone rotation (positions are pixels).
  if (calm) scope.listen(window, "resize", () => {
    for (const b of bubbles) place(b, 0);
  });

  if (level.mode === "order") {
    scope.listen(window, "keydown", (event) => {
      const e = event as KeyboardEvent;
      // A held key auto-repeats: only a fresh press pops a bubble.
      if (e.repeat) return;
      const k = e.key;
      if (k < "1" || k > "9") return;
      const b = bubbles.find((o) => !o.popped && o.spec.num === Number(k));
      if (b) {
        audio.unlock();
        attempt(b);
      }
    });
  }

  api.setHint(showHint);
  api.setDemo(() => {
    const b = candidate();
    if (!won && b) showTap(centre(b.el), stage);
  });

  return scope.dispose;
}
