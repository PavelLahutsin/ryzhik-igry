/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false) },
}));

import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { levels } from "./levels";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

function tap(svg: SVGSVGElement, x: number, y: number): void {
  const at = (type: string): PointerEvent =>
    Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
  svg.dispatchEvent(at("pointerdown"));
  svg.dispatchEvent(at("pointerup"));
}

it("keeps the living picture until Продолжить, then opens the star card", async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
    return { inverse() { return this; } } as unknown as DOMMatrix;
  };
  SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
    const pt = {
      x: 0,
      y: 0,
      matrixTransform() {
        return { x: this.x, y: this.y };
      },
    };
    return pt as unknown as SVGPoint;
  };
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  history.replaceState(null, "", "#/tochki/play/1");
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mount(root);
  try {
    await microtasks();
    const svg = root.querySelector<SVGSVGElement>(".td-svg");
    expect(svg, "play field").not.toBeNull();
    const picture = levels[0]!;
    expect(svg!.getAttribute("aria-label")).toContain(picture.title);
    for (const dot of picture.dots) tap(svg!, dot.x, dot.y);

    expect(root.querySelector(".td-continue")).toBeNull();
    expect(root.querySelector(".praise")).toBeNull();
    await vi.advanceTimersByTimeAsync(349);
    expect(root.querySelector(".td-continue")).toBeNull();
    await vi.advanceTimersByTimeAsync(1);

    const btn = root.querySelector<HTMLButtonElement>(".td-continue");
    expect(btn?.textContent).toBe("Продолжить");
    expect(btn?.closest(".td-board")).toBeNull();
    expect(svg!.classList.contains("is-finished")).toBe(true);
    expect(svg!.classList.contains("is-alive")).toBe(true);
    expect(root.querySelector(".praise")).toBeNull();

    await vi.advanceTimersByTimeAsync(8000);
    expect(root.querySelector(".praise")).toBeNull();
    expect(svg!.classList.contains("is-alive")).toBe(true);
    expect(btn!.disabled).toBe(false);

    btn!.click();
    expect(root.querySelector(".praise")).toBeNull();
    await vi.advanceTimersByTimeAsync(699);
    expect(root.querySelector(".praise__card")).toBeNull();
    await vi.advanceTimersByTimeAsync(20);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".stars")).not.toBeNull();
    expect(root.querySelector(".praise__text")?.textContent).toBe(picture.done);
    expect(svg!.classList.contains("is-finished")).toBe(true);
  } finally {
    stop();
    root.remove();
    clearTips();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
  }
});
