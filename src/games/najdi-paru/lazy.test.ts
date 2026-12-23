/**
 * «Найди пару»: доска и полянка гостей грузятся отдельными чанками. Ошибка
 * загрузки не кэшируется: «Ещё раз» грузит заново; уход до резолва гасит
 * поздний чанк.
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

import { levels } from "./all";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/**
 * Даёт динамическим импортам и таймерам приложения полностью отработать.
 * С условием ждёт дольше: под параллельной нагрузкой тяжёлый гостевой чанк
 * может трансформироваться заметно дольше обычного окна.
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

describe("«Найди пару» — ленивые чанки", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let mount: (root: HTMLElement) => () => void;

  beforeEach(async () => {
    ctl.reset();
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    // Свежий модуль игры на каждый тест: кэши чанков (boardJob/guestsJob) не
    // переживают прошлый тест, и мок-фабрики снова управляют загрузкой.
    vi.resetModules();
    vi.doMock("./play", async (importOriginal) => {
      await ctl.wait("board");
      ctl.maybeFail("board");
      return importOriginal<typeof import("./play")>();
    });
    vi.doMock("../zveri/guests-play", async (importOriginal) => {
      await ctl.wait("guests");
      ctl.maybeFail("guests");
      return importOriginal<typeof import("../zveri/guests-play")>();
    });
    // Vitest отдаёт CSS пустым: маркер проверяет, что стили полянки
    // приезжают вместе с гостевым чанком, а не с entry.
    vi.doMock("../zveri/style.css?inline", () => ({ default: ".zv-meadow { display: grid; }" }));
    root = document.body.appendChild(document.createElement("div"));
    ({ mount } = await import("./index"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    // useStyles держит <style> в head: после resetModules следующий тест
    // создаёт новый, а getElementById вернул бы устаревший первый.
    document.head.querySelectorAll("#screen-style").forEach((n) => n.remove());
    ctl.reset();
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function openLevel(id: string): void {
    const index = levels.findIndex((l) => l.id === id);
    const done = levels.map((l) => l.id).filter((x) => x !== id);
    localStorage.setItem(
      "ryzhik-igry:najdi-paru:progress",
      JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }),
    );
    history.replaceState(null, "", `#/najdi-paru/play/${index + 1}`);
  }

  function retryButton(): HTMLButtonElement | undefined {
    return [...root.querySelectorAll<HTMLButtonElement>(".np-boot-retry")].find((b) => b.textContent === "Ещё раз");
  }

  it("доска не загрузилась: виден «Ещё раз», повтор открывает карточки", async () => {
    ctl.fail("board");
    openLevel("p1");
    stop = mount(root);
    await flush();
    expect(root.querySelector(".np-grid")).toBeNull();
    const retry = retryButton();
    expect(retry).toBeTruthy();
    expect(retry!.hidden).toBe(false);
    retry!.click();
    await flush(() => root.querySelectorAll(".np-card").length === 4);
    expect(root.querySelectorAll(".np-card")).toHaveLength(4);
    expect(root.querySelector(".np-boot-retry")).toBeNull();
  });

  it("полянка не загрузилась: «Ещё раз» открывает гостей и их стили", async () => {
    ctl.fail("guests");
    openLevel("nw1");
    stop = mount(root);
    await flush();
    expect(root.querySelector(".zv-meadow")).toBeNull();
    const retry = retryButton();
    expect(retry).toBeTruthy();
    expect(retry!.hidden).toBe(false);
    retry!.click();
    await flush(() => !!root.querySelector(".zv-meadow"));
    expect(root.querySelector(".zv-meadow")).not.toBeNull();
    expect(root.querySelector(".np-boot-retry")).toBeNull();
    // The meadow styles arrive with the chunk, not with the entry.
    expect(document.getElementById("screen-style")!.textContent).toContain(".zv-meadow");
  });

  it("уход во время загрузки полянки: поздний чанк ничего не рисует и таймеров не остаётся", async () => {
    ctl.hold("guests");
    openLevel("nw1");
    stop = mount(root);
    await microtasks();
    stop!();
    stop = undefined;
    ctl.release("guests");
    await flush();
    expect(document.querySelector(".zv-meadow")).toBeNull();
    expect(document.querySelector(".zv-guest")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("двойной «Ещё раз»: поздние чанки монтируют доску только один раз", async () => {
    ctl.fail("board");
    openLevel("p1");
    stop = mount(root);
    await flush();
    const retry = retryButton()!;
    ctl.hold("board");
    retry.click();
    // Спрятанная кнопка всё ещё в DOM: нетерпеливый повтор не должен удвоить доску.
    retry.click();
    ctl.release("board");
    await flush(() => !!root.querySelector(".np-grid"));
    expect(root.querySelectorAll(".np-grid")).toHaveLength(1);
    expect(root.querySelectorAll(".np-card")).toHaveLength(4);
  });

  it("уход во время загрузки доски: поздний чанк ничего не рисует и таймеров не остаётся", async () => {
    ctl.hold("board");
    openLevel("p1");
    stop = mount(root);
    await microtasks();
    stop!();
    stop = undefined;
    ctl.release("board");
    await flush();
    expect(document.querySelector(".np-grid")).toBeNull();
    expect(document.querySelector(".np-card")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
