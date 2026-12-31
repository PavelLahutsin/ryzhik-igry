/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./audio", () => ({
  audio: { play: vi.fn(), say: vi.fn() },
}));

import { resetSeen } from "./seen";
import { clearTips, tipOnce } from "./tips";

function box(el: HTMLElement, w = 72, h = 72): void {
  el.getBoundingClientRect = () =>
    ({ x: 10, y: 10, width: w, height: h, top: 10, left: 10, bottom: 10 + h, right: 10 + w, toJSON: () => ({}) }) as DOMRect;
}

describe("tipOnce", () => {
  beforeEach(async () => {
    document.body.replaceChildren();
    localStorage.clear();
    await resetSeen();
    vi.useFakeTimers();
  });

  afterEach(() => {
    clearTips();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  async function show(btn: HTMLElement, text = "Здесь музыка: включить или выключить. Звуки игр остаются"): Promise<void> {
    tipOnce("music-button", btn, text);
    // loadSeen() then queue + next()
    await Promise.resolve();
    await Promise.resolve();
  }

  it("a tap on the highlighted button closes the tip and does not press the button", async () => {
    const btn = document.createElement("button");
    const click = vi.fn();
    btn.addEventListener("click", click);
    box(btn);
    document.body.append(btn);

    await show(btn);
    expect(document.querySelector(".tip")).not.toBeNull();

    // The dismiss listener is armed after a short delay, so the tip can be read.
    vi.advanceTimersByTime(300);
    btn.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }));
    btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(click).not.toHaveBeenCalled();
  });

  it("after the tip is gone, the same button still receives a click", async () => {
    const btn = document.createElement("button");
    const click = vi.fn();
    btn.addEventListener("click", click);
    box(btn);
    document.body.append(btn);

    await show(btn, "Здесь музыка");
    vi.advanceTimersByTime(300);
    btn.dispatchEvent(new Event("pointerdown", { bubbles: true, cancelable: true }));
    // Finish the fade and drop the one-shot click blocker.
    await vi.advanceTimersByTimeAsync(400);

    btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(click).toHaveBeenCalledTimes(1);
  });

  it("keeps the bubble inside a narrow screen", async () => {
    const btn = document.createElement("button");
    box(btn, 72, 72);
    btn.getBoundingClientRect = () =>
      ({ x: 300, y: 10, width: 72, height: 72, top: 10, left: 300, bottom: 82, right: 372, toJSON: () => ({}) }) as DOMRect;
    document.body.append(btn);
    vi.stubGlobal("innerWidth", 390);
    vi.stubGlobal("innerHeight", 844);

    await show(btn);
    const tip = document.querySelector<HTMLElement>(".tip")!;
    expect(tip).not.toBeNull();
    const left = Number.parseFloat(tip.style.left);
    const width = Number.parseFloat(tip.style.width);
    expect(left).toBeGreaterThanOrEqual(12);
    expect(left + width).toBeLessThanOrEqual(378);
  });

  it("steps aside when the bubble would cover the home «today» card", async () => {
    const btn = document.createElement("button");
    btn.getBoundingClientRect = () =>
      ({ x: 300, y: 40, width: 72, height: 72, top: 40, left: 300, bottom: 112, right: 372, toJSON: () => ({}) }) as DOMRect;
    const card = document.createElement("button");
    card.className = "home__today-card";
    card.getBoundingClientRect = () =>
      ({ x: 16, y: 140, width: 358, height: 100, top: 140, left: 16, bottom: 240, right: 374, toJSON: () => ({}) }) as DOMRect;
    document.body.append(btn, card);
    vi.stubGlobal("innerWidth", 390);
    vi.stubGlobal("innerHeight", 844);
    const proto = HTMLElement.prototype;
    const original = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function () {
      if (this.classList.contains("tip")) {
        return { x: 84, y: 126, width: 300, height: 112, top: 126, left: 84, bottom: 238, right: 384, toJSON: () => ({}) } as DOMRect;
      }
      return original.call(this);
    };

    try {
      await show(btn);
      const tip = document.querySelector<HTMLElement>(".tip")!;
      expect(tip.classList.contains("tip--side")).toBe(true);
      expect(Number.parseFloat(tip.style.left)).toBeLessThan(300);
    } finally {
      proto.getBoundingClientRect = original;
    }
  });
});
