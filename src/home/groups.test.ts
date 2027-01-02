/**
 * v22: главная страница разложена по тематическим группам. Каждая игра ровно
 * в одной группе, пустая сезонная группа не рендерится, заголовки и
 * aria-labelledby на месте, а плитки, бейджи и прогресс работают как раньше.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    say: vi.fn(),
    unlock: vi.fn(),
    star: vi.fn(),
    setTheme: vi.fn(),
    toggleMenuMusic: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    get audible() {
      return true;
    },
    get enabled() {
      return true;
    },
    get music() {
      return false;
    },
  },
}));
vi.mock("../shared/tips", () => ({ tipOnce: vi.fn(), clearTips: vi.fn() }));
vi.mock("./whats-new", () => ({ offerNews: vi.fn(() => false) }));

// Управление сезоном, чтобы проверить, что пустая зимняя группа исчезает.
const season = vi.hoisted(() => ({ winter: true }));
vi.mock("../shared/season", async (importOriginal) => {
  const mod = await importOriginal<typeof import("../shared/season")>();
  return { ...mod, isWinter: () => season.winter };
});

import { games } from "../games/registry";
import { HOME_GROUPS, visibleGroups } from "./groups";
import { renderHome } from "./home";

const GROUP_ORDER = ["zima-group", "domashnie", "umniki", "tvorchestvo", "muzyka"];

describe("группы: данные", () => {
  it("каждая игра из registry входит ровно в одну группу", () => {
    const ids = games.map((g) => g.id);
    const count = new Map<string, number>();
    for (const group of HOME_GROUPS) for (const id of group.games) count.set(id, (count.get(id) ?? 0) + 1);
    for (const id of ids) expect(count.get(id), id).toBe(1);
    expect(count.size).toBe(ids.length);
  });

  it("нет неизвестных id, пустых групп и повторов id групп", () => {
    const ids = new Set(games.map((g) => g.id));
    for (const group of HOME_GROUPS) {
      expect(group.games.length, group.id).toBeGreaterThan(0);
      expect(new Set(group.games).size, group.id).toBe(group.games.length);
      for (const id of group.games) expect(ids.has(id), `${group.id}/${id}`).toBe(true);
    }
    const groupIds = HOME_GROUPS.map((g) => g.id);
    expect(new Set(groupIds).size).toBe(groupIds.length);
    expect(groupIds).toEqual(GROUP_ORDER);
  });

  it("visibleGroups держит порядок и убирает пустую сезонную группу", () => {
    expect(visibleGroups(games).map((g) => g.group.id)).toEqual(GROUP_ORDER);
    const noWinter = visibleGroups(games.filter((g) => g.id !== "zima"));
    expect(noWinter.map((g) => g.group.id)).toEqual(GROUP_ORDER.slice(1));
    expect(noWinter.some((g) => g.group.id === "zima-group")).toBe(false);
  });
});

describe("группы: главная страница", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    document.body.replaceChildren();
    season.winter = true;
  });
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  function render(): { root: HTMLElement; stop: () => void } {
    const root = document.body.appendChild(document.createElement("div"));
    const stop = renderHome(root);
    return { root, stop };
  }

  /** Прокрутить промисы хранилища и ленивых модулей под фейковыми таймерами. */
  async function flush(): Promise<void> {
    for (let i = 0; i < 5; i++) await vi.advanceTimersByTimeAsync(0);
  }

  it("рендерит все непустые группы с заголовком и aria-labelledby", () => {
    const { root, stop } = render();
    const sections = [...root.querySelectorAll<HTMLElement>("section.home__group")];
    expect(sections.map((s) => s.dataset.group)).toEqual(GROUP_ORDER);
    for (const section of sections) {
      const id = section.dataset.group!;
      expect(section.getAttribute("aria-labelledby"), id).toBe(`group-${id}`);
      const title = section.querySelector<HTMLElement>(`h2#group-${id}`);
      expect(title, id).not.toBeNull();
      expect(title!.classList.contains("home__group-title")).toBe(true);
      expect(title!.textContent!.trim().length).toBeGreaterThan(0);
      expect(title!.querySelector('[aria-hidden="true"]')).not.toBeNull();
      expect(section.querySelector(".home__grid")).not.toBeNull();
    }
    stop();
  });

  it("все плитки [data-game] на месте, каждая в своей группе и является кнопкой", () => {
    const { root, stop } = render();
    const tiles = [...root.querySelectorAll<HTMLElement>("[data-game]")];
    expect(tiles.map((t) => t.dataset.game).sort()).toEqual(games.map((g) => g.id).sort());
    for (const tile of tiles) {
      expect(tile.tagName).toBe("BUTTON");
      expect(tile.classList.contains("game-tile")).toBe(true);
      expect(tile.getAttribute("aria-label")).toBeTruthy();
      const section = tile.closest<HTMLElement>("section.home__group")!;
      const group = HOME_GROUPS.find((g) => g.id === section.dataset.group)!;
      expect(group.games, tile.dataset.game).toContain(tile.dataset.game);
    }
    stop();
  });

  it("вне зимы группа «Зимние игры» не рендерится, остальные игры на месте", () => {
    season.winter = false;
    const { root, stop } = render();
    expect(root.querySelector('[data-group="zima-group"]')).toBeNull();
    expect(root.querySelector('[data-game="zima"]')).toBeNull();
    expect([...root.querySelectorAll("section.home__group")].map((s) => s.getAttribute("data-group"))).toEqual(GROUP_ORDER.slice(1));
    expect(root.querySelectorAll("[data-game]").length).toBe(games.length - 1);
    stop();
  });

  it("первые шесть плиток грузятся сразу, остальные лениво", () => {
    const { root, stop } = render();
    const eager = [...root.querySelectorAll<HTMLImageElement>("[data-game] .game-tile__art img")]
      .filter((img) => img.getAttribute("loading") === "eager")
      .map((img) => img.closest("[data-game]")!.getAttribute("data-game"));
    expect(eager).toEqual(["zima", "domik", "kuhnya", "odezhda", "professii", "stroyka"]);
    stop();
  });

  it("звёзды, бейджи «Новое» и прогресс дорисовываются как раньше", async () => {
    localStorage.setItem("ryzhik-igry:played", JSON.stringify({ recent: [], opened: [] }));
    localStorage.setItem("ryzhik-igry:mozaika:progress", JSON.stringify({ stars: { m1: 3 }, completed: ["m1"] }));
    const { root, stop } = render();
    await flush();
    expect(root.querySelector('[data-game="tapni"] .game-tile__new')?.textContent).toBe("Новое");
    expect(root.querySelector('[data-game="mozaika"] .game-tile__bar')).not.toBeNull();
    const chip = root.querySelector<HTMLElement>(".home__chip")!;
    expect(chip.hidden).toBe(false);
    expect(chip.textContent).toContain("★");
    stop();
  });
});
