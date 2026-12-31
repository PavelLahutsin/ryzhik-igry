/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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

import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { levels } from "./all";
import { mount } from "./index";

// Настоящий setTimeout: ленивые чанки игры требуют реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

async function microtasks(ready?: () => boolean): Promise<void> {
  const rounds = ready ? 100 : 20;
  for (let i = 0; i < rounds; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 5));
    for (let j = 0; j < 30; j++) await Promise.resolve();
    if (ready?.()) return;
  }
}

function pointer(type: string): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 5, clientY: 5 }) as PointerEvent;
}

function click(node: HTMLElement, detail: number): void {
  node.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail }));
}

describe("najdi-paru play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function openLevel(id: string): Promise<void> {
    const index = levels.findIndex((l) => l.id === id);
    const done = levels.map((l) => l.id).filter((x) => x !== id);
    localStorage.setItem(
      "ryzhik-igry:najdi-paru:progress",
      JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }),
    );
    history.replaceState(null, "", `#/najdi-paru/play/${index + 1}`);
    stop = mount(root);
    await microtasks(() => !!root.querySelector(".np-grid, .zv-meadow, .np-boot-retry:not([hidden])"));
  }

  function cards(face: string): HTMLButtonElement[] {
    return [...root.querySelectorAll<HTMLButtonElement>(`.np-card[data-face="${face}"]`)];
  }

  function openCount(): number {
    return root.querySelectorAll(".np-card.is-open").length;
  }

  it("matching pairs stay open, then the win card shows three stars", async () => {
    await openLevel("p1");
    expect(root.querySelectorAll(".np-card")).toHaveLength(4);
    const [a, b] = cards("ryzhik");
    a!.click();
    b!.click();
    expect(openCount()).toBe(2);
    await vi.advanceTimersByTimeAsync(320);
    expect(a!.classList.contains("is-matched")).toBe(true);
    const [c, d] = cards("mama");
    c!.click();
    d!.click();
    await vi.advanceTimersByTimeAsync(320);
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
  });

  it("a wrong pair closes after a moment and blocks extra taps meanwhile", async () => {
    await openLevel("p1");
    const ryzhik = cards("ryzhik");
    const mama = cards("mama");
    ryzhik[0]!.click();
    mama[0]!.click();
    expect(openCount()).toBe(2);
    ryzhik[1]!.click();
    expect(openCount()).toBe(2);
    expect(ryzhik[1]!.classList.contains("is-open")).toBe(false);
    expect([...root.querySelectorAll(".np-card.is-miss")]).toEqual([...root.querySelectorAll(".np-card.is-open")]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(openCount()).toBe(0);
    expect(root.querySelectorAll(".np-card.is-miss")).toHaveLength(0);
    expect(ryzhik[0]!.getAttribute("aria-label")).toBe("Карточка, закрыта");
    expect(mama[0]!.getAttribute("aria-label")).toBe("Карточка, закрыта");
  });

  it("the trio meter keeps the next card opened during the 320 ms match timer", async () => {
    await openLevel("r1");
    const apples = cards("obj:apple");
    const stars = cards("obj:star");
    const filled = (): number => root.querySelectorAll(".np-trio__slot.is-on").length;
    apples[0]!.click();
    apples[1]!.click();
    apples[2]!.click();
    expect(filled()).toBe(3);
    // A fast child opens the next card before the match timer runs.
    stars[0]!.click();
    expect(filled()).toBe(1);
    await vi.advanceTimersByTimeAsync(320);
    expect(apples[0]!.classList.contains("is-matched")).toBe(true);
    expect(filled()).toBe(1);
    expect(root.querySelector(".np-trio")?.getAttribute("aria-label")).toBe("Найдено 1 из 3");
  });

  it("keyboard and pointer activation each flip once, never twice", async () => {
    await openLevel("p1");
    const [a, b] = cards("ryzhik");
    click(a!, 0);
    expect(a!.classList.contains("is-open")).toBe(true);
    click(a!, 1);
    expect(openCount()).toBe(1);
    b!.dispatchEvent(pointer("pointerdown"));
    b!.dispatchEvent(pointer("pointerup"));
    click(b!, 1);
    expect(openCount()).toBe(2);
    await vi.advanceTimersByTimeAsync(320);
    expect(a!.classList.contains("is-matched")).toBe(true);
    expect(b!.classList.contains("is-matched")).toBe(true);
  });

  it("the peek hint shows cards briefly, taps wait, and it costs one star", async () => {
    await openLevel("p1");
    root.querySelector<HTMLButtonElement>(".btn--hint")!.click();
    expect(root.querySelectorAll(".np-card.is-peek")).toHaveLength(4);
    cards("ryzhik")[0]!.click();
    expect(root.querySelectorAll(".np-card.is-matched")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1300);
    expect(root.querySelectorAll(".np-card.is-peek")).toHaveLength(0);
    expect(openCount()).toBe(0);

    const [a, b] = cards("ryzhik");
    a!.click();
    b!.click();
    await vi.advanceTimersByTimeAsync(320);
    const [c, d] = cards("mama");
    c!.click();
    d!.click();
    await vi.advanceTimersByTimeAsync(320);
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 2 из 3");
  });

  it("resize reshapes the grid and dispose detaches the listener", async () => {
    await openLevel("p4");
    const grid = root.querySelector<HTMLElement>(".np-grid")!;
    Object.defineProperty(window, "innerWidth", { value: 500, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 900, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(grid.style.getPropertyValue("--cols")).toBe("3");
    expect(grid.style.getPropertyValue("--rows")).toBe("4");
    stop!();
    stop = undefined;
    window.dispatchEvent(new Event("resize"));
    Object.defineProperty(window, "innerWidth", { value: 1024, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 768, configurable: true });
  });

  it("dispose cancels the miss timer so detached cards never flip back", async () => {
    await openLevel("p1");
    const ryzhik = cards("ryzhik");
    const mama = cards("mama");
    ryzhik[0]!.click();
    mama[0]!.click();
    stop!();
    stop = undefined;
    await vi.advanceTimersByTimeAsync(2000);
    expect(ryzhik[0]!.classList.contains("is-open")).toBe(true);
    expect(mama[0]!.classList.contains("is-open")).toBe(true);
  });

  it("the guests mode mounts its own meadow and a full round wins", async () => {
    await openLevel("nw1");
    expect(root.querySelector(".zv-meadow")).not.toBeNull();
    expect(root.querySelector(".np-grid")).toBeNull();
    const ids = (): string[] => [...root.querySelectorAll<HTMLElement>(".zv-guest")].map((n) => n.dataset.id!);
    const before = ids();
    expect(before).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(4500);
    const afterFirst = ids();
    expect(afterFirst).toHaveLength(2);
    const newcomer1 = afterFirst.find((id) => !before.includes(id))!;
    root.querySelector<HTMLButtonElement>(`.zv-guest[data-id="${newcomer1}"]`)!.click();
    expect(root.querySelectorAll(".zv-steps i.is-on")).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(2500);
    const afterSecond = ids();
    expect(afterSecond).toHaveLength(3);
    const newcomer2 = afterSecond.find((id) => !afterFirst.includes(id))!;
    root.querySelector<HTMLButtonElement>(`.zv-guest[data-id="${newcomer2}"]`)!.click();

    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
  });

  it("holding Enter on a card does not flip it over and over", async () => {
    await openLevel("p1");
    const [a] = cards("ryzhik");
    const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true });
    a!.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(a!.classList.contains("is-open")).toBe(false);
  });

  it("corrupt progress storage still opens the first board", async () => {
    localStorage.setItem("ryzhik-igry:najdi-paru:progress", "{oops");
    history.replaceState(null, "", "#/najdi-paru/play/1");
    stop = mount(root);
    await microtasks(() => !!root.querySelector(".np-grid, .np-boot-retry:not([hidden])"));
    expect(root.querySelectorAll(".np-card")).toHaveLength(4);
    cards("ryzhik")[0]!.click();
    expect(openCount()).toBe(1);
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/najdi-paru/style.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
