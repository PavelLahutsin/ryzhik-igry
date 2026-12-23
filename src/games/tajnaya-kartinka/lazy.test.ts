/**
 * «Тайная картинка»: экраны грузятся по требованию. Индикатор «Секундочку…»,
 * ошибка и «Ещё раз», быстрое переключение и уход во время загрузки не рисуют
 * в ушедший экран.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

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
  await ctl.wait("game");
  ctl.maybeFail("game");
  return importOriginal<typeof import("./screens/game")>();
});

vi.mock("./screens/collection", async (importOriginal) => {
  await ctl.wait("collection");
  return importOriginal<typeof import("./screens/collection")>();
});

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

function go(hash: string): void {
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

it("пока экран игры грузится, виден индикатор «Секундочку…»", async () => {
  ctl.hold("game");
  const { mount } = await import("./index");
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  await microtasks();
  await settle();
  expect(root.querySelector(".boot__text")?.textContent).toContain("Секундочку");
  expect(root.querySelector("canvas.field")).toBeNull();
  ctl.release("game");
  await until(() => root.querySelector("canvas.field") !== null);
  expect(root.querySelector("canvas.field")).not.toBeNull();
  expect(root.querySelector(".boot__text")).toBeNull();
});

it("уход во время загрузки: экран не рисуется в ушедший DOM, таймеров нет", async () => {
  ctl.hold("collection");
  const { mount } = await import("./index");
  history.replaceState(null, "", "#/tajnaya-kartinka/collection");
  stop = mount(root);
  await microtasks();
  stop!();
  stop = undefined;
  ctl.release("collection");
  await settle();
  await vi.advanceTimersByTimeAsync(400);
  expect(root.querySelector(".screen--collection")).toBeNull();
  expect(document.querySelector(".screen--collection")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
});

it("быстрое переключение: старый экран не рисуется в ушедший", async () => {
  const { mount } = await import("./index");
  history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
  stop = mount(root);
  // Не дожидаясь экран игры, уходим в коллекцию.
  go("#/tajnaya-kartinka/collection");
  await until(() => root.querySelector(".screen--collection") !== null);
  await vi.advanceTimersByTimeAsync(400);
  expect(root.querySelector(".screen--collection")).not.toBeNull();
  expect(root.querySelector("canvas.field")).toBeNull();
  expect(root.querySelectorAll(".screen")).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(0);
});
