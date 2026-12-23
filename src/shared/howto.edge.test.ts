/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./audio", () => ({
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), setTheme: vi.fn(), hasVoice: vi.fn(() => false) },
}));
vi.mock("./seen", () => ({
  loadSeen: vi.fn(async () => ({ howto: [], tips: [] })),
  markSeen: vi.fn(async () => {}),
}));

import { audio } from "./audio";
import { markSeen } from "./seen";
import { afterHowTo, attachHowToButton, closeHowTo, showHowTo } from "./howto";
import { HOWTO } from "./howto-data";

const okBtn = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>(".ht-ok")!;
const escape = (): void => {
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
};
const clickPlays = (): number => vi.mocked(audio.play).mock.calls.filter(([kind]) => kind === "click").length;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  closeHowTo();
  vi.useRealTimers();
  vi.clearAllMocks();
  document.body.replaceChildren();
});

describe("закрытие карточки «Как играть»", () => {
  it("«Понятно!» закрывает один раз: очередь afterHowTo, markSeen и удаление оверлея через 200 мс", async () => {
    let resolved = false;
    void showHowTo("tapni").then(() => {
      resolved = true;
    });
    const tip = vi.fn();
    afterHowTo(tip);
    expect(document.querySelectorAll(".ht")).toHaveLength(1);

    okBtn().click();
    okBtn().click();
    await Promise.resolve();

    expect(resolved).toBe(true);
    expect(tip).toHaveBeenCalledTimes(1);
    expect(markSeen).toHaveBeenCalledTimes(1);
    expect(markSeen).toHaveBeenCalledWith("howto", "tapni");
    expect(clickPlays()).toBe(1);
    // Оверлей ещё плавно исчезает, но очередь подсказок уже запущена.
    expect(document.querySelectorAll(".ht")).toHaveLength(1);
    vi.advanceTimersByTime(200);
    expect(document.querySelector(".ht")).toBeNull();
  });

  it("Escape закрывает карточку и снимает слушатель keydown с document", async () => {
    let resolved = false;
    void showHowTo("tapni").then(() => {
      resolved = true;
    });
    escape();
    await Promise.resolve();
    expect(resolved).toBe(true);
    vi.advanceTimersByTime(200);
    expect(document.querySelector(".ht")).toBeNull();

    vi.mocked(audio.play).mockClear();
    escape();
    expect(audio.play).not.toHaveBeenCalled();
  });

  it("тап по оверлею закрывает карточку только после 450 мс", async () => {
    let resolved = false;
    void showHowTo("tapni").then(() => {
      resolved = true;
    });
    const overlay = document.querySelector<HTMLElement>(".ht")!;
    overlay.click();
    await Promise.resolve();
    expect(resolved).toBe(false);
    expect(document.querySelector(".ht")).toBe(overlay);

    vi.advanceTimersByTime(451);
    overlay.click();
    await Promise.resolve();
    expect(resolved).toBe(true);
  });

  it("afterHowTo без открытой карточки выполняет колбэк сразу", () => {
    const fn = vi.fn();
    afterHowTo(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("резкий уход с экрана посреди обучения (closeHowTo)", () => {
  it("сразу убирает оверлей, снимает keydown и не запускает подсказки ушедшего экрана", async () => {
    void showHowTo("tapni");
    const tip = vi.fn();
    afterHowTo(tip);

    closeHowTo();
    expect(document.querySelector(".ht")).toBeNull();

    vi.mocked(audio.play).mockClear();
    escape();
    expect(audio.play).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    await Promise.resolve();
    expect(tip).not.toHaveBeenCalled();
    expect(document.querySelector(".ht")).toBeNull();
    expect(document.querySelector(".ht-ok")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("после closeHowTo карточку можно открыть снова, новая очередь afterHowTo не зависает", async () => {
    void showHowTo("tapni");
    const oldTip = vi.fn();
    afterHowTo(oldTip);
    closeHowTo();

    let resolved = false;
    void showHowTo("tapni").then(() => {
      resolved = true;
    });
    expect(document.querySelectorAll(".ht")).toHaveLength(1);
    const tip = vi.fn();
    afterHowTo(tip);

    okBtn().click();
    await Promise.resolve();
    expect(resolved).toBe(true);
    expect(tip).toHaveBeenCalledTimes(1);
    expect(oldTip).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(document.querySelector(".ht")).toBeNull();
  });
});

describe("attachHowToButton и уход с экрана", () => {
  const toolbarRoot = (): HTMLElement => {
    const root = document.body.appendChild(document.createElement("div"));
    const bar = document.createElement("div");
    bar.className = "toolbar";
    root.append(bar);
    return root;
  };
  const newToolbar = (root: HTMLElement): void => {
    const bar = document.createElement("div");
    bar.className = "toolbar";
    root.append(bar);
  };

  it("кнопка «?» открывает карточку своей игры", () => {
    const root = toolbarRoot();
    const stop = attachHowToButton("tapni", root);
    expect(root.querySelectorAll(".btn--howto")).toHaveLength(1);
    root.querySelector<HTMLButtonElement>(".btn--howto")!.click();
    expect(document.querySelector(".ht-title")?.textContent).toBe(HOWTO.tapni!.title);
    stop();
  });

  it("пока игра на экране, observer возвращает «?» после смены разметки", async () => {
    const root = toolbarRoot();
    const stop = attachHowToButton("tapni", root);
    root.replaceChildren();
    newToolbar(root);
    await Promise.resolve();
    vi.advanceTimersByTime(50);
    expect(root.querySelectorAll(".btn--howto")).toHaveLength(1);
    stop();
  });

  it("отложенный rAF после stop не возвращает «?» старой игры на новый экран", async () => {
    const root = toolbarRoot();
    const stop = attachHowToButton("tapni", root);
    // Смена экрана: мутация уже поставила rAF в очередь, затем оболочка вызывает stop.
    root.replaceChildren();
    await Promise.resolve();
    stop();
    newToolbar(root);
    vi.advanceTimersByTime(50);
    expect(root.querySelector(".btn--howto")).toBeNull();
  });

  it("после stop новые мутации не добавляют кнопку", async () => {
    const root = toolbarRoot();
    const stop = attachHowToButton("tapni", root);
    stop();
    root.replaceChildren();
    newToolbar(root);
    await Promise.resolve();
    vi.advanceTimersByTime(50);
    expect(root.querySelector(".btn--howto")).toBeNull();
  });
});
