/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./audio", () => ({
  audio: { play: vi.fn(), say: vi.fn(), star: vi.fn() },
}));

import { hint, praiseOverlay } from "./ui";

describe("detached-node guards", () => {
  beforeEach(() => {
    document.body.replaceChildren();
    vi.useFakeTimers();
    // jsdom fires rAF via timers; drain them together with setTimeout.
    vi.advanceTimersByTime(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("praiseOverlay does not focus a button after the overlay left the DOM", () => {
    const overlay = praiseOverlay({ actions: [{ label: "Ещё раз", onClick: () => {} }] });
    // Never attached: the 50 ms focus timer must skip it entirely.
    vi.advanceTimersByTime(100);
    expect(document.activeElement).toBe(document.body);

    // Attached in time: the first button gets focus as usual.
    const second = praiseOverlay({ actions: [{ label: "Ещё раз", onClick: () => {} }] });
    document.body.append(second);
    vi.advanceTimersByTime(100);
    expect(document.activeElement).toBe(second.querySelector(".praise__actions button"));
  });

  it("hint skips its close animation once the node is detached from the DOM", () => {
    const screen = document.createElement("div");
    document.body.append(screen);
    hint(screen, "Попробуй другую!");
    vi.advanceTimersByTime(16); // rAF: is-open (jsdom fires it ~16ms)
    const node = screen.querySelector(".hint")!;
    expect(node.classList.contains("is-open")).toBe(true);
    // Screen changes before the toast's timeout fires: node goes with it.
    screen.remove();
    vi.advanceTimersByTime(5000);
    // No late class churn or re-attach on a dead node.
    expect(node.classList.contains("is-open")).toBe(true);
    expect(document.querySelector(".hint")).toBeNull();
  });
});
