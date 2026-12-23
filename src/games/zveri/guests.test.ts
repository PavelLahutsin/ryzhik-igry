/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
  },
}));

import { audio } from "../../shared/audio";
import type { PlayApi } from "../../shared/levelgame";
import { levels as paraLevels } from "../najdi-paru/levels";
import { animalArt } from "./animals";
import { NEW_LEVELS, NEW_WORLDS, type NewLevel } from "./guests-data";
import { arrivals, playGuests } from "./guests-play";

describe("Кто новенький?", () => {
  it("levels are valid", () => {
    const old = new Set(paraLevels.map((l) => l.id));
    const ids = new Set<string>();
    for (const l of NEW_LEVELS) {
      expect(old.has(l.id) || ids.has(l.id), l.id).toBe(false);
      ids.add(l.id);
      expect(NEW_WORLDS.some((w) => w.id === l.world)).toBe(true);
      expect(l.pool, l.id).not.toContain("fox");
      expect(new Set(l.pool).size, l.id).toBe(l.pool.length);
      expect(l.pool.length, l.id).toBeGreaterThanOrEqual(l.start + l.steps);
      expect(l.start).toBeGreaterThanOrEqual(1);
      for (const a of l.pool) expect(animalArt(a)?.svg, `${l.id} ${a}`).toMatch(/^<(svg|img)/);
      // the sheep and the lamb look alike: never together
      expect(l.pool.includes("sheep") && l.pool.includes("lamb"), l.id).toBe(false);
    }
  });
  it("gets harder: more animals, then shuffling", () => {
    const sizes = NEW_LEVELS.map((l) => l.start + l.steps);
    for (let i = 1; i < sizes.length; i++) expect(sizes[i]!).toBeGreaterThanOrEqual(sizes[i - 1]!);
    expect(NEW_LEVELS.filter((l) => l.world !== "nw-hard").every((l) => !l.shuffle)).toBe(true);
  });
  it("arrivals have no repeats", () => {
    for (const l of NEW_LEVELS) {
      const a = arrivals(l);
      expect(a).toHaveLength(l.start + l.steps);
      expect(new Set(a).size).toBe(a.length);
    }
  });
});

// ---------------------------------------------------------------- DOM
/** Свой уровень с одним новеньким: промахи и подсказки легко посчитать по звёздам. */
const ONE_STEP: NewLevel = {
  id: "test-one",
  world: "nw-easy",
  title: "Тестовый лужок",
  pool: ["squirrel", "hare", "hedgehog"],
  start: 1,
  steps: 1,
  shuffle: false,
  done: "Все в сборе!",
};

function setup(level: NewLevel) {
  const stage = document.body.appendChild(document.createElement("div"));
  const api: PlayApi = { win: vi.fn(), setTool: vi.fn(), setHint: vi.fn(), setDemo: vi.fn() };
  const dispose = playGuests(stage, level, 0, api);
  const lamp = (): void => (vi.mocked(api.setHint).mock.calls[0]![0] as () => void)();
  const guest = (id: string): HTMLButtonElement => stage.querySelector<HTMLButtonElement>(`.zv-guest[data-id="${id}"]`)!;
  return { stage, api, dispose, lamp, guest };
}

/** Занавес закрылся, новенький пришёл, занавес открылся — можно нажимать. */
async function openRound(level: NewLevel): Promise<void> {
  await vi.advanceTimersByTimeAsync(2600 + 700 * level.start);
  await vi.advanceTimersByTimeAsync(700);
  await vi.advanceTimersByTimeAsync(500);
}

/** Правильный ответ и следующий круг: 1300 мс паузы, затем занавес (700 + 500 мс). */
async function nextRound(): Promise<void> {
  await vi.advanceTimersByTimeAsync(1300 + 700 + 500);
}

const winStars = (api: PlayApi): number => (vi.mocked(api.win).mock.calls[0]![0] as { stars: number }).stars;

describe("playGuests: автоподсказка и лампочка", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Детерминированный порядок: nw1 → [hare, hedgehog, squirrel], nw3 → [bird, bear, frog, raccoon].
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("автоподсказка после двух промахов считается в подсказки и снижает звёзды", async () => {
    const level = NEW_LEVELS.find((l) => l.id === "nw3")!;
    const { api, guest } = setup(level);
    await openRound(level); // новенький — bear, на лужке bird
    const bear = guest("bear");
    guest("bird").click();
    expect(bear.classList.contains("is-hinted")).toBe(false);
    guest("bird").click();
    expect(bear.classList.contains("is-hinted")).toBe(true);
    bear.click();
    await nextRound(); // frog
    guest("frog").click();
    await nextRound(); // raccoon
    guest("raccoon").click();
    expect(api.win).toHaveBeenCalledTimes(1);
    // 2 промаха ≤ free(3), но одна подсказка: ★★★ без подсказок, здесь ★★.
    expect(winStars(api)).toBe(2);
  });

  it("лампочка сразу после автоподсказки не считает ту же цель второй раз", async () => {
    const { api, guest, lamp } = setup(ONE_STEP);
    await openRound(ONE_STEP); // новенький — hedgehog, на лужке hare
    guest("hare").click();
    guest("hare").click(); // автоподсказка: hints = 1
    lamp(); // та же цель: второй раз не считается
    guest("hare").click(); // третий промах подряд: серия сброшена показом
    guest("hedgehog").click();
    expect(api.win).toHaveBeenCalledTimes(1);
    // 3 промаха > two(2): при hints = 1 ещё ★★, при задвоенных hints = 2 была бы ★.
    expect(winStars(api)).toBe(2);
  });

  it("автоподсказка не вспыхивает на каждый промах подряд", async () => {
    const level = NEW_LEVELS[0]!; // nw1: hare на лужке, новенький hedgehog
    const { guest } = setup(level);
    await openRound(level);
    const newcomer = guest("hedgehog");
    guest("hare").click();
    guest("hare").click();
    expect(newcomer.classList.contains("is-hinted")).toBe(true);
    newcomer.classList.remove("is-hinted"); // анимация подсказки отыграла
    guest("hare").click(); // третий промах: новой подсказки нет
    expect(newcomer.classList.contains("is-hinted")).toBe(false);
    guest("hare").click(); // четвёртый: два свежих промаха — подсказка снова
    expect(newcomer.classList.contains("is-hinted")).toBe(true);
  });

  it("лампочка без промахов считается один раз за цель", async () => {
    const { api, guest, lamp } = setup(ONE_STEP);
    await openRound(ONE_STEP);
    const newcomer = guest("hedgehog");
    lamp();
    expect(newcomer.classList.contains("is-hinted")).toBe(true);
    lamp(); // повторный показ той же цели не добавляет подсказку
    guest("hedgehog").click();
    expect(api.win).toHaveBeenCalledTimes(1);
    expect(winStars(api)).toBe(2); // без подсказок было бы 3
  });
});

describe("playGuests: уборка и клавиатура", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("dispose посреди круга убирает все таймеры: после ухода ничего не меняется", async () => {
    const level = NEW_LEVELS[0]!;
    const { stage, api, dispose } = setup(level);
    await vi.advanceTimersByTimeAsync(2600 + 700 * level.start); // занавес закрылся, гость ещё за ним
    const guests = stage.querySelector(".zv-guests")!;
    const curtain = stage.querySelector(".zv-curtain")!;
    const text = stage.querySelector(".zv-ask__text")!;
    const before = { count: guests.childElementCount, curtain: curtain.className, text: text.textContent };
    vi.mocked(audio.play).mockClear();
    dispose();
    stage.remove();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(guests.childElementCount).toBe(before.count);
    expect(curtain.className).toBe(before.curtain);
    expect(text.textContent).toBe(before.text);
    expect(api.win).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("dispose после открытого занавеса тоже не оставляет таймеров", async () => {
    const level = NEW_LEVELS[0]!;
    const { stage, api, dispose } = setup(level);
    await openRound(level);
    vi.mocked(audio.play).mockClear();
    dispose();
    stage.remove();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(api.win).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("гости — настоящие кнопки: фокус и активация с клавиатуры работают", async () => {
    const level = NEW_LEVELS[0]!;
    const { stage, guest } = setup(level);
    await openRound(level);
    const buttons = [...stage.querySelectorAll<HTMLButtonElement>(".zv-guest")];
    expect(buttons.length).toBe(2);
    for (const b of buttons) {
      expect(b.tagName).toBe("BUTTON");
      expect(b.type).toBe("button");
      expect(b.tabIndex).toBe(0);
      expect(b.disabled).toBe(false);
      expect(b.getAttribute("aria-label")).toBeTruthy();
    }
    const newcomer = guest("hedgehog");
    newcomer.focus();
    expect(document.activeElement).toBe(newcomer);
    // Enter/Space на кнопке рождает click — тот же путь, что и у клавиатуры.
    newcomer.click();
    expect(newcomer.classList.contains("is-right")).toBe(true);
    expect(stage.querySelectorAll(".zv-steps i.is-on")).toHaveLength(1);
  });
});
