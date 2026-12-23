/**
 * «Тени»: разбиение картинок на пакеты. Полный barrel SHAPES содержит все
 * картинки шести пакетов без пропусков и дублей; карта SHAPE_GROUP покрывает
 * каждый id; загрузчик тянет только нужные уровню пакеты (не все шесть),
 * кэширует их и не кэширует ошибку («Ещё раз» оживает); реестр безопасно
 * отдаёт undefined для незагруженной картинки, а thing() берёт предметы из
 * OBJECTS без всяких пакетов.
 */
import { describe, expect, it, vi } from "vitest";
import { ANIMALS } from "./shapes-animals";
import { TOYS } from "./shapes-toys";
import { FOOD } from "./shapes-food";
import { TRANSPORT } from "./shapes-transport";
import { HOME } from "./shapes-home";
import { NATURE } from "./shapes-nature";
import { SHAPES } from "./shapes";
import { SHAPE_GROUP } from "./shape-meta";
import type { Shape, ShapeGroup } from "./shapes-lib";

const PACKS: Record<ShapeGroup, { export: string; rec: Record<string, Shape> }> = {
  animals: { export: "ANIMALS", rec: ANIMALS },
  toys: { export: "TOYS", rec: TOYS },
  food: { export: "FOOD", rec: FOOD },
  transport: { export: "TRANSPORT", rec: TRANSPORT },
  home: { export: "HOME", rec: HOME },
  nature: { export: "NATURE", rec: NATURE },
};
const GROUPS = Object.keys(PACKS) as ShapeGroup[];

describe("teni: barrel SHAPES полон и без дублей", () => {
  it("каждая картинка каждого пакета есть в SHAPES, ключи не потеряны", () => {
    for (const g of GROUPS) {
      for (const id of Object.keys(PACKS[g].rec)) {
        expect(SHAPES[id], `${g}:${id}`).toBeTruthy();
        expect(SHAPES[id]!.svg, `${g}:${id}`).toBe(PACKS[g].rec[id]!.svg);
      }
    }
  });

  it("пакеты не пересекаются ключами, и SHAPES — ровно их объединение", () => {
    const seen = new Map<string, ShapeGroup>();
    let total = 0;
    for (const g of GROUPS) {
      for (const id of Object.keys(PACKS[g].rec)) {
        expect(seen.has(id), `дубль ${id} (${seen.get(id)} и ${g})`).toBe(false);
        seen.set(id, g);
        total++;
      }
    }
    expect(Object.keys(SHAPES).length).toBe(total);
    expect(Object.keys(SHAPES).sort()).toEqual([...seen.keys()].sort());
  });

  it("SHAPE_GROUP покрывает каждый id пакета верной группой и ничего лишнего", () => {
    for (const g of GROUPS) {
      for (const id of Object.keys(PACKS[g].rec)) {
        expect(SHAPE_GROUP[id], `${g}:${id}`).toBe(g);
      }
    }
    for (const [id, g] of Object.entries(SHAPE_GROUP)) {
      expect(PACKS[g].rec[id], `${id} -> ${g}`).toBeTruthy();
    }
  });
});

/** Свежий загрузчик + реестр с посчитанными обращениями к пакетам. */
async function freshLoader(override?: Partial<Record<ShapeGroup, () => Record<string, Shape>>>) {
  vi.resetModules();
  const calls: Record<string, number> = {};
  for (const g of GROUPS) {
    vi.doMock(`./shapes-${g}`, () => {
      calls[g] = (calls[g] ?? 0) + 1;
      const rec = override?.[g] ? override[g]!() : PACKS[g].rec;
      return { [PACKS[g].export]: rec };
    });
  }
  const loader = await import("./shape-loader");
  const registry = await import("./shape-registry");
  return { loader, registry, calls };
}

describe("teni: загрузчик тянет только нужные пакеты", () => {
  it("уровень только с животными тянет один пакет animals, не все шесть", async () => {
    const { loader, calls } = await freshLoader();
    await loader.loadShapesFor(["cat", "dog", "elephant"]);
    expect(calls.animals).toBe(1);
    for (const g of GROUPS.filter((x) => x !== "animals")) expect(calls[g] ?? 0, g).toBe(0);
  });

  it("смешанный уровень тянет ровно свои пакеты", async () => {
    const { loader, calls } = await freshLoader();
    // teddy/toys, cake3/food, bus/transport, key/home, fir/nature — без animals.
    await loader.loadShapesFor(["teddy", "cake3", "bus", "key", "fir"]);
    expect(calls.toys).toBe(1);
    expect(calls.food).toBe(1);
    expect(calls.transport).toBe(1);
    expect(calls.home).toBe(1);
    expect(calls.nature).toBe(1);
    expect(calls.animals ?? 0).toBe(0);
  });

  it("герои и предметы OBJECTS не тянут ни одного пакета; @s берёт базовый id", async () => {
    const { loader, calls } = await freshLoader();
    await loader.loadShapesFor(["char:ryzhik", "apple", "ball@s", "star"]);
    expect(Object.values(calls).reduce((a, b) => a + b, 0)).toBe(0);
  });

  it("повторный запрос не грузит пакет заново (кэш сессии)", async () => {
    const { loader, calls } = await freshLoader();
    await loader.loadShapesFor(["cat"]);
    await loader.loadShapesFor(["cat", "dog"]);
    await loader.loadShapesFor(["frog"]);
    expect(calls.animals).toBe(1);
  });

  it("ошибка пакета не кэшируется: «Ещё раз» грузит заново и регистрирует", async () => {
    let n = 0;
    const { loader, registry } = await freshLoader({
      animals: () => {
        n++;
        if (n === 1) throw new Error("offline");
        return ANIMALS;
      },
    });
    await expect(loader.loadShapesFor(["cat"])).rejects.toThrow();
    expect(registry.getShape("cat")).toBeUndefined();
    await expect(loader.loadShapesFor(["cat"])).resolves.toBeUndefined();
    expect(registry.getShape("cat")).toBeTruthy();
    expect(n).toBe(2);
  });
});

describe("teni: реестр и thing() без загруженных пакетов", () => {
  it("getShape отдаёт undefined для незагруженной картинки (не бросает)", async () => {
    vi.resetModules();
    const registry = await import("./shape-registry");
    expect(registry.getShape("cat")).toBeUndefined();
    expect(registry.getShape("несуществующая")).toBeUndefined();
    registry.registerShapes({ cat: ANIMALS.cat! });
    expect(registry.getShape("cat")).toBeTruthy();
  });

  it("thing() берёт предмет из OBJECTS без пакетов, а незагруженный пакетный id ещё не доступен", async () => {
    vi.resetModules();
    const { thing } = await import("./levels");
    const apple = thing("apple");
    expect(apple.kind).toBe("svg");
    expect(apple.name.length).toBeGreaterThan(2);
    expect(() => thing("cat")).toThrow();
  });
});
