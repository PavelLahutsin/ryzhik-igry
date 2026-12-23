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
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { VOICE_LINES } from "../../shared/voice-lines";
import { mount } from "./index";
import { levels } from "./data";

const KEY = "ryzhik-igry:professii:progress";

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
  node.dispatchEvent(pointer("pointerdown", b.left + b.width / 2, b.top + b.height / 2));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

function tap(node: HTMLElement): void {
  const b = node.getBoundingClientRect();
  node.dispatchEvent(pointer("pointerdown", b.left + b.width / 2, b.top + b.height / 2));
  node.dispatchEvent(pointer("pointerup", b.left + b.width / 2, b.top + b.height / 2));
}

let root: HTMLElement;
let stop: (() => void) | undefined;
let activeZones: string[] = [];
const origAnimate = Element.prototype.animate;
const origPlay = HTMLMediaElement.prototype.play;
const origCapture = HTMLElement.prototype.setPointerCapture;
const origScroll = HTMLElement.prototype.scrollIntoView;
const origBBox = (SVGElement.prototype as unknown as Record<string, unknown>).getBBox;

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  activeZones = [];
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); } as unknown as typeof HTMLMediaElement.prototype.play;
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.scrollIntoView = () => {};
  (SVGElement.prototype as unknown as Record<string, unknown>).getBBox = () => ({ x: 0, y: 0, width: 20, height: 20 });
  Object.defineProperty(document, "elementsFromPoint", {
    configurable: true,
    value: () => [...document.querySelectorAll("[data-zone]")].filter((n) => activeZones.includes((n as HTMLElement).dataset.zone!)),
  });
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
  HTMLElement.prototype.setPointerCapture = origCapture;
  HTMLElement.prototype.scrollIntoView = origScroll;
  if (origBBox === undefined) delete (SVGElement.prototype as unknown as Record<string, unknown>).getBBox;
  else (SVGElement.prototype as unknown as Record<string, unknown>).getBBox = origBBox;
  delete (document as unknown as Record<string, unknown>).elementsFromPoint;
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
  history.replaceState(null, "", `#/professii/play/${n}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  await microtasks();
  await vi.advanceTimersByTimeAsync(0);
  await microtasks();
}

const tool = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.pr-tool[data-tool="${id}"]`)!;
const dotsDone = (): number => root.querySelectorAll(".pr-guide__dots i.is-done").length;

/** Drag a tool onto the currently active scene zone. */
function useTool(id: string, zone: string): void {
  activeZones = [zone];
  const node = tool(id);
  place(node, 0, 800, 80, 80);
  drag(node, { x: 500, y: 400 });
}

async function winCard(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms + 700);
  await microtasks();
}

describe("professii guided steps", () => {
  it("zayka: wrong tool and wrong place are gentle; the right tool advances and leaves the tray", async () => {
    await openLevel("vrach-zayka");
    expect(root.querySelector(".pr-guide__text")?.textContent).toBe(VOICE_LINES.v296);
    expect(root.querySelectorAll(".pr-guide__dots i")).toHaveLength(3);

    useTool("medicine", "mouth");
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(tool("medicine").classList.contains("is-wrong")).toBe(true);
    expect(dotsDone()).toBe(0);

    useTool("thermo", "body");
    expect(root.querySelector(".pr-guide__text")?.textContent).toBe("Почти! Попробуй вот сюда.");
    expect(root.querySelector('[data-zone="mouth"]')?.classList.contains("is-show")).toBe(true);
    expect(dotsDone()).toBe(0);

    useTool("thermo", "mouth");
    expect(dotsDone()).toBe(1);
    expect(root.querySelector('[data-fx="thermo"]')?.classList.contains("is-on")).toBe(true);
    expect(tool("thermo").classList.contains("is-used")).toBe(true);
    await vi.advanceTimersByTimeAsync(450);
    expect(tool("thermo").hidden).toBe(true);

    useTool("blanket", "body");
    useTool("tea", "mouth");
    await winCard(2200);
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    // One slip is within the free allowance.
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("kotik: lifting the cotton after a rub finished the step is not a wrong-tool miss", async () => {
    await openLevel("vrach-kotik");
    const cotton = tool("cotton");
    place(cotton, 0, 800, 80, 80);
    activeZones = ["paw"];
    cotton.dispatchEvent(pointer("pointerdown", 40, 840));
    cotton.dispatchEvent(pointer("pointermove", 100, 400));
    expect(cotton.classList.contains("is-busy")).toBe(true);
    cotton.dispatchEvent(pointer("pointermove", 700, 400));
    // The rub finished the step mid-drag.
    expect(dotsDone()).toBe(1);
    expect(cotton.classList.contains("is-busy")).toBe(false);

    vi.mocked(audio.play).mockClear();
    cotton.dispatchEvent(pointer("pointerup", 700, 400));
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    expect(cotton.classList.contains("is-wrong")).toBe(false);
    expect(dotsDone()).toBe(1);

    useTool("cream", "paw");
    useTool("bandage", "paw");
    useTool("sticker", "body");
    await winCard(2200);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("kotik: letting go mid-rub says «keep going» and does not advance", async () => {
    await openLevel("vrach-kotik");
    const cotton = tool("cotton");
    place(cotton, 0, 800, 80, 80);
    activeZones = ["paw"];
    cotton.dispatchEvent(pointer("pointerdown", 40, 840));
    cotton.dispatchEvent(pointer("pointermove", 100, 400));
    cotton.dispatchEvent(pointer("pointermove", 150, 400));
    cotton.dispatchEvent(pointer("pointerup", 150, 400));
    expect(root.querySelector(".pr-guide__text")?.textContent).toBe("Води туда-сюда, не отпуская!");
    expect(dotsDone()).toBe(0);
  });

  it("pozhar-dom: pointercancel mid-rub drops the «rubbing» highlight and advances nothing", async () => {
    await openLevel("pozhar-dom");
    useTool("hose", "hydrant");
    expect(dotsDone()).toBe(1);
    const water = tool("water");
    place(water, 0, 800, 80, 80);
    activeZones = ["fire-a"];
    water.dispatchEvent(pointer("pointerdown", 40, 840));
    water.dispatchEvent(pointer("pointermove", 100, 400));
    water.dispatchEvent(pointer("pointermove", 200, 400));
    expect(water.classList.contains("is-busy")).toBe(true);
    water.dispatchEvent(pointer("pointercancel", 200, 400));
    expect(water.classList.contains("is-busy")).toBe(false);
    expect(water.style.transform).toBe("");
    expect(dotsDone()).toBe(1);
  });

  it("after the last step further drops do nothing and the level wins once", async () => {
    await openLevel("vrach-zayka");
    useTool("thermo", "mouth");
    useTool("blanket", "body");
    useTool("tea", "mouth");
    await winCard(2200);
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    vi.mocked(audio.play).mockClear();
    useTool("medicine", "mouth");
    await vi.advanceTimersByTimeAsync(1000);
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    expect(audio.play).not.toHaveBeenCalledWith("win");
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
  });
});

describe("professii shop", () => {
  it("magazin-1: taps fill the basket, a wrong thing is a miss, payment wins once", async () => {
    await openLevel("magazin-1");
    const apple = root.querySelector<HTMLElement>('.pr-shelf__item[data-id="apple"]')!;
    const pear = root.querySelector<HTMLElement>('.pr-shelf__item[data-id="pear"]')!;
    place(apple, 0, 0, 80, 80);
    place(pear, 100, 0, 80, 80);

    tap(apple);
    expect(root.querySelectorAll(".pr-basket__item")).toHaveLength(1);
    expect(root.querySelector('.pr-list__row[data-id="apple"]')?.classList.contains("is-done")).toBe(true);

    tap(pear);
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(root.querySelector(".pr-guide__text")?.textContent).toBe("Груша? Этого нет в списке.");

    // A taken thing cannot be taken again (no second miss).
    vi.mocked(audio.play).mockClear();
    tap(apple);
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    expect(root.querySelectorAll(".pr-basket__item")).toHaveLength(1);

    for (const id of ["banana", "carrot"]) {
      const node = root.querySelector<HTMLElement>(`.pr-shelf__item[data-id="${id}"]`)!;
      place(node, 0, 0, 80, 80);
      tap(node);
    }
    await vi.advanceTimersByTimeAsync(900);
    await microtasks();
    const till = root.querySelector(".pr-till")!;
    expect(till).not.toBeNull();
    const coins = [...root.querySelectorAll<HTMLElement>(".pr-coin")];
    expect(coins).toHaveLength(5);
    place(till, 0, 0, 100, 100);

    // A coin dropped off the till is nothing.
    place(coins[0]!, 0, 300, 50, 50);
    drag(coins[0]!, { x: 500, y: 500 });
    expect(root.querySelector(".pr-till__count")?.textContent).toBe("0");

    for (let i = 0; i < 3; i++) {
      const coin = root.querySelector<HTMLElement>(".pr-coin:not(.is-placed)")!;
      place(coin, 0, 300, 50, 50);
      drag(coin, { x: 50, y: 50 });
    }
    expect(root.querySelector(".pr-till__count")?.textContent).toBe("3");
    await winCard(1900);
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);

    // Spare coins after payment do nothing.
    vi.mocked(audio.play).mockClear();
    const spare = root.querySelector<HTMLElement>(".pr-coin:not(.is-placed)")!;
    place(spare, 0, 300, 50, 50);
    drag(spare, { x: 50, y: 50 });
    expect(root.querySelector(".pr-till__count")?.textContent).toBe("3");
    expect(audio.play).not.toHaveBeenCalledWith("win");
  });
});

describe("professii safety", () => {
  const thingNode = (id: string): Element => root.querySelector(`[data-thing="${id}"]`)!;
  const clickThing = (id: string): void => {
    thingNode(id).dispatchEvent(new Event("click", { bubbles: true }));
  };

  it("kuhnya: dangers are found once, safe things wiggle, finding all wins and locks", async () => {
    await openLevel("dom-kuhnya");
    clickThing("plita");
    expect(thingNode("plita").classList.contains("is-found")).toBe(true);
    expect(root.querySelectorAll(".pr-badge")).toHaveLength(1);
    expect(dotsDone()).toBe(1);

    clickThing("plita");
    expect(root.querySelectorAll(".pr-badge")).toHaveLength(1);
    expect(dotsDone()).toBe(1);

    clickThing("frukty");
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(thingNode("frukty").classList.contains("is-wiggle")).toBe(true);

    for (const id of ["chaynik", "nozh", "spichki", "himiya"]) clickThing(id);
    await winCard(3600);
    expect(root.querySelectorAll(".praise__card")).toHaveLength(1);
    // One safe tap is forgiven, so still three stars.
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);

    vi.mocked(audio.play).mockClear();
    clickThing("cvetok");
    expect(audio.play).not.toHaveBeenCalledWith("boing");
    expect(audio.play).not.toHaveBeenCalledWith("win");
  });
});

describe("professii cleanup", () => {
  it("dispose mid-level cancels timers and never sounds afterwards", async () => {
    await openLevel("vrach-zayka");
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.say).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    await microtasks();
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(root.querySelector(".pr-scene")).toBeNull();
  });
});
