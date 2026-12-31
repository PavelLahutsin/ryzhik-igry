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
    saidRecently: vi.fn(() => true),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    theme: "test",
  },
}));

import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { levels } from "./all";
import { ARROW_LEVELS } from "./arrows-data";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

describe("labirint play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    // A real stage size: a maze for a 0×0 screen has no room for two apples.
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 700));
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

  async function open(id: string): Promise<void> {
    const done = levels.map((l) => l.id).filter((x) => x !== id);
    localStorage.setItem("ryzhik-igry:labirint:progress", JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }));
    history.replaceState(null, "", `#/labirint/play/${levels.findIndex((l) => l.id === id) + 1}`);
    stop = mount(root);
    await microtasks();
  }

  const q = <T extends Element = HTMLElement>(sel: string): T => root.querySelector<T>(sel)!;
  const at = (): string => `${q(".lb-fox").style.left} ${q(".lb-fox").style.top}`;
  const press = (key: string): boolean => {
    const before = at();
    window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    return at() !== before;
  };
  const STEPS = [["ArrowRight", "ArrowLeft"], ["ArrowDown", "ArrowUp"], ["ArrowLeft", "ArrowRight"], ["ArrowUp", "ArrowDown"]] as const;

  /** Walk the unknown maze until `found`; true when it was reached. */
  function explore(found: () => boolean, seen = new Set<string>([at()])): boolean {
    if (found()) return true;
    for (const [go, back] of STEPS) {
      if (!press(go)) continue;
      if (!seen.has(at())) {
        seen.add(at());
        if (explore(found, seen)) return true;
      }
      press(back);
    }
    return false;
  }

  it("a maze without apples: the friend glows from the start and the trail glows under the dots", async () => {
    await open("l1");
    expect(q(".lb-friend").classList.contains("is-ready")).toBe(true);
    expect(STEPS.some(([go]) => press(go))).toBe(true);
    const dots = q(".lb-trail").getAttribute("points")!;
    expect(dots.split(" ")).toHaveLength(2);
    expect(q(".lb-glow").getAttribute("points")).toBe(dots);
  });

  it("the friend starts to glow only when the last apple is picked up", async () => {
    await open("l7");
    const friend = q(".lb-friend");
    const got = (): number => root.querySelectorAll(".lb-apple.is-got").length;
    expect(friend.classList.contains("is-ready")).toBe(false);
    expect(explore(() => got() === 1)).toBe(true);
    expect(friend.classList.contains("is-ready")).toBe(false);
    expect(explore(() => got() === 2)).toBe(true);
    expect(friend.classList.contains("is-ready")).toBe(true);
    expect(q(".lb-count").textContent).toContain("2 из 2");
  });

  it("the arrow worlds get their own stage with all six keys named", async () => {
    await open(ARROW_LEVELS[0]!.id);
    expect(q(".stage").classList.contains("ar-stage")).toBe(true);
    const names = [...root.querySelectorAll(".ar-pad .ar-key")].map((n) => n.getAttribute("aria-label"));
    // The key places in style.css follow this order.
    expect(names).toEqual(["Стрелка влево", "Стрелка вверх", "Стрелка вниз", "Стрелка вправо", "Убрать стрелку", "Идти!"]);
  });

  it("the maze task sits on its own strip, with the apple count beside it", async () => {
    await open("l7");
    const ask = q(".lb-ask");
    expect(ask.textContent).toContain("Собери яблоки и иди к другу");
    expect(ask.querySelector(".lb-count")?.textContent).toContain("0 из 2");
  });

  it("the arrow task sits on its own strip next to the speak button", async () => {
    await open(ARROW_LEVELS[0]!.id);
    expect(q(".ar-ask .ar-ask__text").textContent).toContain("Проведи Рыжика");
    expect(q(".ar-ask").querySelector("button")).toBeTruthy();
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/labirint/style.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
