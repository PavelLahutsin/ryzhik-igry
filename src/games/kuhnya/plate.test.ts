/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false) },
}));

import { audio } from "../../shared/audio";
import { INGREDIENT_IDS, INGREDIENTS, SAY } from "./logic";
import { mount, PLATE_HOLD_MS } from "./index";

function place(node: Element, x: number, y: number, w = 80, h = 80): void {
  vi.spyOn(node, "getBoundingClientRect").mockReturnValue(new DOMRect(x, y, w, h));
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

/** Drop `node` so its centre lands on `to`. The node's box must already be placed. */
function drag(node: HTMLElement, to: { x: number; y: number }): void {
  const box = node.getBoundingClientRect();
  const from = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  node.dispatchEvent(pointer("pointerdown", from.x, from.y));
  node.dispatchEvent(pointer("pointermove", to.x, to.y));
  node.dispatchEvent(pointer("pointerup", to.x, to.y));
}

describe("kuhnya plate", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    HTMLElement.prototype.setPointerCapture = () => {};
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
  });

  afterEach(() => {
    stop?.();
    root.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function food(name: string): HTMLElement {
    const node = [...root.querySelectorAll<HTMLElement>(".kt-food")].find((n) => n.getAttribute("aria-label") === name);
    if (!node) throw new Error(`no ${name}`);
    return node;
  }

  function parkTools(): void {
    for (const n of root.querySelectorAll(".kt-tool, .kt-bin")) place(n, 3000, 3000, 8, 8);
  }

  it("keeps every product, draws the pantry large, and lands food on the plate", async () => {
    expect(PLATE_HOLD_MS).toBeGreaterThanOrEqual(6000);
    const names = [...root.querySelectorAll(".kt-food")].map((n) => n.getAttribute("aria-label"));
    expect(names).toEqual(INGREDIENT_IDS.map((id) => INGREDIENTS[id].name));
    for (const n of root.querySelectorAll<HTMLElement>(".kt-food")) expect(n.style.touchAction).toBe("pan-x");

    place(root.querySelector(".kt-guest")!, 0, 0, 400, 400);
    parkTools();
    const apple = food("Яблоко");
    place(apple, 0, 500, 90, 90);
    drag(apple, { x: 200, y: 200 });

    const served = root.querySelector(".kt-served")!;
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
    expect(served.querySelector(".kt-dish")?.classList.contains("is-land")).toBe(true);
    expect(audio.play).toHaveBeenCalledWith("munch");
    expect(root.querySelectorAll(".kt-food")).toHaveLength(14);

    const pear = food("Груша");
    place(pear, 100, 500, 90, 90);
    drag(pear, { x: 180, y: 180 });
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");

    await vi.advanceTimersByTimeAsync(900);
    expect(root.querySelector(".kt-guest__fig")?.className).toContain("is-yum");
    expect(SAY.yum).toContain(root.querySelector(".kt-bubble")?.textContent);

    root.querySelector<HTMLButtonElement>('[data-id="mishka"]')!.click();
    expect(served.querySelector(".kt-dish")).toBeNull();

    await vi.advanceTimersByTimeAsync(1500);
    place(pear, 100, 500, 90, 90);
    drag(pear, { x: 200, y: 160 });
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Груша");
    expect(served.classList.contains("is-leaving")).toBe(false);

    await vi.advanceTimersByTimeAsync(PLATE_HOLD_MS - 1);
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Груша");
    expect(served.classList.contains("is-leaving")).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(served.classList.contains("is-leaving")).toBe(true);
    expect(served.querySelector(".kt-dish")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(500);
    expect(served.querySelector(".kt-dish")).toBeNull();
  });

  it("still cooks in a pan and then puts the finished dish on the plate", async () => {
    const fry = root.querySelector(".kt-tool--fry")!;
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");

    await vi.advanceTimersByTimeAsync(1700);
    const cooked = fry.querySelector<HTMLElement>(".kt-dish");
    expect(cooked?.getAttribute("aria-label")).toBe("Жареное: яблоко");
    expect(cooked?.classList.contains("is-fried")).toBe(true);

    place(root.querySelector(".kt-guest")!, 0, 0, 400, 400);
    place(fry, 3000, 3000, 8, 8);
    place(cooked!, 0, 400, 60, 60);
    drag(cooked!, { x: 200, y: 200 });
    expect(fry.querySelector(".kt-dish")).toBeNull();
    expect(root.querySelector(".kt-served .kt-dish")?.getAttribute("aria-label")).toBe("Жареное: яблоко");

    await vi.advanceTimersByTimeAsync(900);
    expect(root.querySelector(".kt-guest__fig")?.className).toMatch(/is-(yum|love|ok|yuck|raw|sour|spicy|burnt)/);
    expect(root.querySelectorAll(".kt-food")).toHaveLength(14);
  });
});
