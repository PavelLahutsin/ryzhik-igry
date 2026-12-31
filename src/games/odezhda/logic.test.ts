import { describe, expect, it } from "vitest";
import { ITEMS, LAYER, allClothingUrls, clothingUrls, iconUrl, wearUrl } from "./items";
import { hintItem, levels } from "./levels";
import { dressed, starsFor, tryWear } from "./logic";

describe("odezhda", () => {
  it("levels are consistent with the weather", () => {
    for (const level of levels) {
      const slots = level.wear.map((id) => ITEMS[id]!.slot);
      expect(new Set(slots).size, level.id).toBe(slots.length);
      for (const id of level.wear) expect(ITEMS[id]!.weathers, `${level.id} ${id}`).toContain(level.weather);
      for (const id of level.extra) expect(ITEMS[id]!.weathers, `${level.id} ${id}`).not.toContain(level.weather);
    }
  });
  it("covers sun, rain, snow and wind", () => {
    expect(new Set(levels.map((l) => l.weather))).toEqual(new Set(["sun", "rain", "snow", "wind"]));
  });
  it("puts on only what fits", () => {
    expect(tryWear("raincoat", "rain", [])).toBe("wear");
    expect(tryWear("mittens", "sun", [])).toBe("wrong");
    expect(tryWear("hat", "snow", ["hat"])).toBe("taken");
  });
  it("knows when Ryzhik is dressed", () => {
    expect(dressed(["hat", "scarf"], ["scarf"])).toBe(false);
    expect(dressed(["hat", "scarf"], ["scarf", "hat"])).toBe(true);
  });
  it("gives stars kindly", () => {
    expect([starsFor(0).stars, starsFor(2).stars, starsFor(5).stars, starsFor(5, 2).stars]).toEqual([3, 2, 2, 1]);
  });
  it("has 40 levels with at most 8 things in the tray", () => {
    expect(levels).toHaveLength(46);
    expect(levels.slice(0, 40).map((l) => l.id)).toEqual(["o1", "o2", "o3", "o4", "o5", "o7", "o8", "o9", "o6", "o10", "o11", "o12", "o13", "o14", "o15", "o16", "o17", "o18", "o19", "o20", "o21", "o22", "o23", "o24", "o25", "o26", "o27", "o28", "o29", "o30", "o31", "o32", "o33", "o34", "o35", "o36", "o37", "o38", "o39", "o40"]);
    expect(levels.slice(40).every((l) => l.wear.length > 0 && l.wear.every((id) => ITEMS[id]))).toBe(true);
    // v23: titles differ, and no level repeats another (same things to wear and the same extras)
    expect(new Set(levels.map((l) => l.title)).size).toBe(levels.length);
    const sig = levels.map((l) => `${l.weather}|${[...l.wear].sort()}|${[...l.extra].sort()}`);
    expect(new Set(sig).size).toBe(levels.length);
    for (const level of levels) {
      expect(level.wear.length + level.extra.length, level.id).toBeLessThanOrEqual(8);
      for (const id of [...level.wear, ...level.extra]) expect(ITEMS[id], id).toBeDefined();
    }
  });
  it("hints at a thing not worn yet", () => {
    const level = levels[0]!;
    expect(hintItem(level, [level.wear[0]!])).toBe(level.wear[1]);
    expect(hintItem(level, level.wear)).toBeNull();
  });
  it("does not offer things that would change how Ryzhik stands", () => {
    for (const id of ["umbrella", "kite", "sled"]) {
      expect(ITEMS[id], id).toBeUndefined();
      for (const level of levels) {
        expect(level.wear, level.id).not.toContain(id);
        expect(level.extra, level.id).not.toContain(id);
      }
    }
    for (const level of levels) expect(level.wear.length, level.id).toBeGreaterThan(0);
  });
  it("names every picture a level needs before it can be played", () => {
    const level = levels[0]!;
    const urls = clothingUrls([...level.wear, ...level.extra]);
    expect(urls[0]).toBe(wearUrl("base"));
    for (const id of [...level.wear, ...level.extra]) {
      expect(urls).toContain(wearUrl(id));
      expect(urls).toContain(iconUrl(id));
    }
    expect(new Set(allClothingUrls()).size).toBe(1 + Object.keys(ITEMS).length * 2);
  });
  it("stacks clothes so they sit on the body, and shows each one in the tray", () => {
    expect(LAYER.feet).toBeLessThan(LAYER.body);
    expect(LAYER.body).toBeLessThan(LAYER.hands);
    expect(LAYER.hands).toBeLessThan(LAYER.neck);
    expect(LAYER.neck).toBeLessThan(LAYER.head);
    expect(LAYER.head).toBeLessThan(LAYER.eyes);
    expect(LAYER.eyes).toBeLessThan(LAYER.holds);
    expect(wearUrl("base")).not.toBe(wearUrl("hat"));
    for (const id of Object.keys(ITEMS)) {
      expect(wearUrl(id), id).toBeTruthy();
      expect(iconUrl(id), id).toBeTruthy();
      expect(iconUrl(id), id).not.toBe(wearUrl(id));
    }
  });
});
