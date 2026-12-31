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
import { unpick } from "../../shared/drag";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { levels } from "./levels";

const KEY = "ryzhik-igry:teni:progress";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

function place(node: Element, x: number, y: number, w = 100, h = 100): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function drag(node: HTMLElement, to: { x: number; y: number }): void {
  const b = node.getBoundingClientRect();
  const from = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  node.dispatchEvent(pointer("pointerdown", from.x, from.y));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

function tap(node: HTMLElement, at?: { x: number; y: number }): void {
  const b = node.getBoundingClientRect();
  const p = at ?? { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  node.dispatchEvent(pointer("pointerdown", p.x, p.y));
  node.dispatchEvent(pointer("pointerup", p.x, p.y));
}

function key(k: string, repeat = false): KeyboardEvent {
  return new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, repeat });
}

let root: HTMLElement;
let stop: (() => void) | undefined;
const origAnimate = Element.prototype.animate;
const origPlay = HTMLMediaElement.prototype.play;
const origCapture = HTMLElement.prototype.setPointerCapture;
const origScroll = HTMLElement.prototype.scrollIntoView;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  // Warm the lazy chunks on real timers so the in-game dynamic imports resolve
  // from the module cache (the game loads pictures + renderer + CSS lazily).
  await import("./shapes");
  await import("./play");
  await import("./play.css?inline");
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); } as unknown as typeof HTMLMediaElement.prototype.play;
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.scrollIntoView = () => {};
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  stop?.();
  stop = undefined;
  unpick();
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  localStorage.clear();
  clearTips();
  Element.prototype.animate = origAnimate;
  HTMLMediaElement.prototype.play = origPlay;
  HTMLElement.prototype.setPointerCapture = origCapture;
  HTMLElement.prototype.scrollIntoView = origScroll;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

async function openLevel(id: string, seed = 1): Promise<void> {
  const n = levels.findIndex((l) => l.id === id) + 1;
  const done = levels.slice(0, n - 1).map((l) => l.id);
  if (done.length) localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }));
  vi.spyOn(Math, "random").mockImplementation(createRng(seed));
  history.replaceState(null, "", `#/teni/play/${n}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  // The pictures, renderer and CSS arrive lazily; let the chunks load.
  for (let i = 0; i < 400 && !root.querySelector(".tn-board"); i++) {
    await vi.advanceTimersByTimeAsync(20);
    await microtasks();
  }
  // Let jsdom's own storage-event macrotask run so timer counts stay clean.
  await vi.advanceTimersByTimeAsync(0);
  await microtasks();
}

const item = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.tn-item[data-id="${id}"]`)!;
const shadow = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.tn-shadow[data-id="${id}"]`)!;

/** Lay every shadow and item out on a grid and drag each picture home. */
function solveRound(): void {
  const shadows = [...root.querySelectorAll<HTMLElement>(".tn-shadow")];
  shadows.forEach((s, i) => place(s, (i % 4) * 150, Math.floor(i / 4) * 150, 100, 100));
  const items = [...root.querySelectorAll<HTMLElement>(".tn-item:not(.is-placed):not(.is-extra)")];
  items.forEach((it, i) => {
    place(it, i * 120, 600, 80, 80);
    const sh = shadow(it.dataset.id!);
    const b = sh.getBoundingClientRect();
    drag(it, { x: b.left + b.width / 2, y: b.top + b.height / 2 });
  });
}

async function winCard(extra = 0): Promise<void> {
  await vi.advanceTimersByTimeAsync(extra + 700);
  await microtasks();
}

describe("teni drag gameplay", () => {
  it("a wrong shadow counts a miss and explains; two misses light the auto-hint", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0);
    place(shadow("star"), 200, 0);
    place(item("apple"), 0, 300, 80, 80);
    drag(item("apple"), { x: 250, y: 50 });
    expect(audio.play).toHaveBeenCalledWith("miss");
    expect(shadow("star").classList.contains("is-wrong")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Это не тень: яблоко. Попробуй другую!");
    expect(item("apple").classList.contains("is-placed")).toBe(false);

    drag(item("apple"), { x: 250, y: 50 });
    expect(root.querySelector<HTMLElement>(".tn-item.is-hinted")?.dataset.id).toBe("apple");
    expect(shadow("apple").classList.contains("is-hinted")).toBe(true);
  });

  it("a correct drop places the picture; dropping it again does nothing", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0);
    place(shadow("star"), 200, 0);
    place(item("apple"), 0, 300, 80, 80);
    drag(item("apple"), { x: 50, y: 50 });
    expect(shadow("apple").classList.contains("is-filled")).toBe(true);
    expect(item("apple").classList.contains("is-placed")).toBe(true);
    expect(item("apple").parentElement).toBe(shadow("apple"));
    expect(audio.play).toHaveBeenCalledWith("snap");
    vi.mocked(audio.play).mockClear();
    drag(item("apple"), { x: 250, y: 50 });
    expect(audio.play).not.toHaveBeenCalled();
    expect(root.querySelectorAll(".tn-shadow.is-filled")).toHaveLength(1);
  });

  it("solving the level shows one win card; later drags cannot win again", async () => {
    await openLevel("t1");
    solveRound();
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(JSON.parse(localStorage.getItem(KEY)!).completed).toContain("t1");
    vi.mocked(audio.play).mockClear();
    for (const it of [...root.querySelectorAll<HTMLElement>(".tn-item")]) drag(it, { x: 50, y: 50 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(audio.play).not.toHaveBeenCalledWith("win");
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("tap-tap: pick a picture, then tap its shadow to place it", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0);
    place(shadow("star"), 200, 0);
    place(item("apple"), 0, 300, 80, 80);
    tap(item("apple"));
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    tap(shadow("apple"), { x: 50, y: 50 });
    expect(shadow("apple").classList.contains("is-filled")).toBe(true);
    expect(item("apple").classList.contains("is-placed")).toBe(true);
    // Let the tap-tap click-blocker's own removal timer run, so it cannot
    // swallow a click in a later test.
    await vi.advanceTimersByTimeAsync(450);
  });

  it("pointercancel mid-drag resets the piece and counts no mistake", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0);
    place(shadow("star"), 200, 0);
    const it = item("apple");
    place(it, 0, 300, 80, 80);
    it.dispatchEvent(pointer("pointerdown", 40, 340));
    it.dispatchEvent(pointer("pointermove", 250, 50));
    expect(it.classList.contains("is-dragging")).toBe(true);
    it.dispatchEvent(pointer("pointercancel", 250, 50));
    expect(it.classList.contains("is-dragging")).toBe(false);
    expect(it.style.transform).toBe("");
    expect(audio.play).not.toHaveBeenCalledWith("miss");
    expect(shadow("star").classList.contains("is-filled")).toBe(false);
  });
});

describe("teni extra pictures and multi-round scenes", () => {
  it("t34: the first try of an extra picture is free, the second is a miss", async () => {
    await openLevel("t34");
    place(shadow("giraffe"), 0, 0);
    place(shadow("pear"), 200, 0);
    place(item("frog"), 0, 300, 80, 80);
    drag(item("frog"), { x: 50, y: 50 });
    expect(item("frog").classList.contains("is-known")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("drop");
    expect(audio.play).not.toHaveBeenCalledWith("miss");
    expect(root.querySelector(".hint")?.textContent).toBe("У этой картинки нет тени — оставь её!");

    drag(item("frog"), { x: 50, y: 50 });
    expect(audio.play).toHaveBeenCalledWith("miss");

    place(item("giraffe"), 100, 300, 80, 80);
    place(item("pear"), 200, 300, 80, 80);
    drag(item("giraffe"), { x: 50, y: 50 });
    drag(item("pear"), { x: 250, y: 50 });
    await winCard();
    // One miss is still within the free allowance → three stars.
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("t31: a scene advances to its second round, then wins", async () => {
    await openLevel("t31");
    expect(root.querySelectorAll(".tn-round i")).toHaveLength(2);
    solveRound();
    expect(root.querySelector(".tn-board")?.classList.contains("is-done")).toBe(true);
    await vi.advanceTimersByTimeAsync(1300);
    await microtasks();
    // Round two has different pictures.
    expect(item("duck")).toBeTruthy();
    expect(root.querySelector('.tn-item[data-id="tree"]')).toBeNull();
    expect(root.querySelector(".tn-round i.is-done")).not.toBeNull();
    solveRound();
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });

  it("t33: the «Дальше →» button opens the second part", async () => {
    await openLevel("t33");
    solveRound();
    const next = root.querySelector<HTMLButtonElement>(".tn-tray button")!;
    expect(next.textContent).toBe("Дальше →");
    next.click();
    await microtasks();
    expect(root.querySelector(".tn-tray button")).toBeNull();
    expect(item("cat2")).toBeTruthy();
    solveRound();
    await winCard();
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });
});

describe("teni cleanup", () => {
  it("dispose mid-level cancels timers and never sounds afterwards", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0);
    place(item("apple"), 0, 300, 80, 80);
    drag(item("apple"), { x: 50, y: 50 });
    // Let the shared «got it» bounce frame run before leaving.
    await vi.advanceTimersByTimeAsync(20);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.say).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(root.querySelector(".tn-board")).toBeNull();
  });
});

describe("teni keyboard play", () => {
  it("Enter picks a picture and Enter on its own shadow drops it", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0, 100, 100);
    place(shadow("star"), 200, 0, 100, 100);
    place(item("apple"), 0, 300, 80, 80);
    const ev = key("Enter");
    item("apple").dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    expect(audio.unlock).toHaveBeenCalled();
    shadow("apple").dispatchEvent(key("Enter"));
    expect(shadow("apple").classList.contains("is-filled")).toBe(true);
    expect(item("apple").classList.contains("is-placed")).toBe(true);
    expect(item("apple").parentElement).toBe(shadow("apple"));
    expect(audio.play).toHaveBeenCalledWith("snap");
  });

  it("Space picks and drops just like Enter", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0, 100, 100);
    place(item("apple"), 0, 300, 80, 80);
    item("apple").dispatchEvent(key(" "));
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    shadow("apple").dispatchEvent(key(" "));
    expect(shadow("apple").classList.contains("is-filled")).toBe(true);
    expect(item("apple").classList.contains("is-placed")).toBe(true);
  });

  it("Escape puts the picked picture down without placing it", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0, 100, 100);
    place(item("apple"), 0, 300, 80, 80);
    item("apple").dispatchEvent(key("Enter"));
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    item("apple").dispatchEvent(key("Escape"));
    expect(item("apple").classList.contains("is-selected")).toBe(false);
    // Nothing is picked now, so a shadow keypress places nothing.
    shadow("apple").dispatchEvent(key("Enter"));
    expect(shadow("apple").classList.contains("is-filled")).toBe(false);
    expect(item("apple").classList.contains("is-placed")).toBe(false);
  });

  it("a held key (e.repeat) neither picks nor drops", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0, 100, 100);
    place(item("apple"), 0, 300, 80, 80);
    item("apple").dispatchEvent(key("Enter", true));
    expect(item("apple").classList.contains("is-selected")).toBe(false);
    item("apple").dispatchEvent(key(" ", true));
    expect(item("apple").classList.contains("is-selected")).toBe(false);
    // A real press picks it; a held press on the shadow does not drop.
    item("apple").dispatchEvent(key("Enter"));
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    shadow("apple").dispatchEvent(key("Enter", true));
    expect(shadow("apple").classList.contains("is-filled")).toBe(false);
    expect(item("apple").classList.contains("is-selected")).toBe(true);
    shadow("apple").dispatchEvent(key("Enter"));
    expect(shadow("apple").classList.contains("is-filled")).toBe(true);
  });

  it("Enter on a wrong shadow counts a miss and explains", async () => {
    await openLevel("t1");
    place(shadow("apple"), 0, 0, 100, 100);
    place(shadow("star"), 200, 0, 100, 100);
    place(item("apple"), 0, 300, 80, 80);
    item("apple").dispatchEvent(key("Enter"));
    shadow("star").dispatchEvent(key("Enter"));
    expect(audio.play).toHaveBeenCalledWith("miss");
    expect(shadow("star").classList.contains("is-wrong")).toBe(true);
    expect(item("apple").classList.contains("is-placed")).toBe(false);
    expect(root.querySelector(".hint")?.textContent).toBe("Это не тень: яблоко. Попробуй другую!");
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/teni/style.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
