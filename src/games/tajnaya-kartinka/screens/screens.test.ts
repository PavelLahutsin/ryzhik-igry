/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
  },
}));

import { levels, worlds } from "../data/levels";
import { mount } from "../index";
import { lastWin } from "../storage";
import { renderCollection } from "./collection";
import { renderLevels } from "./levels";
import { renderStart } from "./start";
import { PRAISE, renderWin } from "./win";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

const realSetTimeout = globalThis.setTimeout;

/** Poll with real I/O until the condition holds: a lazy screen now loads its
    CSS chunk too, so cold mounts need more than a few microtasks (as in lazy.test.ts). */
async function until(fn: () => boolean): Promise<void> {
  for (let i = 0; i < 500; i++) {
    if (fn()) return;
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
}

function seedProgress(completed: string[], stars: Record<string, number>): void {
  localStorage.setItem("ryzhik-kartinka:progress", JSON.stringify({ completed, stars }));
}

const origScroll = HTMLElement.prototype.scrollIntoView;

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "#/tajnaya-kartinka/");
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
  });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  HTMLElement.prototype.scrollIntoView = () => {};
  root = document.body.appendChild(document.createElement("div"));
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  localStorage.clear();
  HTMLElement.prototype.scrollIntoView = origScroll;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function go(hash: string): void {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

describe("стартовый экран", () => {
  it("без прогресса счёт скрыт, кнопки ведут в игру и коллекцию", async () => {
    stop = renderStart(root);
    await microtasks();
    expect(root.querySelector(".title")?.textContent).toBe("Тайная картинка");
    const score = root.querySelector<HTMLElement>(".start__score")!;
    expect(score.hidden).toBe(true);
    const play = [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Играть")!;
    play.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/levels");
    root.querySelector<HTMLButtonElement>(".btn--ghost")!.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/collection");
    root.querySelector<HTMLButtonElement>(".home-back")!.click();
    expect(window.location.hash).toBe("#/");
  });

  it("с прогрессом показывает счёт картинок и звёзд", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 2 });
    stop = renderStart(root);
    await microtasks();
    const score = root.querySelector<HTMLElement>(".start__score")!;
    expect(score.hidden).toBe(false);
    expect(score.textContent).toBe(`Картинок: 1 из ${levels.length} · ★ 2`);
  });

  it("loadProgress после dispose не трогает отсоединённый DOM", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 3 });
    stop = renderStart(root);
    const score = root.querySelector<HTMLElement>(".start__score")!;
    stop();
    stop = undefined;
    await microtasks();
    expect(score.hidden).toBe(true);
    expect(score.textContent).toBe("");
    expect(root.querySelector(".screen--start")).toBeNull();
  });
});

describe("список картинок", () => {
  it("все миры и уровни на месте; открыт только первый, остальные под замком", async () => {
    stop = renderLevels(root);
    await microtasks();
    expect(root.querySelectorAll(".world")).toHaveLength(worlds.length);
    const cards = [...root.querySelectorAll<HTMLButtonElement>(".level-card")];
    expect(cards).toHaveLength(levels.length);
    expect(cards[0]!.classList.contains("is-next")).toBe(true);
    expect(cards[0]!.disabled).toBe(false);
    expect(cards[1]!.classList.contains("is-locked")).toBe(true);
    expect(cards[1]!.disabled).toBe(true);
    expect(root.querySelectorAll(".world.is-locked")).toHaveLength(worlds.length - 1);
    cards[0]!.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/game/ryzhik-stoit");
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/tajnaya-kartinka/levels.css", "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
  });

  it("пройденный уровень показывает звёзды и открывает следующий", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 2 });
    stop = renderLevels(root);
    await microtasks();
    const cards = [...root.querySelectorAll<HTMLButtonElement>(".level-card")];
    expect(cards[0]!.classList.contains("is-done")).toBe(true);
    expect(cards[0]!.getAttribute("aria-label")).toBe("Рыжик, звёзд: 2 из 3");
    expect(cards[0]!.querySelectorAll(".star.is-on")).toHaveLength(2);
    expect(cards[1]!.classList.contains("is-next")).toBe(true);
    expect(root.querySelector(".world__stars")?.textContent).toBe(`★ 2 из ${worlds[0]!.levels.length * 3}`);
  });

  it("dispose до загрузки прогресса не рисует миры", async () => {
    stop = renderLevels(root);
    stop();
    stop = undefined;
    await microtasks();
    expect(root.querySelector(".world")).toBeNull();
    expect(root.querySelector(".screen--list")).toBeNull();
  });
});

describe("экран победы", () => {
  it("свежая победа: звёзды из lastWin, похвала, «Дальше» открыто, lastWin очищен", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 3 });
    localStorage.setItem("ryzhik-kartinka:last-win", JSON.stringify({ id: "ryzhik-stoit", stars: 3 }));
    stop = renderWin(root, "ryzhik-stoit");
    await microtasks();
    expect(root.querySelectorAll(".stars--big .star.is-on")).toHaveLength(3);
    expect(root.querySelector(".praise__why")?.textContent).toBe(PRAISE[3]);
    const buttons = [...root.querySelectorAll<HTMLButtonElement>(".win__actions button")];
    const next = buttons.find((b) => b.textContent === "Дальше")!;
    const again = buttons.find((b) => b.textContent === "Ещё раз")!;
    expect(next.hidden).toBe(false);
    expect(again.hidden).toBe(true);
    expect(await lastWin()).toBeNull();
    next.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/game/ryzhik-mashet");
  });

  it("из коллекции: лучший результат, «Ещё раз» видно при меньше трёх звёзд", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 2 });
    stop = renderWin(root, "ryzhik-stoit");
    await microtasks();
    expect(root.querySelectorAll(".stars--big .star.is-on")).toHaveLength(2);
    expect(root.querySelector(".praise__why")?.textContent).toBe(PRAISE[2]);
    const buttons = [...root.querySelectorAll<HTMLButtonElement>(".win__actions button")];
    const again = buttons.find((b) => b.textContent === "Ещё раз")!;
    expect(again.hidden).toBe(false);
    again.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/game/ryzhik-stoit");
    buttons.find((b) => b.textContent === "Коллекция")!.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/collection");
  });

  it("без прогресса — одна звезда и «Дальше» скрыто", async () => {
    stop = renderWin(root, "ryzhik-stoit");
    await microtasks();
    expect(root.querySelectorAll(".stars--big .star.is-on")).toHaveLength(1);
    expect(root.querySelector(".praise__why")?.textContent).toBe(PRAISE[1]);
    const next = [...root.querySelectorAll<HTMLButtonElement>(".win__actions button")].find((b) => b.textContent === "Дальше")!;
    expect(next.hidden).toBe(true);
  });

  it("несуществующий уровень уводит к списку", async () => {
    stop = renderWin(root, "нет-такого");
    await microtasks();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/levels");
    expect(root.querySelector(".screen--win")).toBeNull();
  });

  it("dispose до загрузки не добавляет звёзды в отсоединённый экран", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 3 });
    stop = renderWin(root, "ryzhik-stoit");
    const view = root.querySelector(".screen--win")!;
    stop();
    stop = undefined;
    await microtasks();
    expect(view.querySelector(".stars--big")).toBeNull();
  });
});

describe("коллекция", () => {
  it("пустая коллекция показывает добрую подсказку", async () => {
    stop = renderCollection(root);
    await microtasks();
    const empty = root.querySelector<HTMLElement>(".collection__empty")!;
    expect(empty.hidden).toBe(false);
    expect(empty.textContent).toContain("Пока пусто");
    expect(root.querySelectorAll(".collection__world")).toHaveLength(0);
  });

  it("открытые картинки собраны по мирам и ведут на экран победы", async () => {
    seedProgress(["ryzhik-stoit", "mama"], { "ryzhik-stoit": 2, mama: 1 });
    stop = renderCollection(root);
    await microtasks();
    expect(root.querySelector<HTMLElement>(".collection__empty")!.hidden).toBe(true);
    expect(root.querySelectorAll(".collection__world")).toHaveLength(2);
    const cards = [...root.querySelectorAll<HTMLButtonElement>(".level-card")];
    expect(cards).toHaveLength(2);
    expect(cards[0]!.querySelectorAll(".star.is-on")).toHaveLength(2);
    cards[0]!.click();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/win/ryzhik-stoit");
  });

  it("dispose до загрузки не рисует миры", async () => {
    seedProgress(["ryzhik-stoit"], { "ryzhik-stoit": 1 });
    stop = renderCollection(root);
    stop();
    stop = undefined;
    await microtasks();
    expect(root.querySelector(".collection__world")).toBeNull();
  });
});

describe("роутер игры (index.ts)", () => {
  it("hash ведёт по экранам, dataset.route обновляется, dispose всё снимает", async () => {
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(".screen--start")).not.toBeNull();
    expect(document.body.dataset.route).toBe("start");

    go("#/tajnaya-kartinka/levels");
    await until(() => root.querySelector(".screen--list") !== null);
    expect(root.querySelector(".screen--list")).not.toBeNull();
    expect(root.querySelector(".screen--start")).toBeNull();
    expect(document.body.dataset.route).toBe("levels");

    go("#/tajnaya-kartinka/game/ryzhik-zmey");
    await until(() => root.querySelector("canvas.field") !== null);
    expect(root.querySelector("canvas.field")).not.toBeNull();
    expect(document.body.dataset.route).toBe("game");

    go("#/tajnaya-kartinka/collection");
    await until(() => root.querySelector(".screen--collection") !== null);
    expect(root.querySelector(".screen--collection")).not.toBeNull();
    expect(root.querySelector("canvas.field")).toBeNull();
    expect(document.body.dataset.route).toBe("collection");

    go("#/tajnaya-kartinka/win/ryzhik-stoit");
    await until(() => root.querySelector(".screen--win") !== null);
    expect(root.querySelector(".screen--win")).not.toBeNull();
    expect(document.body.dataset.route).toBe("win");

    go("#/tajnaya-kartinka/ерунда");
    await microtasks();
    expect(root.querySelector(".screen--start")).not.toBeNull();

    stop();
    stop = undefined;
    expect(root.children).toHaveLength(0);
    go("#/tajnaya-kartinka/levels");
    await microtasks();
    expect(root.children).toHaveLength(0);
  });

  it("быстрые переходы не оставляют два экрана сразу", async () => {
    stop = mount(root);
    go("#/tajnaya-kartinka/game/ryzhik-zmey");
    go("#/tajnaya-kartinka/levels");
    go("#/tajnaya-kartinka/collection");
    await until(() => root.querySelector(".screen--collection") !== null);
    expect(root.querySelectorAll(".screen")).toHaveLength(1);
    expect(root.querySelector(".screen--collection")).not.toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
