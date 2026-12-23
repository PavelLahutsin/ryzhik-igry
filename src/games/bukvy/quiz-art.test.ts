/**
 * «Азбука-картинки» (playAbc): рисованные картинки из abc-art доезжают лениво,
 * открытая буква перерисовывается с картинками, поздний чанк после ухода ничего
 * не трогает, отказ чанка не ломает игру; aria-подписи и reduced motion.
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

const h = vi.hoisted(() => ({
  audio: {
    play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
    hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
    playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
    get enabled() { return true; }, get music() { return false; }, get theme() { return "bukvy"; },
  },
}));
vi.mock("../../shared/audio", () => ({ audio: h.audio, NOTES: [523, 587, 659, 698, 784, 880, 988, 1046] }));

import type { PlayApi } from "../../shared/levelgame";
import { ABC_LEVELS } from "./quiz-levels";

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function until(cond: () => boolean, timeout = 4000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeout) throw new Error("until: условие не выполнилось");
    await wait(10);
  }
}

function makeApi() {
  const win = vi.fn();
  const setHint = vi.fn();
  let hint: (() => void) | null = null;
  let demo: (() => void) | null = null;
  const api: PlayApi = {
    win,
    setTool: vi.fn(),
    setHint: (fn) => { hint = fn; setHint(fn); },
    setDemo: (fn) => { demo = fn; },
  };
  return { api, win, setHint, runHint: () => hint?.(), runDemo: () => demo?.() };
}

let stage: HTMLElement;
let stop: (() => void) | undefined;
let playQuiz: typeof import("./quiz-play").playQuiz;

const cards = (): HTMLButtonElement[] => [...stage.querySelectorAll<HTMLButtonElement>(".bq-card")];
const cardOf = (letter: string): HTMLButtonElement => cards().find((c) => c.querySelector(".bq-card__l")?.textContent === letter)!;
const wordArts = (): number => stage.querySelectorAll(".bq-word__art").length;

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.doUnmock("./abc-art");
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
  stage = document.body.appendChild(document.createElement("div"));
  ({ playQuiz } = await import("./quiz-play"));
});

afterEach(() => {
  stop?.();
  stop = undefined;
  document.body.replaceChildren();
  vi.doUnmock("./abc-art");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("ленивые картинки азбуки", () => {
  it("сначала видны имеющиеся картинки, рисованные доезжают; открытая буква перерисовывается", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    // Аист есть только в abc-art: до загрузки чанка карточка А без картинки.
    expect(cardOf("А").querySelector(".bq-card__art")).toBeNull();
    expect(cardOf("Б").querySelector(".bq-card__art")).not.toBeNull();
    expect(cardOf("В").querySelector(".bq-card__art")).not.toBeNull();
    const wordsBox = stage.querySelector(".bq-words")!;
    cardOf("А").click();
    expect([...stage.querySelectorAll(".bq-word__name")].map((n) => n.textContent)).toEqual(["Аист", "Арбуз", "Акула"]);
    expect(wordArts()).toBe(1); // только Арбуз (есть в словах игры)
    await until(() => wordArts() === 3);
    expect(stage.querySelectorAll(".bq-card__art").length).toBe(3);
    expect(stage.querySelector(".bq-words")).toBe(wordsBox);
    expect([...stage.querySelectorAll(".bq-word__name")].map((n) => n.textContent)).toEqual(["Аист", "Арбуз", "Акула"]);
  });

  it("уход до загрузки чанка: картинки не дорисовываются в отсоединённый экран", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    cardOf("А").click();
    expect(wordArts()).toBe(1);
    const cardA = cardOf("А");
    stop!();
    stop = undefined;
    await wait(120);
    expect(cardA.querySelector(".bq-card__art")).toBeNull();
    expect(wordArts()).toBe(1);
    expect(stage.querySelectorAll(".bq-card__art").length).toBe(2);
  });

  it("чанк картинок не загрузился: игра проходится без картинок и без падения", async () => {
    vi.doMock("./abc-art", () => {
      throw new Error("offline");
    });
    ({ playQuiz } = await import("./quiz-play"));
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    await wait(80);
    for (const letter of ["А", "Б", "В"]) cardOf(letter).click();
    expect(cards().every((c) => c.disabled)).toBe(true);
    expect(ctl.setHint).toHaveBeenLastCalledWith(null);
    // Открыта последняя буква В: Вишня и Варежка уже есть в игре, Ваза — только в abc-art.
    expect([...stage.querySelectorAll(".bq-word__name")].map((n) => n.textContent)).toEqual(["Вишня", "Варежка", "Ваза"]);
    expect(wordArts()).toBe(2); // рисованная Ваза так и не приехала, имеющиеся на месте
  });

  it("aria-подписи карточек и живой регион слов; reduced motion прячет руку", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    expect(cardOf("А").getAttribute("aria-label")).toBe("Буква а");
    expect(cardOf("Б").getAttribute("aria-label")).toBe("Буква бэ");
    expect(cardOf("В").getAttribute("aria-label")).toBe("Буква вэ");
    expect(stage.querySelector(".bq-words")?.getAttribute("aria-live")).toBe("polite");
    for (const c of cards()) expect(c.getAttribute("type")).toBe("button");
    ctl.runDemo();
    expect(document.querySelector(".guide-hand")).toBeNull();
  });
});
