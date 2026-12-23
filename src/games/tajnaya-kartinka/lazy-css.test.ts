/**
 * «Тайная картинка»: стили экрана применяются до его отрисовки (экран меряет
 * себя на маунте), упавший CSS-чанк показывает «Ещё раз» и грузится заново,
 * а возврат на старт оставляет только входные стили.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const realSetTimeout = globalThis.setTimeout;
// Vitest отдаёт CSS-импорты пустыми, поэтому лист экрана помечен меткой.
const state = vi.hoisted(() => ({ failCss: false, styleAtMount: "", sheet: "/*game-sheet*/" }));

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => true),
    setTheme: vi.fn(),
    playObject: vi.fn(),
    get theme() {
      return "home";
    },
  },
}));

// Настоящие листы экранов: проверяем правила, уникальные для каждого экрана.
// Фабрики моков подняты наверх файла, поэтому путь считаем от корня проекта.
const sheet = vi.hoisted(() => async (name: string): Promise<string> => {
  const { readFileSync } = await import("node:fs");
  return readFileSync(`src/games/tajnaya-kartinka/${name}`, "utf8");
});

vi.mock("./game.css?inline", async () => {
  if (state.failCss) {
    state.failCss = false;
    throw new Error("css chunk failed");
  }
  return { default: `${await sheet("game.css")}\n${state.sheet}` };
});
vi.mock("./style.css?inline", async () => ({ default: await sheet("style.css") }));
vi.mock("./levels.css?inline", async () => ({ default: await sheet("levels.css") }));
vi.mock("./collection.css?inline", async () => ({ default: await sheet("collection.css") }));
vi.mock("./win.css?inline", async () => ({ default: await sheet("win.css") }));

vi.mock("./screens/game", async (importOriginal) => {
  const mod = await importOriginal<typeof import("./screens/game")>();
  return {
    ...mod,
    renderGame: (root: HTMLElement, levelId: string) => {
      state.styleAtMount = document.getElementById("screen-style")?.textContent ?? "";
      return mod.renderGame(root, levelId);
    },
  };
});

import { mount } from "./index";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

async function settle(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
}

/** Poll with real I/O until the condition holds (cold chunk loads vary under load). */
async function until(fn: () => boolean): Promise<void> {
  for (let i = 0; i < 500; i++) {
    if (fn()) return;
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
  }
}

const styleText = (): string => document.getElementById("screen-style")?.textContent ?? "";

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  localStorage.clear();
  state.styleAtMount = "";
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  Element.prototype.setPointerCapture = vi.fn();
  Element.prototype.releasePointerCapture = vi.fn();
  HTMLElement.prototype.scrollIntoView = () => {};
  history.replaceState(null, "", "#/tajnaya-kartinka/");
  root = document.body.appendChild(document.createElement("div"));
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
  vi.restoreAllMocks();
});

function go(hash: string): void {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

it("упавший CSS-чанк показывает «Ещё раз», и повтор открывает экран", async () => {
  state.failCss = true;
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  await settle();
  expect(root.querySelector("canvas.field")).toBeNull();
  expect(root.textContent).toContain("Не получилось загрузить");
  const retry = [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Ещё раз")!;
  expect(retry).toBeTruthy();
  retry.click();
  await until(() => root.querySelector("canvas.field") !== null);
  expect(root.querySelector("canvas.field")).not.toBeNull();
  expect(styleText()).toContain(state.sheet);
});

it("стили экрана на месте до того, как экран меряет себя", async () => {
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  await until(() => root.querySelector("canvas.field") !== null);
  expect(state.styleAtMount).toContain(state.sheet);
});

it("возврат на старт оставляет только входные стили", async () => {
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  await until(() => root.querySelector("canvas.field") !== null);
  expect(styleText()).toContain(state.sheet);
  go("#/tajnaya-kartinka/");
  await until(() => root.querySelector(".screen--start") !== null);
  expect(styleText()).not.toContain(state.sheet);
});

it("каждый экран приносит свой лист; старт не несёт правил игры и победы", async () => {
  history.replaceState(null, "", "#/tajnaya-kartinka/levels");
  stop = mount(root);
  await until(() => root.querySelector(".level-grid") !== null);
  expect(styleText()).toContain(".level-grid");
  expect(styleText()).not.toContain(".screen--game");

  go("#/tajnaya-kartinka/game/ryzhik-zmey");
  await until(() => root.querySelector("canvas.field") !== null);
  expect(styleText()).toContain(".screen--game");
  expect(styleText()).not.toContain(".level-grid");

  go("#/tajnaya-kartinka/win/ryzhik-stoit");
  await until(() => root.querySelector(".screen--win") !== null);
  expect(styleText()).toContain(".win__art");
  expect(styleText()).not.toContain(".screen--game");

  go("#/tajnaya-kartinka/collection");
  await until(() => root.querySelector(".screen--collection") !== null);
  expect(styleText()).toContain(".collection__empty");
  expect(styleText()).toContain(".level-grid");
  expect(styleText()).not.toContain(".win__art");

  go("#/tajnaya-kartinka/");
  await until(() => root.querySelector(".screen--start") !== null);
  for (const rule of [".level-grid", ".screen--game", ".win__art", ".collection__empty"]) {
    expect(styleText()).not.toContain(rule);
  }
});

it("уход во время загрузки не монтирует экран и не применяет его стили", async () => {
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  stop();
  stop = undefined;
  await settle();
  expect(root.querySelector(".screen--game")).toBeNull();
  expect(document.querySelector("canvas.field")).toBeNull();
  expect(styleText()).not.toContain(state.sheet);
});

it("быстрый возврат на старт во время загрузки оставляет входные стили", async () => {
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  go("#/tajnaya-kartinka/");
  await settle();
  expect(root.querySelector(".screen--start")).not.toBeNull();
  expect(root.querySelector("canvas.field")).toBeNull();
  expect(root.querySelectorAll(".screen")).toHaveLength(1);
  expect(styleText()).not.toContain(state.sheet);
});
