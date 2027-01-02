/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    tone: vi.fn(),
    xyloNote: vi.fn(),
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
  },
}));

import { audio } from "../../shared/audio";
import { gameProgress } from "../../shared/progress";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { FIELD_BUBBLES, LEVELS, MIN_TARGET, startLayout } from "./bubbles";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

describe("«Лопни пузырики» — игра на уровне", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let rafCalls = 0;
  let clockRaf: typeof requestAnimationFrame;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    // jsdom не умеет Element.animate и медиа: подменяем, как в образцах.
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    HTMLMediaElement.prototype.play = function play() { return Promise.resolve(); } as unknown as typeof HTMLMediaElement.prototype.play;
    history.replaceState(null, "", "#/");
    // Считаем кадры поверх часового requestAnimationFrame.
    clockRaf = globalThis.requestAnimationFrame;
    rafCalls = 0;
    globalThis.requestAnimationFrame = (fn: FrameRequestCallback) => {
      rafCalls++;
      return clockRaf(fn);
    };
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    history.replaceState(null, "", "#/");
    localStorage.clear();
    clearTips();
    globalThis.requestAnimationFrame = clockRaf;
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  /** Открывает уровень n (1-based) с детерминированным Math.random. */
  async function openLevel(n: number, seed = 1): Promise<void> {
    const done = LEVELS.slice(0, n - 1).map((l) => l.id);
    if (done.length > 0) {
      localStorage.setItem(
        "ryzhik-igry:lopni-puzyriki:progress",
        JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((id) => [id, 1])) }),
      );
    }
    vi.spyOn(Math, "random").mockImplementation(createRng(seed));
    history.replaceState(null, "", `#/lopni-puzyriki/play/${n}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks();
  }

  const bubbles = (): HTMLButtonElement[] => [...root.querySelectorAll<HTMLButtonElement>(".bp-bubble")];
  const live = (): HTMLButtonElement[] => [...root.querySelectorAll<HTMLButtonElement>(".bp-bubble:not(.is-popped)")];
  const tap = (b: Element): void => {
    b.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  };
  const doneDots = (): number => root.querySelectorAll(".bp-dots i.is-done").length;
  const reds = (): HTMLButtonElement[] => live().filter((b) => b.getAttribute("data-color") === "red");
  const byNum = (n: number): HTMLButtonElement => root.querySelector<HTMLButtonElement>(`.bp-bubble[data-num="${n}"]`)!;
  async function winCard(): Promise<void> {
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
  }

  it("bp1: на поле 7 пузырей, 5 точек; pointerdown лопает пузырь с нотами playPop", async () => {
    await openLevel(1);
    expect(bubbles()).toHaveLength(FIELD_BUBBLES);
    expect(root.querySelectorAll(".bp-dots i")).toHaveLength(5);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопай пузырики!");
    const b = live()[0]!;
    tap(b);
    expect(b.classList.contains("is-popped")).toBe(true);
    expect(b.disabled).toBe(true);
    expect(doneDots()).toBe(1);
    expect(vi.mocked(audio.tone).mock.calls).toEqual([
      [523.25, 0.08],
      [783.99, 0.16],
    ]);
  });

  it("двойной pointerdown и pointerdown+click по одному пузырю засчитываются один раз", async () => {
    await openLevel(1);
    const b = live()[0]!;
    tap(b);
    tap(b);
    expect(doneDots()).toBe(1);
    expect(audio.tone).toHaveBeenCalledTimes(2);
    const c = live()[0]!;
    tap(c);
    c.click();
    expect(doneDots()).toBe(2);
    expect(audio.tone).toHaveBeenCalledTimes(4);
  });

  it("победная подсказка не повторяет «Получилось!» дважды", async () => {
    await openLevel(1);
    const random = vi.spyOn(Math, "random").mockReturnValue(0.99);
    try {
      for (let i = 0; i < 5; i++) tap(live()[0]!);
      expect(root.querySelector(".hint")?.textContent).toBe("Получилось!");
    } finally {
      random.mockRestore();
    }
  });

  it("bp1: после 5 лопаний — карточка победы с 3 звёздами, прогресс сохранён", async () => {
    await openLevel(1);
    for (let i = 0; i < 5; i++) tap(live()[0]!);
    expect(root.querySelector(".praise__card")).toBeNull();
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(5);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(root.querySelector(".praise__why")?.textContent).toBe("3 звёзды — без ошибок и без подсказок!");
    const progress = await gameProgress("lopni-puzyriki").load();
    expect(progress.completed).toContain("bp1");
    expect(progress.stars.bp1).toBe(3);
  });

  it("пузыри двигаются; после dispose новые кадры не запрашиваются", async () => {
    await openLevel(1);
    const b = bubbles()[0]!;
    const before = b.style.transform;
    expect(before).toMatch(/translate3d/);
    expect(rafCalls).toBeGreaterThan(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(b.style.transform).not.toBe(before);
    stop!();
    stop = undefined;
    const framesAtStop = rafCalls;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(rafCalls).toBe(framesAtStop);
    expect(root.querySelector(".bp-field")).toBeNull();
  });

  it("уплывший за верх пузырь возвращается снизу, поле не пустеет", async () => {
    await openLevel(1);
    const b = bubbles()[0]!;
    const py = (): number => Number(/translate3d\([-\d.]+px, ([-\d.]+)px/.exec(b.style.transform)![1]);
    let prev = py();
    let minPy = prev;
    let returned = false;
    for (let i = 0; i < 60; i++) {
      await vi.advanceTimersByTimeAsync(500);
      expect(bubbles()).toHaveLength(7);
      const now = py();
      if (now - prev > 200) returned = true;
      minPy = Math.min(minPy, now);
      prev = now;
    }
    expect(minPy).toBeLessThan(0);
    expect(returned).toBe(true);
  });

  it("bp5: задание «Лопни красный!» и значок ♥; поле совпадает с seeded startLayout", async () => {
    await openLevel(5);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопни красный!");
    expect(root.querySelector(".bp-badge")?.textContent).toBe("♥");
    const expected = startLayout(LEVELS[4]!, createRng(1)).map((s) => s.color);
    expect(bubbles().map((b) => b.getAttribute("data-color"))).toEqual(expected);
    expect(expected.filter((c) => c === "red").length).toBeGreaterThanOrEqual(MIN_TARGET);
    expect(expected.some((c) => c !== "red")).toBe(true);
  });

  it("bp5: чужой цвет — is-wobble, подсказка, счёт не растёт; верный цвет лопается", async () => {
    await openLevel(5);
    const wrong = live().find((b) => b.getAttribute("data-color") !== "red")!;
    tap(wrong);
    expect(wrong.classList.contains("is-wobble")).toBe(true);
    expect(wrong.classList.contains("is-popped")).toBe(false);
    expect(doneDots()).toBe(0);
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(root.querySelector(".hint")?.textContent).toBe("Это другой цвет. Лопни красный!");
    expect(root.querySelector(".praise__card")).toBeNull();
    const right = reds()[0]!;
    tap(right);
    expect(right.classList.contains("is-popped")).toBe(true);
    expect(doneDots()).toBe(1);
  });

  it("bp5: после серии лопаний целевых пузырей всегда хватает, уровень проходится", async () => {
    await openLevel(5);
    for (let i = 0; i < 3; i++) {
      tap(reds()[0]!);
      await vi.advanceTimersByTimeAsync(450);
      expect(reds().length).toBeGreaterThanOrEqual(MIN_TARGET);
      expect(bubbles()).toHaveLength(FIELD_BUBBLES);
    }
    tap(reds()[0]!);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(4);
  });

  it("bp5: две ошибки дают автоподсказку и 2 звезды", async () => {
    await openLevel(5);
    const wrong = live().find((b) => b.getAttribute("data-color") !== "red")!;
    tap(wrong);
    tap(wrong);
    expect(root.querySelector(".bp-bubble.is-hinted")?.getAttribute("data-color")).toBe("red");
    for (let i = 0; i < 4; i++) {
      tap(reds()[0]!);
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
    expect(root.querySelector(".praise__why")?.textContent).toBe("2 звёзды — были подсказки и ошибки. Без подсказок будет 3!");
  });

  it("bp13: номера 1…7 без повторов, уровень проходится по порядку", async () => {
    await openLevel(13);
    expect(bubbles().map((b) => b.getAttribute("data-num"))).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    for (const n of [1, 2, 3, 4, 5, 6, 7]) {
      tap(byNum(n));
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(7);
  });

  it("bp21: снежинки лопаются все, звучит праздничный хлопок", async () => {
    await openLevel(21);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопай снежинки!");
    expect(root.querySelector(".bp-field")?.getAttribute("data-toy")).toBe("snowflake");
    expect(bubbles()).toHaveLength(FIELD_BUBBLES);
    expect(bubbles()[0]?.querySelector(".bp-bubble__toy svg")).not.toBeNull();
    expect(bubbles()[0]?.querySelector(".bp-bubble__film")).toBeNull();
    for (let i = 0; i < 6; i++) tap(live()[0]!);
    expect(audio.xyloNote).toHaveBeenCalled();
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(6);
  });

  it("bp23: чужой шарик качается, красные ведут к победе", async () => {
    await openLevel(23);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопни красный шарик!");
    const wrong = live().find((b) => b.getAttribute("data-color") !== "red")!;
    tap(wrong);
    expect(wrong.classList.contains("is-wobble")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Это другой шарик. Лопни красный!");
    for (let i = 0; i < 3; i++) {
      tap(reds()[0]!);
      await vi.advanceTimersByTimeAsync(450);
    }
    tap(reds()[0]!);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
  });

  it("bp25: звёздочки 1…5 лопаются по порядку", async () => {
    await openLevel(25);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Звёздочки: 1, 2, 3…");
    expect(bubbles().map((b) => b.getAttribute("data-num"))).toEqual(["1", "2", "3", "4", "5"]);
    tap(byNum(2));
    expect(root.querySelector(".hint")?.textContent).toBe("Сначала лопни звёздочку 1!");
    for (const n of [1, 2, 3, 4, 5]) {
      tap(byNum(n));
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(5);
  });

  it("bp20: задание «Лопни звёздочку!», уровень проходится", async () => {
    await openLevel(20);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопни звёздочку!");
    const stars = (): HTMLButtonElement[] => live().filter((b) => b.getAttribute("data-shape") === "star");
    expect(stars().length).toBeGreaterThanOrEqual(MIN_TARGET);
    for (let i = 0; i < 6; i++) {
      tap(stars()[0]!);
      await vi.advanceTimersByTimeAsync(450);
      expect(stars().length).toBeGreaterThanOrEqual(MIN_TARGET);
    }
    tap(stars()[0]!);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(7);
  });

  it("bp15: задание «Лопни кружок!», чужая фигурка качается, кружки ведут к победе", async () => {
    await openLevel(15);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопни кружок!");
    expect(root.querySelector(".bp-badge")?.getAttribute("data-shape")).toBe("circle");
    const circles = (): HTMLButtonElement[] => live().filter((b) => b.getAttribute("data-shape") === "circle");
    expect(circles().length).toBeGreaterThanOrEqual(MIN_TARGET);
    const wrong = live().find((b) => b.getAttribute("data-shape") !== "circle")!;
    tap(wrong);
    expect(wrong.classList.contains("is-wobble")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Это другая фигурка. Лопни кружок!");
    for (let i = 0; i < 3; i++) {
      tap(circles()[0]!);
      await vi.advanceTimersByTimeAsync(450);
      expect(circles().length).toBeGreaterThanOrEqual(MIN_TARGET);
    }
    tap(circles()[0]!);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(4);
  });

  it("bp9: номера 1…3 без повторов; не по порядку — подсказка; порядок ведёт к победе", async () => {
    await openLevel(9);
    expect(bubbles().map((b) => b.getAttribute("data-num"))).toEqual(["1", "2", "3"]);
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Лопай по порядку: 1, 2, 3…");
    tap(byNum(2));
    expect(byNum(2).classList.contains("is-wobble")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Сначала лопни пузырик с числом 1!");
    expect(root.querySelector(".bp-bubble.is-popped")).toBeNull();
    expect(doneDots()).toBe(0);
    tap(byNum(1));
    expect(root.querySelector(".bp-task__text")?.textContent).toBe("Теперь лопни 2!");
    await vi.advanceTimersByTimeAsync(450);
    expect(bubbles()).toHaveLength(2);
    tap(byNum(2));
    await vi.advanceTimersByTimeAsync(450);
    expect(bubbles()).toHaveLength(1);
    tap(byNum(3));
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("bp9: значок задания показывает следующую цифру в цвете её пузырика; ошибка его не меняет", async () => {
    await openLevel(9);
    const badge = root.querySelector<HTMLElement>(".bp-badge")!;
    const shown = (): Array<string | null | undefined> => [badge.textContent, badge.dataset.color];
    const bubble = (n: number): Array<string | null> => [String(n), byNum(n).getAttribute("data-color")];
    expect(shown()).toEqual(bubble(1));
    tap(byNum(3));
    expect(shown()).toEqual(bubble(1));
    tap(byNum(1));
    expect(shown()).toEqual(bubble(2));
    await vi.advanceTimersByTimeAsync(450);
    tap(byNum(2));
    expect(shown()).toEqual(bubble(3));
    await vi.advanceTimersByTimeAsync(450);
    tap(byNum(3));
    expect(badge.textContent).toBe("3");
  });

  it("bp1: в свободном уровне значка нет — лопать можно любой пузырик", async () => {
    await openLevel(1);
    expect(root.querySelector(".bp-badge")).toBeNull();
  });

  it("брызги — цвета лопнувшего пузырика, на его месте, и сами исчезают", async () => {
    await openLevel(5);
    const b = reds()[0]!;
    tap(b);
    const burst = root.querySelector<HTMLElement>(".bp-sparkle")!;
    expect(burst.dataset.color).toBe("red");
    expect(burst.style.transform).toBe(b.style.transform);
    expect(burst.childElementCount).toBe(10);
    await vi.advanceTimersByTimeAsync(700);
    expect(root.querySelector(".bp-sparkle")).toBeNull();
  });

  it("bp9: лампочка подсвечивает следующий пузырь и стоит одну звезду", async () => {
    await openLevel(9);
    const lamp = root.querySelector<HTMLButtonElement>(".btn--hint")!;
    expect(lamp.hidden).toBe(false);
    lamp.click();
    expect(root.querySelector(".bp-bubble.is-hinted")?.getAttribute("data-num")).toBe("1");
    for (const n of [1, 2, 3]) {
      tap(byNum(n));
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
    expect(root.querySelector(".praise__why")?.textContent).toBe("2 звёзды — была подсказка. Без подсказок будет 3!");
  });

  it("bp9: клавиши 1–9 лопают нужный номер, лишние и не по порядку — нет", async () => {
    await openLevel(9);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "5" }));
    expect(doneDots()).toBe(0);
    expect(root.querySelector(".hint")).toBeNull();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(doneDots()).toBe(1);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    expect(root.querySelector(".hint")?.textContent).toBe("Сначала лопни пузырик с числом 2!");
    expect(doneDots()).toBe(1);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(3);
  });

  it("prefers-reduced-motion: пузыри стоят, искр нет, уровень проходится", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await openLevel(1);
    const framesAtStart = rafCalls;
    const transforms = bubbles().map((b) => b.style.transform);
    await vi.advanceTimersByTimeAsync(2000);
    expect(bubbles().map((b) => b.style.transform)).toEqual(transforms);
    expect(rafCalls).toBe(framesAtStart);
    for (let i = 0; i < 5; i++) {
      tap(live()[0]!);
      expect(root.querySelector(".bp-sparkle")).toBeNull();
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("dispose во время игры после лопанья отменяет таймеры, кадры и звуки", async () => {
    await openLevel(1);
    tap(live()[0]!);
    stop!();
    stop = undefined;
    expect(root.querySelector(".bp-field")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.play).mockClear();
    const framesAtStop = rafCalls;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(rafCalls).toBe(framesAtStop);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("dispose снимает слушатель клавиатуры (bp9)", async () => {
    await openLevel(9);
    stop!();
    stop = undefined;
    vi.mocked(audio.tone).mockClear();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(audio.tone).not.toHaveBeenCalled();
    expect(root.querySelector(".bp-bubble")).toBeNull();
  });

  it("неверный пузырик: pointerdown+click считаются как одна ошибка, не две", async () => {
    await openLevel(5);
    const wrong = live().find((b) => b.getAttribute("data-color") !== "red")!;
    // One tap on a wrong bubble (pointerdown followed by synthetic click) must still leave 3 stars (1 free miss) and no auto-hint.
    tap(wrong);
    wrong.click();
    expect(root.querySelector(".bp-bubble.is-hinted")).toBeNull();
    // A subsequent pointer-detail click without pointerdown is also ignored; keyboard click (detail=0) still works.
    wrong.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(root.querySelector(".bp-bubble.is-hinted")).toBeNull();
    for (let i = 0; i < 4; i++) {
      tap(reds()[0]!);
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("после победы нажатия больше не считаются", async () => {
    await openLevel(1);
    for (let i = 0; i < 5; i++) tap(live()[0]!);
    await winCard();
    vi.mocked(audio.tone).mockClear();
    for (const b of live()) {
      tap(b);
      b.click();
    }
    await vi.advanceTimersByTimeAsync(1000);
    expect(audio.tone).not.toHaveBeenCalled();
    expect(doneDots()).toBe(5);
  });

  it("bp9: зажатая клавиша (auto-repeat) не лопает пузыри и не даёт ошибок", async () => {
    await openLevel(9);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(doneDots()).toBe(1);
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.play).mockClear();
    // Holding «2» must not pop the next bubble by itself…
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", repeat: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", repeat: true }));
    // …and holding a wrong number must not count a miss.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", repeat: true }));
    expect(doneDots()).toBe(1);
    expect(byNum(2).classList.contains("is-popped")).toBe(false);
    expect(root.querySelector(".bp-bubble.is-wobble")).toBeNull();
    expect(root.querySelector(".hint")).toBeNull();
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    // Fresh presses still finish the level.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    await vi.advanceTimersByTimeAsync(450);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(doneDots()).toBe(3);
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
  });

  it("bp5: pointerdown и уход пальца (pointerleave) не съедают клавиатурный Enter", async () => {
    await openLevel(5);
    const wrong = live().find((b) => b.getAttribute("data-color") !== "red")!;
    wrong.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(doneDots()).toBe(0);
    // The finger left the bubble without a click: the stale skip flag must clear.
    wrong.dispatchEvent(new Event("pointerleave", { bubbles: true }));
    vi.mocked(audio.play).mockClear();
    // Keyboard Enter (click with detail 0) on the same bubble counts as a second miss.
    wrong.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
    expect(audio.play).toHaveBeenCalledWith("boing");
    // Two misses auto-hint a red bubble — proof the Enter was not swallowed.
    expect(root.querySelector(".bp-bubble.is-hinted")?.getAttribute("data-color")).toBe("red");
    for (let i = 0; i < 4; i++) {
      tap(reds()[0]!);
      await vi.advanceTimersByTimeAsync(450);
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
  });

  it("calm: resize переставляет пузыри по полю, после dispose слушатель снят", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await openLevel(1);
    const field = root.querySelector<HTMLElement>(".bp-field")!;
    const nodes = bubbles();
    const before = nodes.map((b) => b.style.transform);
    Object.defineProperty(field, "clientWidth", { value: 720, configurable: true });
    Object.defineProperty(field, "clientHeight", { value: 960, configurable: true });
    window.dispatchEvent(new Event("resize"));
    const after = nodes.map((b) => b.style.transform);
    expect(after).not.toEqual(before);
    // Every bubble stays inside the bigger field.
    for (const t of after) {
      const [, px, py] = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(t)!.map(Number);
      expect(px!).toBeGreaterThanOrEqual(0);
      expect(px!).toBeLessThanOrEqual(720 - 72);
      expect(py!).toBeGreaterThanOrEqual(-36);
      expect(py!).toBeLessThanOrEqual(960 - 72);
    }
    stop!();
    stop = undefined;
    Object.defineProperty(field, "clientWidth", { value: 1080, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(nodes.map((b) => b.style.transform)).toEqual(after);
  });

  it("в обычном режиме resize не телепортирует пузыри (движение только покадровое)", async () => {
    await openLevel(1);
    const field = root.querySelector<HTMLElement>(".bp-field")!;
    const before = bubbles().map((b) => b.style.transform);
    Object.defineProperty(field, "clientWidth", { value: 720, configurable: true });
    Object.defineProperty(field, "clientHeight", { value: 960, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(bubbles().map((b) => b.style.transform)).toEqual(before);
  });

  it("без AudioContext и с выключенным звуком игра не бросает ошибок (реальный audio)", async () => {
    vi.resetModules();
    vi.doUnmock("../../shared/audio");
    const { mount: realMount } = await import("./index");
    const { playPop } = await import("./bubbles");
    const { audio: realAudio } = await import("../../shared/audio");
    expect(typeof window.AudioContext).toBe("undefined");
    expect(() => playPop()).not.toThrow();
    realAudio.setEnabled(false);
    expect(() => playPop()).not.toThrow();
    realAudio.setEnabled(true);
    history.replaceState(null, "", "#/lopni-puzyriki/play/1");
    const host = document.body.appendChild(document.createElement("div"));
    const stopReal = realMount(host);
    await microtasks();
    for (let i = 0; i < 5; i++) {
      host.querySelector<HTMLButtonElement>(".bp-bubble:not(.is-popped)")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    }
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    expect(host.querySelector(".praise__card")).not.toBeNull();
    stopReal();
    host.remove();
  });
});
