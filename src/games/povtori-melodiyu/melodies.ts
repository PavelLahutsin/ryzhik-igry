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
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);
