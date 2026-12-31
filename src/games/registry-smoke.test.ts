/**
 * Release safety net: open every game, its level list and the first level,
 * then leave for home. Nothing may throw, log console.error, or keep running.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function pause() {};
    HTMLMediaElement.prototype.load = function load() {};
  }
});

vi.mock("../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    readLocal: vi.fn(() => false),
    playObject: vi.fn(),
    setEnabled: vi.fn(),
    setMusic: vi.fn(),
    leave: vi.fn(),
    get enabled() {
      return true;
    },
    get music() {
      return false;
    },
  },
}));

import { audio } from "../shared/audio";
import { games } from "./registry";

function fakeCtx(): CanvasRenderingContext2D {
  const target: Record<string, unknown> = { measureText: () => ({ width: 10 }) };
  return new Proxy(target, {
    get: (t, prop) => (prop in t ? t[prop as string] : () => undefined),
    set: (t, prop, value) => {
      t[prop as string] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

type RafRec = { id: number; fired: boolean; cancelled: boolean };
let rafs: RafRec[] = [];
let errors: string[] = [];
let pendingTimers = new Set<number>();
let liveListeners: Array<{ target: EventTarget; type: string; listener: EventListenerOrEventListenerObject }> = [];

const rawTimeout = globalThis.setTimeout.bind(globalThis);
const rawClearTimeout = globalThis.clearTimeout.bind(globalThis);
const rawInterval = globalThis.setInterval.bind(globalThis);
const rawClearInterval = globalThis.clearInterval.bind(globalThis);
const rawAdd = EventTarget.prototype.addEventListener;
const rawRemove = EventTarget.prototype.removeEventListener;

async function until(ok: () => boolean, label: string, ms = 4000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < ms) {
    if (ok()) return;
    await new Promise((resolve) => rawTimeout(resolve, 20));
  }
  throw new Error(`не дождались: ${label}`);
}

function go(hash: string): void {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

function painted(root: HTMLElement): boolean {
  const text = root.textContent ?? "";
  return root.childElementCount > 0 && !text.includes("Секундочку") && !text.includes("Загружаем");
}

beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    errors.push(args.map(String).join(" "));
  });
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
    onchange: null,
  }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => fakeCtx());
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  // jsdom has no SVG path length; «Буквы» measures the tracing line on the first level.
  const svgProto = SVGElement.prototype as SVGElement & { getTotalLength?: () => number; getPointAtLength?: (at: number) => DOMPoint };
  svgProto.getTotalLength = () => 40;
  svgProto.getPointAtLength = (at: number) => ({ x: at, y: 0 }) as DOMPoint;

  rafs = [];
  let nextRaf = 1;
  // Do not run frames here: a game loop would schedule the next frame forever
  // and starve the timers this smoke test uses to wait for the screen.
  vi.stubGlobal("requestAnimationFrame", (_fn: FrameRequestCallback) => {
    const rec: RafRec = { id: nextRaf++, fired: false, cancelled: false };
    rafs.push(rec);
    return rec.id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    const rec = rafs.find((item) => item.id === id);
    if (rec && !rec.fired) rec.cancelled = true;
  });

  pendingTimers = new Set();
  vi.stubGlobal("setTimeout", ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
    const id = rawTimeout(() => {
      pendingTimers.delete(id as unknown as number);
      if (typeof fn === "function") fn(...args);
    }, ms) as unknown as number;
    pendingTimers.add(id);
    return id;
  }) as typeof setTimeout);
  vi.stubGlobal("clearTimeout", ((id?: number) => {
    if (id !== undefined) pendingTimers.delete(id);
    rawClearTimeout(id);
  }) as typeof clearTimeout);
  vi.stubGlobal("setInterval", ((fn: TimerHandler, ms?: number, ...args: unknown[]) => {
    const id = rawInterval(fn as TimerHandler, ms, ...args) as unknown as number;
    pendingTimers.add(id);
    return id;
  }) as typeof setInterval);
  vi.stubGlobal("clearInterval", ((id?: number) => {
    if (id !== undefined) pendingTimers.delete(id);
    rawClearInterval(id);
  }) as typeof clearInterval);

  liveListeners = [];
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (listener && (this === window || this === document)) liveListeners.push({ target: this, type, listener });
    return rawAdd.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    liveListeners = liveListeners.filter((item) => !(item.target === this && item.type === type && item.listener === listener));
    return rawRemove.call(this, type, listener, options);
  };

  localStorage.clear();
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  EventTarget.prototype.addEventListener = rawAdd;
  EventTarget.prototype.removeEventListener = rawRemove;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

type Step = { list: string; play: string };

function stepsFor(id: string): Step {
  switch (id) {
    case "professii":
      return { list: "#/professii/levels", play: "#/professii/play/1" };
    case "sliyanie":
      return { list: "#/sliyanie/levels", play: "#/sliyanie/play/1" };
    case "tajnaya-kartinka":
      return { list: "#/tajnaya-kartinka/levels", play: "#/tajnaya-kartinka/game/ryzhik-stoit" };
    case "raskraska":
      return { list: "#/raskraska/albums", play: "#/raskraska/picture/ryzhik_stoit" };
    case "zima":
      return { list: "#/zima/", play: "#/zima/build" };
    case "domik":
      return { list: "#/domik/", play: "#/domik/dom" };
    case "kuhnya":
    case "tapni":
    case "stikery":
      return { list: `#/${id}/`, play: `#/${id}/` };
    default:
      return { list: `#/${id}/`, play: `#/${id}/play/1` };
  }
}

describe("registry smoke", () => {
  for (const game of games) {
    it(`${game.id}: список, первый уровень и уход домой`, async () => {
      const loaded = await game.load();
      expect(typeof loaded.mount).toBe("function");

      const root = document.createElement("div");
      document.body.append(root);
      const step = stepsFor(game.id);
      history.replaceState(null, "", `#/${game.id}/`);
      const stop = loaded.mount(root);
      await until(() => painted(root), `${game.id} открылась`);

      if (step.list !== `#/${game.id}/`) {
        go(step.list);
        await until(() => painted(root), `${game.id} список`);
      }

      go(step.play);
      await until(() => painted(root), `${game.id} первый уровень`);

      const timersBeforeLeave = new Set(pendingTimers);
      stop();
      audio.leave();
      history.replaceState(null, "", "#/");
      root.remove();

      for (let i = 0; i < 20; i++) await Promise.resolve();
      const rafAfter = rafs.length;
      await new Promise((resolve) => rawTimeout(resolve, 30));
      expect(rafs.length, `${game.id}: кадры после ухода`).toBe(rafAfter);

      const leakedTimers = [...timersBeforeLeave].filter((id) => pendingTimers.has(id));
      expect(leakedTimers, `${game.id}: таймеры после ухода`).toEqual([]);

      // jsdom itself adds mouseover/mouseout for :hover. Those are not the game.
      const gameListeners = liveListeners.filter((item) => item.type !== "mouseover" && item.type !== "mouseout");
      expect(
        gameListeners.map((item) => item.type),
        `${game.id}: слушатели после ухода`,
      ).toEqual([]);

      vi.mocked(audio.play).mockClear();
      vi.mocked(audio.say).mockClear();
      vi.mocked(audio.playObject).mockClear();
      await new Promise((resolve) => rawTimeout(resolve, 40));
      expect(audio.play, `${game.id}: звук после ухода`).not.toHaveBeenCalled();
      expect(audio.say, `${game.id}: голос после ухода`).not.toHaveBeenCalled();
      expect(audio.playObject, `${game.id}: звук предмета после ухода`).not.toHaveBeenCalled();

      expect(errors, `${game.id}: console.error`).toEqual([]);
    });
  }

  it("колыбельные открываются из раскраски и закрываются", async () => {
    const game = games.find((item) => item.id === "raskraska")!;
    const loaded = await game.load();
    const root = document.createElement("div");
    document.body.append(root);
    history.replaceState(null, "", "#/raskraska/lullabies");
    const stop = loaded.mount(root);
    await until(() => painted(root), "колыбельные");
    stop();
    audio.leave();
    root.remove();
    expect(errors).toEqual([]);
  });
});
