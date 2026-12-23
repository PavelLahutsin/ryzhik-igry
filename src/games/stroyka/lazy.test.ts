/**
 * «Стройка»: миры и gameplay грузятся по требованию. Индикатор «Секундочку…»,
 * ошибка и «Ещё раз», быстрое переключение уровней и уход во время загрузки не
 * рисуют в ушедший экран и не оставляют таймеров.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const realSetTimeout = globalThis.setTimeout;

const ctl = vi.hoisted(() => {
  const holds = new Map<string, Promise<void>>();
  const resolvers = new Map<string, () => void>();
  const failOnce = new Set<string>();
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
    fail(id: string): void {
      failOnce.add(id);
    },
    maybeFail(id: string): void {
      if (failOnce.has(id)) {
        failOnce.delete(id);
        throw new Error("chunk failed");
      }
    },
  };
});

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    theme: "test",
  },
}));

// Each hold/fail below uses a world's FIRST import in this file (the mock
// factory is cached afterwards), so every test gets a fresh pending chunk.
vi.mock("./levels-half", async (importOriginal) => {
  await ctl.wait("half");
  return importOriginal<typeof import("./levels-half")>();
});
vi.mock("./levels-plan", async (importOriginal) => {
  await ctl.wait("plan");
  ctl.maybeFail("plan");
  return importOriginal<typeof import("./levels-plan")>();
});
vi.mock("./levels-copy", async (importOriginal) => {
  await ctl.wait("copy");
  return importOriginal<typeof import("./levels-copy")>();
});
vi.mock("./levels-big", async (importOriginal) => {
  await ctl.wait("big");
  return importOriginal<typeof import("./levels-big")>();
});
vi.mock("./thumb-art", async (importOriginal) => {
  await ctl.wait("thumb");
  return importOriginal<typeof import("./thumb-art")>();
});

import { audio } from "../../shared/audio";
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { LEVEL_META } from "./meta";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** Даёт динамическим импортам (реальный I/O) полностью отработать. */
async function settle(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
}

const routeOf = (id: string): string => `#/stroyka/play/${LEVEL_META.findIndex((l) => l.id === id) + 1}`;
const introOf = (id: string): string => {
  const intros: Record<string, string> = {
    s1: "Построим башенку! Ставь кубики по цветам.",
    h1: "Половинка арки уже стоит. Построй вторую — такую же!",
    c5: "Сложи полоски, как на картинке. Приставь снизу палочку!",
  };
  return intros[id]!;
};

describe("«Стройка» — ленивая загрузка миров", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
    HTMLElement.prototype.setPointerCapture = () => {};
    HTMLElement.prototype.scrollIntoView = () => {};
    history.replaceState(null, "", "#/");
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    history.replaceState(null, "", "#/");
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  function openAll(): void {
    localStorage.setItem(
      "ryzhik-igry:stroyka:progress",
      JSON.stringify({ completed: LEVEL_META.map((l) => l.id), stars: {} }),
    );
  }

  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  it("пока мир грузится, виден индикатор «Секундочку…»", async () => {
    openAll();
    ctl.hold("half");
    history.replaceState(null, "", routeOf("h1"));
    stop = mount(root);
    await microtasks();
    await settle();
    const wait = root.querySelector(".sk-wait");
    expect(wait?.textContent).toContain("Секундочку");
    expect(wait?.getAttribute("role")).toBe("status");
    expect(root.querySelector(".boot")).toBeNull();
    expect(root.querySelector(".sk-board")).toBeNull();
    ctl.release("half");
    await settle();
    expect(root.querySelector(".sk-say__text")?.textContent).toBe(introOf("h1"));
    expect(root.querySelector(".sk-wait")).toBeNull();
  });

  it("ошибка загрузки мира показывает «Ещё раз», и повтор открывает уровень", async () => {
    openAll();
    ctl.fail("plan");
    history.replaceState(null, "", routeOf("s1"));
    stop = mount(root);
    await settle();
    expect(root.querySelector(".sk-board")).toBeNull();
    expect(root.querySelector(".sk-wait")?.getAttribute("role")).toBe("alert");
    expect(root.querySelector(".sk-wait")?.textContent).toContain("не загрузилась");
    const retry = [...root.querySelectorAll<HTMLButtonElement>(".sk-wait button")].find((b) => b.textContent === "Ещё раз")!;
    expect(retry).toBeTruthy();
    retry.click();
    await settle();
    expect(root.querySelector(".sk-say__text")?.textContent).toBe(introOf("s1"));
    expect(root.querySelector(".sk-wait")).toBeNull();
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("tap");
  });

  it("быстрое переключение уровня: старый мир не рисует в ушедший экран", async () => {
    openAll();
    ctl.hold("copy");
    history.replaceState(null, "", routeOf("c5"));
    stop = mount(root);
    await microtasks();
    const oldStage = root.querySelector<HTMLElement>(".stage")!;
    // Не дожидаясь copy, уходим в уже загруженный plan.
    go(routeOf("s1"));
    await settle();
    expect(root.querySelector(".sk-say__text")?.textContent).toBe(introOf("s1"));
    // Только теперь догружается copy — он не должен ожить в отсоединённом экране.
    ctl.release("copy");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelectorAll(".sk-board")).toHaveLength(1);
    expect(root.querySelector(".sk-say__text")?.textContent).toBe(introOf("s1"));
    expect(document.querySelector(".guide-hand")).toBeNull();
    // Ушедший экран не тронут: индикатор на месте, доски нет.
    expect(oldStage.isConnected).toBe(false);
    expect(oldStage.querySelector(".sk-board")).toBeNull();
    expect(oldStage.querySelector(".sk-wait")).not.toBeNull();
  });

  it("уход во время загрузки: мир не рисуется и таймеров не остаётся", async () => {
    openAll();
    ctl.hold("big");
    history.replaceState(null, "", routeOf("b8"));
    stop = mount(root);
    await microtasks();
    await settle();
    expect(root.querySelector(".sk-wait")).not.toBeNull();
    const stage = root.querySelector<HTMLElement>(".stage")!;
    stop!();
    stop = undefined;
    ctl.release("big");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".sk-board")).toBeNull();
    expect(document.querySelector(".guide-hand")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    // Отсоединённый экран не тронут: индикатор на месте, доски нет.
    expect(stage.isConnected).toBe(false);
    expect(stage.querySelector(".sk-board")).toBeNull();
    expect(stage.querySelector(".sk-wait")).not.toBeNull();
  });

  it("дорисовка карточки не трогает ушедший список, но рисует новый", async () => {
    openAll();
    ctl.hold("thumb");
    history.replaceState(null, "", "#/stroyka/");
    stop = mount(root);
    await settle();
    const oldBox = root.querySelector<HTMLElement>(".sk-thumb")!;
    expect(oldBox.querySelector(".sk-thumb__ph")).not.toBeNull();
    // Перерисовываем список: старые карточки отсоединены, новые на экране.
    go("#/stroyka/");
    await settle();
    const newBox = root.querySelector<HTMLElement>(".sk-thumb")!;
    expect(newBox).not.toBe(oldBox);
    ctl.release("thumb");
    await settle();
    // Ушедшая карточка осталась с заглушкой — дорисовка её не тронула.
    expect(oldBox.isConnected).toBe(false);
    expect(oldBox.querySelector(".sk-thumb__ph")).not.toBeNull();
    expect(oldBox.querySelector(".sk-piece")).toBeNull();
    // Новая карточка получила настоящий план.
    expect(newBox.isConnected).toBe(true);
    expect(newBox.querySelector(".sk-thumb__ph")).toBeNull();
    expect(newBox.querySelector(".sk-piece")).not.toBeNull();
  });
});
