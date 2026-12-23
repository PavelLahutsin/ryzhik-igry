/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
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

import { platform } from "../../shared/platform";
import { getShape } from "../teni/shape-registry";
import { DECOR_NAMES, mount } from "./index";

const KEY = "stikery:picture";
const DECOR = Object.keys(DECOR_NAMES);

describe("stikery shape-loader (cold decor, saved d: item, keyboard repeat)", () => {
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
    vi.restoreAllMocks();
  });

  async function boot(): Promise<void> {
    stop = mount(root);
    await vi.waitFor(() => expect(root.querySelector(".sk-pick")).toBeTruthy());
  }

  const pick = (id: string): HTMLButtonElement => root.querySelector<HTMLButtonElement>(`.sk-pick[data-id="${id}"]`)!;
  const scene = (): HTMLElement => root.querySelector<HTMLElement>(".sk-scene")!;
  const onPicture = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(".sk-on")];
  const count = async (): Promise<number> => {
    const pic = (await platform.storage.get(KEY)) as { items?: unknown[] } | null;
    return pic?.items?.length ?? 0;
  };

  it("the shape registry is cold, yet every decor shelf item shows a painted <img> and its Russian name", async () => {
    expect(getShape("cloud")).toBeUndefined();
    expect(getShape("fir")).toBeUndefined();
    await boot();
    expect(getShape("cloud")).toBeUndefined();
    for (const id of DECOR) {
      const b = pick(`d:${id}`);
      expect(b, id).toBeTruthy();
      expect(b.getAttribute("aria-label"), id).toBe(DECOR_NAMES[id]);
      const img = b.querySelector("img.art-img");
      expect(img, id).toBeTruthy();
      expect(img!.getAttribute("src"), id).toBeTruthy();
    }
  });

  it("restoring a saved d: decor item renders its painted <img> and name", async () => {
    await platform.storage.set(KEY, { bg: "lug", items: [{ id: "d:cloud", x: 40, y: 60 }] });
    await boot();
    await vi.waitFor(() => expect(onPicture()).toHaveLength(1));
    const node = onPicture()[0]!;
    expect(node.getAttribute("aria-label")).toBe("Тучка");
    expect(node.querySelector("img.art-img")).toBeTruthy();
    expect(node.style.left).toBe("40%");
    expect(node.style.top).toBe("60%");
  });

  it("a held Enter/Space (repeat) does not stick duplicates; a fresh press does", async () => {
    await boot();
    pick("d:cloud").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(await count()).toBe(0);

    scene().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true }));
    expect(await count()).toBe(0);
    scene().dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true, repeat: true }));
    expect(await count()).toBe(0);

    scene().dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(await count()).toBe(1);
    scene().dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(await count()).toBe(2);
    expect(onPicture()).toHaveLength(2);
  });
});
