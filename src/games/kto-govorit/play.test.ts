/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    playObject: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    setTheme: vi.fn(),
    hasVoice: vi.fn(() => false),
    star: vi.fn(),
  },
}));

import { audio } from "../../shared/audio";
import { gameProgress } from "../../shared/progress";
import { mount } from "./index";
import { LEVELS, buildRound, itemsOf, type KgItem } from "./rounds";

const playObject = vi.mocked(audio.playObject);
const play = vi.mocked(audio.play);

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** Цель раунда фиксирована для уровня, поэтому её можно знать заранее. */
const targetOf = (levelNumber: number, round: number): KgItem => buildRound(LEVELS[levelNumber - 1]!, round).target;

describe("«Кто так говорит?» — игра на уровне", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date"] });
    // Без анимаций руки-подсказки: jsdom не умеет Element.animate.
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    history.replaceState(null, "", "#/");
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    history.replaceState(null, "", "#/");
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  async function openLevel(levelNumber: number): Promise<void> {
    const done = LEVELS.slice(0, levelNumber - 1).map((l) => l.id);
    if (done.length > 0) {
      localStorage.setItem(
        "ryzhik-igry:kto-govorit:progress",
        JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((id) => [id, 1])) }),
      );
    }
    history.replaceState(null, "", `#/kto-govorit/play/${levelNumber}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks();
  }

  const card = (id: string): HTMLButtonElement | null => root.querySelector<HTMLButtonElement>(`.kg-card[data-id="${id}"]`);
  const roundNum = (): string | undefined => root.querySelector(".kg-round__num")?.textContent ?? undefined;

  it("в начале раунда через ~500 мс звучит звук цели", async () => {
    await openLevel(1);
    const target = targetOf(1, 0);
    expect(root.querySelector(".kg-grid")).not.toBeNull();
    expect(playObject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(499);
    expect(playObject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(playObject).toHaveBeenCalledTimes(1);
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
  });

  it("кнопка «Послушать ещё» снова проигрывает звук текущей цели", async () => {
    await openLevel(1);
    const target = targetOf(1, 0);
    await vi.advanceTimersByTimeAsync(500);
    playObject.mockClear();
    const listen = root.querySelector<HTMLButtonElement>(".kg-listen")!;
    expect(listen.textContent).toContain("Послушать ещё");
    listen.click();
    expect(audio.unlock).toHaveBeenCalled();
    expect(playObject).toHaveBeenCalledTimes(1);
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
  });

  it.each([[1, 2], [3, 3], [4, 4]])("на уровне %i ровно %i карточки, все из своего мира", async (levelNumber, count) => {
    await openLevel(levelNumber);
    const cards = [...root.querySelectorAll<HTMLButtonElement>(".kg-card")];
    expect(cards).toHaveLength(count);
    const ids = cards.map((c) => c.getAttribute("data-id"));
    expect(new Set(ids).size).toBe(count);
    const worldIds = new Set(itemsOf(LEVELS[levelNumber - 1]!.world).map((i) => i.id));
    for (const id of ids) expect(worldIds.has(id!)).toBe(true);
    expect(ids).toContain(targetOf(levelNumber, 0).id);
  });

  it("неверная карточка: раунд не меняется, is-wrong, звук цели повторяется, верную потом можно нажать", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    const wrongId = [...root.querySelectorAll(".kg-card")]
      .map((c) => c.getAttribute("data-id"))
      .find((id) => id !== target.id)!;
    const wrong = card(wrongId)!;
    playObject.mockClear();
    wrong.click();
    expect(wrong.classList.contains("is-wrong")).toBe(true);
    expect(play).toHaveBeenCalledWith("boing");
    expect(root.querySelector(".hint")?.textContent).toBe("Послушай ещё разок!");
    expect(roundNum()).toBe("1 из 3");
    expect(card(target.id)).not.toBeNull();
    expect(playObject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(600);
    expect(playObject).toHaveBeenCalledTimes(1);
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
    expect(roundNum()).toBe("1 из 3");
    const right = card(target.id)!;
    right.click();
    expect(right.classList.contains("is-right")).toBe(true);
    await vi.advanceTimersByTimeAsync(1800);
    expect(roundNum()).toBe("2 из 3");
  });

  it("верная карточка: is-right, подпись, sparkle, звук цели и новый раунд с новой целью", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    playObject.mockClear();
    play.mockClear();
    const right = card(target.id)!;
    right.click();
    expect(right.classList.contains("is-right")).toBe(true);
    expect(right.querySelector(".kg-card__name")?.textContent).toBe(`${target.name} — ${target.word}`);
    expect(play).toHaveBeenCalledWith("sparkle");
    for (const other of root.querySelectorAll(".kg-card")) {
      if (other !== right) expect(other.classList.contains("is-dim")).toBe(true);
    }
    expect(playObject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(350);
    expect(playObject).toHaveBeenCalledTimes(1);
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
    await vi.advanceTimersByTimeAsync(1450);
    expect(roundNum()).toBe("2 из 3");
    const next = targetOf(1, 1);
    expect(next.id).not.toBe(target.id);
    expect(card(next.id)).not.toBeNull();
    expect(root.querySelector(".kg-card.is-right")).toBeNull();
  });

  it("двойное нажатие на верную карточку не перескакивает через раунд", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const right = card(targetOf(1, 0).id)!;
    play.mockClear();
    right.click();
    right.click();
    expect(play).toHaveBeenCalledTimes(1);
    expect(play).toHaveBeenCalledWith("sparkle");
    await vi.advanceTimersByTimeAsync(1800);
    expect(roundNum()).toBe("2 из 3");
    expect(card(targetOf(1, 1).id)).not.toBeNull();
  });

  it("после третьего верного ответа — карточка победы со звёздами, прогресс сохранён", async () => {
    await openLevel(1);
    for (let round = 0; round < 3; round++) {
      await vi.advanceTimersByTimeAsync(500);
      card(targetOf(1, round).id)!.click();
      await vi.advanceTimersByTimeAsync(1800);
      await microtasks();
    }
    expect(play).toHaveBeenCalledWith("win");
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(root.querySelector(".praise__why")?.textContent).toBe("3 звёзды — без ошибок и без подсказок!");
    const progress = await gameProgress("kto-govorit").load();
    expect(progress.completed).toContain("kg1");
    expect(progress.stars.kg1).toBe(3);
  });

  it("stop() до первого вопроса отменяет отложенный звук цели и все таймеры", async () => {
    await openLevel(1);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    playObject.mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(playObject).not.toHaveBeenCalled();
    expect(root.querySelector(".kg-card")).toBeNull();
  });

  it("stop() после верного ответа отменяет следующий раунд и его звуки", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    card(targetOf(1, 0).id)!.click();
    stop!();
    stop = undefined;
    playObject.mockClear();
    play.mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(playObject).not.toHaveBeenCalled();
    expect(play).not.toHaveBeenCalled();
    expect(root.querySelector(".kg-grid")).toBeNull();
    expect(root.querySelector(".praise__card")).toBeNull();
  });
});
