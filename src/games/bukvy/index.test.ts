/**
 * «Цифры и буквы»: обёртка lazyPlay в index.ts — индикатор загрузки, монтирование
 * всех путей (trace цифра/буква, skolko, quiz), поздний чанк после ухода/переключения,
 * восстановление при ошибке загрузки, уборка stop и стилей.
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
    let reject!: (e: unknown) => void;
    const promise = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    // Сам gate не должен всплывать как unhandled rejection: его отказ обрабатывает
    // фабрика модуля, а отказ импорта — обработчик ошибки в lazyPlay.
    promise.catch(() => {});
    return { promise, resolve, reject };
  };
  return {
    NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
    things: Array.from({ length: 9 }, (_, i) => ({ art: `<svg></svg>`, voice: `v${i}`, text: `t${i}` })),
    audio: {
      play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
      hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
      playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
      get enabled() { return true; }, get music() { return false; }, get theme() { return "bukvy"; },
    },
    gates: { trace: gate(), skolko: gate(), quiz: gate() },
    requested: { trace: false, skolko: false, quiz: false },
    tracePlay: vi.fn(), skolkoPlay: vi.fn(), quizPlay: vi.fn(),
    stopTrace: vi.fn(), stopSkolko: vi.fn(), stopQuiz: vi.fn(),
    reset() {
      this.gates = { trace: gate(), skolko: gate(), quiz: gate() };
      this.requested = { trace: false, skolko: false, quiz: false };
    },
  };
});

vi.mock("../../shared/audio", () => ({ audio: h.audio, NOTES: h.NOTES }));
// counting и CSS мокаются: весь путь загрузки контролируется гейтами и не зависит
// от реального I/O загрузчика модулей под фейковыми таймерами.
vi.mock("./counting", () => ({ things: h.things }));
vi.mock("../risovalka/style.css?inline", () => ({ default: "/* risovalka */" }));
vi.mock("../skolko/style.css?inline", () => ({ default: "/* skolko */" }));

import { resetSeen, markSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { allLevels } from "./all";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** Двигает фейковые таймеры и прокручивает реальные макрозадачи загрузчика модулей. */
async function until(cond: () => boolean, tries = 120, ms = 10): Promise<void> {
  for (let i = 0; i < tries && !cond(); i++) await vi.advanceTimersByTimeAsync(ms);
}

let root: HTMLElement;
let stop: (() => void) | undefined;
let mount: (root: HTMLElement) => () => void;

async function gotoPlay(id: string): Promise<void> {
  const index = allLevels.findIndex((l) => l.id === id);
  history.replaceState(null, "", `#/bukvy/play/${index + 1}`);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await microtasks();
}

const stage = (): HTMLElement | null => root.querySelector<HTMLElement>(".stage");

beforeEach(async () => {
  vi.resetModules();
  h.reset();
  vi.clearAllMocks();
  h.tracePlay.mockReturnValue(h.stopTrace);
  h.skolkoPlay.mockReturnValue(h.stopSkolko);
  h.quizPlay.mockReturnValue(h.stopQuiz);
  // doMock (не hoisted vi.mock): фабрика перезапускается каждый тест после
  // resetModules и ждёт свежий гейт — иначе чанк закэшировался бы навсегда.
  vi.doMock("../risovalka/trace", async () => {
    h.requested.trace = true;
    await h.gates.trace.promise;
    return { play: h.tracePlay, thumbArt: () => `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"></svg>` };
  });
  vi.doMock("../skolko/play", async () => {
    h.requested.skolko = true;
    await h.gates.skolko.promise;
    return { playSkolko: h.skolkoPlay, skolkoThumb: () => document.createElement("span"), numberButtonSvg: () => "" };
  });
  vi.doMock("./quiz-play", async () => {
    h.requested.quiz = true;
    await h.gates.quiz.promise;
    return { playQuiz: h.quizPlay };
  });
  localStorage.clear();
  await resetSeen();
  await markSeen("tips", "tutorial:bukvy");
  await markSeen("tips", "hint-lamp");
  await markSeen("tips", "task-navigation");
  await markSeen("tips", "bukvy:b1");
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  history.replaceState(null, "", "#/bukvy/");
  root = document.body.appendChild(document.createElement("div"));
  ({ mount } = await import("./index"));
  stop = mount(root);
  await microtasks();
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  document.head.querySelectorAll("#screen-style").forEach((n) => n.remove());
  clearTips();
  localStorage.clear();
  history.replaceState(null, "", "#/");
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("lazyPlay: загрузка и монтирование", () => {
  it("меню рисует карточки и не запрашивает play-модули", async () => {
    await until(() => root.querySelectorAll(".level-card").length > 0);
    expect(root.querySelectorAll(".level-card").length).toBeGreaterThan(0);
    expect(h.requested).toEqual({ trace: false, skolko: false, quiz: false });
    expect(h.tracePlay).not.toHaveBeenCalled();
    expect(h.skolkoPlay).not.toHaveBeenCalled();
    expect(h.quizPlay).not.toHaveBeenCalled();
  });

  it("trace цифра: индикатор «Секундочку…», затем монтирование с things и голосом", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    expect(h.tracePlay).not.toHaveBeenCalled();
    await until(() => stage()?.querySelector(".boot") != null);
    const boot = stage()!.querySelector(".boot")!;
    expect(boot.getAttribute("role")).toBe("status");
    expect(boot.getAttribute("aria-live")).toBe("polite");
    expect(boot.textContent).toContain("Секундочку");
    h.gates.trace.resolve();
    await until(() => h.tracePlay.mock.calls.length > 0);
    expect(h.tracePlay).toHaveBeenCalledTimes(1);
    const [st, level, index, api, opts] = h.tracePlay.mock.calls[0]!;
    expect(st).toBe(stage());
    expect(level.id).toBe("d1");
    expect(index).toBe(0);
    expect(api.win).toBeTypeOf("function");
    expect(opts.things).toBe(h.things);
    expect(opts.letterName("б")).toBe("бэ");
    expect(opts.sayName).toBeTypeOf("function");
    expect(stage()!.querySelector(".boot")).toBeNull();
    expect(document.querySelectorAll("#screen-style")).toHaveLength(1);
  });

  it("trace буква: тот же путь trace с letterName", async () => {
    await gotoPlay("b1");
    await until(() => h.requested.trace);
    h.gates.trace.resolve();
    await until(() => h.tracePlay.mock.calls.length > 0);
    expect(h.tracePlay).toHaveBeenCalledTimes(1);
    const [, level, , , opts] = h.tracePlay.mock.calls[0]!;
    expect(level.id).toBe("b1");
    expect(level.letter).toBe("А");
    expect(opts.letterName("а")).toBe("а");
  });

  it("быстрая загрузка (<180 мс): индикатор не появляется вовсе", async () => {
    await gotoPlay("d1");
    await microtasks();
    h.gates.trace.resolve();
    // Меньше 180 мс фейкового времени, но достаточно макрозадач для загрузки.
    for (let i = 0; i < 150 && h.tracePlay.mock.calls.length === 0; i++) await vi.advanceTimersByTimeAsync(1);
    expect(h.tracePlay).toHaveBeenCalledTimes(1);
    expect(stage()!.querySelector(".boot")).toBeNull();
    await vi.advanceTimersByTimeAsync(180);
    expect(stage()!.querySelector(".boot")).toBeNull();
  });

  it("skolko: монтируется playSkolko, а не trace/quiz", async () => {
    await gotoPlay("sc1");
    await until(() => h.requested.skolko);
    expect(h.requested.trace).toBe(false);
    h.gates.skolko.resolve();
    await until(() => h.skolkoPlay.mock.calls.length > 0);
    expect(h.skolkoPlay).toHaveBeenCalledTimes(1);
    const [st, level, api] = h.skolkoPlay.mock.calls[0]!;
    expect(st).toBe(stage());
    expect(level.id).toBe("sc1");
    expect(api.win).toBeTypeOf("function");
    expect(h.tracePlay).not.toHaveBeenCalled();
    expect(h.quizPlay).not.toHaveBeenCalled();
  });

  it("quiz: «Азбука» и «На какую букву?» обе идут через playQuiz", async () => {
    await gotoPlay("az1");
    await until(() => h.requested.quiz);
    h.gates.quiz.resolve();
    await until(() => h.quizPlay.mock.calls.length > 0);
    expect(h.quizPlay).toHaveBeenCalledTimes(1);
    expect(h.quizPlay.mock.calls[0]![1].id).toBe("az1");
    await gotoPlay("fl1");
    await until(() => h.quizPlay.mock.calls.length > 1);
    expect(h.quizPlay).toHaveBeenCalledTimes(2);
    expect(h.quizPlay.mock.calls[1]![1].id).toBe("fl1");
  });
});

describe("lazyPlay: поздний чанк и переключение", () => {
  it("уход до загрузки: чанк ничего не монтирует, индикатор убран, таймеров нет", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    await until(() => stage()?.querySelector(".boot") != null);
    const old = stage()!;
    stop!();
    stop = undefined;
    h.gates.trace.resolve();
    await until(() => false, 30);
    expect(h.tracePlay).not.toHaveBeenCalled();
    expect(old.querySelector(".boot")).toBeNull();
    expect(document.querySelector(".boot")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("быстрое переключение уровня: старый чанк не монтируется в старый stage", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    const old = stage()!;
    await gotoPlay("sc1");
    await until(() => h.requested.skolko);
    h.gates.trace.resolve();
    await until(() => false, 30);
    expect(h.tracePlay).not.toHaveBeenCalled();
    expect(old.querySelector(".boot")).toBeNull();
    expect(old.children.length).toBe(0);
    h.gates.skolko.resolve();
    await until(() => h.skolkoPlay.mock.calls.length > 0);
    expect(h.skolkoPlay).toHaveBeenCalledTimes(1);
    expect(h.skolkoPlay.mock.calls[0]![0]).not.toBe(old);
    expect(h.skolkoPlay.mock.calls[0]![0]).toBe(stage());
  });

  it("уход после монтирования вызывает stop игрока", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    h.gates.trace.resolve();
    await until(() => h.tracePlay.mock.calls.length > 0);
    stop!();
    stop = undefined;
    expect(h.stopTrace).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("один #screen-style на циклы открытия/закрытия разных режимов", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    h.gates.trace.resolve();
    await until(() => h.tracePlay.mock.calls.length > 0);
    await gotoPlay("sc1");
    await until(() => h.requested.skolko);
    h.gates.skolko.resolve();
    await until(() => h.skolkoPlay.mock.calls.length > 0);
    expect(document.querySelectorAll("#screen-style")).toHaveLength(1);
  });
});

describe("lazyPlay: ошибка загрузки", () => {
  it("чанк не загрузился: возврат к спис уровней без зависания", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    h.gates.trace.reject(new Error("offline"));
    await until(() => window.location.hash === "#/bukvy/");
    expect(window.location.hash).toBe("#/bukvy/");
    expect(root.querySelector(".level-grid")).not.toBeNull();
    expect(document.querySelector(".boot")).toBeNull();
    expect(h.tracePlay).not.toHaveBeenCalled();
  });

  it("чанк не загрузился после ухода: навигации нет, экран не трогаем", async () => {
    await gotoPlay("d1");
    await until(() => h.requested.trace);
    stop!();
    stop = undefined;
    h.gates.trace.reject(new Error("offline"));
    await until(() => false, 30);
    expect(window.location.hash).toBe("#/bukvy/play/1");
    expect(root.querySelector(".level-grid")).toBeNull();
    expect(document.querySelector(".boot")).toBeNull();
  });
});
