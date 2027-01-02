import { artImg, hasArt } from "../../shared/art";
import type { LevelInfo, World } from "../../shared/levelgame";
import { createRng, shuffle } from "../../shared/rng";
import type { SoundKind } from "../../shared/sounds";
import { SCENES, TOYS } from "../tapni/scenes";

/** One card: the picture, its name, the fallback sound and the little word. */
export type KgItem = { id: string; name: string; svg: string; sound: SoundKind; word: string };

export type KgLevel = LevelInfo & { world: string; choices: number; rounds: number };

export const WORLDS: World[] = [
  { id: "zveri", title: "Звери", color: "#7cc46a" },
  { id: "transport", title: "Транспорт", color: "#6db3d4" },
  { id: "dom", title: "Дом и игрушки", color: "#f2a65a" },
  { id: "les", title: "Лес", color: "#c48a4c" },
  { id: "more", title: "Море", color: "#4aa3c7" },
  { id: "ferma", title: "Ферма", color: "#e0b15a" },
];

const WORLD_ITEMS: Record<string, string[]> = {
  zveri: ["cat", "dog", "frog", "owl", "bird", "bumblebee", "cricket", "squirrel"],
  transport: ["car", "train", "tractor", "bicycle", "plane", "rocket"],
  dom: ["clock", "teapot", "drum", "guitar", "robot", "tambourine"],
  les: ["rabbit", "hedgehog", "bear", "snail", "butterfly"],
  more: ["fish", "dolphin", "crab", "jelly", "starfish", "wave"],
  ferma: ["farmBell", "farmBucket", "farmWateringCan", "farmBroom", "farmGate", "farmCarrot"],
};

// Pictures, sounds and words come from «Мир звуков»; a couple of names read warmer here.
const NAME_OF: Record<string, string> = { squirrel: "Белочка", rabbit: "Зайка", bear: "Мишка" };

const spots = [...SCENES.flatMap((s) => s.spots), ...TOYS];

if (!hasArt("clock")) throw new Error("Нет картинки clock");
const CLOCK: KgItem = { id: "clock", name: "Часики", svg: artImg("clock"), sound: "click", word: "Тик-так!" };

function itemOf(id: string): KgItem {
  if (id === "clock") return CLOCK;
  const spot = spots.find((s) => s.id === id);
  if (!spot) throw new Error(`Нет вещи ${id}`);
  return { id, name: NAME_OF[id] ?? spot.name, svg: spot.svg, sound: spot.sound, word: spot.word };
}

export const ITEMS: Record<string, KgItem> = Object.fromEntries(
  Object.values(WORLD_ITEMS)
    .flat()
    .map((id) => [id, itemOf(id)]),
);

export function itemsOf(world: string): KgItem[] {
  return (WORLD_ITEMS[world] ?? []).map((id) => ITEMS[id]!);
}

const TITLES: Record<string, string[]> = {
  zveri: ["Кто говорит?", "Слушай зверей", "Три зверя", "Четыре зверя"],
  transport: ["Кто гудит?", "Слушай транспорт", "Три звука", "Четыре звука"],
  dom: ["Кто звучит?", "Слушай дом", "Три картинки", "Четыре картинки"],
  les: ["Кто в лесу?", "Слушай лес", "Три лесных звука", "Четыре лесных звука"],
  more: ["Кто в море?", "Послушай, кто в море", "Три морских звука", "Четыре морских звука"],
  ferma: ["Кто на ферме?", "Звуки на ферме", "Три звука фермы", "Четыре звука фермы", "Вся ферма"],
};
const CHOICES = [2, 2, 3, 4];
const FARM_CHOICES = [2, 2, 3, 4, 4];

const earlierWorlds = WORLDS.filter((world) => world.id !== "ferma");

export const LEVELS: KgLevel[] = [
  ...earlierWorlds.flatMap((world, wi) =>
    CHOICES.map((choices, li) => ({
      id: `kg${wi * 4 + li + 1}`,
      title: TITLES[world.id]![li]!,
      world: world.id,
      choices,
      rounds: 3,
    })),
  ),
  ...FARM_CHOICES.map((choices, li) => ({
    id: `kg${21 + li}`,
    title: TITLES.ferma![li]!,
    world: "ferma",
    choices,
    rounds: 3,
  })),
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);

const seedOf = (id: string): number => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * The target of each round is fixed per level id, so the three rounds of a
 * level never repeat a target; the cards around it are mixed with `rand`.
 */
export function buildRound(
  level: KgLevel,
  roundIndex: number,
  rand: () => number = Math.random,
): { target: KgItem; choices: KgItem[] } {
  const pool = itemsOf(level.world);
  const target = shuffle(pool, createRng(seedOf(level.id)))[roundIndex % pool.length]!;
  const others = pool.filter((item) => item.id !== target.id);
  // Later cards prefer a neighbour from the same world, so four pictures
  // are not always the same easy pair. Early two-card rounds stay mixed.
  const ranked =
    level.choices >= 4
      ? shuffle(others, rand).sort((a, b) => Number(a.sound === target.sound) - Number(b.sound === target.sound))
      : shuffle(others, rand);
  const rest = ranked.slice(0, level.choices - 1);
  return { target, choices: shuffle([target, ...rest], rand) };
}
