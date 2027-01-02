/**
 * «Профессии»: работы грузятся по требованию. Индикатор «Секундочку…»,
 * быстрое переключение работ и уход во время загрузки не рисуют в ушедший
 * экран; лёгкая мета совпадает с полным списком уровней.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { doctor } from "./data/doctor";
import { fire } from "./data/fire";
import { shop } from "./data/shop";
import { shopExtra } from "./data/shop-extra";
import { safety } from "./data/safety";
import { levels as metaLevels, worlds as metaWorlds } from "./meta";
import type { Scenario } from "./types";

const realSetTimeout = globalThis.setTimeout;
const fullLevels: Scenario[] = [...doctor, ...fire, ...shop, ...safety, ...shopExtra];

/** Задержка первого импорта чанка работы: тест сам решает, когда чанк «приедет». */
const ctl = vi.hoisted(() => {
  const holds = new Map<string, Promise<void>>();
  const resolvers = new Map<string, () => void>();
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
  };
});

vi.mock("./play/shop", async (importOriginal) => {
  await ctl.wait("shop");
  return importOriginal<typeof import("./play/shop")>();
});
vi.mock("./play/steps", async (importOriginal) => {
  await ctl.wait("steps");
  return importOriginal<typeof import("./play/steps")>();
});
vi.mock("./play/safety", async (importOriginal) => {
  await ctl.wait("safety");
  return importOriginal<typeof import("./play/safety")>();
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
    setTheme: vi.fn(),
    playObject: vi.fn(),
    get theme() {
      return "home";
    },
  },
}));

import { audio } from "../../shared/audio";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";

const KEY = "ryzhik-igry:professii:progress";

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

/** Poll with real I/O until the condition holds (cold chunk loads vary under load). */
async function until(fn: () => boolean): Promise<void> {
  for (let i = 0; i < 500; i++) {
    if (fn()) return;
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
}

function routeOf(id: string): string {
  return `#/professii/play/${fullLevels.findIndex((l) => l.id === id) + 1}`;
}

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  const done = fullLevels.map((l) => l.id);
  localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((id) => [id, 1])) }));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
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
  root?.remove();
  document.body.replaceChildren();
  document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
  history.replaceState(null, "", "#/");
  localStorage.clear();
  clearTips();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function go(hash: string): void {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// Эти тесты идут первыми: задержать можно только первый импорт чанка в файле.
describe("«Профессии» — задержанный чанк (детерминированно)", () => {
  it("пока работа грузится, виден индикатор «Секундочку…»", async () => {
    ctl.hold("shop");
    history.replaceState(null, "", routeOf("magazin-1"));
    stop = mount(root);
    await microtasks();
    await settle();
    expect(root.querySelector(".boot__text")?.textContent).toContain("Секундочку");
    expect(root.querySelector(".pr-shop")).toBeNull();
    ctl.release("shop");
    await until(() => root.querySelector(".pr-shop") !== null);
    expect(root.querySelector(".pr-shop")).not.toBeNull();
    expect(root.querySelector(".boot__text")).toBeNull();
  });

  it("быстрое переключение с задержанным чанком: старая работа не рисуется", async () => {
    ctl.hold("steps");
    history.replaceState(null, "", routeOf("vrach-zayka"));
    stop = mount(root);
    await microtasks();
    const oldStage = root.querySelector<HTMLElement>(".stage")!;
    // Чанк врача ещё в пути — уходим в магазин.
    go(routeOf("magazin-1"));
    await until(() => root.querySelector(".pr-shop") !== null);
    vi.mocked(audio.say).mockClear();
    ctl.release("steps");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".pr-shop")).not.toBeNull();
    expect(root.querySelector(".pr-scene")).toBeNull();
    expect(root.querySelectorAll(".pr-layout")).toHaveLength(1);
    // Ушедшая сцена не рисуется даже в отсоединённый DOM и не звучит.
    expect(oldStage.querySelector(".pr-layout")).toBeNull();
    expect(audio.say).not.toHaveBeenCalled();
  });

  it("уход во время задержанной загрузки: сцена не монтируется, таймеров нет", async () => {
    ctl.hold("safety");
    history.replaceState(null, "", routeOf("dom-kuhnya"));
    stop = mount(root);
    await microtasks();
    const oldStage = root.querySelector<HTMLElement>(".stage")!;
    stop!();
    stop = undefined;
    vi.mocked(audio.say).mockClear();
    ctl.release("safety");
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".pr-scene")).toBeNull();
    expect(root.querySelector(".pr-layout")).toBeNull();
    expect(oldStage.querySelector(".pr-layout")).toBeNull();
    expect(audio.say).not.toHaveBeenCalled();
    expect(document.querySelector(".guide-hand")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("«Профессии» — ленивая загрузка работ", () => {
  it("уровень открывается после загрузки: сцена на месте, индикатор убран", async () => {
    history.replaceState(null, "", routeOf("vrach-zayka"));
    stop = mount(root);
    await until(() => root.querySelector(".pr-scene--zayka") !== null);
    expect(root.querySelector(".pr-scene--zayka")).not.toBeNull();
    expect(root.querySelector(".boot__text")).toBeNull();
    expect(root.querySelector(".pr-guide__text")).not.toBeNull();
  });

  it("быстрое переключение работы: старая не рисует в ушедший экран", async () => {
    history.replaceState(null, "", routeOf("magazin-1"));
    stop = mount(root);
    await microtasks();
    // Не дожидаясь shop, уходим в другую работу.
    go(routeOf("vrach-zayka"));
    await until(() => root.querySelector(".pr-scene--zayka") !== null);
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".pr-scene--zayka")).not.toBeNull();
    expect(root.querySelectorAll(".pr-scene")).toHaveLength(1);
    expect(root.querySelector(".pr-shop")).toBeNull();
  });

  it("уход во время загрузки: работа не рисуется и таймеров не остаётся", async () => {
    history.replaceState(null, "", routeOf("dom-kuhnya"));
    stop = mount(root);
    await microtasks();
    stop!();
    stop = undefined;
    await settle();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".pr-scene")).toBeNull();
    expect(document.querySelector(".guide-hand")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("мета уровней совпадает с полным списком", () => {
  it("id, порядок, мир, вид, название и иконка те же", () => {
    expect(metaLevels.map((l) => [l.id, l.world, l.kind, l.title, l.icon])).toEqual(
      fullLevels.map((l) => [l.id, l.world, l.kind, l.title, l.icon]),
    );
    expect(metaWorlds).toEqual([
      { id: "doctor", title: "Ветеринар лечит зайку", color: "#6db3d4" },
      { id: "fire", title: "Пожарный спешит на помощь", color: "#e8463a" },
      { id: "shop", title: "Продавец собирает корзинку", color: "#7cc46a" },
      { id: "safety", title: "Спасатель бережёт дом", color: "#ffb23f" },
      { id: "shop2", title: "Новые покупки", color: "#7cc46a" },
    ]);
  });
});
