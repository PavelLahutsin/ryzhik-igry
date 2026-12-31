import { audio } from "../../shared/audio";
import type { LevelInfo, World } from "../../shared/levelgame";

/** A xylophone plate: its note name, frequency and pastel rainbow colour. */
export type XyloKey = { name: string; freq: number; color: string };

/** Plates До–Си of the C-major octave (До5…Си5), low to high. */
export const KEYS: readonly XyloKey[] = [
  { name: "До", freq: 523.25, color: "#f4978e" },
  { name: "Ре", freq: 587.33, color: "#ffb26b" },
  { name: "Ми", freq: 659.25, color: "#ffd97d" },
  { name: "Фа", freq: 698.46, color: "#9fd8a0" },
  { name: "Соль", freq: 783.99, color: "#8ecae6" },
  { name: "Ля", freq: 880.0, color: "#9b8cf0" },
  { name: "Си", freq: 987.77, color: "#d7a1e8" },
];

/** A warm quarter note at ~107 BPM: one beat lasts this many milliseconds. */
export const BEAT_MS = 560;

/** One warm wooden plate note through the shared audio graph; never throws. */
export function playNote(noteIndex: number, durationSec = 0.6): void {
  const key = KEYS[noteIndex];
  if (!key) return;
  try {
    audio.xyloNote(key.freq, durationSec);
  } catch {
    // no AudioContext (or it is asleep) — the game stays playable in silence
  }
}

export const WORLDS: World[] = [
  { id: "utro", title: "Утро", color: "#ffb23f", prompt: "Первые песенки на четырёх пластинах" },
  { id: "raduga", title: "Радуга", color: "#8ecae6", prompt: "Пять пластин — мелодии длиннее" },
  { id: "koncert", title: "Концерт", color: "#9b8cf0", prompt: "Все семь нот — настоящий концерт" },
  { id: "pesenki", title: "Песенки", color: "#7cc46a", prompt: "Знакомые народные песенки на семи пластинах" },
  { id: "novogodnie", title: "Новогодние песенки", color: "#6aa7c9", prompt: "Ёлочка, колядки и зимние песенки" },
];

/** A tune: plate indices (0 = До) and their lengths in beats (1 = quarter, 0.5 = eighth, 2 = half). */
export type Melody = { notes: number[]; beats: number[]; title?: string };

export type MelodyLevel = LevelInfo & { world: string; keys: number; melodies: Melody[] };

const m = (notes: number[], beats: number[], title?: string): Melody => ({ notes, beats, ...(title ? { title } : {}) });

/** Folk and public-domain tunes, short and gentle at first, with a real singing rhythm. */
export const LEVELS: MelodyLevel[] = [
  {
    id: "pm1", title: "Первые ноты", world: "utro", keys: 4,
    melodies: [m([2, 0], [2, 2]), m([0, 2], [1, 2])],
  },
  {
    id: "pm2", title: "Тихие песенки", world: "utro", keys: 4,
    melodies: [m([3, 1], [2, 2]), m([0, 2, 0], [1, 1, 2])],
  },
  {
    id: "pm3", title: "До-Ре-Ми", world: "utro", keys: 4,
    melodies: [m([2, 1, 0], [1, 1, 2]), m([0, 1, 2], [1, 1, 2]), m([1, 2, 3, 2], [1, 1, 1, 2])],
  },
  {
    id: "pm4", title: "Песенка утра", world: "utro", keys: 4,
    melodies: [
      m([0, 1, 2, 0], [1, 1, 1, 1], "Братец Яков"),
      m([2, 0, 2, 0], [1, 1, 1, 2], "Чижик-пыжик"),
      m([2, 3, 2, 0], [1, 1, 1, 2]),
    ],
  },
  {
    id: "pm5", title: "Соль-Ми-До", world: "raduga", keys: 5,
    melodies: [
      m([2, 0, 2, 0], [1, 1, 1, 2], "Чижик-пыжик"),
      m([4, 4, 2], [1, 1, 2], "Андрей-воробей"),
      m([0, 2, 4, 2], [1, 1, 1, 2]),
    ],
  },
  {
    id: "pm6", title: "Песенки радуги", world: "raduga", keys: 5,
    melodies: [
      m([4, 4, 2, 4, 4, 2], [1, 1, 2, 1, 1, 2], "Андрей-воробей"),
      m([2, 2, 3, 4], [1, 1, 1, 1], "Ода к радости"),
      m([2, 2, 2], [1, 1, 2], "Бубенцы"),
    ],
  },
  {
    id: "pm7", title: "Весёлые гуси", world: "raduga", keys: 5,
    melodies: [
      m([3, 2, 1, 0, 4, 4], [0.5, 0.5, 0.5, 0.5, 1, 1], "Два весёлых гуся"),
      m([2, 0, 2, 0, 3, 2, 1], [1, 1, 1, 1, 1, 1, 2], "Чижик-пыжик"),
    ],
  },
  {
    id: "pm8", title: "Радужный концерт", world: "raduga", keys: 5,
    melodies: [
      m([2, 4, 0, 1, 2], [1, 1, 1.5, 0.5, 2], "Бубенцы"),
      m([4, 3, 2, 1, 0], [1, 1, 1, 1, 2]),
      m([3, 2, 1, 0, 4, 4], [0.5, 0.5, 0.5, 0.5, 1, 2], "Два весёлых гуся"),
    ],
  },
  {
    id: "pm9", title: "Выход на сцену", world: "koncert", keys: 7,
    melodies: [
      m([0, 0, 4, 4, 5, 5, 4], [1, 1, 1, 1, 1, 1, 2], "Звёздочка"),
      m([0, 1, 2, 0, 0, 1, 2, 0], [1, 1, 1, 1, 1, 1, 1, 1], "Братец Яков"),
    ],
  },
  {
    id: "pm10", title: "Звёздочка и берёзка", world: "koncert", keys: 7,
    melodies: [
      m([3, 3, 2, 2, 1, 1, 0], [1, 1, 1, 1, 1, 1, 2], "Звёздочка"),
      m([5, 5, 5, 5, 4, 3, 3, 2, 1], [1, 1, 1, 1, 1, 0.5, 0.5, 1, 2], "Во поле берёзка стояла"),
    ],
  },
  {
    id: "pm11", title: "Ода к радости", world: "koncert", keys: 7,
    melodies: [
      m([2, 2, 3, 4, 4, 3, 2, 1], [1, 1, 1, 1, 1, 1, 1, 1], "Ода к радости"),
      m([0, 0, 1, 2, 2, 1, 1], [1, 1, 1, 1, 1.5, 0.5, 2], "Ода к радости (продолжение)"),
    ],
  },
  {
    id: "pm12", title: "Большой концерт", world: "koncert", keys: 7,
    melodies: [
      m([3, 5, 5, 3, 2, 4, 4, 2], [1, 1, 1, 1, 1, 1, 1, 2], "Два весёлых гуся"),
      m([0, 0, 1, 2, 1, 0, 0], [1, 1, 1, 1, 1.5, 0.5, 2], "Ода к радости (финал)"),
      m([0, 0, 4, 4, 5, 5, 4], [1, 1, 1, 1, 1, 1, 2], "Звёздочка"),
    ],
  },
  {
    id: "pm13", title: "Ладушки", world: "pesenki", keys: 7,
    melodies: [
      m([2, 2, 1, 0], [1, 1, 1, 2], "Ладушки"),
      m([2, 2, 1, 0, 2, 2, 1, 0], [1, 1, 1, 1, 1, 1, 1, 2], "Ладушки (у бабушки)"),
      m([2, 2, 3, 2, 4, 3, 2], [1, 1, 1, 1, 1, 1, 2], "Петушок"),
    ],
  },
  {
    id: "pm14", title: "Каравай", world: "pesenki", keys: 7,
    melodies: [
      m([0, 0, 3, 3, 5, 5, 4], [1, 1, 1, 1, 1, 1, 2], "Каравай"),
      m([4, 4, 1, 4, 4, 2], [1, 1, 1, 1, 1, 2], "Каравай (вот такой вышины)"),
      m([2, 2, 1, 0, 1, 2, 2, 1, 0], [1, 1, 1, 1, 1, 1, 1, 1, 2], "Заинька"),
    ],
  },
  {
    id: "pm15", title: "Во саду ли", world: "pesenki", keys: 7,
    melodies: [
      m([2, 2, 1, 2, 3, 4], [1, 1, 1, 1, 1, 2], "Во саду ли, в огороде"),
      m([4, 4, 4, 3, 2, 1, 1], [1, 1, 1, 1, 1, 1, 2], "Во саду ли (девица гуляла)"),
      m([2, 2, 2, 1, 0], [1, 1, 1, 1, 2], "Ах вы, сени"),
    ],
  },
  {
    id: "pm16", title: "Барашек и кораблик", world: "pesenki", keys: 7,
    melodies: [
      m([2, 1, 0, 1, 2, 2, 2], [1, 1, 1, 1, 1, 1, 2], "У Мэри был барашек"),
      m([0, 0, 0, 1, 2], [1, 1, 0.5, 0.5, 2], "Плыви, плыви, кораблик"),
      m([2, 1, 2, 3, 4], [1, 1, 1, 1, 2], "Плыви, плыви, кораблик (дальше)"),
    ],
  },
  {
    id: "pm17", title: "Мостик и булочки", world: "pesenki", keys: 7,
    melodies: [
      m([4, 5, 4, 3, 2, 3, 4], [1, 1, 1, 1, 1, 1, 2], "Лондонский мост"),
      m([2, 1, 0, 2, 1, 0], [1, 1, 2, 1, 1, 2], "Горячие булочки"),
      m([2, 1, 1, 1, 2, 4, 4], [1, 1, 1, 1, 1, 1, 2], "У Мэри был барашек (дальше)"),
    ],
  },
  {
    id: "pm18", title: "Янки и бубенцы", world: "pesenki", keys: 7,
    melodies: [
      m([4, 0, 0, 1, 2, 0, 2, 1], [1, 1, 1, 1, 1, 1, 1, 2], "Янки Дудл"),
      m([2, 2, 2, 2, 2, 2, 2, 4, 0], [1, 1, 2, 1, 1, 2, 1, 1, 2], "Бубенцы звенят"),
      m([4, 0, 0, 0, 1, 2, 2], [1, 1, 1, 1, 1, 1, 2], "Паучок"),
    ],
  },
  {
    id: "pm19", title: "Ах вы, сени", world: "pesenki", keys: 7,
    melodies: [
      m([2, 2, 3, 4], [1, 1, 1, 2], "Ах вы, сени (новые)"),
      m([4, 4, 3, 2, 1, 0], [1, 1, 1, 1, 1, 2], "Ах вы, сени (решётчатые)"),
      m([4, 3, 2, 1, 0], [1, 1, 1, 1, 2], "Во саду ли (румяное личко)"),
    ],
  },
  {
    id: "pm20", title: "Праздничный концерт", world: "pesenki", keys: 7,
    melodies: [
      m([4, 4, 2, 3, 2, 1, 0], [1, 1, 1, 1, 1, 1, 2], "Каравай (вот такой ширины)"),
      m([4, 4, 4, 1, 2, 2, 1], [1, 1, 1, 1, 1, 1, 2], "На ферме"),
      m([0, 1, 2, 4, 4, 5, 4, 2, 0], [1, 1, 1, 1, 1, 1, 1, 1, 2], "О, Сюзанна"),
    ],
  },
  // New Year tunes. Melody only: no lyric lines. Death years checked for life+70 in Russia and Belarus.
  {
    id: "pm21", title: "Ёлочка", world: "novogodnie", keys: 7,
    melodies: [
      // Leonid Bekman, died 1939. The lyric by Raisa Kudasheva is not used.
      m([4, 2, 2, 1, 2, 0, 4], [1, 1, 1, 1, 1, 1, 2], "В лесу родилась ёлочка"),
      m([4, 2, 2, 3, 1, 4], [1, 1, 1, 1, 1, 2], "В лесу родилась ёлочка (она росла)"),
      m([4, 5, 5, 3, 3, 2, 1, 0], [1, 1, 1, 1, 1, 1, 1, 2], "В лесу родилась ёлочка (зимой и летом)"),
    ],
  },
  {
    id: "pm22", title: "Тихая ночь", world: "novogodnie", keys: 7,
    melodies: [
      // Franz Xaver Gruber, died 1863.
      m([4, 5, 4, 2], [1.5, 0.5, 1, 2], "Тихая ночь"),
      m([4, 5, 4, 2, 4, 5, 4, 2], [1.5, 0.5, 1, 1, 1.5, 0.5, 1, 2], "Тихая ночь (святая ночь)"),
      m([4, 2, 4, 3, 1, 0], [1, 1, 1, 1, 1, 2], "Тихая ночь (спи)"),
    ],
  },
  {
    id: "pm23", title: "Танненбаум", world: "novogodnie", keys: 7,
    melodies: [
      // Traditional German melody; Ernst Anschütz wrote words in 1824, died 1861.
      m([4, 0, 0, 0, 1, 2, 2, 2], [1, 1, 1, 1, 1, 1, 1, 2], "O Tannenbaum"),
      m([4, 4, 2, 5, 4, 4, 3, 3], [1, 1, 1, 1, 1, 1, 1, 2], "O Tannenbaum (летом)"),
      m([3, 3, 1, 4, 3, 3, 2, 2], [1, 1, 1, 1, 1, 1, 1, 2], "O Tannenbaum (зимой)"),
    ],
  },
  {
    id: "pm24", title: "Колядка", world: "novogodnie", keys: 7,
    melodies: [
      // Traditional Welsh melody Nos Galan, written down in the 18th century.
      m([4, 3, 2, 1, 0, 1, 2, 0], [1.5, 0.5, 1, 1, 1, 1, 1, 2], "Deck the Halls"),
      m([1, 2, 3, 1, 2, 1, 0], [1, 1, 1, 1, 1, 1, 2], "Deck the Halls (фалла)"),
      m([5, 5, 5, 5, 4, 3, 2, 1, 0], [1, 1, 1, 1, 1, 1, 1, 1, 2], "Deck the Halls (колядка)"),
    ],
  },
  // Last on purpose: easy to drop in a separate commit. Not one of the older pm1…pm20 levels.
  {
    id: "pm25", title: "Щедрик", world: "novogodnie", keys: 7,
    melodies: [
      // Mykola Leontovych, died 1921. Motif on white keys: same steps as B-flat–A–B-flat–G.
      m([3, 2, 3, 1], [1, 0.5, 0.5, 1], "Щедрик"),
      m([3, 2, 3, 1, 3, 2, 3, 1], [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 2], "Щедрик (ещё раз)"),
      m([5, 4, 5, 3], [1, 0.5, 0.5, 2], "Щедрик (выше)"),
    ],
  },
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);
