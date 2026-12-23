/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => true) },
}));

import { selectPiece } from "../../shared/drag";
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

/** Tap-tap: pick a thing, then put it on the fox (the figure box is empty in jsdom). */
function wear(node: HTMLElement): void {
  expect(selectPiece(node)).toBe(true);
  const pointer = (type: string): Event =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 0, clientY: 0 });
  document.dispatchEvent(pointer("pointerdown"));
  document.dispatchEvent(pointer("pointerup"));
}

it("keeps the dressed fox until Продолжить, then opens the star card", async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  history.replaceState(null, "", "#/odezhda/play/1");
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mount(root);
  try {
    await microtasks(() => !!root.querySelector(".od-tray, .od-boot-retry:not([hidden])"));
    const goods = [...root.querySelectorAll<HTMLElement>('.od-item[data-good="1"]')];
    expect(goods.length).toBeGreaterThan(0);
    for (const node of goods) wear(node);

    expect(root.querySelector(".od-figure")?.classList.contains("is-done")).toBe(true);
    expect(root.querySelector(".od-figure__fox")).not.toBeNull();
    expect(root.querySelectorAll(".od-wear")).toHaveLength(goods.length);
    expect(root.querySelector(".praise__card")).toBeNull();
    expect(root.querySelector(".od-continue")).toBeNull();

    await vi.advanceTimersByTimeAsync(400);
    const btn = root.querySelector<HTMLButtonElement>(".od-continue");
    expect(btn?.textContent).toBe("Продолжить");
    expect(btn?.closest(".od-figure")).toBeNull();
    expect(btn?.closest(".od-scene")).toBeNull();
    expect(root.querySelector(".stage")?.classList.contains("is-ready")).toBe(true);
    expect(root.querySelector(".od-figure__fox")).not.toBeNull();
    expect(root.querySelectorAll(".od-wear")).toHaveLength(goods.length);

    await vi.advanceTimersByTimeAsync(8000);
    expect(root.querySelector(".praise__card")).toBeNull();

    btn!.click();
    expect(btn!.disabled).toBe(true);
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
