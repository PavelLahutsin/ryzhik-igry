/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
  }
});

vi.mock("./audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    setTheme: vi.fn(),
    get theme() {
      return "home";
    },
  },
}));
vi.mock("./stickers", () => ({
  newStickers: vi.fn(async () => []),
  markStickerShown: vi.fn(async () => undefined),
  stickerArt: vi.fn(() => document.createElement("span")),
}));
vi.mock("./toys", () => ({ countWin: vi.fn(() => false), showBreak: vi.fn() }));
vi.mock("./tips", () => ({ tipOnce: vi.fn(), clearTips: vi.fn() }));

import { audio } from "./audio";
import { tipOnce } from "./tips";
import { allLevelsDone, mountLevelGame, type LevelGameDef, type PlayApi } from "./levelgame";
import { navigateGame } from "./router";
import { resetSeen } from "./seen";
import { resetPlayed } from "./played";

type Probe = { id: string; title: string };
const LEVELS: Probe[] = [
  { id: "l1", title: "Один" },
  { id: "l2", title: "Два" },
  { id: "l3", title: "Три" },
];
const PROGRESS_KEY = "ryzhik-igry:probe:progress";

function makeDef(onPlay?: (stage: HTMLElement, level: Probe, api: PlayApi) => void) {
  const played: string[] = [];
  const stopped: string[] = [];
  const apis: PlayApi[] = [];
  const def: LevelGameDef<Probe> = {
    id: "probe",
    title: "Проба",
    subtitle: "Проверка движка",
    levels: LEVELS,
    thumb: () => document.createElement("span"),
    play: (stage, level, _index, api) => {
      played.push(level.id);
      apis.push(api);
      const solve = document.createElement("button");
      solve.className = "solve";
      solve.addEventListener("click", () => api.win(3));
      stage.append(solve);
      onPlay?.(stage, level, api);
      return () => {
        stopped.push(level.id);
      };
    },
  };
  return { def, played, stopped, apis };
}

/** Прогоняет очередь микрозадач (хранилище и загрузка картинок без таймеров). */
async function flush(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

let stops: Array<() => void> = [];

async function mountAt(hash: string, def: LevelGameDef<Probe>): Promise<{ root: HTMLElement; stop: () => void }> {
  history.replaceState(null, "", hash);
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mountLevelGame(def, root);
  stops.push(stop);
  await flush();
  return { root, stop };
}

function praiseButton(root: HTMLElement, label: string): HTMLButtonElement {
  const btn = [...root.querySelectorAll<HTMLButtonElement>(".praise__actions button")].find((b) => b.textContent === label);
  if (!btn) throw new Error(`Нет кнопки «${label}» на карточке победы`);
  return btn;
}

/** Картинка, которая «грузится» только когда тест сам вызовет onload. */
function frozenImage(): { images: Array<{ onload: (() => void) | null }> } {
  const images: Array<{ onload: (() => void) | null }> = [];
  class FrozenImage {
    complete = false;
    naturalWidth = 0;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    src = "";
    constructor() {
      images.push(this);
    }
    decode(): Promise<void> {
      return Promise.resolve();
    }
  }
  vi.stubGlobal("Image", FrozenImage);
  return { images };
}

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  await resetPlayed();
  document.body.replaceChildren();
  document.body.className = "";
  delete document.body.dataset.route;
  history.replaceState(null, "", "#/");
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  vi.useFakeTimers();
});

afterEach(() => {
  for (const stop of stops.splice(0)) stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
});

describe("allLevelsDone", () => {
  it("требует все уровни, а не только последний в массиве", () => {
    expect(allLevelsDone(["a", "b", "c"], ["c"])).toBe(false);
    expect(allLevelsDone(["a", "b", "c"], ["a", "b"])).toBe(false);
    expect(allLevelsDone(["a", "b", "c"], ["c", "b", "a"])).toBe(true);
    expect(allLevelsDone([], [])).toBe(false);
  });
});

describe("двойной вызов win", () => {
  it("сохраняет один результат и показывает одну карточку", async () => {
    const { def, played, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/1", def);
    expect(played).toEqual(["l1"]);

    apis[0]!.win(3);
    apis[0]!.win(1);
    await flush();
    expect(vi.mocked(audio.play).mock.calls.filter(([kind]) => kind === "win")).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(700);
    await flush();
    expect(root.querySelectorAll(".praise")).toHaveLength(1);
    expect(root.querySelector(".praise .stars")!.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!)).toEqual({ completed: ["l1"], stars: { l1: 3 } });
  });
});

describe("быстрый двойной тап по кнопкам перехода", () => {
  it("«Дальше» открывает следующий уровень ровно один раз", async () => {
    const { def, played, stopped, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/1", def);
    apis[0]!.win(3);
    await vi.advanceTimersByTimeAsync(700);
    await flush();

    const next = praiseButton(root, "Дальше");
    next.click();
    next.click();
    await flush();
    await vi.advanceTimersByTimeAsync(10);
    await flush();

    expect(location.hash).toBe("#/probe/play/2");
    expect(played).toEqual(["l1", "l2"]);
    expect(stopped).toEqual(["l1"]);
    expect(root.querySelectorAll(".screen--play")).toHaveLength(1);
  });

  it("«Ещё раз» перезапускает уровень один раз и сбрасвает состояние", async () => {
    const { def, played, stopped, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/1", def);
    apis[0]!.win(3);
    await vi.advanceTimersByTimeAsync(700);
    await flush();

    const again = praiseButton(root, "Ещё раз");
    again.click();
    again.click();
    await flush();

    expect(played).toEqual(["l1", "l1"]);
    expect(stopped).toEqual(["l1"]);
    expect(root.querySelectorAll(".screen--play")).toHaveLength(1);
    expect(root.querySelector(".praise")).toBeNull();
    expect(document.body.classList.contains("is-tutorial")).toBe(false);
    expect(apis[1]).not.toBe(apis[0]);

    // Новый заход можно выиграть снова; лучший результат не падает.
    apis[1]!.win(1);
    await vi.advanceTimersByTimeAsync(700);
    await flush();
    expect(root.querySelectorAll(".praise")).toHaveLength(1);
    expect(root.querySelector(".praise .stars")!.getAttribute("aria-label")).toBe("Звёзд: 1 из 3");
    expect(JSON.parse(localStorage.getItem(PROGRESS_KEY)!).stars.l1).toBe(3);
  });

  it("«Уровни» возвращает к списку без повторного запуска уровня", async () => {
    const { def, played, stopped, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/1", def);
    apis[0]!.win(3);
    await vi.advanceTimersByTimeAsync(700);
    await flush();

    const levels = praiseButton(root, "Уровни");
    levels.click();
    levels.click();
    await flush();
    await vi.advanceTimersByTimeAsync(10);
    await flush();

    expect(location.hash).toBe("#/probe/");
    expect(played).toEqual(["l1"]);
    expect(stopped).toEqual(["l1"]);
    expect(root.querySelectorAll(".screen--list")).toHaveLength(1);
    expect(root.querySelectorAll(".screen--play")).toHaveLength(0);
  });

  it("двойной тап по карточке уровня оставляет один активный экран игры", async () => {
    const { def, played, stopped } = makeDef();
    const { root } = await mountAt("#/probe/", def);

    const locked = root.querySelector<HTMLButtonElement>('[data-id="l2"]')!;
    expect(locked.disabled).toBe(true);
    locked.click();
    expect(location.hash).toBe("#/probe/");

    const card = root.querySelector<HTMLButtonElement>('[data-id="l1"]')!;
    expect(card.disabled).toBe(false);
    card.click();
    card.click();
    await vi.advanceTimersByTimeAsync(10);
    await flush();

    expect(location.hash).toBe("#/probe/play/1");
    const active = played.filter((id) => id === "l1").length - stopped.filter((id) => id === "l1").length;
    expect(active).toBe(1);
    expect(root.querySelectorAll(".screen--play")).toHaveLength(1);
    expect(root.querySelectorAll(".screen--list")).toHaveLength(0);
  });

  it("после последнего уровня «Все игры» уходит домой один раз", async () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: ["l1", "l2"], stars: { l1: 3, l2: 3 } }));
    const { def, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/3", def);
    apis[0]!.win(3);
    await vi.advanceTimersByTimeAsync(700);
    await flush();

    expect(root.querySelector(".praise__text")!.textContent).toBe("Все уровни пройдены!");
    const home = praiseButton(root, "Все игры");
    home.click();
    home.click();
    await flush();
    await vi.advanceTimersByTimeAsync(10);
    await flush();

    expect(location.hash).toBe("#/");
    expect(vi.mocked(audio.say).mock.calls.filter(([line]) => line === "v12")).toHaveLength(1);
  });
});

describe("уход со сцены во время анимации победы", () => {
  it("полный dispose отменяет карточку победы и все таймеры", async () => {
    const { def, apis } = makeDef();
    const { root, stop } = await mountAt("#/probe/play/1", def);
    apis[0]!.win(3);
    await flush();
    // jsdom сам планирует setTimeout(0) для storage-события после записи
    // победы в localStorage; даём ему сработать, чтобы считать только таймеры движка.
    await vi.advanceTimersByTimeAsync(0);

    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.say).mockClear();
    const hash = location.hash;

    await vi.advanceTimersByTimeAsync(30_000);
    await flush();
    expect(document.querySelector(".praise")).toBeNull();
    expect(root.children).toHaveLength(0);
    expect(audio.play).not.toHaveBeenCalled();
    expect(audio.say).not.toHaveBeenCalled();
    expect(location.hash).toBe(hash);
  });

  it("возврат к списку во время анимации не показывает карточку поверх списка", async () => {
    const { def, stopped, apis } = makeDef();
    const { root } = await mountAt("#/probe/play/1", def);
    apis[0]!.win(3);
    await flush();

    navigateGame("probe", "/", { replace: true });
    await flush();
    expect(stopped).toEqual(["l1"]);
    expect(root.querySelector(".screen--list")).not.toBeNull();
    vi.mocked(audio.play).mockClear();

    await vi.advanceTimersByTimeAsync(30_000);
    await flush();
    expect(document.querySelector(".praise")).toBeNull();
    expect(location.hash).toBe("#/probe/");
    expect(audio.play).not.toHaveBeenCalled();
  });
});

describe("уход во время загрузки картинок (boot.then)", () => {
  it("картинка, догруженная после ухода, не запускает подсказки и демо", async () => {
    const { images } = frozenImage();
    const demo = vi.fn();
    const { def, apis } = makeDef((stage) => {
      const img = document.createElement("img");
      img.setAttribute("src", "/slow.webp");
      stage.append(img);
    });
    const { stop } = await mountAt("#/probe/play/1", def);
    apis[0]!.setDemo(demo);
    await flush();

    expect(images).toHaveLength(1);
    expect(document.body.classList.contains("is-tutorial")).toBe(false);

    stop();
    images[0]!.onload!();
    await flush();
    await vi.advanceTimersByTimeAsync(10_000);
    await flush();

    expect(document.body.classList.contains("is-tutorial")).toBe(false);
    expect(demo).not.toHaveBeenCalled();
    expect(tipOnce).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("пока ребёнок на уровне, после загрузки картинок демо-рука показывается", async () => {
    const { images } = frozenImage();
    const demo = vi.fn();
    const { def, apis } = makeDef((stage) => {
      const img = document.createElement("img");
      img.setAttribute("src", "/slow.webp");
      stage.append(img);
    });
    const { stop } = await mountAt("#/probe/play/1", def);
    apis[0]!.setDemo(demo);
    await flush();
    expect(demo).not.toHaveBeenCalled();

    images[0]!.onload!();
    await flush();
    expect(document.body.classList.contains("is-tutorial")).toBe(true);
    await vi.advanceTimersByTimeAsync(4000);
    expect(demo).toHaveBeenCalled();

    stop();
    expect(vi.getTimerCount()).toBe(0);
    expect(document.body.classList.contains("is-tutorial")).toBe(false);
    demo.mockClear();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(demo).not.toHaveBeenCalled();
  });
});

describe("таймеры и слушатели подсказок при dispose", () => {
  it("таймеры лампы и навигации не срабатывают после ухода с уровня", async () => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify({ completed: ["l1"], stars: { l1: 3 } }));
    const demo = vi.fn();
    const { def, apis } = makeDef();
    const { stop } = await mountAt("#/probe/play/2", def);
    apis[0]!.setHint(vi.fn());
    apis[0]!.setDemo(demo);
    await flush();

    // Пока уровень открыт, подсказка про лампочку приходит по таймеру.
    await vi.advanceTimersByTimeAsync(1500);
    expect(tipOnce).toHaveBeenCalledWith("hint-lamp", expect.anything(), "Лампочка подскажет, если трудно");

    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(tipOnce).mockClear();
    demo.mockClear();

    await vi.advanceTimersByTimeAsync(30_000);
    await flush();
    expect(tipOnce).not.toHaveBeenCalled();
    expect(demo).not.toHaveBeenCalled();
  });

  it("dispose снимает слушатель простоя с window", async () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { def } = makeDef();
    const { stop } = await mountAt("#/probe/play/1", def);
    await flush();

    const added = add.mock.calls.filter(([type]) => type === "pointerdown").length;
    expect(added).toBe(1);
    stop();
    const removed = remove.mock.calls.filter(([type]) => type === "pointerdown").length;
    expect(removed).toBe(added);
  });
});
