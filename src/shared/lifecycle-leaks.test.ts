/**
 * Уход с экрана не должен оставлять живые таймеры, узлы DOM и слушатели:
 * подарок первого открытия, «Как играть», подсказки «Новое!» и окно
 * «Вернуться в домик?». Регрессии Pass 1 (sparkle после смены экрана)
 * и общая проверка очистки общих оверлеев.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    star: vi.fn(),
    setTheme: vi.fn(),
    hasVoice: vi.fn(() => false),
  },
}));
vi.mock("./seen", () => ({
  loadSeen: vi.fn(async () => ({ howto: [], tips: [] })),
  markSeen: vi.fn(async () => {}),
}));

import { audio } from "./audio";
import { firstOpenGift } from "./gift";
import { closeHowTo, showHowTo } from "./howto";
import { clearTips, tipOnce } from "./tips";
import { confirmLeave } from "./ui";

const playSpy = vi.mocked(audio.play);
const sparkleCalls = (): number => playSpy.mock.calls.filter(([kind]) => kind === "sparkle").length;

beforeEach(() => {
  vi.useFakeTimers();
  document.body.replaceChildren();
});

afterEach(() => {
  clearTips();
  closeHowTo();
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

describe("gift: подарок первого открытия", () => {
  it("уход с экрана (root удалён) до 350 мс не играет sparkle", () => {
    const root = document.body.appendChild(document.createElement("div"));
    firstOpenGift(root);
    expect(root.querySelector(".gift-pop")).not.toBeNull();

    root.remove();
    vi.advanceTimersByTime(350);
    expect(playSpy).not.toHaveBeenCalledWith("sparkle");

    vi.advanceTimersByTime(1500);
    expect(document.querySelector(".gift-pop")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("очистка root до 350 мс не играет sparkle на следующем экране", () => {
    const root = document.body.appendChild(document.createElement("div"));
    firstOpenGift(root);
    root.replaceChildren(); // оболочка так очищает экран при смене маршрута
    vi.advanceTimersByTime(350);
    expect(playSpy).not.toHaveBeenCalledWith("sparkle");
    vi.advanceTimersByTime(1500);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("пока подарок на экране: sparkle ровно в 350 мс, узел уходит в 1500 мс", () => {
    const root = document.body.appendChild(document.createElement("div"));
    firstOpenGift(root);

    vi.advanceTimersByTime(349);
    expect(playSpy).not.toHaveBeenCalledWith("sparkle");
    vi.advanceTimersByTime(1);
    expect(sparkleCalls()).toBe(1);
    expect(root.querySelector(".gift-pop")).not.toBeNull();

    vi.advanceTimersByTime(1150);
    expect(root.querySelector(".gift-pop")).toBeNull();
    expect(sparkleCalls()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("howto: «Как играть» не переживает уход с экрана", () => {
  it("open + closeHowTo: ни таймеров, ни узлов, ни слушателя keydown", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const removeSpy = vi.spyOn(document, "removeEventListener");
    void showHowTo("tapni");
    expect(document.querySelector(".ht")).not.toBeNull();

    closeHowTo();

    expect(document.querySelector(".ht")).toBeNull();
    const addedKeys = addSpy.mock.calls.filter(([t]) => t === "keydown").length;
    const removedKeys = removeSpy.mock.calls.filter(([t]) => t === "keydown").length;
    expect(addedKeys).toBeGreaterThan(0);
    expect(removedKeys).toBe(addedKeys);

    playSpy.mockClear();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(playSpy).not.toHaveBeenCalled();

    // Отложенный фокус на «Понятно!» не должен трогать уже ушедший экран.
    vi.advanceTimersByTime(1000);
    expect(document.activeElement).toBe(document.body);
    expect(document.querySelector(".ht")).toBeNull();
    expect(document.querySelector(".ht-ok")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

function box(node: HTMLElement, w = 72, h = 72): void {
  node.getBoundingClientRect = () =>
    ({ x: 10, y: 10, width: w, height: h, top: 10, left: 10, bottom: 10 + h, right: 10 + w, toJSON: () => ({}) }) as DOMRect;
}

async function showTip(id: string, btn: HTMLElement): Promise<void> {
  tipOnce(id, btn, "Здесь музыка: включить или выключить.");
  await Promise.resolve();
  await Promise.resolve();
}

describe("tips: «Новое!» не переживает clearTips", () => {
  it("clearTips до тапа: ни таймеров, ни узлов, ни слушателей window", async () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const btn = document.body.appendChild(document.createElement("button"));
    box(btn);
    await showTip("leak-cut", btn);
    expect(document.querySelector(".tip")).not.toBeNull();
    expect(document.querySelector(".tip-ring")).not.toBeNull();

    vi.advanceTimersByTime(300); // слушатель pointerdown уже взведён
    clearTips();

    expect(document.querySelector(".tip")).toBeNull();
    expect(document.querySelector(".tip-ring")).toBeNull();
    const addedDown = addSpy.mock.calls.filter(([t]) => t === "pointerdown").length;
    const removedDown = removeSpy.mock.calls.filter(([t]) => t === "pointerdown").length;
    expect(addedDown).toBeGreaterThan(0);
    expect(removedDown).toBe(addedDown);

    playSpy.mockClear();
    vi.advanceTimersByTime(10_000);
    expect(document.querySelector(".tip")).toBeNull();
    expect(playSpy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("тап и уход с экрана: вторая подсказка из очереди не появляется", async () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");
    const first = document.body.appendChild(document.createElement("button"));
    const second = document.body.appendChild(document.createElement("button"));
    box(first);
    box(second);
    await showTip("leak-q1", first);
    await showTip("leak-q2", second);
    expect(document.querySelectorAll(".tip")).toHaveLength(1);

    vi.advanceTimersByTime(300);
    first.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    clearTips(); // экран сменился, пока старый пузырь ещё догорает

    playSpy.mockClear();
    vi.advanceTimersByTime(10_000);
    expect(document.querySelectorAll(".tip")).toHaveLength(0);
    expect(document.querySelectorAll(".tip-ring")).toHaveLength(0);
    expect(playSpy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    for (const type of ["pointerdown", "click"]) {
      const added = addSpy.mock.calls.filter(([t]) => t === type).length;
      const removed = removeSpy.mock.calls.filter(([t]) => t === type).length;
      expect(removed, type).toBe(added);
    }
  });
});

describe("confirmLeave: окно ухода очищается полностью", () => {
  beforeEach(() => {
    const proto = HTMLDialogElement.prototype as HTMLDialogElement & {
      showModal?: () => void;
      close?: () => void;
    };
    if (typeof proto.showModal !== "function") {
      proto.showModal = function showModal() {
        this.setAttribute("open", "");
      };
    }
    if (typeof proto.close !== "function") {
      proto.close = function close() {
        this.removeAttribute("open");
      };
    }
  });

  it("cancel (Escape): диалог удалён, слушателей на document нет, фокус вернулся", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    const onLeave = vi.fn();
    const back = document.body.appendChild(document.createElement("button"));
    back.className = "btn--back";
    back.focus();

    confirmLeave(onLeave);
    const dialog = document.querySelector("dialog.leave")!;
    expect(dialog).not.toBeNull();
    dialog.dispatchEvent(new Event("cancel", { cancelable: true }));

    expect(onLeave).not.toHaveBeenCalled();
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(document.activeElement).toBe(back);
    // Клавиши слушает сам диалог и уходит вместе с ним — document не трогается.
    expect(addSpy.mock.calls.filter(([t]) => t === "keydown")).toHaveLength(0);
    // Служебные задачи jsdom (фокус/прокрутка) догорают; своих таймеров у окна нет.
    vi.advanceTimersByTime(1000);
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("тап по подложке закрывает окно, повторное открытие работает заново", () => {
    const onLeave = vi.fn();
    confirmLeave(onLeave);
    const dialog = document.querySelector("dialog.leave")!;
    dialog.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(onLeave).not.toHaveBeenCalled();

    confirmLeave(onLeave);
    expect(document.querySelectorAll("dialog.leave")).toHaveLength(1);
    document.querySelector<HTMLButtonElement>("dialog.leave .btn--play")!.click();
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(onLeave).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});
