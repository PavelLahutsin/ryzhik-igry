/**
 * «Размер и форма»: все семь режимов на уровне, промахи и подсказки,
 * показ между раундами, уборка таймеров при уходе, reduced motion.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    } as unknown as typeof HTMLMediaElement.prototype.play;
  }
});

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    readLocal: vi.fn(() => false),
    playObject: vi.fn(),
    setEnabled: vi.fn(),
    setMusic: vi.fn(),
    get enabled() {
      return true;
    },
    get music() {
      return false;
    },
    get theme() {
      return "formy";
    },
  },
}));

// Показ «пробной пары» можно выключить, чтобы проверить запасной путь лампочки.
vi.mock("./demos", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./demos")>();
  return { ...actual, demoFor: vi.fn(actual.demoFor) };
});

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { LEVEL_IDS } from "../level-ids";
import { gameProgress } from "../../shared/progress";
import { createRng } from "../../shared/rng";
import { markSeen, resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { FORMY_DEMOS, demoFor } from "./demos";
import { levels } from "./levels";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

const pe = (type: string, pointerId: number, x = 0, y = 0): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    pointerId,
    clientX: x,
    clientY: y,
  }) as unknown as PointerEvent;

const key = (k: string): KeyboardEvent => new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });

const PROGRESS_KEY = "ryzhik-igry:formy:progress";

describe("«Размер и форма» — игра на уровне", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  const boxes = new WeakMap<Element, { left: number; top: number; width: number; height: number }>();

  const setBox = (node: Element, left: number, top: number, width: number, height: number): void => {
    boxes.set(node, { left, top, width, height });
  };

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    await markSeen("tips", "tutorial:formy");
    await markSeen("tips", "hint-lamp");
    await markSeen("tips", "task-navigation");
    for (const d of FORMY_DEMOS) await markSeen("tips", `formy-demo:${d.key}`);
    clearTips();
    // Warm the lazy chunks on real timers so the in-game dynamic imports resolve
    // from the module cache (the game loads the mode renderer + CSS lazily).
    await import("./play-drag");
    await import("./play-pick");
    await import("./thumbs");
    await import("./play.css?inline");
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const b = boxes.get(this) ?? { left: 0, top: 0, width: 0, height: 0 };
      return { left: b.left, top: b.top, right: b.left + b.width, bottom: b.top + b.height, width: b.width, height: b.height, x: b.left, y: b.top, toJSON: () => b } as unknown as DOMRect;
    });
    vi.spyOn(Math, "random").mockImplementation(createRng(11));
    vi.mocked(demoFor).mockImplementation((key) => FORMY_DEMOS.find((d) => d.key === key));
    history.replaceState(null, "", "#/");
  });

  afterEach(async () => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    unpick();
    // Tap-tap оставляет «съедающий» клик-блоккер на document: гасим его и хвосты.
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await vi.advanceTimersByTimeAsync(500);
    history.replaceState(null, "", "#/");
    localStorage.clear();
    clearTips();
    vi.mocked(demoFor).mockImplementation((key) => FORMY_DEMOS.find((d) => d.key === key));
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  async function openLevel(id: string): Promise<void> {
    const index = levels.findIndex((l) => l.id === id);
    const world = levels[index]!.world;
    const worldIds = levels.filter((l) => l.world === world).map((l) => l.id);
    const done = worldIds.slice(0, worldIds.indexOf(id));
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((d) => [d, 1])) }));
    await markSeen("tips", `formy:${id}`);
    history.replaceState(null, "", `#/formy/play/${index + 1}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    // The mode renderer and CSS arrive lazily; let the chunks load.
    for (let i = 0; i < 400 && !root.querySelector(".fm-layout"); i++) {
      await vi.advanceTimersByTimeAsync(20);
      await microtasks();
    }
    expect(root.querySelector(".fm-layout")).not.toBeNull();
  }

  /** Раскладывает цели и предметы по непересекающимся прямоугольникам. */
  function placeBoxes(targetSel: string, itemSel: string): void {
    [...root.querySelectorAll<HTMLElement>(targetSel)].forEach((n, i) => setBox(n, i * 300, 0, 200, 400));
    [...root.querySelectorAll<HTMLElement>(itemSel)].forEach((n, i) => setBox(n, i * 120, 600, 100, 100));
  }

  function drag(item: HTMLElement, to: { x: number; y: number }): void {
    const b = boxes.get(item)!;
    const from = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    item.dispatchEvent(pe("pointerdown", 1, from.x, from.y));
    item.dispatchEvent(pe("pointermove", 1, to.x, to.y));
    item.dispatchEvent(pe("pointerup", 1, to.x, to.y));
  }

  const centreOf = (node: Element): { x: number; y: number } => {
    const b = boxes.get(node)!;
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  };

  const dragTo = (item: HTMLElement, target: HTMLElement): void => drag(item, centreOf(target));
  const dots = (): number => root.querySelectorAll(".fm-say__dots i.is-on").length;
  const itemByKey = (sel: string, key: string): HTMLElement =>
    [...root.querySelectorAll<HTMLElement>(`${sel}[data-key="${key}"]`)].find((n) => !n.classList.contains("is-placed"))!;

  async function winCard(): Promise<void> {
    // Победа drag-режимов: 1600+700 мс; pick: 1800+700 мс.
    await vi.advanceTimersByTimeAsync(2600);
    await microtasks();
  }

  it("список уровней и их id совпадают с LEVEL_IDS['formy']", () => {
    expect(levels.map((l) => l.id)).toEqual([...LEVEL_IDS.formy]);
  });

  it("family: верное размещение кормит своего, промах считается и не заканчивает уровень", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    expect(root.querySelectorAll(".fm-item")).toHaveLength(4);
    const small = itemByKey(".fm-item", "small");
    const papa = root.querySelector<HTMLElement>('.fm-member[data-key="big"]')!;
    dragTo(small, papa); // маленькое — папе: промах
    expect(papa.classList.contains("is-wrong")).toBe(true);
    expect(small.classList.contains("is-placed")).toBe(false);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toContain("Кому");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(root.querySelector(".praise__card")).toBeNull();
    // Верно: большое — папе.
    dragTo(itemByKey(".fm-item", "big"), papa);
    expect(dots()).toBe(1);
    expect(papa.querySelector(".fm-plate__thing")).not.toBeNull();
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("yum");
  });

  it("family: уже поставленная фигура не засчитывается дважды (drag и tap-tap)", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    const big = itemByKey(".fm-item", "big");
    const papa = root.querySelector<HTMLElement>('.fm-member[data-key="big"]')!;
    dragTo(big, papa);
    expect(dots()).toBe(1);
    dragTo(big, papa); // is-placed: палец не берёт
    expect(dots()).toBe(1);
    // tap-tap: тап по предмету выбирает, тап по цели кладёт.
    const small = itemByKey(".fm-item", "small");
    const ryzhik = root.querySelector<HTMLElement>('.fm-member[data-key="small"]')!;
    const sc = centreOf(small);
    small.dispatchEvent(pe("pointerdown", 1, sc.x, sc.y));
    small.dispatchEvent(pe("pointerup", 1, sc.x, sc.y));
    expect(small.classList.contains("is-selected")).toBe(true);
    const rc = centreOf(ryzhik);
    ryzhik.dispatchEvent(pe("pointerdown", 1, rc.x, rc.y));
    ryzhik.dispatchEvent(pe("pointerup", 1, rc.x, rc.y));
    expect(dots()).toBe(2);
    expect(small.classList.contains("is-placed")).toBe(true);
    // Повторный выбор поставленной фигуры невозможен.
    small.dispatchEvent(pe("pointerdown", 1, sc.x, sc.y));
    small.dispatchEvent(pe("pointerup", 1, sc.x, sc.y));
    expect(small.classList.contains("is-selected")).toBe(false);
    expect(dots()).toBe(2);
  });

  it("family: победа с карточкой, 3 звезды и сохранением прогресса", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-item")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-member[data-key="${item.dataset.key}"]`)!);
    }
    expect(dots()).toBe(4);
    expect(root.querySelector(".praise__card")).toBeNull();
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(root.querySelector(".praise__why")?.textContent).toBe("3 звёзды — без ошибок и без подсказок!");
    const progress = await gameProgress("formy").load();
    expect(progress.completed).toContain("r1");
    expect(progress.stars.r1).toBe(3);
  });

  it("pyramid: кольца только от большого к маленькому, промах не ставит кольцо", async () => {
    await openLevel("r3");
    placeBoxes(".fm-pole", ".fm-ring");
    const pole = root.querySelector<HTMLElement>(".fm-pole")!;
    dragTo(itemByKey(".fm-ring", "1"), pole); // самое маленькое первым — нельзя
    expect(root.querySelectorAll(".fm-ring--on")).toHaveLength(0);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toBe("Сначала самое большое колечко!");
    for (const rank of ["4", "3", "2", "1"]) dragTo(itemByKey(".fm-ring", rank), pole);
    expect(root.querySelectorAll(".fm-ring--on")).toHaveLength(4);
    expect(dots()).toBe(4);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect((await gameProgress("formy").load()).stars.r3).toBe(3);
  });

  it("sorter: фигурка в своё окошко; чужое окошко — промах с объяснением", async () => {
    await openLevel("f1");
    placeBoxes(".fm-hole", ".fm-block");
    const circle = itemByKey(".fm-block", "circle");
    const squareHole = root.querySelector<HTMLElement>('.fm-hole[data-key="square"]')!;
    dragTo(circle, squareHole);
    expect(circle.classList.contains("is-placed")).toBe(false);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toBe("Это круг, а окошко — квадрат.");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-block")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-hole[data-key="${item.dataset.key}"]`)!);
    }
    expect(dots()).toBe(4);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect((await gameProgress("formy").load()).stars.f1).toBe(3);
  });

  it("order: по порядку от маленького; не тот — промах, уровень продолжается", async () => {
    await openLevel("o1");
    placeBoxes(".fm-shelf", ".fm-item");
    const shelf = root.querySelector<HTMLElement>(".fm-shelf")!;
    dragTo(itemByKey(".fm-item", "3"), shelf);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toBe("Сначала — самый маленький!");
    for (const rank of ["1", "2", "3"]) dragTo(itemByKey(".fm-item", rank), shelf);
    expect(dots()).toBe(3);
    expect(root.querySelectorAll(".fm-slot.is-full")).toHaveLength(3);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect((await gameProgress("formy").load()).stars.o1).toBe(3);
  });

  it("sort2: цвет и форма вместе; та же форма другого цвета — промах", async () => {
    await openLevel("x1");
    placeBoxes(".fm-bin", ".fm-block");
    const redCircle = itemByKey(".fm-block", "circle:red");
    const blueCircle = root.querySelector<HTMLElement>('.fm-bin[data-key="circle:blue"]')!;
    dragTo(redCircle, blueCircle);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toContain("Форма та же, а цвет другой");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-block")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-bin[data-key="${item.dataset.key}"]`)!);
    }
    expect(dots()).toBe(8);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect((await gameProgress("formy").load()).stars.x1).toBe(3);
  });

  it("things: вещи по корзинам-формам; победа", async () => {
    await openLevel("f3");
    placeBoxes(".fm-bin", ".fm-item");
    const coin = itemByKey(".fm-item", "circle");
    dragTo(coin, root.querySelector<HTMLElement>('.fm-bin[data-key="square"]')!);
    expect(dots()).toBe(0);
    expect(root.querySelector(".fm-say__text")?.textContent).toContain("Посмотри на форму ещё раз");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-item")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-bin[data-key="${item.dataset.key}"]`)!);
    }
    expect(dots()).toBe(6);
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect((await gameProgress("formy").load()).stars.f3).toBe(3);
  });

  it("pick: верный ответ ведёт к следующему раунду и победе; двойной клик не пропускает раунд", async () => {
    await openLevel("c1");
    expect(root.querySelectorAll(".fm-say__dots i")).toHaveLength(4);
    for (let round = 0; round < 4; round++) {
      const ok = root.querySelector<HTMLButtonElement>(".fm-opt[data-ok]")!;
      ok.click();
      expect(ok.classList.contains("is-right")).toBe(true);
      expect(dots()).toBe(round + 1);
      ok.click(); // busy: повторный клик игнорируется
      expect(dots()).toBe(round + 1);
      if (round < 3) {
        await vi.advanceTimersByTimeAsync(1000);
        expect(root.querySelector(".fm-opt[data-ok]")!.classList.contains("is-right")).toBe(false);
      }
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect((await gameProgress("formy").load()).stars.c1).toBe(3);
  });

  it("pick: неверный ответ гаснет (disabled/is-off), повторный клик не добавляет промах", async () => {
    await openLevel("c1");
    const wrong = root.querySelector<HTMLButtonElement>(".fm-opt:not([data-ok])")!;
    wrong.click();
    expect(wrong.disabled).toBe(true);
    expect(wrong.classList.contains("is-off")).toBe(true);
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(dots()).toBe(0);
    wrong.click(); // disabled: промах не растёт
    root.querySelector<HTMLButtonElement>(".fm-opt[data-ok]")!.click();
    for (let round = 1; round < 4; round++) {
      await vi.advanceTimersByTimeAsync(1000);
      root.querySelector<HTMLButtonElement>(".fm-opt[data-ok]")!.click();
    }
    await winCard();
    // Один промах всё ещё даёт 3 звезды; двойной учёт дал бы 2.
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect((await gameProgress("formy").load()).stars.c1).toBe(3);
  });

  it("pick: показ между раундами молчит, пока busy (at уже впереди, кнопки старые)", async () => {
    vi.mocked(demoFor).mockReturnValue(undefined);
    await openLevel("c1");
    await vi.advanceTimersByTimeAsync(6500); // пауза без касаний почти истекла
    root.querySelector<HTMLButtonElement>(".fm-opt[data-ok]")!.click(); // busy до +1000 мс
    await vi.advanceTimersByTimeAsync(600); // idle-показ срабатывает внутри busy
    expect(document.querySelector(".guide-hand")).toBeNull();
    await vi.advanceTimersByTimeAsync(500); // раунд сменился, busy снят
    await vi.advanceTimersByTimeAsync(10_500); // следующий idle-показ
    expect(document.querySelector(".guide-hand")).not.toBeNull();
  });

  it("демо и лампочка: пробная пара появляется после паузы, подсказка светит пару", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    expect(root.querySelector(".fm-trial")).toBeNull();
    await vi.advanceTimersByTimeAsync(7500);
    expect(root.querySelector(".fm-trial")).not.toBeNull();
    const lamp = root.querySelector<HTMLButtonElement>(".btn--hint")!;
    expect(lamp.hidden).toBe(false);
    lamp.click();
    expect(root.querySelector(".fm-item.is-hint")).not.toBeNull();
    expect(root.querySelector(".fm-member.is-hint")).not.toBeNull();
  });

  it("pointercancel при перетаскивании: предмет возвращается, промаха нет", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    const item = itemByKey(".fm-item", "big");
    const from = centreOf(item);
    item.dispatchEvent(pe("pointerdown", 1, from.x, from.y));
    item.dispatchEvent(pe("pointermove", 1, from.x + 60, from.y - 40));
    expect(item.classList.contains("is-dragging")).toBe(true);
    item.dispatchEvent(pe("pointercancel", 1, from.x + 60, from.y - 40));
    expect(item.classList.contains("is-dragging")).toBe(false);
    expect(item.style.transform).toBe("");
    expect(item.classList.contains("is-placed")).toBe(false);
    expect(dots()).toBe(0);
  });

  it("lostpointercapture без pointerup/pointercancel: предмет возвращается и снова слушает палец", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    const item = itemByKey(".fm-item", "big");
    const from = centreOf(item);
    item.dispatchEvent(pe("pointerdown", 1, from.x, from.y));
    item.dispatchEvent(pe("pointermove", 1, from.x + 60, from.y - 40));
    expect(item.classList.contains("is-dragging")).toBe(true);
    item.dispatchEvent(pe("lostpointercapture", 1, from.x + 60, from.y - 40));
    expect(item.classList.contains("is-dragging")).toBe(false);
    expect(item.style.transform).toBe("");
    expect(item.classList.contains("is-placed")).toBe(false);
    expect(dots()).toBe(0);
    item.dispatchEvent(pe("pointerdown", 2, from.x, from.y));
    item.dispatchEvent(pe("pointermove", 2, from.x + 30, from.y));
    expect(item.classList.contains("is-dragging")).toBe(true);
    item.dispatchEvent(pe("pointercancel", 2, from.x + 30, from.y));
  });

  it("обычное верное размещение с последующим lostpointercapture остаётся засчитанным", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    const item = itemByKey(".fm-item", "big");
    dragTo(item, root.querySelector<HTMLElement>(`.fm-member[data-key="${item.dataset.key}"]`)!);
    item.dispatchEvent(pe("lostpointercapture", 1));
    expect(item.classList.contains("is-placed")).toBe(true);
    expect(dots()).toBe(1);
  });

  it("бросок мимо целей — не промах: предмет мягко возвращается", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    const item = itemByKey(".fm-item", "big");
    drag(item, { x: 9000, y: 9000 });
    expect(dots()).toBe(0);
    expect(item.classList.contains("is-placed")).toBe(false);
    expect(item.classList.contains("is-nope")).toBe(true);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("boing");
  });

  it("dispose во время игры: таймеры очищены, отложенных звуков нет", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    await vi.advanceTimersByTimeAsync(7500); // идёт показ пробной пары с отложенными шагами
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    stop!();
    stop = undefined;
    expect(root.querySelector(".fm-layout")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.say).mockClear();
    vi.mocked(audio.tone).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.mocked(audio.say)).not.toHaveBeenCalled();
    expect(vi.mocked(audio.tone)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("dispose после победы: карточка убрана, хвостовых таймеров нет", async () => {
    await openLevel("r1");
    placeBoxes(".fm-member", ".fm-item");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-item")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-member[data-key="${item.dataset.key}"]`)!);
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    await vi.advanceTimersByTimeAsync(2000); // звуки карточки и наклейки отзвучали
    stop!();
    stop = undefined;
    expect(root.querySelector(".praise__card")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion: уровень проходится, падения фигур и конфетти нет", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await openLevel("f1");
    placeBoxes(".fm-hole", ".fm-block");
    for (const item of [...root.querySelectorAll<HTMLElement>(".fm-block")]) {
      dragTo(item, root.querySelector<HTMLElement>(`.fm-hole[data-key="${item.dataset.key}"]`)!);
      expect(root.querySelector(".fm-fall")).toBeNull();
    }
    await winCard();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".confetti i")).toHaveLength(0);
    expect((await gameProgress("formy").load()).stars.f1).toBe(3);
  });

  it("pick: стрелки водят фокус по ответам и заворачивают по кругу", async () => {
    await openLevel("m4");
    const opts = [...root.querySelectorAll<HTMLButtonElement>(".fm-opt")];
    expect(opts.length).toBe(3);
    const layout = root.querySelector<HTMLElement>(".fm-layout")!;
    opts[0]!.focus();
    const press = (k: string, on: HTMLElement = document.activeElement as HTMLElement): KeyboardEvent => {
      const ev = key(k);
      on.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(true);
      return ev;
    };
    press("ArrowRight");
    expect(document.activeElement).toBe(opts[1]);
    press("ArrowRight");
    expect(document.activeElement).toBe(opts[2]);
    press("ArrowRight"); // заворот к первому
    expect(document.activeElement).toBe(opts[0]);
    press("ArrowLeft"); // заворот к последнему
    expect(document.activeElement).toBe(opts[2]);
    press("ArrowDown");
    expect(document.activeElement).toBe(opts[0]);
    press("ArrowUp");
    expect(document.activeElement).toBe(opts[2]);
    // Стрелка с самого layout (фокус не на ответе) ведёт к первому ответу.
    (document.activeElement as HTMLElement)?.blur();
    layout.dispatchEvent(key("ArrowRight"));
    expect(document.activeElement).toBe(opts[0]);
  });

  it("pick: Home и End прыгают к первому и последнему ответу", async () => {
    await openLevel("m4");
    const opts = [...root.querySelectorAll<HTMLButtonElement>(".fm-opt")];
    opts[1]!.focus();
    opts[1]!.dispatchEvent(key("Home"));
    expect(document.activeElement).toBe(opts[0]);
    opts[0]!.dispatchEvent(key("End"));
    expect(document.activeElement).toBe(opts[2]);
  });

  it("pick: стрелки перешагивают погасший (disabled) ответ", async () => {
    await openLevel("m4");
    const wrong = root.querySelector<HTMLButtonElement>(".fm-opt:not([data-ok])")!;
    wrong.click();
    expect(wrong.disabled).toBe(true);
    const live = [...root.querySelectorAll<HTMLButtonElement>(".fm-opt")].filter((b) => !b.disabled);
    expect(live.length).toBe(2);
    live[0]!.focus();
    live[0]!.dispatchEvent(key("ArrowRight"));
    expect(document.activeElement).toBe(live[1]);
    live[1]!.dispatchEvent(key("ArrowRight")); // заворот, пропуская погасший
    expect(document.activeElement).toBe(live[0]);
    live[0]!.dispatchEvent(key("ArrowLeft"));
    expect(document.activeElement).toBe(live[1]);
    live[1]!.dispatchEvent(key("Home"));
    expect(document.activeElement).toBe(live[0]);
    live[0]!.dispatchEvent(key("End"));
    expect(document.activeElement).toBe(live[1]);
    // Погасший ответ не получает фокус от стрелок.
    expect(document.activeElement).not.toBe(wrong);
  });
});
