/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { AUTO_HINT_AFTER, createAutoHint, shouldAutoHint } from "./autoHint";

describe("shouldAutoHint", () => {
  it("is false after 0 or 1 miss and true from the second", () => {
    expect([0, 1, 2, 3].map(shouldAutoHint)).toEqual([false, false, true, true]);
  });
});

describe("createAutoHint", () => {
  it("needs two fresh misses after a correct move", () => {
    const state = createAutoHint();
    expect(state.recordMiss()).toBe(false);
    state.reset();
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
  });

  it("a lamp hint after the first miss resets the streak", () => {
    const state = createAutoHint();
    expect(state.recordMiss()).toBe(false);
    expect(state.recordShown("pair-a")).toBe(true);
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
  });

  it("a lamp tap right after an auto-hint does not count the same target twice", () => {
    const state = createAutoHint();
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
    expect(state.recordShown("pair-a")).toBe(true);
    expect(state.recordShown("pair-a")).toBe(false);
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
    expect(state.recordShown("pair-a")).toBe(true);
  });

  it("the next question counts the same target again after reset", () => {
    const state = createAutoHint();
    expect(state.recordShown("answer")).toBe(true);
    state.reset();
    expect(state.recordShown("answer")).toBe(true);
  });

  it("recordShown distinguishes elements by identity, not by looks", () => {
    const state = createAutoHint();
    const a = document.createElement("div");
    const b = document.createElement("div");
    expect(state.recordShown(a)).toBe(true);
    expect(state.recordShown(a)).toBe(false);
    expect(state.recordShown(b)).toBe(true);
    expect(state.recordShown(b)).toBe(false);
    state.reset();
    expect(state.recordShown(a)).toBe(true);
  });

  it("a miss clears the last shown target, so the lamp counts it again afterwards", () => {
    const state = createAutoHint();
    expect(state.recordShown("x")).toBe(true);
    expect(state.recordMiss()).toBe(false);
    expect(state.recordShown("x")).toBe(true);
  });

  it("reset restarts the miss streak from zero", () => {
    const state = createAutoHint();
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
    state.reset();
    expect(state.recordMiss()).toBe(false);
    expect(state.recordMiss()).toBe(true);
  });

  it("shouldAutoHint at the boundary and far beyond it", () => {
    expect(shouldAutoHint(AUTO_HINT_AFTER - 1)).toBe(false);
    expect(shouldAutoHint(AUTO_HINT_AFTER)).toBe(true);
    expect(shouldAutoHint(1000)).toBe(true);
  });
});
