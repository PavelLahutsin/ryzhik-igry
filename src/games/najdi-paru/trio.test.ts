/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false) },
}));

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

describe("Найди три progress", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    stop?.();
    root?.remove();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function filled(): number {
    return root.querySelectorAll(".np-trio__slot.is-on").length;
  }

  async function openLevel(id: string): Promise<void> {
    const index = levels.findIndex((level) => level.id === id);
    const done = levels.map((level) => level.id).filter((levelId) => levelId !== id);
    localStorage.setItem(
      "ryzhik-igry:najdi-paru:progress",
      JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((levelId) => [levelId, 1])) }),
    );
    history.replaceState(null, "", `#/najdi-paru/play/${index + 1}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks(() => !!root.querySelector(".np-grid, .np-boot-retry:not([hidden])"));
  }

  function cards(face: string): HTMLButtonElement[] {
    return [...root.querySelectorAll<HTMLButtonElement>(`.np-card[data-face="${face}"]`)];
  }

  it("fills three slots as matching cards open, and a wrong card does not count", async () => {
    await openLevel("r1");
    const trio = root.querySelector(".np-trio");
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 0 из 3");
    expect(root.querySelectorAll(".np-trio__slot")).toHaveLength(3);
    expect(filled()).toBe(0);

    const apples = cards("obj:apple");
    const stars = cards("obj:star");
    expect(apples).toHaveLength(3);

    apples[0]!.click();
    expect(filled()).toBe(1);
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 1 из 3");
    expect(root.querySelectorAll(".np-trio__slot.is-on .np-face")).toHaveLength(1);

    apples[1]!.click();
    expect(filled()).toBe(2);
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 2 из 3");

    stars[0]!.click();
    expect(filled()).toBe(2);
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 2 из 3");

    await vi.advanceTimersByTimeAsync(1000);
    expect(filled()).toBe(0);
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 0 из 3");
    expect(apples[0]!.classList.contains("is-open")).toBe(false);

    apples[0]!.click();
    apples[1]!.click();
    apples[2]!.click();
    expect(filled()).toBe(3);
    expect(trio?.getAttribute("aria-label")).toBe("Найдено 3 из 3");
    expect(root.querySelectorAll(".np-trio__slot.is-on .np-face")).toHaveLength(3);

    await vi.advanceTimersByTimeAsync(320);
    expect(apples[0]!.classList.contains("is-matched")).toBe(true);
    expect(filled()).toBe(0);
  });

  it("stays off the boards where cards match in pairs", async () => {
    await openLevel("p1");
    expect(root.querySelector(".np-grid")).not.toBeNull();
    expect(root.querySelector(".np-trio")).toBeNull();
  });
});
