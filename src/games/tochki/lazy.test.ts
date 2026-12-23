/**
 * «По точкам»: миры грузятся по требованию. Индикатор «Секундочку…», ошибка
 * и «Ещё раз», быстрое переключение уровней и уход во время загрузки не
 * рисуют в ушедший экран; миниатюра не трогает уже отсоединённый узел.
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
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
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

vi.mock("./levels-ten", async (importOriginal) => {
  await ctl.wait("ten");
  ctl.maybeFail("ten");
  return importOriginal<typeof import("./levels-ten")>();
});
vi.mock("./levels-more", async (importOriginal) => {
  await ctl.wait("more");
  return importOriginal<typeof import("./levels-more")>();
});
vi.mock("./levels-down", async (importOriginal) => {
  await ctl.wait("down");
  return importOriginal<typeof import("./levels-down")>();
});
vi.mock("./levels-abc", async (importOriginal) => {
  await ctl.wait("abc");
  return importOriginal<typeof import("./levels-abc")>();
});
vi.mock("./levels-big", async (importOriginal) => {
  await ctl.wait("big");
  return importOriginal<typeof import("./levels-big")>();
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

const routeOf = (id: string): string => `#/tochki/play/${LEVEL_META.findIndex((l) => l.id === id) + 1}`;
const titleOf = (id: string): string => LEVEL_META.find((l) => l.id === id)!.title;

describe("«По точкам» — ленивая загрузка миров", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = () => {};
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
      "ryzhik-igry:tochki:progress",
      JSON.stringify({ completed: LEVEL_META.map((l) => l.id), stars: {} }),
    );
  }

  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  it("пока мир грузится, виден индикатор «Секундочку…»", async () => {
    openAll();
    ctl.hold("more");
    history.replaceState(null, "", routeOf("t8"));
    stop = mount(root);
    await microtasks();
    await settle();
    expect(root.querySelector(".td-load")?.textContent).toContain("Секундочку");
    expect(root.querySelector(".td-svg")).toBeNull();
    ctl.release("more");
    await settle();
    expect(root.querySelector(".td-svg")?.getAttribute("aria-label")).toContain(titleOf("t8"));
    expect(root.querySelector(".td-load")).toBeNull();
  });

  it("ошибка загрузки мира показывает «Ещё раз», и повтор открывает уровень", async () => {
    ctl.fail("ten");
    history.replaceState(null, "", routeOf("t1"));
    stop = mount(root);
    await settle();
    expect(root.querySelector(".td-svg")).toBeNull();
    expect(root.querySelector(".td-load")?.getAttribute("role")).toBe("alert");
    expect(root.querySelector(".td-load__text")?.textContent).toContain("не загрузилась");
    const retry = [...root.querySelectorAll<HTMLButtonElement>(".td-load button")].find((b) => b.textContent === "Ещё раз")!;
    expect(retry).toBeTruthy();
    retry.click();
    await settle();
    expect(root.querySelector(".td-svg")?.getAttribute("aria-label")).toContain(titleOf("t1"));
    expect(root.querySelector(".td-load")).toBeNull();
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("tap");
  });

  it("быстрое переключение уровня: старый мир не рисует в ушедший экран", async () => {
    openAll();
    ctl.hold("down");
    history.replaceState(null, "", routeOf("d2"));
    stop = mount(root);
    await microtasks();
    // Не дожидаясь down, уходим в уже загруженный ten.
    go(routeOf("t1"));
    await settle();
    expect(root.querySelector(".td-svg")?.getAttribute("aria-label")).toContain(titleOf("t1"));
    // Только теперь догружается down — он не должен ожить в отсоединённом экране.
    ctl.release("down");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelectorAll(".td-svg")).toHaveLength(1);
    expect(root.querySelector(".td-svg")?.getAttribute("aria-label")).toContain(titleOf("t1"));
    expect(document.querySelector(".guide-hand")).toBeNull();
    expect(document.querySelector(".td-intro")).toBeNull();
  });

  it("уход во время загрузки: мир не рисуется и таймеров не остаётся", async () => {
    openAll();
    ctl.hold("abc");
    history.replaceState(null, "", routeOf("a1"));
    stop = mount(root);
    await microtasks();
    await settle();
    expect(root.querySelector(".td-load")).not.toBeNull();
    stop!();
    stop = undefined;
    ctl.release("abc");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".td-svg")).toBeNull();
    expect(document.querySelector(".guide-hand")).toBeNull();
    expect(document.querySelector(".td-intro")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("миниатюра не трогает отсоединённый узел после ухода со списка", async () => {
    openAll();
    ctl.hold("big");
    history.replaceState(null, "", "#/tochki/");
    stop = mount(root);
    await settle();
    const holder = root.querySelector<HTMLElement>('[data-id="g1"] .td-thumb')!;
    expect(holder).toBeTruthy();
    expect(holder.innerHTML).toBe("");
    stop!();
    stop = undefined;
    ctl.release("big");
    await settle();
    expect(holder.isConnected).toBe(false);
    expect(holder.innerHTML).toBe("");
  });
});
