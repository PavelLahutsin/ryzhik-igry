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

describe("clearTips leaves no window listeners behind", () => {
  let addSpy: ReturnType<typeof vi.spyOn>;
  let removeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    document.body.replaceChildren();
    localStorage.clear();
    await resetSeen();
    vi.useFakeTimers();
    addSpy = vi.spyOn(window, "addEventListener");
    removeSpy = vi.spyOn(window, "removeEventListener");
  });

  afterEach(() => {
    clearTips();
    addSpy.mockRestore();
    removeSpy.mockRestore();
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("a tap that is cut before its unblock timer fires still removes the click blocker", async () => {
    const btn = document.createElement("button");
    document.body.append(btn);
    box(btn);
    tipOnce("cut-tap", btn, "Нажми на меня.");
    await Promise.resolve();
    await Promise.resolve();
    expect(document.querySelector(".tip")).not.toBeNull();

    // The pointerdown listener is armed on a 300 ms timer; advance past it.
    vi.advanceTimersByTime(300);
    // pointerdown on the highlighted button: adds the capture-phase click
    // blocker whose removal is scheduled on a macrotask timer…
    btn.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    // …but the screen changes (clearTips) before that timer runs.
    clearTips();
    const addedBlockers = addSpy.mock.calls.filter(([t]) => t === "click").length;
    const removedBlockers = removeSpy.mock.calls.filter(([t]) => t === "click").length;
    expect(addedBlockers).toBeGreaterThan(0);
    expect(removedBlockers).toBe(addedBlockers);

    // Any later click must reach the button untouched by the old blocker.
    const click = vi.fn();
    btn.addEventListener("click", click);
    btn.click();
    expect(click).toHaveBeenCalledTimes(1);
  });
});
