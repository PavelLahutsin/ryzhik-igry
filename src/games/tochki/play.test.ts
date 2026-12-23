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
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { levels } from "./levels";
import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId: 1, clientX: x, clientY: y }) as PointerEvent;
}

function tap(svg: SVGSVGElement, x: number, y: number): void {
  svg.dispatchEvent(pointer("pointerdown", x, y));
  svg.dispatchEvent(pointer("pointerup", x, y));
}

function setHidden(value: boolean): void {
  Object.defineProperty(document, "hidden", { value, configurable: true });
}

describe("tochki play", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = () => {};
    SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
      return { inverse() { return this; } } as unknown as DOMMatrix;
    };
    SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
      const pt = { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } };
      return pt as unknown as SVGPoint;
    };
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    clearTips();
    document.querySelectorAll(".guide-hand").forEach((n) => n.remove());
    setHidden(false);
    history.replaceState(null, "", "#/");
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function open(route: string): Promise<SVGSVGElement> {
    history.replaceState(null, "", route);
    stop = mount(root);
    await microtasks();
    const svg = root.querySelector<SVGSVGElement>(".td-svg");
    expect(svg).not.toBeNull();
    return svg!;
  }

  function joined(): number {
    return root.querySelectorAll(".td-dot.is-done").length;
  }

  it("joins the dots in order and keeps the picture until Продолжить opens the star card", async () => {
    const svg = await open("#/tochki/play/1");
    const picture = levels[0]!;
    expect(root.querySelector(".td-say")?.textContent).toContain("Начни с цифры 1");
    for (let i = 0; i < picture.dots.length; i++) {
      const d = picture.dots[i]!;
      tap(svg, d.x, d.y);
      expect(joined()).toBe(i + 1);
    }
    expect(root.querySelector(".td-say")?.textContent).toBe(`${picture.title}!`);
    expect(root.querySelector(".td-continue")).toBeNull();
    await vi.advanceTimersByTimeAsync(349);
    expect(root.querySelector(".td-continue")).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    const btn = root.querySelector<HTMLButtonElement>(".td-continue")!;
    expect(btn.textContent).toBe("Продолжить");
    expect(svg.classList.contains("is-finished")).toBe(true);
    btn.click();
    expect(btn.disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".stars")?.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
    expect(root.querySelector(".praise__text")?.textContent).toBe(picture.done);
  });

  it("counts one miss per wrong touch; empty paper, joined dots and sliding are free", async () => {
    const svg = await open("#/tochki/play/1");
    const dots = levels[0]!.dots;
    const misses = (): number => vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "miss").length;

    tap(svg, dots[2]!.x, dots[2]!.y);
    expect(misses()).toBe(1);
    expect(joined()).toBe(0);
    expect(root.querySelector(".td-say")?.textContent).toContain("Ищи число 1");
    // The click that follows a pointer tap must not count a second miss.
    svg.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(misses()).toBe(1);

    tap(svg, 5, 5);
    expect(misses()).toBe(1);

    tap(svg, dots[0]!.x, dots[0]!.y);
    expect(joined()).toBe(1);
    tap(svg, dots[0]!.x, dots[0]!.y);
    expect(misses()).toBe(1);

    // Sliding over a future dot while drawing does not count a miss.
    svg.dispatchEvent(pointer("pointerdown", dots[1]!.x, dots[1]!.y));
    svg.dispatchEvent(pointer("pointermove", dots[3]!.x, dots[3]!.y));
    svg.dispatchEvent(pointer("pointerup", dots[3]!.x, dots[3]!.y));
    expect(joined()).toBe(2);
    expect(misses()).toBe(1);
  });

  it("keyboard events on the picture neither join dots nor throw", async () => {
    const svg = await open("#/tochki/play/1");
    for (const key of ["Enter", " "]) {
      svg.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    }
    svg.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(joined()).toBe(0);
    expect(vi.mocked(audio.play).mock.calls.filter((c) => c[0] === "miss")).toHaveLength(0);
  });

  it("the waiting hand shows the first dot without throwing (td-dot__ring)", async () => {
    await open("#/tochki/play/1");
    expect(document.querySelector(".guide-hand")).toBeNull();
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector(".guide-hand")).not.toBeNull();
  });

  it("the waiting hand draws the next line from the joined dot without throwing", async () => {
    const svg = await open("#/tochki/play/1");
    const d = levels[0]!.dots[0]!;
    tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(900);
    expect(document.querySelector(".guide-hand")).not.toBeNull();
    expect(joined()).toBe(1);
  });

  it("blur, hidden tab, lost capture and pointercancel stop the rubber line", async () => {
    const svg = await open("#/tochki/play/1");
    const dots = levels[0]!.dots;
    const rubber = root.querySelector<SVGLineElement>(".td-rubber")!;
    const press = (i: number): void => {
      svg.dispatchEvent(pointer("pointerdown", dots[i]!.x, dots[i]!.y));
      expect(rubber.style.opacity).toBe("1");
    };
    const moveOn = (i: number): void => {
      svg.dispatchEvent(pointer("pointermove", dots[i]!.x, dots[i]!.y));
    };

    press(0);
    window.dispatchEvent(new Event("blur"));
    expect(rubber.style.opacity).toBe("0");
    moveOn(1);
    expect(joined()).toBe(1);

    press(1);
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(rubber.style.opacity).toBe("0");
    moveOn(2);
    expect(joined()).toBe(2);
    setHidden(false);

    press(2);
    svg.dispatchEvent(new Event("lostpointercapture"));
    expect(rubber.style.opacity).toBe("0");
    moveOn(3);
    expect(joined()).toBe(3);

    press(3);
    svg.dispatchEvent(pointer("pointercancel", dots[3]!.x, dots[3]!.y));
    expect(rubber.style.opacity).toBe("0");
    moveOn(4);
    expect(joined()).toBe(4);

    svg.dispatchEvent(pointer("pointerup", dots[4]!.x, dots[4]!.y));
    expect(joined()).toBe(4);
  });

  it("dispose cancels the finish and hint timers and detaches the lifecycle listeners", async () => {
    const svg = await open("#/tochki/play/1");
    const hintBtn = root.querySelector<HTMLButtonElement>(".btn--hint")!;
    hintBtn.click();
    expect(root.querySelector(".td-dot.is-hint")).not.toBeNull();
    for (const d of levels[0]!.dots) tap(svg, d.x, d.y);
    stop!();
    stop = undefined;
    await vi.advanceTimersByTimeAsync(3000);
    expect(document.querySelector(".td-continue")).toBeNull();
    expect(document.querySelector(".praise__card")).toBeNull();
    window.dispatchEvent(new Event("blur"));
    setHidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    svg.dispatchEvent(pointer("pointermove", 100, 100));
    svg.dispatchEvent(new Event("lostpointercapture"));
    expect(joined()).toBe(0);
  });

  it("a counting-back level shows its intro once, and «Как считать?» brings it back", async () => {
    const index = levels.findIndex((l) => l.id === "d1");
    const done = levels.map((l) => l.id).filter((id) => id !== "d1");
    localStorage.setItem(
      "ryzhik-igry:tochki:progress",
      JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((id) => [id, 1])) }),
    );
    const svg = await open(`#/tochki/play/${index + 1}`);
    expect(root.querySelector(".td-intro")).not.toBeNull();
    expect(root.querySelector(".td-intro__title")?.textContent).toBe("Считаем назад");
    root.querySelector<HTMLButtonElement>(".td-intro__go")!.click();
    expect(root.querySelector(".td-intro")).toBeNull();
    await microtasks();
    const seen = JSON.parse(localStorage.getItem("ryzhik-igry:seen") ?? "{}") as { tips: string[] };
    expect(seen.tips).toContain("tochki:mode:down");

    root.querySelector<HTMLButtonElement>(".td-how")!.click();
    expect(root.querySelector(".td-intro")).not.toBeNull();
    root.querySelector<HTMLButtonElement>(".td-intro__go")!.click();

    const dots = levels[index]!.dots;
    expect(root.querySelector(".td-say")?.textContent).toContain(`начни с ${dots.length}`);
    for (const d of dots) tap(svg, d.x, d.y);
    await vi.advanceTimersByTimeAsync(350);
    expect(root.querySelector(".td-continue")).not.toBeNull();
  });

  it("corrupt progress and seen storage still open a playable level", async () => {
    localStorage.setItem("ryzhik-igry:tochki:progress", "{oops");
    localStorage.setItem("ryzhik-igry:seen", "not json");
    const svg = await open("#/tochki/play/1");
    const d = levels[0]!.dots[0]!;
    tap(svg, d.x, d.y);
    expect(joined()).toBe(1);
  });
});
