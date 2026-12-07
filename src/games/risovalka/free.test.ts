/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";
import { freeRoute } from "./free";
vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), say: vi.fn(), unlock: vi.fn() } }));

it("restores the whole cleared landscape sketch after turning the phone", () => {
  let resize = () => {};
  vi.stubGlobal("ResizeObserver", class { constructor(fn: () => void) { resize = fn; } observe() {} disconnect() {} });
  let rect = { width: 400, height: 200 };
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => rect as DOMRect);
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage, fillRect: vi.fn() } as unknown as CanvasRenderingContext2D);
  const root = document.body.appendChild(document.createElement("div"));
  const stop = freeRoute(root);
  try {
    const clear = root.querySelector<HTMLButtonElement>(".rv-free__tool--clear")!;
    clear.click();
    expect(clear.getAttribute("aria-label")).toBe("Вернуть рисунок");
    rect = {width: 200, height: 400}; resize();
    clear.click();
    const [source, ...bounds] = drawImage.mock.lastCall!;
    expect([source.width, source.height]).toEqual([400, 200]);
    expect(bounds).toEqual([0, 150, 200, 100]);
    expect(clear.getAttribute("aria-label")).toBe("Чистый лист");
  } finally { stop(); root.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); }
});
