/**
 * «Размер и форма»: ленивые картинки вопроса (ask-icons) доезжают в живой бар,
 * поздний чанк не трогает отсоединённый бар; слушатель pointerdown пробного показа
 * снимается при уходе/переключении (scope.listen); уборка при быстрых переключениях.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    } as unknown as typeof HTMLMediaElement.prototype.play;
  }
});

const h = vi.hoisted(() => {
  const gate = () => {
    let resolve!: () => void;
    const promise = new Promise<void>((r) => { resolve = r; });
    promise.catch(() => {});
    return { promise, resolve };
  };
  return {
    NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
    audio: {
      play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
      hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
      playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
      get enabled() { return true; }, get music() { return false; }, get theme() { return "formy"; },
    },
    gate: gate(),
    requested: false,
    reset() { this.gate = gate(); this.requested = false; },
  };
});
vi.mock("../../shared/audio", () => ({ audio: h.audio, NOTES: h.NOTES }));

import { unpick } from "../../shared/drag";
import { resetSeen, markSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { FORMY_DEMOS } from "./demos";
import * as realAskIcons from "./ask-icons";
import { levels } from "./levels";

// Настоящий setTimeout: динамические импорты требуют реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

const PROGRESS_KEY = "ryzhik-igry:formy:progress";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}
/** Poll with fake timers and real I/O until the condition holds (cold chunk loads vary under load). */
async function until(cond: () => boolean, tries = 200): Promise<void> {
  for (let i = 0; i < tries && !cond(); i++) {
    await vi.advanceTimersByTimeAsync(20);
    await new Promise<void>((r) => realSetTimeout(r, 5));
    await microtasks();
  }
}

const pe = (type: string, pointerId = 1): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId, clientX: 0, clientY: 0 }) as unknown as PointerEvent;

let root: HTMLElement;
let stop: (() => void) | undefined;
let mount: (root: HTMLElement) => () => void;

/** Открывает мир до уровня id включительно, чтобы он и соседи были открыты. */
function unlock(id: string): void {
  const index = levels.findIndex((l) => l.id === id);
  const world = levels[index]!.world;
  const worldIds = levels.filter((l) => l.world === world).map((l) => l.id);
  const done = worldIds.slice(0, worldIds.indexOf(id) + 1);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((d) => [d, 1])) }));
}

async function gotoPlay(id: string): Promise<void> {
  unlock(id);
  await markSeen("tips", `formy:${id}`);
  const index = levels.findIndex((l) => l.id === id);
  const nextHash = `#/formy/play/${index + 1}`;
  const switching = location.hash !== nextHash;
  const prev = root.querySelector(".fm-layout");
  history.replaceState(null, "", nextHash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await microtasks();
  await until(() => {
    const cur = root.querySelector(".fm-layout");
    return cur != null && (!switching || cur !== prev);
  });
}

beforeEach(async () => {
  vi.resetModules();
  h.reset();
  vi.clearAllMocks();
  vi.doMock("./ask-icons", async () => {
    h.requested = true;
    await h.gate.promise;
    return realAskIcons;
  });
  localStorage.clear();
  await resetSeen();
  await markSeen("tips", "tutorial:formy");
  await markSeen("tips", "hint-lamp");
  await markSeen("tips", "task-navigation");
  await markSeen("tips", "formy:r3");
  for (const d of FORMY_DEMOS) await markSeen("tips", `formy-demo:${d.key}`);
  clearTips();
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
  // Сразу play-маршрут (как в play.test): список не рисуется и не оставляет свой rAF.
  history.replaceState(null, "", "#/formy/play/1");
  root = document.body.appendChild(document.createElement("div"));
  // index грузится на реальных таймерах (настоящий I/O), затем включаем фейковые.
  ({ mount } = await import("./index"));
  // Прогреваем ленивые чанки на реальных таймерах, чтобы динамические импорты
  // в игре резолвились из кэша модулей (рендерер режима + CSS грузятся лениво).
  await import("./play-drag");
  await import("./play-pick");
  await import("./thumbs");
  await import("./play.css?inline");
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
  stop = mount(root);
  await microtasks();
});

afterEach(async () => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  unpick();
  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await vi.advanceTimersByTimeAsync(500);
  clearTips();
  localStorage.clear();
  history.replaceState(null, "", "#/");
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("ленивые картинки вопроса (ask-icons)", () => {
  it("бар показывается сразу, картинка доезжает после чанка", async () => {
    await gotoPlay("r1");
    const box = root.querySelector(".fm-say__icon")!;
    expect(box).not.toBeNull();
    expect(box.getAttribute("aria-hidden")).toBe("true");
    expect(box.innerHTML).toBe("");
    expect(h.requested).toBe(true);
    h.gate.resolve();
    await until(() => box.querySelector("svg") != null);
    expect(box.querySelector("svg")).not.toBeNull();
  });

  it("уход до загрузки: отсоединённый бар не дорисовывается", async () => {
    await gotoPlay("r1");
    const box = root.querySelector(".fm-say__icon")!;
    stop!();
    stop = undefined;
    h.gate.resolve();
    await until(() => false, 30);
    expect(box.isConnected).toBe(false);
    expect(box.innerHTML).toBe("");
  });

  it("переключение уровня до загрузки: старый бар пуст, новый получает картинку", async () => {
    await gotoPlay("r1");
    const old = root.querySelector(".fm-say__icon")!;
    await gotoPlay("r2");
    const fresh = root.querySelector(".fm-say__icon")!;
    expect(fresh).not.toBe(old);
    h.gate.resolve();
    await until(() => fresh.querySelector("svg") != null);
    expect(old.innerHTML).toBe("");
    expect(old.isConnected).toBe(false);
    expect(fresh.querySelector("svg")).not.toBeNull();
  });

  it("pick-уровень тоже получает свою картинку вопроса", async () => {
    await gotoPlay("c1");
    const box = root.querySelector(".fm-say__icon")!;
    h.gate.resolve();
    await until(() => box.querySelector("svg") != null);
    expect(box.querySelector("svg")).not.toBeNull();
  });

  it("уровень без картинки вопроса: бара-иконки нет", async () => {
    await gotoPlay("f3");
    h.gate.resolve();
    await until(() => false, 20);
    expect(root.querySelector(".fm-say__icon")).toBeNull();
  });
});

describe("слушатель pointerdown пробного показа снимается при уходе", () => {
  it("пока уровень на экране, pointerdown гасит пробный показ", async () => {
    await gotoPlay("r1");
    await vi.advanceTimersByTimeAsync(7500);
    const layout = root.querySelector(".fm-layout")!;
    expect(layout.querySelector(".fm-trial")).not.toBeNull();
    layout.dispatchEvent(pe("pointerdown"));
    expect(layout.querySelector(".fm-trial")).toBeNull();
  });

  it("после ухода pointerdown по отсоединённому layout больше не гасит показ", async () => {
    await gotoPlay("r1");
    await vi.advanceTimersByTimeAsync(7500);
    const layout = root.querySelector(".fm-layout")!;
    expect(layout.querySelector(".fm-trial")).not.toBeNull();
    stop!();
    stop = undefined;
    layout.dispatchEvent(pe("pointerdown"));
    // Слушатель снят scope.dispose: короб показа остался (никто его не убрал).
    expect(layout.querySelector(".fm-trial")).not.toBeNull();
  });

  it("после переключения уровня старый layout не реагирует, новый показывает сам", async () => {
    await gotoPlay("r1");
    await vi.advanceTimersByTimeAsync(7500);
    const old = root.querySelector(".fm-layout")!;
    expect(old.querySelector(".fm-trial")).not.toBeNull();
    await gotoPlay("r2");
    const fresh = root.querySelector(".fm-layout")!;
    expect(fresh).not.toBe(old);
    old.dispatchEvent(pe("pointerdown"));
    expect(old.querySelector(".fm-trial")).not.toBeNull();
    expect(fresh.querySelector(".fm-trial")).toBeNull();
    await vi.advanceTimersByTimeAsync(7500);
    expect(fresh.querySelector(".fm-trial")).not.toBeNull();
  });
});

describe("уборка при быстрых переключениях", () => {
  it("три уровня подряд и уход: таймеров нет, отложенных звуков нет", async () => {
    await gotoPlay("r1");
    await gotoPlay("r2");
    await gotoPlay("r3");
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    // jsdom localStorage.setItem ставит свой служебный setTimeout(0) — гасим его.
    await vi.advanceTimersByTimeAsync(50);
    stop!();
    stop = undefined;
    expect(root.querySelector(".fm-layout")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.clearAllMocks();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(h.audio.play).not.toHaveBeenCalled();
    expect(h.audio.say).not.toHaveBeenCalled();
    expect(h.audio.tone).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion: уровень открывается и убирается начисто", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await gotoPlay("r1");
    expect(root.querySelector(".fm-layout")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(50); // служебный setTimeout(0) jsdom localStorage
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.clearAllMocks();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(h.audio.play).not.toHaveBeenCalled();
  });
});
