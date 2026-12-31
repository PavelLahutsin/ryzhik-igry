import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({ audio: { tone: vi.fn(), xyloNote: vi.fn() } }));

import { audio } from "../../shared/audio";
import { createRng } from "../../shared/rng";
import { LEVEL_IDS } from "../level-ids";
import {
  COLORS,
  FIELD_BUBBLES,
  LEVELS,
  LEVEL_ID_LIST,
  MIN_TARGET,
  SHAPES,
  WORLDS,
  colorById,
  levelColors,
  levelShapes,
  nextTask,
  playFestivePop,
  playPop,
  respawn,
  toySvg,
  shapeById,
  startLayout,
  targetOf,
  targetShapeOf,
  taskText,
  type BubbleLevel,
} from "./bubbles";

const byId = (id: string): BubbleLevel => LEVELS.find((l) => l.id === id)!;
const seeds = Array.from({ length: 25 }, (_, i) => i + 1);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(audio.tone).mockReset();
  vi.mocked(audio.xyloNote).mockReset();
});

describe("уровни и миры", () => {
  it("ровно 25 уровней bp1…bp25 по порядку; списки id совпадают с level-ids", () => {
    const expected = Array.from({ length: 25 }, (_, i) => `bp${i + 1}`);
    expect(LEVELS.map((l) => l.id)).toEqual(expected);
    expect(LEVEL_ID_LIST).toEqual(expected);
    expect(LEVEL_IDS["lopni-puzyriki"]).toEqual(expected);
    expect(new Set(expected).size).toBe(expected.length);
    for (const [game, ids] of Object.entries(LEVEL_IDS)) {
      if (game === "lopni-puzyriki") continue;
      expect(ids.filter((id) => id.startsWith("bp"))).toEqual([]);
    }
  });

  it("ранние уровни bp1…bp12 стоят на прежних местах", () => {
    expect(LEVELS.slice(0, 12).map((l) => l.id)).toEqual(Array.from({ length: 12 }, (_, i) => `bp${i + 1}`));
  });

  it("5 миров: первые три по 4 уровня, счёт продолжается, фигурки, затем праздник", () => {
    expect(WORLDS.map((w) => w.id)).toEqual(["oblachko", "tsvet", "poryadok", "figurki", "prazdnik"]);
    const worldIds = new Set(WORLDS.map((w) => w.id));
    for (const level of LEVELS) expect(worldIds.has(level.world)).toBe(true);
    expect(LEVELS.filter((l) => l.world === "oblachko")).toHaveLength(4);
    expect(LEVELS.filter((l) => l.world === "tsvet")).toHaveLength(4);
    expect(LEVELS.filter((l) => l.world === "poryadok").map((l) => l.id)).toEqual(["bp9", "bp10", "bp11", "bp12", "bp13", "bp14"]);
    expect(LEVELS.filter((l) => l.world === "figurki").map((l) => l.id)).toEqual(["bp15", "bp16", "bp17", "bp18", "bp19", "bp20"]);
    expect(LEVELS.filter((l) => l.world === "prazdnik").map((l) => l.id)).toEqual(["bp21", "bp22", "bp23", "bp24", "bp25"]);
  });

  it("режимы: bp1–bp4 free, bp5–bp8 color, bp9–bp14 order, bp15–bp20 shape, праздник в конце", () => {
    expect(LEVELS.slice(0, 4).map((l) => l.mode)).toEqual(["free", "free", "free", "free"]);
    expect(LEVELS.slice(4, 8).map((l) => l.mode)).toEqual(["color", "color", "color", "color"]);
    expect(LEVELS.slice(8, 14).map((l) => l.mode)).toEqual(["order", "order", "order", "order", "order", "order"]);
    expect(LEVELS.slice(14, 20).map((l) => l.mode)).toEqual(["shape", "shape", "shape", "shape", "shape", "shape"]);
    expect(LEVELS.slice(20).map((l) => l.mode)).toEqual(["free", "free", "color", "color", "order"]);
    expect(LEVELS.slice(20).map((l) => l.toy)).toEqual(["snowflake", "snowflake", "bauble", "bauble", "star"]);
    for (const level of LEVELS.slice(0, 20)) expect(level.toy).toBeUndefined();
  });

  it("праздник: мягкая лесенка, без таймера, картинки нарисованы в SVG", () => {
    expect(byId("bp21").goal).toBe(6);
    expect(byId("bp22").goal).toBe(8);
    expect(byId("bp23")).toMatchObject({ goal: 4, colors: 2, targetColor: "red" });
    expect(byId("bp24")).toMatchObject({ goal: 5, colors: 3, targetColor: "red" });
    expect(byId("bp25")).toMatchObject({ goal: 5, max: 5 });
    for (const level of LEVELS.slice(20)) expect(level).not.toHaveProperty("timer");
    expect(toySvg("snowflake")).toMatch(/^<svg /);
    expect(toySvg("bauble")).toMatch(/^<svg /);
    expect(toySvg("star")).toMatch(/^<svg /);
  });

  it("цели свободного мира: 5, 7, 9, 12", () => {
    expect(LEVELS.slice(0, 4).map((l) => l.goal)).toEqual([5, 7, 9, 12]);
  });

  it("цветной мир: 2/3/4/4 цвета, цели 4/5/5/6, targetColor есть в палитре уровня", () => {
    expect(LEVELS.slice(4, 8).map((l) => l.colors)).toEqual([2, 3, 4, 4]);
    expect(LEVELS.slice(4, 8).map((l) => l.goal)).toEqual([4, 5, 5, 6]);
    for (const level of LEVELS.slice(4, 8)) {
      const palette = levelColors(level).map((c) => c.id);
      expect(palette).toContain(level.targetColor);
      expect(targetOf(level)!.id).toBe(level.targetColor);
    }
  });

  it("счётный мир: max 3, 4, 5, 6 и goal равен max", () => {
    expect(LEVELS.slice(8, 12).map((l) => l.max)).toEqual([3, 4, 5, 6]);
    for (const level of LEVELS.slice(8, 12)) expect(level.goal).toBe(level.max);
  });

  it("новые счётные уровни: max 7 и 8, goal равен max, без таймера", () => {
    expect(LEVELS.slice(12, 14).map((l) => l.max)).toEqual([7, 8]);
    for (const level of LEVELS.slice(12, 14)) {
      expect(level.goal).toBe(level.max);
      expect(level).not.toHaveProperty("timer");
    }
  });

  it("мир фигурок: цели растут мягко, targetShape есть в палитре уровня", () => {
    expect(LEVELS.slice(14, 20).map((l) => l.shapes)).toEqual([2, 3, 3, 4, 4, 4]);
    expect(LEVELS.slice(14, 20).map((l) => l.goal)).toEqual([4, 5, 5, 6, 6, 7]);
    for (const level of LEVELS.slice(14, 20)) {
      const palette = levelShapes(level).map((s) => s.id);
      expect(palette).toContain(level.targetShape);
      expect(targetShapeOf(level)!.id).toBe(level.targetShape);
    }
  });
});

describe("цвета", () => {
  it("4 цвета с уникальными id, названиями и значками; названия со строчной буквы", () => {
    expect(COLORS).toHaveLength(4);
    expect(COLORS.map((c) => c.id)).toEqual(["red", "blue", "yellow", "green"]);
    expect(COLORS.map((c) => c.name)).toEqual(["красный", "синий", "жёлтый", "зелёный"]);
    expect(COLORS.map((c) => c.mark)).toEqual(["♥", "●", "★", "▲"]);
    expect(new Set(COLORS.map((c) => c.id)).size).toBe(4);
    expect(new Set(COLORS.map((c) => c.name)).size).toBe(4);
    expect(new Set(COLORS.map((c) => c.mark)).size).toBe(4);
    for (const c of COLORS) expect(c.name).toBe(c.name.toLowerCase());
  });

  it("colorById находит каждый цвет и возвращает первый для неизвестного id", () => {
    for (const c of COLORS) expect(colorById(c.id)).toBe(c);
    expect(colorById("net-takogo")).toBe(COLORS[0]);
  });
});

describe("фигурки", () => {
  it("4 фигурки с уникальными id, названиями и SVG", () => {
    expect(SHAPES).toHaveLength(4);
    expect(SHAPES.map((s) => s.id)).toEqual(["circle", "square", "star", "triangle"]);
    expect(SHAPES.map((s) => s.ask)).toEqual(["кружок", "квадратик", "звёздочку", "треугольник"]);
    expect(new Set(SHAPES.map((s) => s.id)).size).toBe(4);
    for (const s of SHAPES) {
      expect(s.svg).toMatch(/^<svg /);
      expect(s.name).toBe(s.name.toLowerCase());
    }
  });

  it("shapeById находит каждую фигурку и возвращает первую для неизвестного id", () => {
    for (const s of SHAPES) expect(shapeById(s.id)).toBe(s);
    expect(shapeById("net-takogo")).toBe(SHAPES[0]);
  });
});

describe("startLayout", () => {
  it.each(seeds)("color: при seed %i ровно FIELD_BUBBLES пузырей, не меньше MIN_TARGET целевых, только палитра уровня", (seed) => {
    for (const level of LEVELS.slice(4, 8)) {
      const rand = createRng(seed);
      const specs = startLayout(level, rand);
      expect(specs).toHaveLength(FIELD_BUBBLES);
      const palette = new Set(levelColors(level).map((c) => c.id));
      for (const spec of specs) expect(palette.has(spec.color)).toBe(true);
      const targets = specs.filter((s) => s.color === level.targetColor).length;
      expect(targets).toBeGreaterThanOrEqual(MIN_TARGET);
    }
  });

  it.each(seeds)("order: при seed %i ровно номера 1…max без повторов", (seed) => {
    for (const level of LEVELS.filter((l) => l.mode === "order")) {
      const specs = startLayout(level, createRng(seed));
      expect(specs.map((s) => s.num)).toEqual(Array.from({ length: level.max! }, (_, i) => i + 1));
      expect(new Set(specs.map((s) => s.num)).size).toBe(level.max);
    }
  });

  it.each(seeds)("shape: при seed %i ровно FIELD_BUBBLES пузырей, не меньше MIN_TARGET целевых фигурок", (seed) => {
    for (const level of LEVELS.filter((l) => l.mode === "shape")) {
      const rand = createRng(seed);
      const specs = startLayout(level, rand);
      expect(specs).toHaveLength(FIELD_BUBBLES);
      const palette = new Set(levelShapes(level).map((s) => s.id));
      for (const spec of specs) {
        expect(palette.has(spec.shape!)).toBe(true);
        expect(COLORS.some((c) => c.id === spec.color)).toBe(true);
      }
      expect(specs.filter((s) => s.shape === level.targetShape).length).toBeGreaterThanOrEqual(MIN_TARGET);
    }
  });

  it.each(seeds)("free: при seed %i ровно FIELD_BUBBLES пузырей из известных цветов", (seed) => {
    const known = new Set(COLORS.map((c) => c.id));
    for (const level of LEVELS.slice(0, 4)) {
      const specs = startLayout(level, createRng(seed));
      expect(specs).toHaveLength(FIELD_BUBBLES);
      for (const spec of specs) expect(known.has(spec.color)).toBe(true);
    }
  });
});

describe("respawn", () => {
  it("order: всегда null — счётные пузыри не возвращаются", () => {
    for (const level of LEVELS.filter((l) => l.mode === "order")) {
      expect(respawn(level, { color: "red", num: 1 }, [], createRng(1))).toBeNull();
      expect(respawn(level, { color: "blue", num: 2 }, [{ color: "red", num: 3 }], createRng(9))).toBeNull();
    }
  });

  it.each(seeds)("color: после лопанья целевого с остатком меньше MIN_TARGET возвращается целевой цвет (seed %i)", (seed) => {
    for (const level of LEVELS.slice(4, 8)) {
      // На экране остался один целевой пузырь — меньше MIN_TARGET.
      const onScreen = [{ color: level.targetColor! }];
      const spec = respawn(level, { color: level.targetColor! }, onScreen, createRng(seed));
      expect(spec).toEqual({ color: level.targetColor });
    }
  });

  it("color: при достаточном остатке замена — любой цвет палитры уровня", () => {
    const level = byId("bp5");
    const onScreen = [{ color: "red" }, { color: "red" }, { color: "blue" }];
    const palette = new Set(levelColors(level).map((c) => c.id));
    for (const seed of seeds) {
      const spec = respawn(level, { color: "red" }, onScreen, createRng(seed));
      expect(spec).not.toBeNull();
      expect(palette.has(spec!.color)).toBe(true);
    }
  });

  it.each(seeds)("free: всегда возвращается пузырь известного цвета (seed %i)", (seed) => {
    const known = new Set(COLORS.map((c) => c.id));
    for (const level of LEVELS.slice(0, 4)) {
      const spec = respawn(level, { color: "red" }, [], createRng(seed));
      expect(spec).not.toBeNull();
      expect(known.has(spec!.color)).toBe(true);
    }
  });

  it("инвариант: цветной уровень всегда можно закончить — целевые пузыри не кончаются", () => {
    for (const level of LEVELS.slice(4, 8)) {
      for (const seed of seeds.slice(0, 10)) {
        const rand = createRng(seed);
        const field = startLayout(level, rand);
        for (let step = 0; step < level.goal; step++) {
          const i = field.findIndex((s) => s.color === level.targetColor);
          expect(i).toBeGreaterThanOrEqual(0);
          const [popped] = field.splice(i, 1);
          const spec = respawn(level, popped!, field, rand);
          expect(spec).not.toBeNull();
          field.push(spec!);
          expect(field).toHaveLength(FIELD_BUBBLES);
        }
      }
    }
  });

  it.each(seeds)("shape: после лопанья целевой фигурки с остатком меньше MIN_TARGET возвращается целевая (seed %i)", (seed) => {
    for (const level of LEVELS.filter((l) => l.mode === "shape")) {
      const onScreen = [{ color: "blue", shape: level.targetShape! }];
      const spec = respawn(level, { color: "red", shape: level.targetShape! }, onScreen, createRng(seed));
      expect(spec?.shape).toBe(level.targetShape);
    }
  });

  it("инвариант: уровень с фигурками всегда можно закончить — целевые фигурки не кончаются", () => {
    for (const level of LEVELS.filter((l) => l.mode === "shape")) {
      for (const seed of seeds.slice(0, 10)) {
        const rand = createRng(seed);
        const field = startLayout(level, rand);
        for (let step = 0; step < level.goal; step++) {
          const i = field.findIndex((s) => s.shape === level.targetShape);
          expect(i).toBeGreaterThanOrEqual(0);
          const [popped] = field.splice(i, 1);
          const spec = respawn(level, popped!, field, rand);
          expect(spec).not.toBeNull();
          field.push(spec!);
          expect(field).toHaveLength(FIELD_BUBBLES);
        }
      }
    }
  });
});

describe("тексты задания", () => {
  it("color: «Лопни <цвет>!» для каждого уровня", () => {
    expect(taskText(byId("bp5"))).toBe("Лопни красный!");
    expect(taskText(byId("bp6"))).toBe("Лопни синий!");
    expect(taskText(byId("bp7"))).toBe("Лопни жёлтый!");
    expect(taskText(byId("bp8"))).toBe("Лопни зелёный!");
  });

  it("free: «Лопай пузырики!», order: порядок с многоточием", () => {
    for (const level of LEVELS.slice(0, 4)) expect(taskText(level)).toBe("Лопай пузырики!");
    expect(taskText(byId("bp9"))).toBe("Лопай по порядку: 1, 2, 3…");
    expect(taskText(byId("bp12"))).toBe("Лопай по порядку: 1, 2, 3…");
    expect(taskText(byId("bp13"))).toBe("Лопай по порядку: 1, 2, 3…");
  });

  it("shape: «Лопни <фигурка>!» для каждого уровня фигурок", () => {
    expect(taskText(byId("bp15"))).toBe("Лопни кружок!");
    expect(taskText(byId("bp16"))).toBe("Лопни квадратик!");
    expect(taskText(byId("bp17"))).toBe("Лопни звёздочку!");
    expect(taskText(byId("bp18"))).toBe("Лопни треугольник!");
    expect(taskText(byId("bp20"))).toBe("Лопни звёздочку!");
  });

  it("праздник: свои короткие задания", () => {
    expect(taskText(byId("bp21"))).toBe("Лопай снежинки!");
    expect(taskText(byId("bp23"))).toBe("Лопни красный шарик!");
    expect(taskText(byId("bp25"))).toBe("Звёздочки: 1, 2, 3…");
  });

  it("nextTask называет следующий номер", () => {
    expect(nextTask(3)).toBe("Теперь лопни 3!");
    expect(nextTask(6)).toBe("Теперь лопни 6!");
  });
});

describe("playPop", () => {
  it("звучит двумя мягкими нотами", () => {
    playPop();
    expect(vi.mocked(audio.tone).mock.calls).toEqual([
      [523.25, 0.08],
      [783.99, 0.16],
    ]);
  });

  it("не бросает ошибку, если звук недоступен (tone падает)", () => {
    vi.mocked(audio.tone).mockImplementation(() => {
      throw new Error("нет AudioContext");
    });
    expect(() => playPop()).not.toThrow();
  });
});

describe("playFestivePop", () => {
  it("звучит нотами и пластиной из общих помощников", () => {
    playFestivePop();
    expect(vi.mocked(audio.tone).mock.calls).toEqual([
      [659.25, 0.06],
      [1046.5, 0.1],
    ]);
    expect(audio.xyloNote).toHaveBeenCalledWith(783.99, 0.2);
  });

  it("не бросает ошибку, если звук недоступен", () => {
    vi.mocked(audio.xyloNote).mockImplementation(() => {
      throw new Error("нет AudioContext");
    });
    expect(() => playFestivePop()).not.toThrow();
  });
});
