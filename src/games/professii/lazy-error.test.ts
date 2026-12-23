/**
 * «Профессии»: ошибка загрузки чанка показывает «Ещё раз», и повтор
 * действительно перезагружает чанк (сброшенный кеш промиса).
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { levels as metaLevels } from "./meta";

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

vi.mock("./play/safety", async (importOriginal) => {
  if (!state.failed) {
    state.failed = true;
    throw new Error("chunk failed");
  }
  return importOriginal<typeof import("./play/safety")>();
});

import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";

const KEY = "ryzhik-igry:professii:progress";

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

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  clearTips();
  const done = metaLevels.map((l) => l.id);
  localStorage.setItem(KEY, JSON.stringify({ completed: done, stars: Object.fromEntries(done.map((id) => [id, 1])) }));
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  HTMLElement.prototype.setPointerCapture = () => {};
  HTMLElement.prototype.scrollIntoView = () => {};
  history.replaceState(null, "", "#/");
  root = document.body.appendChild(document.createElement("div"));
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  localStorage.clear();
  clearTips();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("ошибка загрузки показывает «Ещё раз», и повтор открывает уровень", async () => {
  const n = metaLevels.findIndex((l) => l.id === "dom-kuhnya") + 1;
  history.replaceState(null, "", `#/professii/play/${n}`);
  stop = mount(root);
  await settle();
  expect(root.querySelector(".pr-scene")).toBeNull();
  const alert = root.querySelector('.boot[role="alert"]')!;
  expect(alert).not.toBeNull();
  expect(alert.textContent).toContain("Не получилось загрузить");
  const retry = [...alert.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Ещё раз")!;
  expect(retry).toBeTruthy();
  retry.click();
  await until(() => root.querySelector(".pr-scene--kitchen") !== null);
  expect(root.querySelector(".pr-scene--kitchen")).not.toBeNull();
  expect(root.querySelector('.boot[role="alert"]')).toBeNull();
});
