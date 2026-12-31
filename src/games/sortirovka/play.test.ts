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

import { audio } from "../../shared/audio";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { levels as allLevels } from "./all";
import { levels as sortLevels, type SortLevel } from "./levels";
import { targetFor } from "./logic";

const KEY = "ryzhik-igry:sortirovka:progress";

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
const origAnimate = Element.prototype.animate;
const origPlay = HTMLMediaElement.prototype.play;
const origCapture = HTMLElement.prototype.setPointerCapture;
const origScroll = HTMLElement.prototype.scrollIntoView;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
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

async function openLevel(id: string, seed = 1): Promise<void> {
  const n = allLevels.findIndex((l) => l.id === id) + 1;
  const done = allLevels.slice(0, n - 1).map((l) => l.id);
  if (done.length) localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }));
  vi.spyOn(Math, "random").mockImplementation(createRng(seed));
  history.replaceState(null, "", `#/sortirovka/play/${n}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  // The thing pictures load lazily (see play): wait until the stage is built.
  await vi.waitFor(() => {
    if (!root.querySelector(".so-ask, .zv-animal")) throw new Error("stage not built yet");
  });
}

const basket = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.so-basket[data-id="${id}"]`)!;
const basketCenter = (id: string): { x: number; y: number } => {
  const b = basket(id).getBoundingClientRect();
  return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
};

function solveSort(level: SortLevel): void {
  [...root.querySelectorAll<HTMLElement>(".so-basket")].forEach((b, i) => place(b, i * 200, 0));
  const fills = new Map<string, number>();
  for (const node of [...root.querySelectorAll<HTMLElement>(".so-item:not(.is-placed)")]) {
    const key = node.dataset.id!;
    const target = targetFor(level, key, fills)!;
    place(node, 0, 300, 80, 80);
    drag(node, basketCenter(target));
    fills.set(target, (fills.get(target) ?? 0) + 1);
  }
}

async function winCard(): Promise<void> {
  await vi.advanceTimersByTimeAsync(700);
  await microtasks();
}

describe("sortirovka sorting", () => {
  it("the task sits on its own strip above the baskets", async () => {
    await openLevel("c1");
    const ask = root.querySelector(".so-ask");
    expect(ask?.textContent).toBe("Разложи по цвету: каждую картинку в корзинку своего цвета");
    expect(ask?.nextElementSibling?.classList.contains("so-baskets")).toBe(true);
  });

  it("c1: hovering lights the basket, pointercancel clears it, a wrong basket is a miss", async () => {
    await openLevel("c1");
    place(basket("red"), 0, 0);
    place(basket("yellow"), 200, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);

    apple.dispatchEvent(pointer("pointerdown", 40, 340));
    apple.dispatchEvent(pointer("pointermove", 50, 50));
    expect(basket("red").classList.contains("is-over")).toBe(true);
    expect(basket("yellow").classList.contains("is-over")).toBe(false);
    apple.dispatchEvent(pointer("pointercancel", 50, 50));
    expect(basket("red").classList.contains("is-over")).toBe(false);
    expect(apple.style.transform).toBe("");
    expect(apple.classList.contains("is-placed")).toBe(false);

    place(apple, 0, 300, 80, 80);
    drag(apple, { x: 250, y: 50 });
    expect(audio.play).toHaveBeenCalledWith("miss");
    expect(basket("yellow").classList.contains("is-wrong")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Яблоко — не сюда. Ищи корзинку «Красное»!");
    expect(apple.classList.contains("is-placed")).toBe(false);
  });

  it("c1: a correct drop fills the basket; solving wins once and locks", async () => {
    const level = sortLevels.find((l) => l.id === "c1")!;
    await openLevel("c1");
    place(basket("red"), 0, 0);
    place(basket("yellow"), 200, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);
    drag(apple, basketCenter("red"));
    expect(apple.classList.contains("is-placed")).toBe(true);
    expect(basket("red").querySelectorAll(".so-basket__thing")).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledWith("snap");

    vi.mocked(audio.play).mockClear();
    place(apple, 0, 300, 80, 80);
    drag(apple, basketCenter("yellow"));
    expect(audio.play).not.toHaveBeenCalled();

    solveSort(level);
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    vi.mocked(audio.play).mockClear();
    for (const node of [...root.querySelectorAll<HTMLElement>(".so-item")]) {
      place(node, 0, 300, 80, 80);
      drag(node, basketCenter("red"));
    }
    await vi.advanceTimersByTimeAsync(1000);
    expect(audio.play).not.toHaveBeenCalledWith("win");
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("n1: a counting basket takes exactly its number, then says «хватит»", async () => {
    await openLevel("n1");
    place(basket("n1"), 0, 0);
    place(basket("n3"), 200, 0);
    const apples = [...root.querySelectorAll<HTMLElement>('.so-item[data-id="apple"]')];
    expect(apples).toHaveLength(4);
    apples.forEach((a, i) => place(a, i * 100, 300, 80, 80));

    drag(apples[0]!, basketCenter("n1"));
    expect(basket("n1").classList.contains("is-full")).toBe(true);
    expect(apples[0]!.classList.contains("is-placed")).toBe(true);

    drag(apples[1]!, basketCenter("n1"));
    expect(audio.play).toHaveBeenCalledWith("miss");
    expect(root.querySelector(".hint")?.textContent).toBe("Тут уже 1 — хватит! Положи в другую");
    expect(apples[1]!.classList.contains("is-placed")).toBe(false);

    drag(apples[1]!, basketCenter("n3"));
    drag(apples[2]!, basketCenter("n3"));
    drag(apples[3]!, basketCenter("n3"));
    expect(basket("n3").classList.contains("is-full")).toBe(true);
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });
});

describe("sortirovka feed mode (Кто что ест?)", () => {
  it("kf1: each treat goes to the animal that eats it, then wins", async () => {
    await openLevel("kf1");
    const hare = root.querySelector<HTMLElement>('.zv-animal[data-id="hare"]')!;
    const squirrel = root.querySelector<HTMLElement>('.zv-animal[data-id="squirrel"]')!;
    place(hare, 0, 0);
    place(squirrel, 200, 0);
    const carrot = root.querySelector<HTMLElement>('.zv-food[data-id="carrot"]')!;
    const nut = root.querySelector<HTMLElement>('.zv-food[data-id="nut"]')!;
    place(carrot, 0, 300, 80, 80);
    place(nut, 100, 300, 80, 80);

    drag(carrot, { x: 50, y: 50 });
    expect(carrot.classList.contains("is-placed")).toBe(true);
    expect(hare.querySelector(".zv-animal__food")).not.toBeNull();
    expect(audio.play).toHaveBeenCalledWith("munch");

    // A treat the animal does not eat is a miss.
    place(nut, 100, 300, 80, 80);
    drag(nut, { x: 50, y: 50 });
    expect(audio.play).toHaveBeenCalledWith("yuck");
    expect(nut.classList.contains("is-placed")).toBe(false);

    place(nut, 100, 300, 80, 80);
    drag(nut, { x: 250, y: 50 });
    expect(nut.classList.contains("is-placed")).toBe(true);
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });
});

describe("sortirovka keyboard", () => {
  it("Enter picks a thing up, Enter on its basket places it; a held key does not repeat", async () => {
    await openLevel("c1");
    place(basket("red"), 0, 0);
    place(basket("yellow"), 200, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);

    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true }));
    expect(apple.classList.contains("is-selected")).toBe(false);
    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(true);

    basket("red").dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-placed")).toBe(true);
    expect(basket("red").querySelectorAll(".so-basket__thing")).toHaveLength(1);
  });

  it("a held Enter/Space on a basket does not drop the picked thing; a fresh press does", async () => {
    await openLevel("c1");
    place(basket("red"), 0, 0);
    place(basket("yellow"), 200, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);
    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(true);

    basket("red").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true }));
    basket("red").dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true, repeat: true }));
    expect(apple.classList.contains("is-placed")).toBe(false);
    expect(basket("red").querySelectorAll(".so-basket__thing")).toHaveLength(0);

    basket("red").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-placed")).toBe(true);
    expect(basket("red").querySelectorAll(".so-basket__thing")).toHaveLength(1);
  });

  it("blur mid-drag clears the basket highlight (onCancel)", async () => {
    await openLevel("c1");
    place(basket("red"), 0, 0);
    place(basket("yellow"), 200, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);
    apple.dispatchEvent(pointer("pointerdown", 40, 340));
    apple.dispatchEvent(pointer("pointermove", 50, 50));
    expect(basket("red").classList.contains("is-over")).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(basket("red").classList.contains("is-over")).toBe(false);
    expect(apple.style.transform).toBe("");
  });
});

describe("sortirovka cleanup", () => {
  it("dispose mid-level cancels timers and never sounds afterwards", async () => {
    await openLevel("c1");
    place(basket("red"), 0, 0);
    const apple = root.querySelector<HTMLElement>('.so-item[data-id="apple"]')!;
    place(apple, 0, 300, 80, 80);
    drag(apple, basketCenter("red"));
    await vi.advanceTimersByTimeAsync(20);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.play).not.toHaveBeenCalled();
    expect(root.querySelector(".so-table")).toBeNull();
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/sortirovka/style.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
