/**
 * «Кухня Рыжика»: декорации и рожицы грузятся отдельными чанками. Ошибка
 * загрузки не кэшируется: «Ещё раз» грузит заново; уход или смена гостя до
 * резолва гасит поздний чанк.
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

function place(node: Element, x: number, y: number, w = 80, h = 80): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function drag(node: HTMLElement, to: { x: number; y: number }): void {
  const box = node.getBoundingClientRect();
  const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  node.dispatchEvent(pointer("pointerdown", from.x, from.y));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

describe("«Кухня Рыжика» — ленивые чанки", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let mount: (root: HTMLElement) => () => void;

  beforeEach(async () => {
    ctl.reset();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    // Свежий модуль игры на каждый тест: кэш чанков (sceneJob/facesJob) не
    // переживает прошлый тест, и мок-фабрика снова управляет загрузкой.
    vi.resetModules();
    vi.doMock("./faces", async (importOriginal) => {
      await ctl.wait("faces");
      ctl.maybeFail("faces");
      return importOriginal<typeof import("./faces")>();
    });
    vi.doMock("./scene", async (importOriginal) => {
      await ctl.wait("scene");
      ctl.maybeFail("scene");
      return importOriginal<typeof import("./scene")>();
    });
    root = document.body.appendChild(document.createElement("div"));
    ({ mount } = await import("./index"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    ctl.reset();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function feedApple(): void {
    place(root.querySelector(".kt-guest")!, 0, 0, 400, 400);
    for (const n of root.querySelectorAll(".kt-tool, .kt-bin")) place(n, 3000, 3000, 8, 8);
    const apple = [...root.querySelectorAll<HTMLElement>(".kt-food")].find((n) => n.getAttribute("aria-label") === "Яблоко")!;
    place(apple, 0, 500, 90, 90);
    drag(apple, { x: 200, y: 200 });
  }

  function retryButton(cls: string): HTMLButtonElement {
    return [...root.querySelectorAll<HTMLButtonElement>(`.${cls}`)].find((b) => b.textContent === "Ещё раз")!;
  }

  it("рожица не загрузилась: «Ещё раз» грузит заново и показывает реакцию", async () => {
    ctl.fail("faces");
    stop = mount(root);
    await flush();
    feedApple();
    await vi.advanceTimersByTimeAsync(900);
    await flush();
    const retry = retryButton("kt-face-retry");
    expect(retry).toBeTruthy();
    expect(retry.hidden).toBe(false);
    expect(root.querySelector(".kt-face svg, .kt-face img")).toBeNull();
    retry.click();
    await flush(() => !!root.querySelector(".kt-face svg, .kt-face img"));
    expect(root.querySelector(".kt-face svg, .kt-face img")).not.toBeNull();
    expect(root.querySelector(".kt-face")?.classList.contains("is-on")).toBe(true);
    expect(retryButton("kt-face-retry").hidden).toBe(true);
  });

  it("смена гостя до резолва рожицы: поздний чанк не рисует в чужое лицо", async () => {
    ctl.hold("faces");
    stop = mount(root);
    await flush();
    feedApple();
    await vi.advanceTimersByTimeAsync(900);
    await microtasks();
    root.querySelector<HTMLButtonElement>('[data-id="mishka"]')!.click();
    ctl.release("faces");
    await flush();
    expect(root.querySelector(".kt-face svg, .kt-face img")).toBeNull();
    expect(root.querySelector(".kt-face")?.classList.contains("is-on")).toBe(false);
    expect(retryButton("kt-face-retry").hidden).toBe(true);
  });

  it("уход во время загрузки рожицы: ничего не рисуется и таймеров не остаётся", async () => {
    ctl.hold("faces");
    stop = mount(root);
    await flush();
    feedApple();
    await vi.advanceTimersByTimeAsync(900);
    await microtasks();
    stop!();
    stop = undefined;
    ctl.release("faces");
    await flush();
    expect(document.querySelector(".kt-face svg, .kt-face img")).toBeNull();
    expect(document.querySelector(".game--kuhnya")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("декорации: после трёх неудач виден «Ещё раз», повтор рисует кухню", async () => {
    ctl.fail("scene", 3);
    stop = mount(root);
    await flush();
    expect(root.querySelector(".kt-guest__back")?.innerHTML).toBe("");
    const retry = retryButton("kt-scene-retry");
    expect(retry).toBeTruthy();
    expect(retry.hidden).toBe(false);
    retry.click();
    await flush(() => (root.querySelector(".kt-guest__back")?.innerHTML ?? "").includes("<svg"));
    expect(root.querySelector(".kt-guest__back")?.innerHTML).toContain("<svg");
    expect(root.querySelector(".kt-table__art")?.innerHTML).toContain("<svg");
    expect(retryButton("kt-scene-retry").hidden).toBe(true);
  });

  it("декорации: одна неудача — тихий повтор сам дорисовывает кухню", async () => {
    ctl.fail("scene", 1);
    stop = mount(root);
    await flush(() => (root.querySelector(".kt-guest__back")?.innerHTML ?? "").includes("<svg"));
    expect(root.querySelector(".kt-guest__back")?.innerHTML).toContain("<svg");
    expect(retryButton("kt-scene-retry").hidden).toBe(true);
  });

  it("уход во время загрузки декораций: поздний чанк не рисует", async () => {
    ctl.hold("scene");
    stop = mount(root);
    await microtasks();
    // Стартовая подсказка успевает уйти сама, до ухода из игры.
    await vi.advanceTimersByTimeAsync(5000);
    stop!();
    stop = undefined;
    ctl.release("scene");
    await flush();
    expect(document.querySelector(".kt-guest__back")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
