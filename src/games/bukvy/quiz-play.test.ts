/**
 * «Цифры и буквы»: режимы «Азбука-картинки» и «На какую букву?» (quiz-play),
 * подсказки, отложенные переходы и победа, уборка при dispose, reduced motion.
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
    readLocal: vi.fn(() => true),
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
      return "bukvy";
    },
  },
}));

import { audio } from "../../shared/audio";
import type { PlayApi } from "../../shared/levelgame";
import { createRng } from "../../shared/rng";
import { LEVEL_IDS } from "../level-ids";
import { ABC } from "./abc";
import { allLevels, allWorlds } from "./all";
import { ABC_LEVELS, FIRST_LEVELS } from "./quiz-levels";
import { playQuiz } from "./quiz-play";

function makeApi() {
  const win = vi.fn();
  const setHint = vi.fn();
  const setDemo = vi.fn();
  let hint: (() => void) | null = null;
  let demo: (() => void) | null = null;
  const api: PlayApi = {
    win,
    setTool: vi.fn(),
    setHint: (fn) => {
      hint = fn;
      setHint(fn);
    },
    setDemo: (fn) => {
      demo = fn;
      setDemo(fn);
    },
  };
  return { api, win, setHint, setDemo, runHint: () => hint?.(), runDemo: () => demo?.() };
}

describe("«Азбука-картинки» (playAbc)", () => {
  let stage: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    vi.spyOn(Math, "random").mockImplementation(createRng(3));
    stage = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  const cards = (): HTMLButtonElement[] => [...stage.querySelectorAll<HTMLButtonElement>(".bq-card")];
  const cardOf = (letter: string): HTMLButtonElement => cards().find((c) => c.querySelector(".bq-card__l")?.textContent === letter)!;

  it("тап по карточке называет букву и показывает её слова; победы ещё нет", () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    expect(cards().map((c) => c.querySelector(".bq-card__l")?.textContent)).toEqual(["А", "Б", "В"]);
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("Нажми на картинку. Я назову букву!");
    cardOf("А").click();
    expect(vi.mocked(audio.readLocal)).toHaveBeenCalledWith("Буква а");
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("А (а) — Аист");
    expect([...stage.querySelectorAll(".bq-word__name")].map((n) => n.textContent)).toEqual(["Аист", "Арбуз", "Акула"]);
    expect(cardOf("А").classList.contains("is-heard")).toBe(true);
    expect(cardOf("А").classList.contains("is-open")).toBe(true);
    expect(cardOf("Б").classList.contains("is-open")).toBe(false);
    expect(ctl.win).not.toHaveBeenCalled();
    // Повторный тап по той же букве не приближает победу.
    cardOf("А").click();
    expect(ctl.win).not.toHaveBeenCalled();
    expect(cards().some((c) => c.disabled)).toBe(false);
  });

  it("все буквы услышаны — победа один раз, карточки disabled, повторные тапы молчат", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    for (const letter of ["А", "Б", "В"]) cardOf(letter).click();
    expect(cards().every((c) => c.disabled)).toBe(true);
    expect(ctl.setHint).toHaveBeenLastCalledWith(null);
    expect(ctl.win).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3200);
    expect(ctl.win).toHaveBeenCalledTimes(1);
    expect(ctl.win).toHaveBeenCalledWith({ stars: 3, why: "3 звёзды — без подсказок!" }, "А, Б, В — здорово!");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("magic");
    for (const c of cards()) c.click();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(ctl.win).toHaveBeenCalledTimes(1);
  });

  it("подсказка светит следующую неслышанную букву, показ рисует руку", () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    ctl.runHint();
    expect(cardOf("А").classList.contains("is-hint")).toBe(true);
    cardOf("А").click();
    ctl.runHint();
    expect(cardOf("Б").classList.contains("is-hint")).toBe(true);
    ctl.runDemo();
    expect(document.querySelector(".guide-hand")).not.toBeNull();
  });

  it("dispose во время ожидания победы отменяет отложенные later", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    for (const letter of ["А", "Б", "В"]) cardOf(letter).click();
    stop!();
    stop = undefined;
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(ctl.win).not.toHaveBeenCalled();
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion: показ без руки, проходимость и победа сохраняются", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const ctl = makeApi();
    stop = playQuiz(stage, ABC_LEVELS[0]!, ctl.api);
    ctl.runDemo();
    expect(document.querySelector(".guide-hand")).toBeNull();
    for (const letter of ["А", "Б", "В"]) cardOf(letter).click();
    await vi.advanceTimersByTimeAsync(3200);
    expect(ctl.win).toHaveBeenCalledWith({ stars: 3, why: "3 звёзды — без подсказок!" }, "А, Б, В — здорово!");
  });
});

describe("«На какую букву?» (playFirst)", () => {
  let stage: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    vi.spyOn(Math, "random").mockImplementation(createRng(3));
    stage = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  const okButton = (): HTMLButtonElement => stage.querySelector<HTMLButtonElement>(".bq-letter[data-ok]")!;
  const wrongButtons = (): HTMLButtonElement[] => [...stage.querySelectorAll<HTMLButtonElement>(".bq-letter:not([data-ok])")];
  const picWord = (): string => stage.querySelector(".bq-pic__name")!.textContent!;

  it("верный ответ хвалит и через 2 с показывает следующий раунд; двойной клик не пропускает раунд", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    expect(picWord()).toBe("Арбуз");
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("С какой буквы начинается слово?");
    okButton().click();
    expect(okButton().classList.contains("is-right")).toBe(true);
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("А (а) — Арбуз");
    expect(vi.mocked(audio.readLocal)).toHaveBeenCalledWith("Буква а");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("pop");
    okButton().click(); // busy: второй клик не считается
    expect(picWord()).toBe("Арбуз");
    await vi.advanceTimersByTimeAsync(2000);
    expect(picWord()).toBe("Мячик");
    await vi.advanceTimersByTimeAsync(2000);
    expect(picWord()).toBe("Мячик"); // раунд не пропущен
    expect(ctl.win).not.toHaveBeenCalled();
  });

  it("неверная кнопка гаснет и блокируется; уровень продолжается до победы", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    const wrong = wrongButtons()[0]!;
    wrong.click();
    expect(wrong.disabled).toBe(true);
    expect(wrong.classList.contains("is-off")).toBe(true);
    expect(wrong.classList.contains("is-wrong")).toBe(true);
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("Послушай ещё раз: Арбуз!");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(picWord()).toBe("Арбуз");
    vi.mocked(audio.play).mockClear();
    wrong.click(); // заблокирована: ни звука, ни нового промаха
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    // Проходим все четыре раунда.
    for (let round = 0; round < 4; round++) {
      okButton().click();
      if (round < 3) await vi.advanceTimersByTimeAsync(2000);
    }
    expect(ctl.win).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1700);
    expect(ctl.win).toHaveBeenCalledTimes(1);
    // Один промах ещё даёт 3 звезды.
    expect(ctl.win).toHaveBeenCalledWith({ stars: 3, why: "3 звёзды — без подсказок!" }, "Отлично!");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("magic");
  });

  it("два промаха подряд включают автоподсказку; победа с 2 звёздами", async () => {
    const ctl = makeApi();
    const level = FIRST_LEVELS.find((l) => l.rounds[0]!.word === "Лампа")!;
    stop = playQuiz(stage, level, ctl.api);
    const [w1, w2] = wrongButtons();
    w1!.click();
    expect(okButton().classList.contains("is-hint")).toBe(false);
    w2!.click();
    expect(okButton().classList.contains("is-hint")).toBe(true);
    for (let round = 0; round < level.rounds.length; round++) {
      okButton().click();
      if (round < level.rounds.length - 1) await vi.advanceTimersByTimeAsync(2000);
    }
    await vi.advanceTimersByTimeAsync(1700);
    expect(ctl.win).toHaveBeenCalledWith({ stars: 2, why: "2 звёзды — были подсказки и ошибки. Без подсказок будет 3!" }, "Отлично!");
  });

  it("лампочка светит верную букву и стоит одной звезды", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    ctl.runHint();
    expect(okButton().classList.contains("is-hint")).toBe(true);
    ctl.runDemo();
    expect(document.querySelector(".guide-hand")).not.toBeNull();
    for (let round = 0; round < 4; round++) {
      okButton().click();
      if (round < 3) await vi.advanceTimersByTimeAsync(2000);
    }
    await vi.advanceTimersByTimeAsync(1700);
    expect(ctl.win).toHaveBeenCalledWith({ stars: 2, why: "2 звёзды — была подсказка. Без подсказок будет 3!" }, "Отлично!");
  });

  it("dispose во время перехода между раундами отменяет отложенный show", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    okButton().click();
    stop!();
    stop = undefined;
    await vi.advanceTimersByTimeAsync(5000);
    expect(picWord()).toBe("Арбуз");
    expect(ctl.win).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("dispose во время ожидания победы отменяет later победы", async () => {
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    for (let round = 0; round < 4; round++) {
      okButton().click();
      if (round < 3) await vi.advanceTimersByTimeAsync(2000);
    }
    stop!();
    stop = undefined;
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(ctl.win).not.toHaveBeenCalled();
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion: рука не рисуется, уровень проходится", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    const ctl = makeApi();
    stop = playQuiz(stage, FIRST_LEVELS[0]!, ctl.api);
    ctl.runDemo();
    expect(document.querySelector(".guide-hand")).toBeNull();
    for (let round = 0; round < 4; round++) {
      okButton().click();
      if (round < 3) await vi.advanceTimersByTimeAsync(2000);
    }
    await vi.advanceTimersByTimeAsync(1700);
    expect(ctl.win).toHaveBeenCalledWith({ stars: 3, why: "3 звёзды — без ошибок и без подсказок!" }, "Отлично!");
  });
});

describe("данные «Цифры и буквы»", () => {
  it("порядок allLevels и id совпадают с LEVEL_IDS['bukvy'], без дублей", () => {
    const ids = allLevels.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([...LEVEL_IDS.bukvy]);
    expect(allWorlds.map((w) => w.id)).toEqual(["digits", "schitaem", "skolko", "bolshe", "letters1", "letters2", "azbuka", "pervaya", "strochnye"]);
  });

  it("«Азбука-картинки» покрывает весь алфавит по порядку, «На какую букву?» — все 30 уровней", () => {
    expect(ABC_LEVELS.map((l) => l.id)).toEqual(Array.from({ length: 11 }, (_, i) => `az${i + 1}`));
    expect(ABC_LEVELS.flatMap((l) => l.letters.map((x) => x.letter))).toEqual(ABC.map((x) => x.letter));
    expect(FIRST_LEVELS.map((l) => l.id)).toEqual(Array.from({ length: 30 }, (_, i) => `fl${i + 1}`));
    expect(FIRST_LEVELS.find((l) => l.id === "fl25")!.title).toBe("Зимние слова");
    for (const l of FIRST_LEVELS) {
      expect(l.rounds.length).toBeGreaterThanOrEqual(2);
      for (const r of l.rounds) {
        expect(r.options).toContain(r.answer);
        expect(r.word[0]).toBe(r.answer);
      }
    }
  });
});
