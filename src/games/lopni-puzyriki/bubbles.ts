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

/** A simple soap-bubble shape drawn in SVG: circle, square, star, triangle. */
export type BubbleShape = { id: string; name: string; ask: string; svg: string };

const SHAPE_SVG = {
  circle:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="currentColor"/></svg>',
  square:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="6" width="20" height="20" rx="3" fill="currentColor"/></svg>',
  star:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="m16 3.2 3.4 8.1 8.8.8-6.7 5.7 2 8.6L16 22.2 8.5 26.4l2-8.6-6.7-5.7 8.8-.8z"/></svg>',
  triangle:
    '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 4.5 28.5 27H3.5z"/></svg>',
} as const;

export const SHAPES: readonly BubbleShape[] = [
  { id: "circle", name: "кружок", ask: "кружок", svg: SHAPE_SVG.circle },
  { id: "square", name: "квадратик", ask: "квадратик", svg: SHAPE_SVG.square },
  { id: "star", name: "звёздочка", ask: "звёздочку", svg: SHAPE_SVG.star },
  { id: "triangle", name: "треугольник", ask: "треугольник", svg: SHAPE_SVG.triangle },
];

export const shapeById = (id: string): BubbleShape => SHAPES.find((s) => s.id === id) ?? SHAPES[0]!;

export const WORLDS: World[] = [
  { id: "oblachko", title: "Облачко пузырей", color: "#7ec4cf", prompt: "Лопай любые пузырики" },
  { id: "tsvet", title: "Поймай цвет", color: "#f4978e", prompt: "Лопай только нужный цвет" },
  { id: "poryadok", title: "Считай по порядку", color: "#9b8cf0", prompt: "Лопай цифры по порядку" },
  { id: "figurki", title: "Фигурки", color: "#f2a65a", prompt: "Лопай пузырики нужной формы" },
  { id: "prazdnik", title: "Праздник", color: "#6aa7c9", prompt: "Снежинки, шарики и звёздочки" },
];

export type BubbleMode = "free" | "color" | "order" | "shape";

/** Festive pieces drawn in SVG instead of soap bubbles. */
export type FestiveToy = "snowflake" | "bauble" | "star";

const TOY_SVG = {
  snowflake:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#5aa0c8" stroke-width="3.2" stroke-linecap="round"><path d="M32 6v52M10 19l44 26M10 45l44-26"/><path d="M32 14l-6-5M32 14l6-5M32 50l-6 5M32 50l6 5M16 23l-7-1M16 23l-2 7M48 41l7 1M48 41l2-7M16 41l-7 1M16 41l-2-7M48 23l7-1M48 23l2 7"/></g><circle cx="32" cy="32" r="5" fill="#fff" stroke="#5aa0c8" stroke-width="2.4"/></svg>',
  bauble:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8v8" stroke="#c9a227" stroke-width="3" stroke-linecap="round"/><rect x="26" y="14" width="12" height="7" rx="2" fill="#e0b84a"/><circle cx="32" cy="38" r="18" fill="currentColor"/><circle cx="25" cy="31" r="5" fill="#fff" opacity=".7"/></svg>',
  star:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#ffd15a" stroke="#d49212" stroke-width="2.4" stroke-linejoin="round" d="m32 6 6.4 16.2 17.4 1.4-13.3 11.2 4.1 17L32 42.6 17.4 51.8l4.1-17L8.2 23.6l17.4-1.4z"/></svg>',
} as const;

export const toySvg = (toy: FestiveToy): string => TOY_SVG[toy];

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
  /** Shapes on the field (mode "shape"). */
  shapes?: number;
  /** The shape to catch (mode "shape"). */
  targetShape?: string;
  /** Draw snowflakes, baubles or stars instead of soap bubbles. */
  toy?: FestiveToy;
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
  { id: "bp13", title: "Считай до семи", world: "poryadok", mode: "order", goal: 7, max: 7 },
  { id: "bp14", title: "Считай до восьми", world: "poryadok", mode: "order", goal: 8, max: 8 },
  { id: "bp15", title: "Лови кружок", world: "figurki", mode: "shape", goal: 4, shapes: 2, targetShape: "circle" },
  { id: "bp16", title: "Лови квадратик", world: "figurki", mode: "shape", goal: 5, shapes: 3, targetShape: "square" },
  { id: "bp17", title: "Лови звёздочку", world: "figurki", mode: "shape", goal: 5, shapes: 3, targetShape: "star" },
  { id: "bp18", title: "Лови треугольник", world: "figurki", mode: "shape", goal: 6, shapes: 4, targetShape: "triangle" },
  { id: "bp19", title: "Шесть кружков", world: "figurki", mode: "shape", goal: 6, shapes: 4, targetShape: "circle" },
  { id: "bp20", title: "Звёздочки среди фигурок", world: "figurki", mode: "shape", goal: 7, shapes: 4, targetShape: "star" },
  { id: "bp21", title: "Снежинки", world: "prazdnik", mode: "free", goal: 6, toy: "snowflake" },
  { id: "bp22", title: "Снежный хоровод", world: "prazdnik", mode: "free", goal: 8, toy: "snowflake" },
  { id: "bp23", title: "Красные шарики", world: "prazdnik", mode: "color", goal: 4, colors: 2, targetColor: "red", toy: "bauble" },
  { id: "bp24", title: "Красные шарики среди других", world: "prazdnik", mode: "color", goal: 5, colors: 3, targetColor: "red", toy: "bauble" },
  { id: "bp25", title: "Звёздочки по порядку", world: "prazdnik", mode: "order", goal: 5, max: 5, toy: "star" },
];

export const LEVEL_ID_LIST = LEVELS.map((level) => level.id);

/** One bubble on the field: its colour and, in the counting or shape worlds, its number or shape. */
export type BubbleSpec = { color: string; num?: number; shape?: string };

/** Bubbles on the field at once, and the minimum of target-colour ones. */
export const FIELD_BUBBLES = 7;
export const MIN_TARGET = 2;

/** The palette of a level: the first `colors` pastel colours (all four by default). */
export const levelColors = (level: BubbleLevel): readonly BubbleColor[] => COLORS.slice(0, level.colors ?? COLORS.length);

export const targetOf = (level: BubbleLevel): BubbleColor | undefined =>
  level.targetColor ? colorById(level.targetColor) : undefined;

/** The palette of shapes for a shape level: the first `shapes` figures. */
export const levelShapes = (level: BubbleLevel): readonly BubbleShape[] => SHAPES.slice(0, level.shapes ?? SHAPES.length);

export const targetShapeOf = (level: BubbleLevel): BubbleShape | undefined =>
  level.targetShape ? shapeById(level.targetShape) : undefined;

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
  if (level.mode === "shape") {
    const target = targetShapeOf(level)!;
    const palette = levelShapes(level);
    const specs: BubbleSpec[] = Array.from({ length: MIN_TARGET }, () => ({
      color: pick(COLORS, rand).id,
      shape: target.id,
    }));
    while (specs.length < FIELD_BUBBLES) specs.push({ color: pick(COLORS, rand).id, shape: pick(palette, rand).id });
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
  if (level.mode === "shape") {
    const target = targetShapeOf(level)!;
    const left = onScreen.filter((s) => s.shape === target.id).length;
    if (popped.shape === target.id && left < MIN_TARGET) return { color: pick(COLORS, rand).id, shape: target.id };
    return { color: pick(COLORS, rand).id, shape: pick(levelShapes(level), rand).id };
  }
  return { color: pick(COLORS, rand).id };
}

/** The task line above the field. */
export function taskText(level: BubbleLevel): string {
  if (level.toy === "bauble" && level.mode === "color") return "Лопни красный шарик!";
  if (level.mode === "color") return `Лопни ${targetOf(level)!.name}!`;
  if (level.mode === "shape") return `Лопни ${targetShapeOf(level)!.ask}!`;
  if (level.mode === "order") {
    const max = level.max ?? 3;
    const nums = Array.from({ length: Math.min(3, max) }, (_, i) => i + 1).join(", ");
    if (level.toy === "star") return `Звёздочки: ${nums}…`;
    return `Лопай по порядку: ${nums}…`;
  }
  if (level.toy === "snowflake") return "Лопай снежинки!";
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

/** A brighter festive pop from the same helpers: a short chime, no new audio files. */
export function playFestivePop(): void {
  try {
    audio.tone(659.25, 0.06);
    audio.xyloNote(783.99, 0.2);
    audio.tone(1046.5, 0.1);
  } catch {
    // no AudioContext (or it is asleep) — the game stays playable in silence
  }
}
