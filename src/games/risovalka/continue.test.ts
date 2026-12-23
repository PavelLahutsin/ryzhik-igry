/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    enabled: false,
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    readLocal: vi.fn(),
  },
}));

import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { play } from "./trace";
import { curriculum } from "./pictures";
import { loadPicture } from "./load";

it("keeps the finished picture until Продолжить, then calls win", async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const proto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
  proto.getTotalLength = function getTotalLength() {
    return 100;
  };
  proto.getPointAtLength = function getPointAtLength(s: number) {
    return { x: s, y: 100 } as DOMPoint;
  };
  SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
    return { inverse() { return this; } } as unknown as DOMMatrix;
  };
  SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
    const pt = { x: 0, y: 0, matrixTransform() { return { x: pt.x, y: pt.y }; } };
    return pt as unknown as SVGPoint;
  };

  const level = { ...(await loadPicture(curriculum[0]!.id)), strokes: ["M 0 100 L 100 100"] };
  const stage = document.body.appendChild(document.createElement("div"));
  const win = vi.fn();
  const stop = play(stage, level, 0, { win, setHint: vi.fn(), setDemo: vi.fn(), setTool: vi.fn() });
  try {
    const svg = stage.querySelector<SVGSVGElement>(".rv-svg")!;
    const send = (type: string, x: number, y: number): void => {
      svg.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }));
    };
    send("pointerdown", 0, 100);
    for (let x = 10; x <= 100; x += 10) send("pointermove", x, 100);
    send("pointerup", 100, 100);

    expect(svg.classList.contains("is-finished")).toBe(true);
    expect(win).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(400);
    const btn = stage.querySelector<HTMLButtonElement>(".rv-continue");
    expect(btn?.textContent).toBe("Продолжить");
    expect(btn?.closest(".rv-board")).toBeNull();

    await vi.advanceTimersByTimeAsync(8000);
    expect(win).not.toHaveBeenCalled();

    btn!.click();
    expect(win).toHaveBeenCalledTimes(1);
    expect(btn!.disabled).toBe(true);
  } finally {
    stop();
    stage.remove();
    clearTips();
    vi.useRealTimers();
  }
});
