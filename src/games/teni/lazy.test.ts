/**
 * «Тени»: ленивая загрузка уровня. Пока картинки едут — «Секундочку…», при
 * ошибке — «Ещё раз» (повтор оживает), уход/переключение до резолва гасит
 * поздний чанк (scope.disposed), быстрый повторный «Ещё раз» не даёт старому
 * промису перетереть новый уровень (gen). loadShapesFor получает ровно id
 * уровня (не все пакеты сразу): уровень с животными — только animals,
 * уровень с предметами OBJECTS — ни одного пакета.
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
    audio: {
      play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
      hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
      playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
      get enabled() { return true; }, get music() { return false; }, get theme() { return "teni"; },
    },
    gates: {} as Record<string, ReturnType<typeof gate>>,
    fail: {} as Record<string, boolean>,
    ids: [] as string[][],
    loaderCalls: 0,
    playTeni: null as unknown as ReturnType<typeof vi.fn>,
    gate(name: string) { return (this.gates[name] ??= gate()); },
    reset() { this.gates = {}; this.fail = {}; this.ids = []; this.loaderCalls = 0; },
  };
});
vi.mock("../../shared/audio", () => ({ audio: h.audio }));

// levelgame.renderPlay зовёт bootWhenReady(stage) и снимает «Секундочку…»
// index-а. Проверяем ленивую загрузку index.ts — ожидание картинок levelgame
// выключаем (оно не про пакеты картинок).
vi.mock("../../shared/preload", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../shared/preload")>();
  const bootWhenReady = (): Promise<void> & { stop: () => void } => {
    const p = Promise.resolve() as Promise<void> & { stop: () => void };
    p.stop = () => {};
    return p;
  };
  return { ...actual, bootWhenReady };
});

vi.mock("./shape-loader", () => ({
  loadShapesFor: (ids: readonly string[]): Promise<void> => {
    const n = (h.loaderCalls += 1);
    h.ids.push([...ids]);
    if (h.fail[`loader#${n}`] ?? h.fail["loader"]) return Promise.reject(new Error("offline"));
    const g = h.gates[`loader#${n}`] ?? h.gates["loader"];
    return g ? g.promise : Promise.resolve();
  },
}));

import { unpick } from "../../shared/drag";
import { resetSeen, markSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { levels, roundsOf, specOf, type TeniLevel } from "./levels";
import { SHAPE_GROUP } from "./shape-meta";
import type { ShapeGroup } from "./shapes-lib";
import * as realPlay from "./play";
import * as realArt from "./art";
import realCss from "./play.css?inline";
import "./shapes";

const PROGRESS_KEY = "ryzhik-igry:teni:progress";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}
async function until(cond: () => boolean, tries = 300): Promise<void> {
  for (let i = 0; i < tries && !cond(); i++) await vi.advanceTimersByTimeAsync(20);
}

let root: HTMLElement;
let stop: (() => void) | undefined;
let mount: (root: HTMLElement) => () => void;

function unlock(id: string): void {
  const index = levels.findIndex((l) => l.id === id);
  const done = levels.slice(0, index).map((l) => l.id);
  if (done.length) localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((d) => [d, 1])) }));
}

const routeOf = (id: string): string => `#/teni/play/${levels.findIndex((l) => l.id === id) + 1}`;
const levelIds = (level: TeniLevel): string[] =>
  roundsOf(level).flatMap((r) => [...r.items, ...(r.decoys ?? []), ...(r.extra ?? [])].map((s) => specOf(s).id));
const groupsOf = (ids: readonly string[]): Set<ShapeGroup> => {
  const out = new Set<ShapeGroup>();
  for (const key of ids) {
    const base = key.endsWith("@s") ? key.slice(0, -2) : key;
    const g = SHAPE_GROUP[base];
    if (g) out.add(g);
  }
  return out;
};

async function startLevel(id: string): Promise<void> {
  unlock(id);
  await markSeen("tips", `teni:${id}`);
  history.replaceState(null, "", routeOf(id));
  stop = mount(root);
  await microtasks();
}

async function gotoPlay(id: string): Promise<void> {
  unlock(id);
  await markSeen("tips", `teni:${id}`);
  history.replaceState(null, "", routeOf(id));
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await microtasks();
}

beforeEach(async () => {
  vi.resetModules();
  h.reset();
  vi.clearAllMocks();
  h.playTeni = vi.fn(realPlay.playTeni);
  vi.doMock("./play", async () => ({ ...realPlay, playTeni: h.playTeni }));
  vi.doMock("./play.css?inline", async () => ({ default: realCss }));
  vi.doMock("./art", async () => realArt);
  localStorage.clear();
  await resetSeen();
  await markSeen("tips", "tutorial:teni");
  await markSeen("tips", "hint-lamp");
  await markSeen("tips", "task-navigation");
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
  history.replaceState(null, "", "#/teni/");
  root = document.body.appendChild(document.createElement("div"));
  ({ mount } = await import("./index"));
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

describe("ленивая загрузка: ожидание и только нужные картинки", () => {
  it("«Секундочку…» пока картинки едут; loadShapesFor получает ровно id уровня (только animals)", async () => {
    h.gate("loader");
    await startLevel("t16");
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    expect(root.querySelector(".tn-board")).toBeNull();
    const asked = new Set(h.ids.flat());
    expect(asked).toEqual(new Set(levelIds(levels.find((l) => l.id === "t16")!)));
    expect(groupsOf([...asked])).toEqual(new Set<ShapeGroup>(["animals"]));
    h.gates["loader"]!.resolve();
    await until(() => root.querySelector(".tn-board") != null);
    expect(root.querySelector(".tn-board")).not.toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
    expect(h.playTeni).toHaveBeenCalledTimes(1);
  });

  it("уровень с предметами OBJECTS не требует ни одного пакета", async () => {
    await startLevel("t1");
    await until(() => root.querySelector(".tn-board") != null);
    const asked = new Set(h.ids.flat());
    expect(asked).toEqual(new Set(["apple", "star"]));
    expect(groupsOf([...asked]).size).toBe(0);
    expect(h.playTeni).toHaveBeenCalledTimes(1);
  });
});

describe("ленивая загрузка: ошибка и «Ещё раз»", () => {
  it("ошибка загрузки картинок показывает «Ещё раз»; повтор оживает и монтирует уровень", async () => {
    h.fail["loader"] = true;
    await startLevel("t1");
    await until(() => root.querySelector(".boot[role='alert']") != null);
    expect(root.querySelector(".boot__text")?.textContent).toBe("Картинки не загрузились. Попробуй ещё раз.");
    const again = root.querySelector<HTMLButtonElement>(".boot button")!;
    expect(again.textContent).toBe("Ещё раз");
    expect(root.querySelector(".tn-board")).toBeNull();
    h.fail["loader"] = false;
    vi.mocked(h.audio.unlock).mockClear();
    vi.mocked(h.audio.play).mockClear();
    again.click();
    expect(h.audio.unlock).toHaveBeenCalled();
    expect(h.audio.play).toHaveBeenCalledWith("tap");
    await until(() => root.querySelector(".tn-board") != null);
    expect(root.querySelector(".tn-board")).not.toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
    expect(h.playTeni).toHaveBeenCalledTimes(1);
  });
});

describe("ленивая загрузка: уход до резолва (scope.disposed)", () => {
  it("unmount до загрузки: поздний чанк не монтирует доску, не звучит и не оставляет таймеров", async () => {
    h.gate("loader");
    await startLevel("t1");
    const stage = root.querySelector<HTMLElement>(".stage")!;
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    stop!();
    stop = undefined;
    h.gates["loader"]!.resolve();
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
    expect(stage.querySelector(".tn-board")).toBeNull();
    expect(document.body.querySelector(".tn-board")).toBeNull();
    expect(h.playTeni).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    vi.clearAllMocks();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(h.audio.play).not.toHaveBeenCalled();
    expect(h.audio.say).not.toHaveBeenCalled();
    expect(h.audio.tone).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("переключение уровня до загрузки: старый чанк не монтируется, новый уровень на экране", async () => {
    h.gate("loader");
    await startLevel("t1");
    const stage1 = root.querySelector<HTMLElement>(".stage")!;
    await gotoPlay("t2");
    expect(root.querySelector(".tn-board")).toBeNull();
    h.gates["loader"]!.resolve();
    await until(() => root.querySelector(".tn-board") != null);
    expect(root.querySelectorAll(".tn-board")).toHaveLength(1);
    // Старая сцена ушла с экрана и не получила доску от позднего чанка.
    expect(stage1.querySelector(".tn-board")).toBeNull();
    expect(stage1.isConnected).toBe(false);
  });
});

describe("ленивая загрузка: быстрый повторный «Ещё раз» (gen)", () => {
  it("поздний резолв первой попытки не перетирает уровень, смонтированный повторной", async () => {
    h.fail["loader#1"] = true;
    const g2 = h.gate("loader#2");
    await startLevel("t1");
    await until(() => root.querySelector(".boot[role='alert']") != null);
    const again = root.querySelector<HTMLButtonElement>(".boot button")!;
    again.click();
    await microtasks();
    expect(root.querySelector(".boot__text")?.textContent).toBe("Секундочку…");
    again.click();
    await until(() => root.querySelector(".tn-board") != null);
    const board = root.querySelector(".tn-board")!;
    expect(h.playTeni).toHaveBeenCalledTimes(1);
    g2.resolve();
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
    expect(root.querySelectorAll(".tn-board")).toHaveLength(1);
    expect(root.querySelector(".tn-board")).toBe(board);
    expect(h.playTeni).toHaveBeenCalledTimes(1);
  });
});
