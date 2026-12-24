/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
  },
}));

import { pickedNode, unpick } from "../../shared/drag";
import type { PlayApi } from "../../shared/levelgame";
import { levels as sortLevels } from "../sortirovka/levels";
import { ANIMALS, animalArt } from "./animals";
import { EATS, eaterOf, FEED_LEVELS, FEED_WORLDS, FOODS, type FeedLevel } from "./feed-data";
import { playFeed } from "./feed-play";

describe("Кто что ест?", () => {
  it("has art for every animal and food", () => {
    for (const a of Object.keys(EATS)) expect(animalArt(a)?.svg, a).toMatch(/^<(svg|img)/);
    for (const [a, foods] of Object.entries(EATS)) for (const f of foods) expect(FOODS[f]?.svg, `${a}:${f}`).toMatch(/^<(svg|img)/);
  });
  it("has no fox among the animals (the fox is Ryzhik)", () => {
    expect(Object.keys(ANIMALS)).not.toContain("fox");
  });
  it("levels are solvable and unambiguous", () => {
    const ids = new Set<string>();
    for (const l of FEED_LEVELS) {
      expect(ids.has(l.id), l.id).toBe(false);
      ids.add(l.id);
      expect(FEED_WORLDS.some((w) => w.id === l.world)).toBe(true);
      expect(l.foods.length).toBe(l.animals.length);
      for (const f of [...l.foods, ...l.extra]) expect(FOODS[f], f).toBeDefined();
      // every food fits exactly one animal there, every animal gets one food
      for (const f of l.foods)
        expect(
          l.animals.filter((a) => EATS[a]!.includes(f)),
          `${l.id} ${f}`,
        ).toHaveLength(1);
      expect(new Set(l.foods.map((f) => eaterOf(l, f))).size, l.id).toBe(l.animals.length);
      for (const f of l.extra) expect(eaterOf(l, f), `${l.id} extra ${f}`).toBeNull();
      expect(new Set([...l.foods, ...l.extra]).size).toBe(l.foods.length + l.extra.length);
    }
  });
  it("ids do not clash with the sorting levels", () => {
    const old = new Set(sortLevels.map((l) => l.id));
    for (const l of FEED_LEVELS) expect(old.has(l.id)).toBe(false);
  });
});

// ---------------------------------------------------------------- DOM
const pe = (type: string, pointerId: number, x = 0, y = 0): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    pointerId,
    clientX: x,
    clientY: y,
  }) as unknown as PointerEvent;

const key = (k: string): KeyboardEvent => new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });

/** jsdom не раскладывает элементы: прямоугольники для hitAnimal и centre задаём сами. */
function rect(node: HTMLElement, left: number, top: number, width: number, height: number): void {
  node.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
}

const centreOf = (n: HTMLElement): { x: number; y: number } => {
  const r = n.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

function setup(level: FeedLevel = FEED_LEVELS[0]!) {
  const stage = document.body.appendChild(document.createElement("div"));
  const api: PlayApi = { win: vi.fn(), setTool: vi.fn(), setHint: vi.fn(), setDemo: vi.fn() };
  const dispose = playFeed(stage, level, 0, api);
  const animals = [...stage.querySelectorAll<HTMLElement>(".zv-animal")];
  animals.forEach((a, i) => rect(a, 200 + i * 120, 0, 100, 100));
  const foods = [...stage.querySelectorAll<HTMLElement>(".zv-food")];
  foods.forEach((f, i) => rect(f, i * 60, 300, 50, 50));
  return { stage, api, dispose, animals, foods };
}

/** Палец берёт угощение и несёт его над зверем (is-over загорается). */
function dragOver(food: HTMLElement, animal: HTMLElement): void {
  const f = centreOf(food);
  const a = centreOf(animal);
  food.dispatchEvent(pe("pointerdown", 1, f.x, f.y));
  food.dispatchEvent(pe("pointermove", 1, a.x, a.y));
}

const overCount = (animals: HTMLElement[]): number => animals.filter((a) => a.classList.contains("is-over")).length;

describe("playFeed: прерванное касание не оставляет зверя под угощением", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    unpick();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  const interrupts: Array<[string, (food: HTMLElement) => void]> = [
    ["pointercancel", (f) => f.dispatchEvent(pe("pointercancel", 1))],
    ["lostpointercapture", (f) => f.dispatchEvent(pe("lostpointercapture", 1))],
    ["window blur", () => window.dispatchEvent(new Event("blur"))],
    [
      "скрытая вкладка",
      () => {
        vi.spyOn(document, "hidden", "get").mockReturnValue(true);
        document.dispatchEvent(new Event("visibilitychange"));
      },
    ],
  ];

  it.each(interrupts)("%s посреди движения снимает is-over и возвращает угощение", (_name, fire) => {
    const { api, animals, foods } = setup();
    const food = foods[0]!;
    dragOver(food, animals[0]!);
    expect(overCount(animals)).toBe(1);
    fire(food);
    expect(overCount(animals)).toBe(0);
    expect(food.classList.contains("is-dragging")).toBe(false);
    expect(food.style.transform).toBe("");
    expect(food.classList.contains("is-placed")).toBe(false);
    expect(api.win).not.toHaveBeenCalled();
  });

  it("видимая вкладка не прерывает движение: is-over остаётся", () => {
    const { animals, foods } = setup();
    dragOver(foods[0]!, animals[0]!);
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(overCount(animals)).toBe(1);
    expect(foods[0]!.classList.contains("is-dragging")).toBe(true);
  });

  it("dispose посреди движения снимает is-over со всех зверей", () => {
    const { dispose, animals, foods } = setup();
    dragOver(foods[0]!, animals[1]!);
    expect(overCount(animals)).toBe(1);
    dispose();
    expect(overCount(animals)).toBe(0);
    expect(foods[0]!.classList.contains("is-dragging")).toBe(false);
    expect(foods[0]!.style.transform).toBe("");
  });

  it("повторные прерывания после первого ничего не меняют", () => {
    const { animals, foods } = setup();
    const food = foods[0]!;
    dragOver(food, animals[0]!);
    window.dispatchEvent(new Event("blur"));
    vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    food.dispatchEvent(pe("pointercancel", 1));
    food.dispatchEvent(pe("pointerup", 1, 250, 50));
    expect(overCount(animals)).toBe(0);
    expect(food.classList.contains("is-placed")).toBe(false);
  });
});

describe("playFeed: клавиатура", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    unpick();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("угощения и звери — кнопки с tabindex, звери помечены как цель дропа", () => {
    const { animals, foods } = setup();
    for (const f of foods) {
      expect(f.getAttribute("role")).toBe("button");
      expect(f.getAttribute("tabindex")).toBe("0");
    }
    for (const a of animals) {
      expect(a.getAttribute("role")).toBe("button");
      expect(a.getAttribute("tabindex")).toBe("0");
      expect(a.hasAttribute("data-drop")).toBe(true);
    }
  });

  it("Enter выбирает угощение и снимает выбор повторным нажатием", () => {
    const { foods } = setup();
    const food = foods[0]!;
    food.dispatchEvent(key("Enter"));
    expect(pickedNode()).toBe(food);
    expect(food.classList.contains("is-selected")).toBe(true);
    food.dispatchEvent(key("Enter"));
    expect(pickedNode()).toBeNull();
    expect(food.classList.contains("is-selected")).toBe(false);
  });

  it("Space тоже выбирает; выбор переходит к другому угощению", () => {
    const { foods } = setup();
    foods[0]!.dispatchEvent(key(" "));
    expect(pickedNode()).toBe(foods[0]!);
    foods[1]!.dispatchEvent(key(" "));
    expect(pickedNode()).toBe(foods[1]!);
    expect(foods[0]!.classList.contains("is-selected")).toBe(false);
    expect(foods[1]!.classList.contains("is-selected")).toBe(true);
  });

  it("Enter на звере без выбранного угощения ничего не делает", () => {
    const { api, animals } = setup();
    animals[0]!.dispatchEvent(key("Enter"));
    expect(api.win).not.toHaveBeenCalled();
    expect(animals[0]!.querySelector(".zv-animal__food")).toBeNull();
  });

  it("Enter/Space на звере кормит выбранное угощение: оба зверя сыты — победа с 3 звёздами", () => {
    const level = FEED_LEVELS[0]!;
    const { api, animals, foods } = setup(level);
    for (const [i, food] of foods.entries()) {
      const eater = eaterOf(level, food.dataset.id!)!;
      const animal = animals.find((a) => a.dataset.id === eater)!;
      food.dispatchEvent(key("Enter"));
      expect(pickedNode()).toBe(food);
      animal.dispatchEvent(key(i === 0 ? "Enter" : " "));
      expect(food.classList.contains("is-placed")).toBe(true);
      expect(animal.querySelector(".zv-animal__food")).not.toBeNull();
      expect(pickedNode()).toBeNull();
    }
    expect(api.win).toHaveBeenCalledTimes(1);
    expect(vi.mocked(api.win).mock.calls[0]![0]).toMatchObject({ stars: 3 });
  });

  it("Enter на неверном звере считает промах, угощение возвращается на стол", () => {
    const level = FEED_LEVELS[0]!;
    const { api, animals, foods } = setup(level);
    const food = foods[0]!;
    const eater = eaterOf(level, food.dataset.id!)!;
    const wrong = animals.find((a) => a.dataset.id !== eater)!;
    food.dispatchEvent(key("Enter"));
    wrong.dispatchEvent(key("Enter"));
    expect(food.classList.contains("is-placed")).toBe(false);
    expect(food.style.transform).toBe("");
    expect(pickedNode()).toBeNull();
    expect(wrong.classList.contains("is-no")).toBe(true);
    expect(api.win).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2500);
  });
});

describe("zveri tap targets", () => {
  it("keeps treats and guests at least 56px", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync("src/games/zveri/style.css", "utf8");
    expect(css).toMatch(/\.zv-food \{[\s\S]*max\(56px/);
    expect(css).toMatch(/\.zv-guest \{[\s\S]*max\(56px/);
  });
});
