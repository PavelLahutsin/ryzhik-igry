/**
 * Lightweight level metadata for «Стройка»: enough for the level picker and
 * the captions without loading any plan pieces. The heavy per-world plans
 * live in levels-<world>.ts and load on demand (see index.ts); levels.ts
 * reassembles them for the tests.
 */
import type { LevelInfo } from "../../shared/levelgame";
import type { Piece } from "./logic";

export const worlds = [
  { id: "plan", title: "По цветному плану", color: "#ffb23f" },
  { id: "half", title: "Дострой половинку", color: "#6db3d4" },
  { id: "copy", title: "По образцу", color: "#7cc46a" },
  { id: "big", title: "Большие стройки", color: "#e8463a" },
];

/**
 * How the plan shows the places: `plan` — dashed places in their colours;
 * `half` — one half is built, the other half has grey places (mirror it);
 * `copy` — grey places only, the colours are on the small sample picture.
 */
export type Look = "plan" | "half" | "copy";

export type Alive = "tower" | "drive" | "train" | "house" | "rocket" | "boat";

export type Plan = LevelInfo & {
  look?: Look;
  cols: number;
  rows: number;
  pieces: Piece[];
  /** Extra blocks in the tray that are not needed (a real choice). */
  extra: Pick<Piece, "kind" | "color" | "w" | "h" | "n">[];
  alive: Alive;
  /**
   * Someone who belongs in the finished model (climbs it, walks over it,
   * sails on it, comes to the door). Feet at (x, y) in grid cells, `h` rows
   * tall; `walk` = goes across to `x2`; `ground` = stands outside the model.
   */
  guest?: { id: string; x: number; y: number; h: number; x2?: number; ground?: boolean };
  intro: string;
  done: string;
};

/** What the picker needs before the world's plans arrive: `n` is blocks to place. */
export type LevelMeta = LevelInfo & { cols: number; rows: number; n: number };

/** In play order (the route keeps this array index); ids match levels.ts. */
export const LEVEL_META: LevelMeta[] = [
  { id: "s1", title: "Башенка", world: "plan", cols: 4, rows: 6, n: 4 },
  { id: "s2", title: "Машинка", world: "plan", cols: 6, rows: 4, n: 4 },
  { id: "s3", title: "Пирамидка", world: "plan", cols: 6, rows: 4, n: 6 },
  { id: "s10", title: "Мостик", world: "plan", cols: 6, rows: 4, n: 6 },
  { id: "s8", title: "Кораблик", world: "plan", cols: 8, rows: 5, n: 6 },
  { id: "s11", title: "Грузовик", world: "plan", cols: 7, rows: 4, n: 6 },
  { id: "s5", title: "Домик", world: "plan", cols: 6, rows: 6, n: 8 },
  { id: "s6", title: "Ракета", world: "plan", cols: 4, rows: 8, n: 8 },
  { id: "s4", title: "Паровозик", world: "plan", cols: 9, rows: 5, n: 9 },
  { id: "s7", title: "Поезд с цифрами", world: "plan", cols: 12, rows: 4, n: 5 },
  { id: "s9", title: "Большой поезд", world: "plan", cols: 12, rows: 5, n: 14 },
  { id: "h1", title: "Арка", world: "half", cols: 6, rows: 4, n: 3 },
  { id: "h5", title: "Пушистая ёлка", world: "half", cols: 6, rows: 4, n: 4 },
  { id: "h2", title: "Бабочка", world: "half", cols: 6, rows: 4, n: 4 },
  { id: "h6", title: "Алое сердечко", world: "half", cols: 8, rows: 5, n: 5 },
  { id: "h10", title: "Мягкое кресло", world: "half", cols: 6, rows: 5, n: 5 },
  { id: "h3", title: "Ракета-половинка", world: "half", cols: 4, rows: 8, n: 5 },
  { id: "h7", title: "Золотая корона", world: "half", cols: 8, rows: 4, n: 6 },
  { id: "h8", title: "Алый тюльпан", world: "half", cols: 6, rows: 6, n: 6 },
  { id: "h4", title: "Робот", world: "half", cols: 6, rows: 7, n: 7 },
  { id: "c5", title: "Фруктовый лёд", world: "copy", cols: 5, rows: 6, n: 5 },
  { id: "c9", title: "Жёлтая уточка", world: "copy", cols: 5, rows: 4, n: 5 },
  { id: "c10", title: "Самокат", world: "copy", cols: 6, rows: 5, n: 6 },
  { id: "c7", title: "Полосатый зонтик", world: "copy", cols: 7, rows: 6, n: 6 },
  { id: "c1", title: "Светофор", world: "copy", cols: 3, rows: 7, n: 7 },
  { id: "c2", title: "Пожарная машина", world: "copy", cols: 6, rows: 4, n: 6 },
  { id: "c6", title: "Садовая лейка", world: "copy", cols: 8, rows: 4, n: 9 },
  { id: "c8", title: "Улитка", world: "copy", cols: 7, rows: 4, n: 9 },
  { id: "c3", title: "Цветная ракета", world: "copy", cols: 4, rows: 8, n: 8 },
  { id: "c4", title: "Домик с окошками", world: "copy", cols: 6, rows: 6, n: 11 },
  { id: "b8", title: "Подъёмный кран", world: "big", cols: 8, rows: 7, n: 10 },
  { id: "b5", title: "Полосатый маяк", world: "big", cols: 8, rows: 8, n: 13 },
  { id: "b2", title: "Большой корабль", world: "big", cols: 10, rows: 6, n: 11 },
  { id: "b9", title: "Книжный шкаф", world: "big", cols: 7, rows: 7, n: 13 },
  { id: "b7", title: "Вокзал с часами", world: "big", cols: 10, rows: 6, n: 14 },
  { id: "b4", title: "Трактор с прицепом", world: "big", cols: 12, rows: 5, n: 15 },
  { id: "b1", title: "Автобус", world: "big", cols: 8, rows: 4, n: 14 },
  { id: "b3", title: "Замок", world: "big", cols: 7, rows: 6, n: 15 },
  { id: "b10", title: "Снеговик из кубиков", world: "big", cols: 6, rows: 6, n: 13 },
  { id: "b11", title: "Ёлочка из кубиков", world: "big", cols: 7, rows: 6, n: 13 },
  { id: "b12", title: "Зимний домик", world: "big", cols: 7, rows: 6, n: 15 },
  { id: "b13", title: "Тележка с подарком", world: "big", cols: 8, rows: 5, n: 15 },
  { id: "b14", title: "Праздничная башня", world: "big", cols: 6, rows: 7, n: 15 },
  { id: "b15", title: "Пряничный домик", world: "big", cols: 8, rows: 6, n: 15 },
];
