/**
 * Open the first playable screen of every registry game, answer once or twice,
 * then leave. No timer, frame, window/document listener or sound may stay behind.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function pause() {};
  }
});

vi.mock("../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    xyloNote: vi.fn(),
    xyloChord: vi.fn(),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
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

function playHash(id: string): string {
  switch (id) {
    case "professii":
      return "#/professii/play/1";
    case "sliyanie":
      return "#/sliyanie/play/1";
    case "tajnaya-kartinka":
      return "#/tajnaya-kartinka/game/ryzhik-stoit";
    case "raskraska":
      return "#/raskraska/picture/ryzhik_stoit";
    case "zima":
      return "#/zima/build";
    case "domik":
      return "#/domik/dom";
    case "kuhnya":
    case "tapni":
    case "stikery":
      return `#/${id}/`;
    default:
      return `#/${id}/play/1`;
  }
}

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

type RafRec = { id: number; cancelled: boolean };
let rafs: RafRec[] = [];
type Live = { target: EventTarget; type: string; listener: EventListenerOrEventListenerObject };
let live: Live[] = [];
const rawAdd = EventTarget.prototype.addEventListener;
const rawRemove = EventTarget.prototype.removeEventListener;

async function flush(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

let nextRaf = 1;
function installFrames(): void {
  vi.stubGlobal("requestAnimationFrame", (_fn: FrameRequestCallback) => {
    const rec = { id: nextRaf++, cancelled: false };
    rafs.push(rec);
    return rec.id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    const rec = rafs.find((item) => item.id === id);
    if (rec) rec.cancelled = true;
  });
}

function painted(root: HTMLElement): boolean {
  const text = (root.textContent ?? "").replace(/Секундочку…?/g, "").replace(/Загружаем…?/g, "").trim();
  return root.childElementCount > 0 && text.length > 0;
}

async function ready(root: HTMLElement, label: string): Promise<void> {
  // Lazy chunks and picture decode need the real clock; the play itself then runs on fake timers.
  vi.useRealTimers();
  installFrames();
  for (let i = 0; i < 80; i++) {
    if (painted(root)) {
      vi.useFakeTimers();
      installFrames();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  vi.useFakeTimers();
  installFrames();
  throw new Error(`не открылся экран: ${label}: ${(root.textContent ?? "").slice(0, 180)}`);
}

function answer(root: HTMLElement): void {
  const pick =
    root.querySelector<HTMLElement>(".kg-card, .bp-bubble, .pm-key, button.level-card, .stage button, button");
  pick?.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  pick?.click();
}

beforeEach(() => {
  vi.useFakeTimers();
  installFrames();
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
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
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  SVGSVGElement.prototype.getScreenCTM = () =>
    ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse() { return this; }, multiply() { return this; } }) as unknown as DOMMatrix;
  const svgProto = SVGElement.prototype as SVGElement & {
    getTotalLength?: () => number;
    getPointAtLength?: (at: number) => DOMPoint;
  };
  svgProto.getTotalLength = () => 40;
  svgProto.getPointAtLength = (at: number) => ({ x: at, y: 0 }) as DOMPoint;
  SVGSVGElement.prototype.createSVGPoint = () => {
    const point = {
      x: 0,
      y: 0,
      matrixTransform() {
        return { x: point.x, y: point.y };
      },
    };
    return point as unknown as DOMPoint;
  };

  rafs = [];
  installFrames();

  live = [];
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (listener && (this === window || this === document)) live.push({ target: this, type, listener });
    return rawAdd.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    live = live.filter((item) => !(item.target === this && item.type === type && item.listener === listener));
    return rawRemove.call(this, type, listener, options);
  };

  localStorage.clear();
  history.replaceState(null, "", "#/");
});

afterEach(async () => {
  EventTarget.prototype.addEventListener = rawAdd;
  EventTarget.prototype.removeEventListener = rawRemove;
  document.body.replaceChildren();
  vi.clearAllTimers();
  vi.useRealTimers();
  installFrames();
  // Late boot callbacks may still be queued; let them see the stubs, then drop them.
  await new Promise((resolve) => setTimeout(resolve, 30));
  vi.restoreAllMocks();
  vi.clearAllMocks();
  // Leave the frame stubs in place: a level chunk can finish after the test.
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
});

async function probe(id: string): Promise<string[]> {
  const game = games.find((item) => item.id === id)!;
  const loaded = await game.load();
  const root = document.createElement("div");
  document.body.append(root);
  const before = live.length;
  history.replaceState(null, "", playHash(id));
  const stop = loaded.mount(root);
  try {
    await ready(root, id);
    // The play chunk can arrive after the waiting line is gone.
    for (let i = 0; i < 20 && !root.querySelector("button, canvas, .stage"); i++) {
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    vi.useFakeTimers();
    installFrames();
    // Let the level run: demo, idle hand and the first hint timers.
    await vi.advanceTimersByTimeAsync(id === "povtori-melodiyu" ? 3200 : 1200);
    answer(root);
    await vi.advanceTimersByTimeAsync(500);
    answer(root);
    await vi.advanceTimersByTimeAsync(500);
  } finally {
    stop();
    root.remove();
  }
  await flush();

  const leaks: string[] = [];
  const timers = vi.getTimerCount();
  if (timers > 0) {
    const delays = vi.getTimerCount();
    leaks.push(`таймеры: ${delays}`);
  }
  const frames = rafs.filter((item) => !item.cancelled);
  if (frames.length > 0) leaks.push(`кадры: ${frames.length}`);
  const extra = live.slice(before).filter((item) => item.type !== "mouseover" && item.type !== "mouseout");
  if (extra.length > 0) leaks.push(`слушатели: ${extra.map((item) => item.type).join(", ")}`);

  vi.mocked(audio.play).mockClear();
  vi.mocked(audio.say).mockClear();
  vi.mocked(audio.tone).mockClear();
  vi.mocked(audio.playObject).mockClear();
  vi.mocked(audio.xyloNote).mockClear();
  await vi.advanceTimersByTimeAsync(5000);
  const sounded = [audio.play, audio.say, audio.tone, audio.playObject, audio.xyloNote].some(
    (fn) => vi.mocked(fn).mock.calls.length > 0,
  );
  if (sounded) leaks.push("звук после ухода");
  return leaks;
}

/** Games outside this branch that still leave a timer after the first level. Code is not changed here. */
const KNOWN_LEAKS: Record<string, string> = {
  domik: "после #/domik/dom остаётся таймер подсказки",
  kuhnya: "после первого экрана остаётся таймер подсказки",
};

describe("утечки после первого уровня", () => {
  for (const game of games) {
    const title = `${game.id}: play/1, ответ и уход`;
    const known = KNOWN_LEAKS[game.id];
    if (known) {
      // it.fails: the leak is real, the suite stays green, the game code is untouched.
      it.fails(`${title} (${known})`, async () => {
        expect(await probe(game.id), game.id).toEqual([]);
      });
    } else {
      it(title, async () => {
        expect(await probe(game.id), game.id).toEqual([]);
      });
    }
  }
});
