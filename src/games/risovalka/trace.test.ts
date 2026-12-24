/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    enabled: false,
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    readLocal: vi.fn(),
  },
}));
// The guiding hand uses Element.animate, which jsdom does not have.
vi.mock("../../shared/guide", () => ({ showDrag: vi.fn() }));

import { audio } from "../../shared/audio";
import { showDrag } from "../../shared/guide";
import { play, RV_VOICE, SOUND_AFTER_MAGIC_MS } from "./trace";
import type { Picture } from "./pictures";

type Traceable = Picture & { word?: string; art?: string; letter?: string };
type Lesson = NonNullable<Parameters<typeof play>[4]>;

// jsdom has no SVG geometry: straight "M x1 y1 L x2 y2" guides are measured
// for real, so every stroke can sit on its own line.
const pathProto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
const saved: Array<{ obj: object; key: string; desc: PropertyDescriptor | undefined }> = [];
function stub(obj: object, key: string, value: unknown): void {
  saved.push({ obj, key, desc: Object.getOwnPropertyDescriptor(obj, key) });
  Object.defineProperty(obj, key, { value, writable: true, configurable: true });
}
function ends(d: string): [number, number, number, number] {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
  return [n[0]!, n[1]!, n[2]!, n[3]!];
}

function level(over: Partial<Traceable> = {}): Traceable {
  return {
    id: "t1",
    title: "Дорожка",
    world: "animals",
    ink: "#3a8fd4",
    alive: "glow",
    done: "Дорожка ожила!",
    fill: '<circle cx="50" cy="100" r="10"/>',
    strokes: ["M 0 100 L 100 100"],
    ...over,
  };
}

const cleanups: Array<() => void> = [];

function mount(l: Traceable = level(), lesson?: Lesson) {
  const stage = document.body.appendChild(document.createElement("div"));
  const api = { win: vi.fn(), setHint: vi.fn(), setDemo: vi.fn(), setTool: vi.fn() };
  const stop = play(stage, l, 0, api, lesson);
  cleanups.push(() => {
    stop();
    stage.remove();
  });
  const svg = stage.querySelector<SVGSVGElement>(".rv-svg")!;
  const send = (type: string, x: number, y: number, pointerId = 1): void => {
    svg.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId, clientX: x, clientY: y }));
  };
  const points = (): string => svg.querySelector(".rv-live")!.getAttribute("points") ?? "";
  const dot = (): { x: number; y: number } => {
    const m = svg.querySelector(".rv-marker")!.getAttribute("transform")!.match(/translate\(([\d.-]+) ([\d.-]+)\)/)!;
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  const say = (): string => stage.querySelector(".rv-say")!.textContent ?? "";
  /** Trace the current straight line to its end from wherever the dot is. */
  const traceToEnd = (y: number, end = 100): void => {
    const at = dot();
    send("pointerdown", at.x, at.y);
    for (let x = at.x + 10; x <= end; x += 10) send("pointermove", x, y);
    send("pointermove", end, y);
    send("pointerup", end, y);
  };
  const continueBtn = (): HTMLButtonElement | null => stage.querySelector<HTMLButtonElement>(".rv-continue");
  return { stage, svg, api, stop, send, points, dot, say, traceToEnd, continueBtn };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  stub(pathProto, "getTotalLength", function getTotalLength(this: SVGPathElement) {
    const [x1, y1, x2, y2] = ends(this.getAttribute("d") ?? "");
    return Math.hypot(x2 - x1, y2 - y1);
  });
  stub(pathProto, "getPointAtLength", function getPointAtLength(this: SVGPathElement, s: number) {
    const [x1, y1, x2, y2] = ends(this.getAttribute("d") ?? "");
    const len = Math.hypot(x2 - x1, y2 - y1);
    const t = len === 0 ? 0 : s / len;
    return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
  });
  stub(SVGSVGElement.prototype, "getScreenCTM", function getScreenCTM() {
    return { inverse() { return this; } };
  });
  stub(SVGSVGElement.prototype, "createSVGPoint", function createSVGPoint() {
    const pt = { x: 0, y: 0, matrixTransform() { return { x: pt.x, y: pt.y }; } };
    return pt;
  });
});

afterEach(() => {
  for (const fn of cleanups.splice(0)) fn();
  for (const { obj, key, desc } of saved.splice(0)) {
    if (desc) Object.defineProperty(obj, key, desc);
    else delete (obj as Record<string, unknown>)[key];
  }
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("trace play", () => {
  it("starts only near the green dot and advances the live line", () => {
    const m = mount();
    expect(m.points()).toBe("0.0,100.0");
    // A move without a touch never draws.
    m.send("pointermove", 50, 100);
    expect(m.points()).toBe("0.0,100.0");
    // A touch far from the dot is refused with a hint, not a slip.
    m.send("pointerdown", 80, 20);
    expect(m.say()).toBe("Начни с зелёной точки!");
    expect(m.svg.querySelector(".rv-marker")!.classList.contains("is-call")).toBe(true);
    m.send("pointermove", 90, 100);
    expect(m.points()).toBe("0.0,100.0");
    // From the dot the line follows the finger.
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 30, 100);
    expect(m.points().split(" ").length).toBeGreaterThan(2);
    expect(m.dot().x).toBeGreaterThan(0);
    expect(m.say()).toBe("");
  });

  it("the soft path lies under the line being drawn and is not one of the guides", () => {
    const m = mount(level({ strokes: ["M 0 100 L 100 100", "M 0 150 L 100 150"] }));
    const track = m.svg.querySelector(".rv-track")!;
    expect(track.getAttribute("d")).toBe("M 0 100 L 100 100");
    expect(m.svg.querySelectorAll(".rv-guide")).toHaveLength(2);
    // It is painted first, so the dots stay on top of it.
    expect(m.svg.querySelector(".rv-guides")!.firstElementChild).toBe(track);
    m.traceToEnd(100);
    expect(track.getAttribute("d")).toBe("M 0 150 L 100 150");
  });

  it("names the finished picture next to «Продолжить» instead of leaving an empty plate", () => {
    const m = mount();
    expect(m.say()).toBe("");
    m.traceToEnd(100);
    expect(m.say()).toBe("Дорожка!");
    vi.advanceTimersByTime(400);
    expect(m.continueBtn()).not.toBeNull();
    expect(m.say()).toBe("Дорожка!");
  });

  it("a slip stops the line, calls back to the dot, and returning to it continues without lifting", async () => {
    const m = mount();
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 20, 100);
    const before = m.points();
    m.send("pointermove", 20, 190);
    expect(m.stage.querySelector(".rv-board")!.classList.contains("is-slip")).toBe(true);
    expect(m.svg.querySelector(".rv-retry")!.classList.contains("is-on")).toBe(true);
    expect(m.say()).toBe("Вернись к зелёной точке!");
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(m.points()).toBe(before);
    // A stray move far from the dot does not continue the line.
    m.send("pointermove", 80, 100);
    expect(m.points()).toBe(before);
    await vi.advanceTimersByTimeAsync(300);
    expect(showDrag).toHaveBeenCalledTimes(1);
    // Back to the dot with the same finger: drawing resumes.
    const at = m.dot();
    m.send("pointermove", at.x, at.y);
    expect(m.svg.querySelector(".rv-retry")!.classList.contains("is-on")).toBe(false);
    for (let x = at.x + 10; x <= 100; x += 10) m.send("pointermove", x, 100);
    m.send("pointermove", 100, 100);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
  });

  it("in «Первые рисунки» a slip says «Попробуй ещё раз» and never costs a star", async () => {
    const m = mount(level({ world: "first", strokes: ["M 0 100 L 190 100"] }));
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 50, 190);
    expect(m.say()).toBe("Попробуй ещё раз — от зелёной точки");
    for (let i = 0; i < 7; i++) {
      const at = m.dot();
      m.send("pointermove", at.x, at.y);
      m.send("pointermove", 50, 190);
    }
    expect(m.svg.classList.contains("is-finished")).toBe(false);
    m.traceToEnd(100, 190);
    await vi.advanceTimersByTimeAsync(400);
    m.continueBtn()!.click();
    expect(m.api.win.mock.calls[0]![0]).toMatchObject({ stars: 3 });
  });

  it("many slips outside «Первые рисунки» lower the stars", async () => {
    const m = mount(level({ world: "animals", strokes: ["M 0 100 L 190 100"] }));
    m.send("pointerdown", 0, 100);
    for (let i = 0; i < 7; i++) {
      m.send("pointermove", 50, 190);
      const at = m.dot();
      m.send("pointermove", at.x, at.y);
    }
    expect(m.svg.classList.contains("is-finished")).toBe(false);
    m.traceToEnd(100, 190);
    await vi.advanceTimersByTimeAsync(400);
    m.continueBtn()!.click();
    expect(m.api.win.mock.calls[0]![0]).toMatchObject({ stars: 2 });
  });

  it("completing all strokes finishes, plays the picture sound after the magic chime, and win waits for Продолжить", async () => {
    const m = mount(level({ strokes: ["M 0 60 L 100 60", "M 0 140 L 100 140"], sound: "boing" }));
    const guides = m.svg.querySelectorAll(".rv-guide");
    expect(guides).toHaveLength(2);
    m.traceToEnd(60);
    expect(m.svg.classList.contains("is-finished")).toBe(false);
    expect(guides[0]!.classList.contains("is-done")).toBe(true);
    expect(guides[1]!.classList.contains("is-now")).toBe(true);
    expect(m.svg.querySelectorAll(".rv-ink .rv-stroke")).toHaveLength(1);
    expect(m.dot()).toEqual({ x: 0, y: 140 });
    m.traceToEnd(140);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
    expect(m.svg.classList.contains("is-alive")).toBe(true);
    expect(m.svg.querySelectorAll(".rv-ink .rv-stroke")).toHaveLength(2);
    expect(m.svg.querySelectorAll(".rv-spark").length).toBeGreaterThan(0);
    expect(audio.play).toHaveBeenCalledWith("magic");
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    expect(m.api.setHint).toHaveBeenCalledWith(null);
    await vi.advanceTimersByTimeAsync(SOUND_AFTER_MAGIC_MS);
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(m.api.win).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(400);
    const btn = m.continueBtn()!;
    expect(btn.textContent).toBe("Продолжить");
    btn.click();
    expect(m.api.win).toHaveBeenCalledTimes(1);
    expect(m.api.win.mock.calls[0]![0]).toMatchObject({ stars: 3 });
    expect(m.api.win.mock.calls[0]![1]).toBe("Дорожка ожила!");
    btn.click();
    expect(m.api.win).toHaveBeenCalledTimes(1);
  });

  it("pointercancel stops the in-progress stroke; a fresh touch at the dot continues", () => {
    const m = mount();
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 20, 100);
    const before = m.points();
    m.send("pointercancel", 20, 100);
    m.send("pointermove", 60, 100);
    expect(m.points()).toBe(before);
    m.traceToEnd(100);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
  });

  it("window blur mid-line stops the stroke so a stray move never continues it", () => {
    const m = mount();
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 20, 100);
    const before = m.points();
    window.dispatchEvent(new Event("blur"));
    // The pointer is still captured, but the finger counts as lifted.
    m.send("pointermove", 60, 100);
    expect(m.points()).toBe(before);
    m.send("pointerup", 60, 100);
    m.traceToEnd(100);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
  });

  it("hidden visibilitychange stops the stroke; a visible one does not", () => {
    const m = mount();
    m.send("pointerdown", 0, 100);
    m.send("pointermove", 20, 100);
    const before = m.points();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    hidden.mockRestore();
    m.send("pointermove", 60, 100);
    expect(m.points()).toBe(before);
    // Coming back visible keeps the finger lifted until the next touch.
    document.dispatchEvent(new Event("visibilitychange"));
    m.send("pointermove", 60, 100);
    expect(m.points()).toBe(before);
    m.traceToEnd(100);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
    // A visible change mid-stroke does not interrupt it.
    const n = mount();
    n.send("pointerdown", 0, 100);
    n.send("pointermove", 20, 100);
    document.dispatchEvent(new Event("visibilitychange"));
    n.send("pointermove", 40, 100);
    expect(n.points().split(" ").length).toBeGreaterThan(2);
  });

  it("the hint lamp restarts cleanly on repeated taps and counts as hints for the stars", async () => {
    const m = mount();
    const hint = m.api.setHint.mock.calls[0]![0] as () => void;
    const finger = m.svg.querySelector<SVGCircleElement>(".rv-finger")!;
    hint();
    expect(finger.style.display).toBe("block");
    expect(finger.getAttribute("cx")).toBe("0");
    await vi.advanceTimersByTimeAsync(30);
    expect(finger.getAttribute("cx")).toBe("9");
    hint();
    expect(finger.getAttribute("cx")).toBe("0");
    await vi.advanceTimersByTimeAsync(30);
    // The old run is cancelled: one step, not two at once.
    expect(finger.getAttribute("cx")).toBe("9");
    await vi.advanceTimersByTimeAsync(400);
    expect(finger.style.display).toBe("none");
    m.traceToEnd(100);
    await vi.advanceTimersByTimeAsync(400);
    m.continueBtn()!.click();
    expect(m.api.win.mock.calls[0]![0]).toMatchObject({ stars: 2 });
  });

  it("with reduced motion the finished picture does not come alive and adds no extras", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query) => ({ matches: query.includes("reduce"), media: query }) as unknown as MediaQueryList,
    );
    const m = mount();
    m.traceToEnd(100);
    await vi.advanceTimersByTimeAsync(400);
    expect(m.svg.classList.contains("is-finished")).toBe(true);
    expect(m.svg.classList.contains("is-alive")).toBe(false);
    expect(m.svg.querySelector(".rv-spark")).toBeNull();
    expect(m.continueBtn()).toBeTruthy();
  });

  it("dispose cancels pending timers and removes window/document listeners: nothing fires afterwards", async () => {
    const m = mount(level({ sound: "boing" }));
    m.traceToEnd(100);
    const winRemove = vi.spyOn(window, "removeEventListener");
    const docRemove = vi.spyOn(document, "removeEventListener");
    m.stop();
    expect(winRemove.mock.calls.some((c) => c[0] === "blur")).toBe(true);
    expect(docRemove.mock.calls.some((c) => c[0] === "visibilitychange")).toBe(true);
    await vi.advanceTimersByTimeAsync(10000);
    expect(m.continueBtn()).toBeNull();
    expect(m.api.win).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    // A slip's delayed guiding hand is cancelled too.
    vi.mocked(showDrag).mockClear();
    const n = mount();
    n.send("pointerdown", 0, 100);
    n.send("pointermove", 20, 190);
    n.stop();
    await vi.advanceTimersByTimeAsync(400);
    expect(showDrag).not.toHaveBeenCalled();
  });

  it("a letter-like level with a lesson shows the word, says the letter name and wins with the art", async () => {
    const sayName = vi.fn();
    const lesson: Lesson = { things: [], sayName, letterName: (l) => l.toLowerCase() };
    const art = '<svg viewBox="0 0 10 10" xmlns="http://www.w3.org/2000/svg"><circle cx="5" cy="5" r="4"/></svg>';
    const m = mount(level({ word: "Аист", letter: "А", art }), lesson);
    m.traceToEnd(100);
    expect(m.api.win).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(500);
    const card = m.stage.querySelector(".rv-word");
    expect(card).toBeTruthy();
    expect(card!.querySelector(".rv-word__pic")).toBeTruthy();
    expect(card!.querySelector(".rv-word__text b")!.textContent).toBe("А");
    expect(m.say()).toBe("Буква «а»");
    expect(sayName).toHaveBeenCalledWith("А");
    expect(m.svg.classList.contains("is-alive")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("sparkle");
    await vi.advanceTimersByTimeAsync(2100);
    expect(m.api.win).toHaveBeenCalledTimes(1);
    expect(m.api.win.mock.calls[0]![1]).toBe("Дорожка ожила!");
    expect(m.api.win.mock.calls[0]![2]).toBeInstanceOf(HTMLElement);
  });

  it("says the task once when it was not said recently", async () => {
    vi.mocked(audio.saidRecently).mockReturnValueOnce(false);
    mount();
    expect(audio.say).not.toHaveBeenCalledWith(RV_VOICE.task, expect.anything());
    await vi.advanceTimersByTimeAsync(500);
    expect(audio.say).toHaveBeenCalledWith(RV_VOICE.task, { after: true });
  });
});
