/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), say: vi.fn(), unlock: vi.fn() } }));

import { audio } from "../../shared/audio";
import { BRUSH, COLORS, freeRoute } from "./free";

function makeCtx() {
  return {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    lineCap: "",
    lineJoin: "",
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  };
}

const cleanups: Array<() => void> = [];

function mountFree(rect = { width: 400, height: 200 }) {
  let resize: () => void = () => {};
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(fn: () => void) {
        resize = fn;
      }
      observe(): void {}
      disconnect(): void {
        disconnect();
      }
    },
  );
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ left: 0, top: 0, width: rect.width, height: rect.height }) as DOMRect,
  );
  const ctx = makeCtx();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const root = document.body.appendChild(document.createElement("div"));
  const stop = freeRoute(root);
  cleanups.push(() => {
    stop();
    root.remove();
  });
  const canvas = root.querySelector("canvas")!;
  const send = (type: string, pointerId: number, x: number, y: number): boolean =>
    canvas.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId, clientX: x, clientY: y }));
  const btn = (sel: string): HTMLButtonElement => root.querySelector<HTMLButtonElement>(sel)!;
  const colors = [...root.querySelectorAll<HTMLButtonElement>(".rv-free__color")];
  return { root, stop, canvas, ctx, send, btn, colors, disconnect, resize: () => resize() };
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  for (const fn of cleanups.splice(0)) fn();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("free drawing route", () => {
  it("paints a dot on down and lines on move, and a new touch after up draws again", () => {
    const f = mountFree();
    expect(document.body.dataset.route).toBe("play");
    expect(f.canvas.width).toBe(400);
    expect(f.canvas.height).toBe(200);
    expect(f.canvas.style.touchAction).toBe("none");
    // The first touch also stops the page from scrolling under the finger.
    expect(f.send("pointerdown", 1, 50, 60)).toBe(false);
    expect(f.ctx.fillStyle).toBe(COLORS[0]![0]);
    expect(f.ctx.arc).toHaveBeenCalledWith(50, 60, BRUSH.thick / 2, 0, Math.PI * 2);
    expect(f.ctx.fill).toHaveBeenCalled();
    f.send("pointermove", 1, 80, 60);
    expect(f.ctx.lineWidth).toBe(BRUSH.thick);
    expect(f.ctx.moveTo).toHaveBeenCalledWith(50, 60);
    expect(f.ctx.lineTo).toHaveBeenCalledWith(80, 60);
    expect(f.ctx.stroke).toHaveBeenCalled();
    f.send("pointerup", 1, 80, 60);
    f.send("pointerdown", 1, 120, 100);
    expect(f.ctx.arc).toHaveBeenCalledTimes(2);
    expect(f.ctx.arc).toHaveBeenLastCalledWith(120, 100, BRUSH.thick / 2, 0, Math.PI * 2);
  });

  it("tells a screen reader which colour and brush are chosen", () => {
    const f = mountFree();
    const pressed = (): string[] =>
      [...f.root.querySelectorAll('.rv-free__palette [aria-pressed="true"]')].map((b) => b.getAttribute("aria-label") ?? "");
    expect(pressed()).toEqual([COLORS[0]![1], "Толстая кисть"]);
    f.colors[4]!.click();
    f.btn(".rv-free__tool--thin").click();
    expect(pressed()).toEqual([COLORS[4]![1], "Тонкая кисть"]);
    f.btn(".rv-free__tool--eraser").click();
    expect(pressed()).toEqual(["Ластик"]);
    // «Чистый лист» is an action, not a choice.
    expect(f.btn(".rv-free__tool--clear").hasAttribute("aria-pressed")).toBe(false);
  });

  it("colour, brush and eraser buttons toggle is-on and change what is painted", () => {
    const f = mountFree();
    const thick = f.btn(".rv-free__tool--thick");
    const thin = f.btn(".rv-free__tool--thin");
    const eraser = f.btn(".rv-free__tool--eraser");
    expect(f.colors[0]!.classList.contains("is-on")).toBe(true);
    expect(thick.classList.contains("is-on")).toBe(true);
    expect(thin.classList.contains("is-on")).toBe(false);
    expect(eraser.classList.contains("is-on")).toBe(false);

    f.colors[4]!.click(); // Синий
    expect(f.colors[4]!.classList.contains("is-on")).toBe(true);
    expect(f.colors[0]!.classList.contains("is-on")).toBe(false);
    expect(f.root.querySelector<HTMLElement>(".rv-free")!.style.getPropertyValue("--brush")).toBe(COLORS[4]![0]);
    f.send("pointerdown", 1, 10, 10);
    expect(f.ctx.fillStyle).toBe(COLORS[4]![0]);

    thin.click();
    expect(thin.classList.contains("is-on")).toBe(true);
    expect(thick.classList.contains("is-on")).toBe(false);
    f.send("pointermove", 1, 30, 10);
    expect(f.ctx.lineWidth).toBe(BRUSH.thin);

    eraser.click();
    expect(eraser.classList.contains("is-on")).toBe(true);
    expect(thin.classList.contains("is-on")).toBe(false);
    expect(thick.classList.contains("is-on")).toBe(false);
    expect(f.colors.some((b) => b.classList.contains("is-on"))).toBe(false);
    f.send("pointermove", 1, 50, 10);
    expect(f.ctx.strokeStyle).toBe("#fffdf8");
    expect(f.ctx.lineWidth).toBe(BRUSH.eraser);

    // Picking a colour leaves the eraser and keeps the chosen brush width.
    f.colors[3]!.click();
    expect(eraser.classList.contains("is-on")).toBe(false);
    expect(f.colors[3]!.classList.contains("is-on")).toBe(true);
    expect(thin.classList.contains("is-on")).toBe(true);
    f.send("pointermove", 1, 70, 10);
    expect(f.ctx.strokeStyle).toBe(COLORS[3]![0]);
    expect(f.ctx.lineWidth).toBe(BRUSH.thin);
  });

  it("«Чистый лист» clears the sheet, then «Вернуть рисунок» brings the drawing back", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    f.send("pointermove", 1, 60, 20);
    f.send("pointerup", 1, 60, 20);
    const clear = f.btn(".rv-free__tool--clear");
    expect(clear.getAttribute("aria-label")).toBe("Чистый лист");
    clear.click();
    expect(clear.getAttribute("aria-label")).toBe("Вернуть рисунок");
    expect(clear.textContent).toBe("↶");
    expect(audio.say).toHaveBeenCalledWith("v292");
    expect(f.ctx.fillStyle).toBe("#fffdf8");
    expect(f.ctx.fillRect).toHaveBeenLastCalledWith(0, 0, 400, 200);
    clear.click();
    expect(clear.getAttribute("aria-label")).toBe("Чистый лист");
    expect(clear.textContent).toBe("Чистый лист");
    const [src, x, y, w, h] = f.ctx.drawImage.mock.lastCall!;
    expect([src.width, src.height]).toEqual([400, 200]);
    expect([x, y, w, h]).toEqual([0, 0, 400, 200]);
    // A new touch after the wipe gives up the undo step.
    clear.click();
    expect(clear.getAttribute("aria-label")).toBe("Вернуть рисунок");
    f.send("pointerdown", 1, 10, 10);
    expect(clear.getAttribute("aria-label")).toBe("Чистый лист");
  });

  it("window blur mid-stroke releases the finger so the next touch draws again", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    f.send("pointermove", 1, 40, 20);
    window.dispatchEvent(new Event("blur"));
    f.send("pointermove", 1, 60, 20);
    expect(f.ctx.lineTo).toHaveBeenCalledTimes(1);
    f.send("pointerdown", 2, 100, 100);
    expect(f.ctx.arc).toHaveBeenCalledTimes(2);
    f.send("pointermove", 2, 130, 100);
    expect(f.ctx.lineTo).toHaveBeenLastCalledWith(130, 100);
  });

  it("hidden visibilitychange mid-stroke releases the finger; a visible one does not", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    f.send("pointermove", 1, 40, 20);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    hidden.mockRestore();
    f.send("pointermove", 1, 60, 20);
    expect(f.ctx.lineTo).toHaveBeenCalledTimes(1);
    f.send("pointerdown", 2, 100, 100);
    expect(f.ctx.arc).toHaveBeenCalledTimes(2);
    // A visible change does not interrupt the fresh stroke.
    document.dispatchEvent(new Event("visibilitychange"));
    f.send("pointermove", 2, 130, 100);
    expect(f.ctx.lineTo).toHaveBeenLastCalledWith(130, 100);
  });

  it("a second finger is ignored while one is drawing, and its up does not release the first", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    f.send("pointerdown", 2, 200, 150);
    expect(f.ctx.arc).toHaveBeenCalledTimes(1);
    f.send("pointermove", 2, 220, 150);
    expect(f.ctx.lineTo).not.toHaveBeenCalled();
    f.send("pointerup", 2, 220, 150);
    f.send("pointermove", 1, 40, 20);
    expect(f.ctx.lineTo).toHaveBeenCalledTimes(1);
    f.send("pointerup", 1, 40, 20);
    f.send("pointerdown", 2, 200, 150);
    expect(f.ctx.arc).toHaveBeenCalledTimes(2);
  });

  it("lostpointercapture ends the stroke; a foreign pointerId is ignored", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    f.send("pointermove", 1, 40, 20);
    // The browser took the capture from another pointer: the stroke lives on.
    f.send("lostpointercapture", 2, 40, 20);
    f.send("pointermove", 1, 60, 20);
    expect(f.ctx.lineTo).toHaveBeenCalledTimes(2);
    // Our own capture is gone: the line ends, the next touch starts fresh.
    f.send("lostpointercapture", 1, 60, 20);
    f.send("pointermove", 1, 80, 20);
    expect(f.ctx.lineTo).toHaveBeenCalledTimes(2);
    f.send("pointerdown", 2, 100, 100);
    expect(f.ctx.arc).toHaveBeenCalledTimes(2);
    f.send("pointermove", 2, 130, 100);
    expect(f.ctx.lineTo).toHaveBeenLastCalledWith(130, 100);
  });

  it("pointerup, blur and dispose release the pointer capture", () => {
    const f = mountFree();
    const set = vi.fn();
    const release = vi.fn();
    f.canvas.setPointerCapture = set;
    f.canvas.releasePointerCapture = release;
    f.send("pointerdown", 1, 20, 20);
    expect(set).toHaveBeenCalledWith(1);
    f.send("pointerup", 1, 40, 20);
    expect(release).toHaveBeenCalledWith(1);
    // A stroke interrupted by blur gives the capture back too.
    f.send("pointerdown", 1, 60, 60);
    window.dispatchEvent(new Event("blur"));
    expect(release).toHaveBeenCalledTimes(2);
    expect(release).toHaveBeenLastCalledWith(1);
    // Closing the sheet mid-stroke releases it as well.
    f.send("pointerdown", 1, 80, 80);
    f.stop();
    expect(release).toHaveBeenCalledTimes(3);
    expect(release).toHaveBeenLastCalledWith(1);
  });

  it("dispose removes listeners, disconnects the observer and releases the canvas backing store", () => {
    const f = mountFree();
    f.send("pointerdown", 1, 20, 20);
    const arcs = f.ctx.arc.mock.calls.length;
    const draws = f.ctx.drawImage.mock.calls.length;
    f.stop();
    expect(f.canvas.width).toBe(0);
    expect(f.canvas.height).toBe(0);
    expect(f.disconnect).toHaveBeenCalledTimes(1);
    f.send("pointerdown", 1, 50, 50);
    f.send("pointermove", 1, 60, 50);
    f.send("pointerup", 1, 60, 50);
    expect(f.ctx.arc.mock.calls.length).toBe(arcs);
    window.dispatchEvent(new Event("blur"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(f.ctx.drawImage.mock.calls.length).toBe(draws);
  });

  it("leaves no timers behind when the route closes", () => {
    vi.useFakeTimers();
    try {
      const f = mountFree();
      f.send("pointerdown", 1, 20, 20);
      f.send("pointerup", 1, 20, 20);
      f.stop();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
