/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLastWin, lastWin, loadProgress, markCompleted } from "./storage";
import { currentRoute, href, navigate, parseRoute, startRouter } from "./router";

const PROGRESS_KEY = "ryzhik-kartinka:progress";
const LAST_KEY = "ryzhik-kartinka:last-win";

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "#/");
});

afterEach(() => {
  localStorage.clear();
  history.replaceState(null, "", "#/");
  vi.restoreAllMocks();
});

describe("storage", () => {
  it("пустое хранилище даёт пустой прогресс", async () => {
    expect(await loadProgress()).toEqual({ completed: [], stars: {} });
    expect(await lastWin()).toBeNull();
  });

  it("битый JSON не роняет игру: прогресс просто пустой", async () => {
    localStorage.setItem(PROGRESS_KEY, "{это не JSON");
    localStorage.setItem(LAST_KEY, "совсем мусор");
    expect(await loadProgress()).toEqual({ completed: [], stars: {} });
    expect(await lastWin()).toBeNull();
  });

  it("мусорные поля отбрасываются, звёзды нормализуются, старым победам — одна звезда", async () => {
    localStorage.setItem(
      PROGRESS_KEY,
      JSON.stringify({ completed: ["ryzhik-stoit", 42, null, "mama"], stars: { "ryzhik-stoit": 9, mama: "три", papa: 0 } }),
    );
    const progress = await loadProgress();
    expect(progress.completed).toEqual(["ryzhik-stoit", "mama"]);
    expect(progress.stars).toEqual({ "ryzhik-stoit": 3, mama: 1 });
  });

  it("markCompleted сохраняет победу и lastWin; лучший результат не снижается", async () => {
    await markCompleted("ryzhik-stoit", 2);
    expect(await lastWin()).toEqual({ id: "ryzhik-stoit", stars: 2 });
    let progress = await loadProgress();
    expect(progress.completed).toEqual(["ryzhik-stoit"]);
    expect(progress.stars["ryzhik-stoit"]).toBe(2);
    await markCompleted("ryzhik-stoit", 1);
    progress = await loadProgress();
    expect(progress.stars["ryzhik-stoit"]).toBe(2);
    await markCompleted("ryzhik-mashet", 3);
    progress = await loadProgress();
    expect(progress.completed).toEqual(["ryzhik-stoit", "ryzhik-mashet"]);
    expect(await lastWin()).toEqual({ id: "ryzhik-mashet", stars: 3 });
    await clearLastWin();
    expect(await lastWin()).toBeNull();
    expect(localStorage.getItem(LAST_KEY)).toBeNull();
  });

  it("localStorage бросает (приватный режим): прогресс пустой, победа не роняет игру", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage denied");
    });
    expect(await loadProgress()).toEqual({ completed: [], stars: {} });
    expect(await lastWin()).toBeNull();
    const progress = await markCompleted("ryzhik-stoit", 2);
    expect(progress.completed).toEqual(["ryzhik-stoit"]);
    expect(progress.stars["ryzhik-stoit"]).toBe(2);
  });

  it("lastWin с полями не того типа — null", async () => {
    localStorage.setItem(LAST_KEY, JSON.stringify({ id: 7, stars: "3" }));
    expect(await lastWin()).toBeNull();
    localStorage.setItem(LAST_KEY, JSON.stringify({ id: "ryzhik-stoit" }));
    expect(await lastWin()).toBeNull();
  });
});

describe("router", () => {
  it.each<[string, ReturnType<typeof parseRoute>]>([
    ["#/tajnaya-kartinka", { name: "start" }],
    ["#/tajnaya-kartinka/", { name: "start" }],
    ["#/tajnaya-kartinka/start", { name: "start" }],
    ["#/tajnaya-kartinka/levels", { name: "levels" }],
    ["#/tajnaya-kartinka/game/ryzhik-stoit", { name: "game", levelId: "ryzhik-stoit" }],
    ["#/tajnaya-kartinka/game", { name: "levels" }],
    ["#/tajnaya-kartinka/win/mama", { name: "win", levelId: "mama" }],
    ["#/tajnaya-kartinka/win", { name: "levels" }],
    ["#/tajnaya-kartinka/collection", { name: "collection" }],
    ["#/tajnaya-kartinka/непонятно", { name: "start" }],
    ["#/другая-игра/levels", { name: "start" }],
    ["#/", { name: "start" }],
  ])("parseRoute(%s)", (hash, route) => {
    expect(parseRoute(hash)).toEqual(route);
  });

  it("href и navigate ведут внутри игры; replace и повторный путь шлют hashchange", () => {
    expect(href("/levels")).toBe("#/tajnaya-kartinka/levels");
    const seen = vi.fn();
    window.addEventListener("hashchange", seen);
    try {
      navigate("/levels", { replace: true });
      expect(window.location.hash).toBe("#/tajnaya-kartinka/levels");
      expect(seen).toHaveBeenCalledTimes(1);
      expect(currentRoute()).toEqual({ name: "levels" });
      navigate("/levels");
      expect(seen).toHaveBeenCalledTimes(2);
    } finally {
      window.removeEventListener("hashchange", seen);
    }
  });

  it("startRouter слушает только свою игру и снимается", () => {
    history.replaceState(null, "", "#/tajnaya-kartinka/");
    const onRoute = vi.fn();
    const stop = startRouter(onRoute);
    expect(onRoute).toHaveBeenCalledTimes(1);
    expect(onRoute).toHaveBeenLastCalledWith({ name: "start" });
    history.replaceState(null, "", "#/другая-игра");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(onRoute).toHaveBeenCalledTimes(1);
    window.location.hash = "#/tajnaya-kartinka/collection";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(onRoute).toHaveBeenLastCalledWith({ name: "collection" });
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    const calls = onRoute.mock.calls.length;
    stop();
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(onRoute.mock.calls.length).toBe(calls);
  });
});
