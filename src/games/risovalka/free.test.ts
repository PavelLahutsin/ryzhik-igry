/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";
import { freeRoute } from "./free";
vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), say: vi.fn(), unlock: vi.fn() } }));

function mountFree(rect: { width: number; height: number }) {
  let resize = () => {};
  vi.stubGlobal("ResizeObserver", class { constructor(fn: () => void) { resize = fn; } observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(() => rect as DOMRect);
  const drawImage = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage, fillRect: vi.fn() } as unknown as CanvasRenderingContext2D);
  const root = document.body.appendChild(document.createElement("div"));
  const stop = freeRoute(root);
  const clear = root.querySelector<HTMLButtonElement>(".rv-free__tool--clear")!;
  return {
    root,
    clear,
    drawImage,
    resize,
    setRect(next: { width: number; height: number }) {
      rect.width = next.width;
      rect.height = next.height;
      resize();
    },
    finish() {
      stop();
      root.remove();
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    },
  };
}

it("restores the whole cleared landscape sketch after turning the phone", () => {
  const page = mountFree({ width: 400, height: 200 });
  try {
    page.clear.click();
    expect(page.clear.getAttribute("aria-label")).toBe("Вернуть рисунок");
    page.setRect({ width: 200, height: 400 });
    page.clear.click();
    const [source, ...bounds] = page.drawImage.mock.lastCall!;
    expect([source.width, source.height]).toEqual([400, 200]);
    expect(bounds).toEqual([0, 150, 200, 100]);
    expect(page.clear.getAttribute("aria-label")).toBe("Чистый лист");
    page.setRect({ width: 400, height: 200 });
    const [back, ...backBounds] = page.drawImage.mock.lastCall!;
    expect([back.width, back.height]).toEqual([400, 200]);
    expect(backBounds).toEqual([0, 0, 400, 200]);
  } finally { page.finish(); }
});

it("keeps the original drawing size after turning the phone twice", () => {
  const page = mountFree({ width: 400, height: 200 });
  try {
    page.setRect({ width: 200, height: 400 });
    page.setRect({ width: 400, height: 200 });
    const [source, ...bounds] = page.drawImage.mock.lastCall!;
    expect([source.width, source.height]).toEqual([400, 200]);
    expect(bounds).toEqual([0, 0, 400, 200]);
  } finally { page.finish(); }
});
