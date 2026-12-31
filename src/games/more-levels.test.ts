import { describe, expect, it } from "vitest";
import { LEVEL_IDS } from "./level-ids";
import { levels as odezhda } from "./odezhda/levels";
import { ITEMS } from "./odezhda/items";
import { dressed } from "./odezhda/logic";
import { levels as professii } from "./professii/data";
import { coinsNeeded } from "./professii/logic";
import { curriculum, pictures } from "./risovalka/pictures";
import { loadPicture } from "./risovalka/load";
import { levelOpen } from "../shared/progress";

/** Old play/<n> routes keep the level they had on main. New ids are only appended. */
const MAIN_TAIL = {
  odezhda: "o40",
  professii: "dom-komnata",
  risovalka: "r172",
} as const;

describe("extra levels stay after the old play routes", () => {
  it("keeps every old odezhda, professii and risovalka index", () => {
    for (const [game, last] of Object.entries(MAIN_TAIL)) {
      const ids = LEVEL_IDS[game]!;
      const at = ids.indexOf(last);
      expect(at, game).toBeGreaterThan(0);
      expect(ids.slice(at + 1).length, game).toBe(6);
    }
    expect(odezhda.map((l) => l.id)).toEqual([...LEVEL_IDS.odezhda!]);
    expect(professii.map((l) => l.id)).toEqual([...LEVEL_IDS.professii!]);
    expect(pictures.map((p) => p.id)).toEqual([...LEVEL_IDS.risovalka!]);
  });

  it("lets each new odezhda level be finished by wearing the listed things", () => {
    for (const level of odezhda.slice(40)) {
      expect(dressed(level.wear, []), level.id).toBe(false);
      expect(dressed(level.wear, level.wear), level.id).toBe(true);
      for (const id of level.wear) expect(ITEMS[id]!.weathers, `${level.id} ${id}`).toContain(level.weather);
    }
  });

  it("lets each new shop level be paid with one coin per thing", () => {
    const extra = professii.filter((l) => l.id.startsWith("magazin-") && Number(l.id.slice(8)) >= 9);
    expect(extra).toHaveLength(6);
    for (const level of extra) {
      if (level.kind !== "shop") throw new Error(level.id);
      expect(level.list.every((line) => level.shelf.includes(line.id)), level.id).toBe(true);
      expect(coinsNeeded(level.list), level.id).toBe(level.list.reduce((sum, line) => sum + line.n, 0));
    }
  });

  it("does not lock an already open Корзинка when the new pictures arrive", () => {
    const basket = curriculum.findIndex((picture) => picture.id === "r119");
    expect(basket).toBeGreaterThan(0);
    const won = curriculum.slice(0, basket).map((picture) => picture.id);
    expect(levelOpen(curriculum, "r119", won)).toBe(true);
    expect(curriculum.findIndex((picture) => picture.id === "r173")).toBeGreaterThan(basket);
    expect(pictures.findIndex((picture) => picture.id === "r119")).toBe(118);
  });

  it("gives each new tracing picture lines that can be finished", async () => {
    for (const id of ["r173", "r174", "r175", "r176", "r177", "r178"]) {
      const picture = await loadPicture(id);
      expect(picture.strokes.length, id).toBe(6);
      expect(picture.fill.length, id).toBeGreaterThan(10);
      expect(picture.done.endsWith("!"), id).toBe(true);
    }
  });
});
