import { describe, expect, it } from "vitest";
import { getShape } from "../teni/shape-registry";
import { levels, objOf } from "./levels";
import { STORY, THING_NAMES, thingArt } from "./things";

/**
 * Cold start: «Разложи по корзинкам» resolves every thing on the table and on
 * a basket label from the bundled painted art, before any «Тени» pack loads.
 * This file never imports the shapes barrel, so the registry stays empty.
 */
describe("sortirovka things resolve cold (no SHAPES loaded)", () => {
  it("the shape registry is empty before any pack loads", () => {
    expect(getShape("hat")).toBeUndefined();
    expect(getShape("teapot")).toBeUndefined();
  });

  it("thingArt gives a non-empty painted <img> and a name for every level thing and label", () => {
    const ids = new Set<string>();
    for (const l of levels) {
      for (const b of l.baskets) {
        for (const item of b.items) ids.add(objOf(item));
        if (b.label) ids.add(b.label);
      }
    }
    expect(ids.size).toBeGreaterThan(10);
    for (const id of ids) {
      const a = thingArt(id);
      expect(a.svg, id).toMatch(/^<img /);
      expect(a.svg, id).toContain('src="');
      expect(a.name.length, id).toBeGreaterThan(1);
      expect(a.name, id).toMatch(/[А-Яа-яЁё]/);
    }
  });

  it("the story things (Собираемся) all have a picture and a name", () => {
    for (const id of Object.keys(STORY)) {
      const a = thingArt(id);
      expect(a.svg, id).toMatch(/^<img /);
      expect(a.name.length, id).toBeGreaterThan(1);
    }
  });

  it("«Тени» things keep their Russian names from THING_NAMES while cold", () => {
    for (const [id, name] of Object.entries(THING_NAMES)) {
      expect(thingArt(id).name, id).toBe(name);
    }
  });
});
