/**
 * «Мозаика»: стол с кусочками грузится отдельным чанком. Ошибка загрузки не
 * кэшируется: «Ещё раз» грузит заново; уход до резолва гасит поздний чанк.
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

describe("«Мозаика» — ленивый чанк стола", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let mount: (root: HTMLElement) => () => void;

  beforeEach(async () => {
    ctl.reset();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    // Свежий модуль игры на каждый тест: кэш чанка (playJob) не переживает
    // прошлый тест, и мок-фабрика снова управляет загрузкой.
    vi.resetModules();
    vi.doMock("./play", async (importOriginal) => {
      await ctl.wait("play");
      ctl.maybeFail("play");
      return importOriginal<typeof import("./play")>();
    });
    history.replaceState(null, "", "#/mozaika/play/1");
    root = document.body.appendChild(document.createElement("div"));
    ({ mount } = await import("./index"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    ctl.reset();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function retryButton(): HTMLButtonElement | undefined {
    return [...root.querySelectorAll<HTMLButtonElement>(".mz-boot-retry")].find((b) => b.textContent === "Ещё раз");
  }

  it("чанк не загрузился: виден «Ещё раз», повтор открывает стол", async () => {
    ctl.fail("play");
    stop = mount(root);
    await flush();
    expect(root.querySelector(".mz-area")).toBeNull();
    const retry = retryButton();
    expect(retry).toBeTruthy();
    expect(retry!.hidden).toBe(false);
    retry!.click();
    await flush(() => !!root.querySelector(".mz-area"));
    expect(root.querySelector(".mz-area")).not.toBeNull();
    expect(root.querySelector(".mz-boot-retry")).toBeNull();
  });

  it("уход во время загрузки: поздний чанк ничего не рисует и таймеров не остаётся", async () => {
    ctl.hold("play");
    stop = mount(root);
    await microtasks();
    stop!();
    stop = undefined;
    ctl.release("play");
    await flush();
    expect(document.querySelector(".mz-area")).toBeNull();
    expect(document.querySelector(".mz-piece")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
