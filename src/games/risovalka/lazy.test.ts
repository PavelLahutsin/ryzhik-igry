/**
 * «Обведи картинку»: обводка и свободный лист грузятся отдельными чанками.
 * Ошибка загрузки не кэшируется: «Ещё раз» грузит заново; уход до резолва
 * гасит поздний чанк, а двойной повтор монтирует экран только один раз.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Настоящий setTimeout: динамические импорты требуют реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

const ctl = vi.hoisted(() => {
  const holds = new Map<string, Promise<void>>();
  const resolvers = new Map<string, () => void>();
  const fails = new Map<string, number>();
  return {
    hold(id: string): void {
      let res!: () => void;
      holds.set(id, new Promise<void>((r) => { res = r; }));
      resolvers.set(id, res);
    },
    release(id: string): void {
      resolvers.get(id)?.();
      resolvers.delete(id);
    },
    async wait(id: string): Promise<void> {
      const p = holds.get(id);
      holds.delete(id);
      if (p) await p;
    },
    fail(id: string, times = 1): void {
      fails.set(id, (fails.get(id) ?? 0) + times);
    },
    maybeFail(id: string): void {
      const left = fails.get(id) ?? 0;
      if (left > 0) {
        fails.set(id, left - 1);
        throw new Error("chunk failed");
      }
    },
    reset(): void {
      holds.clear();
      resolvers.clear();
      fails.clear();
    },
  };
});

vi.mock("../../shared/audio", () => ({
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

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/**
 * Даёт динамическим импортам и таймерам приложения полностью отработать.
 * С условием ждёт дольше: под параллельной нагрузкой чанк может
 * трансформироваться заметно дольше обычного окна.
 */
async function flush(ready?: () => boolean): Promise<void> {
  const rounds = ready ? 200 : 40;
  for (let i = 0; i < rounds; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 5));
    await microtasks();
    await vi.advanceTimersByTimeAsync(100);
    if (ready?.()) return;
  }
}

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

describe("«Обведи картинку» — ленивые чанки", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let mount: (root: HTMLElement) => () => void;

  beforeEach(async () => {
    ctl.reset();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    // jsdom без SVG-геометрии и canvas: заглушки, как в index.test.ts.
    const proto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
    proto.getTotalLength = () => 100;
    proto.getPointAtLength = (s: number) => ({ x: s, y: 0 }) as DOMPoint;
    SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
      return { inverse() { return this; } } as unknown as DOMMatrix;
    };
    SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
      const pt = { x: 0, y: 0, matrixTransform() { return { x: pt.x, y: pt.y }; } };
      return pt as unknown as SVGPoint;
    };
    vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(makeCtx() as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect,
    );
    // Свежий модуль игры на каждый тест: кэши чанков (traceJob/freeJob) не
    // переживают прошлый тест, и мок-фабрики снова управляют загрузкой.
    vi.resetModules();
    vi.doMock("./trace", async (importOriginal) => {
      await ctl.wait("trace");
      ctl.maybeFail("trace");
      return importOriginal<typeof import("./trace")>();
    });
    vi.doMock("./free", async (importOriginal) => {
      await ctl.wait("free");
      ctl.maybeFail("free");
      return importOriginal<typeof import("./free")>();
    });
    root = document.body.appendChild(document.createElement("div"));
    ({ mount } = await import("./index"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    document.head.querySelectorAll("#screen-style").forEach((n) => n.remove());
    ctl.reset();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function retryButton(): HTMLButtonElement | undefined {
    return [...root.querySelectorAll<HTMLButtonElement>(".rv-boot-retry")].find((b) => b.textContent === "Ещё раз");
  }

  function openLevel(): void {
    history.replaceState(null, "", "#/risovalka/play/2");
  }

  function openFree(): void {
    history.replaceState(null, "", "#/risovalka/free");
  }

  it("чанк обводки не загрузился: виден «Ещё раз», повтор открывает обводку", async () => {
    ctl.fail("trace");
    openLevel();
    stop = mount(root);
    await flush();
    expect(root.querySelector(".rv-board")).toBeNull();
    const retry = retryButton();
    expect(retry).toBeTruthy();
    expect(retry!.hidden).toBe(false);
    retry!.click();
    await flush(() => !!root.querySelector(".rv-board"));
    expect(root.querySelector(".rv-board")).not.toBeNull();
    expect(root.querySelector(".rv-boot-retry")).toBeNull();
  });

  it("чанк свободного листа не загрузился: «Ещё раз» открывает лист", async () => {
    ctl.fail("free");
    openFree();
    stop = mount(root);
    await flush();
    expect(root.querySelector(".rv-free")).toBeNull();
    const retry = retryButton();
    expect(retry).toBeTruthy();
    expect(retry!.hidden).toBe(false);
    retry!.click();
    await flush(() => !!root.querySelector(".rv-free"));
    expect(root.querySelector(".rv-free")).not.toBeNull();
    expect(root.querySelector(".rv-boot-retry")).toBeNull();
  });

  it("уход во время загрузки обводки: поздний чанк ничего не рисует и таймеров не остаётся", async () => {
    ctl.hold("trace");
    openLevel();
    stop = mount(root);
    await flush();
    stop!();
    stop = undefined;
    ctl.release("trace");
    await flush();
    expect(document.querySelector(".rv-board")).toBeNull();
    expect(document.querySelector(".rv-svg")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("уход во время загрузки свободного листа: поздний чанк ничего не рисует и таймеров не остаётся", async () => {
    ctl.hold("free");
    openFree();
    stop = mount(root);
    await flush();
    stop!();
    stop = undefined;
    ctl.release("free");
    await flush();
    expect(document.querySelector(".rv-free")).toBeNull();
    expect(document.querySelector(".rv-free__canvas")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("двойной «Ещё раз» на обводке: поздние чанки монтируют экран только один раз", async () => {
    ctl.fail("trace");
    openLevel();
    stop = mount(root);
    await flush();
    const retry = retryButton()!;
    ctl.hold("trace");
    retry.click();
    // Спрятанная кнопка всё ещё в DOM: нетерпеливый повтор не должен удвоить экран.
    retry.click();
    ctl.release("trace");
    await flush(() => !!root.querySelector(".rv-board"));
    expect(root.querySelectorAll(".rv-board")).toHaveLength(1);
  });

  it("двойной «Ещё раз» на свободном листе: экран монтируется только один раз", async () => {
    ctl.fail("free");
    openFree();
    stop = mount(root);
    await flush();
    const retry = retryButton()!;
    ctl.hold("free");
    retry.click();
    retry.click();
    ctl.release("free");
    await flush(() => !!root.querySelector(".rv-free"));
    expect(root.querySelectorAll(".rv-free")).toHaveLength(1);
    expect(root.querySelectorAll(".rv-free__canvas")).toHaveLength(1);
  });
});
