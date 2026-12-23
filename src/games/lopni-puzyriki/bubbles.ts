import { audio } from "../../shared/audio";
import { shuffle } from "../../shared/rng";
import type { LevelInfo, World } from "../../shared/levelgame";

/**
 * A pastel soap colour. Besides the hue each colour has its own little mark
 * (♥ ● ★ ▲), so a toddler can tell them apart even without naming colours.
 */
export type BubbleColor = { id: string; name: string; mark: string; color: string; soft: string };

export const COLORS: readonly BubbleColor[] = [
  { id: "red", name: "красный", mark: "♥", color: "#f4978e", soft: "#fdd3cc" },
  { id: "blue", name: "синий", mark: "●", color: "#8ecae6", soft: "#d3ecf7" },
  { id: "yellow", name: "жёлтый", mark: "★", color: "#ffd97d", soft: "#ffedc2" },
  { id: "green", name: "зелёный", mark: "▲", color: "#9fd8a0", soft: "#d8f0d8" },
];

export const colorById = (id: string): BubbleColor => COLORS.find((c) => c.id === id) ?? COLORS[0]!;

export const WORLDS: World[] = [
  { id: "oblachko", title: "Облачко пузырей", color: "#7ec4cf", prompt: "Лопай любые пузырики" },
  { id: "tsvet", title: "Поймай цвет", color: "#f4978e", prompt: "Лопай только нужный цвет" },
  { id: "poryadok", title: "Считай по порядку", color: "#9b8cf0", prompt: "Лопай цифры по порядку" },
];

export type BubbleMode = "free" | "color" | "order";

export type BubbleLevel = LevelInfo & {
  world: string;
  mode: BubbleMode;
  /** How many bubbles to pop for the win. */
  goal: number;
  /** Colours on the field (mode "color"). */
  colors?: number;
  /** Numbers 1…max (mode "order"). */
  max?: number;
  /** The colour to catch (mode "color"). */
  targetColor?: string;
};

export const LEVELS: BubbleLevel[] = [
  { id: "bp1", title: "Первые пузырики", world: "oblachko", mode: "free", goal: 5 },
  { id: "bp2", title: "Ещё пузырики", world: "oblachko", mode: "free", goal: 7 },
  { id: "bp3", title: "Пузырный дождик", world: "oblachko", mode: "free", goal: 9 },
  { id: "bp4", title: "Большое облачко", world: "oblachko", mode: "free", goal: 12 },
  { id: "bp5", title: "Лови красный", world: "tsvet", mode: "color", goal: 4, colors: 2, targetColor: "red" },
  { id: "bp6", title: "Лови синий", world: "tsvet", mode: "color", goal: 5, colors: 3, targetColor: "blue" },
  { id: "bp7", title: "Лови жёлтый", world: "tsvet", mode: "color", goal: 5, colors: 4, targetColor: "yellow" },
  { id: "bp8", title: "Лови зелёный", world: "tsvet", mode: "color", goal: 6, colors: 4, targetColor: "green" },
  { id: "bp9", title: "Раз, два, три", world: "poryadok", mode: "order", goal: 3, max: 3 },
  { id: "bp10", title: "Считай до четырёх", world: "poryadok", mode: "order", goal: 4, max: 4 },
  { id: "bp11", title: "Считай до пяти", world: "poryadok", mode: "order", goal: 5, max: 5 },
  { id: "bp12", title: "Считай до шести", world: "poryadok", mode: "order", goal: 6, max: 6 },
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);

/** One bubble on the field: its colour and, in the counting world, its number. */
export type BubbleSpec = { color: string; num?: number };

/** Bubbles on the field at once, and the minimum of target-colour ones. */
export const FIELD_BUBBLES = 7;
export const MIN_TARGET = 2;

/** The palette of a level: the first `colors` pastel colours (all four by default). */
export const levelColors = (level: BubbleLevel): readonly BubbleColor[] => COLORS.slice(0, level.colors ?? COLORS.length);

export const targetOf = (level: BubbleLevel): BubbleColor | undefined =>
  level.targetColor ? colorById(level.targetColor) : undefined;

const pick = <T>(list: readonly T[], rand: () => number): T => list[Math.floor(rand() * list.length)]!;

/**
 * The starting field. In "color" there are always at least MIN_TARGET bubbles
 * of the target colour; in "order" exactly the bubbles 1…max, no duplicates.
 */
export function startLayout(level: BubbleLevel, rand: () => number = Math.random): BubbleSpec[] {
  if (level.mode === "order") {
    const max = level.max ?? 3;
    return Array.from({ length: max }, (_, i) => ({ color: COLORS[i % COLORS.length]!.id, num: i + 1 }));
  }
  if (level.mode === "color") {
    const target = targetOf(level)!;
    const palette = levelColors(level);
    const specs: BubbleSpec[] = Array.from({ length: MIN_TARGET }, () => ({ color: target.id }));
    while (specs.length < FIELD_BUBBLES) specs.push({ color: pick(palette, rand).id });
    return shuffle(specs, rand);
  }
  return Array.from({ length: FIELD_BUBBLES }, () => ({ color: pick(COLORS, rand).id }));
}

/**
 * What floats up instead of a popped bubble (`onScreen` is what remains).
 * A popped target is replaced by a target whenever fewer than MIN_TARGET
 * would stay, so the level can always be finished. Counting bubbles never
 * come back: each number is popped exactly once.
 */
export function respawn(
  level: BubbleLevel,
  popped: BubbleSpec,
  onScreen: readonly BubbleSpec[],
  rand: () => number = Math.random,
): BubbleSpec | null {
  if (level.mode === "order") return null;
  if (level.mode === "color") {
    const target = targetOf(level)!;
    const left = onScreen.filter((s) => s.color === target.id).length;
    if (popped.color === target.id && left < MIN_TARGET) return { color: target.id };
    return { color: pick(levelColors(level), rand).id };
  }
  return { color: pick(COLORS, rand).id };
}

/** The task line above the field. */
export function taskText(level: BubbleLevel): string {
  if (level.mode === "color") return `Лопни ${targetOf(level)!.name}!`;
  if (level.mode === "order") {
    const max = level.max ?? 3;
    const nums = Array.from({ length: Math.min(3, max) }, (_, i) => i + 1).join(", ");
    return `Лопай по порядку: ${nums}…`;
  }
  return "Лопай пузырики!";
}

/** The task after a counting bubble was popped. */
export const nextTask = (n: number): string => `Теперь лопни ${n}!`;

/** A soft soap-bubble pop: two rising notes through the shared audio graph; never throws. */
export function playPop(): void {
  try {
    audio.tone(523.25, 0.08);
    audio.tone(783.99, 0.16);
  } catch {
    // no AudioContext (or it is asleep) — the game stays playable in silence
  }
}
