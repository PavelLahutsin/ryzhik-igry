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

  it("новый уровень kg13 проходится: три верных ответа из лесных картинок", async () => {
    await openLevel(13);
    expect(LEVELS[12]!.id).toBe("kg13");
    for (let round = 0; round < 3; round++) {
      await vi.advanceTimersByTimeAsync(500);
      const target = targetOf(13, round);
      expect(itemsOf("les").map((i) => i.id)).toContain(target.id);
      card(target.id)!.click();
      await vi.advanceTimersByTimeAsync(1800);
      await microtasks();
    }
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    const progress = await gameProgress("kto-govorit").load();
    expect(progress.completed).toContain("kg13");
  });

  it("новый уровень kg25 проходится: четыре картинки фермы, три разных цели", async () => {
    await openLevel(25);
    expect(LEVELS[24]!.id).toBe("kg25");
    expect(root.querySelectorAll(".kg-card")).toHaveLength(4);
    const seen = new Set<string>();
    for (let round = 0; round < 3; round++) {
      await vi.advanceTimersByTimeAsync(500);
      const target = targetOf(25, round);
      expect(itemsOf("ferma").map((i) => i.id)).toContain(target.id);
      seen.add(target.id);
      card(target.id)!.click();
      await vi.advanceTimersByTimeAsync(1800);
      await microtasks();
    }
    expect(seen.size).toBe(3);
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    const progress = await gameProgress("kto-govorit").load();
    expect(progress.completed).toContain("kg25");
  });

  it("новый уровень kg20 проходится: четыре морские картинки, три разных цели", async () => {
    await openLevel(20);
    expect(LEVELS[19]!.id).toBe("kg20");
    expect(root.querySelectorAll(".kg-card")).toHaveLength(4);
    const seen = new Set<string>();
    for (let round = 0; round < 3; round++) {
      await vi.advanceTimersByTimeAsync(500);
      const target = targetOf(20, round);
      expect(itemsOf("more").map((i) => i.id)).toContain(target.id);
      seen.add(target.id);
      card(target.id)!.click();
      await vi.advanceTimersByTimeAsync(1800);
      await microtasks();
    }
    expect(seen.size).toBe(3);
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    const progress = await gameProgress("kto-govorit").load();
    expect(progress.completed).toContain("kg20");
  });

  it.each([[1, 2], [3, 3], [4, 4], [13, 2], [16, 4], [20, 4]])("на уровне %i ровно %i карточки, все из своего мира", async (levelNumber, count) => {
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

  it("лампочка после ошибки отменяет отложенный повтор: звук цели не обрывается и не начинается заново", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    const wrongId = [...root.querySelectorAll(".kg-card")]
      .map((c) => c.getAttribute("data-id"))
      .find((id) => id !== target.id)!;
    card(wrongId)!.click();
    playObject.mockClear();
    const lamp = root.querySelector<HTMLButtonElement>(".btn--hint")!;
    expect(lamp.hidden).toBe(false);
    lamp.click();
    // The hint sounds the target right away and highlights its card.
    expect(playObject).toHaveBeenCalledTimes(1);
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
    expect(card(target.id)!.classList.contains("is-hinted")).toBe(true);
    // The replay the miss scheduled must stay silent: one voice, not two.
    await vi.advanceTimersByTimeAsync(600);
    expect(playObject).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    expect(playObject).toHaveBeenCalledTimes(1);
  });

  it("две ошибки подряд: автоподсказка звучит сразу, отложенные повторы молчат", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    const wrongId = [...root.querySelectorAll(".kg-card")]
      .map((c) => c.getAttribute("data-id"))
      .find((id) => id !== target.id)!;
    const wrong = card(wrongId)!;
    wrong.click();
    playObject.mockClear();
    wrong.click();
    // The second miss auto-hints: the target sounds once, immediately.
    expect(card(target.id)!.classList.contains("is-hinted")).toBe(true);
    expect(playObject).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(600);
    expect(playObject).toHaveBeenCalledTimes(1);
  });

  it("лампочка без ошибок стоит одну звезду и не мешает пройти раунд", async () => {
    await openLevel(1);
    for (let round = 0; round < 3; round++) {
      await vi.advanceTimersByTimeAsync(500);
      if (round === 0) root.querySelector<HTMLButtonElement>(".btn--hint")!.click();
      card(targetOf(1, round).id)!.click();
      await vi.advanceTimersByTimeAsync(1800);
      await microtasks();
    }
    await vi.advanceTimersByTimeAsync(700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
  });

  it("пока звучит голос, на кнопке бегут волны; повтор продлевает их, а не обрывает", async () => {
    await openLevel(1);
    const listen = root.querySelector<HTMLButtonElement>(".kg-listen")!;
    const waves = (): boolean => listen.classList.contains("is-playing");
    expect(waves()).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(waves()).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    listen.click();
    // The first voice would have ended here: the waves belong to the second one now.
    await vi.advanceTimersByTimeAsync(400);
    expect(waves()).toBe(true);
    await vi.advanceTimersByTimeAsync(1900);
    expect(waves()).toBe(false);
  });

  it("при выключенном звуке волны не бегут", async () => {
    const sound = audio as unknown as { enabled?: boolean };
    sound.enabled = false;
    try {
      await openLevel(1);
      await vi.advanceTimersByTimeAsync(500);
      expect(playObject).toHaveBeenCalledTimes(1);
      expect(root.querySelector(".kg-listen.is-playing")).toBeNull();
    } finally {
      delete sound.enabled;
    }
  });

  it("вокруг верной карточки вылетают звёздочки и сами исчезают; у неверной их нет", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    [...root.querySelectorAll<HTMLButtonElement>(".kg-card")].find((c) => c.dataset.id !== target.id)!.click();
    expect(root.querySelector(".kg-stars")).toBeNull();
    const right = card(target.id)!;
    right.click();
    expect(right.querySelectorAll(".kg-stars__one")).toHaveLength(8);
    await vi.advanceTimersByTimeAsync(1100);
    expect(root.querySelector(".kg-stars")).toBeNull();
    expect(right.classList.contains("is-right")).toBe(true);
  });

  it("prefers-reduced-motion: звёздочек нет, раунд засчитан", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    card(targetOf(1, 0).id)!.click();
    expect(root.querySelector(".kg-stars")).toBeNull();
    await vi.advanceTimersByTimeAsync(1800);
    expect(roundNum()).toBe("2 из 3");
  });

  it("после возврата из фона звук задания звучит снова, если ответа ещё не было", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    const target = targetOf(1, 0);
    playObject.mockClear();
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(playObject).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(playObject).toHaveBeenCalledWith(target.id, target.sound, "kto");
    hidden.mockRestore();
  });

  it("после верного ответа лампочка не звучит поверх праздничного звука", async () => {
    await openLevel(1);
    await vi.advanceTimersByTimeAsync(500);
    card(targetOf(1, 0).id)!.click();
    playObject.mockClear();
    root.querySelector<HTMLButtonElement>(".btn--hint")!.click();
    expect(playObject).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(350);
    expect(playObject).toHaveBeenCalledTimes(1);
  });
});
