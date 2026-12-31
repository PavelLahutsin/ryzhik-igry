/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    star: vi.fn(),
    playObject: vi.fn(),
    setTheme: vi.fn(),
    theme: "test",
  },
}));

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { levels } from "./levels";
import { mount } from "./index";

// Настоящий setTimeout: ленивый чанк игры требует реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

async function microtasks(ready?: () => boolean): Promise<void> {
  const rounds = ready ? 100 : 20;
  for (let i = 0; i < rounds; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 5));
    for (let j = 0; j < 30; j++) await Promise.resolve();
    if (ready?.()) return;
  }
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function place(node: Element, x: number, y: number, w: number, h: number): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

const px = (node: HTMLElement, prop: "left" | "top" | "width" | "height"): number => parseFloat(node.style[prop]);

describe("mozaika play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let fireResize: () => void;
  let disconnects: number;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    const callbacks: ResizeObserverCallback[] = [];
    disconnects = 0;
    (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
      cb: ResizeObserverCallback;
      constructor(cb: ResizeObserverCallback) {
        this.cb = cb;
        callbacks.push(cb);
      }
      observe() {}
      unobserve() {}
      disconnect() {
        disconnects++;
      }
    };
    fireResize = () => callbacks.forEach((cb) => cb([], {} as ResizeObserver));
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    unpick();
    root.remove();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    setHidden(false);
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Open a level, give the area a real box and lay the pieces out. */
  async function open(route: string): Promise<void> {
    history.replaceState(null, "", route);
    stop = mount(root);
    await microtasks(() => !!root.querySelector(".mz-area, .mz-boot-retry:not([hidden])"));
    const area = root.querySelector<HTMLElement>(".mz-area")!;
    expect(area).not.toBeNull();
    vi.spyOn(area, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 500, 900));
    fireResize();
    expect(root.querySelector<HTMLElement>(".mz-board")!.style.width).not.toBe("");
  }

  function unlockAllBut(id: string): void {
    const done = levels.map((l) => l.id).filter((x) => x !== id);
    localStorage.setItem(
      "ryzhik-igry:mozaika:progress",
      JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((x) => [x, 1])) }),
    );
  }

  function piece(index: number): HTMLElement {
    return root.querySelector<HTMLElement>(`.mz-piece[data-index="${index}"]`)!;
  }

  /** The piece lies where its style says (the area box starts at 0,0). */
  function dragPiece(node: HTMLElement, to: { x: number; y: number }): void {
    place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
    const box = node.getBoundingClientRect();
    node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
    node.dispatchEvent(pointer("pointermove", to.x, to.y));
    node.dispatchEvent(pointer("pointerup", to.x, to.y));
  }

  function home(index: number): { x: number; y: number } {
    const board = root.querySelector<HTMLElement>(".mz-board")!;
    const slot = root.querySelector<HTMLElement>(`.mz-slot[data-index="${index}"]`)!;
    return {
      x: px(board, "left") + px(slot, "left") + px(slot, "width") / 2,
      y: px(board, "top") + px(slot, "top") + px(slot, "height") / 2,
    };
  }

  function misses(): number {
    return vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "miss").length;
  }

  it("dragging every piece home finishes the picture and opens the star card", async () => {
    await open("#/mozaika/play/1");
    const count = root.querySelectorAll(".mz-piece").length;
    expect(count).toBe(4);
    for (let i = 0; i < count; i++) {
      dragPiece(piece(i), home(i));
      expect(piece(i).classList.contains("is-placed")).toBe(true);
    }
    expect(audio.play).toHaveBeenCalledWith("snap");
    expect(root.querySelector(".mz-area")?.classList.contains("is-done")).toBe(true);
    expect(root.querySelector(".mz-continue")).toBeNull();
    await vi.advanceTimersByTimeAsync(350);
    const btn = root.querySelector<HTMLButtonElement>(".mz-continue")!;
    expect(btn.textContent).toBe("Продолжить");
    btn.click();
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
  });

  it("the place under a held piece lights up; a cancel or a drop puts the light out", async () => {
    await open("#/mozaika/play/1");
    const node = piece(0);
    const over = (): string[] => [...root.querySelectorAll<HTMLElement>(".mz-slot.is-over")].map((n) => n.dataset.index!);
    place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
    const box = node.getBoundingClientRect();
    const to = home(1);
    node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
    node.dispatchEvent(pointer("pointermove", to.x, to.y));
    expect(over()).toEqual(["1"]);
    node.dispatchEvent(pointer("pointercancel", to.x, to.y));
    expect(over()).toEqual([]);
    expect(misses()).toBe(0);

    dragPiece(node, home(0));
    expect(over()).toEqual([]);
    expect(root.querySelector('.mz-slot[data-index="0"]')!.classList.contains("is-filled")).toBe(true);
    // A filled place does not invite another piece.
    const next = piece(1);
    place(next, px(next, "left"), px(next, "top"), px(next, "width"), px(next, "height"));
    const b = next.getBoundingClientRect();
    next.dispatchEvent(pointer("pointerdown", b.left + b.width / 2, b.top + b.height / 2));
    next.dispatchEvent(pointer("pointermove", home(0).x, home(0).y));
    expect(over()).toEqual([]);
    next.dispatchEvent(pointer("pointercancel", 0, 0));
  });

  it("the finished picture moves to the middle and the button waits beside it", async () => {
    await open("#/mozaika/play/1");
    const board = root.querySelector<HTMLElement>(".mz-board")!;
    for (let i = 0; i < 4; i++) dragPiece(piece(i), home(i));
    expect(px(board, "top")).toBeGreaterThan(100);
    expect(px(board, "left") * 2 + px(board, "width")).toBeCloseTo(500, -1);
    expect(root.querySelector(".stage")!.classList.contains("is-ready")).toBe(false);
    await vi.advanceTimersByTimeAsync(350);
    expect(root.querySelector(".stage")!.classList.contains("is-ready")).toBe(true);
    // Turning the phone lays the picture out again, not the pieces.
    vi.spyOn(root.querySelector(".mz-area")!, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 560, 300));
    fireResize();
    expect(px(board, "height")).toBeLessThanOrEqual(268);
    expect(px(board, "height")).toBeGreaterThan(240);
  });

  it("a wrong cell counts a miss; off the board is free and wobbles back", async () => {
    await open("#/mozaika/play/1");
    dragPiece(piece(0), home(1));
    expect(misses()).toBe(1);
    expect(piece(0).classList.contains("is-placed")).toBe(false);
    dragPiece(piece(0), { x: 3000, y: 3000 });
    expect(misses()).toBe(1);
    expect(piece(0).classList.contains("is-nope")).toBe(true);
    dragPiece(piece(0), home(0));
    expect(piece(0).classList.contains("is-placed")).toBe(true);
  });

  it("a tap turns an upside-down piece over, then tap-tap puts it home", async () => {
    unlockAllBut("m23");
    const index = levels.findIndex((l) => l.id === "m23");
    await open(`#/mozaika/play/${index + 1}`);
    const node = root.querySelector<HTMLElement>(".mz-piece.is-flipped")!;
    expect(node).not.toBeNull();
    const i = Number(node.dataset.index);
    place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
    const box = node.getBoundingClientRect();
    node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
    node.dispatchEvent(pointer("pointerup", box.left + box.width / 2, box.top + box.height / 2));
    expect(node.classList.contains("is-flipped")).toBe(false);
    expect(node.classList.contains("is-selected")).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(node.style.transition).toContain("rotate 360ms");

    const to = home(i);
    document.dispatchEvent(pointer("pointerdown", to.x, to.y));
    document.dispatchEvent(pointer("pointerup", to.x, to.y));
    expect(node.classList.contains("is-placed")).toBe(true);
    expect(node.classList.contains("is-selected")).toBe(false);
    expect(misses()).toBe(0);
  });

  it("reduced motion turns a piece with no rotate transition", async () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    unlockAllBut("m23");
    const index = levels.findIndex((l) => l.id === "m23");
    await open(`#/mozaika/play/${index + 1}`);
    const node = root.querySelector<HTMLElement>(".mz-piece.is-flipped")!;
    place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
    const box = node.getBoundingClientRect();
    node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
    node.dispatchEvent(pointer("pointerup", box.left + box.width / 2, box.top + box.height / 2));
    expect(node.classList.contains("is-flipped")).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(node.style.transition).toBe("none");
  });

  it("blur and a hidden tab release a held piece without placing it", async () => {
    await open("#/mozaika/play/1");
    const node = piece(0);
    const hold = (): void => {
      place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
      const box = node.getBoundingClientRect();
      node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
      node.dispatchEvent(pointer("pointermove", home(0).x, home(0).y));
      expect(node.classList.contains("is-dragging")).toBe(true);
    };

    hold();
    window.dispatchEvent(new Event("blur"));
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    node.dispatchEvent(pointer("pointerup", home(0).x, home(0).y));
    expect(node.classList.contains("is-placed")).toBe(false);

    hold();
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    setHidden(false);
    expect(node.classList.contains("is-dragging")).toBe(false);
    node.dispatchEvent(pointer("pointerup", home(0).x, home(0).y));
    expect(node.classList.contains("is-placed")).toBe(false);
  });

  it("extra pieces belong in the basket, never on the board", async () => {
    unlockAllBut("m20");
    const index = levels.findIndex((l) => l.id === "m20");
    await open(`#/mozaika/play/${index + 1}`);
    const basket = root.querySelector<HTMLElement>(".mz-basket")!;
    expect(basket).not.toBeNull();
    const extras = [...root.querySelectorAll<HTMLElement>(".mz-piece.is-extra:not(.is-waiting)")];
    expect(extras.length).toBe(2);
    const basketAt = { x: px(basket, "left") + px(basket, "width") / 2, y: px(basket, "top") + px(basket, "height") / 2 };
    place(basket, px(basket, "left"), px(basket, "top"), px(basket, "width"), px(basket, "height"));

    dragPiece(extras[0]!, basketAt);
    expect(extras[0]!.classList.contains("is-binned")).toBe(true);
    expect(extras[0]!.classList.contains("is-placed")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("sparkle");
    expect(misses()).toBe(0);

    dragPiece(extras[1]!, home(0));
    expect(misses()).toBe(0);
    expect(extras[1]!.classList.contains("is-placed")).toBe(false);
    expect(root.querySelector(".hint")?.textContent).toContain("из другой картинки");

    dragPiece(piece(0), basketAt);
    expect(misses()).toBe(0);
    expect(piece(0).classList.contains("is-placed")).toBe(false);
    expect(root.querySelector(".hint")?.textContent).toContain("из нашей картинки");
  });

  it("dispose disconnects the observer and cancels pending timers and listeners", async () => {
    await open("#/mozaika/play/1");
    dragPiece(piece(0), home(1));
    stop!();
    stop = undefined;
    expect(disconnects).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(document.querySelector(".mz-continue")).toBeNull();
    window.dispatchEvent(new Event("blur"));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    fireResize();
  });

  it("a binned extra piece stays in the basket when the tray is laid out again", async () => {
    unlockAllBut("m20");
    const index = levels.findIndex((l) => l.id === "m20");
    await open(`#/mozaika/play/${index + 1}`);
    const basket = root.querySelector<HTMLElement>(".mz-basket")!;
    const extra = root.querySelector<HTMLElement>(".mz-piece.is-extra:not(.is-waiting)")!;
    const basketAt = { x: px(basket, "left") + px(basket, "width") / 2, y: px(basket, "top") + px(basket, "height") / 2 };
    place(basket, px(basket, "left"), px(basket, "top"), px(basket, "width"), px(basket, "height"));
    dragPiece(extra, basketAt);
    expect(extra.classList.contains("is-binned")).toBe(true);

    // A different window: the tray is scattered again and the basket moves.
    const area = root.querySelector<HTMLElement>(".mz-area")!;
    vi.spyOn(area, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 900, 500));
    fireResize();
    expect(px(extra, "left")).toBe(px(basket, "left"));
    expect(px(extra, "top")).toBe(px(basket, "top"));
  });

  it("keyboard: Enter picks a piece up, Enter on its place puts it home", async () => {
    await open("#/mozaika/play/1");
    const key = (key: string): KeyboardEvent => new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    const node = piece(0);
    node.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-selected")).toBe(true);
    const board = root.querySelector<HTMLElement>(".mz-board")!;
    const slot = root.querySelector<HTMLElement>('.mz-slot[data-index="0"]')!;
    place(slot, px(board, "left") + px(slot, "left"), px(board, "top") + px(slot, "top"), px(slot, "width"), px(slot, "height"));
    slot.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-placed")).toBe(true);
    expect(node.classList.contains("is-selected")).toBe(false);
    expect(misses()).toBe(0);
  });

  it("keyboard: Enter turns an upside-down piece, Enter on its place puts it home", async () => {
    unlockAllBut("m23");
    const index = levels.findIndex((l) => l.id === "m23");
    await open(`#/mozaika/play/${index + 1}`);
    const key = (key: string): KeyboardEvent => new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    const node = root.querySelector<HTMLElement>(".mz-piece.is-flipped")!;
    const i = Number(node.dataset.index);
    node.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-flipped")).toBe(false);
    expect(node.classList.contains("is-selected")).toBe(true);
    const board = root.querySelector<HTMLElement>(".mz-board")!;
    const slot = root.querySelector<HTMLElement>(`.mz-slot[data-index="${i}"]`)!;
    place(slot, px(board, "left") + px(slot, "left"), px(board, "top") + px(slot, "top"), px(slot, "width"), px(slot, "height"));
    slot.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-placed")).toBe(true);
    expect(misses()).toBe(0);
  });

  it("a held Enter neither picks a piece up nor puts it home", async () => {
    await open("#/mozaika/play/1");
    const repeat = (key: string): KeyboardEvent => new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, repeat: true });
    const key = (key: string): KeyboardEvent => new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    const node = piece(0);
    const e = repeat("Enter");
    node.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    expect(node.classList.contains("is-selected")).toBe(false);

    node.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-selected")).toBe(true);
    // A held key on the piece must not put it down again either.
    node.dispatchEvent(repeat("Enter"));
    expect(node.classList.contains("is-selected")).toBe(true);
    // A held key on its place must not put the piece home; a fresh press does.
    const board = root.querySelector<HTMLElement>(".mz-board")!;
    const slot = root.querySelector<HTMLElement>('.mz-slot[data-index="0"]')!;
    place(slot, px(board, "left") + px(slot, "left"), px(board, "top") + px(slot, "top"), px(slot, "width"), px(slot, "height"));
    slot.dispatchEvent(repeat("Enter"));
    expect(node.classList.contains("is-placed")).toBe(false);
    slot.dispatchEvent(key("Enter"));
    expect(node.classList.contains("is-placed")).toBe(true);
    expect(misses()).toBe(0);
  });

  it("a second finger lifting off the same piece does not forget the first one", async () => {
    await open("#/mozaika/play/1");
    const node = piece(0);
    place(node, px(node, "left"), px(node, "top"), px(node, "width"), px(node, "height"));
    const box = node.getBoundingClientRect();
    node.dispatchEvent(pointer("pointerdown", box.left + box.width / 2, box.top + box.height / 2));
    node.dispatchEvent(pointer("pointermove", home(0).x, home(0).y));
    expect(node.classList.contains("is-dragging")).toBe(true);
    // A stray pointerup from another finger on the same piece.
    node.dispatchEvent(Object.assign(new Event("pointerup", { bubbles: true, cancelable: true }), { pointerId: 2, clientX: box.left, clientY: box.top }));
    // The first finger is still held: blur must cancel its drag.
    window.dispatchEvent(new Event("blur"));
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    expect(node.classList.contains("is-placed")).toBe(false);
  });

  it("corrupt progress storage still opens the first picture", async () => {
    localStorage.setItem("ryzhik-igry:mozaika:progress", "{oops");
    await open("#/mozaika/play/1");
    expect(root.querySelectorAll(".mz-piece")).toHaveLength(4);
    dragPiece(piece(0), home(0));
    expect(piece(0).classList.contains("is-placed")).toBe(true);
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/mozaika/style.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
