/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Декорации держатся «в пути», пока тест про уход их не отпустит: иначе
// кэш чанка резолвится сразу и рисует кухню ещё до ухода.
const sceneGate = vi.hoisted(() => {
  let open!: () => void;
  const gate = new Promise<void>((r) => { open = r; });
  return { gate, open: () => open() };
});
vi.mock("./scene", async (importOriginal) => {
  await sceneGate.gate;
  return importOriginal<typeof import("./scene")>();
});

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
import { mount } from "./index";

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

/** A finger tap: down and up in the same spot (the shelf answers with onTap). */
function tap(node: HTMLElement): void {
  const box = node.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  node.dispatchEvent(pointer("pointerdown", x, y));
  node.dispatchEvent(pointer("pointerup", x, y));
}

function click(node: Element): void {
  node.dispatchEvent(new Event("click", { bubbles: true }));
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

describe("kuhnya play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLElement.prototype.setPointerCapture = () => {};
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    unpick();
    // A tap-tap drop arms a one-shot click trap on document: consume it here,
    // so the next test's first click is not swallowed by the previous one.
    document.dispatchEvent(new Event("click"));
    root.remove();
    setHidden(false);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function food(name: string): HTMLElement {
    const node = [...root.querySelectorAll<HTMLElement>(".kt-food")].find((n) => n.getAttribute("aria-label") === name);
    if (!node) throw new Error(`no ${name}`);
    return node;
  }

  function tool(op: string): HTMLElement {
    return root.querySelector<HTMLElement>(`.kt-tool--${op}`)!;
  }

  function parkTools(): void {
    for (const n of root.querySelectorAll(".kt-tool, .kt-bin")) place(n, 3000, 3000, 8, 8);
  }

  function guest(): void {
    place(root.querySelector(".kt-guest")!, 0, 0, 400, 400);
  }

  function picks(): number {
    return vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "pick").length;
  }

  it("repaints replace dish handlers instead of piling them up, and dispose removes them", async () => {
    const fry = tool("fry");
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    await vi.advanceTimersByTimeAsync(1700);
    const cooked = fry.querySelector<HTMLElement>(".kt-dish")!;
    place(root.querySelector(".kt-bin")!, 0, 0, 120, 120);
    place(fry, 3000, 3000, 8, 8);
    place(cooked, 0, 400, 60, 60);
    drag(cooked, { x: 60, y: 60 });
    expect(fry.querySelector(".kt-dish")).toBeNull();

    const pear = food("Груша");
    place(fry, 0, 0, 220, 160);
    place(root.querySelector(".kt-bin")!, 3000, 3000, 8, 8);
    place(pear, 0, 400, 80, 80);
    drag(pear, { x: 80, y: 80 });
    await vi.advanceTimersByTimeAsync(1700);
    const dish = fry.querySelector<HTMLElement>(".kt-dish")!;
    place(dish, 0, 400, 60, 60);
    vi.mocked(audio.play).mockClear();
    dish.dispatchEvent(pointer("pointerdown", 30, 430));
    dish.dispatchEvent(pointer("pointercancel", 30, 430));
    expect(picks()).toBe(1);

    stop!();
    stop = undefined;
    vi.mocked(audio.play).mockClear();
    dish.dispatchEvent(pointer("pointerdown", 30, 430));
    expect(picks()).toBe(0);
  });

  it("a new ingredient cancels the busy blender timer instead of cooking early", async () => {
    const blend = tool("blend");
    place(blend, 0, 0, 200, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--blend), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    blend.click();
    expect(blend.classList.contains("is-busy")).toBe(true);
    await vi.advanceTimersByTimeAsync(700);

    const pear = food("Груша");
    place(pear, 100, 400, 80, 80);
    drag(pear, { x: 80, y: 80 });
    expect(blend.classList.contains("is-busy")).toBe(false);
    // The old 1500 ms timer must not finish the new contents at its own deadline.
    await vi.advanceTimersByTimeAsync(1000);
    expect([...blend.querySelectorAll(".kt-dish")].map((n) => n.getAttribute("aria-label"))).toEqual(["Яблоко", "Груша"]);
    expect(blend.classList.contains("is-busy")).toBe(false);

    blend.click();
    await vi.advanceTimersByTimeAsync(1500);
    expect(blend.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Коктейль");
  });

  it("blur, a hidden tab and pointercancel release a held drag without feeding", async () => {
    guest();
    parkTools();
    const served = root.querySelector(".kt-served")!;
    const apple = food("Яблоко");
    place(apple, 0, 500, 90, 90);

    apple.dispatchEvent(pointer("pointerdown", 45, 545));
    apple.dispatchEvent(pointer("pointermove", 200, 200));
    expect(apple.classList.contains("is-dragging")).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(apple.classList.contains("is-dragging")).toBe(false);
    expect(apple.style.transform).toBe("");
    apple.dispatchEvent(pointer("pointerup", 200, 200));
    expect(served.querySelector(".kt-dish")).toBeNull();

    apple.dispatchEvent(pointer("pointerdown", 45, 545));
    apple.dispatchEvent(pointer("pointermove", 200, 200));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    setHidden(false);
    expect(apple.classList.contains("is-dragging")).toBe(false);
    apple.dispatchEvent(pointer("pointerup", 200, 200));
    expect(served.querySelector(".kt-dish")).toBeNull();

    apple.dispatchEvent(pointer("pointerdown", 45, 545));
    apple.dispatchEvent(pointer("pointermove", 200, 200));
    apple.dispatchEvent(pointer("pointercancel", 200, 200));
    expect(apple.classList.contains("is-dragging")).toBe(false);
    apple.dispatchEvent(pointer("pointerup", 200, 200));
    expect(served.querySelector(".kt-dish")).toBeNull();
  });

  it("a busy guest refuses a second dish, and switching guests clears the plate", async () => {
    guest();
    parkTools();
    const served = root.querySelector(".kt-served")!;
    const apple = food("Яблоко");
    place(apple, 0, 500, 90, 90);
    drag(apple, { x: 200, y: 200 });
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
    const pear = food("Груша");
    place(pear, 100, 500, 90, 90);
    drag(pear, { x: 200, y: 200 });
    expect(served.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");

    await vi.advanceTimersByTimeAsync(900);
    expect(root.querySelector(".kt-guest__fig")?.className).toContain("is-yum");
    root.querySelector<HTMLButtonElement>('[data-id="mishka"]')!.click();
    expect(served.querySelector(".kt-dish")).toBeNull();
    expect(root.querySelector<HTMLImageElement>(".kt-guest__fig")?.alt).toBe("Мишка");
    await vi.advanceTimersByTimeAsync(2000);
    expect(served.querySelector(".kt-dish")).toBeNull();
  });

  it("the board answers Enter and Space from the keyboard, and Space never scrolls", async () => {
    const cut = tool("cut");
    place(cut, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--cut), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    cut.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    cut.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    cut.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(cut.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Нарезанное: яблоко");
    expect(cut.querySelector(".kt-dish")?.classList.contains("is-cut")).toBe(true);
  });

  it("keyboard: Enter picks a food, Enter on the pan puts it in; a held key does not repeat", async () => {
    const fry = tool("fry");
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);

    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true }));
    expect(apple.classList.contains("is-selected")).toBe(false);
    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(true);

    fry.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(false);
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
  });

  it("tap-tap: a cooked dish goes into the bin by two taps (the bin is not a click-eating button)", async () => {
    const fry = tool("fry");
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    await vi.advanceTimersByTimeAsync(1700);

    const cooked = fry.querySelector<HTMLElement>(".kt-dish")!;
    const bin = root.querySelector<HTMLElement>(".kt-bin")!;
    place(cooked, 0, 400, 60, 60);
    place(bin, 0, 0, 120, 120);
    place(fry, 3000, 3000, 8, 8);
    // Tap the dish: it is picked up.
    cooked.dispatchEvent(pointer("pointerdown", 30, 430));
    cooked.dispatchEvent(pointer("pointerup", 30, 430));
    expect(cooked.classList.contains("is-selected")).toBe(true);
    // Tap the bin: the dish is thrown away, the bin's own click never fires.
    vi.mocked(audio.play).mockClear();
    bin.dispatchEvent(pointer("pointerdown", 60, 60));
    bin.dispatchEvent(pointer("pointerup", 60, 60));
    bin.dispatchEvent(new Event("click", { bubbles: true }));
    expect(fry.querySelector(".kt-dish")).toBeNull();
    expect(audio.play).toHaveBeenCalledWith("whoosh");
    expect(root.querySelector(".hint")).toBeNull();
    await vi.advanceTimersByTimeAsync(500);
  });

  it("dispose guards async finds and pending timers after the kitchen is gone", async () => {
    localStorage.setItem("ryzhik-igry:kuhnya:found", JSON.stringify(["ryzhik:yum"]));
    stop!();
    stop = undefined;
    root.replaceChildren();
    stop = mount(root);
    const loadScore = root.querySelector<HTMLElement>(".list__score")!;
    stop();
    stop = undefined;
    for (let i = 0; i < 30; i++) await Promise.resolve();
    expect(loadScore.textContent).toBe("✦ 0/48");

    root.replaceChildren();
    stop = mount(root);
    guest();
    parkTools();
    const apple = food("Яблоко");
    place(apple, 0, 500, 90, 90);
    drag(apple, { x: 200, y: 200 });
    // Run the reaction timer without flushing the finds.add promise it starts.
    vi.advanceTimersByTime(900);
    const addScore = root.querySelector<HTMLElement>(".list__score")!;
    stop();
    stop = undefined;
    for (let i = 0; i < 30; i++) await Promise.resolve();
    expect(addScore.textContent).toBe("✦ 0/48");
    await vi.advanceTimersByTimeAsync(6000);
    expect(document.querySelector(".kt-served .kt-dish")).toBeNull();
  });

  it("уход с чистого сохранения снимает таймер первой подсказки", async () => {
    for (let i = 0; i < 30; i++) await Promise.resolve();
    expect(root.querySelector(".hint")?.textContent).toContain("Положи еду");
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(5000);
    expect(vi.getTimerCount()).toBe(0);
    expect(document.querySelector(".game--kuhnya")).toBeNull();
  });

  it("corrupt finds storage falls back to zero and shows the gentle hint", async () => {
    localStorage.setItem("ryzhik-igry:kuhnya:found", "{bad json");
    stop!();
    stop = undefined;
    root.replaceChildren();
    stop = mount(root);
    for (let i = 0; i < 30; i++) await Promise.resolve();
    expect(root.querySelector(".list__score")?.textContent).toBe("✦ 0/48");
    expect(root.querySelector(".hint")?.textContent).toContain("Положи еду");
    await vi.advanceTimersByTimeAsync(4600);
    expect(root.querySelector(".hint")).toBeNull();
  });

  it("a full tool asks to take the cooked dish first; the bin takes it away", async () => {
    const fry = tool("fry");
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    await vi.advanceTimersByTimeAsync(1700);
    const pear = food("Груша");
    place(pear, 100, 400, 80, 80);
    drag(pear, { x: 80, y: 80 });
    expect(root.querySelector(".hint")?.textContent).toBe("Сначала забери готовое!");
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Жареное: яблоко");
    expect(root.querySelectorAll(".kt-food")).toHaveLength(14);

    const cooked = fry.querySelector<HTMLElement>(".kt-dish")!;
    place(root.querySelector(".kt-bin")!, 0, 0, 120, 120);
    place(fry, 3000, 3000, 8, 8);
    place(cooked, 0, 400, 60, 60);
    drag(cooked, { x: 60, y: 60 });
    expect(fry.querySelector(".kt-dish")).toBeNull();
    expect(audio.play).toHaveBeenCalledWith("whoosh");
  });

  it("unmount before the scenery chunk arrives never paints into a gone kitchen", async () => {
    // The scene import is still pending: dispose first, then let it resolve.
    const back = root.querySelector(".kt-guest__back")!;
    const tableArt = root.querySelector(".kt-table__art")!;
    stop!();
    stop = undefined;
    sceneGate.open();
    await vi.advanceTimersByTimeAsync(2000);
    expect(back.innerHTML).toBe("");
    expect(tableArt.innerHTML).toBe("");
  });

  it("keyboard: a held Enter on the bin does not repeat; Enter puts the picked food away", () => {
    const bin = root.querySelector<HTMLElement>(".kt-bin")!;
    place(bin, 0, 0, 120, 120);
    for (const n of root.querySelectorAll(".kt-tool, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    apple.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(true);
    bin.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, repeat: true }));
    expect(apple.classList.contains("is-selected")).toBe(true); // a held key does nothing
    bin.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(apple.classList.contains("is-selected")).toBe(false);
  });

  it("a second finger on the same food is ignored while the first one drags", () => {
    const fry = tool("fry");
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    apple.dispatchEvent(pointer("pointerdown", 40, 440));
    apple.dispatchEvent(pointer("pointermove", 80, 80));
    const moved = apple.style.transform;
    expect(moved).not.toBe("");
    const secondMove = Object.assign(new Event("pointermove", { bubbles: true, cancelable: true }), { pointerId: 2, clientX: 500, clientY: 500 }) as PointerEvent;
    apple.dispatchEvent(secondMove);
    expect(apple.style.transform).toBe(moved); // the other finger moves nothing
    const secondUp = Object.assign(new Event("pointerup", { bubbles: true, cancelable: true }), { pointerId: 2, clientX: 500, clientY: 500 }) as PointerEvent;
    apple.dispatchEvent(secondUp);
    expect(apple.classList.contains("is-dragging")).toBe(true); // still dragging with finger one
    apple.dispatchEvent(pointer("pointerup", 80, 80));
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
  });

  // ------------------------------------------------ v22: tap a tool, tap food, feed
  function station(): HTMLElement {
    return root.querySelector<HTMLElement>(".kt-station")!;
  }
  function step(): string | null | undefined {
    return root.querySelector(".kt-step__text")?.textContent;
  }
  function servedDish(): Element | null {
    return root.querySelector(".kt-served .kt-dish");
  }
  function shelf(name: string): HTMLElement {
    const node = food(name);
    place(node, 0, 500, 90, 90);
    return node;
  }

  it("the step line starts with a choice, not with an error", () => {
    expect(step()).toBe("Выбери доску, сковородку, кастрюлю или блендер — или нажми на еду!");
    expect(station().hidden).toBe(true);
    expect(root.querySelector(".kt-step__go")?.hasAttribute("hidden")).toBe(true);
  });

  it.each([
    ["cut", "на доске"],
    ["fry", "в сковородке"],
    ["boil", "в кастрюле"],
    ["blend", "в блендере"],
  ])("tapping the empty %s makes it the big station; a tap on food lands right in it", (op, placeName) => {
    const t = tool(op);
    click(t);
    expect(t.classList.contains("is-active")).toBe(true);
    expect(station().hidden).toBe(false);
    expect(station().classList.contains(`kt-station--${op}`)).toBe(true);
    expect(station().querySelector(".kt-station__art img, .kt-station__art svg")).not.toBeNull();
    expect(root.querySelector(".kt-bubble")?.textContent).toBe("Давай готовить! Что положим?");
    expect(audio.say).toHaveBeenCalledWith("v25");
    expect(step()).toBe(`Нажми на овощи или фрукты — они появятся ${placeName}!`);

    tap(shelf("Морковка"));
    expect(t.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Морковка");
    expect(station().querySelector(".kt-station__slot .kt-dish")?.getAttribute("aria-label")).toBe("Морковка");
    expect(root.querySelector(".kt-food.is-selected")).toBeNull();
  });

  it("the board shows the knife, cut marks and slices on the third tap; the guest is fed by a tap", () => {
    const cut = tool("cut");
    expect(cut.querySelector(".kt-tool__knife")).not.toBeNull();
    click(cut);
    tap(shelf("Морковка"));
    expect(step()).toBe("Нажимай на доску — режем!");
    expect(station().querySelector(".kt-station__knife")).not.toBeNull();

    click(cut);
    expect(cut.classList.contains("is-chop")).toBe(true);
    expect(station().classList.contains("is-chop")).toBe(true);
    expect(cut.querySelectorAll(".kt-cutline")).toHaveLength(1);
    expect(station().querySelectorAll(".kt-cutline")).toHaveLength(1);
    click(cut);
    expect(cut.querySelectorAll(".kt-cutline")).toHaveLength(2);
    click(cut);
    expect(cut.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Нарезанное: морковка");
    expect(cut.querySelector(".kt-dish")?.classList.contains("is-cut")).toBe(true);
    expect(cut.querySelectorAll(".kt-cutline")).toHaveLength(0);
    expect(station().querySelectorAll(".kt-cutline")).toHaveLength(0);
    expect(station().querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Нарезанное: морковка");
    expect(step()).toBe("Готово! Нажми на гостя, чтобы угостить!");
    expect(root.querySelector<HTMLButtonElement>(".kt-step__go")?.hidden).toBe(false);
    expect(root.querySelector(".kt-plate")?.classList.contains("is-call")).toBe(true);

    guest();
    click(root.querySelector(".kt-guest__stand")!);
    expect(servedDish()?.getAttribute("aria-label")).toBe("Нарезанное: морковка");
    expect(cut.querySelector(".kt-dish")).toBeNull();
    expect(station().querySelector(".kt-dish")).toBeNull();
    expect(step()).toBe("Нажми на овощи или фрукты — они появятся на доске!");
  });

  it("the pan fries with fire and steam, and the plate serves the finished dish", async () => {
    const fry = tool("fry");
    click(fry);
    expect(fry.querySelector(".kt-tool__fire")).not.toBeNull();
    tap(shelf("Яблоко"));
    expect(fry.classList.contains("is-busy")).toBe(true);
    expect(station().classList.contains("is-busy")).toBe(true);
    expect(step()).toBe("Жарим! Подожди немножко…");
    await vi.advanceTimersByTimeAsync(1700);
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Жареное: яблоко");
    expect(fry.classList.contains("is-busy")).toBe(false);
    expect(step()).toBe("Готово! Нажми на гостя, чтобы угостить!");

    guest();
    click(root.querySelector(".kt-plate")!);
    expect(servedDish()?.getAttribute("aria-label")).toBe("Жареное: яблоко");
    expect(fry.querySelector(".kt-dish")).toBeNull();
  });

  it("the pot takes three things by taps, boils them into soup and serves by «Угостить!»", async () => {
    const boil = tool("boil");
    click(boil);
    tap(shelf("Морковка"));
    tap(shelf("Картошка"));
    tap(shelf("Грибок"));
    expect(boil.querySelectorAll(".kt-dish")).toHaveLength(3);
    expect(station().querySelectorAll(".kt-station__slot .kt-dish")).toHaveLength(3);
    expect(step()).toBe("Варим! Подожди немножко…");
    await vi.advanceTimersByTimeAsync(1700);
    expect(boil.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Суп");
    expect(station().querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Суп");

    guest();
    click(root.querySelector(".kt-step__go")!);
    expect(servedDish()?.getAttribute("aria-label")).toBe("Суп");
    expect(boil.querySelector(".kt-dish")).toBeNull();
  });

  it("the blender takes up to three taps, whips when tapped, and the station serves when ready", async () => {
    const blend = tool("blend");
    click(blend);
    tap(shelf("Яблоко"));
    tap(shelf("Банан"));
    expect(blend.querySelectorAll(".kt-dish")).toHaveLength(2);
    expect(step()).toBe("Добавь ещё или нажми на блендер!");
    click(blend);
    expect(blend.classList.contains("is-busy")).toBe(true);
    expect(station().classList.contains("is-busy")).toBe(true);
    expect(step()).toBe("Взбиваем! Подожди немножко…");
    await vi.advanceTimersByTimeAsync(1500);
    expect(blend.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Коктейль");
    expect(step()).toBe("Готово! Нажми на гостя, чтобы угостить!");

    guest();
    click(station());
    expect(servedDish()?.getAttribute("aria-label")).toBe("Коктейль");
    expect(blend.querySelector(".kt-dish")).toBeNull();
  });

  it("the big station chops just like the small board", () => {
    const cut = tool("cut");
    click(cut);
    tap(shelf("Яблоко"));
    click(station());
    click(station());
    expect(cut.querySelectorAll(".kt-cutline")).toHaveLength(2);
    click(station());
    expect(cut.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Нарезанное: яблоко");
  });

  it("a full board refuses a second tap gently: the food is picked for tap-tap instead", () => {
    const cut = tool("cut");
    click(cut);
    tap(shelf("Яблоко"));
    const pear = shelf("Груша");
    tap(pear);
    expect(cut.querySelectorAll(".kt-dish")).toHaveLength(1);
    expect(pear.classList.contains("is-selected")).toBe(true);
  });

  it("drag and tap-tap still work while another tool is the active station", () => {
    const cut = tool("cut");
    const fry = tool("fry");
    click(cut);
    place(fry, 0, 0, 220, 160);
    for (const n of root.querySelectorAll(".kt-tool:not(.kt-tool--fry), .kt-bin, .kt-guest")) place(n, 3000, 3000, 8, 8);
    const apple = food("Яблоко");
    place(apple, 0, 400, 80, 80);
    drag(apple, { x: 80, y: 80 });
    expect(fry.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
    expect(fry.classList.contains("is-active")).toBe(true);
    expect(cut.classList.contains("is-active")).toBe(false);
    expect(station().classList.contains("kt-station--fry")).toBe(true);

    // Tap-tap: tap a food, then tap the pot — the old way still puts it in.
    const boil = tool("boil");
    place(boil, 0, 0, 220, 160);
    place(fry, 3000, 3000, 8, 8);
    const pear = food("Груша");
    place(pear, 0, 400, 80, 80);
    tap(pear);
    expect(pear.classList.contains("is-selected")).toBe(true);
    tap(boil);
    expect(pear.classList.contains("is-selected")).toBe(false);
    expect(boil.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Груша");
  });

  it("a drop on the big station goes into its tool", () => {
    const cut = tool("cut");
    click(cut);
    place(station(), 0, 0, 172, 150);
    for (const n of root.querySelectorAll(".kt-tool, .kt-bin")) place(n, 3000, 3000, 8, 8);
    place(root.querySelector(".kt-guest")!, 0, 0, 400, 400);
    const apple = food("Яблоко");
    place(apple, 0, 500, 90, 90);
    drag(apple, { x: 80, y: 70 });
    expect(cut.querySelector(".kt-dish")?.getAttribute("aria-label")).toBe("Яблоко");
    expect(servedDish()).toBeNull();
  });

  it("leaving after a tap-cooked meal keeps no timers behind", async () => {
    const fry = tool("fry");
    click(fry);
    tap(shelf("Яблоко"));
    await vi.advanceTimersByTimeAsync(1700);
    guest();
    click(root.querySelector(".kt-guest__stand")!);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(6000);
    expect(document.querySelector(".kt-station")).toBeNull();
    expect(document.querySelector(".kt-step")).toBeNull();
  });
});
