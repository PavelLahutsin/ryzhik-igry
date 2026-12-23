/**
 * «Домик Рыжика»: защита от повторного keydown, от раннего закрытия ящика
 * при быстром двойном тапе и от переключения дня/ночи вне сцены.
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
    readLocal: vi.fn(() => false),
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
      return "domik";
    },
  },
}));

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import "./scenes";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

const RECT = { left: 0, top: 0, right: 1600, bottom: 1000, width: 1600, height: 1000, x: 0, y: 0, toJSON: () => RECT };
const FINDS_KEY = "ryzhik-igry:domik:found";

const key = (k: string, repeat: boolean): KeyboardEvent =>
  new KeyboardEvent("keydown", { key: k, repeat, bubbles: true, cancelable: true });

describe("«Домик Рыжик» — защиты ввода", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(RECT as unknown as DOMRect);
    vi.spyOn(Math, "random").mockImplementation(createRng(7));
    history.replaceState(null, "", "#/");
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    unpick();
    history.replaceState(null, "", "#/");
    localStorage.clear();
    clearTips();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  async function open(sceneId: string): Promise<void> {
    localStorage.setItem(FINDS_KEY, JSON.stringify(["night"]));
    history.replaceState(null, "", `#/domik/${sceneId}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(`.dm-world--${sceneId}`)).not.toBeNull();
  }

  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  const toyboxSrc = (): string =>
    root.querySelector(".dm-prop--toybox .dm-prop__art img")?.getAttribute("src") ?? "";

  it("удержание клавиши на предмете не повторяет реакцию (e.repeat)", async () => {
    await open("dom");
    const clock = root.querySelector<HTMLElement>(".dm-prop--clock")!;
    clock.dispatchEvent(key("Enter", false));
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("ding");
    vi.mocked(audio.play).mockClear();
    clock.dispatchEvent(key("Enter", true));
    clock.dispatchEvent(key(" ", true));
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("ding");
    expect(root.querySelectorAll(".dm-bubble--free")).toHaveLength(1);
  });

  it("удержание клавиши на герое не повторяет прыжок и реплику (e.repeat)", async () => {
    await open("dom");
    const ryzhik = [...root.querySelectorAll<HTMLElement>(".dm-char")].find((n) => n.getAttribute("aria-label") === "Рыжик")!;
    ryzhik.dispatchEvent(key("Enter", false));
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(ryzhik.querySelector(".dm-bubble")).not.toBeNull();
    vi.mocked(audio.play).mockClear();
    ryzhik.querySelector(".dm-bubble")!.remove();
    ryzhik.dispatchEvent(key("Enter", true));
    ryzhik.dispatchEvent(key(" ", true));
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("boing");
    expect(ryzhik.querySelector(".dm-bubble")).toBeNull();
  });

  it("быстрый двойной тап по ящику: первый таймер не закрывает крышку раньше второго", async () => {
    await open("dom");
    const toybox = root.querySelector<HTMLElement>(".dm-prop--toybox")!;
    expect(toyboxSrc()).not.toContain("toybox-open");
    toybox.click();
    await vi.advanceTimersByTimeAsync(60);
    expect(toyboxSrc()).toContain("toybox-open");
    // Второй тап через 600 мс сбрасывает таймер закрытия.
    await vi.advanceTimersByTimeAsync(540);
    toybox.click();
    await vi.advanceTimersByTimeAsync(60);
    // Прошло 1200 мс с первого тапа, но только 660 со второго: крышка ещё открыта.
    await vi.advanceTimersByTimeAsync(600);
    expect(toyboxSrc()).toContain("toybox-open");
    // А через 1200 мс после второго тапа крышка закрывается.
    await vi.advanceTimersByTimeAsync(600);
    expect(toyboxSrc()).not.toContain("toybox-open");
  });

  it("быстрый двойной тап по скворечнику не бросает ошибок и даёт две реплики", async () => {
    await open("sad");
    const birdhouse = root.querySelector<HTMLElement>(".dm-prop--birdhouse")!;
    birdhouse.click();
    await vi.advanceTimersByTimeAsync(400);
    expect(root.querySelector(".dm-bubble--free")?.textContent).toBe("Чик-чирик!");
    birdhouse.click();
    await vi.advanceTimersByTimeAsync(100);
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("tweet");
    // Таймеры закрытия от обоих тапов отрабатывают без ошибок.
    await vi.advanceTimersByTimeAsync(2500);
  });

  it("кнопка дня/ночи вне сцены ничего не делает и не бросает ошибок", async () => {
    await open("dom");
    const nightBtn = root.querySelector<HTMLButtonElement>(".dm-night-btn")!;
    go("#/domik/");
    await microtasks();
    expect(root.querySelector(".dm-world")).toBeNull();
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.setTheme).mockClear();
    expect(() => nightBtn.click()).not.toThrow();
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("magic");
    expect(vi.mocked(audio.setTheme)).not.toHaveBeenCalled();
  });
});
