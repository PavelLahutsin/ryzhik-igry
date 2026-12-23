/**
 * «Тайная картинка»: ошибка загрузки чанка показывает «Ещё раз», и повтор
 * действительно перезагружает чанк (сброшенный кеш промиса).
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const realSetTimeout = globalThis.setTimeout;
const state = vi.hoisted(() => ({ failed: false }));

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

vi.mock("./screens/game", async (importOriginal) => {
  if (!state.failed) {
    state.failed = true;
    throw new Error("chunk failed");
  }
  return importOriginal<typeof import("./screens/game")>();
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

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  localStorage.clear();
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

it("ошибка загрузки показывает «Ещё раз», и повтор открывает экран", async () => {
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
});
