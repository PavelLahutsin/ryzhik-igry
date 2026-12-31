/**
 * «По точкам»: двойное интро не складывается, второй палец не ведёт линию,
 * «Продолжить» срабатывает один раз, reduced motion убирает живые эффекты,
 * кнопка «Как считать?» — удобная мишень для пальца.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const introCtl = vi.hoisted(() => {
  const resolvers = new Map<string, (seen: boolean) => void>();
  const pending = new Map<string, Promise<boolean>>();
  return {
    arm(mode: string): void {
      let res!: (seen: boolean) => void;
      pending.set(mode, new Promise<boolean>((r) => { res = r; }));
      resolvers.set(mode, res);
    },
    resolve(mode: string, seen: boolean): void {
      resolvers.get(mode)?.(seen);
      resolvers.delete(mode);
      pending.delete(mode);
    },
    seen(mode: string): Promise<boolean> {
      return pending.get(mode) ?? Promise.resolve(false);
    },
  };
});

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    star: vi.fn(),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    theme: "test",
  },
}));

vi.mock("./intro", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./intro")>();
  return { ...actual, introSeen: (mode: string) => introCtl.seen(mode) };
});

import { audio } from "../../shared/audio";
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { levels } from "./levels";
import { LEVEL_META } from "./meta";
import { mount } from "./index";
import { readFileSync } from "node:fs";

// В jsdom import.meta.url — http, поэтому читаем файл от корня проекта.
const css = readFileSync("src/games/tochki/style.css", "utf8");

/** Блоки правил: селекторы + тело (в листе нет вложенных скобок вне @media). */
function blocks(): Array<{ selectors: string; body: string }> {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1]!.trim(), body: m[2]! }));
}

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

function pointer(type: string, x: number, y: number, id = 1): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: id, clientX: x, clientY: y }) as PointerEvent;
}

function tap(svg: SVGSVGElement, x: number, y: number, id = 1): void {
  svg.dispatchEvent(pointer("pointerdown", x, y, id));
  svg.dispatchEvent(pointer("pointerup", x, y, id));
}

const routeOf = (id: string): string => `#/tochki/play/${levels.findIndex((l) => l.id === id) + 1}`;

describe("«По точкам» — защиты игры", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    // Все уровни открыты, чтобы проверять любой мир без долгого открытия.
    localStorage.setItem(
      "ryzhik-igry:tochki:progress",
      JSON.stringify({ completed: LEVEL_META.map((l) => l.id), stars: {} }),
    );
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = () => {};
    SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
      return { inverse() { return this; } } as unknown as DOMMatrix;
    };
    SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
      const pt = { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } };
      return pt as unknown as SVGPoint;
    };
    history.replaceState(null, "", "#/");
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    history.replaceState(null, "", "#/");
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  async function open(route: string): Promise<SVGSVGElement> {
    history.replaceState(null, "", route);
    stop = mount(root);
    await microtasks();
    const svg = root.querySelector<SVGSVGElement>(".td-svg");
    expect(svg).not.toBeNull();
    return svg!;
  }

  const joined = (): number => root.querySelectorAll(".td-dot.is-done").length;
  const misses = (): number => vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "miss").length;

  it("автоматическое интро не складывается поверх открытого «Как считать?»", async () => {
    introCtl.arm("down");
    await open(routeOf("d2"));
    // Авто-интро ещё ждёт ответа хранилища; открываем демо вручную.
    expect(root.querySelector(".td-intro")).toBeNull();
    root.querySelector<HTMLButtonElement>(".td-how")!.click();
    const card = root.querySelector(".td-intro")!;
    expect(root.querySelectorAll(".td-intro")).toHaveLength(1);
    // Теперь приходит ответ «ещё не видел» — авто-интро не должно ни сложить
    // вторую карточку, ни подменить открытую вручную.
    introCtl.resolve("down", false);
    await microtasks();
    expect(root.querySelectorAll(".td-intro")).toHaveLength(1);
    expect(card.isConnected).toBe(true);
  });

  it("повторный «Как считать?» заменяет открытую карточку, а не стопку", async () => {
    await open(routeOf("d2"));
    await microtasks();
    expect(root.querySelectorAll(".td-intro")).toHaveLength(1);
    root.querySelector<HTMLButtonElement>(".td-how")!.click();
    expect(root.querySelectorAll(".td-intro")).toHaveLength(1);
    root.querySelector<HTMLButtonElement>(".td-how")!.click();
    expect(root.querySelectorAll(".td-intro")).toHaveLength(1);
    root.querySelector<HTMLButtonElement>(".td-intro__go")!.click();
    expect(root.querySelector(".td-intro")).toBeNull();
  });

  it("второй палец во время рисования не соединяет точку и не считает промах", async () => {
    const svg = await open(routeOf("t1"));
    const dots = levels[0]!.dots;
    // Первый палец начинает линию с первой точки.
    svg.dispatchEvent(pointer("pointerdown", dots[0]!.x, dots[0]!.y, 1));
    expect(joined()).toBe(1);
    // Второй палец тычет в следующую (правильную) точку — его игнорируют.
    svg.dispatchEvent(pointer("pointerdown", dots[1]!.x, dots[1]!.y, 2));
    expect(joined()).toBe(1);
    // И в неправильную точку второго пальца промах не считается.
    svg.dispatchEvent(pointer("pointerdown", dots[3]!.x, dots[3]!.y, 2));
    expect(misses()).toBe(0);
    expect(joined()).toBe(1);
    // Первый палец продолжает вести линию.
    svg.dispatchEvent(pointer("pointermove", dots[1]!.x, dots[1]!.y, 1));
    expect(joined()).toBe(2);
    svg.dispatchEvent(pointer("pointerup", dots[1]!.x, dots[1]!.y, 1));
  });

  it("после победы лишние касания не меняют картину, «Продолжить» одна и срабатывает раз", async () => {
    const svg = await open(routeOf("t1"));
    const dots = levels[0]!.dots;
    for (const d of dots) tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(350);
    const btns = root.querySelectorAll(".td-continue");
    expect(btns).toHaveLength(1);
    // Лишние касания завершённой картины ничего не делают.
    const before = joined();
    tap(svg, dots[0]!.x, dots[0]!.y);
    svg.dispatchEvent(pointer("pointerdown", 5, 5));
    expect(joined()).toBe(before);
    expect(misses()).toBe(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(root.querySelectorAll(".td-continue")).toHaveLength(1);
    const btn = root.querySelector<HTMLButtonElement>(".td-continue")!;
    btn.click();
    expect(btn.disabled).toBe(true);
    btn.click();
    await vi.advanceTimersByTimeAsync(720);
    await microtasks();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("reduced motion: картина готова, но без оживления и confetti (smoke)", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const svg = await open(routeOf("t5"));
    for (const d of levels.find((l) => l.id === "t5")!.dots) tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(350);
    expect(svg.classList.contains("is-finished")).toBe(true);
    expect(svg.classList.contains("is-alive")).toBe(false);
    expect(root.querySelector(".td-smoke")).toBeNull();
    expect(root.querySelector(".td-confetti")).toBeNull();
    expect(root.querySelector(".td-spark")).toBeNull();
    expect(root.querySelector(".td-continue")).not.toBeNull();
  });

  it("reduced motion: пузырьки swim не появляются", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const svg = await open(routeOf("t7"));
    for (const d of levels.find((l) => l.id === "t7")!.dots) tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(350);
    expect(svg.classList.contains("is-alive")).toBe(false);
    expect(root.querySelector(".td-bubble")).toBeNull();
  });

  it("без reduced motion картина оживает с эффектами", async () => {
    const svg = await open(routeOf("t5"));
    for (const d of levels.find((l) => l.id === "t5")!.dots) tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(350);
    expect(svg.classList.contains("is-alive")).toBe(true);
    expect(root.querySelectorAll(".td-smoke").length).toBe(3);
    expect(root.querySelectorAll(".td-confetti").length).toBeGreaterThan(0);
  });

  it("keeps «Назад» on screen when the next card is centred", () => {
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });

  it("кнопка «Как считать?» — мишень не ниже 56px", () => {
    const how = blocks().find((b) => b.selectors === ".td-how");
    const height = how?.body.match(/min-height:\s*(\d+)px/)?.[1];
    expect(Number(height)).toBeGreaterThanOrEqual(56);
  });

  it("reduced motion в CSS гасит анимацию .td-smoke и .td-bubble", () => {
    const still = blocks().filter((b) => /animation:\s*none/.test(b.body));
    expect(still.some((b) => b.selectors.includes(".td-smoke"))).toBe(true);
    expect(still.some((b) => b.selectors.includes(".td-bubble"))).toBe(true);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });
});
