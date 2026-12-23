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
import { eaterOf, FEED_LEVELS, type FeedLevel } from "./feed-data";
import { playFeed } from "./feed-play";

/**
 * Holding Enter/Space fires keydown with repeat:true. Picking a treat or
 * feeding an animal must happen once per real press, not once per auto-repeat,
 * or a held key would grab/drop treats over and over.
 */
const key = (k: string, repeat = false): KeyboardEvent => new KeyboardEvent("keydown", { key: k, repeat, bubbles: true, cancelable: true });

function rect(node: HTMLElement, left: number, top: number, width: number, height: number): void {
  node.getBoundingClientRect = () =>
    ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
}

function setup(level: FeedLevel = FEED_LEVELS[0]!) {
  const stage = document.body.appendChild(document.createElement("div"));
  const api: PlayApi = { win: vi.fn(), setTool: vi.fn(), setHint: vi.fn(), setDemo: vi.fn() };
  const dispose = playFeed(stage, level, 0, api);
  const animals = [...stage.querySelectorAll<HTMLElement>(".zv-animal")];
  animals.forEach((a, i) => rect(a, 200 + i * 120, 0, 100, 100));
  const foods = [...stage.querySelectorAll<HTMLElement>(".zv-food")];
  foods.forEach((f, i) => rect(f, i * 60, 300, 50, 50));
  return { stage, api, dispose, animals, foods, level };
}

describe("playFeed: held keys do not repeat", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    unpick();
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("a held Enter/Space on a treat does not pick it; a fresh press does", () => {
    const { foods } = setup();
    const food = foods[0]!;
    food.dispatchEvent(key("Enter", true));
    expect(pickedNode()).toBeNull();
    expect(food.classList.contains("is-selected")).toBe(false);
    food.dispatchEvent(key(" ", true));
    expect(pickedNode()).toBeNull();

    food.dispatchEvent(key("Enter"));
    expect(pickedNode()).toBe(food);
    expect(food.classList.contains("is-selected")).toBe(true);
  });

  it("a held Enter/Space on an animal does not feed the picked treat; a fresh press does", () => {
    const { animals, foods, level } = setup();
    const food = foods[0]!;
    const eater = eaterOf(level, food.dataset.id!)!;
    const animal = animals.find((a) => a.dataset.id === eater)!;

    food.dispatchEvent(key("Enter"));
    expect(pickedNode()).toBe(food);

    animal.dispatchEvent(key("Enter", true));
    animal.dispatchEvent(key(" ", true));
    expect(animal.querySelector(".zv-animal__food")).toBeNull();
    expect(food.classList.contains("is-placed")).toBe(false);
    expect(pickedNode()).toBe(food);

    animal.dispatchEvent(key("Enter"));
    expect(animal.querySelector(".zv-animal__food")).not.toBeNull();
    expect(food.classList.contains("is-placed")).toBe(true);
    expect(pickedNode()).toBeNull();
  });

  it("a held key on an already-placed treat changes nothing", () => {
    const { animals, foods, level } = setup();
    const food = foods[0]!;
    const eater = eaterOf(level, food.dataset.id!)!;
    const animal = animals.find((a) => a.dataset.id === eater)!;
    food.dispatchEvent(key("Enter"));
    animal.dispatchEvent(key("Enter"));
    expect(food.classList.contains("is-placed")).toBe(true);

    food.dispatchEvent(key("Enter", true));
    food.dispatchEvent(key("Enter"));
    expect(pickedNode()).toBeNull();
    expect(animal.querySelectorAll(".zv-animal__food")).toHaveLength(1);
  });
});
