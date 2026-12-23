/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";

vi.mock("../../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
  },
}));

import { audio } from "../../../shared/audio";
import { getLevel } from "../data/levels";
import { TRAIL } from "../game/capture";
import { Game } from "../game/engine";
import { HINT, WORLD_HINT, renderGame } from "./game";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** A pointer event jsdom can dispatch (it has no PointerEvent constructor). */
function pointer(type: string, pointerId: number, clientX = 100, clientY = 80): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId, clientX, clientY });
  return event;
}

function key(type: "keydown" | "keyup", k: string, repeat = false): KeyboardEvent {
  return new KeyboardEvent(type, { key: k, repeat, bubbles: true, cancelable: true });
}

describe("«Тайная картинка» — игровой экран", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let game: Game;
  let onSpy: MockInstance<Game["on"]>;
  let releaseSpy: MockInstance<Game["release"]>;
  let dirSpy: MockInstance<Game["setDirection"]>;
  let dragSpy: MockInstance<Game["setDragTarget"]>;
  let updateSpy: MockInstance<Game["update"]>;
  let hidden = false;

  beforeEach(() => {
    localStorage.clear();
    history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    // jsdom не рисует на canvas и не умеет pointer capture.
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    hidden = false;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    onSpy = vi.spyOn(Game.prototype, "on");
    releaseSpy = vi.spyOn(Game.prototype, "release");
    dirSpy = vi.spyOn(Game.prototype, "setDirection");
    dragSpy = vi.spyOn(Game.prototype, "setDragTarget");
    updateSpy = vi.spyOn(Game.prototype, "update");
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    Reflect.deleteProperty(document, "hidden");
    Reflect.deleteProperty(Element.prototype, "hasPointerCapture");
    history.replaceState(null, "", "#/");
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function openGame(levelId: string): Promise<void> {
    root = document.body.appendChild(document.createElement("div"));
    stop = renderGame(root, levelId);
    await microtasks();
    game = onSpy.mock.instances[0] as unknown as Game;
  }

  const canvas = (): HTMLCanvasElement => root.querySelector<HTMLCanvasElement>("canvas.field")!;
  const note = (): string => root.querySelector(".game__note")?.textContent ?? "";
  const percent = (): string => root.querySelector(".hud-percent")?.textContent ?? "";

  /** Один укол пчёлки: след, игрок на нём, пчёлка рядом (как в engine.test.ts). */
  function sting(): void {
    const x = 4;
    const y = 4;
    game.grid[y]![x] = TRAIL;
    game.drawing = true;
    game.playerX = x;
    game.playerY = y;
    game.visualX = x;
    game.visualY = y;
    const bee = game.enemies[0]!;
    bee.x = x;
    bee.y = y;
    bee.vx = 0;
    bee.vy = 0;
    bee.acc = 10;
    game.update(0.05);
  }

  it("HUD на старте: 0%, три сердечка, подсказка мира и название уровня", async () => {
    await openGame("ryzhik-zmey");
    expect(percent()).toBe("0%");
    expect(root.querySelector(".hud-lives")?.getAttribute("aria-label")).toBe("Осталось 3 сердечка из 3");
    expect(root.querySelectorAll(".heart")).toHaveLength(3);
    expect(root.querySelectorAll(".heart.is-empty")).toHaveLength(0);
    expect(note()).toBe(WORLD_HINT);
    expect(root.querySelector(".toolbar__title")?.textContent).toBe(getLevel("ryzhik-zmey")!.title);
    expect(canvas().getAttribute("aria-label")).toBe("Игровое поле");
    expect(canvas().tabIndex).toBe(0);
    expect(canvas().style.width).toMatch(/px$/);
  });

  it("интро-карточка ставит поле на паузу; «Играть» снимает паузу и фокус на поле", async () => {
    await openGame("ryzhik-stoit");
    const intro = root.querySelector(".intro")!;
    expect(intro.getAttribute("role")).toBe("dialog");
    expect(game.paused).toBe(true);
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(dirSpy).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(300);
    expect(game.time).toBe(0);
    root.querySelector<HTMLButtonElement>(".intro .btn--play")!.click();
    expect(root.querySelector(".intro")).toBeNull();
    expect(game.paused).toBe(false);
    expect(note()).toBe(WORLD_HINT);
    expect(document.activeElement).toBe(canvas());
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(dirSpy).toHaveBeenCalledWith(1, 0);
    await vi.advanceTimersByTimeAsync(300);
    expect(game.time).toBeGreaterThan(0);
  });

  it("клавиатура: стрелки и WASD ведут, keyup останавливает, repeat не дублирует, чужой keyup не сбрасывает", async () => {
    await openGame("ryzhik-zmey");
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(dirSpy).toHaveBeenCalledWith(1, 0);
    window.dispatchEvent(key("keyup", "ArrowRight"));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dirX).toBe(0);
    expect(game.dirY).toBe(0);

    window.dispatchEvent(key("keydown", "d"));
    expect(dirSpy).toHaveBeenLastCalledWith(1, 0);
    dirSpy.mockClear();
    window.dispatchEvent(key("keydown", "d", true));
    expect(dirSpy).not.toHaveBeenCalled();
    window.dispatchEvent(key("keyup", "d"));

    window.dispatchEvent(key("keydown", "w"));
    expect(dirSpy).toHaveBeenLastCalledWith(0, -1);
    releaseSpy.mockClear();
    window.dispatchEvent(key("keyup", "s"));
    expect(releaseSpy).not.toHaveBeenCalled();
    window.dispatchEvent(key("keyup", "w"));
    expect(releaseSpy).toHaveBeenCalledTimes(1);

    const ignored = key("keydown", "Enter");
    window.dispatchEvent(ignored);
    expect(ignored.defaultPrevented).toBe(false);
  });

  it("палец: pointerdown берёт захват, move ведёт, чужой pointerId игнорируется, up отпускает", async () => {
    await openGame("ryzhik-zmey");
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    expect(field.setPointerCapture).toHaveBeenCalledWith(7);
    expect(audio.unlock).toHaveBeenCalled();
    expect(dragSpy).toHaveBeenCalledTimes(1);
    field.dispatchEvent(pointer("pointermove", 7, 140, 90));
    expect(dragSpy).toHaveBeenCalledTimes(2);
    field.dispatchEvent(pointer("pointermove", 9, 200, 100));
    expect(dragSpy).toHaveBeenCalledTimes(2);
    field.dispatchEvent(pointer("pointerup", 9));
    expect(releaseSpy).not.toHaveBeenCalled();
    field.dispatchEvent(pointer("pointerup", 7));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dragTarget).toBeNull();
  });

  it("lostpointercapture отпускает управление, как pointerup", async () => {
    await openGame("ryzhik-zmey");
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    releaseSpy.mockClear();
    field.dispatchEvent(pointer("lostpointercapture", 9));
    expect(releaseSpy).not.toHaveBeenCalled();
    field.dispatchEvent(pointer("lostpointercapture", 7));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dragTarget).toBeNull();
    // После потери захвата движение того же пальца больше не ведёт.
    dragSpy.mockClear();
    field.dispatchEvent(pointer("pointermove", 7, 160, 90));
    expect(dragSpy).not.toHaveBeenCalled();
  });

  it("второй палец не перехватывает ведение: pointerId остаётся у первого", async () => {
    await openGame("ryzhik-zmey");
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    expect(field.setPointerCapture).toHaveBeenCalledWith(7);
    expect(dragSpy).toHaveBeenCalledTimes(1);
    // Второй палец ложится на поле mid-drag — он не должен ни брать захват, ни вести.
    field.dispatchEvent(pointer("pointerdown", 9, 300, 200));
    expect(field.setPointerCapture).not.toHaveBeenCalledWith(9);
    expect(dragSpy).toHaveBeenCalledTimes(1);
    field.dispatchEvent(pointer("pointermove", 9, 320, 210));
    expect(dragSpy).toHaveBeenCalledTimes(1);
    field.dispatchEvent(pointer("pointermove", 7, 140, 90));
    expect(dragSpy).toHaveBeenCalledTimes(2);
    // Чужой pointerup не отпускает ведение первого пальца.
    field.dispatchEvent(pointer("pointerup", 9));
    expect(releaseSpy).not.toHaveBeenCalled();
    field.dispatchEvent(pointer("pointerup", 7));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    // Когда первый палец ушёл, новый палец снова может вести.
    field.dispatchEvent(pointer("pointerdown", 9, 300, 200));
    expect(field.setPointerCapture).toHaveBeenCalledWith(9);
    expect(dragSpy).toHaveBeenCalledTimes(3);
  });

  it("blur отпускает захват пальца (releasePointerCapture) и сбрасывает ведение", async () => {
    await openGame("ryzhik-zmey");
    Element.prototype.hasPointerCapture = vi.fn(() => true);
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    window.dispatchEvent(new Event("blur"));
    expect(field.hasPointerCapture).toHaveBeenCalledWith(7);
    expect(field.releasePointerCapture).toHaveBeenCalledWith(7);
    dragSpy.mockClear();
    field.dispatchEvent(pointer("pointermove", 7, 160, 90));
    expect(dragSpy).not.toHaveBeenCalled();
  });

  it("visibilitychange тоже отпускает захват пальца", async () => {
    await openGame("ryzhik-zmey");
    Element.prototype.hasPointerCapture = vi.fn(() => true);
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(field.releasePointerCapture).toHaveBeenCalledWith(7);
    expect(game.dragTarget).toBeNull();
  });

  it("если захвата уже нет, releasePointerCapture не зовётся, но ведение сброшено", async () => {
    await openGame("ryzhik-zmey");
    Element.prototype.hasPointerCapture = vi.fn(() => false);
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    releaseSpy.mockClear();
    window.dispatchEvent(new Event("blur"));
    expect(field.releasePointerCapture).not.toHaveBeenCalled();
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    dragSpy.mockClear();
    field.dispatchEvent(pointer("pointermove", 7, 160, 90));
    expect(dragSpy).not.toHaveBeenCalled();
  });

  it("исчезнувший палец: hasPointerCapture бросает — blur не роняет игру", async () => {
    await openGame("ryzhik-zmey");
    Element.prototype.hasPointerCapture = vi.fn(() => {
      throw new Error("pointer is gone");
    });
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    expect(() => window.dispatchEvent(new Event("blur"))).not.toThrow();
    expect(game.dragTarget).toBeNull();
    dragSpy.mockClear();
    field.dispatchEvent(pointer("pointermove", 7, 160, 90));
    expect(dragSpy).not.toHaveBeenCalled();
  });

  it("pointercancel сбрасывает палец, и новый палец снова ведёт", async () => {
    await openGame("ryzhik-zmey");
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    releaseSpy.mockClear();
    field.dispatchEvent(pointer("pointercancel", 7));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dragTarget).toBeNull();
    field.dispatchEvent(pointer("pointerdown", 9, 300, 200));
    expect(field.setPointerCapture).toHaveBeenCalledWith(9);
    dragSpy.mockClear();
    field.dispatchEvent(pointer("pointermove", 9, 320, 210));
    expect(dragSpy).toHaveBeenCalledTimes(1);
  });

  it("window blur сбрасывает зажатое направление и палец", async () => {
    await openGame("ryzhik-zmey");
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(game.dirX).toBe(1);
    releaseSpy.mockClear();
    window.dispatchEvent(new Event("blur"));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dirX).toBe(0);
    expect(game.dirY).toBe(0);

    canvas().dispatchEvent(pointer("pointerdown", 7));
    window.dispatchEvent(new Event("blur"));
    dragSpy.mockClear();
    canvas().dispatchEvent(pointer("pointermove", 7, 160, 90));
    expect(dragSpy).not.toHaveBeenCalled();
  });

  it("visibilitychange (вкладка спряталась) сбрасывает управление; видимая вкладка — нет", async () => {
    await openGame("ryzhik-zmey");
    window.dispatchEvent(key("keydown", "ArrowDown"));
    expect(game.dirY).toBe(1);
    releaseSpy.mockClear();
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
    expect(game.dirX).toBe(0);
    expect(game.dirY).toBe(0);
    hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    expect(releaseSpy).toHaveBeenCalledTimes(1);
  });

  it("dispose снимает blur, visibilitychange, lostpointercapture и клавиатуру; таймеры и кадры стоят", async () => {
    await openGame("ryzhik-zmey");
    const field = canvas();
    field.dispatchEvent(pointer("pointerdown", 7));
    stop!();
    stop = undefined;
    expect(root.querySelector(".screen--game")).toBeNull();
    releaseSpy.mockClear();
    dirSpy.mockClear();
    dragSpy.mockClear();
    updateSpy.mockClear();
    window.dispatchEvent(new Event("blur"));
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    field.dispatchEvent(pointer("lostpointercapture", 7));
    field.dispatchEvent(pointer("pointermove", 7, 160, 90));
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(releaseSpy).not.toHaveBeenCalled();
    expect(dirSpy).not.toHaveBeenCalled();
    expect(dragSpy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("укол пчёлки: сердечко гаснет с is-lost, подсказка «Ещё раз!», потом снова совет", async () => {
    await openGame("ryzhik-zmey");
    sting();
    expect(game.lives).toBe(2);
    expect(root.querySelector(".hud-lives")?.getAttribute("aria-label")).toBe("Осталось 2 сердечка из 3");
    expect(root.querySelectorAll(".heart.is-empty")).toHaveLength(1);
    expect(root.querySelectorAll(".heart.is-lost")).toHaveLength(1);
    expect(audio.play).toHaveBeenCalledWith("buzz");
    expect(audio.say).toHaveBeenCalledWith("v14");
    expect(note()).toBe("Ещё раз!");
    await vi.advanceTimersByTimeAsync(800);
    expect(note()).toBe(HINT);
  });

  it("последнее сердечко: диалог «Попробуем ещё раз!», «Ещё раз» возрождает уровень", async () => {
    await openGame("ryzhik-zmey");
    sting();
    sting();
    sting();
    expect(game.failed).toBe(true);
    const retry = root.querySelector<HTMLElement>(".retry:not(.intro)")!;
    expect(retry.hasAttribute("hidden")).toBe(false);
    expect(retry.classList.contains("is-open")).toBe(true);
    expect(retry.querySelector(".retry__msg")?.textContent).toBe("Попробуем ещё раз!");
    expect(document.activeElement).toBe(retry.querySelector(".btn--play"));
    expect(note()).toBe("");
    dirSpy.mockClear();
    window.dispatchEvent(key("keydown", "ArrowRight"));
    expect(dirSpy).not.toHaveBeenCalled();

    retry.querySelector<HTMLButtonElement>(".btn--play")!.click();
    expect(game.failed).toBe(false);
    expect(game.lives).toBe(3);
    expect(percent()).toBe("0%");
    expect(root.querySelectorAll(".heart.is-empty")).toHaveLength(0);
    expect(retry.hasAttribute("hidden")).toBe(true);
    expect(note()).toBe(HINT);
    expect(document.activeElement).toBe(canvas());
  });

  it("победа: 100%, is-won, прогресс сохранён и переход на экран победы", async () => {
    await openGame("ryzhik-zmey");
    (game as unknown as { finish(): void }).finish();
    expect(audio.play).toHaveBeenCalledWith("reveal");
    expect(percent()).toBe("100%");
    expect(root.querySelector<HTMLElement>(".goal__fill")!.style.width).toBe("100%");
    expect(root.querySelector(".game__stage")?.classList.contains("is-won")).toBe(true);
    expect(note()).toBe("Картинка открыта!");
    await vi.advanceTimersByTimeAsync(1100);
    await microtasks();
    expect(audio.play).toHaveBeenCalledWith("win");
    expect(window.location.hash).toBe("#/tajnaya-kartinka/win/ryzhik-zmey");
    const saved = JSON.parse(localStorage.getItem("ryzhik-kartinka:progress")!) as { completed: string[]; stars: Record<string, number> };
    expect(saved.completed).toContain("ryzhik-zmey");
    expect(saved.stars["ryzhik-zmey"]).toBe(3);
  });

  it("«Назад» спрашивает подтверждение и ведёт к списку картинок", async () => {
    await openGame("ryzhik-zmey");
    root.querySelector<HTMLButtonElement>(".toolbar .btn--back")!.click();
    const dialog = document.querySelector("dialog.leave")!;
    expect(dialog).not.toBeNull();
    [...dialog.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.includes("В домик"))!.click();
    expect(document.querySelector("dialog.leave")).toBeNull();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/levels");
  });

  it("несуществующий уровень уводит к списку и не рисует поле", async () => {
    root = document.body.appendChild(document.createElement("div"));
    stop = renderGame(root, "нет-такого");
    await microtasks();
    expect(window.location.hash).toBe("#/tajnaya-kartinka/levels");
    expect(root.querySelector(".screen--game")).toBeNull();
  });
});

describe("«Тайная картинка» — смена масштаба экрана", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;
  let ratio = 1;
  const queries: Array<{ query: string; handlers: Set<() => void> }> = [];

  function fakeMatchMedia(query: string): MediaQueryList {
    const entry = { query, handlers: new Set<() => void>() };
    queries.push(entry);
    return {
      matches: false,
      addEventListener: (_type: string, fn: () => void) => void entry.handlers.add(fn),
      removeEventListener: (_type: string, fn: () => void) => void entry.handlers.delete(fn),
    } as unknown as MediaQueryList;
  }

  const fire = (index: number): void => {
    for (const fn of [...queries[index]!.handlers]) fn();
  };

  beforeEach(() => {
    queries.length = 0;
    ratio = 1;
    localStorage.clear();
    history.replaceState(null, "", "#/tajnaya-kartinka/game/ryzhik-zmey");
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(fakeMatchMedia));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    Object.defineProperty(window, "devicePixelRatio", { configurable: true, get: () => ratio });
    root = document.body.appendChild(document.createElement("div"));
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root.remove();
    document.body.replaceChildren();
    Reflect.deleteProperty(window, "devicePixelRatio");
    history.replaceState(null, "", "#/");
    localStorage.clear();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("новый масштаб: поле пересчитывается, слушатель перевешивается на него", async () => {
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    expect(queries.map((q) => q.query)).toEqual(["(resolution: 1dppx)"]);
    expect(queries[0]!.handlers.size).toBe(1);
    const canvas = root.querySelector<HTMLCanvasElement>("canvas.field")!;
    canvas.style.width = "";
    ratio = 2;
    fire(0);
    expect(canvas.style.width).toMatch(/px$/);
    expect(queries.map((q) => q.query)).toEqual(["(resolution: 1dppx)", "(resolution: 2dppx)"]);
    expect(queries[0]!.handlers.size).toBe(0);
    expect(queries[1]!.handlers.size).toBe(1);
  });

  it("после ухода слушатель снят и смена масштаба ничего не делает", async () => {
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    stop!();
    stop = undefined;
    expect(queries[0]!.handlers.size).toBe(0);
    const canvas = root.querySelector<HTMLCanvasElement>("canvas.field");
    ratio = 3;
    fire(0);
    expect(queries).toHaveLength(1);
    expect(canvas).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("canvas.width отражает новый devicePixelRatio", async () => {
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    const canvas = root.querySelector<HTMLCanvasElement>("canvas.field")!;
    const before = canvas.width;
    expect(before).toBeGreaterThan(0);
    ratio = 2;
    fire(0);
    expect(canvas.width).toBe(before * 2);
  });

  it("запоздалое событие смены масштаба после ухода ничего не делает", async () => {
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    const late = [...queries[0]!.handlers][0]!;
    const canvas = root.querySelector<HTMLCanvasElement>("canvas.field")!;
    const before = canvas.width;
    stop!();
    stop = undefined;
    ratio = 3;
    late();
    expect(canvas.width).toBe(before);
    expect(queries).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("без matchMedia игра открывается без ошибки", async () => {
    vi.stubGlobal("matchMedia", undefined);
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    expect(root.querySelector("canvas.field")).not.toBeNull();
    expect(queries).toHaveLength(0);
  });

  it("старый Safari: addListener тоже снимается при уходе", async () => {
    const legacy: Array<{ query: string; fns: Set<() => void> }> = [];
    vi.stubGlobal("matchMedia", vi.fn((query: string) => {
      const entry = { query, fns: new Set<() => void>() };
      legacy.push(entry);
      return {
        matches: false,
        addListener: (fn: () => void) => void entry.fns.add(fn),
        removeListener: (fn: () => void) => void entry.fns.delete(fn),
      };
    }));
    stop = renderGame(root, "ryzhik-zmey");
    await microtasks();
    expect(legacy).toHaveLength(1);
    expect(legacy[0]!.fns.size).toBe(1);
    stop!();
    stop = undefined;
    expect(legacy[0]!.fns.size).toBe(0);
  });
});
