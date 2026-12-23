/**
 * «Домик Рыжика»: комнаты грузятся по требованию. Индикатор «Секундочку…»,
 * ошибка загрузки и «Ещё раз», быстрое переключение комнат и уход во время
 * загрузки не должны рисовать в уже ушедший экран.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Настоящий setTimeout: динамические импорты требуют реальных macrotask-уступок,
// пока таймеры приложения подменены фейковыми.
const realSetTimeout = globalThis.setTimeout;

const ctl = vi.hoisted(() => {
  const holds = new Map<string, Promise<void>>();
  const resolvers = new Map<string, () => void>();
  const failOnce = new Set<string>();
  return {
    hold(id: string): void {
      let res!: () => void;
      holds.set(id, new Promise<void>((r) => { res = r; }));
      resolvers.set(id, res);
    },
    release(id: string): void {
      resolvers.get(id)?.();
      resolvers.delete(id);
    },
    async wait(id: string): Promise<void> {
      const p = holds.get(id);
      holds.delete(id);
      if (p) await p;
    },
    fail(id: string): void {
      failOnce.add(id);
    },
    maybeFail(id: string): void {
      if (failOnce.has(id)) {
        failOnce.delete(id);
        throw new Error("chunk failed");
      }
    },
  };
});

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

vi.mock("./room-dom", async (importOriginal) => {
  await ctl.wait("dom");
  ctl.maybeFail("dom");
  return importOriginal<typeof import("./room-dom")>();
});
vi.mock("./room-sad", async (importOriginal) => {
  await ctl.wait("sad");
  return importOriginal<typeof import("./room-sad")>();
});
vi.mock("./room-rechka", async (importOriginal) => {
  await ctl.wait("rechka");
  return importOriginal<typeof import("./room-rechka")>();
});
vi.mock("./room-dvor", async (importOriginal) => {
  await ctl.wait("dvor");
  return importOriginal<typeof import("./room-dvor")>();
});
vi.mock("./room-plyazh", async (importOriginal) => {
  await ctl.wait("plyazh");
  return importOriginal<typeof import("./room-plyazh")>();
});

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
// Прогреваем тяжёлый glob картинок, чтобы первая комната грузилась быстро.
import "./pics";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** Даёт динамическим импортам (реальный I/O) и таймерам приложения полностью отработать. */
async function flush(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
  }
}

const RECT = { left: 0, top: 0, right: 1600, bottom: 1000, width: 1600, height: 1000, x: 0, y: 0, toJSON: () => RECT };
const FINDS_KEY = "ryzhik-igry:domik:found";

describe("«Домик Рыжик» — ленивая загрузка комнат", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem(FINDS_KEY, JSON.stringify(["night"]));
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
    history.replaceState(null, "", "#/");
    root = document.body.appendChild(document.createElement("div"));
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

  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  it("пока комната грузится, виден индикатор «Секундочку…»", async () => {
    ctl.hold("sad");
    history.replaceState(null, "", "#/domik/sad");
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(".dm-load")?.textContent).toContain("Секундочку");
    expect(root.querySelector(".dm-world")).toBeNull();
    ctl.release("sad");
    await flush();
    expect(root.querySelector(".dm-world--sad")).not.toBeNull();
    expect(root.querySelector(".dm-load")).toBeNull();
  });

  it("ошибка загрузки комнаты показывает «Ещё раз», и повтор открывает комнату", async () => {
    ctl.fail("dom");
    history.replaceState(null, "", "#/domik/dom");
    stop = mount(root);
    await flush();
    expect(root.querySelector(".dm-world")).toBeNull();
    expect(root.querySelector(".dm-load")?.getAttribute("role")).toBe("alert");
    expect(root.querySelector(".dm-load__text")?.textContent).toContain("не загрузилась");
    const retry = [...root.querySelectorAll<HTMLButtonElement>(".dm-load button")].find((b) => b.textContent === "Ещё раз")!;
    expect(retry).toBeTruthy();
    retry.click();
    await flush();
    expect(root.querySelector(".dm-world--dom")).not.toBeNull();
    expect(root.querySelector(".dm-load")).toBeNull();
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("tap");
  });

  it("быстрое переключение: старая комната не перерисовывает новую", async () => {
    ctl.hold("dvor");
    history.replaceState(null, "", "#/domik/dvor");
    stop = mount(root);
    await microtasks();
    // Не дожидаясь dvor, уходим в les.
    go("#/domik/les");
    await flush();
    expect(root.querySelector(".dm-world--les")).not.toBeNull();
    // Только теперь догружается dvor — он не должен перетереть les.
    ctl.release("dvor");
    await flush();
    expect(root.querySelector(".dm-world--les")).not.toBeNull();
    expect(root.querySelector(".dm-world--dvor")).toBeNull();
    expect(root.querySelectorAll(".dm-world")).toHaveLength(1);
  });

  it("уход во время загрузки: комната не рисуется и таймеров не остаётся", async () => {
    ctl.hold("rechka");
    history.replaceState(null, "", "#/domik/rechka");
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(".dm-load")).not.toBeNull();
    stop!();
    stop = undefined;
    ctl.release("rechka");
    await flush();
    expect(root.querySelector(".dm-world")).toBeNull();
    expect(root.querySelector(".game--domik")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("уход в список во время загрузки: комната не рисуется", async () => {
    ctl.hold("plyazh");
    history.replaceState(null, "", "#/domik/plyazh");
    stop = mount(root);
    await microtasks();
    go("#/domik/");
    await microtasks();
    ctl.release("plyazh");
    await flush();
    expect(root.querySelector(".dm-world")).toBeNull();
    expect(root.querySelectorAll(".dm-tab")).toHaveLength(9);
  });
});
