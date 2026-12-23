/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    star: vi.fn(),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    theme: "test",
  },
}));

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { ITEMS } from "./items";
import { levels, WEATHER } from "./levels";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function place(node: Element, x: number, y: number, w = 80, h = 80): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

/** Drag a tray thing so its centre lands on `to`. */
function drag(node: HTMLElement, to: { x: number; y: number }): void {
  const box = node.getBoundingClientRect();
  node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

describe("odezhda play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    unpick();
    root.remove();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    setHidden(false);
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function open(): Promise<void> {
    history.replaceState(null, "", "#/odezhda/play/1");
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(".od-tray")).not.toBeNull();
  }

  function item(id: string): HTMLElement {
    const node = root.querySelector<HTMLElement>(`.od-item[data-id="${id}"]`);
    if (!node) throw new Error(`no ${id}`);
    place(node, 0, 400, 80, 80);
    return node;
  }

  /** The figure box is empty in jsdom, so (0,0) with its pad lands on the fox. */
  function wear(id: string): void {
    drag(item(id), { x: 0, y: 0 });
  }

  function misses(): number {
    return vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "miss").length;
  }

  it("wrong things explain gently, right things dress, and Продолжить opens the star card", async () => {
    await open();
    const level = levels[0]!;
    expect(root.querySelector(".od-banner__text")?.textContent).toBe(WEATHER[level.weather].ask);
    expect(root.querySelectorAll(".od-item")).toHaveLength(level.wear.length + level.extra.length);

    drag(item("hat"), { x: 0, y: 0 });
    expect(misses()).toBe(1);
    expect(item("hat").classList.contains("is-wrong")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toContain(ITEMS.hat!.why);
    expect(root.querySelectorAll(".od-wear")).toHaveLength(0);
    drag(item("mittens"), { x: 0, y: 0 });
    expect(misses()).toBe(2);

    for (const id of level.wear) wear(id);
    expect(root.querySelectorAll(".od-wear")).toHaveLength(level.wear.length);
    expect(root.querySelector(".od-figure")?.classList.contains("is-done")).toBe(true);
    expect(root.querySelector(".od-continue")).toBeNull();
    await vi.advanceTimersByTimeAsync(350);
    const btn = root.querySelector<HTMLButtonElement>(".od-continue")!;
    expect(btn.textContent).toBe("Продолжить");
    btn.click();
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    // Two wrong things cost one star, never the whole win.
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 2 из 3");
    expect(root.querySelector(".praise__text")?.textContent).toBe("Рыжик готов к прогулке!");
  });

  it("drops after the finish never scold, never count a miss, never cost a star", async () => {
    await open();
    for (const id of levels[0]!.wear) wear(id);
    await vi.advanceTimersByTimeAsync(350);
    vi.mocked(audio.play).mockClear();

    drag(item("hat"), { x: 0, y: 0 });
    drag(item("panama"), { x: 0, y: 0 });
    expect(misses()).toBe(0);
    expect(root.querySelector(".hint")).toBeNull();
    expect(item("hat").classList.contains("is-wrong")).toBe(false);
    expect(root.querySelectorAll(".od-wear")).toHaveLength(levels[0]!.wear.length);

    root.querySelector<HTMLButtonElement>(".od-continue")!.click();
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
  });

  it("blur, a hidden tab and pointercancel release a held thing without dressing", async () => {
    await open();
    const panama = item("panama");
    const hold = (): void => {
      panama.dispatchEvent(pointer("pointerdown", 40, 440));
      panama.dispatchEvent(pointer("pointermove", 0, 0));
      expect(panama.classList.contains("is-dragging")).toBe(true);
    };

    hold();
    window.dispatchEvent(new Event("blur"));
    expect(panama.classList.contains("is-dragging")).toBe(false);
    expect(panama.style.transform).toBe("");
    panama.dispatchEvent(pointer("pointerup", 0, 0));
    expect(root.querySelectorAll(".od-wear")).toHaveLength(0);

    hold();
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    setHidden(false);
    expect(panama.classList.contains("is-dragging")).toBe(false);
    panama.dispatchEvent(pointer("pointerup", 0, 0));
    expect(root.querySelectorAll(".od-wear")).toHaveLength(0);

    hold();
    panama.dispatchEvent(pointer("pointercancel", 0, 0));
    expect(panama.classList.contains("is-dragging")).toBe(false);
    panama.dispatchEvent(pointer("pointerup", 0, 0));
    expect(root.querySelectorAll(".od-wear")).toHaveLength(0);
  });

  it("the hint lamp glows the thing still needed and costs one star", async () => {
    await open();
    root.querySelector<HTMLButtonElement>(".btn--hint")!.click();
    expect(item("panama").classList.contains("is-hinted")).toBe(true);
    for (const id of levels[0]!.wear) wear(id);
    await vi.advanceTimersByTimeAsync(350);
    root.querySelector<HTMLButtonElement>(".od-continue")!.click();
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 2 из 3");
  });

  it("dispose cancels the continue timer and detaches the drag lifecycle", async () => {
    await open();
    for (const id of levels[0]!.wear) wear(id);
    stop!();
    stop = undefined;
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.querySelector(".od-continue")).toBeNull();
    expect(document.querySelector(".praise__card")).toBeNull();
    window.dispatchEvent(new Event("blur"));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    await microtasks();
  });

  it("the preload flow boots the tray and the fox before play", async () => {
    await open();
    expect(root.querySelector<HTMLImageElement>(".od-figure__fox")?.getAttribute("src")).toBeTruthy();
    expect(root.querySelector(".stage")?.classList.contains("is-booting")).toBe(false);
    expect(root.querySelector(".stage")?.getAttribute("aria-busy")).toBeNull();
    expect(root.querySelectorAll(".od-anchor")).toHaveLength(7);
  });

  it("corrupt progress storage still opens the first walk", async () => {
    localStorage.setItem("ryzhik-igry:odezhda:progress", "{oops");
    await open();
    wear("panama");
    expect(root.querySelectorAll(".od-wear")).toHaveLength(1);
  });
});
