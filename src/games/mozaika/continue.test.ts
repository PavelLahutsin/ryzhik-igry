/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false) },
}));

import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { mount } from "./index";

// Настоящий setTimeout: ленивый чанк игры требует реальных macrotask-уступок,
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

it("keeps the finished mosaic until Продолжить, then opens the star card", async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
    cb: ResizeObserverCallback;
    constructor(cb: ResizeObserverCallback) { this.cb = cb; }
    observe(target: Element) { this.cb([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver); }
    unobserve() {}
    disconnect() {}
  };
  history.replaceState(null, "", "#/mozaika/play/1");
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mount(root);
  try {
    await microtasks(() => !!root.querySelector(".mz-area, .mz-boot-retry:not([hidden])"));
    const area = root.querySelector<HTMLElement>(".mz-area")!;
    Object.defineProperty(area, "clientWidth", { value: 400, configurable: true });
    Object.defineProperty(area, "clientHeight", { value: 600, configurable: true });
    // Trigger layout with non-zero dimensions
    const pieces = [...root.querySelectorAll<HTMLElement>(".mz-piece")];
    const hintBtn = root.querySelector<HTMLButtonElement>(".btn--hint");
    expect(pieces.length).toBeGreaterThan(0);
    expect(hintBtn).not.toBeNull();

    // Use hint to place every piece cleanly without mocking pointer coordinates
    for (let i = 0; i < pieces.length; i++) {
      hintBtn!.click();
      await vi.advanceTimersByTimeAsync(600);
    }

    expect(area.classList.contains("is-done")).toBe(true);
    expect(root.querySelector(".praise__card")).toBeNull();

    await vi.advanceTimersByTimeAsync(400);
    const btn = root.querySelector<HTMLButtonElement>(".mz-continue");
    expect(btn?.textContent).toBe("Продолжить");
    expect(btn?.closest(".mz-board")).toBeNull();

    await vi.advanceTimersByTimeAsync(8000);
    expect(root.querySelector(".praise__card")).toBeNull();

    btn!.click();
    await vi.advanceTimersByTimeAsync(750);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
  } finally {
    stop();
    root.remove();
    clearTips();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
  }
});
