/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    setTheme: vi.fn(),
    playObject: vi.fn(),
    get theme() {
      return "home";
    },
  },
}));

import { audio } from "../../shared/audio";
import { mountLevelGame } from "../../shared/levelgame";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { SKOLKO_LEVELS, SKOLKO_WORLDS, type CountLevel, type MoreLevel } from "./levels";
import { countRounds, moreRounds } from "./logic";
import { playSkolko, skolkoThumb } from "./play";

const KEY = "ryzhik-igry:skolko:progress";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

function pointer(type: string, x = 0, y = 0): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function key(k: string, repeat = false): KeyboardEvent {
  return new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, repeat });
}

let root: HTMLElement;
let stop: (() => void) | undefined;
const origAnimate = Element.prototype.animate;
const origPlay = HTMLMediaElement.prototype.play;
const origScroll = HTMLElement.prototype.scrollIntoView;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); } as unknown as typeof HTMLMediaElement.prototype.play;
  HTMLElement.prototype.scrollIntoView = () => {};
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  localStorage.clear();
  clearTips();
  Element.prototype.animate = origAnimate;
  HTMLMediaElement.prototype.play = origPlay;
  HTMLElement.prototype.scrollIntoView = origScroll;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

async function openLevel(id: string, seed = 1): Promise<void> {
  const n = SKOLKO_LEVELS.findIndex((l) => l.id === id) + 1;
  const done = SKOLKO_LEVELS.slice(0, n - 1).map((l) => l.id);
  if (done.length) localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }));
  vi.spyOn(Math, "random").mockImplementation(createRng(seed));
  history.replaceState(null, "", `#/skolko/play/${n}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mountLevelGame(
    {
      id: "skolko",
      title: "Сколько?",
      subtitle: "Считай и нажимай",
      levels: SKOLKO_LEVELS,
      worlds: SKOLKO_WORLDS,
      thumb: (level) => skolkoThumb(level),
      play: (stage, level, _index, api) => playSkolko(stage, level, api),
    },
    root,
  );
  await microtasks();
  await vi.advanceTimersByTimeAsync(0);
  await microtasks();
}

const things = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(".sk-thing")];
const badges = (): number => root.querySelectorAll(".sk-badge").length;
const correctOpt = (): HTMLButtonElement => root.querySelector<HTMLButtonElement>(".sk-opt[data-ok]")!;
const wrongOpts = (): HTMLButtonElement[] => [...root.querySelectorAll<HTMLButtonElement>(".sk-opt:not([data-ok])")];

async function winCard(): Promise<void> {
  await vi.advanceTimersByTimeAsync(1500 + 700);
  await microtasks();
}

describe("skolko count mode", () => {
  it("sc1: the field shows n things, tapping counts them once", async () => {
    await openLevel("sc1");
    const level = SKOLKO_LEVELS[0] as CountLevel;
    const rounds = countRounds(level, createRng(1));
    expect(things()).toHaveLength(rounds[0]!.n);
    expect(root.querySelectorAll(".sk-opt")).toHaveLength(2);
    expect(correctOpt().getAttribute("aria-label")).toBe(String(rounds[0]!.n));

    const t = things()[0]!;
    t.dispatchEvent(pointer("pointerdown"));
    expect(t.querySelector(".sk-badge")?.textContent).toBe("1");
    expect(audio.tone).toHaveBeenCalled();
    t.dispatchEvent(pointer("pointerdown"));
    expect(t.querySelectorAll(".sk-badge")).toHaveLength(1);
  });

  it("sc1: a wrong number disables and recounts; busy taps do not disturb counting; correct advances once", async () => {
    await openLevel("sc1");
    const level = SKOLKO_LEVELS[0] as CountLevel;
    const rounds = countRounds(level, createRng(1));
    const n = rounds[0]!.n;
    const wrong = wrongOpts()[0]!;
    wrong.click();
    expect(wrong.disabled).toBe(true);
    expect(wrong.classList.contains("is-off")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("boing");

    // While the game recounts, tapping a thing must not add a badge.
    await vi.advanceTimersByTimeAsync(300);
    const before = badges();
    things()[0]!.dispatchEvent(pointer("pointerdown"));
    expect(badges()).toBe(before);
    await vi.advanceTimersByTimeAsync(300 + n * 750);
    expect(badges()).toBe(n);

    // Double-tapping the right answer advances exactly one round.
    correctOpt().click();
    correctOpt().click();
    await vi.advanceTimersByTimeAsync(1300);
    await microtasks();
    expect(things()).toHaveLength(rounds[1]!.n);
    expect(correctOpt().getAttribute("aria-label")).toBe(String(rounds[1]!.n));
  });

  it("sc5: two misses light the auto-hint after the recount (count mode)", async () => {
    await openLevel("sc5");
    const level = SKOLKO_LEVELS.find((l) => l.id === "sc5") as CountLevel;
    const n = countRounds(level, createRng(1))[0]!.n;
    const wrong = wrongOpts();
    expect(wrong.length).toBe(2);
    wrong[0]!.click();
    await vi.advanceTimersByTimeAsync(300 + n * 750 + 50);
    expect(correctOpt().classList.contains("is-hint")).toBe(false);
    wrong[1]!.click();
    await vi.advanceTimersByTimeAsync(300 + n * 750 + 50);
    expect(correctOpt().classList.contains("is-hint")).toBe(true);
  });

  it("sc1: solving every round wins once with three stars and then locks", async () => {
    await openLevel("sc1");
    const level = SKOLKO_LEVELS[0] as CountLevel;
    const rounds = countRounds(level, createRng(1));
    for (let i = 0; i < rounds.length; i++) {
      correctOpt().click();
      if (i < rounds.length - 1) {
        await vi.advanceTimersByTimeAsync(1300);
        await microtasks();
      }
    }
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(JSON.parse(localStorage.getItem(KEY)!).completed).toContain("sc1");
    vi.mocked(audio.play).mockClear();
    for (const b of [...root.querySelectorAll<HTMLButtonElement>(".sk-opt")]) b.click();
    await vi.advanceTimersByTimeAsync(2000);
    expect(audio.play).not.toHaveBeenCalledWith("win");
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });
});

describe("skolko compare mode", () => {
  it("sg1: a wrong pile recounts both, two misses hint, the right pile advances once", async () => {
    await openLevel("sg1");
    const level = SKOLKO_LEVELS.find((l) => l.id === "sg1") as MoreLevel;
    const rounds = moreRounds(level);
    const left = root.querySelector<HTMLButtonElement>(".sk-pile--left")!;
    const right = root.querySelector<HTMLButtonElement>(".sk-pile--right")!;
    expect(left.querySelectorAll(".sk-thing")).toHaveLength(rounds[0]!.left);
    expect(right.querySelectorAll(".sk-thing")).toHaveLength(rounds[0]!.right);
    expect(right.hasAttribute("data-ok")).toBe(true);

    const delay = 900 + (rounds[0]!.left + rounds[0]!.right) * 450 + 900;
    left.click();
    expect(left.classList.contains("is-wrong")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("boing");
    await vi.advanceTimersByTimeAsync(delay + 50);
    expect(right.classList.contains("is-hint")).toBe(false);

    left.click();
    await vi.advanceTimersByTimeAsync(delay + 50);
    expect(right.classList.contains("is-hint")).toBe(true);

    right.click();
    right.click();
    await vi.advanceTimersByTimeAsync(1300);
    await microtasks();
    const r1 = root.querySelector<HTMLButtonElement>(".sk-pile--right")!;
    expect(r1.querySelectorAll(".sk-thing")).toHaveLength(rounds[1]!.right);
  });

  it("sg1: solving every round wins once", async () => {
    await openLevel("sg1");
    const level = SKOLKO_LEVELS.find((l) => l.id === "sg1") as MoreLevel;
    const rounds = moreRounds(level);
    for (let i = 0; i < rounds.length; i++) {
      root.querySelector<HTMLButtonElement>(".sk-pile[data-ok]")!.click();
      if (i < rounds.length - 1) {
        await vi.advanceTimersByTimeAsync(1300);
        await microtasks();
      }
    }
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });
});

describe("skolko cleanup", () => {
  it("dispose mid-recount cancels the counting timers and never sounds afterwards", async () => {
    await openLevel("sc1");
    wrongOpts()[0]!.click();
    await vi.advanceTimersByTimeAsync(300);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.say).mockClear();
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(root.querySelector(".sk-field")).toBeNull();
  });
});

describe("skolko keyboard counting", () => {
  it("Enter and Space count things; other keys do nothing and the default is prevented", async () => {
    await openLevel("sc13");
    const [a, b, c] = things();
    const evA = key("Enter");
    a!.dispatchEvent(evA);
    expect(a!.querySelector(".sk-badge")?.textContent).toBe("1");
    expect(evA.defaultPrevented).toBe(true);
    expect(audio.tone).toHaveBeenCalled();
    const evB = key(" ");
    b!.dispatchEvent(evB);
    expect(b!.querySelector(".sk-badge")?.textContent).toBe("2");
    expect(evB.defaultPrevented).toBe(true);
    const before = badges();
    const evC = key("a");
    c!.dispatchEvent(evC);
    expect(evC.defaultPrevented).toBe(false);
    expect(badges()).toBe(before);
    // Counting the same thing twice does not add a second badge.
    a!.dispatchEvent(key("Enter"));
    expect(a!.querySelectorAll(".sk-badge")).toHaveLength(1);
  });

  it("a held key (e.repeat) does not count", async () => {
    await openLevel("sc1");
    const a = things()[0]!;
    a.dispatchEvent(key("Enter", true));
    expect(a.querySelector(".sk-badge")).toBeNull();
    expect(badges()).toBe(0);
    a.dispatchEvent(key(" ", true));
    expect(badges()).toBe(0);
    // A real press still counts afterwards.
    a.dispatchEvent(key("Enter"));
    expect(badges()).toBe(1);
  });

  it("busy (mid-recount) blocks keyboard counting", async () => {
    await openLevel("sc1");
    wrongOpts()[0]!.click();
    await vi.advanceTimersByTimeAsync(300);
    const before = badges();
    for (const t of things()) t.dispatchEvent(key("Enter"));
    expect(badges()).toBe(before);
  });
});

describe("skolko roundScope listener cleanup", () => {
  it("advancing to the next round removes the previous round's pointerdown and keydown listeners", async () => {
    await openLevel("sc1");
    const level = SKOLKO_LEVELS[0] as CountLevel;
    const rounds = countRounds(level, createRng(1));
    const old = things();
    correctOpt().click();
    await vi.advanceTimersByTimeAsync(1300);
    await microtasks();
    expect(things()).toHaveLength(rounds[1]!.n);
    // The old things are detached and must no longer react to touch or keys.
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.say).mockClear();
    for (const node of old) {
      expect(node.isConnected).toBe(false);
      node.dispatchEvent(pointer("pointerdown"));
      node.dispatchEvent(key("Enter"));
      node.dispatchEvent(key(" "));
      expect(node.querySelector(".sk-badge")).toBeNull();
    }
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(badges()).toBe(0);
  });

  it("unmount removes every round's listeners and timers; detached things never count", async () => {
    await openLevel("sc1");
    const level = SKOLKO_LEVELS[0] as CountLevel;
    const rounds = countRounds(level, createRng(1));
    const first = things();
    correctOpt().click();
    await vi.advanceTimersByTimeAsync(1300);
    await microtasks();
    const second = things();
    expect(second).toHaveLength(rounds[1]!.n);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.say).mockClear();
    vi.mocked(audio.play).mockClear();
    for (const node of [...first, ...second]) {
      node.dispatchEvent(pointer("pointerdown"));
      node.dispatchEvent(key("Enter"));
      expect(node.querySelector(".sk-badge")).toBeNull();
    }
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("skolko answer buttons", () => {
  it("keeps answer buttons at least 56px and focus-visible", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/skolko/style.css", "utf8");
    expect(css).toMatch(/\.sk-opt \{[\s\S]*min-width: 56px/);
    expect(css).toContain(".sk-opt:focus-visible");
  });
});
