/**
 * Меню и «Подарок дня»: уход с экрана (вызов cleanup) не должен оставлять
 * таймеры, кадры rAF и слушатели на window/document. Подсказка про музыку
 * не появляется на чужом экране, отложенные промисы ничего не дорисовывают.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    say: vi.fn(),
    unlock: vi.fn(),
    star: vi.fn(),
    setTheme: vi.fn(),
    toggleMenuMusic: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    get audible() {
      return true;
    },
    get enabled() {
      return true;
    },
    get music() {
      return false;
    },
  },
}));
vi.mock("../shared/tips", () => ({ tipOnce: vi.fn(), clearTips: vi.fn() }));
vi.mock("./whats-new", () => ({ offerNews: vi.fn(() => false) }));

import { tipOnce } from "../shared/tips";
import { renderHome } from "./home";
import { dailyButton } from "./daily";

let rafCount = 0;

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  document.body.replaceChildren();
  rafCount = 0;
  vi.stubGlobal("requestAnimationFrame", () => ++rafCount);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

/** Прокрутить промисы хранилища и ленивых модулей под фейковыми таймерами. */
async function flush(): Promise<void> {
  for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(0);
}

describe("home: меню не переживает свой уход", () => {
  it("мгновенный уход: ни таймеров, ни подсказок, ни узлов после cleanup", async () => {
    const winAdd = vi.spyOn(window, "addEventListener");
    const docAdd = vi.spyOn(document, "addEventListener");
    const root = document.body.appendChild(document.createElement("div"));
    const stop = renderHome(root);
    expect(root.querySelector(".screen--home")).not.toBeNull();

    stop();

    expect(root.querySelector(".screen--home")).toBeNull();
    expect(root.childElementCount).toBe(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(tipOnce).not.toHaveBeenCalled();
    expect(root.childElementCount).toBe(0);
    expect(document.querySelector(".tip")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(rafCount).toBe(0);
    expect(winAdd).not.toHaveBeenCalled();
    // jsdom сам вешает служебные mouseover/mouseout для :hover — не в счёт.
    const appListeners = docAdd.mock.calls.filter(([t]) => t !== "mouseover" && t !== "mouseout");
    expect(appListeners).toEqual([]);
  });

  it("уход после загрузки меню: подсказка про музыку не срабатывает на чужом экране", async () => {
    const root = document.body.appendChild(document.createElement("div"));
    const stop = renderHome(root);
    await flush(); // хранилище, «Что нового», перерисовка звука

    stop();

    expect(root.childElementCount).toBe(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(tipOnce).not.toHaveBeenCalled();
    expect(root.childElementCount).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(rafCount).toBe(0);
  });
});

describe("daily: «Подарок дня» не оставляет следов", () => {
  async function openGift(): Promise<{ btn: HTMLElement; overlay: HTMLElement }> {
    let overlay: HTMLElement | null = null;
    const btn = dailyButton((o) => {
      overlay = o;
      document.body.append(o);
    });
    document.body.append(btn);
    await vi.advanceTimersByTimeAsync(0);
    btn.click();
    expect(overlay).not.toBeNull();
    return { btn, overlay: overlay! };
  }

  it("открыл и закрыл «Спасибо!»: ни узлов, ни таймеров, ни слушателей", async () => {
    const winAdd = vi.spyOn(window, "addEventListener");
    const docAdd = vi.spyOn(document, "addEventListener");
    const { btn, overlay } = await openGift();
    const thanks = [...overlay.querySelectorAll("button")].find((b) => b.textContent === "Спасибо!")!;
    thanks.click();
    expect(document.querySelector(".gift")).toBeNull();
    btn.remove();

    await vi.advanceTimersByTimeAsync(30_000);
    expect(document.querySelector(".gift")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    expect(winAdd).not.toHaveBeenCalled();
    const appListeners = docAdd.mock.calls.filter(([t]) => t !== "mouseover" && t !== "mouseout");
    expect(appListeners).toEqual([]);
  });

  it("уход с экрана посреди подарка: кадр не оживляет отсоединённый оверлей", async () => {
    const { btn, overlay } = await openGift();
    const framesBefore = rafCount;
    overlay.remove();
    btn.remove();

    await vi.advanceTimersByTimeAsync(30_000);
    expect(rafCount).toBe(framesBefore); // новых кадров после ухода нет
    expect(document.querySelector(".gift")).toBeNull();
    expect(overlay.classList.contains("is-open")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });
});
