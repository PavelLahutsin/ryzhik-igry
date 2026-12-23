/**
 * «Профессии»: «Спасатель бережёт дом» играется с клавиатуры (Enter/Space,
 * без повторов от зажатой клавиши), слушатели снимаются при уходе, а
 * спокойное движение (calm) убирает живую анимацию сцены.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/audio", () => ({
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

import { createScope, type Scope } from "../../../shared/lifecycle";
import type { PlayApi } from "../../../shared/levelgame";
import { safety } from "../data/safety";
import { playSafety } from "./safety";
import { calm } from "./shared";

const origAnimate = Element.prototype.animate;
const origBBox = (SVGElement.prototype as unknown as Record<string, unknown>).getBBox;

let stage: HTMLElement;
let scope: Scope;
let api: PlayApi;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = (() => ({ cancel() {}, finish() {} })) as unknown as typeof Element.prototype.animate;
  (SVGElement.prototype as unknown as Record<string, unknown>).getBBox = () => ({ x: 0, y: 0, width: 20, height: 20 });
  delete document.documentElement.dataset.motion;
  stage = document.body.appendChild(document.createElement("div"));
  scope = createScope();
  api = { win: vi.fn(), setTool: vi.fn(), setHint: vi.fn(), setDemo: vi.fn() } as unknown as PlayApi;
});

afterEach(() => {
  scope.dispose();
  stage.remove();
  document.body.replaceChildren();
  delete document.documentElement.dataset.motion;
  Element.prototype.animate = origAnimate;
  if (origBBox === undefined) delete (SVGElement.prototype as unknown as Record<string, unknown>).getBBox;
  else (SVGElement.prototype as unknown as Record<string, unknown>).getBBox = origBBox;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function openKitchen(): void {
  playSafety({ stage, api, later: scope.later, scope }, safety[0]!);
}

const thing = (id: string): SVGGElement => stage.querySelector<SVGGElement>(`[data-thing="${id}"]`)!;
const dotsDone = (): number => stage.querySelectorAll(".pr-guide__dots i.is-done").length;

function press(id: string, key: string, repeat = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
  thing(id).dispatchEvent(event);
  return event;
}

describe("«Спасатель бережёт дом» — игра с клавиатуры", () => {
  it("каждая вещь — кнопка с именем для читалки", () => {
    openKitchen();
    const nodes = [...stage.querySelectorAll<SVGGElement>("[data-thing]")];
    expect(nodes.length).toBe(safety[0]!.things.length);
    for (const node of nodes) {
      expect(node.getAttribute("role")).toBe("button");
      expect(node.getAttribute("tabindex")).toBe("0");
      expect(node.getAttribute("aria-label")).toBeTruthy();
    }
    expect(thing("plita").getAttribute("aria-label")).toBe("Плита");
    expect(thing("chaynik").getAttribute("aria-label")).toBe("Чайник");
    expect(thing("nozh").getAttribute("aria-label")).toBe("Нож");
    expect(thing("spichki").getAttribute("aria-label")).toBe("Спички");
    expect(thing("himiya").getAttribute("aria-label")).toBe("Бытовая химия");
    expect(thing("frukty").getAttribute("aria-label")).toBe("Фрукты");
  });

  it("Enter находит опасность и отменяет действие клавиши", () => {
    openKitchen();
    const event = press("plita", "Enter");
    expect(event.defaultPrevented).toBe(true);
    expect(thing("plita").classList.contains("is-found")).toBe(true);
    expect(dotsDone()).toBe(1);
  });

  it("Space тоже находит опасность", () => {
    openKitchen();
    const event = press("chaynik", " ");
    expect(event.defaultPrevented).toBe(true);
    expect(thing("chaynik").classList.contains("is-found")).toBe(true);
    expect(dotsDone()).toBe(1);
  });

  it("зажатая клавиша (repeat) не срабатывает повторно", () => {
    openKitchen();
    const held = press("nozh", "Enter", true);
    expect(held.defaultPrevented).toBe(false);
    expect(thing("nozh").classList.contains("is-found")).toBe(false);
    expect(dotsDone()).toBe(0);
    press("nozh", "Enter");
    expect(thing("nozh").classList.contains("is-found")).toBe(true);
  });

  it("другие клавиши не активируют вещь", () => {
    openKitchen();
    const event = press("spichki", "a");
    expect(event.defaultPrevented).toBe(false);
    expect(thing("spichki").classList.contains("is-found")).toBe(false);
  });

  it("повторный Enter на найденной вещи не добавляет значок", () => {
    openKitchen();
    press("plita", "Enter");
    press("plita", "Enter");
    expect(stage.querySelectorAll(".pr-badge")).toHaveLength(1);
    expect(dotsDone()).toBe(1);
  });

  it("весь уровень проходится с клавиатуры: победа один раз", async () => {
    openKitchen();
    for (const id of ["plita", "chaynik", "nozh", "spichki", "himiya"]) press(id, "Enter");
    expect(dotsDone()).toBe(5);
    await vi.advanceTimersByTimeAsync(3600);
    expect(api.win).toHaveBeenCalledTimes(1);
    // После победы клавиши больше ничего не находят.
    press("frukty", "Enter");
    expect(thing("frukty").classList.contains("is-wiggle")).toBe(false);
  });

  it("после ухода клавиши и клики больше не активируют вещи", () => {
    openKitchen();
    scope.dispose();
    press("spichki", "Enter");
    thing("spichki").dispatchEvent(new Event("click", { bubbles: true }));
    expect(thing("spichki").classList.contains("is-found")).toBe(false);
    expect(dotsDone()).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("спокойное движение (calm)", () => {
  it("обычный режим: calm выключен, сцена живая", () => {
    expect(calm()).toBe(false);
    openKitchen();
    expect(stage.querySelector(".pr-scene svg")!.classList.contains("is-live")).toBe(true);
  });

  it("системное prefers-reduced-motion включает calm", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    expect(calm()).toBe(true);
    openKitchen();
    expect(stage.querySelector(".pr-scene svg")!.classList.contains("is-live")).toBe(false);
  });

  it("переключатель data-motion=reduced включает calm без системной настройки", () => {
    document.documentElement.dataset.motion = "reduced";
    expect(calm()).toBe(true);
    openKitchen();
    expect(stage.querySelector(".pr-scene svg")!.classList.contains("is-live")).toBe(false);
  });
});
