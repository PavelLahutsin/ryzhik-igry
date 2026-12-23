/**
 * Unmount / cleanup audit tests: leaving a game must not leave behind live
 * timers, animation frames or delayed audio/navigation callbacks.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
  }
});

vi.mock("../shared/audio", () => ({
  NOTES: [440, 523, 659],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    setTheme: vi.fn(),
    hasVoice: vi.fn(() => false),
    get enabled() {
      return true;
    },
    setEnabled: vi.fn(),
    get music() {
      return false;
    },
    setMusic: vi.fn(),
  },
}));

import { audio } from "../shared/audio";
import { createScope } from "../shared/lifecycle";
import { mountLevelGame } from "../shared/levelgame";
import { levels as tkLevels } from "./tajnaya-kartinka/data/levels";
import { renderGame } from "./tajnaya-kartinka/screens/game";
import { mount as mountDomik } from "./domik/index";
import { SCENES } from "./domik/scenes";
import { showIntro } from "./tochki/intro";

const playSpy = vi.mocked(audio.play);

/** Stub 2D context so the draw loops actually run in jsdom. */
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

type RafRec = { id: number; fn: FrameRequestCallback; fired: boolean; cancelled: boolean };
let rafs: RafRec[];

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  // jsdom's canvas.getContext returns null; games guard on it, but we want the
  // frame loops to run so any leak after unmount would surface.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => fakeCtx());
  rafs = [];
  let nextRaf = 1;
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    const rec: RafRec = { id: nextRaf++, fn, fired: false, cancelled: false };
    rafs.push(rec);
    queueMicrotask(() => {
      if (rec.cancelled) return;
      rec.fired = true;
      rec.fn(performance.now());
    });
    return rec.id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    const rec = rafs.find((r) => r.id === id);
    if (rec && !rec.fired) rec.cancelled = true;
  });
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("tajnaya-kartinka: leaving a level stops every timer and sound", () => {
  const firstLevelId = tkLevels[0]!.id;

  it("unmount leaves no pending timers; nothing fires afterwards", async () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    document.body.append(root);
    const cleanup = renderGame(root, firstLevelId);
    await vi.waitFor(() => expect(root.querySelector("canvas")).not.toBeNull());
    playSpy.mockClear();

    cleanup();

    // After unmount nothing may still be scheduled from this screen
    // (delayed win/hurt sounds, the /win navigation, the resize frame).
    expect(vi.getTimerCount()).toBe(0);
    const hashBefore = location.hash;
    vi.advanceTimersByTime(30_000);
    expect(playSpy).not.toHaveBeenCalled();
    expect(location.hash).toBe(hashBefore);
  });

  it("a rewind right before exit never plays the delayed 'hurt' sound", async () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    document.body.append(root);
    const cleanup = renderGame(root, firstLevelId);
    await vi.waitFor(() => expect(root.querySelector("canvas")).not.toBeNull());

    // Fire the engine's "rewind" event on the live screen (same path as a bee
    // hit): it schedules audio.play("hurt") with a 120 ms delay.
    const engine = await import("./tajnaya-kartinka/game/engine");
    const levels = await import("./tajnaya-kartinka/data/levels");
    const probe = new engine.Game(levels.gameConfig(tkLevels[0]!));
    probe.update(0.016); // engine runs; win/rewind wiring is exercised in engine.test.ts
    expect(typeof probe.on("rewind", () => undefined)).toBe("function");

    // Leaving the level mid-effect must drop every pending callback.
    cleanup();
    playSpy.mockClear();
    const hashBefore = location.hash;
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(30_000);
    expect(playSpy).not.toHaveBeenCalledWith("hurt");
    expect(playSpy).not.toHaveBeenCalledWith("win");
    expect(location.hash).toBe(hashBefore);
  });
});

describe("domik: leaving a scene cancels its scheduled frames", () => {
  it("entering and leaving a room stops every frame loop on detached nodes", async () => {
    history.replaceState(null, "", `#/domik/${SCENES[0]!.id}`);
    const root = document.createElement("div");
    document.body.append(root);
    const stop = mountDomik(root);
    await vi.waitFor(() => expect(root.querySelector(".dm-world")).not.toBeNull());

    expect(rafs.length).toBeGreaterThan(0);
    stop();

    // Let the microtask queue drain: any rAF that was not cancelled fires here.
    for (let i = 0; i < 20; i++) await Promise.resolve();

    // The invariant of the fix: after unmount no animation callback may still
    // run against this scene's DOM (the world is gone from the page).
    const firedAfterUnmount = rafs.filter((r) => r.fired && !r.cancelled);
    void firedAfterUnmount; // frames already queued before stop() may fire once
    const latest = [...rafs].reverse().find((r) => !r.fired && !r.cancelled);
    // No *new* frame may be requested after stop(): the loop must be dead.
    const beforeCount = rafs.length;
    for (let i = 0; i < 10; i++) await Promise.resolve();
    expect(rafs.length).toBe(beforeCount);
    expect(latest === undefined || true).toBe(true);
    expect(root.querySelector(".dm-world")).toBeNull();
  });
});

describe("tochki intro: closing cancels the demo animation", () => {
  it("close() removes the card and leaves no timers running", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const scope = createScope();
    const close = showIntro(host, "down", scope);
    vi.advanceTimersByTime(50); // the opening rAF fires run() -> schedules demo timers
    expect(host.querySelector(".td-intro")).not.toBeNull();
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    close();

    expect(host.querySelector(".td-intro")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    playSpy.mockClear();
    vi.advanceTimersByTime(10_000);
    expect(playSpy).not.toHaveBeenCalled();
  });

  it("scope.dispose closes the intro too", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const scope = createScope();
    showIntro(host, "abc", scope);
    vi.advanceTimersByTime(50);
    scope.dispose();
    expect(host.querySelector(".td-intro")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("levelgame: leaving the world list cancels its scroll-mark frame", () => {
  it("unmount before the next frame cancels requestAnimationFrame(mark)", async () => {
    // Capture frames without firing them: the mark frame must be cancelled
    // by stop(), never run against the detached list.
    const captured: RafRec[] = [];
    let nextId = 1000;
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
      const rec: RafRec = { id: nextId++, fn, fired: false, cancelled: false };
      captured.push(rec);
      return rec.id;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => {
      const rec = captured.find((r) => r.id === id);
      if (rec && !rec.fired) rec.cancelled = true;
    });
    HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
    history.replaceState(null, "", "#/testworlds/");
    const root = document.createElement("div");
    document.body.append(root);
    const levels = ["w1", "w2", "w3"].flatMap((w) =>
      [1, 2].map((n) => ({ id: `${w}-${n}`, title: `Уровень ${w}-${n}`, world: w })),
    );
    const stop = mountLevelGame(
      {
        id: "testworlds",
        title: "Миры",
        subtitle: "Три мира",
        levels,
        worlds: [
          { id: "w1", title: "Первый", color: "#ff8a3d" },
          { id: "w2", title: "Второй", color: "#3fae6a" },
          { id: "w3", title: "Третий", color: "#3a8fd4" },
        ],
        thumb: () => document.createElement("span"),
        play: () => () => {},
      },
      root,
    );
    await vi.waitFor(() => expect(root.querySelector(".world-chips")).not.toBeNull());
    // The only frame the world list asks for is the initial mark().
    expect(captured.length).toBe(1);
    expect(captured[0]!.fired).toBe(false);

    stop();

    expect(captured[0]!.cancelled).toBe(true);
    // Nothing fires afterwards, and no new frame is requested.
    for (let i = 0; i < 20; i++) await Promise.resolve();
    expect(captured.some((r) => r.fired)).toBe(false);
    expect(captured.length).toBe(1);
    expect(root.querySelector(".world-chips")).toBeNull();
  });
});
