/**
 * «Размер и форма»: ленивая загрузка уровня. Пока чанк едет — «Секундочку…»,
 * при ошибке — «Ещё раз» (повтор оживает), уход/переключение до резолва гасит
 * поздний чанк (scope.disposed), а быстрый повторный «Ещё раз» не даёт старому
 * промису перетереть новый уровень (gen). Заодно: меню тянет только thumbs,
 * pick-уровень — play-pick, drag-уровень — play-drag, и всегда play.css.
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
    let reject!: (e?: unknown) => void;
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    promise.catch(() => {});
    return { promise, resolve, reject };
  };
  return {
    NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
    audio: {
      play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
      hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
      playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
      get enabled() { return true; }, get music() { return false; }, get theme() { return "formy"; },
    },
    req: [] as string[],
    calls: {} as Record<string, number>,
    gates: {} as Record<string, ReturnType<typeof gate>>,
    fail: {} as Record<string, boolean>,
    playDrag: null as unknown as ReturnType<typeof vi.fn>,
    playPick: null as unknown as ReturnType<typeof vi.fn>,
    gate(name: string) { return (this.gates[name] ??= gate()); },
    reset() { this.req = []; this.calls = {}; this.gates = {}; this.fail = {}; },
  };
});
vi.mock("../../shared/audio", () => ({ audio: h.audio, NOTES: h.NOTES }));

// levelgame.renderPlay зовёт bootWhenReady(stage), который снимает только что
// показанный index-ом «Секундочку…». Здесь мы проверяем именно ленивую загрузку
// index.ts, поэтому ожидание картинок levelgame выключаем (оно не про чанки).
vi.mock("../../shared/preload", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../shared/preload")>();
  const bootWhenReady = (): Promise<void> & { stop: () => void } => {
    const p = Promise.resolve() as Promise<void> & { stop: () => void };
    p.stop = () => {};
    return p;
  };
  return { ...actual, bootWhenReady };
});

import { unpick } from "../../shared/drag";
import { resetSeen, markSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { FORMY_DEMOS } from "./demos";
import { levels } from "./levels";
import * as realDrag from "./play-drag";
import * as realPick from "./play-pick";
import * as realThumbs from "./thumbs";
import * as realAskIcons from "./ask-icons";
import realCss from "./play.css?inline";

// Настоящий setTimeout: динамические импорты требуют реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

const PROGRESS_KEY = "ryzhik-igry:formy:progress";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}
/** Poll with fake timers and real I/O until the condition holds (cold chunk loads vary under load). */
async function until(cond: () => boolean, tries = 300): Promise<void> {
  for (let i = 0; i < tries && !cond(); i++) {
    await vi.advanceTimersByTimeAsync(20);
    await new Promise<void>((r) => realSetTimeout(r, 5));
    await microtasks();
  }
}

let root: HTMLElement;
let stop: (() => void) | undefined;
let mount: (root: HTMLElement) => () => void;

function unlock(id: string): void {
  const index = levels.findIndex((l) => l.id === id);
  const world = levels[index]!.world;
  const worldIds = levels.filter((l) => l.world === world).map((l) => l.id);
  const done = worldIds.slice(0, worldIds.indexOf(id) + 1);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((d) => [d, 1])) }));
}

const routeOf = (id: string): string => `#/formy/play/${levels.findIndex((l) => l.id === id) + 1}`;

async function start(route: string): Promise<void> {
  history.replaceState(null, "", route);
  stop = mount(root);
  await microtasks();
}

async function startLevel(id: string): Promise<void> {
  unlock(id);
  await markSeen("tips", `formy:${id}`);
  await start(routeOf(id));
}

async function gotoPlay(id: string): Promise<void> {
  unlock(id);
  await markSeen("tips", `formy:${id}`);
  history.replaceState(null, "", routeOf(id));
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await microtasks();
}

beforeEach(async () => {
  vi.resetModules();
  h.reset();
  vi.clearAllMocks();
  h.playDrag = vi.fn(realDrag.play);
  h.playPick = vi.fn(realPick.play);
  const lazy = (path: string, name: string, mod: () => unknown): void => {
    vi.doMock(path, async () => {
      const n = (h.calls[name] = (h.calls[name] ?? 0) + 1);
      h.req.push(name);
      const g = h.gates[`${name}#${n}`] ?? h.gates[name];
      if (g) await g.promise;
      if (h.fail[`${name}#${n}`] ?? h.fail[name]) throw new Error("offline");
      return mod();
    });
  };
  lazy("./play-drag", "play-drag", () => ({ ...realDrag, play: h.playDrag }));
  lazy("./play-pick", "play-pick", () => ({ ...realPick, play: h.playPick }));
  lazy("./thumbs", "thumbs", () => realThumbs);
  lazy("./play.css?inline", "css", () => ({ default: realCss }));
  vi.doMock("./ask-icons", async () => realAskIcons);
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
  history.replaceState(null, "", "#/formy/");
  root = document.body.appendChild(document.createElement("div"));
  ({ mount } = await import("./index"));
  // Прогреваем мок preload на реальных таймерах (importOriginal — настоящий I/O).
  await import("../../shared/preload");
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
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

describe("ленивая загрузка уровня: ожидание и нужные чанки", () => {
  it("drag-уровень: «Секундочку…» пока чанк едет, потом монтируется; тянет play-drag и css, не play-pick", async () => {
    h.gate("play-drag");
    await startLevel("r1");
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    expect(root.querySelector(".fm-layout")).toBeNull();
    expect(h.req).toContain("play-drag");
    expect(h.req).toContain("css");
    expect(h.req).not.toContain("play-pick");
    h.gates["play-drag"]!.resolve();
    await until(() => root.querySelector(".fm-layout") != null);
    expect(root.querySelector(".fm-layout")).not.toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
    expect(h.playDrag).toHaveBeenCalledTimes(1);
  });

  it("pick-уровень: тянет play-pick и css, не play-drag", async () => {
    h.gate("play-pick");
    await startLevel("c1");
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    expect(h.req).toContain("play-pick");
    expect(h.req).not.toContain("play-drag");
    h.gates["play-pick"]!.resolve();
    await until(() => root.querySelector(".fm-layout") != null);
    expect(h.playPick).toHaveBeenCalledTimes(1);
    expect(h.playDrag).not.toHaveBeenCalled();
  });

  it("меню: тянет только thumbs, без рендереров и play.css; картинка доезжает после чанка", async () => {
    h.gate("thumbs");
    await start("#/formy/");
    await until(() => root.querySelector(".level-card") != null);
    expect(h.req).toContain("thumbs");
    expect(h.req).not.toContain("play-drag");
    expect(h.req).not.toContain("play-pick");
    expect(h.req).not.toContain("css");
    const holder = root.querySelector<HTMLElement>(".fm-thumb")!;
    expect(holder.innerHTML).toBe("");
    h.gates["thumbs"]!.resolve();
    await until(() => holder.childElementCount > 0);
    expect(holder.childElementCount).toBeGreaterThan(0);
  });
});

describe("ленивая загрузка уровня: ошибка и «Ещё раз»", () => {
  it("ошибка загрузки показывает «Ещё раз»; повтор оживает и монтирует уровень", async () => {
    h.fail["css"] = true;
    await startLevel("r1");
    await until(() => root.querySelector(".boot[role='alert']") != null);
    expect(root.querySelector(".boot__text")?.textContent).toBe("Игра не загрузилась. Попробуй ещё раз.");
    const again = root.querySelector<HTMLButtonElement>(".boot button")!;
    expect(again.textContent).toBe("Ещё раз");
    expect(root.querySelector(".fm-layout")).toBeNull();
    h.fail["css"] = false;
    vi.mocked(h.audio.unlock).mockClear();
    vi.mocked(h.audio.play).mockClear();
    again.click();
    expect(h.audio.unlock).toHaveBeenCalled();
    expect(h.audio.play).toHaveBeenCalledWith("tap");
    await until(() => root.querySelector(".fm-layout") != null);
    expect(root.querySelector(".fm-layout")).not.toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
    expect(h.playDrag).toHaveBeenCalledTimes(1);
  });
});

describe("ленивая загрузка уровня: уход до резолва (scope.disposed)", () => {
  it("unmount до загрузки: поздний чанк не монтирует DOM, не звучит и не оставляет таймеров", async () => {
    h.gate("play-drag");
    await startLevel("r1");
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    stop!();
    stop = undefined;
    h.gates["play-drag"]!.resolve();
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
    expect(document.body.querySelector(".fm-layout")).toBeNull();
    expect(h.playDrag).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    vi.clearAllMocks();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(h.audio.play).not.toHaveBeenCalled();
    expect(h.audio.say).not.toHaveBeenCalled();
    expect(h.audio.tone).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("переключение уровня до загрузки: старый чанк не монтируется, новый уровень на экране", async () => {
    // Один общий гейт: r1 и r2 ждут один и тот же чанк play-drag.
    h.gate("play-drag");
    await startLevel("r1");
    await until(() => root.querySelector(".boot__text")?.textContent === "Секундочку…");
    const stage1 = root.querySelector<HTMLElement>(".stage")!;
    await gotoPlay("r2");
    await until(() => root.querySelector(".boot__text")?.textContent === "Секундочку…");
    expect(root.querySelector(".fm-layout")).toBeNull();
    // Чанк доезжает уже после ухода с r1: монтируется только r2.
    h.gates["play-drag"]!.resolve();
    await until(() => root.querySelector(".fm-layout") != null, 600);
    expect(root.querySelectorAll(".fm-layout")).toHaveLength(1);
    expect(root.querySelector(".boot")).toBeNull();
    // Старая сцена ушла с экрана и не получила layout от позднего чанка.
    // Без guard-а scope.disposed поздний r1 смонтировался бы в stage1.
    expect(stage1.querySelector(".fm-layout")).toBeNull();
    expect(stage1.isConnected).toBe(false);
  });
});

describe("ленивая загрузка уровня: быстрый повторный «Ещё раз» (gen)", () => {
  it("поздний резолв первой попытки не перетирает уровень, смонтированный повторной", async () => {
    h.fail["css#1"] = true;
    const g2 = h.gate("css#2");
    await startLevel("r1");
    await until(() => root.querySelector(".boot[role='alert']") != null);
    const again = root.querySelector<HTMLButtonElement>(".boot button")!;
    // Первая повторная попытка висит (css#2 ждёт), кнопка уже отсоединена.
    again.click();
    await microtasks();
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    // Быстрый ещё один клик по отсоединённой кнопке — третья попытка монтируется.
    again.click();
    await until(() => root.querySelector(".fm-layout") != null);
    const layout = root.querySelector(".fm-layout")!;
    expect(h.playDrag).toHaveBeenCalledTimes(1);
    // Поздний резолв второй попытки не должен перетереть свежий уровень.
    g2.resolve();
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
    expect(root.querySelectorAll(".fm-layout")).toHaveLength(1);
    expect(root.querySelector(".fm-layout")).toBe(layout);
    expect(h.playDrag).toHaveBeenCalledTimes(1);
  });
});
