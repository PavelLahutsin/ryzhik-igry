/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    setTheme: vi.fn(),
    playObject: vi.fn(),
    get theme() {
      return "home";
    },
  },
}));

import { readFileSync } from "node:fs";
import { audio } from "../../shared/audio";
import { pickedNode } from "../../shared/drag";
import { createRng, shuffle } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { levels, type Plan } from "./levels";
import { toPlace } from "./logic";

const KEY = "ryzhik-igry:stroyka:progress";
const realSetTimeout = globalThis.setTimeout;
const keyOf = (p: { kind: string; color: string; w: number; h: number; n?: number }): string => `${p.kind}-${p.color}-${p.w}x${p.h}-${p.n ?? 0}`;

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

function place(node: Element, x: number, y: number, w = 100, h = 100): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function drag(node: HTMLElement, to: { x: number; y: number }): void {
  const b = node.getBoundingClientRect();
  node.dispatchEvent(pointer("pointerdown", b.left + b.width / 2, b.top + b.height / 2));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

let root: HTMLElement;
let stop: (() => void) | undefined;
let roCallbacks: Array<() => void> = [];
const origAnimate = Element.prototype.animate;
const origPlay = HTMLMediaElement.prototype.play;
const origCapture = HTMLElement.prototype.setPointerCapture;
const origScroll = HTMLElement.prototype.scrollIntoView;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  roCallbacks = [];
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { constructor(cb: () => void) { roCallbacks.push(cb); } observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); } as unknown as typeof HTMLMediaElement.prototype.play;
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.scrollIntoView = () => {};
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  localStorage.clear();
  clearTips();
  Element.prototype.animate = origAnimate;
  HTMLMediaElement.prototype.play = origPlay;
  HTMLElement.prototype.setPointerCapture = origCapture;
  HTMLElement.prototype.scrollIntoView = origScroll;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

async function openLevel(id: string, seed = 1): Promise<Plan> {
  const n = levels.findIndex((l) => l.id === id) + 1;
  const plan = levels[n - 1]!;
  const done = levels.slice(0, n - 1).map((l) => l.id);
  if (done.length) localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }));
  vi.spyOn(Math, "random").mockImplementation(createRng(seed));
  history.replaceState(null, "", `#/stroyka/play/${n}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  await microtasks();
  await vi.advanceTimersByTimeAsync(0);
  await microtasks();
  // The world pack and the gameplay arrive by dynamic import (real I/O):
  // give them real event-loop turns until the board is on screen.
  for (let i = 0; i < 30 && !root.querySelector(".sk-board"); i++) {
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
  place(root.querySelector(".sk-board")!, 0, 0, plan.cols * 100, plan.rows * 100);
  return plan;
}

const block = (key: string): HTMLElement => root.querySelector<HTMLElement>(`.sk-block[data-key="${key}"]`)!;
const slotCenter = (_plan: Plan, s: { x: number; y: number; w: number; h: number }): { x: number; y: number } => ({ x: (s.x + s.w / 2) * 100, y: (s.y + s.h / 2) * 100 });

function dragBlockTo(plan: Plan, key: string, s: { x: number; y: number; w: number; h: number }): void {
  const node = block(key);
  place(node, 0, 900, 80, 80);
  drag(node, slotCenter(plan, s));
}

function solve(plan: Plan): void {
  for (const s of plan.pieces) {
    if (s.fixed) continue;
    const node = root.querySelector<HTMLElement>(`.sk-block[data-key="${keyOf(s)}"]:not(.is-placed)`);
    if (!node) throw new Error(`no block for ${keyOf(s)}`);
    place(node, 0, 900, 80, 80);
    drag(node, slotCenter(plan, s));
  }
}

async function winCard(): Promise<void> {
  await vi.advanceTimersByTimeAsync(3000 + 700);
  await microtasks();
}

describe("stroyka building", () => {
  it("s1: a wrong colour is a gentle miss, off-board is nothing, the right block snaps", async () => {
    const plan = await openLevel("s1");
    expect(root.querySelectorAll(".sk-ghost")).toHaveLength(4);
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("0 / 4");

    dragBlockTo(plan, "brick-green-2x1-0", plan.pieces[0]!);
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(root.querySelector(".sk-ghost.is-call")).not.toBeNull();
    expect(root.querySelector(".sk-say__text")?.textContent).toContain("красный");
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("0 / 4");

    const blue = block("brick-blue-2x1-0");
    place(blue, 0, 900, 80, 80);
    drag(blue, { x: 2000, y: 2000 });
    expect(audio.play).not.toHaveBeenCalledWith("clack");
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("0 / 4");

    dragBlockTo(plan, "brick-red-2x1-0", plan.pieces[0]!);
    expect(audio.play).toHaveBeenCalledWith("clack");
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("1 / 4");
    expect(root.querySelectorAll(".sk-ghost.is-filled")).toHaveLength(1);
    expect(block("brick-red-2x1-0").classList.contains("is-placed")).toBe(true);
    expect(block("brick-red-2x1-0").style.visibility).toBe("hidden");
  });

  it("a used-up pile cannot be dragged again, and a filled place takes nothing", async () => {
    const plan = await openLevel("s1");
    dragBlockTo(plan, "brick-red-2x1-0", plan.pieces[0]!);
    vi.mocked(audio.play).mockClear();
    const red = block("brick-red-2x1-0");
    place(red, 0, 900, 80, 80);
    drag(red, slotCenter(plan, plan.pieces[0]!));
    expect(audio.play).not.toHaveBeenCalled();
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("1 / 4");
  });

  it("s4: identical wheels live in one pile with a count that goes down", async () => {
    const plan = await openLevel("s4");
    const pile = block("wheel-black-1x1-0");
    expect(pile.querySelector(".sk-block__n")?.textContent).toBe("×5");
    const wheelSlot = plan.pieces.find((s) => s.kind === "wheel" && !s.fixed)!;
    place(pile, 0, 900, 80, 80);
    drag(pile, slotCenter(plan, wheelSlot));
    expect(pile.querySelector(".sk-block__n")?.textContent).toBe("×4");
    expect(pile.classList.contains("is-placed")).toBe(false);
    expect(root.querySelector(".sk-say__count")?.textContent).toBe(`1 / ${toPlace(plan.pieces)}`);
  });

  it("solving shows one win card and the model comes alive; later drops do nothing", async () => {
    const plan = await openLevel("s1");
    solve(plan);
    await vi.advanceTimersByTimeAsync(500);
    expect(root.querySelector(".sk-site")?.classList.contains("is-alive")).toBe(true);
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    vi.mocked(audio.play).mockClear();
    dragBlockTo(plan, "brick-green-2x1-0", plan.pieces[0]!);
    await vi.advanceTimersByTimeAsync(1000);
    expect(audio.play).not.toHaveBeenCalledWith("win");
    expect(audio.play).not.toHaveBeenCalledWith("clack");
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("the lamp hints at a place and costs one star", async () => {
    const plan = await openLevel("s1");
    root.querySelector<HTMLButtonElement>(".btn--hint")!.click();
    expect(root.querySelector(".sk-ghost.is-call")).not.toBeNull();
    expect(root.querySelector(".sk-block.is-call")).not.toBeNull();
    expect(root.querySelector(".sk-say__text")?.textContent).toContain("Найди");
    solve(plan);
    await winCard();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
  });
});

describe("stroyka fitTray", () => {
  it("measures a block still in the tray, not a used-up hidden pile", async () => {
    // Pick a shuffle whose first tray pile is a needed block (so it can be used up).
    const base = levels.find((l) => l.id === "s1")!;
    const extraKeys = new Set(base.extra.map((e) => keyOf(e)));
    let seed = 1;
    for (; seed <= 60; seed++) {
      const first = shuffle([...base.pieces.filter((s) => !s.fixed), ...base.extra.map((e) => ({ ...e, x: 0, y: 0 }))], createRng(seed))[0]!;
      if (!extraKeys.has(keyOf(first))) break;
    }
    const plan = await openLevel("s1", seed);
    const tray = root.querySelector<HTMLElement>(".sk-tray")!;
    const nodes = [...tray.querySelectorAll<HTMLElement>(".sk-block")];
    for (const n of nodes) Object.defineProperty(n, "offsetHeight", { configurable: true, value: 200 });
    Object.defineProperty(tray, "clientHeight", { configurable: true, value: 500 });
    Object.defineProperty(tray, "scrollHeight", {
      configurable: true,
      get() {
        const raw = tray.style.getPropertyValue("--cell");
        let cell: number;
        if (raw) cell = parseFloat(raw);
        else {
          const first = nodes.find((n) => !n.classList.contains("is-placed"));
          cell = first ? first.offsetHeight / Number(first.style.getPropertyValue("--h")) : 0;
        }
        return cell > 64 ? 1000 : 0;
      },
    });

    // With tall blocks the tray shrinks them to fit.
    roCallbacks.forEach((cb) => cb());
    expect(tray.style.getPropertyValue("--cell")).toBe("64px");

    // Use up the first pile: it stays in the tray hidden (display: none), so its
    // offsetHeight is 0, exactly as in a real browser. The rest stay tall.
    const first = nodes[0]!;
    const slot = plan.pieces.find((s) => !s.fixed && keyOf(s) === first.dataset.key)!;
    place(first, 0, 900, 80, 80);
    drag(first, slotCenter(plan, slot));
    expect(first.classList.contains("is-placed")).toBe(true);
    Object.defineProperty(first, "offsetHeight", { configurable: true, get: () => (first.classList.contains("is-placed") ? 0 : 200) });

    roCallbacks.forEach((cb) => cb());
    // The remaining tall blocks still need shrinking. A bug that measured the
    // hidden first pile (height 0) bailed out early and left "--cell" unset.
    expect(tray.style.getPropertyValue("--cell")).toBe("64px");
  });
});

describe("stroyka keyboard play", () => {
  const press = (n: HTMLElement, key: string, repeat = false, bubbles = true): KeyboardEvent => {
    const e = new KeyboardEvent("keydown", { key, repeat, bubbles, cancelable: true });
    n.dispatchEvent(e);
    return e;
  };

  it("Enter/Space берёт кубик и ставит его в место; повтор клавиши не действует", async () => {
    const plan = await openLevel("s1");
    const s = plan.pieces[0]!;
    const node = block(keyOf(s));
    const ghost = root.querySelector<HTMLElement>(`.sk-ghost[data-key="${keyOf(s)}"]`)!;
    place(ghost, s.x * 100, s.y * 100, s.w * 100, s.h * 100);

    // Зажатая клавиша не берёт кубик.
    press(node, "Enter", true);
    expect(node.classList.contains("is-selected")).toBe(false);
    expect(pickedNode()).toBeNull();

    // Enter берёт кубик.
    const pick = press(node, "Enter");
    expect(pick.defaultPrevented).toBe(true);
    expect(pickedNode()).toBe(node);
    expect(node.classList.contains("is-selected")).toBe(true);

    // Зажатая клавиша на месте не ставит кубик.
    press(ghost, "Enter", true);
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("0 / 4");

    // Space ставит кубик; заполненное место уходит из фокуса и от читалок.
    const drop = press(ghost, " ");
    expect(drop.defaultPrevented).toBe(true);
    expect(root.querySelector(".sk-say__count")?.textContent).toBe("1 / 4");
    expect(ghost.classList.contains("is-filled")).toBe(true);
    expect(ghost.getAttribute("tabindex")).toBe("-1");
    expect(ghost.getAttribute("aria-hidden")).toBe("true");
    expect(pickedNode()).toBeNull();

    // Space берёт другой кубик, Enter по нему же кладёт обратно.
    const node2 = block(keyOf(plan.pieces[1]!));
    press(node2, " ");
    expect(pickedNode()).toBe(node2);
    press(node2, "Enter");
    expect(pickedNode()).toBeNull();
    expect(node2.classList.contains("is-selected")).toBe(false);
  });

  it("образец: Enter/Space открывает и закрывает, Escape закрывает, повтор не действует", async () => {
    await openLevel("c5");
    const box = root.querySelector<HTMLElement>(".sk-sample__box")!;
    expect(box.getAttribute("role")).toBe("button");
    expect(box.getAttribute("tabindex")).toBe("0");
    expect(box.getAttribute("aria-expanded")).toBe("false");

    press(box, "Enter", true);
    expect(box.getAttribute("aria-expanded")).toBe("false");

    const open = press(box, "Enter");
    expect(open.defaultPrevented).toBe(true);
    expect(box.getAttribute("aria-expanded")).toBe("true");
    expect(box.classList.contains("is-open")).toBe(true);

    press(box, " ");
    expect(box.getAttribute("aria-expanded")).toBe("false");
    press(box, " ");
    expect(box.getAttribute("aria-expanded")).toBe("true");

    // Escape на самом образце (без всплытия) закрывает его.
    press(box, "Escape", false, false);
    expect(box.getAttribute("aria-expanded")).toBe("false");
    expect(box.classList.contains("is-open")).toBe(false);
  });

  it("Escape на уровне кладёт кубик обратно и закрывает образец", async () => {
    await openLevel("c5");
    const box = root.querySelector<HTMLElement>(".sk-sample__box")!;
    box.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(box.getAttribute("aria-expanded")).toBe("true");

    const node = root.querySelector<HTMLElement>(".sk-block")!;
    press(node, "Enter");
    expect(pickedNode()).toBe(node);

    const stage = root.querySelector<HTMLElement>(".stage")!;
    stage.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
    expect(box.getAttribute("aria-expanded")).toBe("false");
  });

  it("рука-подсказка живёт в stage и уходит вместе с уровнем", async () => {
    await openLevel("s1");
    await vi.advanceTimersByTimeAsync(900);
    const stage = root.querySelector<HTMLElement>(".stage")!;
    expect(stage.querySelector(".guide-hand")).not.toBeNull();
    expect(document.querySelectorAll(".guide-hand")).toHaveLength(1);
    stop!();
    stop = undefined;
    expect(document.querySelector(".guide-hand")).toBeNull();
  });
});

describe("stroyka fitTray during drag", () => {
  it("не меняет размер во время перетаскивания и подгоняет после броска", async () => {
    const plan = await openLevel("s1");
    const tray = root.querySelector<HTMLElement>(".sk-tray")!;
    const nodes = [...tray.querySelectorAll<HTMLElement>(".sk-block")];
    for (const n of nodes) Object.defineProperty(n, "offsetHeight", { configurable: true, value: 200 });
    Object.defineProperty(tray, "clientHeight", { configurable: true, value: 500 });
    Object.defineProperty(tray, "scrollHeight", {
      configurable: true,
      get() {
        const raw = tray.style.getPropertyValue("--cell");
        let cell: number;
        if (raw) cell = parseFloat(raw);
        else {
          const first = nodes.find((n) => !n.classList.contains("is-placed"));
          cell = first ? first.offsetHeight / Number(first.style.getPropertyValue("--h")) : 0;
        }
        return cell > 64 ? 1000 : 0;
      },
    });

    // Кубик в перетаскивании: подгонка не трогает размер под пальцем.
    const node = nodes.find((n) => plan.pieces.some((s) => !s.fixed && keyOf(s) === n.dataset.key))!;
    place(node, 0, 900, 80, 80);
    node.dispatchEvent(pointer("pointerdown", 40, 940));
    node.dispatchEvent(pointer("pointermove", 60, 960));
    expect(node.classList.contains("is-dragging")).toBe(true);
    roCallbacks.forEach((cb) => cb());
    expect(tray.style.getPropertyValue("--cell")).toBe("");

    // Бросок в нужное место: палец поднят, подгонка срабатывает.
    const slot = plan.pieces.find((s) => !s.fixed && keyOf(s) === node.dataset.key)!;
    const c = slotCenter(plan, slot);
    node.dispatchEvent(pointer("pointermove", c.x, c.y));
    node.dispatchEvent(pointer("pointerup", c.x, c.y));
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(tray.style.getPropertyValue("--cell")).toBe("64px");
  });
});

describe("stroyka stylesheet", () => {
  it("prefers-reduced-motion гасит анимации оживления и переходы", () => {
    const css = readFileSync("src/games/stroyka/style.css", "utf8");
    const m = css.match(/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/);
    expect(m).not.toBeNull();
    const block = m![1]!;
    for (const sel of [".is-alive .sk-model", ".is-alive .sk-guest", ".sk-piece.is-new", ".sk-say__text.is-new", ".sk-ghost.is-call", ".sk-block.is-call", ".sk-sample__box"]) {
      expect(block).toContain(sel);
    }
    expect(block).toContain("animation: none");
    expect(block).toContain("transition: none");
  });
  it("keeps the level title readable on a narrow phone", () => {
    const css = readFileSync("src/games/stroyka/style.css", "utf8");
    const thumbs = readFileSync("src/games/stroyka/thumb.css", "utf8");
    expect(css).toMatch(/\.game--stroyka \.toolbar__title \{[\s\S]*?overflow: visible/);
    expect(thumbs).toMatch(/\.game--stroyka \.toolbar__title \{[\s\S]*?overflow: visible/);
    expect(css).toMatch(/\.game--stroyka\.screen--list \.toolbar,[\s\S]*?grid-template-rows: auto auto/);
    expect(thumbs).toMatch(/\.game--stroyka\.screen--list \.toolbar \{[\s\S]*?grid-template-rows: auto auto/);
    expect(css).toMatch(/\.game--stroyka\.screen--list \.toolbar,[\s\S]*?flex: none/);
    expect(thumbs).toMatch(/\.game--stroyka\.screen--list \.toolbar \{[\s\S]*?flex: none/);
    expect(thumbs).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(thumbs).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
    expect(thumbs).toMatch(/@media \(max-width: 520px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.screen--list > \.world-chips \{[\s\S]*?top: 150px/);
    expect(css).toMatch(/\.game--stroyka\.screen--play \.toolbar \{[\s\S]*?grid-template-rows: auto auto/);
    expect(css).toMatch(/\.game--stroyka\.screen--play \.toolbar__title \{[\s\S]*?max-width: none/);
    expect(css).toMatch(/@media \(max-width: 520px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.game--stroyka\.screen--play \.sk-tray \{[\s\S]*?overflow: auto/);
    expect(css).toMatch(/@media \(max-width: 520px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.game--stroyka \.world__head \{[\s\S]*?flex-wrap: wrap/);
    expect(css).toMatch(/@media \(min-aspect-ratio: 5\/4\) and \(max-height: 500px\) \{[\s\S]*?\.sk-sample__box \{[\s\S]*?min-height: 56px/);
    expect(css).toMatch(/\.game--stroyka \.world-chips \{[\s\S]*?flex-wrap: wrap/);
    expect(thumbs).toMatch(/\.game--stroyka \.world-chips \{[\s\S]*?flex-wrap: wrap/);
    expect(css).toMatch(/\.sk-block::after \{[\s\S]*?inset: -8px/);
    expect(css).toMatch(/@media \(max-width: 520px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?--cell: clamp\(40px, 9\.5vw, 44px\)/);
    expect(css).toMatch(/\.sk-tray \{\n  --cell: 40px;/);
    expect(css).toMatch(/@media \(min-aspect-ratio: 5\/4\) and \(max-height: 500px\) \{[\s\S]*?\.sk-tray \{[\s\S]*?--cell: 40px/);
  });
});

describe("stroyka reduced motion and cleanup", () => {
  it("reduced motion: the train still comes alive but without smoke puffs", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const plan = await openLevel("s4");
    solve(plan);
    await vi.advanceTimersByTimeAsync(500);
    expect(root.querySelector(".sk-site")?.classList.contains("is-alive")).toBe(true);
    expect(root.querySelectorAll(".sk-puff")).toHaveLength(0);
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("dispose mid-build cancels timers and never sounds afterwards", async () => {
    const plan = await openLevel("s1");
    dragBlockTo(plan, "brick-red-2x1-0", plan.pieces[0]!);
    await vi.advanceTimersByTimeAsync(20);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.tone).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.tone).not.toHaveBeenCalled();
    expect(root.querySelector(".sk-board")).toBeNull();
  });
});
