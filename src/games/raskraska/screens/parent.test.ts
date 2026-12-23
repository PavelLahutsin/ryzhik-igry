/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  resetProgress: vi.fn(async () => {}),
}));

vi.mock("../storage", () => ({
  BRUSH_SIZES: [8, 16, 26],
  store: {
    settings: vi.fn(async () => ({
      magnet: true,
      magnetLocked: false,
      brushSize: 16,
      music: true,
      sounds: true,
      voice: true,
      analytics: false,
      fillOnly: false,
      lullabyMinutes: 20,
    })),
    drawings: vi.fn(async () => []),
    progress: vi.fn(async () => ({ stars: 0, pictures: {} })),
    saveSettings: vi.fn(async (changes: Record<string, unknown>) => changes),
    resetProgress: h.resetProgress,
  },
}));
vi.mock("../sound", () => ({
  sound: { configure: vi.fn(), stop: vi.fn(), unlock: vi.fn(), play: vi.fn() },
}));

let renderParent: (typeof import("./parent"))["renderParent"];
let root: HTMLElement;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  h.resetProgress.mockClear();
  document.body.replaceChildren();
  root = document.createElement("div");
  document.body.append(root);
  ({ renderParent } = await import("./parent"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function mountParent(): Promise<HTMLButtonElement> {
  renderParent(root);
  await vi.advanceTimersByTimeAsync(0);
  const btn = root.querySelector<HTMLButtonElement>(".btn--danger");
  expect(btn).toBeTruthy();
  return btn!;
}

describe("hold-to-reset in the parent section", () => {
  it("a full connected hold arms the reset and the second tap resets progress", async () => {
    const btn = await mountParent();
    btn.dispatchEvent(new Event("pointerdown"));
    await vi.advanceTimersByTimeAsync(2000);
    expect(btn.dataset.confirm).toBe("1");
    expect(btn.textContent).toContain("Нажмите ещё раз");
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(h.resetProgress).toHaveBeenCalledTimes(1);
  });

  it("pointercancel disarms the hold so the timer never arms the reset", async () => {
    const btn = await mountParent();
    btn.dispatchEvent(new Event("pointerdown"));
    await vi.advanceTimersByTimeAsync(1500);
    btn.dispatchEvent(new Event("pointercancel"));
    await vi.advanceTimersByTimeAsync(2000);
    expect(btn.dataset.confirm).toBeUndefined();
    expect(btn.classList.contains("is-armed")).toBe(false);
    expect(btn.textContent).toContain("Сбросить прогресс");
    btn.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(h.resetProgress).not.toHaveBeenCalled();
  });

  it("a button disconnected mid-hold is never armed", async () => {
    const btn = await mountParent();
    btn.dispatchEvent(new Event("pointerdown"));
    // The screen unmounts while the finger is still down.
    root.replaceChildren();
    await vi.advanceTimersByTimeAsync(2000);
    expect(btn.isConnected).toBe(false);
    expect(btn.dataset.confirm).toBeUndefined();
    expect(btn.textContent).toContain("Сбросить прогресс");
  });

  it("an early pointerup disarms the hold", async () => {
    const btn = await mountParent();
    btn.dispatchEvent(new Event("pointerdown"));
    await vi.advanceTimersByTimeAsync(500);
    btn.dispatchEvent(new Event("pointerup"));
    await vi.advanceTimersByTimeAsync(2000);
    expect(btn.dataset.confirm).toBeUndefined();
    expect(btn.textContent).toContain("Сбросить прогресс");
  });
});
