import type { Item, SortLevel } from "./levels";

const basket = (id: string, name: string, color: string, sorts: "red" | "yellow" | "blue" | "green" | "pink" | "orange", size: "big" | "small", items: Item[]): SortLevel["baskets"][number] => ({
  id,
  name,
  color,
  sorts,
  size,
  items,
});

/** Extra «два признака» boards: colour and size together, 10 things, 4 baskets. */
export const EXTRA_LEVELS: SortLevel[] = [
  {
    id: "x4",
    world: "cross",
    title: "Розовое и оранжевое",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("pink-big", "Большое розовое", "#f58fb4", "pink", "big", ["flower:big", "balloon:big", "umbrella:big"]),
      basket("pink-small", "Маленькое розовое", "#f58fb4", "pink", "small", ["flower:small", "balloon:small", "umbrella:small"]),
      basket("orange-big", "Большое оранжевое", "#f5862b", "orange", "big", ["fish:big", "carrot:big"]),
      basket("orange-small", "Маленькое оранжевое", "#f5862b", "orange", "small", ["fish:small", "carrot:small"]),
    ],
  },
  {
    id: "x5",
    world: "cross",
    title: "Синее и розовое",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("blue-big", "Большое синее", "#3a8fd4", "blue", "big", ["boat:big", "cup:big", "drop:big"]),
      basket("blue-small", "Маленькое синее", "#3a8fd4", "blue", "small", ["boat:small", "cup:small", "drop:small"]),
      basket("pink-big-2", "Большое розовое", "#f58fb4", "pink", "big", ["flower:big", "balloon:big"]),
      basket("pink-small-2", "Маленькое розовое", "#f58fb4", "pink", "small", ["flower:small", "balloon:small"]),
    ],
  },
  {
    id: "x6",
    world: "cross",
    title: "Жёлтое и зелёное",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("yellow-big", "Большое жёлтое", "#ffc94a", "yellow", "big", ["sun:big", "star:big", "banana:big"]),
      basket("yellow-small", "Маленькое жёлтое", "#ffc94a", "yellow", "small", ["sun:small", "star:small", "banana:small"]),
      basket("green-big", "Большое зелёное", "#6fbf4a", "green", "big", ["pear:big", "leaf:big"]),
      basket("green-small", "Маленькое зелёное", "#6fbf4a", "green", "small", ["pear:small", "leaf:small"]),
    ],
  },
  {
    id: "x7",
    world: "cross",
    title: "Красное и синее",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("red-big", "Большое красное", "#e8463a", "red", "big", ["apple:big", "car:big", "cherry:big"]),
      basket("red-small", "Маленькое красное", "#e8463a", "red", "small", ["apple:small", "car:small", "cherry:small"]),
      basket("blue-big-2", "Большое синее", "#3a8fd4", "blue", "big", ["boat:big", "cup:big"]),
      basket("blue-small-2", "Маленькое синее", "#3a8fd4", "blue", "small", ["boat:small", "cup:small"]),
    ],
  },
  {
    id: "x8",
    world: "cross",
    title: "Оранжевое и зелёное",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("orange-big-2", "Большое оранжевое", "#f5862b", "orange", "big", ["fish:big", "carrot:big"]),
      basket("orange-small-2", "Маленькое оранжевое", "#f5862b", "orange", "small", ["fish:small", "carrot:small"]),
      basket("green-big-2", "Большое зелёное", "#6fbf4a", "green", "big", ["pear:big", "leaf:big", "cube:big"]),
      basket("green-small-2", "Маленькое зелёное", "#6fbf4a", "green", "small", ["pear:small", "leaf:small", "cube:small"]),
    ],
  },
  {
    id: "x9",
    world: "cross",
    title: "Праздничные корзинки",
    ask: "Смотри на два признака: какого цвета и какого размера",
    baskets: [
      basket("red-big-2", "Большое красное", "#e8463a", "red", "big", ["apple:big", "mushroom:big"]),
      basket("red-small-2", "Маленькое красное", "#e8463a", "red", "small", ["apple:small", "mushroom:small"]),
      basket("yellow-big-2", "Большое жёлтое", "#ffc94a", "yellow", "big", ["sun:big", "star:big", "banana:big"]),
      basket("yellow-small-2", "Маленькое жёлтое", "#ffc94a", "yellow", "small", ["sun:small", "star:small", "banana:small"]),
    ],
  },
];
