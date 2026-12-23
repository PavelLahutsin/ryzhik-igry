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

/** One soft plate note through the shared audio graph; never throws. */
export function playNote(noteIndex: number): void {
  const key = KEYS[noteIndex];
  if (!key) return;
  try {
    audio.tone(key.freq, 0.45);
  } catch {
    // no AudioContext (or it is asleep) — the game stays playable in silence
  }
}

export const WORLDS: World[] = [
  { id: "utro", title: "Утро", color: "#ffb23f", prompt: "Первые песенки на четырёх пластинах" },
  { id: "raduga", title: "Радуга", color: "#8ecae6", prompt: "Пять пластин — мелодии длиннее" },
  { id: "koncert", title: "Концерт", color: "#9b8cf0", prompt: "Все семь нот — настоящий концерт" },
];

export type MelodyLevel = LevelInfo & { world: string; keys: number; melodies: number[][] };

/** Melodies are plate indices (0 = До), stepwise and familiar to small children. */
export const LEVELS: MelodyLevel[] = [
  { id: "pm1", title: "Первые ноты", world: "utro", keys: 4, melodies: [[0, 1], [1, 0]] },
  { id: "pm2", title: "Шаги вверх", world: "utro", keys: 4, melodies: [[1, 2], [3, 2]] },
  { id: "pm3", title: "До-Ре-Ми", world: "utro", keys: 4, melodies: [[0, 1, 2], [2, 1, 0], [1, 2, 3]] },
  { id: "pm4", title: "Песенка утра", world: "utro", keys: 4, melodies: [[3, 2, 1], [0, 2, 3], [2, 3, 2]] },
  { id: "pm5", title: "Соль-Ми-До", world: "raduga", keys: 5, melodies: [[0, 1, 2], [4, 2, 0]] },
  { id: "pm6", title: "Радужные шаги", world: "raduga", keys: 5, melodies: [[2, 3, 4], [4, 3, 2], [0, 2, 4]] },
  { id: "pm7", title: "Вверх и вниз", world: "raduga", keys: 5, melodies: [[0, 1, 2, 3], [3, 2, 1, 0]] },
  { id: "pm8", title: "Песенка радуги", world: "raduga", keys: 5, melodies: [[4, 4, 2, 0], [0, 1, 2, 4], [2, 3, 4, 3]] },
  { id: "pm9", title: "Выход на сцену", world: "koncert", keys: 7, melodies: [[0, 1, 2, 0], [4, 3, 2, 0]] },
  { id: "pm10", title: "Пёстрая мелодия", world: "koncert", keys: 7, melodies: [[5, 4, 3, 2], [0, 2, 4, 5], [6, 5, 4, 3]] },
  { id: "pm11", title: "Гамма", world: "koncert", keys: 7, melodies: [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0], [0, 2, 4, 2, 0]] },
  { id: "pm12", title: "Большой концерт", world: "koncert", keys: 7, melodies: [[6, 5, 4, 2, 0], [0, 1, 2, 4, 5], [5, 4, 3, 2, 1]] },
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);
