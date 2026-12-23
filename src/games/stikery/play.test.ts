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
import { platform } from "../../shared/platform";
import { mount } from "./index";

const KEY = "stikery:picture";

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function place(node: Element, x: number, y: number, w = 40, h = 40): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 60));

describe("stikery play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    HTMLElement.prototype.setPointerCapture = () => {};
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    setHidden(false);
    vi.restoreAllMocks();
  });

  async function boot(): Promise<void> {
    stop = mount(root);
    await vi.waitFor(() => expect(root.querySelector(".sk-pick")).toBeTruthy());
  }

  function scene(): HTMLElement {
    return root.querySelector<HTMLElement>(".sk-scene")!;
  }

  function sceneBox(): void {
    vi.spyOn(scene(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, 200));
  }

  function pick(id: string): HTMLButtonElement {
    return root.querySelector<HTMLButtonElement>(`.sk-pick[data-id="${id}"]`)!;
  }

  function onPicture(): HTMLElement[] {
    return [...root.querySelectorAll<HTMLElement>(".sk-on")];
  }

  async function stored(): Promise<{ bg: string; items: Array<{ id: string; x: number; y: number }> }> {
    return (await platform.storage.get(KEY)) as { bg: string; items: Array<{ id: string; x: number; y: number }> };
  }

  function picks(): number {
    return vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "pick").length;
  }

  it("fills the tray and makes the scene keyboard focusable", async () => {
    await boot();
    expect(scene().getAttribute("tabindex")).toBe("0");
    expect(pick("d:cloud")).not.toBeNull();
    expect(pick("sun")).not.toBeNull();
    expect(root.querySelector(".sk-note")?.textContent).toContain("наклеек откроются");
  });

  it("a pointer tap chooses once; only a keyboard click toggles the choice", async () => {
    await boot();
    const cloud = pick("d:cloud");
    cloud.dispatchEvent(pointer("pointerdown", 5, 5));
    cloud.dispatchEvent(pointer("pointerup", 5, 5));
    cloud.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(cloud.classList.contains("is-chosen")).toBe(true);
    expect(root.querySelector(".sk-note")?.textContent).toContain("нажми на картинку");

    cloud.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(cloud.classList.contains("is-chosen")).toBe(false);
    cloud.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(cloud.classList.contains("is-chosen")).toBe(true);
  });

  it("the chosen sticker sticks by click and by Enter/Space, and Space never scrolls", async () => {
    await boot();
    sceneBox();
    pick("sun").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    scene().dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: 100, clientY: 60 }));
    expect(onPicture()).toHaveLength(1);
    expect(onPicture()[0]!.style.left).toBe("50%");
    expect(onPicture()[0]!.style.top).toBe("30%");
    expect((await stored()).items).toHaveLength(1);

    scene().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect((await stored()).items).toHaveLength(2);
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    scene().dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect((await stored()).items).toHaveLength(3);
    expect((await stored()).items[2]).toMatchObject({ x: 50, y: 50 });

    pick("sun").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    scene().dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
    expect((await stored()).items).toHaveLength(3);
  });

  it("placed stickers move and take off, and repaints never pile up handlers", async () => {
    await platform.storage.set(KEY, { bg: "lug", items: [{ id: "sun", x: 50, y: 50 }] });
    await boot();
    sceneBox();
    await vi.waitFor(() => expect(onPicture()).toHaveLength(1));
    let node = onPicture()[0]!;
    place(node, 80, 80);
    vi.mocked(audio.play).mockClear();
    node.dispatchEvent(pointer("pointerdown", 100, 100));
    node.dispatchEvent(pointer("pointermove", 150, 150));
    node.dispatchEvent(pointer("pointerup", 150, 150));
    expect(picks()).toBe(1);
    expect((await stored()).items[0]).toMatchObject({ x: 75, y: 75 });

    node = onPicture()[0]!;
    place(node, 130, 130);
    node.dispatchEvent(pointer("pointerdown", 150, 150));
    node.dispatchEvent(pointer("pointermove", 5000, 5000));
    node.dispatchEvent(pointer("pointerup", 5000, 5000));
    expect(onPicture()).toHaveLength(0);
    expect((await stored()).items).toHaveLength(0);
    expect(audio.play).toHaveBeenCalledWith("whoosh");

    stop!();
    stop = undefined;
    vi.mocked(audio.play).mockClear();
    node.dispatchEvent(pointer("pointerdown", 150, 150));
    expect(picks()).toBe(0);
  });

  it("blur and a hidden tab release a held sticker without moving or sticking it", async () => {
    await platform.storage.set(KEY, { bg: "lug", items: [{ id: "sun", x: 50, y: 50 }] });
    await boot();
    sceneBox();
    await vi.waitFor(() => expect(onPicture()).toHaveLength(1));
    const node = onPicture()[0]!;
    const hold = (): void => {
      place(node, 80, 80);
      node.dispatchEvent(pointer("pointerdown", 100, 100));
      node.dispatchEvent(pointer("pointermove", 150, 150));
      expect(node.classList.contains("is-dragging")).toBe(true);
    };

    hold();
    window.dispatchEvent(new Event("blur"));
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    node.dispatchEvent(pointer("pointerup", 150, 150));
    expect((await stored()).items[0]).toMatchObject({ x: 50, y: 50 });

    hold();
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    setHidden(false);
    expect(node.classList.contains("is-dragging")).toBe(false);
    node.dispatchEvent(pointer("pointerup", 150, 150));
    expect((await stored()).items[0]).toMatchObject({ x: 50, y: 50 });

    const tray = pick("d:cloud");
    place(tray, 0, 0);
    tray.dispatchEvent(pointer("pointerdown", 20, 20));
    tray.dispatchEvent(pointer("pointermove", 100, 100));
    expect(tray.classList.contains("is-dragging")).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(tray.classList.contains("is-dragging")).toBe(false);
    tray.dispatchEvent(pointer("pointerup", 100, 100));
    expect((await stored()).items).toHaveLength(1);
  });

  it("the background cycles and clear/undo stays consistent", async () => {
    await boot();
    sceneBox();
    const bgBtn = root.querySelector<HTMLButtonElement>('[aria-label^="Сменить фон"]')!;
    bgBtn.click();
    expect(scene().classList.contains("sk-bg--zima")).toBe(true);
    expect((await stored()).bg).toBe("zima");

    const clearBtn = root.querySelector<HTMLButtonElement>(".sk-tool.is-undo, .sk-tools .sk-tool:last-child")!;
    expect(clearBtn.disabled).toBe(true);
    pick("sun").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    scene().dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: 100, clientY: 100 }));
    expect(clearBtn.disabled).toBe(false);
    clearBtn.click();
    expect(onPicture()).toHaveLength(0);
    expect(clearBtn.getAttribute("aria-label")).toBe("Вернуть наклейки");
    clearBtn.click();
    expect(onPicture()).toHaveLength(1);
  });

  it("corrupt or overflowing picture storage is normalized", async () => {
    await platform.storage.set(KEY, "{bad json");
    await boot();
    expect(scene().classList.contains("sk-bg--lug")).toBe(true);
    expect(onPicture()).toHaveLength(0);
    stop!();
    stop = undefined;
    root.replaceChildren();

    localStorage.setItem("ryzhik-igry:" + KEY, JSON.stringify({ bg: "nope", items: [{ id: "sun", x: 500, y: -20 }, { id: 5 }, null, "x"] }));
    await boot();
    expect(onPicture()).toHaveLength(1);
    expect(onPicture()[0]!.style.left).toBe("96%");
    expect(onPicture()[0]!.style.top).toBe("4%");
    stop!();
    stop = undefined;
    root.replaceChildren();

    const many = Array.from({ length: 31 }, (_, i) => ({ id: "sun", x: 10 + i, y: 20 }));
    await platform.storage.set(KEY, { bg: "lug", items: many });
    await boot();
    expect(onPicture()).toHaveLength(30);
  });

  it("dispose before the picture loads leaves no tray, and after load detaches cleanly", async () => {
    stop = mount(root);
    stop();
    stop = undefined;
    await tick();
    expect(root.querySelector(".sk-pick")).toBeNull();
    expect(root.children).toHaveLength(0);

    await boot();
    const detachedScene = scene();
    const detachedPick = pick("d:cloud");
    stop!();
    stop = undefined;
    detachedScene.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    detachedPick.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    window.dispatchEvent(new Event("blur"));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    await tick();
    expect(document.querySelector(".sk-scene")).toBeNull();
  });

  it("a full picture keeps at most 30 stickers, dropping the oldest", async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ id: "sun", x: 10 + (i % 80), y: 20 }));
    await platform.storage.set(KEY, { bg: "lug", items: many });
    await boot();
    sceneBox();
    await vi.waitFor(() => expect(onPicture()).toHaveLength(30));
    pick("d:cloud").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    scene().dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1, clientX: 100, clientY: 100 }));
    const items = (await stored()).items;
    expect(items).toHaveLength(30);
    expect(items.at(-1)).toMatchObject({ id: "d:cloud", x: 50, y: 50 });
    expect(items[0]).toMatchObject({ x: 11 });
  });
});
