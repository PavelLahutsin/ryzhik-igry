/**
 * «Профессии»: «Спасатель бережёт дом», полка магазина и монетки играются с
 * клавиатуры (Enter/Space, без повторов от зажатой клавиши), фокус не падает
 * на <body>, когда вещь исчезает, слушатели снимаются при уходе, а спокойное
 * движение (calm) убирает живую анимацию сцены.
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

import { audio } from "../../../shared/audio";
import { pickedNode } from "../../../shared/drag";
import { createScope, type Scope } from "../../../shared/lifecycle";
import type { PlayApi } from "../../../shared/levelgame";
import { doctor } from "../data/doctor";
import { safety } from "../data/safety";
import { shop } from "../data/shop";
import { playSafety } from "./safety";
import { playShop } from "./shop";
import { calm } from "./shared";
import { playSteps } from "./steps";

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

function keyOn(node: Element, key: string, repeat = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
  node.dispatchEvent(event);
  return event;
}

describe("«Продавец собирает корзинку» — игра с клавиатуры", () => {
  const shelfItem = (id: string): HTMLElement => stage.querySelector<HTMLElement>(`.pr-shelf__item[data-id="${id}"]`)!;
  const coinList = (): HTMLElement[] => [...stage.querySelectorAll<HTMLElement>(".pr-coin")];
  const freeCoin = (): HTMLElement => stage.querySelector<HTMLElement>(".pr-coin:not(.is-placed)")!;
  const tillCount = (): string => stage.querySelector(".pr-till__count")?.textContent ?? "";

  function openShop(): void {
    playShop({ stage, api, later: scope.later, scope }, shop[0]!);
  }

  async function payTime(): Promise<void> {
    for (const id of ["apple", "banana", "carrot"]) keyOn(shelfItem(id), "Enter");
    await vi.advanceTimersByTimeAsync(900);
  }

  it("Enter на вещи с полки берёт её, как касание", () => {
    openShop();
    const event = keyOn(shelfItem("apple"), "Enter");
    expect(event.defaultPrevented).toBe(true);
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(1);
    expect(stage.querySelector('.pr-list__row[data-id="apple"]')?.classList.contains("is-done")).toBe(true);
    expect(shelfItem("apple").classList.contains("is-taken")).toBe(true);
  });

  it("Space тоже берёт, а зажатая клавиша не повторяет", () => {
    openShop();
    const held = keyOn(shelfItem("banana"), " ", true);
    expect(held.defaultPrevented).toBe(false);
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(0);
    keyOn(shelfItem("banana"), " ");
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(1);
  });

  it("взятая вещь повторно с клавиатуры не берётся", () => {
    openShop();
    keyOn(shelfItem("apple"), "Enter");
    vi.mocked(audio.play).mockClear();
    keyOn(shelfItem("apple"), "Enter");
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(1);
    expect(audio.play).not.toHaveBeenCalledWith("boing");
  });

  it("чужая вещь с клавиатуры — такой же мягкий промах", () => {
    openShop();
    keyOn(shelfItem("pear"), "Enter");
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(stage.querySelector(".pr-guide__text")?.textContent).toBe("Груша? Этого нет в списке.");
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(0);
  });

  it("монетки — кнопки с фокусом; Enter кладёт монетку в кассу", async () => {
    openShop();
    await payTime();
    const list = coinList();
    expect(list).toHaveLength(5);
    for (const coin of list) {
      expect(coin.getAttribute("role")).toBe("button");
      expect(coin.getAttribute("tabindex")).toBe("0");
    }
    list[0]!.focus();
    const event = keyOn(list[0]!, "Enter");
    expect(event.defaultPrevented).toBe(true);
    expect(tillCount()).toBe("1");
    expect(list[0]!.classList.contains("is-placed")).toBe(true);
    // Исчезнувшая монетка не роняет фокус на <body>.
    expect(document.activeElement).toBe(list[1]);
  });

  it("зажатый Enter не кладёт монетку дважды", async () => {
    openShop();
    await payTime();
    const coin = freeCoin();
    coin.focus();
    const held = keyOn(coin, "Enter", true);
    expect(held.defaultPrevented).toBe(false);
    expect(tillCount()).toBe("0");
  });

  it("стрелки ходят по монеткам и обходят положенные", async () => {
    openShop();
    await payTime();
    const list = coinList();
    list[0]!.focus();
    keyOn(list[0]!, "ArrowRight");
    expect(document.activeElement).toBe(list[1]);
    keyOn(list[1]!, "ArrowLeft");
    expect(document.activeElement).toBe(list[0]);
    keyOn(list[0]!, "Enter");
    keyOn(list[1]!, "ArrowLeft");
    expect(document.activeElement).toBe(list[4]);
  });

  it("последняя монетка: фокус на кассе, победа один раз", async () => {
    openShop();
    await payTime();
    for (let i = 0; i < 3; i++) {
      const coin = freeCoin();
      coin.focus();
      keyOn(coin, "Enter");
    }
    expect(tillCount()).toBe("3");
    expect(document.activeElement).toBe(stage.querySelector(".pr-till"));
    await vi.advanceTimersByTimeAsync(2000);
    expect(api.win).toHaveBeenCalledTimes(1);
    // Запасные монетки после оплаты ничего не делают.
    const spare = freeCoin();
    spare.focus();
    keyOn(spare, "Enter");
    expect(tillCount()).toBe("3");
  });

  it("после ухода клавиши больше ничего не берут", async () => {
    openShop();
    scope.dispose();
    keyOn(shelfItem("apple"), "Enter");
    expect(stage.querySelectorAll(".pr-basket__item")).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("после ухода монетки не кладутся в кассу", async () => {
    openShop();
    await payTime();
    scope.dispose();
    const coin = freeCoin();
    keyOn(coin, "Enter");
    expect(tillCount()).toBe("0");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("«Ветеринар лечит» — клавиатура и фокус в лотке", () => {
  const toolNode = (id: string): HTMLElement => stage.querySelector<HTMLElement>(`.pr-tool[data-tool="${id}"]`)!;

  function openClinic(): void {
    playSteps({ stage, api, later: scope.later, scope }, doctor[0]!);
  }

  it("Enter берёт инструмент, второй Enter применяет его к шагу", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, "Enter");
    expect(pickedNode()).toBe(thermo);
    expect(stage.querySelector(".pr-sr")?.textContent).toContain("в лапке");
    keyOn(thermo, "Enter");
    expect(pickedNode()).toBeNull();
    expect(dotsDone()).toBe(1);
    expect(thermo.classList.contains("is-used")).toBe(true);
  });

  it("зажатая клавиша не берёт инструмент", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    const held = keyOn(thermo, "Enter", true);
    expect(held.defaultPrevented).toBe(false);
    expect(pickedNode()).toBeNull();
  });

  it("Escape кладёт инструмент обратно на полку", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, "Enter");
    keyOn(thermo, "Escape");
    expect(pickedNode()).toBeNull();
    expect(dotsDone()).toBe(0);
    expect(stage.querySelector(".pr-sr")?.textContent).toContain("снова на полке");
  });

  it("Space тоже берёт инструмент и применяет его", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, " ");
    expect(pickedNode()).toBe(thermo);
    keyOn(thermo, " ");
    expect(pickedNode()).toBeNull();
    expect(dotsDone()).toBe(1);
    expect(thermo.classList.contains("is-used")).toBe(true);
  });

  it("не тот инструмент с клавиатуры — мягкий промах, шаг не уходит, лапка пуста", () => {
    openClinic();
    const medicine = toolNode("medicine");
    medicine.focus();
    keyOn(medicine, "Enter");
    keyOn(medicine, "Enter");
    expect(audio.play).toHaveBeenCalledWith("boing");
    expect(dotsDone()).toBe(0);
    expect(pickedNode()).toBeNull();
  });

  it("шаг «протри»: Enter протирает лапку начисто, и шаг уходит", () => {
    playSteps({ stage, api, later: scope.later, scope }, doctor[1]!);
    const cotton = toolNode("cotton");
    cotton.focus();
    keyOn(cotton, "Enter");
    keyOn(cotton, "Enter");
    expect(dotsDone()).toBe(1);
    expect(cotton.classList.contains("is-used")).toBe(true);
    const life = stage.querySelector<SVGElement>('[data-life="paw"]')!;
    expect(life.style.getPropertyValue("--life")).toBe("0");
    expect(stage.querySelector(".pr-guide__text")?.textContent).toBe("Чисто!");
  });

  it("после победы клавиши больше не берут инструменты", async () => {
    openClinic();
    for (const id of ["thermo", "blanket", "tea"]) {
      const t = toolNode(id);
      t.focus();
      keyOn(t, "Enter");
      keyOn(t, "Enter");
    }
    await vi.advanceTimersByTimeAsync(2500);
    expect(api.win).toHaveBeenCalledTimes(1);
    const medicine = toolNode("medicine");
    keyOn(medicine, "Enter");
    expect(pickedNode()).toBeNull();
    expect(medicine.classList.contains("is-selected")).toBe(false);
  });

  it("использованный инструмент отдаёт фокус следующему", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, "Enter");
    keyOn(thermo, "Enter");
    expect(document.activeElement).toBe(toolNode("medicine"));
    expect(document.activeElement).not.toBe(document.body);
  });

  it("стрелки обходят использованные инструменты", () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, "Enter");
    keyOn(thermo, "Enter");
    const medicine = toolNode("medicine");
    keyOn(medicine, "ArrowRight");
    expect(document.activeElement).toBe(toolNode("blanket"));
    keyOn(toolNode("blanket"), "ArrowLeft");
    expect(document.activeElement).toBe(medicine);
  });

  it("инструмент, спрятавшийся под фокусом, отдаёт фокус соседу", async () => {
    openClinic();
    const thermo = toolNode("thermo");
    thermo.focus();
    keyOn(thermo, "Enter");
    keyOn(thermo, "Enter");
    // Ещё виден (анимация ухода), но уже использован — фокус вернулся на него.
    thermo.focus();
    await vi.advanceTimersByTimeAsync(450);
    expect(thermo.hidden).toBe(true);
    expect(document.activeElement).toBe(toolNode("medicine"));
    expect(document.activeElement).not.toBe(document.body);
  });
});
