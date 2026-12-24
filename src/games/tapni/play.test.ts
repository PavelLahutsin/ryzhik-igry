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
import { allFinds, SCENES, TOYS } from "./scenes";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

function pointer(type: string): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 5, clientY: 5 }) as PointerEvent;
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

describe("tapni play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    setHidden(false);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function score(): HTMLElement {
    return root.querySelector<HTMLElement>(".tp-score")!;
  }

  function tabs(): HTMLButtonElement[] {
    return [...root.querySelectorAll<HTMLButtonElement>(".tp-tab")];
  }

  it("mounts the first scene with every tab and a zero score", async () => {
    stop = mount(root);
    await microtasks();
    expect(tabs()).toHaveLength(SCENES.length + 1);
    expect(tabs()[0]!.classList.contains("is-on")).toBe(true);
    expect(tabs()[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(root.querySelector(`.tp-scene--${SCENES[0]!.id}`)).not.toBeNull();
    expect(root.querySelectorAll(".tp-spot")).toHaveLength(SCENES[0]!.spots.length);
    expect(score().textContent).toBe(`✦ 0/${allFinds().length}`);
  });

  it("tapping a thing plays its sound and counts the find only once", async () => {
    stop = mount(root);
    await microtasks();
    const spot = SCENES[0]!.spots[0]!;
    const node = root.querySelector<HTMLButtonElement>(`.tp-spot[data-id="${spot.id}"]`)!;
    node.click();
    expect(audio.playObject).toHaveBeenCalledWith(spot.id, spot.sound, "tapni");
    await microtasks();
    expect(score().textContent).toBe(`✦ 1/${allFinds().length}`);
    expect(JSON.parse(localStorage.getItem("ryzhik-igry:tapni:found") ?? "[]")).toEqual([`${SCENES[0]!.id}:${spot.id}`]);
    node.click();
    await microtasks();
    expect(score().textContent).toBe(`✦ 1/${allFinds().length}`);
  });

  it("a pointer tap and a keyboard click each count once, never twice", async () => {
    stop = mount(root);
    await microtasks();
    const [a, b] = [...root.querySelectorAll<HTMLButtonElement>(".tp-spot")];
    a!.dispatchEvent(pointer("pointerdown"));
    a!.dispatchEvent(pointer("pointerup"));
    a!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    b!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    await microtasks();
    expect(score().textContent).toBe(`✦ 2/${allFinds().length}`);
  });

  it("switching tabs swaps the scene, and the toys tab answers too", async () => {
    stop = mount(root);
    await microtasks();
    const last = tabs().at(-1)!;
    expect(last.getAttribute("aria-label")).toBe("Игрушки");
    last.click();
    expect(last.getAttribute("aria-pressed")).toBe("true");
    expect(tabs()[0]!.getAttribute("aria-pressed")).toBe("false");
    expect(root.querySelectorAll(".tp-toys .toy")).toHaveLength(TOYS.length);
    const toy = TOYS[0]!;
    root.querySelector<HTMLButtonElement>(`.tp-toys .toy[data-id="${toy.id}"]`)!.click();
    await microtasks();
    expect(score().textContent).toBe(`✦ 1/${allFinds().length}`);
    expect(JSON.parse(localStorage.getItem("ryzhik-igry:tapni:found") ?? "[]")).toEqual([`toys:${toy.id}`]);

    tabs()[2]!.click();
    expect(root.querySelector(`.tp-scene--${SCENES[2]!.id}`)).not.toBeNull();
    expect(root.querySelector(".tp-toys")).toBeNull();
    expect(root.querySelectorAll(".tp-spot")).toHaveLength(SCENES[2]!.spots.length);
  });

  it("dispose before finds.load or finds.add resolves never paints the detached score", async () => {
    stop = mount(root);
    const loadScore = score();
    stop();
    stop = undefined;
    await microtasks();
    expect(loadScore.textContent).toBe(`✦ 0/${allFinds().length}`);

    stop = mount(root);
    await microtasks();
    root.querySelector<HTMLButtonElement>(".tp-spot")!.click();
    const addScore = score();
    stop();
    stop = undefined;
    await microtasks();
    expect(addScore.textContent).toBe(`✦ 0/${allFinds().length}`);
    await vi.advanceTimersByTimeAsync(5000);
    expect(root.children).toHaveLength(0);
  });

  it("corrupt or mixed finds storage is normalized to real finds only", async () => {
    localStorage.setItem("ryzhik-igry:tapni:found", "{bad json");
    stop = mount(root);
    await microtasks();
    expect(score().textContent).toBe(`✦ 0/${allFinds().length}`);
    stop();
    root.replaceChildren();

    localStorage.setItem("ryzhik-igry:tapni:found", JSON.stringify([1, `${SCENES[0]!.id}:${SCENES[0]!.spots[0]!.id}`, "nope"]));
    stop = mount(root);
    await microtasks();
    expect(score().textContent).toBe(`✦ 1/${allFinds().length}`);
  });

  it("blur and a hidden tab leave nothing stuck; the next tap still answers", async () => {
    stop = mount(root);
    await microtasks();
    const [a, b] = [...root.querySelectorAll<HTMLButtonElement>(".tp-spot")];
    a!.click();
    window.dispatchEvent(new Event("blur"));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    setHidden(false);
    b!.dispatchEvent(pointer("pointercancel"));
    b!.click();
    await microtasks();
    expect(score().textContent).toBe(`✦ 2/${allFinds().length}`);
  });

  it("dispose removes the view and its tab listeners", async () => {
    stop = mount(root);
    await microtasks();
    const tab = tabs()[1]!;
    const stage = root.querySelector<HTMLElement>(".tp-stage")!;
    stop();
    stop = undefined;
    expect(root.children).toHaveLength(0);
    // A detached tab may still answer a click, but nothing re-attaches or throws.
    tab.click();
    expect(root.children).toHaveLength(0);
    expect(document.querySelector(".tp-stage")).toBeNull();
    expect(stage.isConnected).toBe(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(document.querySelector(".boot")).toBeNull();
  });
});

describe("tapni landscape tabs", () => {
  it("keeps the landscape tab column scrolling inside the screen", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/tapni/style.css", "utf8");
    expect(css).toMatch(/max-height: 500px[\s\S]*\.tp-tabs \{[\s\S]*overflow-y: auto/);
    expect(css).toMatch(/\.tp-tab \{[\s\S]*min-height: 56px/);
  });
});
