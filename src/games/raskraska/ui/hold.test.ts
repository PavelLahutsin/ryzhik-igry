/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdButton } from "./hold";

let rafCb: FrameRequestCallback | null = null;
let rafId = 0;
let now = 0;

/** Advances the fake clock and runs the one pending animation frame. */
function step(ms: number): void {
  now += ms;
  const cb = rafCb;
  rafCb = null;
  cb?.(now);
}

function press(key: string, repeat = false): KeyboardEvent {
  return new KeyboardEvent("keydown", { key, repeat, cancelable: true, bubbles: true });
}

beforeEach(() => {
  now = 0;
  rafCb = null;
  rafId = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    rafCb = cb;
    return ++rafId;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    rafCb = null;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

function setup(duration?: number) {
  const onHold = vi.fn();
  const onShort = vi.fn();
  const button = holdButton({
    duration,
    onHold,
    onShort,
    label: "Стереть",
    icon: document.createElement("span"),
  });
  document.body.append(button);
  return { button, onHold, onShort };
}

describe("keyboard hold", () => {
  it("a held Enter fires onHold once and the release is not a short press", () => {
    const { button, onHold, onShort } = setup();
    button.dispatchEvent(press("Enter"));
    step(600);
    expect(onHold).not.toHaveBeenCalled();
    step(700);
    expect(onHold).toHaveBeenCalledTimes(1);
    button.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
    expect(onShort).not.toHaveBeenCalled();
  });

  it("a short Space press after a completed hold resets fired and calls onShort", () => {
    const { button, onHold, onShort } = setup();
    button.dispatchEvent(press("Enter"));
    step(1300);
    expect(onHold).toHaveBeenCalledTimes(1);
    button.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
    expect(onShort).not.toHaveBeenCalled();

    // A quick Space tap afterwards must count as a short press again.
    button.dispatchEvent(press(" "));
    step(100);
    button.dispatchEvent(new KeyboardEvent("keyup", { key: " ", bubbles: true }));
    expect(onShort).toHaveBeenCalledTimes(1);
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it("a repeated keydown does not restart the hold", () => {
    const { button, onHold } = setup();
    button.dispatchEvent(press("Enter"));
    step(1000);
    button.dispatchEvent(press("Enter", true));
    step(300);
    expect(onHold).toHaveBeenCalledTimes(1);
  });

  it("a button disconnected mid-hold never fires onHold", () => {
    const { button, onHold, onShort } = setup();
    button.dispatchEvent(press("Enter"));
    button.remove();
    step(1300);
    expect(onHold).not.toHaveBeenCalled();
    expect(onShort).not.toHaveBeenCalled();
  });
});
