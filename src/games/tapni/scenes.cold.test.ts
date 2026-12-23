import { describe, expect, it } from "vitest";
import { getShape } from "../teni/shape-registry";
import { SCENES, SHAPE_NAMES, TOYS } from "./scenes";

/**
 * Cold start: «Мир звуков» builds every scene from the bundled painted art and
 * the local SHAPE_NAMES map, not from the loaded «Тени» packs. This file never
 * imports the shapes barrel, so the registry stays empty while we check.
 */
describe("tapni scenes resolve cold (no SHAPES loaded)", () => {
  it("the shape registry is empty before any pack loads", () => {
    expect(getShape("dog")).toBeUndefined();
    expect(getShape("teapot")).toBeUndefined();
  });

  it("every scene icon and every spot shows a non-empty painted <img> and a name", () => {
    for (const s of SCENES) {
      expect(s.icon, s.id).toMatch(/^<img /);
      for (const p of s.spots) {
        expect(p.svg, `${s.id}:${p.id}`).toMatch(/^<img /);
        expect(p.svg, `${s.id}:${p.id}`).toContain('src="');
        expect(p.name.length, `${s.id}:${p.id}`).toBeGreaterThan(1);
        expect(p.name, `${s.id}:${p.id}`).toMatch(/[А-Яа-яЁё]/);
      }
    }
  });

  it("every toy shows a painted <img> and a name", () => {
    for (const t of TOYS) {
      expect(t.svg, t.id).toMatch(/^<img /);
      expect(t.name.length, t.id).toBeGreaterThan(1);
    }
  });

  it("«Тени» things keep their Russian names from SHAPE_NAMES while cold", () => {
    const byId = new Map([...SCENES.flatMap((s) => s.spots), ...TOYS].map((p) => [p.id, p.name]));
    for (const id of ["dog", "rabbit", "hen", "pig", "sheep", "mouse", "owl", "duck", "teapot", "bread", "drum", "teddy"]) {
      expect(byId.get(id), id).toBe(SHAPE_NAMES[id]);
    }
  });
});
